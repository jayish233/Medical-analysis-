export const factCategories = [
  "allergy",
  "medication",
  "condition",
  "procedure",
  "implant_device",
  "blood_group",
  "lab_result",
  "vital",
  "vaccination",
  "doctor",
  "facility",
  "other",
] as const;

export type FactCategory = (typeof factCategories)[number];

export const reviewStates = [
  "auto_ok",
  "needs_review",
  "confirmed",
  "edited",
  "rejected",
] as const;

export type ReviewState = (typeof reviewStates)[number];

export const reviewReasons = [
  "low_confidence",
  "conflict",
  "voice_source",
  "critical",
] as const;

export type ReviewReason = (typeof reviewReasons)[number];

export const profileStatuses = [
  "draft",
  "processing",
  "needs_review",
  "live",
] as const;

export type ProfileStatus = (typeof profileStatuses)[number];

export const relations = [
  "self",
  "father",
  "mother",
  "spouse",
  "child",
  "other",
] as const;

export type Relation = (typeof relations)[number];

export const sexes = ["male", "female", "other"] as const;

export type Sex = (typeof sexes)[number];

export const documentStatuses = [
  "uploaded",
  "extracting",
  "extracted",
  "failed",
] as const;

export type DocumentStatus = (typeof documentStatuses)[number];

export const docKinds = ["image", "pdf", "voice"] as const;

export type DocKind = (typeof docKinds)[number];

export const docTypes = [
  "prescription",
  "lab_report",
  "discharge_summary",
  "imaging",
  "other",
] as const;

export type DocType = (typeof docTypes)[number];

export type BBox = {
  page: number;
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
};

export type Profile = {
  id: string;
  fullName: string;
  dob: string | null;
  sex: Sex | null;
  relation: Relation;
  status: ProfileStatus;
  createdAt: string;
  updatedAt: string;
};

export type ProfileSummary = Profile & {
  needsReviewCount: number;
  age: number | null;
  documentCount: number;
  factCount: number;
  viewCount: number;
  alertCount: number;
  updatedLabel: string;
  emptyDetail: string | null;
  action: "card" | "review" | "upload";
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
};

export type Document = {
  id: string;
  profileId: string;
  mimeType: string;
  kind: DocKind;
  docType: DocType | null;
  docDate: string | null;
  facility: string | null;
  doctor: string | null;
  status: DocumentStatus;
  error: string | null;
  fileName: string;
};

export type Fact = {
  id: string;
  documentId: string;
  profileId: string;
  category: FactCategory;
  value: string;
  normalized: Record<string, string> | null;
  sourceQuote: string;
  bbox: BBox | null;
  confidence: number;
  source: "document" | "voice";
};

export type ProfileFact = {
  id: string;
  profileId: string;
  category: FactCategory;
  value: string;
  normalized: Record<string, string> | null;
  isCritical: boolean;
  reviewState: ReviewState;
  reviewReason: ReviewReason | null;
  sourceFactIds: string[];
  supersededBy: string | null;
  confirmedAt: string | null;
};

export type PaperLine = { text: string; highlight: boolean };

export type PaperView = {
  header: string;
  meta: string;
  lines: PaperLine[];
};

export type FactSource = {
  factId: string;
  documentId: string;
  quote: string;
  bbox: BBox | null;
  label: string;
  kind: DocKind;
  fileUrl: string | null;
  alt: string;
  paper: PaperView;
};

export type ReviewFact = ProfileFact & {
  sources: FactSource[];
};

export type Alert = {
  id: string;
  profileId: string;
  type: "interaction" | "duplicate" | "allergy_conflict" | "conflict";
  severity: "high" | "medium" | "low";
  origin: "rule" | "ai";
  title: string;
  detail: string;
  factIds: string[];
  dismissedAt: string | null;
};

export type ConflictOption = {
  factId: string;
  value: string;
  sourceLabel: string;
  quote: string;
};

export type Conflict = {
  id: string;
  profileId: string;
  category: FactCategory;
  isCritical: boolean;
  prompt: string;
  options: ConflictOption[];
  resolvedValue: string | null;
};

export type ReviewPayload = {
  profile: Profile;
  facts: ReviewFact[];
  alerts: Alert[];
  conflicts: Conflict[];
};

export type EmergencyContact = {
  id: string;
  profileId: string;
  name: string;
  relation: string;
  phone: string;
  sortOrder: number;
};

export type CardMedication = {
  generic: string;
  brand?: string;
  dose?: string;
  frequency?: string;
  note?: string;
  criticalLabel?: string;
};

export type CardLab = {
  name: string;
  value: string;
  date: string;
};

export type CardSnapshot = {
  name: string;
  age: number | null;
  sex: string | null;
  city: string | null;
  bloodGroup: string | null;
  allergies: string[];
  criticalMeds: CardMedication[];
  medications: CardMedication[];
  conditions: string[];
  implants: string[];
  labs: CardLab[];
  contacts: { name: string; relation: string; phone: string }[];
  verifiedAt: string;
};

export type CardView = {
  id: string;
  cardId: string;
  viewedAt: string;
  uaFamily: string;
};

export type EmergencyCard = {
  id: string;
  profileId: string;
  token: string;
  snapshot: CardSnapshot;
  publishedAt: string;
  revokedAt: string | null;
  views: CardView[];
};

export type ProcessingDocument = {
  id: string;
  fileName: string;
  kind: DocKind;
  status: DocumentStatus;
  message: string;
};

export type ProcessingStatus = {
  profileId: string;
  documents: ProcessingDocument[];
  consolidating: boolean;
  ready: boolean;
};

export type CreateProfileInput = {
  fullName: string;
  dob: string | null;
  sex: Sex | null;
  relation: Relation;
};
