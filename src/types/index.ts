import { Types } from 'mongoose';

export type ApplicationFieldType = 'STRING' | 'INTEGER' | 'PHONE' | 'EMAIL';
export type AutofillSource = 'NONE' | 'NAME' | 'EMAIL' | 'PASSOUT_YEAR';

export interface ApplicationField {
  id: string;
  key: string;
  label: string;
  type: ApplicationFieldType;
  required: boolean;
  order: number;
  description?: string;
  placeholder?: string;
  autofill: AutofillSource;
}

export type ApplicationStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export type ReviewStatus = 'PENDING' | 'SHORTLISTED' | 'REJECTED' | 'REVIEW_LATER';
