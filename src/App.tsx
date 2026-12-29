import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, X } from 'lucide-react';
import { Navigate, Route, Routes, useMatch, useNavigate } from 'react-router-dom';
import { SignInScreen, StatusGateScreen } from './components/AuthGateScreens';
import { AppLayout } from './components/layout/AppLayout';
import { NotificationCenter } from './components/notifications/NotificationCenter';
import { useQuoteReviews } from './hooks/useQuoteReviews';
import { ApiError, procurementApi } from './lib/api';
import { signInWithGoogle, signOutUser, subscribeToAuth } from './lib/firebase';
import { getReviewAspectLabel } from './lib/reviews';
import { formatActor } from './lib/user';
import { CategoriesPage } from './pages/CategoriesPage';
import { CategoryDetailPage } from './pages/CategoryDetailPage';
import { HistoryPage } from './pages/HistoryPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { VendorDetailPage } from './pages/VendorDetailPage';
import { VendorsPage } from './pages/VendorsPage';
import type { HistoryDetailTarget } from './types/history';
import type { HeaderCrumb } from './types/layout';
import type { NotificationKind } from './types/notification';
import type {
  ActiveTab,
  BootstrapData,
  HistoryData,
  Quote,
  ToastMessage,
} from './types/procurement';
import type {
  HistorySource,
  ProjectDetailActions,
  ProjectFormValues,
  QuoteFormValues,
  QuoteRow,
} from './types/project';
import type { ActivityContext, ReviewFormValues } from './types/review';
import type { VendorFormValues } from './types/vendor';

type AuthGatePhase =
  | 'initializing'
  | 'signed_out'
  | 'verifying'
  | 'ready'
  | 'unregistered'
  | 'unconfigured';

const TAB_PATHS: Record<ActiveTab, string> = {
  projects: '/projects',
  vendors: '/vendors',
  categories: '/categories',
  history: '/history',
};

function assertAttachmentUploaded(file?: File, url?: string) {
  if (file && !url) {
    throw new Error(
      'File belum tersimpan ke Supabase Storage. Periksa konfigurasi Supabase dan bucket vendor-files.',
    );
  }
}

export default function App() {
  const navigate = useNavigate();
  const projectListRoute = useMatch('/projects');
  const projectDetailRoute = useMatch('/projects/:projectId');
  const vendorListRoute = useMatch('/vendors');
  const vendorDetailRoute = useMatch('/vendors/:vendorId');
  const categoriesRoute = useMatch('/categories');
  const categoryDetailRoute = useMatch('/categories/:categoryId');
  const historyRoute = useMatch('/history/*');
  const historyProjectDetailRoute = useMatch('/history/projects/:projectId');
  const historyPackageDetailRoute = useMatch('/history/projects/:projectId/categories/:categoryId');
  const historyProjectId =
    historyProjectDetailRoute?.params.projectId ?? historyPackageDetailRoute?.params.projectId;
  const historyCategoryId = historyPackageDetailRoute?.params.categoryId;
  const historyDetail: HistoryDetailTarget | null =
    historyPackageDetailRoute && historyProjectId && historyCategoryId
      ? {
        kind: 'package',
        projectId: historyProjectId,
        categoryId: historyCategoryId,
      }
      : historyProjectDetailRoute && historyProjectId
        ? { kind: 'project', projectId: historyProjectId }
        : null;
  const activeTab: ActiveTab =
    categoriesRoute || categoryDetailRoute
      ? 'categories'
      : historyRoute
        ? 'history'
        : vendorListRoute || vendorDetailRoute
          ? 'vendors'
          : 'projects';
  const selectedProjectId = projectDetailRoute?.params.projectId ?? null;
  const selectedVendorId = vendorDetailRoute?.params.vendorId ?? null;
  const selectedCategoryId = categoryDetailRoute?.params.categoryId ?? null;

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [gatePhase, setGatePhase] = useState<AuthGatePhase>('initializing');
  const [gateMessage, setGateMessage] = useState<string | undefined>(undefined);
  const [signInLoading, setSignInLoading] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);

  const [data, setData] = useState<BootstrapData | null>(null);
  const [historyData, setHistoryData] = useState<HistoryData | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyLoadError, setHistoryLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const historyRequestVersion = useRef(0);
  const historyRequestInFlight = useRef(false);
  const mutationRefreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const reviews = useQuoteReviews(gatePhase === 'ready');

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  useEffect(() => {
    if (reviews.error) pushToast(reviews.error, 'error');
  }, [reviews.error, pushToast]);

  const invalidateHistoryRequest = useCallback(() => {
    historyRequestVersion.current += 1;
    historyRequestInFlight.current = false;
    setHistoryLoading(false);
  }, []);

  const applyBootstrap = useCallback((bootstrap: BootstrapData) => {
    invalidateHistoryRequest();
    setData(bootstrap);
    setHistoryData(null);
    setHistoryLoadError(null);
  }, [invalidateHistoryRequest]);

  const loadBootstrap = useCallback(async (isInitial = false, forceRefresh = false, quiet = false) => {
    if (isInitial) {
      setGatePhase('verifying');
    } else if (!quiet) {
      setRefreshing(true);
    }
    setGateMessage(undefined);

    try {
      const bootstrap = await procurementApi.verifyAndBootstrap(forceRefresh);
      applyBootstrap(bootstrap);
      setGatePhase('ready');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'SUPABASE_NOT_CONFIGURED') {
          setGateMessage(err.message);
          setGatePhase('unconfigured');
          return;
        }
        if (err.code === 'USER_NOT_REGISTERED') {
          setGateMessage(err.message);
          setGatePhase('unregistered');
          return;
        }
        if (err.code === 'UNAUTHORIZED') {
          await signOutUser();
          setGatePhase('signed_out');
          setSignInError(err.message);
          return;
        }
      }
      if (isInitial) {
        setGateMessage(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data ekspansi. Silakan coba lagi.',
        );
        setGatePhase('unconfigured');
      } else {
        pushToast(
          err instanceof Error ? err.message : 'Gagal memperbarui data.',
          'error',
        );
      }
    } finally {
      if (!quiet) setRefreshing(false);
    }
  }, [applyBootstrap, pushToast]);

  const applyBootstrapUpdate = useCallback(
    (update: (current: BootstrapData) => BootstrapData) => {
      setData((current) => (current ? update(current) : current));
    },
    [],
  );

  const refreshAfterMutation = useCallback(() => {
    if (mutationRefreshTimer.current !== null) {
      clearTimeout(mutationRefreshTimer.current);
    }
    mutationRefreshTimer.current = setTimeout(() => {
      mutationRefreshTimer.current = null;
      void loadBootstrap(false, false, true);
    }, 3000);
  }, [loadBootstrap]);

  const loadHistoryData = useCallback(async () => {
    if (historyRequestInFlight.current) return;
    historyRequestInFlight.current = true;
    const requestVersion = ++historyRequestVersion.current;
    setHistoryLoading(true);
    setHistoryLoadError(null);
    try {
      const history = await procurementApi.getHistoryData();
      if (requestVersion === historyRequestVersion.current) setHistoryData(history);
    } catch (error) {
      if (requestVersion === historyRequestVersion.current) {
        setHistoryLoadError(
          error instanceof Error ? error.message : 'Gagal memuat data arsip.',
        );
      }
    } finally {
      if (requestVersion === historyRequestVersion.current) {
        historyRequestInFlight.current = false;
        setHistoryLoading(false);
      }
    }
  }, []);

  const requestHistoryData = useCallback(() => {
    void loadHistoryData();
  }, [loadHistoryData]);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      setFirebaseUser(user);
      invalidateHistoryRequest();
      setHistoryData(null);
      setHistoryLoadError(null);
      if (!user) {
        if (mutationRefreshTimer.current !== null) {
          clearTimeout(mutationRefreshTimer.current);
          mutationRefreshTimer.current = null;
        }
        setData(null);
        setGatePhase('signed_out');
      } else {
        void loadBootstrap(true);
      }
    });
    return unsubscribe;
  }, [invalidateHistoryRequest, loadBootstrap]);

  useEffect(() => {
    if (
      gatePhase === 'ready' &&
      activeTab === 'history' &&
      !historyData &&
      !historyLoading &&
      !historyLoadError
    ) {
      void loadHistoryData();
    }
  }, [activeTab, gatePhase, historyData, historyLoading, historyLoadError, loadHistoryData]);

  const handleGoogleSignIn = async () => {
    setSignInLoading(true);
    setSignInError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Proses masuk dibatalkan.'
          : 'Gagal terhubung ke layanan autentikasi Google. Silakan coba lagi.';
      setSignInError(message);
    } finally {
      setSignInLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (mutationRefreshTimer.current !== null) {
      clearTimeout(mutationRefreshTimer.current);
      mutationRefreshTimer.current = null;
    }
    await signOutUser();
    invalidateHistoryRequest();
    setData(null);
    setHistoryData(null);
    setHistoryLoadError(null);
    navigate(TAB_PATHS.projects, { replace: true });
    setGatePhase('signed_out');
  };

  if (gatePhase === 'initializing' || gatePhase === 'verifying') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7f8fa] px-4">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-[#033367]/20 border-t-[#033367]" />
        <p className="mt-4 text-sm font-medium text-[#272422]/75">
          {gatePhase === 'verifying'
            ? 'Memverifikasi akses akun dan memuat data ekspansi...'
            : 'Menyiapkan aplikasi...'}
        </p>
      </div>
    );
  }

  if (gatePhase === 'signed_out' || !firebaseUser) {
    return (
      <SignInScreen
        onSignIn={handleGoogleSignIn}
        loading={signInLoading}
        errorMessage={signInError}
      />
    );
  }

  if (gatePhase === 'unregistered' || gatePhase === 'unconfigured') {
    return (
      <StatusGateScreen
        email={firebaseUser.email || ''}
        variant={gatePhase}
        message={gateMessage}
        onRetry={() => void loadBootstrap(true, true)}
        onSignOut={() => void handleSignOut()}
        retrying={refreshing}
      />
    );
  }

  if (!data) return null;

  const { userProfile, categories, projects, vendors, quotes } = data;
  const activeProjects = projects.filter((project) => !project.archivedAt);

  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? null;
  const selectedVendor = vendors.find((vendor) => vendor.id === selectedVendorId) ?? null;
  const selectedCategory = categories.find((category) => category.id === selectedCategoryId) ?? null;

  const history: HistorySource = {
    quotes: historyData?.quotes ?? null,
    loading: historyLoading,
    error: historyLoadError,
    load: requestHistoryData,
  };

  const handleNavigate = (tab: ActiveTab) => {
    navigate(TAB_PATHS[tab]);
  };

  const openProjectDetail = (projectId: string) => {
    navigate(`${TAB_PATHS.projects}/${encodeURIComponent(projectId)}`);
  };

  const openVendorDetail = (vendorId: string) => {
    navigate(`${TAB_PATHS.vendors}/${encodeURIComponent(vendorId)}`);
  };

  const openHistoryDetail = (target: HistoryDetailTarget) => {
    const projectPath = `${TAB_PATHS.history}/projects/${encodeURIComponent(target.projectId)}`;
    navigate(
      target.kind === 'project'
        ? projectPath
        : `${projectPath}/categories/${encodeURIComponent(target.categoryId)}`,
    );
  };

  const closeHistoryDetail = () => navigate(TAB_PATHS.history, { replace: true });

  const openCategoryDetail = (categoryId: string) => {
    navigate(`${TAB_PATHS.categories}/${encodeURIComponent(categoryId)}`);
  };

  const resolveBreadcrumbs = (): HeaderCrumb[] | undefined => {
    if (activeTab === 'projects' && selectedProject) {
      return [
        { label: 'Proyek', onClick: () => navigate(TAB_PATHS.projects) },
        { label: 'Detail Proyek' },
      ];
    }
    if (activeTab === 'vendors' && selectedVendor) {
      return [{ label: 'Vendor', onClick: () => navigate(TAB_PATHS.vendors) }, { label: 'Detail Vendor' }];
    }
    if (activeTab === 'categories' && selectedCategory) {
      return [
        { label: 'Kategori Vendor', onClick: () => navigate(TAB_PATHS.categories) },
        { label: 'Detail Kategori' },
      ];
    }
    if (activeTab === 'history' && historyDetail) {
      return [{ label: 'Arsip', onClick: closeHistoryDetail }, { label: 'Detail Arsip' }];
    }
    return undefined;
  };

  const activityContext = (
    projectId: string,
    categoryId: string,
    title: string,
    kind: NotificationKind,
  ): ActivityContext => ({
    projectId,
    categoryId,
    actor: formatActor(userProfile.email, data?.userNamesByEmail),
    title,
    kind,
  });

  const vendorNameOf = (vendorId: string) =>
    vendors.find((vendor) => vendor.id === vendorId)?.name ?? 'vendor ini';

  const categoryNameOf = (categoryId: string) =>
    categories.find((category) => category.id === categoryId)?.name ?? 'kategori';

  const handleCreateCategory = async (name: string) => {
    const res = await procurementApi.addCategory(name);
    applyBootstrapUpdate((current) => ({
      ...current,
      categories: current.categories.some((category) => category.id === res.category.id)
        ? current.categories
        : [...current.categories, res.category],
    }));
    pushToast(`Kategori "${res.category.name}" berhasil ditambahkan.`);
    refreshAfterMutation();
    return res.category;
  };

  const handleAddCategory = async (name: string) => {
    await handleCreateCategory(name);
  };

  const handleDeleteCategory = async (id: string) => {
    await procurementApi.deleteCategory(id);
    applyBootstrapUpdate((current) => ({
      ...current,
      categories: current.categories.filter((category) => category.id !== id),
    }));
    pushToast('Kategori berhasil dihapus.');
    refreshAfterMutation();
  };

  const handleUpdateCategory = async (id: string, name: string) => {
    const res = await procurementApi.updateCategory(id, name);
    applyBootstrapUpdate((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === id ? res.category : category,
      ),
    }));
    pushToast(`Kategori "${res.category.name}" berhasil diperbarui.`);
  };

  const handleSaveProject = async (input: ProjectFormValues) => {
    if (input.id) {
      const res = await procurementApi.updateProject({
        id: input.id,
        name: input.name,
        comparisonSheetUrl: input.comparisonSheetUrl,
        attachment: input.attachment,
      });
      assertAttachmentUploaded(
        input.attachment,
        res.project.comparisonSheetUrl,
      );
      applyBootstrapUpdate((current) => ({
        ...current,
        projects: current.projects.map((project) =>
          project.id === input.id
            ? {
              ...project,
              name: input.name,
              comparisonSheetUrl: res.project.comparisonSheetUrl,
            }
            : project,
        ),
      }));
      pushToast(`Proyek "${input.name}" berhasil diperbarui.`);
    } else {
      const res = await procurementApi.addProject({
        name: input.name,
        comparisonSheetUrl: input.comparisonSheetUrl,
        attachment: input.attachment,
      });
      assertAttachmentUploaded(input.attachment, res.project.comparisonSheetUrl);
      applyBootstrapUpdate((current) => ({
        ...current,
        projects: [...current.projects, res.project],
      }));
      pushToast(`Proyek "${res.project.name}" berhasil ditambahkan.`);
    }
    refreshAfterMutation();
  };

  const handleCreateVendor = async (input: VendorFormValues) => {
    const res = await procurementApi.addVendor({
      name: input.name,
      categoryId: input.categoryId,
      pic: input.pic,
      description: input.description,
      chatContact: input.chatContact,
    });
    applyBootstrapUpdate((current) => ({
      ...current,
      vendors: [...current.vendors, res.vendor],
    }));
    pushToast(`Vendor "${res.vendor.name}" berhasil didaftarkan.`);
    refreshAfterMutation();
    return res.vendor;
  };

  const handleSaveVendor = async (input: VendorFormValues) => {
    if (!input.id) {
      await handleCreateVendor(input);
      return;
    }
    await procurementApi.updateVendor({
      id: input.id,
      name: input.name,
      categoryId: input.categoryId,
      pic: input.pic,
      description: input.description,
      chatContact: input.chatContact,
    });
    applyBootstrapUpdate((current) => ({
      ...current,
      vendors: current.vendors.map((vendor) =>
        vendor.id === input.id
          ? {
            ...vendor,
            name: input.name,
            categoryId: input.categoryId || vendor.categoryId,
            pic: input.pic,
            description: input.description,
            chatContact: input.chatContact,
          }
          : vendor,
      ),
    }));
    pushToast(`Data vendor "${input.name}" berhasil diperbarui.`);
    refreshAfterMutation();
  };

  const handleDeleteVendor = async (vendorId: string) => {
    const result = await procurementApi.deleteVendor(vendorId);
    applyBootstrapUpdate((current) => ({
      ...current,
      vendors: current.vendors.filter((vendor) => vendor.id !== vendorId),
      quotes: current.quotes.filter((quote) => quote.vendorId !== vendorId),
      vendorHistorySummaries: current.vendorHistorySummaries?.filter(
        (summary) => summary.vendorId !== vendorId,
      ),
    }));
    pushToast(
      result.storageCleaned
        ? 'Vendor berhasil dihapus.'
        : 'Vendor berhasil dihapus, tetapi sebagian file bukti ulasan belum berhasil dibersihkan.',
      result.storageCleaned ? 'success' : 'error',
    );
    refreshAfterMutation();
  };

  const handleSaveQuote = async (input: QuoteFormValues) => {
    if (input.id) {
      const existing = quotes.find((quote) => quote.id === input.id);
      const res = await procurementApi.updateQuote({
        id: input.id,
        amount: input.amount,
        status: input.status,
        notes: input.notes,
        originalQuoteUrl: input.originalQuoteUrl,
        attachment: input.attachment,
      });
      assertAttachmentUploaded(
        input.attachment,
        res.quote.originalQuoteUrl,
      );
      applyBootstrapUpdate((current) => ({
        ...current,
        quotes: current.quotes.map((quote) =>
          quote.id === input.id ? { ...quote, ...res.quote } : quote,
        ),
      }));
      if (existing) {
        await reviews.markRevised({
          ...activityContext(
            existing.projectId,
            existing.categoryId,
            `Penawaran ${vendorNameOf(existing.vendorId)} direvisi`,
            'quote_revised',
          ),
          quoteId: existing.id,
        });
      }
      pushToast('Penawaran berhasil diperbarui.');
    } else {
      const res = await procurementApi.addQuote({
        vendorId: input.vendorId,
        projectId: input.projectId,
        categoryId: input.categoryId,
        amount: input.amount,
        status: input.status,
        notes: input.notes,
        originalQuoteUrl: input.originalQuoteUrl,
        attachment: input.attachment,
      });
      assertAttachmentUploaded(input.attachment, res.quote.originalQuoteUrl);
      applyBootstrapUpdate((current) => ({
        ...current,
        quotes: [...current.quotes, res.quote],
      }));
      pushToast('Penawaran vendor berhasil ditambahkan.');
    }
    refreshAfterMutation();
  };

  const handleDeleteQuote = async (quoteId: string) => {
    await procurementApi.deleteQuote(quoteId);
    applyBootstrapUpdate((current) => ({
      ...current,
      quotes: current.quotes.filter((quote) => quote.id !== quoteId),
    }));
    pushToast('Penawaran berhasil dihapus.');
    refreshAfterMutation();
  };

  const handleApproveQuote = async (quoteId: string) => {
    const res = await procurementApi.approveQuote(quoteId);
    applyBootstrapUpdate((current) => ({
      ...current,
      quotes: current.quotes.map((quote) => {
        if (
          quote.projectId !== res.projectId ||
          quote.categoryId !== res.categoryId ||
          quote.archivedAt ||
          quote.vendorArchivedAt
        ) {
          return quote;
        }
        return quote.id === res.quoteId
          ? {
            ...quote,
            status: 'approved',
            approvedAt: res.approvedAt,
            approvedBy: res.approvedBy,
          }
          : { ...quote, status: 'rejected', approvedAt: null, approvedBy: null };
      }),
      hiddenApprovals: current.hiddenApprovals?.filter(
        (approval) =>
          approval.projectId !== res.projectId || approval.categoryId !== res.categoryId,
      ),
    }));
    pushToast('Penawaran telah disetujui (ACC).');
    refreshAfterMutation();
  };

  const handleCancelApproval = async (
    projectId: string,
    categoryId: string,
    quoteIds: string[],
  ) => {
    await procurementApi.cancelApproval(projectId, categoryId);
    applyBootstrapUpdate((current) => ({
      ...current,
      quotes: current.quotes.map((quote) =>
        quote.projectId === projectId &&
          quote.categoryId === categoryId &&
          !quote.vendorArchivedAt &&
          (quote.status === 'approved' || quote.status === 'rejected')
          ? { ...quote, status: 'submitted', approvedAt: null, approvedBy: null }
          : quote,
      ),
      hiddenApprovals: current.hiddenApprovals?.filter(
        (approval) =>
          approval.projectId !== projectId || approval.categoryId !== categoryId,
      ),
    }));
    await reviews.resetPackage({
      ...activityContext(
        projectId,
        categoryId,
        `Persetujuan kategori ${categoryNameOf(categoryId)} dibatalkan`,
        'approval_cancelled',
      ),
      quoteIds,
    });
    pushToast('Persetujuan kategori berhasil dibatalkan.', 'info');
    refreshAfterMutation();
  };

  const handleSubmitReview = async (row: QuoteRow, values: ReviewFormValues) => {
    const vendorName = row.vendor?.name ?? 'vendor ini';
    await reviews.submitReview({
      ...activityContext(
        row.quote.projectId,
        row.quote.categoryId,
        `Review penawaran ${vendorName}: ${getReviewAspectLabel(values.aspect)}`,
        'quote_reviewed',
      ),
      ...values,
      quoteId: row.quote.id,
    });
    pushToast(`Review untuk "${vendorName}" berhasil dikirim.`);
  };

  const handleArchivePackage = async (projectId: string, categoryId: string) => {
    const res = await procurementApi.archivePackage(projectId, categoryId);
    const project = projects.find((item) => item.id === projectId);
    const archivedQuotes = quotes
      .filter((quote) => quote.projectId === projectId && quote.categoryId === categoryId)
      .map((quote) => ({
        ...quote,
        archivedAt: res.archivedAt,
        archivedBy: res.archivedBy,
      }));
    applyBootstrapUpdate((current) => ({
      ...current,
      quotes: current.quotes.filter(
        (quote) => quote.projectId !== projectId || quote.categoryId !== categoryId,
      ),
      hiddenApprovals: [
        ...(current.hiddenApprovals ?? []).filter(
          (approval) =>
            approval.projectId !== projectId || approval.categoryId !== categoryId,
        ),
        ...archivedQuotes
          .filter((quote) => quote.status === 'approved' && !quote.vendorArchivedAt)
          .map((quote) => ({
            projectId: quote.projectId,
            categoryId: quote.categoryId,
            vendorId: quote.vendorId,
          })),
      ],
    }));
    setHistoryData((current) => {
      if (!current) return current;
      const historyQuotes = new Map(
        [
          ...current.quotes.filter(
            (quote) => quote.projectId !== projectId || quote.categoryId !== categoryId,
          ),
          ...archivedQuotes,
        ].map((quote) => [quote.id, quote]),
      );
      return {
        projects:
          current.projects.some((item) => item.id === projectId) || !project
            ? current.projects
            : [...current.projects, project],
        quotes: [...historyQuotes.values()],
      };
    });
    pushToast('Kategori pekerjaan berhasil diarsipkan.');
    refreshAfterMutation();
  };

  const handleUnarchivePackage = async (projectId: string, categoryId: string) => {
    await procurementApi.unarchivePackage(projectId, categoryId);
    const restoredQuotes: Quote[] = (historyData?.quotes ?? [])
      .filter((quote) => quote.projectId === projectId && quote.categoryId === categoryId)
      .map((quote) => ({ ...quote, archivedAt: null, archivedBy: null }));
    const restoredIds = new Set(restoredQuotes.map((quote) => quote.id));
    applyBootstrapUpdate((current) => ({
      ...current,
      quotes: [
        ...current.quotes.filter((quote) => !restoredIds.has(quote.id)),
        ...restoredQuotes,
      ],
      hiddenApprovals: current.hiddenApprovals?.filter(
        (approval) =>
          approval.projectId !== projectId || approval.categoryId !== categoryId,
      ),
    }));
    setHistoryData((current) => {
      if (!current) return current;
      const remainingQuotes = current.quotes.filter((quote) => !restoredIds.has(quote.id));
      const projectIdsWithHistory = new Set(remainingQuotes.map((quote) => quote.projectId));
      return {
        projects: current.projects.filter(
          (project) => project.archivedAt || projectIdsWithHistory.has(project.id),
        ),
        quotes: remainingQuotes,
      };
    });
    pushToast('Kategori dikembalikan ke daftar proyek aktif.', 'info');
    refreshAfterMutation();
  };

  const handleArchiveVendorQuote = async (quoteId: string) => {
    const res = await procurementApi.archiveVendorQuote(quoteId);
    applyBootstrapUpdate((current) => ({
      ...current,
      quotes: current.quotes.map((quote) =>
        quote.id === quoteId ? { ...quote, ...res.quote } : quote,
      ),
    }));
    pushToast('Vendor diarsipkan di Per Proyek dan tidak dimasukkan ke Arsip.');
    refreshAfterMutation();
  };

  const handleUnarchiveVendorQuote = async (quoteId: string) => {
    const res = await procurementApi.unarchiveVendorQuote(quoteId);
    applyBootstrapUpdate((current) => ({
      ...current,
      quotes: current.quotes.map((quote) =>
        quote.id === quoteId ? { ...quote, ...res.quote } : quote,
      ),
    }));
    pushToast('Vendor dikembalikan ke daftar penawaran aktif.', 'info');
    refreshAfterMutation();
  };

  const handleArchiveProject = async (projectId: string) => {
    const res = await procurementApi.archiveProject(projectId);
    applyBootstrapUpdate((current) => ({
      ...current,
      projects: current.projects.map((project) =>
        project.id === projectId
          ? { ...project, archivedAt: res.archivedAt, archivedBy: res.archivedBy }
          : project,
      ),
    }));
    const archivedProject = projects.find((project) => project.id === projectId);
    if (archivedProject) {
      setHistoryData((current) => {
        if (!current) return current;
        const projectQuotes = new Map(
          [
            ...current.quotes.filter((quote) => quote.projectId === projectId),
            ...quotes.filter((quote) => quote.projectId === projectId),
          ].map((quote) => [quote.id, quote]),
        );
        return {
          projects: [
            ...current.projects.filter((project) => project.id !== projectId),
            { ...archivedProject, archivedAt: res.archivedAt, archivedBy: res.archivedBy },
          ],
          quotes: [
            ...current.quotes.filter((quote) => quote.projectId !== projectId),
            ...projectQuotes.values(),
          ],
        };
      });
    }
    pushToast('Proyek berhasil diarsipkan.');
    refreshAfterMutation();
  };

  const handleUnarchiveProject = async (projectId: string) => {
    await procurementApi.unarchiveProject(projectId);
    const projectQuotes = historyData?.quotes.filter(
      (quote) => quote.projectId === projectId && !quote.archivedAt,
    ) ?? [];
    applyBootstrapUpdate((current) => ({
      ...current,
      projects: current.projects.map((project) =>
        project.id === projectId ? { ...project, archivedAt: null, archivedBy: null } : project,
      ),
      quotes: [
        ...current.quotes.filter((quote) => quote.projectId !== projectId),
        ...(historyData
          ? projectQuotes
          : current.quotes.filter(
            (quote) => quote.projectId === projectId && !quote.archivedAt,
          )),
      ],
    }));
    setHistoryData((current) => {
      if (!current) return current;
      const remainingQuotes = current.quotes.filter(
        (quote) => quote.projectId !== projectId || Boolean(quote.archivedAt),
      );
      const projectStillHasHistory = remainingQuotes.some((quote) => quote.projectId === projectId);
      return {
        projects: current.projects
          .map((project) =>
            project.id === projectId
              ? { ...project, archivedAt: null, archivedBy: null }
              : project,
          )
          .filter((project) => project.id !== projectId || projectStillHasHistory),
        quotes: remainingQuotes,
      };
    });
    pushToast('Proyek dikembalikan ke daftar proyek aktif.', 'info');
    refreshAfterMutation();
  };

  const handleFinishProject = async (projectId: string) => {
    const result = await procurementApi.finishProject(projectId);
    applyBootstrapUpdate((current) => ({
      ...current,
      projects: current.projects.map((project) =>
        project.id === projectId
          ? {
            ...project,
            finishedAt: result.finishedAt,
            finishedBy: result.finishedBy,
          }
          : project,
      ),
    }));
    setHistoryData((current) => current
      ? {
        ...current,
        projects: current.projects.map((project) =>
          project.id === projectId
            ? {
              ...project,
              finishedAt: result.finishedAt,
              finishedBy: result.finishedBy,
            }
            : project,
        ),
      }
      : current);
    pushToast('Proyek berhasil diselesaikan.');
    refreshAfterMutation();
  };

  const handleReopenProject = async (projectId: string) => {
    const result = await procurementApi.reopenProject(projectId);
    applyBootstrapUpdate((current) => ({
      ...current,
      projects: current.projects.map((project) =>
        project.id === projectId
          ? {
            ...project,
            finishedAt: result.finishedAt,
            finishedBy: result.finishedBy,
          }
          : project,
      ),
    }));
    setHistoryData((current) => current
      ? {
        ...current,
        projects: current.projects.map((project) =>
          project.id === projectId
            ? {
              ...project,
              finishedAt: result.finishedAt,
              finishedBy: result.finishedBy,
            }
            : project,
        ),
      }
      : current);
    pushToast('Proyek berhasil dibuka kembali.', 'info');
    refreshAfterMutation();
  };

  const projectDetailActions: ProjectDetailActions = {
    saveProject: handleSaveProject,
    saveQuote: handleSaveQuote,
    createVendor: handleCreateVendor,
    createCategory: handleCreateCategory,
    deleteQuote: handleDeleteQuote,
    archiveQuote: handleArchiveVendorQuote,
    restoreQuote: handleUnarchiveVendorQuote,
    archivePackage: handleArchivePackage,
    archiveProject: handleArchiveProject,
    restoreProject: handleUnarchiveProject,
    finishProject: handleFinishProject,
    reopenProject: handleReopenProject,
    approveQuote: handleApproveQuote,
    cancelApproval: handleCancelApproval,
    submitReview: handleSubmitReview,
  };

  return (
    <>
      <AppLayout
        user={userProfile}
        activeTab={activeTab}
        breadcrumbs={resolveBreadcrumbs()}
        headerActions={
          <NotificationCenter
            email={userProfile.email}
            role={userProfile.role}
            quotes={quotes}
            vendors={vendors}
            projects={projects}
            categories={categories}
            activity={reviews.snapshot.activity}
            onOpenProject={openProjectDetail}
          />
        }
        onNavigate={handleNavigate}
        onSignOut={() => void handleSignOut()}
      >
        <Routes>
          <Route
            path="/categories"
            element={
              <CategoriesPage
                role={userProfile.role}
                categories={categories}
                vendors={vendors}
                onAdd={handleAddCategory}
                onUpdate={handleUpdateCategory}
                onDelete={handleDeleteCategory}
                onView={openCategoryDetail}
                onNotify={pushToast}
              />
            }
          />
          <Route
            path="/categories/:categoryId"
            element={
              selectedCategory ? (
                <CategoryDetailPage
                  key={selectedCategory.id}
                  role={userProfile.role}
                  category={selectedCategory}
                  categories={categories}
                  vendors={vendors}
                  projects={projects}
                  quotes={quotes}
                  vendorHistorySummaries={data.vendorHistorySummaries}
                  onUpdate={handleUpdateCategory}
                  onDelete={handleDeleteCategory}
                  onOpenVendor={openVendorDetail}
                  onNotify={pushToast}
                />
              ) : (
                <Navigate to={TAB_PATHS.categories} replace />
              )
            }
          />
          <Route
            path="/projects"
            element={
              <ProjectsPage
                role={userProfile.role}
                projects={projects}
                quotes={quotes}
                vendors={vendors}
                categories={categories}
                history={history}
                onView={openProjectDetail}
                onSaveProject={handleSaveProject}
                onArchiveProject={handleArchiveProject}
                onRestoreProject={handleUnarchiveProject}
                onNotify={pushToast}
              />
            }
          />
          <Route
            path="/projects/:projectId"
            element={
              selectedProject ? (
                <ProjectDetailPage
                  key={selectedProject.id}
                  role={userProfile.role}
                  userNamesByEmail={data.userNamesByEmail}
                  project={selectedProject}
                  activeProjects={activeProjects}
                  categories={categories}
                  vendors={vendors}
                  quotes={quotes}
                  history={history}
                  reviews={reviews.snapshot}
                  actions={projectDetailActions}
                  onNotify={pushToast}
                />
              ) : (
                <Navigate to={TAB_PATHS.projects} replace />
              )
            }
          />
          <Route
            path="/vendors"
            element={
              <VendorsPage
                role={userProfile.role}
                vendors={vendors}
                categories={categories}
                projects={projects}
                quotes={quotes}
                vendorHistorySummaries={data.vendorHistorySummaries}
                onSave={handleSaveVendor}
                onDelete={handleDeleteVendor}
                onCreateCategory={handleCreateCategory}
                onView={openVendorDetail}
                onNotify={pushToast}
              />
            }
          />
          <Route
            path="/vendors/:vendorId"
            element={
              selectedVendor ? (
                <VendorDetailPage
                  key={selectedVendor.id}
                  role={userProfile.role}
                  currentUserEmail={userProfile.email}
                  userNamesByEmail={data.userNamesByEmail}
                  vendor={selectedVendor}
                  categories={categories}
                  projects={projects}
                  quotes={quotes}
                  historyQuotes={historyData?.quotes ?? null}
                  historyLoading={historyLoading}
                  historyError={historyLoadError}
                  onLoadHistory={requestHistoryData}
                  onSave={handleSaveVendor}
                  onCreateCategory={handleCreateCategory}
                  onOpenProject={openProjectDetail}
                  onNotify={pushToast}
                />
              ) : (
                <Navigate to={TAB_PATHS.vendors} replace />
              )
            }
          />
          <Route
            path="/history/*"
            element={
              <HistoryPage
                role={userProfile.role}
                userNamesByEmail={data.userNamesByEmail}
                reviews={reviews.snapshot}
                history={historyData}
                loading={historyLoading}
                error={historyLoadError}
                categories={categories}
                vendors={vendors}
                detail={historyDetail}
                onOpenDetail={openHistoryDetail}
                onCloseDetail={closeHistoryDetail}
                onRetry={requestHistoryData}
                onRestoreProject={handleUnarchiveProject}
                onRestorePackage={handleUnarchivePackage}
                onOpenProject={openProjectDetail}
                onNotify={pushToast}
              />
            }
          />
          <Route path="*" element={<Navigate to={TAB_PATHS.projects} replace />} />
        </Routes>
      </AppLayout>

      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${toast.tone === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : toast.tone === 'info'
                  ? 'border-[#fde7c2] bg-[#fde7c2] text-[#0a172e]'
                  : 'border-[#033367]/20 bg-[#0a172e] text-white'
                }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{toast.text}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setToasts((prev) => prev.filter((item) => item.id !== toast.id))
                }
                aria-label="Tutup notifikasi"
                className="opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}