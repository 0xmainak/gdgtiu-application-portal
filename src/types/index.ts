import { Types } from 'mongoose';

export type ApplicationFieldType = 'STRING' | 'LONG_TEXT' | 'INTEGER' | 'PHONE' | 'EMAIL' | 'URL' | 'SELECT';
export type AutofillSource = 'NONE' | 'NAME' | 'EMAIL' | 'PASSOUT_YEAR';

export type FieldRequirementType = 'ALL' | 'CATEGORY' | 'OPTIONAL';

export interface ApplicationField {
  id: string;
  key: string;
  label: string;
  type: ApplicationFieldType;
  required: boolean; // Keep for backward compatibility, maybe change meaning to "required for all"
  requiredType: FieldRequirementType;
  requiredCategoryIds?: string[];
  order: number;
  description?: string;
  placeholder?: string;
  autofill: AutofillSource;
  options?: string[]; // choices for SELECT fields
}

export type ApplicationStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export type ReviewStatus = 'PENDING' | 'SHORTLISTED' | 'REJECTED' | 'REVIEW_LATER';

// Interview attendance for shortlisted applicants (independent of ReviewStatus)
export type AttendanceStatus = 'NOT_MARKED' | 'ATTENDED' | 'NO_SHOW';
