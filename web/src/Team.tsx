import { useEffect, useMemo, useState } from "react";
import { useT } from "./i18n";

/** Latin names, used to match photo file names; the shown names come from the dictionary (same order). */
const MEMBERS = [
  "Abdelhmeed Elshorbagy",
  "Abdelrhman Ahmed Eid",
  "Abdelrhman Diab",
  "Mohamed Ehab",
  "Taha Ahmed",
  "Rafet Osama",
  "Saeed Essam",
  "Amr Mansour",
];

type Slide = { file: string; src: string; member: number };

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .split(/[^a-z]+/)
    .filter(Boolean);

/** The member whose name shares the most words with the file name ("Elshorbagy2.jpg"); -1 for group shots or ties. */
function ownerOf(file: string): number {
  const fileWords = new Set(words(file));
  let best = -1;
  let bestScore = 0;
  MEMBERS.forEach((name, i) => {
    const score = words(name).filter((w) => fileWords.has(w)).length;
    if (score > bestScore) [best, bestScore] = [i, score];
    else if (score === bestScore && score > 0) best = -1;
  });
  return best;
}

/** Resolves once the browser has the photo decoded, so a transition never reveals a half-loaded image. */
function preload(src: string): Promise<void> {
  const img = new Image();
  img.src = src;
  return img.decode();
}

/** Photos come from media/ via the API (any name, HEIC included), so adding one needs only a refresh. */
export function Team() {
  const t = useT();
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const files: string[] = await fetch("/api/team-photos")
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []);
      const all = files
        .map((file) => ({ file, src: `/api/team-photos/${encodeURIComponent(file)}`, member: ownerOf(file) }))
        .sort((a, b) => a.member - b.member); // group shots first, then members in list order
      const loaded = await Promise.allSettled(all.map((s) => preload(s.src)));
      if (live) setSlides(all.filter((_, i) => loaded[i].status === "fulfilled"));
    })();
    return () => {
      live = false;
    };
  }, []);

  const firstSlideOf = useMemo(() => {
    const first = new Map<number, number>();
    slides?.forEach((s, i) => first.has(s.member) || first.set(s.member, i));
    return first;
  }, [slides]);

  const count = slides?.length ?? 0;
  const go = (target: number) => {
    const next = ((target % count) + count) % count;
    if (next === index) return;
    setPrev(index);
    setIndex(next);
  };

  const current = slides?.[index];
  const caption = current && (current.member >= 0 ? t.members[current.member] : t.wholeTeam);

  return (
    <main className="team">
      <header className="team__intro">
        <p className="eyebrow">{t.teamEyebrow}</p>
        <h1 className="team__title">{t.teamTitle}</h1>
      </header>
      <div className="team__body">
        <figure
          className={`team__photo ${current ? "is-loaded" : ""} ${paused ? "is-paused" : ""}`}
          aria-roledescription="carousel"
          aria-label={t.teamPhotos}
        >
          {slides?.map((s, i) =>
            i === index || i === prev ? (
              <div
                key={s.file}
                className={`team__slide ${i === index ? "is-in" : "is-out"}`}
                onAnimationEnd={(e) => i === index && e.target === e.currentTarget && setPrev(null)}
              >
                <img className="team__backdrop" src={s.src} alt="" aria-hidden="true" />
                <img className="team__img" src={s.src} alt={s.member >= 0 ? t.members[s.member] : t.teamPhotoAlt} />
              </div>
            ) : null,
          )}

          {slides === null && <div className="team__loading" aria-label={t.loadingPhotos} />}

          {slides?.length === 0 && (
            <div className="team__placeholder">
              <span className="eyebrow">{t.teamPhotos}</span>
              <p>{t.photosMissing(<code>media</code>, <code>Amr.jpg</code>)}</p>
            </div>
          )}

          {current && (
            <figcaption className="team__caption" key={current.file} aria-live="polite">
              <span className="team__count" dir="ltr">
                {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
              </span>
              <span className="team__who">{caption}</span>
            </figcaption>
          )}

          {count > 1 && (
            <>
              <div className="team__controls">
                <button type="button" onClick={() => go(index - 1)} aria-label={t.prevPhoto}>
                  <svg className="team__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                </button>
                <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? t.playSlideshow : t.pauseSlideshow}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">{paused ? <path d="M8 5l11 7-11 7z" /> : <path d="M8 5v14M16 5v14" />}</svg>
                </button>
                <button type="button" onClick={() => go(index + 1)} aria-label={t.nextPhoto}>
                  <svg className="team__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
              {/* The bar is the clock: it pauses on hover, focus or the pause button, and advances when it fills. */}
              <div className="team__progress" key={index} onAnimationEnd={() => go(index + 1)} />
            </>
          )}
        </figure>
        <ol className="team__list">
          {MEMBERS.map((name, i) => {
            const slide = firstSlideOf.get(i);
            const active = current?.member === i;
            return (
              <li key={name} className={active ? "is-active" : undefined} style={{ ["--i" as string]: i }}>
                <span className="team__num">{String(i + 1).padStart(2, "0")}</span>
                {slide === undefined ? (
                  <span className="team__name">{t.members[i]}</span>
                ) : (
                  <button type="button" className="team__name" aria-current={active || undefined} onClick={() => go(slide)}>
                    {t.members[i]}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </main>
  );
}
