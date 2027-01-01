import axiosInstance from "../../lib/axios";

type Named = { id: number; name: string; name_am: string | null };
export const EVENT_KINDS = ["FEAST", "TRIP", "CONFERENCE", "TRAINING", "ANNUAL_DAY", "ASSEMBLY", "HYMN_PRACTICE", "OTHER"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";
export type SchoolEvent = {
  id: number; title: string; title_am: string | null; kind: EventKind; description: string | null; place: string | null;
  /** the day and clock time in Ethiopia */
  date: string; start_time: string; end_date: string | null; end_time: string | null;
  /** the exact moments it starts and ends */
  starts_at: string; ends_at: string | null;
  is_overnight: boolean; status: EventStatus; department: Named | null; created_by: { id: number; full_name: string } | null;
  started: boolean; over: boolean;
  /** true when I may change this event */
  can_edit: boolean;
  /** the parish council's permission letter (only sent to those who manage the event) */
  permission_ref?: string | null;
  /** true when I was written down as present */
  i_attended?: boolean;
  /** how many came (only sent to those who manage the event) */
  attendance_taken?: number;
};

export type EventSheet = {
  event: SchoolEvent;
  /** null when attendance can be taken; otherwise the reason it cannot */
  locked: string | null;
  present: number;
  rows: { user: { id: number; full_name: string; gender: string | null; level: Named | null }; present: boolean }[];
};

export const eventsApi = {
  attendance: (id: number) => axiosInstance.get<EventSheet>(`/api/events/${id}/attendance/`).then((r) => r.data),
  saveAttendance: (id: number, entries: unknown[]) => axiosInstance.put<EventSheet>(`/api/events/${id}/attendance/`, { entries }).then((r) => r.data),
  list: (when: "upcoming" | "past") => axiosInstance.get<{ can_add: boolean; events: SchoolEvent[] }>("/api/events/", { params: { when } }).then((r) => r.data),
  add: (body: Record<string, unknown>) => axiosInstance.post<SchoolEvent>("/api/events/", body).then((r) => r.data),
  change: (id: number, body: Record<string, unknown>) => axiosInstance.patch<SchoolEvent>(`/api/events/${id}/`, body).then((r) => r.data),
  remove: (id: number) => axiosInstance.delete(`/api/events/${id}/`).then(() => undefined),
  departments: () => axiosInstance.get<Named[]>("/api/departments/").then((r) => r.data),
};
