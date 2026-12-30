import axiosInstance from "../../lib/axios";

type Named = { id: number; name: string; name_am: string | null };
export type LessonStatus = "PLANNED" | "TAUGHT" | "SKIPPED";
export type Lesson = {
  id: number; year: number; level: Named; subject: Named | null; date: string; start_time: string | null;
  topic: string; note: string | null; status: LessonStatus; teacher: { id: number; full_name: string } | null;
  /** true when I may change this lesson */
  can_edit: boolean;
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
  levels: () => axiosInstance.get<Named[]>("/api/levels/").then((r) => r.data),
  subjects: (level: number) => axiosInstance.get<SubjectChoice[]>("/api/subjects/", { params: { level } }).then((r) => r.data),
};
