import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { FiBriefcase, FiUser, FiUsers } from "react-icons/fi";
import { firstApiError } from "../resources/utils";
import { useConfirm } from "../../components/ui/ConfirmProvider";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, Modal, PageHeader } from "../admin-console/components/AdminUi";
import { departmentsApi, type Department } from "./api";

/** The service departments, as a member sees them: what each does, and where I stand in it. */
const MyDepartmentsPage = () => {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const [items, setItems] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState<Department | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await departmentsApi.list());
    } catch {
      toast.error(t("adm_load_failed", "Could not load this page. Please try again."));
    } finally {
      setLoading(false);
    }
  }, [t]);
  useEffect(() => { load(); }, [load]);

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

  const sendRequest = async () => {
    if (!asking) return;
    await run(() => departmentsApi.ask(asking.id, note.trim()), t("srv_asked"));
    setAsking(null);
    setNote("");
  };
  const cancel = (d: Department) => run(() => departmentsApi.cancel(d.id), t("srv_cancelled"));
  const leave = async (d: Department) => {
    if (!(await confirm(t("srv_leave_q", { name: localName(d, i18n.language) })))) return;
    await run(() => departmentsApi.leave(d.id), t("srv_left"));
  };

  const mine = items.filter((d) => d.my_status === "SERVING");

  return (
    <div>
      <PageHeader title={t("dpt_title")} description={t("srv_desc")} />

      {!loading && (
        <div className="mb-6 rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-semibold text-foreground">{t("srv_mine")}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {mine.length ? mine.map((d) => localName(d, i18n.language)).join(", ") : t("srv_mine_none")}
          </p>
        </div>
      )}

      {loading ? <Loading /> : items.length === 0 ? <Empty>{t("dpt_none")}</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((d) => (
            <div key={d.id} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
              {d.photo && <img src={d.photo} alt="" className="h-32 w-full object-cover" />}
              <div className="flex flex-1 flex-col p-5">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><FiBriefcase className="h-5 w-5" /></span>
                  <h3 className="font-semibold text-foreground">{localName(d, i18n.language)}</h3>
                </div>
                {d.my_status === "SERVING" && <Chip tone="green">{t("srv_status_SERVING")}</Chip>}
                {d.my_status === "REQUESTED" && <Chip tone="amber">{t("srv_status_REQUESTED")}</Chip>}
                {d.my_status === "DECLINED" && <Chip tone="red">{t("srv_status_DECLINED")}</Chip>}
              </div>
              {d.summary && <p className="text-sm text-muted-foreground">{d.summary}</p>}
              <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5"><FiUser className="h-3.5 w-3.5" /> {t("dpt_head")}: {d.head ? d.head.full_name : t("dpt_no_head")}</p>
                <p className="flex items-center gap-1.5"><FiUsers className="h-3.5 w-3.5" /> {t("dpt_serving")}: {d.members}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 pt-1">
                {(d.my_status === null || d.my_status === "DECLINED" || d.my_status === "LEFT") && (
                  <button disabled={busy} onClick={() => { setAsking(d); setNote(""); }} className="btn-primary px-3 py-1.5 text-xs">{t("srv_ask")}</button>
                )}
                {d.my_status === "REQUESTED" && <button disabled={busy} onClick={() => cancel(d)} className="btn-outline px-3 py-1.5 text-xs">{t("srv_cancel")}</button>}
                {d.my_status === "SERVING" && <button disabled={busy} onClick={() => leave(d)} className="btn-outline px-3 py-1.5 text-xs">{t("srv_leave")}</button>}
                {d.can_manage && (
                  <Link to={`/dashboard/departments/${d.id}/people`} className="btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs">
                    {t("srv_people")}
                    {(d.waiting ?? 0) > 0 && <span className="rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-white">{d.waiting}</span>}
                  </Link>
                )}
              </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {asking && (
        <Modal
          title={t("srv_ask_title", { name: localName(asking, i18n.language) })}
          onClose={() => setAsking(null)}
          footer={
            <>
              <button onClick={() => setAsking(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button>
              <button onClick={sendRequest} disabled={busy} className="btn-primary px-4 py-2 text-sm">{t("srv_send")}</button>
            </>
          }
        >
          <p className="mb-3 text-sm text-muted-foreground">{t("srv_ask_hint")}</p>
          <label className="block text-sm font-medium">{t("srv_note")}
            <textarea className="input mt-1 w-full" rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("srv_note_ph")} />
          </label>
        </Modal>
      )}
    </div>
  );
};

export default MyDepartmentsPage;
