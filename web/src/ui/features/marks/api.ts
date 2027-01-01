import axiosInstance from "../../lib/axios";

type Named = { id: number; name: string; name_am: string | null };
export const KINDS = ["QUIZ", "ASSIGNMENT", "ORAL", "EXAM", "DIOCESE_EXAM", "NATIONAL_EXAM"] as const;
export type Kind = (typeof KINDS)[number];
export type Assessment = { id: number; year: number; level: Named; subject: Named | null; kind: Kind; title: string; date: string; max_score: number; /** how many members have a score */ marked?: number };
export type MarkSheet = {
  assessment: Assessment;
  /** null when marks can be written; otherwise the reason they cannot */
  locked: string | null;
  rows: { user: { id: number; full_name: string; gender: string | null }; score: number | null; note: string | null }[];
};
export type MyMarks = { year: number | null; /** null when there are no marks yet */ percent: number | null; rows: { score: number; note: string | null; assessment: Assessment }[];
  /** how each of my school years ended, newest first */
  results: { year: number; level: Named; percent: number | null; outcome: "PASSED" | "REPEAT"; next_level: Named | null }[];
  certificates: { id: number; title: string; number: string; issued_on: string; issuer: string }[];
};

export const marksApi = {
  list: (level: number) => axiosInstance.get<Assessment[]>("/api/assessments/", { params: { level } }).then((r) => r.data),
  add: (body: Record<string, unknown>) => axiosInstance.post<Assessment>("/api/assessments/", body).then((r) => r.data),
  change: (id: number, body: Record<string, unknown>) => axiosInstance.patch<Assessment>(`/api/assessments/${id}/`, body).then((r) => r.data),
  remove: (id: number) => axiosInstance.delete(`/api/assessments/${id}/`).then(() => undefined),
  sheet: (id: number) => axiosInstance.get<MarkSheet>(`/api/assessments/${id}/marks/`).then((r) => r.data),
  saveSheet: (id: number, entries: unknown[]) => axiosInstance.put<MarkSheet>(`/api/assessments/${id}/marks/`, { entries }).then((r) => r.data),
  mine: () => axiosInstance.get<MyMarks>("/api/marks/mine/").then((r) => r.data),
};

/** The first message the server sent, whatever its shape. */
export const firstError = (e: any): string | null => {
  const data = e?.response?.data;
  const first = data && typeof data === "object" ? Object.values(data).flat()[0] : null;
  return typeof first === "string" ? first : null;
};
