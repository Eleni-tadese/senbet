import axiosInstance from "../../lib/axios";

type Named = { id: number; name: string; name_am: string | null };
export type LessonStatus = "PLANNED" | "TAUGHT" | "SKIPPED";
export type Lesson = {
  id: number; year: number; level: Named; subject: Named | null; date: string; start_time: string | null;
  topic: string; note: string | null; status: LessonStatus; teacher: { id: number; full_name: string } | null;
  /** true when I may change this lesson */
  can_edit: boolean;
  /** how many members were written down for this lesson (only sent to its teacher) */
  attendance_taken?: number;
};
export type AttendanceStatus = "PRESENT" | "LATE" | "EXCUSED" | "ABSENT";
export type MyAttendance = {
  year: number | null;
  /** rate is null when there are no lessons yet */
  summary: { present: number; late: number; excused: number; absent: number; total: number; rate: number | null };
  rows: { status: AttendanceStatus; note: string | null; lesson: { id: number; date: string; topic: string; level: Named; subject: Named | null } }[];
};
export type AttendanceSheet = {
  lesson: Omit<Lesson, "can_edit">;
  /** null when attendance can be taken; otherwise the reason it cannot */
  locked: string | null;
  summary: { present: number; late: number; excused: number; absent: number };
  rows: { user: { id: number; full_name: string; gender: string | null }; status: AttendanceStatus | null; note: string | null }[];
};
/** What I teach this year: a level, with one subject or the whole level (subject null). */
export type MyTeaching = { id: number; year: number; level: Named; subject: Named | null };
export type SubjectChoice = Named & { levels: number[] };

export const lessonsApi = {
  mine: () => axiosInstance.get<MyTeaching[]>("/api/teaching/mine/").then((r) => r.data),
  list: (level: number) => axiosInstance.get<Lesson[]>("/api/lessons/", { params: { level } }).then((r) => r.data),
  add: (body: Record<string, unknown>) => axiosInstance.post<Lesson>("/api/lessons/", body).then((r) => r.data),
  change: (id: number, body: Record<string, unknown>) => axiosInstance.patch<Lesson>(`/api/lessons/${id}/`, body).then((r) => r.data),
  remove: (id: number) => axiosInstance.delete(`/api/lessons/${id}/`).then(() => undefined),
  myAttendance: () => axiosInstance.get<MyAttendance>("/api/attendance/mine/").then((r) => r.data),
  attendance: (lesson: number) => axiosInstance.get<AttendanceSheet>(`/api/lessons/${lesson}/attendance/`).then((r) => r.data),
  saveAttendance: (lesson: number, entries: unknown[]) => axiosInstance.put<AttendanceSheet>(`/api/lessons/${lesson}/attendance/`, { entries }).then((r) => r.data),
  levels: () => axiosInstance.get<Named[]>("/api/levels/").then((r) => r.data),
  subjects: (level: number) => axiosInstance.get<SubjectChoice[]>("/api/subjects/", { params: { level } }).then((r) => r.data),
};
