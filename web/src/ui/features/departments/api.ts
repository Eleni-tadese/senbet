import axiosInstance from "../../lib/axios";

export type ServingStatus = "REQUESTED" | "SERVING" | "DECLINED" | "LEFT";

export type Department = {
  id: number; name: string; name_am: string | null; summary: string | null; description: string | null;
  is_active: boolean; photo?: string | null; head: { id: number; full_name: string } | null; members: number;
  /** where I stand in this department (null = nothing yet) */
  my_status: ServingStatus | null;
  /** true when I may manage its people (I lead it, or I am the administrator or chairperson) */
  can_manage: boolean;
  /** requests waiting for an answer; only sent to those who may answer */
  waiting?: number;
};

export type DepartmentPerson = {
  user: { id: number; full_name: string; gender: string | null; phone: string | null; level: { id: number; name: string; name_am: string | null } | null };
  status: ServingStatus; note: string | null; joined_on: string | null; left_on: string | null;
};

export type Candidate = { id: number; full_name: string; level: { id: number; name: string; name_am: string | null } | null };

const D = "/api/departments";

export const departmentsApi = {
  list: () => axiosInstance.get<Department[]>(`${D}/`).then((r) => r.data),
  ask: (id: number, note: string) => axiosInstance.post(`${D}/${id}/request/`, { note }).then((r) => r.data),
  cancel: (id: number) => axiosInstance.delete(`${D}/${id}/request/`).then((r) => r.data),
  leave: (id: number) => axiosInstance.post(`${D}/${id}/leave/`).then((r) => r.data),
  people: (id: number) => axiosInstance.get<DepartmentPerson[]>(`${D}/${id}/members/`).then((r) => r.data),
  add: (id: number, user: number) => axiosInstance.post<DepartmentPerson>(`${D}/${id}/members/`, { user }).then((r) => r.data),
  decide: (id: number, user: number, action: "accept" | "decline" | "remove") =>
    axiosInstance.patch<DepartmentPerson>(`${D}/${id}/members/${user}/`, { action }).then((r) => r.data),
  candidates: (id: number, search: string) => axiosInstance.get<Candidate[]>(`${D}/${id}/candidates/`, { params: { search } }).then((r) => r.data),
};
