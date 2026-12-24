export type ConfirmTone = 'danger' | 'primary' | 'warning';

export interface ConfirmRequest {
  title: string;
  description: string;
  confirmLabel: string;
  tone: ConfirmTone;
  onConfirm: () => Promise<void>;
}