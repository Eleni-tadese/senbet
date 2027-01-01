import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { BookOpenIcon, CalendarDaysIcon, ChartBarIcon, HeartIcon, MusicalNoteIcon, ClipboardDocumentCheckIcon } from "@heroicons/react/24/outline";

type Lang = "en" | "am" | "om";
type Words = {
  title: string; sub: string; example: string;
  items: { name: string; about: string }[];
  // the few words inside the example cards
  w: { attendance: string; present: string; late: string; absent: string; exam: string; quiz: string; passed: string; movedTo: string; youCame: string; feast: string; listen: string; open: string; borrowed: string; paid: string; months: string[] };
};
const TEXT: Record<Lang, Words> = {
  en: {
    title: "What you get as a member", sub: "Your own page in the Sunday school. Here is a taste of it.", example: "An example, not real data",
    items: [
      { name: "Lessons and attendance", about: "See each lesson of your grade and how often you came." },
      { name: "Marks and results", about: "Your scores in every test, and how your year ended." },
      { name: "Events", about: "Feasts, trips and trainings, and the ones you joined." },
      { name: "Hymns", about: "The words of the hymns for the coming Sunday, to study at home." },
      { name: "Library", about: "Books and files to open, and the paper books you borrowed." },
      { name: "Contributions", about: "Your monthly contribution, month by month, with the receipt." },
    ],
    w: { attendance: "Attendance this year", present: "Present", late: "Late", absent: "Absent", exam: "Exam", quiz: "Quiz", passed: "Passed", movedTo: "moved to Grade 8", youCame: "You came", feast: "Feast day", listen: "Listen", open: "Open", borrowed: "Borrowed", paid: "Paid", months: ["Meskerem", "Tikimt", "Hidar", "Tahsas"] },
  },
  am: {
    title: "አባል ሲሆኑ የሚያገኙት", sub: "በሰንበት ትምህርት ቤቱ የራስዎ ገጽ። ከዚህ በታች ጥቂቱን ይመልከቱ።", example: "ምሳሌ ነው፣ እውነተኛ መረጃ አይደለም",
    items: [
      { name: "ትምህርትና መገኘት", about: "የክፍልዎን እያንዳንዱን ትምህርትና ምን ያህል እንደተገኙ ይመልከቱ።" },
      { name: "ውጤትና ማሸጋገር", about: "በእያንዳንዱ ፈተና ያገኙት ውጤትና ዓመቱ እንዴት እንደተጠናቀቀ።" },
      { name: "መርሐ ግብሮች", about: "በዓላት፣ ጉዞዎችና ሥልጠናዎች፣ እንዲሁም የተሳተፉባቸው።" },
      { name: "መዝሙራት", about: "ለሚመጣው እሑድ የተመረጡ መዝሙራት ቃላት፣ በቤት ለማጥናት።" },
      { name: "ቤተ መጻሕፍት", about: "የሚከፈቱ መጻሕፍትና ፋይሎች፣ እንዲሁም የተዋሷቸው መጻሕፍት።" },
      { name: "መዋጮ", about: "ወርሃዊ መዋጮዎ በየወሩ፣ ከደረሰኝ ቁጥሩ ጋር።" },
    ],
    w: { attendance: "የዚህ ዓመት መገኘት", present: "ተገኝቷል", late: "ዘግይቷል", absent: "ቀርቷል", exam: "ዋና ፈተና", quiz: "አጭር ፈተና", passed: "አልፏል", movedTo: "ወደ 8ኛ ክፍል ተሸጋግሯል", youCame: "ተገኝተዋል", feast: "በዓል", listen: "አዳምጥ", open: "ክፈት", borrowed: "የተዋሱት", paid: "ተከፍሏል", months: ["መስከረም", "ጥቅምት", "ኅዳር", "ታኅሣሥ"] },
  },
  om: {
    title: "Miseensa yoo taatan wanta argattan", sub: "Fuula mataa keessanii mana barumsaa Sanbataa keessatti. Kunoo muraasa isaa.", example: "Fakkeenya, ragaa dhugaa miti",
    items: [
      { name: "Barnootaa fi argama", about: "Barnoota kutaa keessanii hundaa fi yeroo meeqa akka argamtan ilaalaa." },
      { name: "Qabxii fi bu'aa", about: "Qabxii qormaata hundaa fi waggaan akkamitti akka xumurame." },
      { name: "Sagantaawwan", about: "Ayyaanota, imalaa fi leenjii, akkasumas kan irratti hirmaattan." },
      { name: "Faarfannaa", about: "Jechoota faarfannaa Dilbata dhufuuf filataman, manatti qo'achuuf." },
      { name: "Mana kitaabaa", about: "Kitaabotaa fi faayiloota banaman, akkasumas kitaabota ergifattan." },
      { name: "Buusii", about: "Buusii ji'aa keessan ji'a ji'aan, lakkoofsa nagahee waliin." },
    ],
    w: { attendance: "Argama bara kanaa", present: "Argameera", late: "Barfateera", absent: "Hafeera", exam: "Qormaata guddaa", quiz: "Qormaata gabaabaa", passed: "Darbeera", movedTo: "gara kutaa 8 darbeera", youCame: "Argamtaniittu", feast: "Ayyaana", listen: "Dhaggeeffadhu", open: "Bani", borrowed: "Kan ergifatame", paid: "Kaffalameera", months: ["Fulbaana", "Onkololeessa", "Sadaasa", "Mudde"] },
  },
};
const ICONS = [ClipboardDocumentCheckIcon, ChartBarIcon, CalendarDaysIcon, MusicalNoteIcon, BookOpenIcon, HeartIcon];
// One photo behind each example card, from the picture library (see public/images/LIBRARY.md),
// and which part of a tall photo to keep in view (from the top).
const PHOTOS = ["class-girls", "children-books", "timket-crowd", "kebero-drum", "manuscript-priest", "candles-church"].map((n) => `/images/library/${n}.jpg`);
// (chosen so that no head is cut at the top, on a tall panel and on a short wide one)
const FOCUS = ["74%", "40%", "22%", "85%", "20%", "40%"];
const SECONDS = 4;

const Chip = ({ children, tone = "navy" }: { children: ReactNode; tone?: "navy" | "gold" | "green" }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold [text-shadow:none] ${tone === "gold" ? "bg-accent text-accent-foreground" : tone === "green" ? "bg-green-100 text-green-800" : "bg-white/90 text-primary"}`}>{children}</span>
);

/** The small card that shows what one part of the member's page looks like. The numbers are examples. */
function Example({ index, w }: { index: number; w: Words["w"] }) {
  if (index === 0) {
    const marks = ["g", "g", "a", "g", "g", "r", "g", "g", "g", "a", "g", "g"]; // green present, amber late, red absent
    return (
      <>
        <p className="text-sm text-white/90">{w.attendance}</p>
        <p className="mt-1 text-5xl font-bold text-white">92%</p>
        <div className="mt-4 flex flex-wrap gap-1.5">{marks.map((m, i) => <span key={i} className={`h-4 w-4 rounded ${m === "g" ? "bg-green-500" : m === "a" ? "bg-amber-400" : "bg-red-500"}`} />)}</div>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/90">
          <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-green-500" />{w.present}</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-amber-400" />{w.late}</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-red-500" />{w.absent}</span>
        </p>
      </>
    );
  }
  if (index === 1) {
    return (
      <>
        {[[w.quiz, 8, 10], [w.exam, 41, 50], [w.quiz, 17, 20]].map(([name, got, max], i) => (
          <div key={i} className="mb-3">
            <p className="flex justify-between text-sm"><span className="text-white/90">{name}</span><span className="font-semibold text-white">{got} / {max}</span></p>
            <div className="mt-1 h-2 rounded-full bg-white/30"><div className="h-2 rounded-full bg-accent" style={{ width: `${(Number(got) / Number(max)) * 100}%` }} /></div>
          </div>
        ))}
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-white/90"><Chip tone="green">{w.passed}</Chip>{w.movedTo}</p>
      </>
    );
  }
  if (index === 2) {
    return (
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-20 flex-none flex-col items-center justify-center rounded-2xl bg-accent text-accent-foreground"><span className="font-ethiopic text-3xl font-bold leading-none">11</span><span className="font-ethiopic text-sm font-semibold">ጥር</span></div>
        <div><p className="font-ethiopic text-xl font-bold text-white">ጥምቀት</p><p className="text-sm text-white/90">06:00 · Jan Meda</p><p className="mt-2 flex flex-wrap gap-1.5"><Chip>{w.feast}</Chip><Chip tone="green">{w.youCame}</Chip></p></div>
      </div>
    );
  }
  if (index === 3) {
    return (
      <>
        <p className="font-ethiopic text-lg font-bold text-white">ሃሌ ሉያ</p>
        <p className="mt-2 whitespace-pre-line font-ethiopic text-base leading-8 text-white/90">{"ሃሌ ሉያ ሃሌ ሉያ\nለአብ ወወልድ ወመንፈስ ቅዱስ\nስብሐት ለእግዚአብሔር"}</p>
        <span className="mt-4 inline-block rounded-xl border border-white/60 px-4 py-2 text-sm font-semibold text-white">♪ {w.listen}</span>
      </>
    );
  }
  if (index === 4) {
    return (
      <ul className="divide-y divide-white/30">
        {[["ውዳሴ ማርያም", w.open, "navy"], ["መጽሐፈ ስንክሳር", w.borrowed, "gold"], ["ሃይማኖተ አበው", w.open, "navy"]].map(([book, label, tone]) => (
          <li key={book} className="flex items-center justify-between gap-3 py-3"><span className="font-ethiopic font-semibold text-white">{book}</span><Chip tone={tone as "navy" | "gold"}>{label}</Chip></li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="divide-y divide-white/30">
      {w.months.map((month, i) => (
        <li key={month} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span className="font-semibold text-white">{month}</span><span className="text-white/90">R-{120 + i}</span><Chip tone="green">✓ {w.paid}</Chip></li>
      ))}
    </ul>
  );
}

/**
 * A part of the home page that walks through the six things a member gets.
 * The list on one side moves by itself every few seconds; beside it a photo fills a panel, and a small
 * see-through example card on it (clear dark glass, white words) shows what that part looks like. Clicking an item jumps to it.
 * The whole part is one screen tall.
 */
const MemberTour = () => {
  const { i18n } = useTranslation();
  const code = (i18n.language || "en").slice(0, 2);
  const text = TEXT[(code in TEXT ? code : "en") as Lang];
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);

  // Move to the next item by itself. It waits while the pointer rests on the example card.
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => setAt((i) => (i + 1) % text.items.length), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [paused, at, text.items.length]);

  return (
    <section className="flex min-h-screen flex-col justify-center bg-background pb-6 pt-[88px]">
      <div className="container mx-auto px-4">
        <div className="mb-4 text-center">
          <h3 className="mb-1 text-2xl font-bold text-foreground sm:text-3xl">{text.title}</h3>
          <p className="text-muted-foreground">{text.sub}</p>
        </div>

        <div className="mx-auto grid max-w-6xl items-stretch gap-6 lg:grid-cols-[1fr_1.15fr]">
          {/* the six items */}
          <ul className="flex flex-col justify-center gap-1">
            {text.items.map((item, i) => {
              const Icon = ICONS[i];
              const on = i === at;
              return (
                <li key={item.name}>
                  <button type="button" onClick={() => setAt(i)} aria-current={on} className={`relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border px-4 py-2 text-left transition-all ${on ? "border-accent bg-card shadow-card" : "border-transparent hover:bg-muted"}`}>
                    <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-xl transition-colors ${on ? "bg-primary text-white" : "bg-primary/10 text-primary"}`}><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-foreground">{item.name}</span>
                      {/* only the open item shows its sentence, so the six items stay short */}
                      {on && <span className="block text-sm text-muted-foreground">{item.about}</span>}
                    </span>
                    {/* a thin line that fills while this item is shown */}
                    {on && !paused && <motion.span key={at} initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: SECONDS, ease: "linear" }} className="absolute bottom-0 left-0 h-1 bg-accent" />}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* the photo fills the panel; the example card lies on it like a pane of glass, so the photo shows through */}
          <div className="relative h-[clamp(320px,calc(100vh_-_210px),640px)] overflow-hidden rounded-3xl bg-primary shadow-elevated" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            {/* all six photos are fetched ahead (unseen), so the one that slides in is already there */}
            {PHOTOS.map((src) => <img key={src} src={src} alt="" aria-hidden className="absolute h-px w-px opacity-0" />)}
            {/* the new photo comes in from the right while the old one leaves to the left */}
            <AnimatePresence initial={false}>
              <motion.img
                key={at}
                src={PHOTOS[at]}
                alt=""
                aria-hidden
                style={{ objectPosition: `center ${FOCUS[at]}` }}
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </AnimatePresence>
            <div className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-6">
              <AnimatePresence mode="wait">
                {/* the card follows the photo: in from the right, out to the left, a moment later */}
                <motion.div key={at} initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -80 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="w-full rounded-2xl border border-white/35 bg-black/25 p-5 text-white backdrop-blur-[1.5px] [text-shadow:0_1px_5px_rgba(0,0,0,0.75)] sm:p-6">
                  <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-accent">{(() => { const Icon = ICONS[at]; return <Icon className="h-4 w-4" />; })()}{text.items[at].name}</p>
                  <Example index={at} w={text.w} />
                </motion.div>
              </AnimatePresence>
              <p className="mt-2 text-center text-xs font-medium text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]">{text.example}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MemberTour;
