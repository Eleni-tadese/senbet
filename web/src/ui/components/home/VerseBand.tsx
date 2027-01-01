import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

// The line under the verse, in the three languages of the site.
const SOURCE: Record<string, string> = {
  en: "Matthew 19:14 · Let the little children come to me.",
  am: "ማቴዎስ 19፥14",
  om: "Maatewos 19:14 · Daa'imman gara koo haa dhufan.",
};
// The photos of the children, shown one after the other.
const PHOTOS = [
  ...[1, 2, 3, 4, 5].map((n) => `/images/photos/kids${n}.jpg`),
  // more photos with children, from the picture library (see public/images/LIBRARY.md)
  ...["boy-kebero", "toddler-kebero", "boy-reading", "choir-girls"].map((n) => `/images/library/${n}.jpg`),
];
// The cards are square, so a tall or wide photo is cut: this says which part to keep (where the faces are),
// as "from the left, from the top".
const FOCUS = ["50% 78%", "50% 8%", "50% 35%", "50% 18%", "50% 30%", "50% 40%", "30% 50%", "50% 18%", "55% 50%"];
const SECONDS = 4;

/**
 * A band on the home page: photos of the Sunday school's children turn like a carousel
 * (the one in the middle is large and clear, two neighbours on each side are smaller and dim),
 * over a softened copy of the same photo. The verse stands under them.
 * The band is exactly one screen tall, and the photos take the height that is left after the text,
 * so photos and verse are always seen together, also when the browser is zoomed in.
 */
const VerseBand = () => {
  const { i18n } = useTranslation();
  const lang = (i18n.language || "en").slice(0, 2);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = PHOTOS.length;
  const go = (step: number) => setAt((i) => (i + step + count) % count);

  // Turn by itself every few seconds. It waits only while the pointer rests on a photo or an arrow
  // (so a person can look at one photo), and starts again when the pointer leaves.
  // `at` is in the list on purpose: after a click the wait starts from zero, so the photo does not jump right away.
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => setAt((i) => (i + 1) % count), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [paused, count, at]);

  // Where a photo stands, counted from the one in the middle: 0 = middle, -1 = left, 1 = right, others hidden.
  const place = (i: number) => {
    let d = i - at;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    return d;
  };

  return (
    <section className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-primary pb-6 pt-[88px]">
      {/* The photo in the middle again, filling the band and only lightly softened, as the background. */}
      {PHOTOS.map((src, i) => (
        <img key={src} src={src} alt="" aria-hidden className={`absolute inset-0 h-full w-full scale-105 object-cover blur-[6px] transition-opacity duration-1000 ${i === at ? "opacity-90" : "opacity-0"}`} />
      ))}
      <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/25 to-black/70" />

      <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 text-center">
        <div className="relative mx-auto h-[clamp(200px,calc(100vh_-_290px),640px)] w-full" role="group" aria-roledescription="carousel" aria-label="Photos of the children">
          {/* the pointer on a photo or an arrow makes the carousel wait; see the effect above */}
          {PHOTOS.map((src, i) => {
            const d = place(i);
            const far = Math.abs(d);
            const shown = far <= 2;
            return (
              <img
                key={src}
                src={src}
                alt=""
                loading="lazy"
                onClick={() => d !== 0 && go(d)}
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
                className={`absolute left-1/2 top-0 h-full w-auto rounded-2xl object-cover shadow-2xl ring-1 ring-white/20 transition-all duration-700 ease-out [aspect-ratio:1/1] ${d === 0 ? "z-30" : far === 1 ? "z-20 cursor-pointer" : "z-10 cursor-pointer max-md:!opacity-0"}`}
                style={{
                  objectPosition: FOCUS[i],
                  // the neighbours stand 72% of a card away, the far ones 132%; each step is smaller and dimmer
                  transform: `translateX(calc(-50% + ${Math.sign(d) * (far === 1 ? 74 : far === 2 ? 136 : 0)}%)) scale(${far === 0 ? 1 : far === 1 ? 0.82 : 0.64})`,
                  opacity: far === 0 ? 1 : far === 1 ? 0.75 : shown ? 0.45 : 0,
                  pointerEvents: shown ? "auto" : "none",
                }}
              />
            );
          })}
          <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-0 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-2xl text-primary shadow hover:bg-white">‹</button>
          <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-0 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-2xl text-primary shadow hover:bg-white">›</button>
        </div>

        <div className="mt-3 flex justify-center gap-2">
          {PHOTOS.map((src, i) => (
            <button key={src} type="button" onClick={() => setAt(i)} aria-label={`Photo ${i + 1}`} aria-current={i === at} className={`h-2 rounded-full transition-all ${i === at ? "w-6 bg-accent" : "w-2 bg-white/50 hover:bg-white/80"}`} />
          ))}
        </div>

        <blockquote className="mx-auto mt-3 max-w-6xl font-ethiopic text-xl font-bold leading-snug text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.7)] sm:text-3xl sm:leading-snug lg:text-4xl lg:leading-[1.35]">
          “ሕፃናትን ተዉአቸው፥ ወደ እኔም ይመጡ ዘንድ አትከልክሉአቸው።”
        </blockquote>
        <p className="mt-2 text-base font-semibold text-accent [text-shadow:0_1px_10px_rgba(0,0,0,0.6)] sm:text-lg">{SOURCE[lang] ?? SOURCE.en}</p>
      </div>
    </section>
  );
};

export default VerseBand;
