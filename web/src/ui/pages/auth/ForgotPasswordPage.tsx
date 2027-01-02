import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "../../lib/api";

/**
 * Forgot your password: write your email and a link comes to it.
 * When the site cannot send email (not set up), or the person has no email at hand,
 * the office way is shown: the administrator gives a new password.
 */
const ForgotPasswordPage = () => {
  const { t, i18n } = useTranslation();
  // null = still asking the API, true = the site can send the link, false = only the office way
  const [canMail, setCanMail] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState("");
  const sending = useRef(false);

  useEffect(() => {
    let alive = true;
    api.canResetByEmail().then((ok) => alive && setCanMail(ok)).catch(() => alive && setCanMail(false));
    return () => { alive = false; };
  }, []);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setProblem("");
    try {
      await api.requestPasswordReset(email.trim(), i18n.language.slice(0, 2));
      setSent(true);
    } catch (err: any) {
      const data = err?.response?.data;
      if (data?.code === "mail_not_set_up") setCanMail(false);
      else if (data?.email) setProblem(t("fp_bad_email"));
      else setProblem(t("fp_try_later"));
    } finally { setBusy(false); sending.current = false; }
  };

  const officeWay = (
    <>
      <p className="mt-3 text-sm text-muted-foreground">{t("fp_how")}</p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-foreground">
        <li>{t("fp_step1")}</li>
        <li>{t("fp_step2")}</li>
        <li>{t("fp_step3")}</li>
      </ol>
    </>
  );

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-10">
      <h1 className="text-2xl font-bold text-foreground">{t("forgot_password_q")}</h1>

      {canMail === null && <div className="mt-6 h-8 w-8 animate-spin rounded-full border-[3px] border-muted border-t-primary" />}

      {canMail === false && officeWay}

      {canMail && !sent && (
        <form onSubmit={send} className="mt-3 space-y-4" noValidate>
          <p className="text-sm text-muted-foreground">{t("fp_intro")}</p>
          <div>
            <label className="text-sm font-medium text-foreground" htmlFor="fp-email">{t("fp_email")}</label>
            <input id="fp-email" type="email" className="input mt-1 w-full" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus required />
            {problem && <p role="alert" className="mt-1 text-xs text-red-600">{problem}</p>}
          </div>
          <button type="submit" disabled={busy || !email.trim()} className="btn-primary px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50">{busy ? t("fp_sending") : t("fp_send")}</button>
        </form>
      )}

      {canMail && sent && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">
          <p className="font-medium">{t("fp_sent_title")}</p>
          <p className="mt-1">{t("fp_sent", { email: email.trim() })}</p>
        </div>
      )}

      {canMail && (
        <details className="mt-6 text-sm">
          <summary className="cursor-pointer font-medium text-primary">{t("fp_no_mail")}</summary>
          {officeWay}
        </details>
      )}

      <Link to="/login" className={`${canMail ? "btn-outline" : "btn-primary"} mt-6 self-start px-4 py-2.5 text-center text-sm`}>{t("fp_back")}</Link>
    </div>
  );
};

export default ForgotPasswordPage;
