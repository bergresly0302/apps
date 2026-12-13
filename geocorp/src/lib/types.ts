import type { IconName } from '../components/ui/Icon'

/* Domain types — mirrors the specification's data model (Part C) */

export type SyncState = 'synced' | 'pending' | 'syncing' | 'conflict';

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: IconName;
  count: number;
  description: string;
  /** Optional language-specific display labels; category id remains the stable value. */
  labels?: Partial<Record<'en' | 'ar', string>>;
}

export interface StatusDef {
  id: string;
  name: string;
  tone: 'success' | 'warning' | 'info' | 'neutral' | 'danger' | 'violet';
}

export interface Contact {
  name: string;
  role: string;
  email: string;
  phone: string;
}

/** A photograph or document attached to a company record. */
export interface AttachedFile {
  id: string
  /** Display name of the file or photo. */
  name: string
  /** Bundled asset path; real deployments use the API download URL. */
  src: string
  /** Original relative path inside the imported folder/archive, retained for search and audit. */
  path?: string
  /** Sanitized searchable body text for messages such as imported EML. */
  content?: string
  kind: 'photo' | 'document'
  /** Optional caption shown in the gallery and lightbox. */
  caption?: string
  size?: string
  /** ISO timestamp of capture/upload — used for the gallery ordering label. */
  takenAt?: string
  /** Set transiently when an archive manifest marks this photo as the record's primary image. */
  primary?: boolean
  /** Set transiently when an archive manifest marks this file as the company logo. */
  logo?: boolean
}

export interface Company {
  id: string;
  name: string;
  categoryId: string;
  statusId: string;
  country: string;
  region: string;
  city: string;
  address: string;
  lat: number | null;
  lng: number | null;
  phone: string;
  email: string;
  website: string;
  employees: number | null;
  revenue: number | null;
  description: string;
  tags: string[];
  contacts: Contact[];
  formVersion: number;
  syncState: SyncState;
  updatedAt: string;
  createdAt: string;
  /** Display name of the user who created the record (set at creation time). */
  createdBy?: string;
  archived?: boolean;
  healthScore: number;
  /** Photographs shown in the map popup gallery and the details panel. */
  photos: AttachedFile[];
  /** The one main / primary image of the record; null or a stale id falls back to the first photo. */
  primaryPhotoId?: string | null;
  /** Non-image attachments. */
  documents: AttachedFile[];
  /** Record revision counter — separate from the form definition version. */
  recordVersion: number;
  /** Populated dynamic form values, keyed by field key (rendered in form order). */
  customFields: Record<string, string | number | boolean | string[] | null>;

  /* ----- fields added with the record model (see lib/customFields.ts) ----- */
  /** One-line explanation shown in lists and on the map popup. */
  summary: string;
  /** Administrative area / governorate. */
  governorate: string;
  /** Service or network port, kept as text so "8443/tcp" is valid. */
  port: string;
  /** Optional account details the field list asks for. */
  ipAddress: string;
  username: string;
  /** Shown verbatim in every record view and included in exports. */
  password: string;
  importance: string;
  type: string;
  note: string;
  number: string;
  serialNumber: string;
  registerCode: string;
  /** Company logo, stored like a photograph so it travels with the record. */
  logo?: AttachedFile | null;
}

export interface ActivityItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  at: string;
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral';
}

export interface SyncOperation {
  id: string;
  entity: string;
  entityName: string;
  op: 'create' | 'update' | 'delete';
  device: string;
  queuedAt: string;
  state: SyncState;
  attachment?: string;
}

/* Form builder */
export type FieldType =
  | 'short_text' | 'long_text' | 'integer' | 'decimal' | 'currency' | 'percentage'
  | 'date' | 'time' | 'datetime' | 'boolean' | 'select' | 'multiselect' | 'radio'
  | 'checkbox_group' | 'email' | 'phone' | 'url' | 'rating' | 'address'
  | 'coordinates' | 'image' | 'file' | 'formula' | 'relationship' | 'repeating'
  | 'signature' | 'tags' | 'polygon' | 'auto_number' | 'lookup';

export interface FieldDef {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  archived?: boolean;
  help?: string;
  options?: string[];
  sectionId: string;
}

export interface SectionDef {
  id: string;
  title: string;
  hint?: string;
  collapsed?: boolean;
}

export interface FormDef {
  id: string;
  name: string;
  version: number;
  status: 'draft' | 'published';
  sections: SectionDef[];
  fields: FieldDef[];
  updatedAt: string;
  /** Published versions, oldest first (kept for preview and roll back; last 20). */
  history?: FormVersion[];
}

export interface FormVersion {
  v: number;
  at: string;
  author: string;
  name: string;
  sections: SectionDef[];
  fields: FieldDef[];
  /** e.g. "Rolled back to v2". */
  note?: string;
}

export interface FieldTypeMeta {
  type: FieldType;
  label: string;
  group: string;
  icon: IconName;
  description: string;
  /** Arabic label/description used when the interface language is Arabic. */
  arLabel?: string;
  arDescription?: string;
}
