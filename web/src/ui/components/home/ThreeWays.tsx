import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { BookOpenIcon, HeartIcon, MusicalNoteIcon } from "@heroicons/react/24/outline";

type Lang = "en" | "am" | "om";
// The words of this part, in the three languages of the site.
const TEXT: Record<Lang, { title: string; sub: string; ways: { name: string; about: string }[] }> = {
  en: {
    title: "Three ways to take part",
    sub: "Choose where you start. Most members do all three.",
    ways: [
      { name: "Learn", about: "Pre-school and grades 1 to 12, with lessons, attendance, marks and promotion each year." },
      { name: "Serve", about: "Thirteen service departments: education, hymn, member affairs, library and more." },
      { name: "Sing", about: "The hymns approved by the hymn department, to study at home before practice." },
    ],
  },
  am: {
    title: "ለመሳተፍ ሦስት መንገዶች",
    sub: "ከየት እንደሚጀምሩ ይምረጡ። አብዛኞቹ አባላት ሦስቱንም ያደርጋሉ።",
    ways: [
      { name: "ይማሩ", about: "ቅድመ መደበኛና ከ1ኛ እስከ 12ኛ ክፍል፣ ከትምህርት፣ ከመገኘት፣ ከውጤትና ከዓመታዊ ማሸጋገር ጋር።" },
      { name: "ያገልግሉ", about: "አሥራ ሦስት የአገልግሎት ክፍላት፦ ትምህርት፣ መዝሙር፣ አባላት ጉዳይ፣ ቤተ መጻሕፍትና ሌሎችም።" },
      { name: "ይዘምሩ", about: "በመዝሙር ክፍል የጸደቁ መዝሙራት፣ ከልምምድ በፊት በቤት ለማጥናት።" },
    ],
  },
  om: {
    title: "Karaa sadii hirmaachuuf",
    sub: "Eessaa akka jalqabdan filadhaa. Miseensonni hedduun sadanuu ni godhu.",
    ways: [
      { name: "Baradhaa", about: "Sadarkaa duraa fi kutaa 1 hanga 12, barnoota, argama, qabxii fi dabarsuu waggaa waliin." },
      { name: "Tajaajilaa", about: "Kutaalee tajaajilaa kudha sadii: barnoota, faarfannaa, dhimma miseensotaa, mana kitaabaa fi kan biroo." },
      { name: "Faarfadhaa", about: "Faarfannaawwan kutaa faarfannaatiin mirkanaa'an, shaakala dura manatti qo'achuuf." },
    ],
  },
};
const ICONS = [BookOpenIcon, HeartIcon, MusicalNoteIcon];
const rise = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5 } } };

/** A part of the home page: the three ways a member takes part in the Sunday school (learn, serve, sing). */
const ThreeWays = () => {
  const { i18n } = useTranslation();
  const lang = ((i18n.language || "en").slice(0, 2) as Lang) in TEXT ? ((i18n.language || "en").slice(0, 2) as Lang) : "en";
  const text = TEXT[lang];
  return (
    <section className="bg-muted py-12 sm:py-20">
      <div className="container mx-auto px-4">
        <motion.div variants={rise} initial="hidden" whileInView="visible" viewport={{ once: true }} className="mb-10 text-center">
          <h3 className="mb-3 text-2xl font-bold text-foreground sm:text-3xl">{text.title}</h3>
          <p className="text-muted-foreground">{text.sub}</p>
        </motion.div>
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={{ visible: { transition: { staggerChildren: 0.15 } } }} className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-6">
          {text.ways.map((way, i) => {
            const Icon = ICONS[i];
            return (
              /* the key is the place, not the name: the name changes with the language, and a new key would
                 make a new card that waits for an animation that already ran, so it would stay invisible */
              <motion.div key={i} variants={rise} className="flex items-start gap-4 rounded-2xl border border-border border-t-4 border-t-accent bg-card p-4 shadow-soft sm:block sm:p-5 lg:p-6">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-primary/10 text-primary sm:mb-4 sm:h-12 sm:w-12"><Icon className="h-6 w-6" /></span>
                <div className="min-w-0">
                <h4 className="mb-1 text-lg font-semibold text-foreground">{way.name}</h4>
                <p className="text-sm leading-relaxed text-muted-foreground">{way.about}</p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
};

export default ThreeWays;
