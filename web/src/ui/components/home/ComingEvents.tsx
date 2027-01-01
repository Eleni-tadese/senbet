import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import axiosInstance from "../../lib/axios";
import { ethiopianMonths, toEthiopian } from "../../lib/ethiopianDate";

type PublicEvent = { id: number; title: string; title_am: string | null; kind: string; date: string; start_time: string; place: string | null };
type Lang = "en" | "am" | "om";
const TEXT: Record<Lang, { title: string; sub: string; today: string; tomorrow: string; inDays: (n: number) => string; all: string }> = {
  en: { title: "Coming events", sub: "Mark the day. Everyone is welcome.", today: "Today", tomorrow: "Tomorrow", inDays: (n) => `In ${n} days`, all: "Sign in to see every event" },
  am: { title: "የሚመጡ መርሐ ግብሮች", sub: "ቀኑን ያስታውሱ። ሁሉም በደስታ ይጋበዛል።", today: "ዛሬ", tomorrow: "ነገ", inDays: (n) => `ከ${n} ቀን በኋላ`, all: "ሁሉንም መርሐ ግብር ለማየት ይግቡ" },
  om: { title: "Sagantaawwan dhufan", sub: "Guyyaa sana yaadadhaa. Hundi keessan baga nagaan dhuftan.", today: "Har'a", tomorrow: "Boru", inDays: (n) => `Guyyaa ${n} booda`, all: "Sagantaa hunda arguuf seeni" },
};
const todayInEthiopia = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
const daysUntil = (day: string) => Math.round((Date.parse(day + "T00:00:00Z") - Date.parse(todayInEthiopia() + "T00:00:00Z")) / 86400000);

/**
 * The next events of the Sunday school, drawn as entrance tickets: the Ethiopian day stands large on the stub,
 * and a small label says how soon it is. Shows nothing when no event is announced.
 */
const ComingEvents = () => {
  const { t, i18n } = useTranslation();
  const code = (i18n.language || "en").slice(0, 2);
  const text = TEXT[(code in TEXT ? code : "en") as Lang];
  const [events, setEvents] = useState<PublicEvent[]>([]);
  useEffect(() => { axiosInstance.get<PublicEvent[]>("/api/public/events/").then((r) => setEvents(Array.isArray(r.data) ? r.data : [])).catch(() => undefined); }, []);
  if (events.length === 0) return null;

  const soon = (day: string) => { const n = daysUntil(day); return n <= 0 ? text.today : n === 1 ? text.tomorrow : text.inDays(n); };
  return (
    <section className="relative overflow-hidden bg-primary py-12 text-white sm:py-20">
      {/* people with candles at night, faint, behind the tickets */}
      <img src="/images/library/candles-lalibela.jpg" alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[center_35%] opacity-30" />
      <div className="container relative mx-auto px-4">
        <div className="mb-10 text-center">
          <h3 className="mb-3 text-2xl font-bold sm:text-3xl">{text.title}</h3>
          <p className="text-white/70">{text.sub}</p>
        </div>
        <div className="mx-auto grid max-w-xl gap-5 lg:max-w-5xl lg:grid-cols-2 lg:gap-6">
          {events.map((e, i) => {
            const eth = toEthiopian(e.date);
            const first = i === 0;
            return (
              <motion.article
                key={e.id}
                initial={{ opacity: 0, y: 30, rotate: first ? 0 : i === 1 ? 1.5 : -1.5 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                whileHover={{ y: -6 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.12 }}
                className={`relative flex overflow-hidden rounded-2xl bg-card text-foreground shadow-elevated ${first ? "lg:col-span-2 lg:mx-auto lg:w-full lg:max-w-3xl" : ""}`}
              >
                {/* the stub: the day in the Ethiopian calendar */}
                <div className={`flex flex-none flex-col items-center justify-center bg-accent px-5 text-accent-foreground ${first ? "w-32 sm:w-40" : "w-28"}`}>
                  <span className={`font-ethiopic font-bold leading-none ${first ? "text-5xl sm:text-6xl" : "text-4xl"}`}>{eth?.day ?? ""}</span>
                  <span className="mt-1 font-ethiopic text-sm font-semibold">{eth ? ethiopianMonths(i18n.language)[eth.month - 1] : ""}</span>
                  <span className="text-xs opacity-70">{eth?.year}</span>
                </div>
                {/* the torn edge between stub and ticket: a dashed line and two half holes */}
                <div className="relative w-0 border-l-2 border-dashed border-border">
                  <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-primary" />
                  <span className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full bg-primary" />
                </div>
                <div className={`min-w-0 flex-1 ${first ? "p-6 sm:p-8" : "p-5"}`}>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">{t(`ev_kind_${e.kind}`)}</span>
                    <span className="rounded-full bg-accent/30 px-2.5 py-0.5 text-xs font-semibold text-foreground">{soon(e.date)}</span>
                  </div>
                  <h4 className={`font-bold text-foreground ${first ? "text-2xl sm:text-3xl" : "text-lg"} ${code === "am" && e.title_am ? "font-ethiopic" : ""}`}>{code === "am" && e.title_am ? e.title_am : e.title}</h4>
                  <p className="mt-2 text-sm text-muted-foreground">{[e.start_time, e.place].filter(Boolean).join(" · ")}</p>
                </div>
              </motion.article>
            );
          })}
        </div>
        <div className="mt-10 text-center">
          <Link to="/login" className="inline-block rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">{text.all}</Link>
        </div>
      </div>
    </section>
  );
};

export default ComingEvents;
