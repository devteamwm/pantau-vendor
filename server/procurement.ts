import { readFileSync } from 'node:fs';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const FILE_BUCKET = 'vendor-files';
const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  csv: 'text/csv',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7;
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

type Role = 'requester' | 'approver';
type Actor = { email: string; name: string };
type Row = Record<string, any>;

class RequestError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'RequestError';
  }
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new RequestError(
      'SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server.',
      'SUPABASE_NOT_CONFIGURED',
      503,
    );
  }
  return { url, key };
}

function getFirebaseProjectId() {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim()
    || (JSON.parse(readFileSync(new URL('../firebase-applet-config.json', import.meta.url), 'utf8')) as { projectId?: string }).projectId;
  if (!projectId) {
    throw new RequestError('FIREBASE_PROJECT_ID belum dikonfigurasi di server.', 'SERVER_CONFIG_ERROR', 500);
  }
  return projectId.trim();
}

async function verifyActor(request: Request): Promise<Actor> {
  const authHeader = request.headers.get('authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new RequestError('Sesi login Google Anda tidak valid. Silakan masuk kembali.', 'UNAUTHORIZED', 401);
  }

  try {
    const projectId = getFirebaseProjectId();
    const { payload } = await jwtVerify(authHeader.slice('Bearer '.length).trim(), FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    if (!email || payload.email_verified !== true) {
      throw new RequestError('Akun Google Anda belum terverifikasi.', 'UNAUTHORIZED', 401);
    }
    return {
      email,
      name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : email.split('@')[0],
    };
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError('Sesi login Google tidak valid atau telah kedaluwarsa. Silakan masuk kembali.', 'UNAUTHORIZED', 401);
  }
}

async function supabaseRequest<T>(
  path: string,
  method = 'GET',
  body?: unknown,
  prefer?: string,
): Promise<T> {
  const { url, key } = getSupabaseConfig();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(20000),
  });
  const text = await response.text();
  let data: any;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new RequestError('Supabase memberikan respons yang tidak dapat dibaca.', 'SUPABASE_INVALID_RESPONSE', 502);
  }
  if (!response.ok) {
    const message = typeof data?.message === 'string' ? data.message : 'Permintaan ke Supabase gagal.';
    if (data?.code === '23503') {
      throw new RequestError('Data tidak dapat dihapus karena masih digunakan.', 'RECORD_IN_USE', 409);
    }
    if (data?.code === '23505') {
      throw new RequestError('Data dengan nilai tersebut sudah tersedia.', 'DUPLICATE', 409);
    }
    throw new RequestError(message, 'SUPABASE_ERROR', response.status);
  }
  return data as T;
}

function query(table: string, values: Record<string, string>) {
  const params = new URLSearchParams(values);
  return `${table}?${params.toString()}`;
}

async function selectRows(table: string, filters: Record<string, string> = {}) {
  return supabaseRequest<Row[]>(query(table, { select: '*', ...filters }));
}

async function insertRow(table: string, row: Row) {
  const rows = await supabaseRequest<Row[]>(`${table}?select=*`, 'POST', row, 'return=representation');
  if (!rows[0]) throw new RequestError('Data gagal disimpan.', 'SAVE_FAILED', 500);
  return rows[0];
}

async function patchRows(table: string, filters: Record<string, string>, patch: Row) {
  return supabaseRequest<Row[]>(query(table, { ...filters, select: '*' }), 'PATCH', patch, 'return=representation');
}

async function deleteRows(table: string, filters: Record<string, string>) {
  await supabaseRequest(query(table, filters), 'DELETE', undefined, 'return=minimal');
}

async function getProfile(email: string): Promise<{ email: string; name: string; role: Role } | null> {
  const users = await supabaseRequest<Row[]>(query('users', {
    select: 'email,name,role,active',
    email: `eq.${email}`,
    active: 'eq.true',
    limit: '1',
  }));
  const user = users[0];
  if (!user) return null;
  return {
    email: String(user.email),
    name: String(user.name || email.split('@')[0]),
    role: user.role === 'approver' ? 'approver' : 'requester',
  };
}

function requireRole(role: Role, required: Role) {
  if (role !== required) {
    const message = required === 'approver'
      ? 'Hanya pengguna dengan peran Approver yang dapat melakukan tindakan ini.'
      : 'Hanya pengguna dengan peran Requester yang dapat melakukan tindakan ini.';
    throw new RequestError(message, 'FORBIDDEN', 403);
  }
}

function now() {
  return new Date().toISOString();
}

function id(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`;
}

function clean(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function attachmentUri(value: string) {
  return value.startsWith(`storage://${FILE_BUCKET}/`) ? value.slice(`storage://${FILE_BUCKET}/`.length) : null;
}

async function resolveAttachment(payload: Row, urlField: string, objectPrefix: string) {
  if (!payload.attachment) return clean(payload[urlField]);
  const attachment = payload.attachment as { fileName?: unknown; contentBase64?: unknown };
  const fileName = clean(attachment.fileName).split(/[\\/]/).pop() || '';
  const contentBase64 = clean(attachment.contentBase64);
  if (!fileName || !contentBase64 || contentBase64.length > 4 * Math.ceil(MAX_UPLOAD_BYTES / 3)) {
    throw new RequestError('File tidak valid atau melebihi batas ukuran 3 MB.', 'INVALID_FILE', 400);
  }
  const extension = fileName.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? '';
  const contentType = FILE_TYPES[extension];
  if (!contentType) {
    throw new RequestError('Format file tidak didukung. Gunakan PDF, Office, CSV, JPG, atau PNG.', 'INVALID_FILE_TYPE', 400);
  }

  let bytes: Uint8Array;
  try {
    const binary = atob(contentBase64);
    bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    throw new RequestError('Isi file tidak dapat dibaca.', 'INVALID_FILE', 400);
  }
  if (!bytes.length) throw new RequestError('File kosong tidak dapat di-upload.', 'INVALID_FILE', 400);
  if (bytes.length > MAX_UPLOAD_BYTES) throw new RequestError('Ukuran file maksimal 3 MB.', 'FILE_TOO_LARGE', 400);

  const safeName = fileName.replace(/[^\w.-]/g, '_').slice(-180);
  const objectPath = `${objectPrefix}/${crypto.randomUUID()}-${safeName}`;
  const { url, key } = getSupabaseConfig();
  const response = await fetch(`${url}/storage/v1/object/${FILE_BUCKET}/${objectPath}`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': contentType,
      'x-upsert': 'false',
    },
    body: bytes.buffer as ArrayBuffer,
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const text = await response.text();
    console.error('Supabase Storage upload failed:', response.status, text);
    throw new RequestError('Lampiran gagal disimpan ke Supabase Storage.', 'UPLOAD_FAILED', 502);
  }
  return `storage://${FILE_BUCKET}/${objectPath}`;
}

async function removeStoredAttachments(values: string[]) {
  const paths = values
    .map(attachmentUri)
    .filter((path): path is string => Boolean(path));
  if (!paths.length) return true;

  try {
    const { url, key } = getSupabaseConfig();
    const response = await fetch(`${url}/storage/v1/object/${FILE_BUCKET}`, {
      method: 'DELETE',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prefixes: paths }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) {
      console.error('Supabase Storage removal failed:', response.status, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error('Supabase Storage removal failed:', error);
    return false;
  }
}

function vendorEvidencePrefix(vendorId: string, email: string) {
  const owner = email.toLowerCase().replace(/[^a-z0-9._-]/g, '_');
  return `vendor-comments/${vendorId}/${owner}`;
}

function isOwnEvidence(url: string, vendorId: string, email: string) {
  const prefix = `storage://${FILE_BUCKET}/${vendorEvidencePrefix(vendorId, email)}/`;
  return url.startsWith(prefix) && /^[\w.-]+$/.test(url.slice(prefix.length));
}

function vendorEvidenceName(value: unknown) {
  const fileName = clean(value).split(/[\\/]/).pop()?.slice(0, 180) ?? '';
  const extension = fileName.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? '';
  if (!fileName || !['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(extension)) {
    throw new RequestError('Format bukti tidak didukung. Gunakan JPG, PNG, WEBP, atau PDF.', 'INVALID_FILE_TYPE', 400);
  }
  return fileName;
}

async function presentUrl(value: unknown): Promise<string> {
  const storedPath = attachmentUri(String(value ?? ''));
  if (!storedPath) return String(value ?? '');
  const cached = signedUrlCache.get(storedPath);
  if (cached && cached.expiresAt > Date.now()) return cached.url;
  const { url, key } = getSupabaseConfig();
  const response = await fetch(`${url}/storage/v1/object/sign/${FILE_BUCKET}/${storedPath}`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ expiresIn: SIGNED_URL_TTL_SECONDS }),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json().catch(() => ({})) as { signedURL?: string; message?: string };
  if (!response.ok || !result.signedURL) {
    console.error('Supabase Storage signed URL failed:', response.status, result.message);
    throw new RequestError('Lampiran tidak dapat dibuka dari Supabase Storage.', 'SIGNED_URL_FAILED', 502);
  }
  const signedUrl = result.signedURL.startsWith('http') ? result.signedURL : `${url}/storage/v1${result.signedURL}`;
  signedUrlCache.set(storedPath, {
    url: signedUrl,
    expiresAt: Date.now() + (SIGNED_URL_TTL_SECONDS - 60) * 1000,
  });
  return signedUrl;
}

async function presentProject(project: Row) {
  return { ...project, comparisonSheetUrl: await presentUrl(project.comparisonSheetUrl) };
}

async function presentQuote(quote: Row) {
  return { ...quote, originalQuoteUrl: await presentUrl(quote.originalQuoteUrl) };
}

function summarizeQuotes(projects: Row[], quotes: Row[]) {
  const archivedProjectIds = new Set(projects.filter((project) => project.archivedAt).map((project) => String(project.id)));
  const archivedPackageProjectIds = new Set<string>();
  const archiveProjectIds = new Set(archivedProjectIds);
  const summaries = new Map<string, { vendorId: string; approvedProjectIds: string[]; approvedSeen: Set<string>; archivedUnchosenCount: number }>();
  const activeQuotes: Row[] = [];
  const hiddenApprovals: Array<{ projectId: string; categoryId: string; vendorId: string }> = [];

  for (const quote of quotes) {
    const projectId = String(quote.projectId || '');
    const vendorId = String(quote.vendorId || '');
    const categoryId = String(quote.categoryId || '');
    const projectArchived = archivedProjectIds.has(projectId);
    const quoteArchived = Boolean(quote.archivedAt);
    if (projectArchived || quoteArchived) archiveProjectIds.add(projectId);
    if (quoteArchived && !projectArchived) archivedPackageProjectIds.add(projectId);
    if (!projectArchived && !quoteArchived) activeQuotes.push(quote);
    if (
      (projectArchived || quoteArchived) &&
      quote.status === 'approved' &&
      !quote.vendorArchivedAt
    ) {
      hiddenApprovals.push({ projectId, categoryId, vendorId });
    }

    if (!summaries.has(vendorId)) {
      summaries.set(vendorId, { vendorId, approvedProjectIds: [], approvedSeen: new Set(), archivedUnchosenCount: 0 });
    }
    const summary = summaries.get(vendorId)!;
    if (quote.status === 'approved' && !summary.approvedSeen.has(projectId)) {
      summary.approvedSeen.add(projectId);
      summary.approvedProjectIds.push(projectId);
    }
    if ((projectArchived || quoteArchived) && quote.status !== 'approved') summary.archivedUnchosenCount++;
  }

  return {
    activeQuotes,
    archivedProjectCount: archiveProjectIds.size,
    archivedPackageProjectIds: [...archivedPackageProjectIds],
    vendorHistorySummaries: [...summaries.values()].map(({ vendorId, approvedProjectIds, archivedUnchosenCount }) => ({
      vendorId,
      approvedProjectIds,
      archivedUnchosenCount,
    })),
    hiddenApprovals,
  };
}

async function bootstrap(userProfile: { email: string; name: string; role: Role }) {
  const [categories, projects, vendors, quotes, users] = await Promise.all([
    selectRows('categories'),
    selectRows('projects'),
    selectRows('vendors'),
    selectRows('quotes'),
    selectRows('users', { select: 'email,name' }),
  ]);
  const userNamesByEmail: Record<string, string> = {};
  for (const user of users) {
    const email = clean(user.email).toLowerCase();
    const name = clean(user.name);
    if (email && name) userNamesByEmail[email] = name;
  }
  const summary = summarizeQuotes(projects, quotes);
  return {
    userProfile,
    userNamesByEmail,
    categories,
    projects: await Promise.all(projects.map(presentProject)),
    vendors,
    quotes: await Promise.all(summary.activeQuotes.map(presentQuote)),
    archivedProjectCount: summary.archivedProjectCount,
    archivedPackageProjectIds: summary.archivedPackageProjectIds,
    vendorHistorySummaries: summary.vendorHistorySummaries,
    hiddenApprovals: summary.hiddenApprovals,
  };
}

async function historyData() {
  const [projects, quotes] = await Promise.all([selectRows('projects'), selectRows('quotes')]);
  const archivedProjectIds = new Set(projects.filter((p) => p.archivedAt).map((p) => String(p.id)));
  const historyProjectIds = new Set(archivedProjectIds);
  for (const quote of quotes) if (quote.archivedAt) historyProjectIds.add(String(quote.projectId));
  return {
    projects: await Promise.all(projects.filter((p) => historyProjectIds.has(String(p.id))).map(presentProject)),
    quotes: await Promise.all(
      quotes.filter((q) => Boolean(q.archivedAt) || archivedProjectIds.has(String(q.projectId))).map(presentQuote),
    ),
  };
}

async function loadReviewSnapshot() {
  const [states, reviews, activity] = await Promise.all([
    selectRows('quote_review_states'),
    selectRows('quote_reviews'),
    selectRows('review_activity'),
  ]);
  const quoteIds = new Set([
    ...states.map((row) => clean(row.quoteId)),
    ...reviews.map((row) => clean(row.quoteId)),
  ]);
  const quotes: Record<string, {
    onReview: boolean;
    revised: boolean;
    reviews: Array<{ id: string; aspect: string; note: string; createdAt: string; createdBy: string }>;
  }> = {};

  for (const quoteId of quoteIds) {
    if (quoteId) quotes[quoteId] = { onReview: false, revised: false, reviews: [] };
  }
  for (const state of states) {
    const quoteId = clean(state.quoteId);
    if (!quoteId) continue;
    quotes[quoteId] = {
      ...(quotes[quoteId] ?? { reviews: [] }),
      onReview: state.onReview === true,
      revised: state.revised === true,
    };
  }
  for (const review of reviews) {
    const quoteId = clean(review.quoteId);
    if (!quoteId) continue;
    const state = quotes[quoteId] ?? { onReview: false, revised: false, reviews: [] };
    state.reviews.push({
      id: clean(review.id),
      aspect: clean(review.aspect),
      note: clean(review.note),
      createdAt: clean(review.createdAt),
      createdBy: clean(review.createdBy),
    });
    quotes[quoteId] = state;
  }

  Object.values(quotes).forEach((state) =>
    state.reviews.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
  );
  return {
    quotes,
    activity: activity
      .sort((a, b) => Date.parse(clean(b.at)) - Date.parse(clean(a.at)))
      .map((entry) => ({
        id: clean(entry.id),
        title: clean(entry.title),
        at: clean(entry.at),
        actor: clean(entry.actor),
        projectId: clean(entry.projectId),
        categoryId: clean(entry.categoryId),
        ...(entry.quoteId ? { quoteId: clean(entry.quoteId) } : {}),
        kind: clean(entry.kind),
      })),
  };
}

async function presentVendorComment(row: Row) {
  const documents = Array.isArray(row.documents) ? row.documents as Row[] : [];
  return {
    id: clean(row.id),
    vendorId: clean(row.vendorId),
    assessment: Number(row.assessment),
    text: clean(row.text),
    images: await Promise.all(
      (Array.isArray(row.images) ? row.images : []).map((image) => presentUrl(image)),
    ),
    documents: await Promise.all(documents.map(async (document) => ({
      name: clean(document.name),
      url: await presentUrl(document.url),
    }))),
    createdAt: clean(row.createdAt),
    createdBy: clean(row.createdBy).toLowerCase(),
  };
}

async function loadVendorComments(vendorId: string) {
  const rows = await selectRows('vendor_comments', {
    vendorId: `eq.${vendorId}`,
    order: 'createdAt.desc',
  });
  return Promise.all(rows.map(presentVendorComment));
}

function requiredText(value: unknown, label: string) {
  const result = clean(value);
  if (!result) {
    throw new RequestError(`${label} wajib diisi.`, 'VALIDATION_ERROR', 400);
  }
  return result;
}

type ApprovalScope =
  | { projectId: string; categoryId?: string }
  | { vendorId: string };

async function findApprovedQuotes(scope: ApprovalScope) {
  return selectRows('quotes', {
    status: 'eq.approved',
    vendorArchivedAt: 'is.null',
    ...('projectId' in scope
      ? {
        projectId: `eq.${scope.projectId}`,
        ...(scope.categoryId ? { categoryId: `eq.${scope.categoryId}` } : {}),
      }
      : { vendorId: `eq.${scope.vendorId}` }),
  });
}

function approvalLocked(message: string): never {
  throw new RequestError(message, 'APPROVAL_LOCKED', 409);
}

async function requireProject(projectId: string) {
  const project = (await selectRows('projects', { id: `eq.${projectId}`, limit: '1' }))[0];
  if (!project) throw new RequestError('Proyek tidak ditemukan.', 'PROJECT_NOT_FOUND', 404);
  return project;
}

function requireProjectOpen(project: Row) {
  if (project.finishedAt) {
    throw new RequestError('Proyek telah selesai dan tidak dapat diubah.', 'PROJECT_FINISHED', 409);
  }
}

function requireEditableQuoteStatus(status: string, currentStatus?: string) {
  if (['waiting', 'submitted', 'negotiating'].includes(status) || status === currentStatus) return;
  throw new RequestError(
    'Status penawaran harus waiting, submitted, atau negotiating.',
    'VALIDATION_ERROR',
    400,
  );
}

async function executeAction(
  action: string,
  payload: Row,
  actor: Actor,
  user: { email: string; name: string; role: Role },
) {
  if (action === 'verifyAndBootstrap') return bootstrap({ ...user, name: user.name || actor.name });
  if (action === 'getHistoryData') return historyData();
  if (action === 'getReviewSnapshot') return loadReviewSnapshot();
  if (action === 'getVendorComments') {
    const vendorId = requiredText(payload.vendorId, 'Vendor');
    return loadVendorComments(vendorId);
  }

  if (action === 'uploadVendorCommentEvidence') {
    requireRole(user.role, 'requester');
    const vendorId = requiredText(payload.vendorId, 'Vendor');
    if (!(await selectRows('vendors', { id: `eq.${vendorId}`, limit: '1' })).length) {
      throw new RequestError('Vendor tidak ditemukan.', 'NOT_FOUND', 404);
    }
    const attachment = payload.attachment as Row;
    const fileName = vendorEvidenceName(attachment?.fileName);
    const url = await resolveAttachment(
      { attachment },
      'url',
      vendorEvidencePrefix(vendorId, actor.email),
    );
    return { name: fileName, url };
  }

  if (action === 'addVendorComment') {
    requireRole(user.role, 'requester');
    const vendorId = requiredText(payload.vendorId, 'Vendor');
    const assessment = Number(payload.assessment);
    if (!Number.isInteger(assessment) || assessment < 1 || assessment > 5) {
      throw new RequestError('Penilaian harus bernilai 1 sampai 5.', 'VALIDATION_ERROR', 400);
    }
    const text = requiredText(payload.text, 'Komentar');
    if (!(await selectRows('vendors', { id: `eq.${vendorId}`, limit: '1' })).length) {
      throw new RequestError('Vendor tidak ditemukan.', 'NOT_FOUND', 404);
    }
    if (!Array.isArray(payload.attachments) || payload.attachments.length > 5) {
      throw new RequestError('Maksimal 5 file bukti per ulasan.', 'INVALID_FILE', 400);
    }
    const attachments = payload.attachments.map((value) => {
      const attachment = value as { name?: unknown; url?: unknown };
      const name = vendorEvidenceName(attachment?.name);
      const url = clean(attachment?.url);
      if (!isOwnEvidence(url, vendorId, actor.email)) {
        throw new RequestError('File bukti tidak valid atau bukan milik akun ini.', 'INVALID_FILE', 400);
      }
      return { name, url };
    });
    const images = attachments
      .filter((attachment) => !attachment.name.toLowerCase().endsWith('.pdf'))
      .map((attachment) => attachment.url);
    const documents = attachments
      .filter((attachment) => attachment.name.toLowerCase().endsWith('.pdf'));
    const comment = await insertRow('vendor_comments', {
      id: id('vcm'),
      vendorId,
      assessment,
      text,
      images,
      documents,
      createdAt: now(),
      createdBy: actor.email,
    });
    try {
      return await presentVendorComment(comment);
    } catch (error) {
      try {
        await deleteRows('vendor_comments', { id: `eq.${comment.id}` });
      } catch (cleanupError) {
        console.error('Could not roll back vendor review after response preparation failed:', cleanupError);
      }
      throw error;
    }
  }

  if (action === 'deleteVendorCommentEvidence') {
    requireRole(user.role, 'requester');
    const vendorId = requiredText(payload.vendorId, 'Vendor');
    const url = requiredText(payload.url, 'File bukti');
    if (!isOwnEvidence(url, vendorId, actor.email)) {
      throw new RequestError('File bukti bukan milik akun ini.', 'FORBIDDEN', 403);
    }
    return { storageCleaned: await removeStoredAttachments([url]) };
  }

  if (action === 'deleteVendorComment') {
    requireRole(user.role, 'requester');
    const commentId = requiredText(payload.id, 'Ulasan');
    const comment = (await selectRows('vendor_comments', { id: `eq.${commentId}`, limit: '1' }))[0];
    if (!comment) throw new RequestError('Ulasan tidak ditemukan.', 'NOT_FOUND', 404);
    if (clean(comment.createdBy).toLowerCase() !== actor.email) {
      throw new RequestError('Anda hanya dapat menghapus ulasan yang Anda buat.', 'FORBIDDEN', 403);
    }
    await deleteRows('vendor_comments', { id: `eq.${commentId}` });
    const documents = Array.isArray(comment.documents) ? comment.documents as Row[] : [];
    const evidence = [
      ...(Array.isArray(comment.images) ? comment.images.map(String) : []),
      ...documents.map((document) => clean(document.url)),
    ];
    const storageCleaned = await removeStoredAttachments(evidence);
    return { id: commentId, storageCleaned };
  }

  if (action === 'submitQuoteReview') {
    requireRole(user.role, 'approver');
    const quoteId = requiredText(payload.quoteId, 'Penawaran');
    const aspect = requiredText(payload.aspect, 'Aspek review');
    const note = requiredText(payload.note, 'Deskripsi review');
    const title = requiredText(payload.title, 'Judul aktivitas');
    const quote = (await selectRows('quotes', { id: `eq.${quoteId}`, limit: '1' }))[0];
    if (!quote) {
      throw new RequestError('Penawaran tidak ditemukan.', 'NOT_FOUND', 404);
    }
    requireProjectOpen(await requireProject(clean(quote.projectId)));
    if (quote.archivedAt || quote.vendorArchivedAt) {
      throw new RequestError('Penawaran tidak ditemukan atau berada di arsip.', 'NOT_FOUND', 404);
    }
    await supabaseRequest('rpc/submit_quote_review', 'POST', {
      p_quote_id: quoteId,
      p_review_id: id('rev'),
      p_aspect: aspect,
      p_note: note,
      p_created_by: user.name || actor.name,
      p_activity_id: id('act'),
      p_title: title,
      p_actor: user.name || actor.name,
    });
    return loadReviewSnapshot();
  }

  if (action === 'markQuoteRevised') {
    requireRole(user.role, 'requester');
    const quoteId = requiredText(payload.quoteId, 'Penawaran');
    const title = requiredText(payload.title, 'Judul aktivitas');
    const quote = (await selectRows('quotes', { id: `eq.${quoteId}`, limit: '1' }))[0];
    if (!quote) {
      throw new RequestError('Penawaran tidak ditemukan.', 'NOT_FOUND', 404);
    }
    requireProjectOpen(await requireProject(clean(quote.projectId)));
    if (quote.archivedAt || quote.vendorArchivedAt) {
      throw new RequestError('Penawaran tidak ditemukan atau berada di arsip.', 'NOT_FOUND', 404);
    }
    await supabaseRequest('rpc/mark_quote_revised', 'POST', {
      p_quote_id: quoteId,
      p_activity_id: id('act'),
      p_title: title,
      p_actor: user.name || actor.name,
    });
    return loadReviewSnapshot();
  }

  if (action === 'resetReviewPackage') {
    requireRole(user.role, 'approver');
    const quoteIds = Array.isArray(payload.quoteIds)
      ? [...new Set(payload.quoteIds.map(clean).filter(Boolean))]
      : [];
    if (!quoteIds.length) {
      throw new RequestError('Paket penawaran tidak memiliki data.', 'VALIDATION_ERROR', 400);
    }
    const projectId = requiredText(payload.projectId, 'Proyek');
    requireProjectOpen(await requireProject(projectId));
    const categoryId = requiredText(payload.categoryId, 'Kategori');
    const title = requiredText(payload.title, 'Judul aktivitas');
    await supabaseRequest('rpc/reset_review_package', 'POST', {
      p_quote_ids: quoteIds,
      p_project_id: projectId,
      p_category_id: categoryId,
      p_activity_id: id('act'),
      p_title: title,
      p_actor: user.name || actor.name,
    });
    return loadReviewSnapshot();
  }

  if (action === 'addCategory') {
    requireRole(user.role, 'requester');
    const name = clean(payload.name);
    if (!name) throw new RequestError('Nama kategori wajib diisi.', 'VALIDATION_ERROR', 400);
    const existing = (await selectRows('categories')).find((category) => clean(category.name).toLowerCase() === name.toLowerCase());
    return { category: existing ?? await insertRow('categories', { id: id('cat'), name, createdAt: now() }) };
  }
  if (action === 'updateCategory') {
    requireRole(user.role, 'requester');
    const categoryId = clean(payload.id);
    const name = clean(payload.name);
    if (!categoryId || !name) {
      throw new RequestError('Nama kategori wajib diisi.', 'VALIDATION_ERROR', 400);
    }

    const categories = await selectRows('categories');
    if (!categories.some((category) => clean(category.id) === categoryId)) {
      throw new RequestError('Kategori tidak ditemukan.', 'CATEGORY_NOT_FOUND', 404);
    }
    if (categories.some(
      (category) =>
        clean(category.id) !== categoryId &&
        clean(category.name).toLowerCase() === name.toLowerCase(),
    )) {
      throw new RequestError('Nama kategori sudah digunakan.', 'DUPLICATE_CATEGORY', 409);
    }

    const [category] = await patchRows('categories', { id: `eq.${categoryId}` }, { name });
    if (!category) {
      throw new RequestError('Kategori tidak ditemukan.', 'CATEGORY_NOT_FOUND', 404);
    }
    return { category };
  }
  if (action === 'deleteCategory') {
    requireRole(user.role, 'requester');
    const categoryId = clean(payload.id);
    if ((await selectRows('vendors', { categoryId: `eq.${categoryId}`, limit: '1' })).length) {
      throw new RequestError('Kategori tidak dapat dihapus karena masih digunakan oleh vendor.', 'CATEGORY_IN_USE', 409);
    }
    await deleteRows('categories', { id: `eq.${categoryId}` });
    return { id: categoryId };
  }
  if (action === 'addProject') {
    const name = clean(payload.name);
    if (!name) throw new RequestError('Nama proyek wajib diisi.', 'VALIDATION_ERROR', 400);
    const project = await insertRow('projects', {
      id: id('prj'),
      name,
      comparisonSheetUrl: await resolveAttachment(payload, 'comparisonSheetUrl', 'projects'),
      createdAt: now(),
      createdBy: actor.email,
      archivedAt: null,
      archivedBy: null,
    });
    return { project: await presentProject(project) };
  }
  if (action === 'updateProject') {
    const projectId = clean(payload.id);
    const name = clean(payload.name);
    if (!projectId || !name) throw new RequestError('Data proyek tidak lengkap.', 'VALIDATION_ERROR', 400);
    const project = await requireProject(projectId);
    if (name !== clean(project.name)) {
      requireProjectOpen(project);
      if ((await findApprovedQuotes({ projectId })).length) {
        approvalLocked('Nama proyek tidak dapat diubah karena salah satu kategorinya telah disetujui.');
      }
    }
    const comparisonSheetUrl = await resolveAttachment(payload, 'comparisonSheetUrl', `projects/${projectId}`);
    await patchRows('projects', { id: `eq.${projectId}` }, { name, comparisonSheetUrl });
    return { project: { id: projectId, comparisonSheetUrl: await presentUrl(comparisonSheetUrl) } };
  }
  if (action === 'archiveProject' || action === 'unarchiveProject') {
    const projectId = clean(payload.projectId);
    const project = (await selectRows('projects', { id: `eq.${projectId}`, limit: '1' }))[0];
    if (!project) throw new RequestError('Proyek tidak ditemukan.', 'PROJECT_NOT_FOUND', 404);
    const archivedAt = action === 'archiveProject' ? now() : null;
    const archivedBy = action === 'archiveProject' ? actor.email : null;
    await patchRows('projects', { id: `eq.${projectId}` }, { archivedAt, archivedBy });
    return { projectId, archivedAt, archivedBy };
  }
  if (action === 'addVendor' || action === 'updateVendor') {
    const isUpdate = action === 'updateVendor';
    const vendorId = clean(payload.id);
    const name = clean(payload.name);
    if ((isUpdate && !vendorId) || !name) throw new RequestError('Nama vendor wajib diisi.', 'VALIDATION_ERROR', 400);
    let categoryId = clean(payload.categoryId);
    const newCategoryName = clean(payload.newCategoryName);
    let category: Row | undefined;
    if (!categoryId && newCategoryName) {
      const categories = await selectRows('categories');
      const existing = categories.find((category) => clean(category.name).toLowerCase() === newCategoryName.toLowerCase());
      category = existing ?? await insertRow('categories', {
        id: id('cat'),
        name: newCategoryName,
        createdAt: now(),
      });
      categoryId = category.id;
    }
    if (!categoryId) throw new RequestError('Kategori vendor wajib dipilih.', 'VALIDATION_ERROR', 400);
    const fields = {
      name,
      categoryId,
      pic: clean(payload.pic),
      description: clean(payload.description),
      chatContact: clean(payload.chatContact),
    };
    if (isUpdate) {
      await patchRows('vendors', { id: `eq.${vendorId}` }, fields);
      return { id: vendorId, ...(category ? { category } : {}) };
    }
    return {
      vendor: await insertRow('vendors', { id: id('vnd'), ...fields, createdAt: now(), createdBy: actor.email }),
      ...(category ? { category } : {}),
    };
  }
  if (action === 'deleteVendor') {
    const vendorId = clean(payload.id);
    const vendorQuotes = await selectRows('quotes', { vendorId: `eq.${vendorId}` });
    const projects = await selectRows('projects');
    const finishedProjectIds = new Set(
      projects.filter((project) => project.finishedAt).map((project) => clean(project.id)),
    );
    if (vendorQuotes.some((quote) => finishedProjectIds.has(clean(quote.projectId)))) {
      throw new RequestError(
        'Vendor tidak dapat dihapus karena memiliki penawaran pada proyek yang telah selesai.',
        'APPROVAL_LOCKED',
        409,
      );
    }
    if (vendorQuotes.some((quote) => quote.status === 'approved')) {
      approvalLocked('Vendor tidak dapat dihapus karena memiliki penawaran yang telah disetujui.');
    }
    const packageLocks = await Promise.all(
      [...new Map(
        vendorQuotes.filter((quote) => quote.status === 'rejected').map((quote) => [
          `${clean(quote.projectId)}:${clean(quote.categoryId)}`,
          { projectId: clean(quote.projectId), categoryId: clean(quote.categoryId) },
        ]),
      ).values()].map(async (scope) => (await findApprovedQuotes(scope)).length > 0),
    );
    if (packageLocks.some(Boolean)) {
      approvalLocked('Vendor tidak dapat dihapus karena memiliki penawaran yang gugur dalam kategori yang telah disetujui.');
    }
    const comments = await selectRows('vendor_comments', { vendorId: `eq.${vendorId}` });
    const evidence = comments.flatMap((comment) => {
      const documents = Array.isArray(comment.documents) ? comment.documents as Row[] : [];
      return [
        ...(Array.isArray(comment.images) ? comment.images.map(String) : []),
        ...documents.map((document) => clean(document.url)),
      ];
    });
    await deleteRows('quotes', { vendorId: `eq.${vendorId}` });
    await deleteRows('vendors', { id: `eq.${vendorId}` });
    return { id: vendorId, storageCleaned: await removeStoredAttachments(evidence) };
  }
  if (action === 'addQuote') {
    const vendorId = clean(payload.vendorId);
    const projectId = clean(payload.projectId);
    if (!vendorId || !projectId) throw new RequestError('Vendor dan proyek wajib dipilih.', 'VALIDATION_ERROR', 400);
    const vendor = (await selectRows('vendors', { id: `eq.${vendorId}`, limit: '1' }))[0];
    if (!vendor) throw new RequestError('Data vendor tidak ditemukan.', 'NOT_FOUND', 404);
    requireProjectOpen(await requireProject(projectId));
    const categoryId = clean(payload.categoryId) || clean(vendor.categoryId);
    const status = clean(payload.status) || 'submitted';
    requireEditableQuoteStatus(status);
    const amount = payload.amount === null || payload.amount === '' || payload.amount === undefined ? null : Number(payload.amount);
    const quote = await insertRow('quotes', {
      id: id('quo'),
      projectId,
      vendorId,
      categoryId,
      amount: Number.isFinite(amount) ? amount : null,
      status,
      notes: clean(payload.notes),
      originalQuoteUrl: await resolveAttachment(payload, 'originalQuoteUrl', `quotes/${projectId}`),
      approvedAt: null,
      approvedBy: null,
      archivedAt: null,
      archivedBy: null,
      vendorArchivedAt: null,
      vendorArchivedBy: null,
      createdAt: now(),
      createdBy: actor.email,
    });
    return { quote: await presentQuote(quote) };
  }
  if (action === 'updateQuote') {
    const quoteId = clean(payload.id);
    const existing = (await selectRows('quotes', { id: `eq.${quoteId}`, limit: '1' }))[0];
    if (!existing) throw new RequestError('Penawaran tidak ditemukan.', 'NOT_FOUND', 404);
    requireProjectOpen(await requireProject(clean(existing.projectId)));
    if (existing.vendorArchivedAt || existing.archivedAt) {
      throw new RequestError('Penawaran arsip harus dikembalikan sebelum diedit.', 'QUOTE_ARCHIVED', 409);
    }
    const currentStatus = clean(existing.status);
    const terminalStatus = currentStatus === 'approved' || currentStatus === 'rejected';
    const status = terminalStatus ? currentStatus : clean(payload.status) || currentStatus;
    if (!terminalStatus) requireEditableQuoteStatus(status);
    const amountInput = payload.amount === null || payload.amount === '' || payload.amount === undefined ? null : Number(payload.amount);
    const amount = Number.isFinite(amountInput) ? amountInput : null;
    const originalQuoteUrl = currentStatus === 'approved'
      ? clean(existing.originalQuoteUrl)
      : await resolveAttachment(payload, 'originalQuoteUrl', `quotes/${existing.projectId}`);
    const patch = {
      amount: Number.isFinite(amount) ? amount : null,
      status,
      notes: clean(payload.notes),
      originalQuoteUrl,
    };
    await patchRows('quotes', { id: `eq.${quoteId}` }, patch);
    return { quote: { id: quoteId, ...patch, originalQuoteUrl: await presentUrl(originalQuoteUrl) } };
  }
  if (action === 'deleteQuote') {
    const quoteId = clean(payload.id);
    const quote = (await selectRows('quotes', { id: `eq.${quoteId}`, limit: '1' }))[0];
    if (!quote) throw new RequestError('Penawaran tidak ditemukan.', 'NOT_FOUND', 404);
    requireProjectOpen(await requireProject(clean(quote.projectId)));
    if (
      (quote.status === 'approved' || quote.status === 'rejected') &&
      (await findApprovedQuotes({
        projectId: clean(quote.projectId),
        categoryId: clean(quote.categoryId),
      })).length
    ) {
      approvalLocked('Penawaran yang telah disetujui atau ditolak dalam kategori terkunci tidak dapat dihapus.');
    }
    if (quote.vendorArchivedAt || quote.archivedAt) {
      throw new RequestError('Penawaran arsip harus dikembalikan sebelum dihapus.', 'QUOTE_ARCHIVED', 409);
    }
    await deleteRows('quotes', { id: `eq.${quoteId}` });
    return { id: quoteId };
  }
  if (action === 'approveQuote') {
    requireRole(user.role, 'approver');
    const quoteId = clean(payload.quoteId);
    const quote = (await selectRows('quotes', { id: `eq.${quoteId}`, limit: '1' }))[0];
    if (!quote) throw new RequestError('Penawaran tidak ditemukan.', 'NOT_FOUND', 404);
    requireProjectOpen(await requireProject(clean(quote.projectId)));
    const result = await supabaseRequest<Row[]>('rpc/approve_quote', 'POST', {
      p_quote_id: quoteId,
      p_approved_by: actor.email,
    });
    const approved = result[0];
    if (!approved) throw new RequestError('Penawaran tidak ditemukan atau berada di arsip.', 'NOT_FOUND', 404);
    return {
      quoteId,
      projectId: approved.projectId,
      categoryId: approved.categoryId,
      approvedAt: approved.approvedAt,
      approvedBy: actor.email,
    };
  }
  if (action === 'cancelApproval') {
    requireRole(user.role, 'approver');
    const projectId = clean(payload.projectId);
    requireProjectOpen(await requireProject(projectId));
    await supabaseRequest('rpc/cancel_approval', 'POST', {
      p_project_id: projectId,
      p_category_id: clean(payload.categoryId),
    });
    return { projectId, categoryId: clean(payload.categoryId) };
  }
  if (action === 'archivePackage' || action === 'unarchivePackage') {
    const projectId = clean(payload.projectId);
    requireProjectOpen(await requireProject(projectId));
    const categoryId = clean(payload.categoryId);
    const archivedAt = action === 'archivePackage' ? now() : null;
    const archivedBy = action === 'archivePackage' ? actor.email : null;
    await patchRows('quotes', {
      projectId: `eq.${projectId}`,
      categoryId: `eq.${categoryId}`,
      ...(action === 'archivePackage' ? { archivedAt: 'is.null' } : { archivedAt: 'not.is.null' }),
    }, { archivedAt, archivedBy });
    return action === 'archivePackage'
      ? { projectId, categoryId, archivedAt, archivedBy }
      : { projectId, categoryId };
  }
  if (action === 'archiveVendorQuote' || action === 'unarchiveVendorQuote') {
    const quoteId = clean(payload.quoteId);
    const quote = (await selectRows('quotes', { id: `eq.${quoteId}`, limit: '1' }))[0];
    if (!quote) throw new RequestError('Penawaran vendor tidak ditemukan.', 'NOT_FOUND', 404);
    requireProjectOpen(await requireProject(clean(quote.projectId)));
    const packageLocked = (await findApprovedQuotes({
      projectId: clean(quote.projectId),
      categoryId: clean(quote.categoryId),
    })).length > 0;
    if (
      action === 'unarchiveVendorQuote'
        ? packageLocked && quote.status === 'approved'
        : packageLocked && (quote.status === 'approved' || quote.status === 'rejected')
    ) {
      approvalLocked(
        action === 'unarchiveVendorQuote'
          ? 'Penawaran tidak dapat dipulihkan ke kategori yang telah disetujui.'
          : 'Penawaran yang telah disetujui atau ditolak dalam kategori terkunci tidak dapat diarsipkan.',
      );
    }
    if (quote.archivedAt) throw new RequestError('Penawaran berada di History. Pulihkan paket dari History terlebih dahulu.', 'QUOTE_IN_HISTORY', 409);
    const project = (await selectRows('projects', { id: `eq.${quote.projectId}`, limit: '1' }))[0];
    if (!project || project.archivedAt) throw new RequestError('Penawaran pada proyek arsip tidak dapat diubah.', 'PROJECT_ARCHIVED', 409);
    const vendorArchivedAt = action === 'archiveVendorQuote' ? now() : null;
    const vendorArchivedBy = action === 'archiveVendorQuote' ? actor.email : null;
    const [updated] = await patchRows('quotes', { id: `eq.${quoteId}` }, { vendorArchivedAt, vendorArchivedBy });
    return { quote: await presentQuote(updated) };
  }
  if (action === 'finishProject' || action === 'reopenProject') {
    requireRole(user.role, 'requester');
    const projectId = requiredText(payload.projectId, 'Proyek');
    const project = await requireProject(projectId);
    if (action === 'reopenProject') {
      if (!project.finishedAt) {
        throw new RequestError('Proyek belum selesai.', 'PROJECT_NOT_FINISHED', 409);
      }
      const [updated] = await patchRows(
        'projects',
        { id: `eq.${projectId}` },
        { finishedAt: null, finishedBy: null },
      );
      return { projectId, finishedAt: updated.finishedAt, finishedBy: updated.finishedBy };
    }
    if (project.finishedAt) {
      throw new RequestError('Proyek sudah selesai.', 'PROJECT_ALREADY_FINISHED', 409);
    }
    const quotes = await selectRows('quotes', {
      projectId: `eq.${projectId}`,
      archivedAt: 'is.null',
    });
    const categories = new Map<string, Row[]>();
    for (const quote of quotes) {
      const categoryId = clean(quote.categoryId);
      categories.set(categoryId, [...(categories.get(categoryId) ?? []), quote]);
    }
    const allCategoriesApproved =
      categories.size > 0 &&
      [...categories.values()].every((categoryQuotes) =>
        categoryQuotes.some(
          (quote) => quote.status === 'approved' && !quote.vendorArchivedAt,
        ),
      );
    if (!allCategoriesApproved) {
      throw new RequestError(
        'Proyek hanya dapat diselesaikan jika setiap kategori aktif telah disetujui.',
        'FINISH_CONDITIONS_NOT_MET',
        409,
      );
    }
    const finishedAt = now();
    const finishedBy = actor.email;
    await patchRows('projects', { id: `eq.${projectId}` }, { finishedAt, finishedBy });
    return { projectId, finishedAt, finishedBy };
  }

  throw new RequestError('Permintaan operasi tidak dikenali.', 'INVALID_ACTION', 400);
}

const ALLOWED_ACTIONS = new Set([
  'verifyAndBootstrap', 'getHistoryData', 'addCategory', 'updateCategory', 'deleteCategory', 'addProject', 'updateProject',
  'addVendor', 'updateVendor', 'deleteVendor', 'addQuote', 'updateQuote', 'deleteQuote', 'approveQuote',
  'cancelApproval', 'archivePackage', 'unarchivePackage', 'archiveVendorQuote', 'unarchiveVendorQuote',
  'archiveProject', 'unarchiveProject', 'finishProject', 'reopenProject',
  'getReviewSnapshot', 'submitQuoteReview', 'markQuoteRevised',
  'resetReviewPackage', 'getVendorComments', 'uploadVendorCommentEvidence', 'addVendorComment',
  'deleteVendorCommentEvidence', 'deleteVendorComment',
]);

export async function handleProcurementRequest(request: Request): Promise<Response> {
  try {
    getSupabaseConfig();
    const actor = await verifyActor(request);
    const user = await getProfile(actor.email);
    if (!user) {
      throw new RequestError(
        `Email ${actor.email} belum terdaftar atau belum diaktifkan pada tabel users.`,
        'USER_NOT_REGISTERED',
        403,
      );
    }
    const body = await request.json().catch(() => ({})) as { action?: unknown; payload?: unknown };
    const action = typeof body.action === 'string' ? body.action.trim() : '';
    if (!ALLOWED_ACTIONS.has(action)) throw new RequestError('Permintaan operasi tidak dikenali.', 'INVALID_ACTION', 400);
    const payload = typeof body.payload === 'object' && body.payload !== null ? body.payload as Row : {};
    const data = await executeAction(action, payload, actor, user);
    return Response.json({ ok: true, data });
  } catch (error) {
    if (error instanceof RequestError) {
      return Response.json({ ok: false, code: error.code, message: error.message }, { status: error.status });
    }
    console.error('Supabase procurement request failed:', error);
    return Response.json(
      { ok: false, code: 'PROXY_ERROR', message: 'Terjadi kendala saat menghubungi layanan data. Silakan coba beberapa saat lagi.' },
      { status: 500 },
    );
  }
}
