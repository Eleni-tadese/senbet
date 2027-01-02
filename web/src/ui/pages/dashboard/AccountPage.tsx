import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { FiLock, FiShield } from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";
import { Card, SectionHeader } from "../../components/ui/Card";
import PasswordField from "../../components/ui/PasswordField";

/** The signed-in person changes their own password. They type the current one first. */
const AccountPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ field: "current" | "next" | "again"; text: string } | null>(null);
  const sending = useRef(false); // blocks a double click before the screen has time to react

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setProblem(null);
    if (next !== again) { setProblem({ field: "again", text: t("acc_mismatch") }); return; }
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    try {
      await api.changePassword(current, next);
      toast.success(t("acc_password_changed"));
      setCurrent(""); setNext(""); setAgain("");
    } catch (err: any) {
      const data = err?.response?.data;
      if (data?.current_password) setProblem({ field: "current", text: t("acc_wrong_current") });
      else if (data?.new_password) setProblem({ field: "next", text: String(data.new_password[0] ?? t("pw_rules")) });
      else toast.error(data?.detail || t("adm_save_failed"));
    } finally { setBusy(false); sending.current = false; }
  };

  const note = (field: "current" | "next" | "again") =>
    problem?.field === field ? <p role="alert" className="mt-1 text-xs text-red-600">{problem.text}</p> : null;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <SectionHeader title={t("acc_change_password")} description={t("acc_desc_password")} icon={<FiShield className="h-6 w-6" />} />

      <Card>
        <p className="mb-4 text-sm text-muted-foreground">{t("acc_email_now")} <span className="break-all font-medium text-foreground">{user?.email}</span></p>
        <div className="mb-3 flex items-center gap-2"><FiLock className="h-5 w-5 text-primary" /><h2 className="text-base font-semibold text-foreground">{t("acc_password")}</h2></div>
        <form onSubmit={savePassword} className="space-y-3">
          <div>
            <label className="text-sm font-medium text-foreground" htmlFor="acc-cur">{t("acc_current_password")}</label>
            <div className="mt-1"><PasswordField id="acc-cur" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required /></div>
            {note("current")}
          </div>
          <div>
            <label className="text-sm font-medium text-foreground" htmlFor="acc-new">{t("acc_new_password")}</label>
            <div className="mt-1"><PasswordField id="acc-new" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" required /></div>
            {note("next") ?? <p className="mt-1 text-xs text-muted-foreground">{t("pw_rules")}</p>}
          </div>
          <div>
            <label className="text-sm font-medium text-foreground" htmlFor="acc-again">{t("acc_repeat_password")}</label>
            <div className="mt-1"><PasswordField id="acc-again" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required /></div>
            {note("again")}
          </div>
          <button type="submit" disabled={busy} className="btn-primary px-4 py-2 text-sm">{busy ? t("saving") : t("acc_change_password")}</button>
        </form>
      </Card>

      <p className="text-xs text-muted-foreground">{t("acc_forgot_hint")}</p>
    </div>
  );
};

export default AccountPage;
