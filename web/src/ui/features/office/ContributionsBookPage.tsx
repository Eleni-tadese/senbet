import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import axiosInstance from "../../lib/axios";
import { ethiopianMonths, formatEthiopian, toEthiopian } from "../../lib/ethiopianDate";
import { Chip, Empty, Loading, Modal, PageHeader } from "../admin-console/components/AdminUi";
import { firstError } from "../marks/api";

type Paid = { id: number; amount: number; receipt_no: string | null; paid_on: string; note: string | null };
type Book = { year: number; month: number; can_write: boolean; paid_count: number; total: number; rows: { user: { id: number; full_name: string }; paid: Paid | null }[] };
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);

/** The contributions book: who paid the monthly contribution for one Ethiopian month. */
const ContributionsBookPage = () => {
  const { t, i18n } = useTranslation();
  const now = toEthiopian(today())!;
  const [year, setYear] = useState(now.year);
  const [month, setMonth] = useState(now.month);
  const [book, setBook] = useState<Book | null>(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [paying, setPaying] = useState<{ id: number; full_name: string } | null>(null);
  const [voiding, setVoiding] = useState<{ paid: Paid; name: string } | null>(null);
  const [amount, setAmount] = useState("");
  const [receipt, setReceipt] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  // When the month is changed quickly, an older answer can arrive after a newer one: only the newest answer is kept,
  // so the book always shows the month that is chosen.
  const newest = useRef(0);
  const load = useCallback(() => {
    const mine = ++newest.current;
    setBook(null);
    axiosInstance.get<Book>("/api/contributions/", { params: { year, month } })
      .then((r) => { if (mine === newest.current) { setBook(r.data); setFailed(false); } })
      .catch(() => { if (mine === newest.current) setFailed(true); });
  }, [year, month]);
  useEffect(() => { load(); }, [load]);
  const shown = useMemo(() => (book?.rows ?? []).filter((r) => r.user.full_name.toLowerCase().includes(search.trim().toLowerCase())), [book, search]);
  const fail = (e: any) => toast.error(firstError(e) || t("adm_save_failed", "Could not save."));

  const pay = async () => {
    if (!paying) return;
    setBusy(true);
    try {
      await axiosInstance.post("/api/contributions/", { user: paying.id, year, month, amount, receipt_no: receipt });
      toast.success(t("adm_saved", "Saved.")); setPaying(null); setReceipt(""); load(); // the amount stays for the next member
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const cancel = async () => {
    if (!voiding) return;
    setBusy(true);
    try { await axiosInstance.post(`/api/contributions/${voiding.paid.id}/void/`, { reason }); setVoiding(null); setReason(""); load(); }
    catch (e) { fail(e); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title={t("cb_title")} description={t("cb_desc")} />
      {failed ? <Empty>{t("cb_not_yours")}</Empty> : (
        <>
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <label className="block text-sm font-medium">{t("cb_month")}
              <select className="input mt-1 !w-auto" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {ethiopianMonths(i18n.language).map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">{t("cb_year")}
              <input type="number" className="input mt-1 !w-28" value={year} onChange={(e) => setYear(Number(e.target.value) || now.year)} />
            </label>
            <input className="input !w-auto min-w-0 flex-1 basis-48 !py-2" placeholder={t("eva_search")} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {!book ? <Loading /> : (
            <>
              <p className="mb-3 text-sm font-medium text-foreground">{t("cb_summary", { n: book.paid_count, all: book.rows.length, total: book.total })}</p>
              {shown.length === 0 ? <Empty>{t("eva_none")}</Empty> : (
                <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
                  {shown.map((r) => (
                    <li key={r.user.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                      <p className="min-w-0 flex-1 basis-48 text-sm font-medium text-foreground">{r.user.full_name}</p>
                      {r.paid ? (
                        <>
                          <span className="text-xs text-muted-foreground">{[r.paid.receipt_no, formatEthiopian(r.paid.paid_on, i18n.language)].filter(Boolean).join(" · ")}</span>
                          <Chip tone="green">{t("cb_paid", { amount: r.paid.amount })}</Chip>
                          {book.can_write && <button onClick={() => { setReason(""); setVoiding({ paid: r.paid!, name: r.user.full_name }); }} className="btn-outline px-3 py-1.5 text-xs text-destructive">{t("cb_void")}</button>}
                        </>
                      ) : (
                        <>
                          <Chip tone="muted">{t("cb_not_paid")}</Chip>
                          {book.can_write && <button onClick={() => setPaying(r.user)} className="btn-primary px-3 py-1.5 text-xs">{t("cb_write")}</button>}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </>
      )}

      {paying && (
        <Modal title={t("cb_write_for", { name: paying.full_name })} onClose={() => setPaying(null)}
          footer={<><button onClick={() => setPaying(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button><button onClick={pay} disabled={busy} className="btn-primary px-4 py-2 text-sm">{busy ? t("saving") : t("save")}</button></>}>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{ethiopianMonths(i18n.language)[month - 1]} {year}</p>
            <label className="block text-sm font-medium">{t("cb_amount")}
              <input type="number" min={0} step="0.01" className="input mt-1 w-full" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
            </label>
            <label className="block text-sm font-medium">{t("cb_receipt")}
              <input className="input mt-1 w-full" maxLength={50} value={receipt} onChange={(e) => setReceipt(e.target.value)} />
            </label>
          </div>
        </Modal>
      )}
      {voiding && (
        <Modal title={t("cb_void_title", { name: voiding.name })} onClose={() => setVoiding(null)}
          footer={<><button onClick={() => setVoiding(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button><button onClick={cancel} disabled={busy} className="btn-primary px-4 py-2 text-sm">{busy ? t("saving") : t("cb_void_confirm")}</button></>}>
          <p className="mb-3 text-sm text-muted-foreground">{t("cb_void_hint")}</p>
          <label className="block text-sm font-medium">{t("cb_reason")}
            <input className="input mt-1 w-full" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
        </Modal>
      )}
    </div>
  );
};

export default ContributionsBookPage;
