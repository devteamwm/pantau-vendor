export type VendorAssessment = 'good' | 'bad';

export interface VendorComment {
  id: string;
  vendorId: string;
  assessment: VendorAssessment;
  text: string;
  images: string[];
  createdAt: string;
  createdBy: string;
}

export interface VendorCommentFormValues {
  assessment: VendorAssessment;
  text: string;
  files: File[];
}

export interface VendorCommentInput extends VendorCommentFormValues {
  vendorId: string;
  createdBy: string;
}