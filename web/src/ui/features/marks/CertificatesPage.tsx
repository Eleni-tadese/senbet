import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import axiosInstance from "../../lib/axios";
import EthiopianDateField from "../../components/ui/EthiopianDateField";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Empty, Loading, Modal, PageHeader } from "../admin-console/components/AdminUi";
import { firstError } from "./api";

type Named = { id: number; name: string; name_am: string | null };
type Cert = { id: number; title: string; number: string; issued_on: string; issuer: string; note: string | null; level: Named | null; user: { id: number; full_name: string } };
type Member = { id: number; full_name: string; level: Named | null };
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);

/** The certificates members received: the system keeps the number, the date and who issued it. */
const CertificatesPage = () => {
  const { t, i18n } = useTranslation();
  const [rows, setRows] = useState<Cert[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Member[]>([]);
  const [member, setMember] = useState<Member | null>(null);
  const [form, setForm] = useState({ title: "", number: "", issuer: "", issued_on: today() });
  const [busy, setBusy] = useState(false);

  const load = () => axiosInstance.get<Cert[]>("/api/certificates/").then((r) => setRows(r.data)).catch(() => setFailed(true));
  useEffect(() => { load(); }, []);
  // look for the member a moment after typing stops
  useEffect(() => {
    if (q.trim().length < 2) { setFound([]); return; }
    const timer = setTimeout(() => axiosInstance.get<Member[]>("/api/certificates/members/", { params: { q } }).then((r) => setFound(r.data)).catch(() => setFound([])), 300);
    return () => clearTimeout(timer);
  }, [q]);

  const save = async () => {
    if (!member) { toast.error(t("ce_pick_member")); return; }
    setBusy(true);
    try {
      await axiosInstance.post("/api/certificates/", { ...form, user: member.id, level: member.level?.id ?? null });
      toast.success(t("adm_saved", "Saved.")); setAdding(false); setMember(null); setQ(""); setForm({ title: "", number: "", issuer: form.issuer, issued_on: today() }); load();
    } catch (e) { toast.error(firstError(e) || t("adm_save_failed", "Could not save.")); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title={t("ce_title")} description={t("ce_desc")} actions={!failed ? <button onClick={() => setAdding(true)} className="btn-primary px-4 py-2 text-sm">{t("ce_add")}</button> : undefined} />
      {failed ? <Empty>{t("pr_not_yours")}</Empty> : rows === null ? <Loading /> : rows.length === 0 ? <Empty>{t("ce_none")}</Empty> : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-foreground">{c.user.full_name} <span className="font-normal text-muted-foreground">· {c.title}</span></p>
                <p className="text-xs text-muted-foreground">{[c.issuer, formatEthiopian(c.issued_on, i18n.language), c.level ? localName(c.level, i18n.language) : null].filter(Boolean).join(" · ")}</p>
              </div>
              <code className="rounded-lg bg-muted px-2 py-1 text-xs font-semibold text-foreground">{c.number}</code>
            </li>
          ))}
        </ul>
      )}

      {adding && (
        <Modal title={t("ce_add")} onClose={() => setAdding(false)}
          footer={<><button onClick={() => setAdding(false)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button><button onClick={save} disabled={busy} className="btn-primary px-4 py-2 text-sm">{busy ? t("saving") : t("save")}</button></>}>
          <div className="space-y-4">
            <div>
              <p className="mb-1 text-sm font-medium">{t("ce_member")}</p>
              {member ? (
                <p className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2 text-sm">
                  <span className="font-medium text-foreground">{member.full_name}{member.level && <span className="ml-2 font-normal text-muted-foreground">{localName(member.level, i18n.language)}</span>}</span>
                  <button type="button" onClick={() => setMember(null)} className="text-xs font-medium text-primary">{t("ce_change")}</button>
                </p>
              ) : (
                <>
                  <input className="input w-full" placeholder={t("eva_search")} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
                  {found.length > 0 && (
                    <ul className="mt-2 max-h-44 divide-y divide-border overflow-y-auto rounded-xl border border-border">
                      {found.map((m) => (
                        <li key={m.id}><button type="button" onClick={() => setMember(m)} className="block w-full px-3 py-2 text-left text-sm hover:bg-muted">{m.full_name}{m.level && <span className="ml-2 text-muted-foreground">{localName(m.level, i18n.language)}</span>}</button></li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
            <label className="block text-sm font-medium">{t("ce_for")}
              <input className="input mt-1 w-full" maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={t("ce_for_ph")} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">{t("ce_number")}
                <input className="input mt-1 w-full" maxLength={50} value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />
              </label>
              <label className="block text-sm font-medium">{t("ce_issuer")}
                <input className="input mt-1 w-full" maxLength={200} value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} />
              </label>
            </div>
            <div><p className="mb-1 text-sm font-medium">{t("ce_day")}</p><EthiopianDateField value={form.issued_on} onChange={(iso) => setForm((f) => ({ ...f, issued_on: iso }))} /></div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default CertificatesPage;
