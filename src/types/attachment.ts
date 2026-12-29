export type AttachmentMode = 'link' | 'upload';

export interface AttachmentValue {
  mode: AttachmentMode;
  link: string;
  file: File | null;
  replace: boolean;
}

export interface AttachmentResolution {
  url: string;
  file?: File;
  error?: string;
}