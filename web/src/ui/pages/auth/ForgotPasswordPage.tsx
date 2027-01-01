import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

/**
 * Forgot your password: the Sunday school's administrator gives you a new one.
 * (Sending a reset link by email needs an email service, which is not set up yet.)
 */
const ForgotPasswordPage = () => {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-10">
      <h1 className="text-2xl font-bold text-foreground">{t("forgot_password_q")}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{t("fp_how")}</p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-foreground">
        <li>{t("fp_step1")}</li>
        <li>{t("fp_step2")}</li>
        <li>{t("fp_step3")}</li>
      </ol>
      <Link to="/login" className="btn-primary mt-6 px-4 py-2.5 text-center text-sm">{t("fp_back")}</Link>
    </div>
  );
};

export default ForgotPasswordPage;
