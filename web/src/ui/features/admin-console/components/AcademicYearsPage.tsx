import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { firstApiError } from "../../resources/utils";
import { adminApi } from "../api";
import EthiopianDateField from "../../../components/ui/EthiopianDateField";
import { daysInEthiopianMonth, formatEthiopian, toGregorianIso } from "../../../lib/ethiopianDate";
import { useConfirm } from "../../../components/ui/ConfirmProvider";
import { Chip, Empty, Loading, Modal, PageHeader } from "./AdminUi";

export type AcademicYear = { id: number; year: number; start_date: string; end_date: string; is_current: boolean };
type Form = { year: string; start_date: string; end_date: string };

/** The school years: which one we are in, and when each starts and ends. */
const AcademicYearsPage = () => {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const [items, setItems] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AcademicYear | "new" | null>(null);
  const [form, setForm] = useState<Form>({ year: "", start_date: "", end_date: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await adminApi.academicYears());
    } catch {
      toast.error(t("adm_load_failed", "Could not load this page. Please try again."));
    } finally {
      setLoading(false);
    }
  }, [t]);
  useEffect(() => { load(); }, [load]);

  const fail = (e: any) => toast.error(firstApiError(e?.response?.data) || t("adm_save_failed", "Could not save."));
  const day = (iso: string) => formatEthiopian(iso, i18n.language);

  const open = (item: AcademicYear | "new") => {
    if (item === "new") {
      // suggest the year after the newest one in the list
      const next = items.length ? Math.max(...items.map((y) => y.year)) + 1 : "";
      setForm(withDates(String(next)));
    } else {
      setForm({ year: String(item.year), start_date: item.start_date, end_date: item.end_date });
    }
    setEditing(item);
  };

  /** A whole Ethiopian year runs from Meskerem 1 to the last day of Pagume: fill those in when the year is typed. */
  function withDates(year: string): Form {
    const y = Number(year);
    if (year.length !== 4 || !Number.isInteger(y)) return { year, start_date: "", end_date: "" };
    return {
      year,
      start_date: toGregorianIso({ year: y, month: 1, day: 1 }),
      end_date: toGregorianIso({ year: y, month: 13, day: daysInEthiopianMonth(y, 13) }),
    };
  }

  const save = async () => {
    if (form.year.length !== 4) { toast.error(t("yr_year_required")); return; }
    if (!form.start_date || !form.end_date) { toast.error(t("yr_dates_required")); return; }
    setSaving(true);
    try {
      const body = { year: Number(form.year), start_date: form.start_date, end_date: form.end_date };
      if (editing === "new") await adminApi.createAcademicYear(body);
      else if (editing) await adminApi.updateAcademicYear(editing.id, body);
      toast.success(t("adm_saved", "Saved."));
      setEditing(null);
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setSaving(false);
    }
  };

  const makeCurrent = async (item: AcademicYear) => {
    if (!(await confirm(t("yr_make_current_q", { year: item.year })))) return;
    try {
      await adminApi.updateAcademicYear(item.id, { is_current: true });
      await load();
    } catch (e) {
      fail(e);
    }
  };

  return (
    <div>
      <PageHeader
        title={t("yr_title")}
        description={t("yr_desc")}
        actions={<button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("yr_add")}</button>}
      />
      {loading ? <Loading /> : items.length === 0 ? <Empty>{t("yr_none")}</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">{t("yr_year")}</th>
                <th className="px-4 py-3 font-semibold">{t("yr_starts")}</th>
                <th className="px-4 py-3 font-semibold">{t("yr_ends")}</th>
                <th className="px-4 py-3 font-semibold">{t("flt_status", "Status")}</th>
                <th className="px-4 py-3 text-right font-semibold">{t("adm_actions", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-4 py-3 font-semibold text-foreground">{item.year}</td>
                  <td className="px-4 py-3">{day(item.start_date)}</td>
                  <td className="px-4 py-3">{day(item.end_date)}</td>
                  <td className="px-4 py-3">{item.is_current && <Chip tone="green">{t("yr_current")}</Chip>}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => open(item)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>
                      {!item.is_current && <button onClick={() => makeCurrent(item)} className="btn-outline px-3 py-1.5 text-xs">{t("yr_make_current")}</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal
          title={editing === "new" ? t("yr_add") : t("yr_edit")}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button onClick={() => setEditing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button>
              <button onClick={save} disabled={saving} className="btn-primary px-4 py-2 text-sm">{saving ? t("saving") : t("save")}</button>
            </>
          }
        >
          <div className="space-y-4">
            <label className="block text-sm font-medium">{t("yr_year")}
              <input
                className="input mt-1 w-full" inputMode="numeric" maxLength={4} placeholder="2020" value={form.year}
                onChange={(e) => {
                  const year = e.target.value.replace(/\D/g, "").slice(0, 4);
                  // when adding, the usual dates are filled in; when correcting, the dates already there are kept
                  setForm(editing === "new" ? withDates(year) : { ...form, year });
                }}
              />
              <span className="mt-1 block text-xs font-normal text-muted-foreground">{t("yr_year_hint")}</span>
            </label>
            <div>
              <p className="mb-1 text-sm font-medium">{t("yr_starts")}</p>
              <EthiopianDateField value={form.start_date} onChange={(iso) => setForm((f) => ({ ...f, start_date: iso }))} />
            </div>
            <div>
              <p className="mb-1 text-sm font-medium">{t("yr_ends")}</p>
              <EthiopianDateField value={form.end_date} onChange={(iso) => setForm((f) => ({ ...f, end_date: iso }))} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AcademicYearsPage;
