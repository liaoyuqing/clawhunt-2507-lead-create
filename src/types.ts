export type LeadType = "enterprise" | "individual";

export type Channel = "website" | "event" | "referral" | "call" | "field";

export type SpaceType = "office" | "flex" | "meeting" | "venue" | "showroom";

export type DupLocation = "public" | "private" | "member";

export type DupStatus = "idle" | "checking" | "clean" | "hit" | "error";

export type DupSource = "company" | "phone";

export interface DupRecord {
  id: string;
  leadName: string;
  owner: string;
  location: DupLocation;
  site: string;
  updatedAt: string;
}

export interface DupResult {
  status: DupStatus;
  source?: DupSource;
  record?: DupRecord;
  message?: string;
  checkedAt?: string;
}

export interface LeadValues {
  leadType: LeadType;
  companyName: string;
  creditCode: string;
  contactName: string;
  jobTitle: string;
  phone: string;
  channel: Channel | "";
  referrer: string;
  spaceType: SpaceType | "";
  areaMin: string;
  areaMax: string;
  moveInDate: string;
  budgetRange: string;
  remark: string;
}

export type FieldKey = keyof LeadValues;

export type FieldErrors = Partial<Record<FieldKey, string>>;

export interface SavedLead {
  id: string;
  values: LeadValues;
  savedAt: string;
  duplicateFlag: boolean;
  duplicateSummary: string;
  dupCheckedAt: string;
}

export interface LogEntry {
  time: string;
  kind: "form" | "dup" | "save" | "action" | "error";
  text: string;
}

export type DupOverride = "auto" | "hit-public" | "hit-private" | "hit-member" | "error";
export type SaveOverride = "auto" | "ok" | "error";
