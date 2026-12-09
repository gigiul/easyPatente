import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { demoSnapshot } from "./demo";
import { DashboardViews } from "./Views.web";
import {
  defaultFilters,
  help,
  sections,
  type DemoScenario,
  type Filters,
  type Section,
  type Snapshot,
} from "./model";
import { Glossary, Help, Icon } from "./ui.web";
import { dashboardCss } from "./styles";

export default function AdminDashboard({ demo = false }: { demo?: boolean }) {
  const [section, setSection] = useState<Section>("overview");
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [scenario, setScenario] = useState<DemoScenario>("complete");
  const [refresh, setRefresh] = useState(0);
  const [remote, setRemote] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState<string | null>(null);
  const [glossary, setGlossary] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const mobileNav = useRef<HTMLElement>(null);
  const closeGlossary = useCallback(() => setGlossary(false), []);
  const mock = useMemo(
    () =>
      demo
        ? { data: demoSnapshot(filters, scenario), revision: refresh }
        : null,
    [demo, filters, scenario, refresh],
  );
  const data = demo ? mock!.data : remote;
  const denied = demo ? scenario === "denied" : error === "forbidden";
  const page = sections.find((item) => item.id === section)!;
  useEffect(() => {
    if (demo) return;
    let active = true;
    setLoading(true);
    setError(null);
    setRemote(null);
    void import("@/queries/productDashboard")
      .then(({ fetchProductDashboard }) => fetchProductDashboard(filters))
      .then((result) => {
        if (active) setRemote(result);
      })
      .catch((reason) => {
        if (active)
          setError(
            reason instanceof Error && reason.message === "forbidden"
              ? "forbidden"
              : "unavailable",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [demo, filters, refresh]);
  useEffect(() => {
    const reveal = () => {
      if (window.matchMedia("(max-width:760px)").matches)
        mobileNav.current
          ?.querySelector<HTMLElement>("[aria-current=page]")
          ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    reveal();
    window.addEventListener("resize", reveal);
    return () => window.removeEventListener("resize", reveal);
  }, [section]);
  const navigate = (next: Section) => {
    setSection(next);
    shell.current?.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() =>
      heading.current?.focus({ preventScroll: true }),
    );
  };
  const updateFilter = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const latest = data?.report.latest;
  const stale = latest ? Date.now() - Date.parse(latest) > 86400000 : false;
  const latestLabel = latest
    ? new Intl.DateTimeFormat("it-IT", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Rome",
      }).format(new Date(latest))
    : "In attesa dei primi eventi";
  const environment =
    process.env.EXPO_PUBLIC_ENV === "production" ? "PROD" : "DEV";
  return (
    <div className="ep-admin">
      <style>{dashboardCss}</style>
      <aside className="ep-sidebar" aria-label="Navigazione amministrativa">
        <div className="ep-brand">
          <span className="ep-logo" aria-hidden="true">
            ep
          </span>
          <div>
            <strong>easyPatente</strong>
            <small>Amministrazione</small>
          </div>
        </div>
        <div>
          <p className="ep-nav-caption">IL TUO PRODOTTO</p>
          <nav>
            {sections.map((item) => (
              <button
                key={item.id}
                aria-current={item.id === section ? "page" : undefined}
                onClick={() => navigate(item.id)}
              >
                <Icon name={item.icon} size={19} />
                {item.label}
                {item.id === section && <i className="ep-nav-dot" />}
              </button>
            ))}
          </nav>
        </div>
        <div className="ep-sidebar-bottom">
          <button className="ep-sidebar-help" onClick={() => setGlossary(true)}>
            <Icon name="book" size={17} />
            Guida alle metriche
          </button>
          <div className="ep-sidebar-privacy">
            <Icon name="shield" size={19} />
            <div>
              <strong>Solo dati aggregati</strong>Nessun profilo individuale
              <br />
              in questa dashboard.
            </div>
          </div>
        </div>
      </aside>
      <div className="ep-shell" ref={shell}>
        <header className="ep-topbar">
          <div className="ep-breadcrumb">
            <span>Amministrazione</span>
            <span>/</span>
            <strong>{page.label}</strong>
          </div>
          <div className="ep-mobile-brand">
            <span className="ep-logo" aria-hidden="true">
              ep
            </span>
            <strong>easyPatente</strong>
          </div>
          <div className="ep-topbar-right">
            <span className="ep-env">{demo ? "DEMO LOCALE" : environment}</span>
            <a className="ep-back-link" href="/">
              Apri l’app <Icon name="arrow" size={15} />
            </a>
          </div>
          <nav
            ref={mobileNav}
            className="ep-mobile-nav"
            aria-label="Sezioni dashboard"
          >
            {sections.map((item) => (
              <button
                key={item.id}
                aria-current={item.id === section ? "page" : undefined}
                onClick={(event) => {
                  event.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "nearest",
                  });
                  navigate(item.id);
                }}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </header>
        <main className="ep-main">
          {demo && (
            <div className="ep-demo-ribbon">
              <div className="ep-demo-copy">
                <Icon name="info" size={17} />
                <span>
                  <strong>Dati dimostrativi.</strong>
                  <span className="ep-demo-description">
                    {" "}
                    Numeri inventati e filtri simulati. Nessun report reale
                    viene richiesto.
                  </span>
                </span>
              </div>
              <label className="ep-demo-control">
                Scenario{" "}
                <select
                  aria-label="Scenario dati dimostrativi"
                  value={scenario}
                  onChange={(event) =>
                    setScenario(event.target.value as DemoScenario)
                  }
                >
                  <option value="complete">Dati completi</option>
                  <option value="sparse">Dati insufficienti</option>
                  <option value="stale">Dati non aggiornati</option>
                  <option value="disabled">Raccolta disattivata</option>
                  <option value="denied">Accesso negato</option>
                </select>
              </label>
            </div>
          )}
          <div className="ep-page-heading">
            <div>
              <span className="ep-eyebrow">PRODUCT ANALYTICS</span>
              <h1 ref={heading} tabIndex={-1}>
                {page.label}
              </h1>
              <p>{page.description}</p>
            </div>
            <button
              className="ep-button"
              onClick={() => setRefresh((previous) => previous + 1)}
              disabled={loading}
              aria-label="Aggiorna i report"
            >
              <Icon name="refresh" size={16} />
              <span>Aggiorna</span>
            </button>
          </div>
          {!denied && (
            <>
              <div className="ep-filterbar">
                <div className="ep-segment" aria-label="Periodo del report">
                  <button
                    aria-pressed={filters.days === 7}
                    onClick={() => updateFilter("days", 7)}
                  >
                    Ultimi 7 giorni
                  </button>
                  <button
                    aria-pressed={filters.days === 28}
                    onClick={() => updateFilter("days", 28)}
                  >
                    Ultimi 28 giorni
                  </button>
                </div>
                <label className="ep-filter-field">
                  Piattaforma
                  <select
                    value={filters.platform}
                    onChange={(event) =>
                      updateFilter(
                        "platform",
                        event.target.value as Filters["platform"],
                      )
                    }
                  >
                    <option value="all">Tutte</option>
                    <option value="web">Web</option>
                    <option value="android">Android</option>
                    <option value="ios">iOS</option>
                  </select>
                </label>
                <label className="ep-filter-field">
                  Release
                  <select
                    value={filters.release}
                    onChange={(event) =>
                      updateFilter(
                        "release",
                        event.target.value as Filters["release"],
                      )
                    }
                  >
                    <option value="all">Tutte le release</option>
                    <option value="current">Release configurata</option>
                  </select>
                </label>
                <div className="ep-filter-help">
                  Ambito dei filtri
                  <Help title="Ambito dei filtri" text={help.filters} />
                </div>
              </div>
              <div className="ep-context">
                <div>
                  <span className={`ep-live-dot ${stale ? "stale" : ""}`} />
                  <span>
                    {latest ? `Ultimo evento · ${latestLabel}` : latestLabel}
                  </span>
                </div>
                <button onClick={() => setGlossary(true)}>
                  <Icon name="book" size={14} />
                  Come leggere i numeri
                </button>
              </div>
            </>
          )}
          {!denied &&
            data &&
            !loading &&
            (!data.report.enabled ||
              stale ||
              data.report.quota_exhausted ||
              !!data.partial.length) && (
              <div className="ep-status-stack">
                {!data.report.enabled && (
                  <div className="ep-status" role="status">
                    <Icon name="info" size={17} />
                    <p>
                      <strong>Raccolta prodotto disattivata.</strong> I dati
                      storici restano visibili. Non aspettarti nuovi eventi
                      finché la raccolta è spenta.
                    </p>
                  </div>
                )}
                {stale && (
                  <div className="ep-status" role="status">
                    <Icon name="clock" size={17} />
                    <p>
                      <strong>Dati non aggiornati da oltre 24 ore.</strong>{" "}
                      Verifica la raccolta prima di interpretare un calo di
                      utilizzo.
                    </p>
                  </div>
                )}
                {data.report.quota_exhausted && (
                  <div className="ep-status" role="status">
                    <Icon name="info" size={17} />
                    <p>
                      <strong>Quota giornaliera raggiunta.</strong> Alcuni nuovi
                      eventi potrebbero non essere raccolti.
                    </p>
                  </div>
                )}
                {!!data.partial.length && (
                  <div className="ep-status" role="status">
                    <Icon name="info" size={17} />
                    <p>
                      <strong>Alcuni report non sono disponibili:</strong>{" "}
                      {data.partial.join(", ")}. Le altre sezioni restano
                      consultabili.
                    </p>
                  </div>
                )}
              </div>
            )}
          {denied || error ? (
            <div className="ep-error-panel" role="alert">
              <span>
                <Icon name={denied ? "lock" : "pulse"} size={29} />
              </span>
              <h2>
                {denied
                  ? "Questa area è riservata"
                  : "Non riusciamo a caricare i report"}
              </h2>
              <p>
                {denied
                  ? "Per visualizzare i dati serve un account amministratore abilitato. Il tuo account non ha accesso ai report."
                  : "La dashboard non ha ricevuto i dati. Controlla la connessione e riprova: nessun dato è stato sostituito con una stima."}
              </p>
              <div className="ep-error-actions">
                {!denied && (
                  <button
                    className="ep-button primary"
                    onClick={() => setRefresh((previous) => previous + 1)}
                  >
                    Riprova
                  </button>
                )}
                <a className="ep-button" href="/">
                  Torna all’app <Icon name="arrow" size={16} />
                </a>
              </div>
            </div>
          ) : loading ? (
            <div className="ep-loading" role="status" aria-busy="true">
              <p className="ep-loading-label">
                Caricamento dei report amministrativi…
              </p>
              <div className="ep-kpis">
                {[1, 2, 3, 4].map((key) => (
                  <div key={key} className="ep-skeleton" />
                ))}
              </div>
              <div className="ep-skeleton large" />
            </div>
          ) : (
            <DashboardViews section={section} data={data} navigate={navigate} />
          )}
          <footer className="ep-footer">
            <span>easyPatente · Strumenti amministrativi</span>
            <span>
              Prodotto: soli consenzienti · celle piccole nascoste{" "}
              <Help
                title="Copertura e privacy"
                text={help.coverage + " " + help.privacy}
              />
            </span>
          </footer>
        </main>
      </div>
      {glossary && <Glossary close={closeGlossary} />}
    </div>
  );
}
