import { delay } from '@/lib/async';

const LATENCY_MS = 300;

export async function updateCategoryDummy(id: string, name: string) {
  await delay(LATENCY_MS);
  return { id, name };
}