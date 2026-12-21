import { useEffect, useLayoutEffect, useState } from "react";
import { api, type Experiment } from "./api";
import { Gallery } from "./Gallery";
import { KalamSign } from "./KalamSign";
import { Team } from "./Team";
import { Workspace } from "./Workspace";
import { useHashRoute } from "./hooks";
import { I18n, TEXT, initialLang, saveLang, type Lang } from "./i18n";

export function App() {
  const route = useHashRoute();
  const [experiments, setExperiments] = useState<Experiment[] | null>(null);
  const [error, setError] = useState(false);
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = TEXT[lang];

  useEffect(() => {
    api.experiments().then(setExperiments, () => setError(true));
  }, []);

  // Before paint, so switching never flashes the old direction.
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    saveLang(lang);
  }, [lang, t]);

  const current = experiments?.find((e) => e.key === route) ?? null;
  const isTeam = route === "team";

  useEffect(() => {
    document.title = current ? `${t.expTitle(current)} · ${t.brand}` : isTeam ? `${t.teamTitle} · ${t.brand}` : t.brand;
  }, [current, isTeam, t]);

  return (
    <I18n.Provider value={{ lang, t, setLang }}>
    <div className="app">
      <header className="topbar">
        <a href="#/" className="wordmark" aria-label={t.backToGallery}>
          <KalamSign variant="nav" label={t.brand} />
        </a>
        <nav className="topnav" aria-label={t.sections}>
          {experiments?.map((e) => (
            <a key={e.key} href={`#/${e.key}`} title={t.expTitle(e)} aria-current={e.key === route ? "page" : undefined}>
              {t.nav[e.key] ?? t.expTitle(e)}
            </a>
          ))}
          <a href="#/team" aria-current={isTeam ? "page" : undefined}>
            {t.team}
          </a>
        </nav>
        <button type="button" className="langswitch" lang={t.switchLang} title={t.switchTitle} onClick={() => setLang(t.switchLang)}>
          {t.switchTo}
        </button>
      </header>
      {isTeam ? (
        <Team />
      ) : error ? (
        <p className="banner banner--center">{t.serverDown}</p>
      ) : !experiments ? (
        <div className="loading" role="status">
          <KalamSign label={t.brand} loading />
          <p>{t.loading}</p>
        </div>
      ) : current ? (
        <Workspace key={current.key} exp={current} />
      ) : (
        <Gallery experiments={experiments} />
      )}
      <footer className={`footer ${current ? "" : "footer--close"}`}>
        {/* While loading, the sign is already the spinner above; one sign at a time. */}
        {!current && experiments && (
          <div className="footer__sign">
            <KalamSign label={t.signLabel} />
          </div>
        )}
        <a href="https://abdelhmeed.com" target="_blank" rel="noopener noreferrer">
          {t.madeBy} <strong>{t.author}</strong>
          <span aria-hidden="true"> {t.external}</span>
        </a>
      </footer>
    </div>
    </I18n.Provider>
  );
}
