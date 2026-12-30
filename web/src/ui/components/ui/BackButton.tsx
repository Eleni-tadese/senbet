import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiArrowLeft } from "react-icons/fi";

/**
 * The Back arrow shown at the top of every inside page.
 * It goes to the page you came from; when there is none (the page was opened directly),
 * it goes one step up in the address, or to `home`.
 */
export default function BackButton({ home, className = "" }: { home: string; className?: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const back = () => {
    // React Router counts the pages visited inside the app in history.state.idx
    const visited = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (visited > 0) { navigate(-1); return; }
    const up = pathname.replace(/\/+$/, "").split("/").slice(0, -1).join("/");
    navigate(up.length > home.length && up.startsWith(home) ? up : home);
  };

  return (
    <button type="button" onClick={back} className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-primary transition hover:bg-primary/5 ${className}`}>
      <FiArrowLeft className="h-4 w-4" /> {t("back")}
    </button>
  );
}
