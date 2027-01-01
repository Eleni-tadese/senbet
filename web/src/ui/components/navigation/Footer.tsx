import {
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { FaTelegram, FaInstagram, FaTiktok } from "react-icons/fa";
import { SITE } from "@/lib/site";

const Footer = () => {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  // One short layer: the name, two links, how to reach the school, and the copyright line. About 150 px tall on a wide screen.
  const contact = [
    { icon: EnvelopeIcon, text: SITE.email },
    { icon: PhoneIcon, text: SITE.phone },
    { icon: MapPinIcon, text: t("site_location") },
  ].filter((row) => row.text);
  const socials = [
    { href: SITE.socials.telegram, icon: FaTelegram, label: "Telegram" },
    { href: SITE.socials.instagram, icon: FaInstagram, label: "Instagram" },
    { href: SITE.socials.tiktok, icon: FaTiktok, label: "TikTok" },
  ].filter((row) => row.href);

  return (
    <footer id="footer" className="bg-primary py-6 text-primary-foreground md:flex md:min-h-[150px] md:items-center">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center gap-4 text-sm md:flex-row md:justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <img src="/images/logo.svg" alt="senbet" className="h-8 w-8" />
            <span className="text-xl font-bold text-accent">senbet</span>
          </Link>

          <nav className="flex items-center gap-5" aria-label={t("quick_links")}>
            <Link to="/about" className="text-white/70 transition-colors hover:text-accent">{t("about")}</Link>
            <Link to="/contact" className="text-white/70 transition-colors hover:text-accent">{t("contact")}</Link>
            <Link to="/register" className="text-white/70 transition-colors hover:text-accent">{t("get_started")}</Link>
          </nav>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {contact.map(({ icon: Icon, text }) => (
              <span key={text} className="flex items-center gap-2 text-white/70">
                <Icon className="h-4 w-4 flex-shrink-0 text-accent" />
                {text}
              </span>
            ))}
            {socials.map(({ href, icon: Icon, label }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="rounded-xl bg-white/10 p-2 text-white/70 transition-all hover:bg-white/20 hover:text-accent">
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-white/50">&copy; {currentYear} senbet. {t("all_rights_reserved")} · {t("built_with_heart")}</p>
      </div>
    </footer>
  );
};

export default Footer;