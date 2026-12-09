import {
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { help, number, percent, rate, value, type Metric } from "./model";

const paths: Record<string, ReactNode> = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M15 3a4 4 0 0 1 0 8" />
      <circle cx="9" cy="7" r="4" />
    </>
  ),
  spark: <path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z" />,
  layers: (
    <>
      <path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5m-20 5 10 5 10-5" />
    </>
  ),
  card: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <path d="M2 10h20m-15 5h4" />
    </>
  ),
  pulse: (
    <>
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    </>
  ),
  arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  refresh: (
    <>
      <path d="M20 7v5h-5M4 17v-5h5" />
      <path d="M6.1 7a7 7 0 0 1 11.6-1L20 9M4 15l2.3 3A7 7 0 0 0 18 17" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6m0-10v.1" />
    </>
  ),
  shield: (
    <>
      <path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="12" rx="3" />
      <path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v3" />
    </>
  ),
  close: <path d="m6 6 12 12M6 18 18 6" />,
  book: (
    <>
      <path d="M12 5v16M3 3c4 0 7 0 9 2 2-2 5-2 9-2v16c-4 0-7 0-9 2-2-2-5-2-9-2Z" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
};
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] ?? paths.grid}
    </svg>
  );
}
export function Help({ title, text }: { title: string; text: string }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    width: number;
  } | null>(null);
  const keepOpen = () => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
  };
  const leave = () => {
    keepOpen();
    leaveTimer.current = setTimeout(() => setPosition(null), 150);
  };
  const open = () => {
    keepOpen();
    const rect = button.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(310, window.innerWidth - 32);
    setPosition({
      left: Math.max(
        16,
        Math.min(rect.left - width / 2, window.innerWidth - width - 16),
      ),
      top: Math.max(16, Math.min(rect.bottom + 10, window.innerHeight - 240)),
      width,
    });
  };
  useLayoutEffect(() => {
    if (!position || !tooltip.current) return;
    const top = Math.max(
      16,
      Math.min(
        position.top,
        window.innerHeight -
          tooltip.current.getBoundingClientRect().height -
          16,
      ),
    );
    if (top !== position.top) setPosition({ ...position, top });
  }, [position]);
  useEffect(
    () => () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    },
    [],
  );
  useEffect(() => {
    if (!position) return;
    const close = (e: Event) => {
      if (
        !button.current?.contains(e.target as Node) &&
        !tooltip.current?.contains(e.target as Node)
      )
        setPosition(null);
    };
    const keyboard = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPosition(null);
    };
    const scroll = (e: Event) => {
      if (!tooltip.current?.contains(e.target as Node)) setPosition(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", keyboard);
    window.addEventListener("scroll", scroll, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", keyboard);
      window.removeEventListener("scroll", scroll, true);
    };
  }, [position]);
  return (
    <>
      <button
        ref={button}
        className="ep-help"
        aria-label={`Spiega: ${title}`}
        aria-describedby={position ? id : undefined}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") open();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") leave();
        }}
        onFocus={open}
        onBlur={() => setPosition(null)}
        onClick={open}
      >
        <Icon name="info" size={16} />
      </button>
      {position && (
        <div
          ref={tooltip}
          className="ep-tooltip"
          id={id}
          role="tooltip"
          style={position}
          onPointerEnter={keepOpen}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") leave();
          }}
        >
          <strong>{title}</strong>
          <span>{text}</span>
        </div>
      )}
    </>
  );
}
export function Card({
  title,
  description,
  helpText,
  scope,
  children,
  className = "",
  action,
}: {
  title: string;
  description?: string;
  helpText: string;
  scope?: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <section className={`ep-card ${className}`}>
      <div className="ep-card-heading">
        <div>
          <div className="ep-title-line">
            <h2>{title}</h2>
            <Help title={title} text={helpText} />
          </div>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
      {scope && <span className="ep-scope">{scope}</span>}
      {children}
    </section>
  );
}
export function Empty({
  title = "Dati insufficienti",
  description = "Le celle mancanti possono essere ancora vuote, non mature o nascoste per tutelare gruppi piccoli.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="ep-empty">
      <span className="ep-empty-icon">
        <Icon name="layers" size={24} />
      </span>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}
export function Stat({
  label,
  display,
  detail,
  helpText,
  icon,
  tone = "blue",
  note,
}: {
  label: string;
  display: string;
  detail: string;
  helpText: string;
  icon: string;
  tone?: string;
  note?: string;
}) {
  return (
    <section className="ep-stat">
      <div className="ep-stat-top">
        <span>{label}</span>
        <span className={`ep-stat-icon ${tone}`}>
          <Icon name={icon} />
        </span>
      </div>
      <div className="ep-stat-value">
        {display}
        <Help title={label} text={helpText} />
      </div>
      <p>{detail}</p>
      {note && <span className="ep-stat-note">{note}</span>}
    </section>
  );
}
export function Funnel({
  rows,
  noun = "persone",
}: {
  rows: { label: string; row?: Metric }[];
  noun?: string;
}) {
  const max = Math.max(0, ...rows.map((item) => value(item.row) ?? 0));
  if (!max) return <Empty />;
  return (
    <figure
      className="ep-funnel"
      aria-label="Grafico del percorso, conteggi e percentuali per passaggio"
    >
      <div className="ep-funnel-head">
        <span>Passaggio</span>
        <span>{noun}</span>
        <span>Dal precedente</span>
      </div>
      {rows.map(({ label, row }, i) => (
        <div className="ep-funnel-row" key={label}>
          <div className="ep-funnel-label">
            <span className="ep-step-number">{i + 1}</span>
            <span>{label}</span>
          </div>
          <div className="ep-funnel-track">
            <span
              style={{
                width: `${((value(row) ?? 0) / max) * 100}%`,
                opacity: 1 - i * 0.12,
              }}
            />
          </div>
          <strong>{number(value(row))}</strong>
          <span className="ep-funnel-rate">
            {percent(i === 0 && value(row) ? 1 : rate(row))}
          </span>
        </div>
      ))}
      <figcaption>
        Ogni passaggio conta soggetti distinti. I trattini indicano dati non
        disponibili.
      </figcaption>
    </figure>
  );
}
export function Bars({
  rows,
  color = "blue",
}: {
  rows: { label: string; n: number; detail?: string }[];
  color?: string;
}) {
  const max = Math.max(0, ...rows.map((row) => row.n));
  if (!rows.length) return <Empty />;
  return (
    <figure className={`ep-bars ${color}`} aria-label="Confronto dei conteggi">
      <div className="ep-bar-list">
        {rows.map((row) => (
          <div className="ep-bar-row" key={row.label}>
            <div className="ep-bar-label">
              <span>{row.label}</span>
              <strong>{number(row.n)}</strong>
            </div>
            <div className="ep-bar-track">
              <span style={{ width: `${max ? (row.n / max) * 100 : 0}%` }} />
            </div>
            {row.detail && <small>{row.detail}</small>}
          </div>
        ))}
      </div>
      <figcaption>
        Lunghezze confrontate con il valore più alto, non quote del totale.
      </figcaption>
    </figure>
  );
}
export function Ring({
  row,
  label,
  subtitle,
  color = "#3a68e8",
}: {
  row?: Metric;
  label: string;
  subtitle: string;
  color?: string;
}) {
  const p = rate(row);
  return (
    <div className="ep-retention">
      <div className="ep-ring">
        <svg width="104" height="104" viewBox="0 0 104 104" aria-hidden="true">
          <circle
            cx="52"
            cy="52"
            r="43"
            fill="none"
            stroke="#e9edf4"
            strokeWidth="8"
          />
          <circle
            cx="52"
            cy="52"
            r="43"
            fill="none"
            stroke={color}
            strokeWidth="8"
            pathLength="100"
            strokeDasharray={`${(p ?? 0) * 100} 100`}
            strokeLinecap="round"
            transform="rotate(-90 52 52)"
          />
        </svg>
        <strong>{percent(p)}</strong>
      </div>
      <div>
        <h3>{label}</h3>
        <p>{subtitle}</p>
        <small>
          {row && p !== null
            ? `${number(row.n)} su ${number(row.base)} persone`
            : "Coorte non disponibile"}
        </small>
      </div>
    </div>
  );
}
export function Glossary({ close }: { close: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key !== "Tab") return;
      const nodes = panel.current?.querySelectorAll<HTMLButtonElement>(
        'button, a[href], [tabindex="0"]',
      );
      if (!nodes?.length) return;
      if (event.shiftKey && document.activeElement === nodes[0]) {
        event.preventDefault();
        nodes[nodes.length - 1].focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === nodes[nodes.length - 1]
      ) {
        event.preventDefault();
        nodes[0].focus();
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("keydown", keyboard);
      previous?.focus();
    };
  }, [close]);
  return (
    <div className="ep-dialog-backdrop" onClick={close}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ep-glossary-title"
        className="ep-glossary"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ep-glossary-heading">
          <div>
            <span className="ep-eyebrow">PRIMA DI LEGGERE I NUMERI</span>
            <h2 id="ep-glossary-title">Una guida alle metriche</h2>
          </div>
          <button
            className="ep-icon-button"
            onClick={close}
            aria-label="Chiudi guida"
          >
            <Icon name="close" />
          </button>
        </div>
        <p className="ep-glossary-intro">
          Tre regole: controlla la popolazione, leggi il denominatore e non
          confondere un dato mancante con uno zero.
        </p>
        {[
          ["Copertura del consenso", help.coverage],
          ["Dati insufficienti", help.privacy],
          ["Attivazione entro 7 giorni", help.activation],
          ["Ritorno D1 e D7", help.retention],
          ["Prima guida e replay", help.tutorial],
          ["Pagamenti e conversione", help.payments],
          ["Filtri e ambiti", help.filters],
          ["Errori e tempi di risposta", help.reliability],
        ].map(([title, text]) => (
          <section key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </section>
        ))}
        <button className="ep-button primary" onClick={close}>
          Ho capito
        </button>
      </div>
    </div>
  );
}
