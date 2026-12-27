import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { FiArrowLeft } from "react-icons/fi";
import { firstApiError } from "../resources/utils";
import { useConfirm } from "../../components/ui/ConfirmProvider";
import SearchBar from "../../components/ui/SearchBar";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";
import { departmentsApi, type Candidate, type Department, type DepartmentPerson } from "./api";

/** The people of one department, for its leader: answer requests, add someone, take someone out. */
const DepartmentPeoplePage = () => {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const departmentId = Number(useParams().id);
  const [department, setDepartment] = useState<Department | null>(null);
  const [people, setPeople] = useState<DepartmentPerson[]>([]);
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [search, setSearch] = useState("");
  const [found, setFound] = useState<Candidate[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [all, rows] = await Promise.all([departmentsApi.list(), departmentsApi.people(departmentId)]);
      setDepartment(all.find((d) => d.id === departmentId) ?? null);
      setPeople(rows);
      setState("ok");
    } catch {
      setState("denied");
    }
  }, [departmentId]);
  useEffect(() => { load(); }, [load]);

  // look for people to add, a moment after the typing stops
  useEffect(() => {
    if (search.trim().length < 2) { setFound([]); return; }
    const timer = setTimeout(() => {
      departmentsApi.candidates(departmentId, search.trim()).then(setFound).catch(() => setFound([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [search, departmentId]);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      toast.success(done);
      await load();
    } catch (e: any) {
      toast.error(firstApiError(e?.response?.data) || t("adm_save_failed", "Could not save."));
    } finally {
      setBusy(false);
    }
  };
  const add = async (c: Candidate) => { await run(() => departmentsApi.add(departmentId, c.id), t("srv_added", { name: c.full_name })); setSearch(""); };
  const decide = (p: DepartmentPerson, action: "accept" | "decline") =>
    run(() => departmentsApi.decide(departmentId, p.user.id, action), action === "accept" ? t("srv_accepted", { name: p.user.full_name }) : t("srv_declined"));
  const remove = async (p: DepartmentPerson) => {
    if (!(await confirm(t("srv_remove_q", { name: p.user.full_name })))) return;
    await run(() => departmentsApi.decide(departmentId, p.user.id, "remove"), t("srv_removed"));
  };

  if (state === "loading") return <Loading />;
  if (state === "denied") return <Empty>{t("srv_not_yours")}</Empty>;

  const waiting = people.filter((p) => p.status === "REQUESTED");
  const serving = people.filter((p) => p.status === "SERVING");
  const left = people.filter((p) => p.status === "LEFT");
  const day = (iso: string | null) => formatEthiopian(iso, i18n.language);
  const who = (p: DepartmentPerson) => (
    <div className="min-w-0">
      <p className="font-medium text-foreground">{p.user.full_name}</p>
      <p className="text-xs text-muted-foreground">
        {[p.user.level ? localName(p.user.level, i18n.language) : null, p.user.phone].filter(Boolean).join(" · ") || "—"}
      </p>
    </div>
  );

  return (
    <div>
      <Link to="/dashboard/service" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80">
        <FiArrowLeft className="h-4 w-4" /> {t("dpt_title")}
      </Link>
      <PageHeader title={department ? localName(department, i18n.language) : t("srv_people")} description={t("srv_people_desc")} />

      <section className="mb-6 rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-foreground">{t("srv_waiting")} <Chip tone={waiting.length ? "amber" : "muted"}>{waiting.length}</Chip></h2>
        {waiting.length === 0 ? <p className="text-sm text-muted-foreground">{t("srv_waiting_none")}</p> : (
          <ul className="divide-y divide-border">
            {waiting.map((p) => (
              <li key={p.user.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  {who(p)}
                  {p.note && <p className="mt-1 text-sm text-foreground">“{p.note}”</p>}
                  <p className="mt-0.5 text-xs text-muted-foreground">{t("srv_asked_on", { day: day(p.joined_on) })}</p>
                </div>
                <div className="flex gap-2">
                  <button disabled={busy} onClick={() => decide(p, "accept")} className="btn-primary px-3 py-1.5 text-xs">{t("srv_accept")}</button>
                  <button disabled={busy} onClick={() => decide(p, "decline")} className="btn-outline px-3 py-1.5 text-xs">{t("srv_decline")}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-6 rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-foreground">{t("srv_serving")} <Chip tone="green">{serving.length}</Chip></h2>
        <div className="mb-4 max-w-md">
          <p className="mb-1 text-sm font-medium text-foreground">{t("srv_add")}</p>
          <SearchBar value={search} onChange={setSearch} placeholder={t("srv_add_ph")} />
          {search.trim().length >= 2 && (
            <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-border">
              {found.length === 0 ? <p className="p-3 text-center text-sm text-muted-foreground">{t("adm_no_users", "No users match your search.")}</p> : found.map((c) => (
                <button key={c.id} type="button" disabled={busy} onClick={() => add(c)} className="block w-full border-b border-border px-3 py-2 text-left last:border-b-0 hover:bg-muted">
                  <span className="text-sm font-medium text-foreground">{c.full_name}</span>
                  {c.level && <span className="ml-2 text-xs text-muted-foreground">{localName(c.level, i18n.language)}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
        {serving.length === 0 ? <p className="text-sm text-muted-foreground">{t("srv_serving_none")}</p> : (
          <ul className="divide-y divide-border">
            {serving.map((p) => (
              <li key={p.user.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  {who(p)}
                  <p className="mt-0.5 text-xs text-muted-foreground">{t("srv_since", { day: day(p.joined_on) })}</p>
                </div>
                <button disabled={busy} onClick={() => remove(p)} className="btn-outline px-3 py-1.5 text-xs">{t("srv_remove")}</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {left.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 text-base font-semibold text-foreground">{t("srv_left_list")}</h2>
          <ul className="divide-y divide-border">
            {left.map((p) => (
              <li key={p.user.id} className="flex flex-wrap items-center justify-between gap-3 py-3 opacity-70">
                {who(p)}
                <p className="text-xs text-muted-foreground">{t("srv_left_on", { day: day(p.left_on) })}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default DepartmentPeoplePage;
