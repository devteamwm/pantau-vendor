import { delay } from '@/lib/async';
import { compressImage } from '@/lib/images';
import { readStorage, writeStorage } from '@/lib/storage';
import { isPdfEvidence } from '@/lib/vendorCommentEvidence';
import type { VendorComment } from '@/types/vendorComment';
import type { VendorCommentService } from './types';

const STORAGE_KEY = 'pantau-vendor:vendor-comments:v1';
const LATENCY_MS = 200;
const STORAGE_FULL_MESSAGE =
  'Penyimpanan browser penuh. Hapus ulasan lama atau kurangi jumlah file bukti.';

function readAll(): VendorComment[] {
  return readStorage<VendorComment[]>(STORAGE_KEY, []);
}

function saveAll(comments: VendorComment[]) {
  if (!writeStorage(STORAGE_KEY, comments)) throw new Error(STORAGE_FULL_MESSAGE);
}

export const dummyVendorCommentService: VendorCommentService = {
  async list(vendorId) {
    await delay(LATENCY_MS);
    return readAll()
      .filter((comment) => comment.vendorId === vendorId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async add(input) {
    await delay(LATENCY_MS);
    const imageFiles = input.files.filter((file) => !isPdfEvidence(file));
    const documentFiles = input.files.filter(isPdfEvidence);
    const [images, documents] = await Promise.all([
      Promise.all(imageFiles.map(compressImage)),
      Promise.all(
        documentFiles.map(async (file) => ({
          name: file.name,
          url: await readFileAsDataUrl(file),
        })),
      ),
    ]);
    const comment: VendorComment = {
      id: crypto.randomUUID(),
      vendorId: input.vendorId,
      assessment: input.assessment,
      text: input.text,
      images,
      documents,
      createdAt: new Date().toISOString(),
      createdBy: input.createdBy,
    };
    saveAll([comment, ...readAll()]);
    return comment;
  },

  async remove(id) {
    await delay(LATENCY_MS);
    saveAll(readAll().filter((comment) => comment.id !== id));
  },
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Dokumen PDF tidak dapat dibaca.'));
    };
    reader.onerror = () => reject(new Error('Dokumen PDF tidak dapat dibaca.'));
    reader.readAsDataURL(file);
  });
}