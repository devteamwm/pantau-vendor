import { delay } from '@/lib/async';
import { compressImage } from '@/lib/images';
import { readStorage, writeStorage } from '@/lib/storage';
import type { VendorComment } from '@/types/vendorComment';
import type { VendorCommentService } from './types';

const STORAGE_KEY = 'pantau-vendor:vendor-comments:v1';
const LATENCY_MS = 200;
const STORAGE_FULL_MESSAGE =
  'Penyimpanan browser penuh. Hapus ulasan lama atau kurangi jumlah foto.';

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
    const images = await Promise.all(input.files.map(compressImage));
    const comment: VendorComment = {
      id: crypto.randomUUID(),
      vendorId: input.vendorId,
      assessment: input.assessment,
      text: input.text,
      images,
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