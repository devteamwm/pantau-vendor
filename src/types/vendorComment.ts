export type VendorRating = 1 | 2 | 3 | 4 | 5;
export type VendorAssessment = VendorRating | 'good' | 'bad';

export interface VendorCommentDocument {
  name: string;
  url: string;
}

export interface VendorComment {
  id: string;
  vendorId: string;
  assessment: VendorAssessment;
  text: string;
  images: string[];
  documents?: VendorCommentDocument[];
  createdAt: string;
  createdBy: string;
}

export interface VendorCommentFormValues {
  assessment: VendorRating;
  text: string;
  files: File[];
}

export interface VendorCommentInput extends VendorCommentFormValues {
  vendorId: string;
  createdBy: string;
}