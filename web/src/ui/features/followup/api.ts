import axiosInstance from "../../lib/axios";

type Named = { id: number; name: string; name_am: string | null };
type Person = { id: number; full_name: string };
export type CaseStatus = "OPEN" | "RETURNED" | "INACTIVE" | "LEFT";
export const REASONS = ["UNKNOWN", "SCHOOL", "WORK", "MOVED", "FAMILY", "HEALTH", "MONEY", "SPIRITUAL", "OTHER"] as const;
export const KINDS = ["CALL", "HOME_VISIT", "CHURCH_TALK", "COUNSELLING", "FAMILY_TALK", "REFERRAL"] as const;
export type FollowupCase = {
  id: number; status: CaseStatus; reason: (typeof REASONS)[number];
  opened_at: string; closed_at: string | null; closing_note: string | null;
  member: { id: number; full_name: string; gender: string | null; phone: string | null; level: Named | null; guardian_name: string | null; guardian_phone: string | null; status: string };
  assigned_to: Person | null; opened_by: Person | null; closed_by: Person | null;
  /** how many tries were written down, and in how many the member or family was really reached */
  tries: number; reached: number; last_action: string | null;
  /** sent only on the page of one case */
  actions?: { id: number; kind: (typeof KINDS)[number]; date: string; reached: boolean; note: string | null; recorded_by: Person | null }[];
};

export const followupApi = {
  cases: (state: "open" | "closed") => axiosInstance.get<FollowupCase[]>("/api/followup/cases/", { params: { state } }).then((r) => r.data),
  servants: () => axiosInstance.get<{ id: number; full_name: string }[]>("/api/followup/servants/").then((r) => r.data),
  open: (user: number) => axiosInstance.post<FollowupCase>("/api/followup/cases/", { user }).then((r) => r.data),
  one: (id: number) => axiosInstance.get<FollowupCase>(`/api/followup/cases/${id}/`).then((r) => r.data),
  change: (id: number, body: Record<string, unknown>) => axiosInstance.patch<FollowupCase>(`/api/followup/cases/${id}/`, body).then((r) => r.data),
  addTry: (id: number, body: Record<string, unknown>) => axiosInstance.post<FollowupCase>(`/api/followup/cases/${id}/actions/`, body).then((r) => r.data),
};

/** The day (in Ethiopia, UTC+3) of a moment the server sent, as "YYYY-MM-DD". */
export const dayInEthiopia = (moment: string) => new Date(new Date(moment).getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);

export const STATUS_TONE: Record<CaseStatus, "amber" | "green" | "muted" | "red"> = { OPEN: "amber", RETURNED: "green", INACTIVE: "red", LEFT: "muted" };
