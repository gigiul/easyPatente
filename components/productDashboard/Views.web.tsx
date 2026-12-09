import {ContentReport} from './ContentReport.web';
import { useState } from "react";
import { Bars, Card, Empty, Funnel, Help, Icon, Ring, Stat } from "./ui.web";
import {
  featureLabels,
  help,
  metric,
  number,
  operationLabels,
  operationTotals,
  originLabels,
  percent,
  rate,
  sourceLabels,
  stageLabels,
  tutorialOutcome,
  value,
  type Section,
  type Snapshot,
} from "./model";

export function Kpis({ data }: { data: Snapshot | null }) {
  const visitors = metric(data, "acquisition", "landing"),
    activated = metric(data, "acquisition", "activation_7d"),
    d7 = metric(data, "retention", "D7");
  const ops = operationTotals(data?.operations);
  return (
    <div className="ep-kpis">
      <Stat
        label="Visitatori osservati"
        display={number(value(visitors))}
        detail="Soggetti distinti sulla landing"
        helpText={help.visitors}
        icon="users"
      />
      <Stat
        label="Primo modulo entro 7 giorni"
        display={percent(rate(activated))}
        detail={
          activated
            ? `${number(activated.n)} su ${number(activated.base)} primi accessi maturi`
            : "Coorte non ancora disponibile"
        }
        helpText={help.activation}
        icon="spark"
        tone="green"
      />
      <Stat
        label="Ritorno dopo 7 giorni"
        display={percent(rate(d7))}
        detail={
          d7
            ? `${number(d7.n)} su ${number(d7.base)} persone della coorte`
            : "Coorte non ancora disponibile"
        }
        helpText={help.retention}
        icon="clock"
        tone="purple"
      />
      <Stat
        label="Fallimenti server"
        display={percent(ops?.errorRate)}
        detail={
          ops
            ? `${number(ops.failed)} su ${number(ops.total)} operazioni`
            : "Nessuna operazione disponibile"
        }
        helpText={help.reliability}
        icon="pulse"
        tone="amber"
        note="Tutte le piattaforme e release"
      />
    </div>
  );
}
function AcquisitionFunnel({ data }: { data: Snapshot | null }) {
  return (
    <Card
      title="Dalla visita al primo accesso"
      description="Dove si interrompe il percorso di iscrizione?"
      helpText={help.funnel}
    >
      <Funnel
        rows={[
          ["Visita alla landing", "landing"],
          ["Inizia l’iscrizione", "signup_started"],
          ["Registrazione accettata", "signup_accepted"],
          ["Primo accesso", "first_login"],
        ].map(([label, key]) => ({
          label,
          row: metric(data, "acquisition", key),
        }))}
      />
    </Card>
  );
}
function Retention({ data }: { data: Snapshot | null }) {
  return (
    <Card
      title="Tornano a esercitarsi?"
      description="Coorti mature · giorni di calendario Europe/Rome"
      helpText={help.retention}
    >
      <div className="ep-rings">
        <Ring
          row={metric(data, "retention", "D1")}
          label="Il giorno dopo"
          subtitle="Ritorno D1"
        />
        <Ring
          row={metric(data, "retention", "D7")}
          label="Dopo una settimana"
          subtitle="Ritorno D7"
          color="#9670ce"
        />
      </div>
    </Card>
  );
}
function Usage({ data }: { data: Snapshot | null }) {
  const rows = (data?.report.metrics ?? [])
    .filter((row) => row.section === "usage")
    .sort((a, b) => b.n - a.n);
  return (
    <Card
      title="Gli strumenti più usati"
      description="Persone che aprono ciascuna funzione"
      helpText={help.usage}
    >
      <Bars
        rows={rows.map((row) => ({
          label: featureLabels[row.key] ?? row.key,
          n: row.n,
        }))}
        color="green"
      />
      <p className="ep-note">
        Una persona può comparire in più funzioni. Qui misuriamo aperture, non
        tempo di studio.
      </p>
    </Card>
  );
}
function Sources({ data }: { data: Snapshot | null }) {
  const rows = (data?.report.metrics ?? [])
    .filter(
      (row) => row.section === "acquisition" && row.key.startsWith("source/"),
    )
    .sort((a, b) => b.n - a.n);
  return (
    <Card
      title="Da dove arrivano"
      description="Soggetti distinti per sorgente osservata"
      helpText={help.sources}
    >
      <Bars
        rows={rows.map((row) => ({
          label: sourceLabels[row.key.slice(7)] ?? row.key.slice(7),
          n: row.n,
        }))}
      />
      <p className="ep-note">
        Le sorgenti possono sovrapporsi. Non sono quote di un unico totale.
      </p>
    </Card>
  );
}
function Landing({ data }: { data: Snapshot | null }) {
  const items = [
    [
      "quiz_answered",
      "Provano il quiz",
      "Prima risposta al quiz dimostrativo",
      "layers",
    ],
    [
      "ai_opened",
      "Esplorano la demo AI",
      "Apertura della spiegazione di esempio",
      "spark",
    ],
    [
      "signup_click",
      "Scelgono di iscriversi",
      "Clic sul pulsante di iscrizione",
      "users",
    ],
  ];
  return (
    <Card
      title="Cosa fanno sulla landing"
      description="Tre azioni indipendenti, prima dell’accesso"
      helpText={help.landing}
    >
      <div className="ep-landing-actions">
        {items.map(([key, title, caption, icon]) => (
          <div key={key}>
            <span className="ep-action-icon">
              <Icon name={icon} />
            </span>
            <strong>{number(value(metric(data, "landing", key)))}</strong>
            <h3>{title}</h3>
            <p>{caption}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
function Tutorial({ data }: { data: Snapshot | null }) {
  const [replay, setReplay] = useState(false);
  const entry = replay ? "profile_replay" : "first_run";
  return (
    <Card
      title="La guida iniziale"
      description="Eventi osservati nel periodo selezionato"
      helpText={help.tutorial}
      action={
        <div className="ep-segment small" aria-label="Tipo di guida">
          <button aria-pressed={!replay} onClick={() => setReplay(false)}>
            Primo avvio
          </button>
          <button aria-pressed={replay} onClick={() => setReplay(true)}>
            Replay
          </button>
        </div>
      }
    >
      <div className="ep-tutorial-stats">
        {[
          ["tutorial_started", "Iniziano"],
          ["tutorial_completed", "Completano"],
          ["tutorial_skipped", "Saltano"],
        ].map(([key, title]) => (
          <div key={key}>
            <strong>
              {number(value(metric(data, "tutorial", `${key}/${entry}`)))}
            </strong>
            <span>{title}</span>
          </div>
        ))}
      </div>
      <p className="ep-note">
        Questi conteggi possono appartenere a coorti diverse. Il completamento
        della guida non equivale al completamento di un modulo reale.
      </p>
    </Card>
  );
}
function Dropoff({ data }: { data: Snapshot | null }) {
  const rows = data?.dropoff;
  return (
    <Card
      title="Dove si ferma la prima guida"
      description="Esito a 7 giorni da ciascuna fase · solo coorti mature"
      helpText={help.dropoff}
      scope="Solo filtro periodo · tutte le piattaforme e release"
    >
      {rows?.length ? (
        <>
          <div className="ep-legend">
            <span>
              <i className="green" />
              Prosegue
            </span>
            <span>
              <i className="amber" />
              Salta
            </span>
            <span>
              <i className="muted" />
              Non prosegue
            </span>
          </div>
          <div className="ep-dropoff">
            {rows.map((row) => {
              const outcome = tutorialOutcome(row);
              if (!outcome) return null;
              return (
                <div key={row.step} className="ep-drop-row">
                  <div>
                    <strong>
                      {row.step}.{" "}
                      {stageLabels[Number(row.step) - 1] ?? "Fase guida"}
                    </strong>
                    <span>{number(outcome.base)} persone</span>
                  </div>
                  <div
                    className="ep-stacked"
                    role="img"
                    aria-label={`${outcome.advanced} proseguono, ${outcome.skipped} saltano, ${outcome.abandoned} non proseguono su ${outcome.base}`}
                  >
                    <span
                      className="green"
                      style={{
                        width: `${(outcome.advanced / outcome.base) * 100}%`,
                      }}
                    />
                    <span
                      className="amber"
                      style={{
                        width: `${(outcome.skipped / outcome.base) * 100}%`,
                      }}
                    />
                    <span
                      className="muted"
                      style={{
                        width: `${(outcome.abandoned / outcome.base) * 100}%`,
                      }}
                    />
                  </div>
                  <div className="ep-drop-counts">
                    <span>{number(outcome.advanced)} proseguono</span>
                    <span>{number(outcome.skipped)} saltano</span>
                    <span>{number(outcome.abandoned)} non proseguono</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <Empty
          title={
            rows === null
              ? "Report non disponibile"
              : "Attendiamo le prime coorti mature"
          }
          description="Occorrono 7 giorni di osservazione e gruppi sufficientemente numerosi. Il replay è escluso da questo grafico."
        />
      )}
    </Card>
  );
}
function Conversion({ data }: { data: Snapshot | null }) {
  const [origin, setOrigin] = useState("home_category");
  const stage = (key: string) => metric(data, "conversion", `${origin}/${key}`);
  return (
    <Card
      title="Il percorso verso Premium"
      description="Primo acquisto entro 7 giorni dall’esposizione · coorti mature"
      helpText={help.conversion}
      action={
        <select
          aria-label="Punto di ingresso Premium"
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
        >
          {Object.entries(originLabels).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      }
    >
      <Funnel
        rows={[
          { label: "Vedono la proposta", row: stage("view") },
          { label: "Toccano la CTA", row: stage("click") },
          { label: "Checkout creato", row: stage("checkout") },
          { label: "Primo pagamento", row: stage("paid") },
        ]}
      />
      <p className="ep-note">
        Un funnel per punto di ingresso. Le persone possono comparire in più
        percorsi.
      </p>
    </Card>
  );
}
function Payments({ data }: { data: Snapshot | null }) {
  return (
    <Card
      title="Pagamenti registrati"
      description="Il dato contabile, indipendente dal consenso"
      helpText={help.payments}
      scope="Solo filtro periodo · tutte le piattaforme e release"
    >
      <div className="ep-payment-total">
        <span className="ep-stat-icon green">
          <Icon name="card" size={24} />
        </span>
        <strong>{number(data?.payments)}</strong>
        <span>pagamenti confermati</span>
      </div>
      <p className="ep-note">
        Include primi acquisti e rinnovi, anche senza consenso analytics. Non
        rappresenta il numero di clienti o il fatturato.
      </p>
      {data?.payments == null && (
        <p className="ep-inline-warning">
          Il totale contabile non è disponibile. Nessun valore è stato stimato.
        </p>
      )}
      <div className="ep-plan-list">
        {[
          ["monthly", "Mensile"],
          ["six_month_pass", "Pass 6 mesi"],
        ].map(([key, label]) => (
          <div key={key}>
            <span>{label} · primi acquirenti osservati</span>
            <strong>
              {number(
                value(
                  metric(data, "conversion", `purchase_confirmed/${key}/first`),
                ),
              )}
            </strong>
          </div>
        ))}
      </div>
      <p className="ep-note">
        I conteggi per piano sopra usano il filtro prodotto e il consenso: non
        sono la ripartizione del totale contabile.
      </p>
    </Card>
  );
}
function dateLabel(date: string) {
  return Number.isFinite(Date.parse(date))
    ? new Intl.DateTimeFormat("it-IT", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Rome",
      }).format(new Date(date))
    : "Non disponibile";
}
function Operations({ data }: { data: Snapshot | null }) {
  const rows = data?.operations;
  return (
    <Card
      title="Salute delle operazioni server"
      description="Conteggi operativi registrati, non stime di disponibilità"
      helpText={help.reliability}
      scope="Solo filtro periodo · tutte le piattaforme e release"
    >
      {rows?.length ? (
        <div className="ep-table-wrap">
          <table className="ep-ops-table">
            <thead>
              <tr>
                <th>Operazione</th>
                <th>Totali</th>
                <th>Fallimenti</th>
                <th>Tasso</th>
                <th>
                  Tempi di risposta{" "}
                  <Help title="Tempi di risposta" text={help.latency} />
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const r = row.total > 0 ? row.failed / row.total : null;
                const label = operationLabels[row.operation] ?? row.operation;
                const denominator = Math.max(
                  row.total,
                  row.lt1s + row.lt5s + row.gte5s,
                );
                return (
                  <tr key={row.operation}>
                    <th scope="row">
                      <span>{label}</span>
                      <small>Ultima ora · {dateLabel(row.latest)}</small>
                    </th>
                    <td
                      data-label="Totali"
                      aria-label={`Totali: ${number(row.total)}`}
                    >
                      {number(row.total)}
                    </td>
                    <td
                      data-label="Fallimenti"
                      aria-label={`Fallimenti: ${number(row.failed)}`}
                    >
                      {number(row.failed)}
                    </td>
                    <td data-label="Tasso" aria-label={`Tasso: ${percent(r)}`}>
                      <span
                        className={`ep-rate ${r !== null && r >= 0.03 ? "warning" : "neutral"}`}
                      >
                        {percent(r)}
                      </span>
                    </td>
                    <td data-label="Tempi di risposta">
                      <div
                        className="ep-stacked latency"
                        role="img"
                        aria-label={`${label}: ${row.lt1s} sotto 1 secondo, ${row.lt5s} da 1 a 5 secondi, ${row.gte5s} da 5 secondi in su`}
                      >
                        <span
                          className="green"
                          style={{
                            width: `${denominator ? (row.lt1s / denominator) * 100 : 0}%`,
                          }}
                        />
                        <span
                          className="blue"
                          style={{
                            width: `${denominator ? (row.lt5s / denominator) * 100 : 0}%`,
                          }}
                        />
                        <span
                          className="amber"
                          style={{
                            width: `${denominator ? (row.gte5s / denominator) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <small>
                        {number(row.lt1s)} / {number(row.lt5s)} /{" "}
                        {number(row.gte5s)}
                      </small>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="ep-legend">
            <span>
              <i className="green" />
              &lt; 1 s
            </span>
            <span>
              <i className="blue" />
              1–5 s
            </span>
            <span>
              <i className="amber" />≥ 5 s
            </span>
            <span>
              <i className="muted" />
              Non misurata
            </span>
          </div>
        </div>
      ) : (
        <Empty
          title={
            rows === null
              ? "Diagnostica non disponibile"
              : "Nessuna operazione registrata"
          }
          description="Un report vuoto non dimostra l’assenza di errori. Verifica che la diagnostica sia attiva e aggiornata."
        />
      )}
    </Card>
  );
}
function ClientDiagnostics({ data }: { data: Snapshot | null }) {
  const rows =
    data?.report.metrics.filter((row) => row.section === "reliability") ?? [];
  const results: Record<string, string> = {
    success: "Riuscita",
    failure: "Fallita",
    cancel: "Annullata",
    declined: "Pagamento rifiutato",
  };
  return (
    <Card
      title="Segnalazioni dal client"
      description="Solo utenti consenzienti · filtri prodotto applicati"
      helpText={help.client}
    >
      {rows.length ? (
        <div className="ep-client-list">
          {rows.map((row) => {
            const [operation, result, platform, release] = row.key.split("/");
            return (
              <div key={row.key}>
                <span
                  className={`ep-client-dot ${result === "failure" ? "failure" : ""}`}
                />
                <div>
                  <strong>
                    {operationLabels[operation] ?? operation} ·{" "}
                    {results[result] ?? result}
                  </strong>
                  <small>
                    {platform} · release {release}
                  </small>
                </div>
                <strong>{number(row.n)}</strong>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty description="La diagnostica client richiede consenso e gruppi sufficientemente numerosi. Nessuna riga visibile non significa zero errori." />
      )}
    </Card>
  );
}
function ActivationHighlight({
  data,
  navigate,
}: {
  data: Snapshot | null;
  navigate: (section: Section) => void;
}) {
  const activated = metric(data, "acquisition", "activation_7d");
  return (
    <section className="ep-highlight">
      <div className="ep-highlight-top">
        <span className="ep-highlight-icon">
          <Icon name="spark" size={24} />
        </span>
        <span>IL PRIMO TRAGUARDO</span>
      </div>
      <h2>
        Dal primo accesso
        <br />
        al primo modulo.
      </h2>
      <strong className="ep-highlight-value">{percent(rate(activated))}</strong>
      <p>
        {activated
          ? `${number(activated.n)} persone su ${number(activated.base)} della coorte matura completano un modulo reale entro 7 giorni.`
          : "I primi risultati appariranno quando la coorte avrà raggiunto i 7 giorni di osservazione."}
      </p>
      <button onClick={() => navigate("activation")}>
        Esplora l’attivazione <Icon name="arrow" size={18} />
      </button>
      <span className="ep-highlight-note">
        Il tutorial dimostrativo è escluso.
      </span>
    </section>
  );
}
export function DashboardViews({
  section,
  data,
  navigate,
}: {
  section: Section;
  data: Snapshot | null;
  navigate: (section: Section) => void;
}) {
  if (section === "overview")
    return (
      <>
        <Kpis data={data} />
        <div className="ep-grid wide">
          <AcquisitionFunnel data={data} />
          <ActivationHighlight data={data} navigate={navigate} />
        </div>
        <div className="ep-grid equal">
          <Usage data={data} />
          <Retention data={data} />
        </div>
        <div className="ep-overview-footer">
          <Icon name="shield" />
          <p>
            <strong>Leggi il contesto, poi il numero.</strong> Le statistiche
            prodotto coprono i soli consenzienti. I report operativi hanno una
            popolazione diversa.
          </p>
          <button onClick={() => navigate("reliability")}>
            Controlla il servizio <Icon name="arrow" size={17} />
          </button>
        </div>
      </>
    );
  if (section === "acquisition")
    return (
      <>
        <div className="ep-grid wide">
          <AcquisitionFunnel data={data} />
          <Sources data={data} />
        </div>
        <Landing data={data} />
        <ContentReport data={data} />
      </>
    );
  if (section === "activation")
    return (
      <>
        <div className="ep-grid equal">
          <Card
            title="Il primo modulo reale"
            description="Attivazione entro 7 giorni · coorte matura"
            helpText={help.activation}
          >
            <Ring
              row={metric(data, "acquisition", "activation_7d")}
              label="Completano un modulo"
              subtitle="Dopo il primo login osservabile"
              color="#31847a"
            />
            <p className="ep-note">
              La guida, l’apertura del modulo e il completamento del quiz sono
              momenti diversi. Qui conta il salvataggio del primo modulo reale.
            </p>
          </Card>
          <Retention data={data} />
        </div>
        <Tutorial data={data} />
        <Dropoff data={data} />
      </>
    );
  if (section === "usage")
    return (
      <>
        <div className="ep-grid equal">
          <Usage data={data} />
          <Landing data={data} />
        </div>
        <div className="ep-info-callout">
          <Icon name="info" />
          <p>
            <strong>Cosa possiamo misurare oggi</strong> Le API espongono
            conteggi aggregati per periodo. Questa dashboard non inventa un
            andamento giornaliero, durata delle sessioni o confronti con il
            periodo precedente.
          </p>
        </div>
      </>
    );
  if (section === "conversion")
    return (
      <>
        <div className="ep-grid wide">
          <Conversion data={data} />
          <Payments data={data} />
        </div>
        <div className="ep-info-callout">
          <Icon name="info" />
          <p>
            <strong>Funnel e contabilità hanno scopi diversi.</strong> Il primo
            descrive il percorso degli utenti consenzienti. Il totale contabile
            include tutti i pagamenti, anche i rinnovi.
          </p>
        </div>
      </>
    );
  return (
    <>
      <div className="ep-reliability-summary">
        <KpisReliability data={data} />
      </div>
      <Operations data={data} />
      <ClientDiagnostics data={data} />
    </>
  );
}
function KpisReliability({ data }: { data: Snapshot | null }) {
  const ops = operationTotals(data?.operations);
  return (
    <div className="ep-kpis three">
      <Stat
        label="Operazioni registrate"
        display={number(ops?.total)}
        detail="Richieste incluse nel report server"
        helpText={help.reliability}
        icon="layers"
      />
      <Stat
        label="Operazioni fallite"
        display={number(ops?.failed)}
        detail="Conteggio dei fallimenti registrati"
        helpText={help.reliability}
        icon="pulse"
        tone="amber"
      />
      <Stat
        label="Tasso di fallimento"
        display={percent(ops?.errorRate)}
        detail="Fallimenti / operazioni totali"
        helpText={help.reliability}
        icon="shield"
        tone="green"
        note="Solo periodo · tutte le piattaforme e release"
      />
    </div>
  );
}
