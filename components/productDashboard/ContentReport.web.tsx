import { useState } from "react";
import { editorialGuides } from "@/lib/seo/pages";
import { Card, Empty, Funnel, Bars } from "./ui.web";
import { metric, value, number, type Snapshot } from "./model";
export function ContentReport({ data }: { data: Snapshot | null }) {
  const [id, setId] = useState("stop"),
    [language, setLanguage] = useState("it");
  const prefix = id + "/" + language + "/",
    row = (stage: string) => metric(data, "content", prefix + stage);
  const sourceLabels: Record<string, string> = {
    campaign: "Campagna dichiarata",
    search_referral: "Provenienza da motore",
    external_referral: "Altro sito",
    direct_unknown: "Diretta / sconosciuta",
  };
  const sources =
    data?.report.metrics.filter(
      (m) => m.section === "content_sources" && m.key.startsWith(prefix),
    ) ?? [];
  const read = metric(data, "content_activity", prefix + "view"),
    click = metric(data, "content_activity", prefix + "click");
  return (
    <Card
      title="Guide · provenienza e conversione"
      description="Percorsi attribuiti alla prima guida osservata, senza duplicare la stessa conversione"
      helpText="Una finestra di attribuzione dura 7 giorni dalla prima guida osservata. Le letture successive nella finestra sono interazioni, senza cambiare la guida d’ingresso. Il funnel considera solo finestre mature ed esiti entro 7 giorni dalla visita alla guida, non dal login. Con 28 giorni selezionati la conservazione di 30 giorni, il lookback e la maturazione limitano la copertura delle coorti mature a circa 16 giorni. Una provenienza da motore non certifica traffico organico: confronta i dati aggregati di Search Console."
    >
      <div className="ep-content-filters">
        <label>
          Guida
          <select value={id} onChange={(e) => setId(e.target.value)}>
            {editorialGuides
              .filter((g) => g.language === "it")
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
          </select>
        </label>
        <label>
          Lingua
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="it">Italiano</option>
            <option value="es">Español</option>
          </select>
        </label>
      </div>
      <div className="ep-tutorial-stats">
        <div>
          <strong>{number(value(read))}</strong>
          <span>Lettori distinti nel periodo</span>
        </div>
        <div>
          <strong>{number(value(click))}</strong>
          <span>Persone che cliccano nel periodo</span>
        </div>
      </div>
      <p className="ep-note">
        I contatori sopra descrivono l’attività corrente. Il funnel sotto usa
        solo coorti mature: i totali possono essere diversi.
      </p>
      <Funnel
        rows={[
          ["Visita guida", "view"],
          ["Clic verso landing / iscrizione", "click"],
          ["Registrazione", "signup"],
          ["Primo accesso", "login"],
          ["Primo modulo reale", "practice"],
        ].map(([label, stage]) => ({ label, row: row(stage) }))}
      />
      {sources.length > 0 ? (
        <Bars
          rows={sources.map((m) => ({
            label: sourceLabels[m.key.slice(prefix.length)] ?? "Sconosciuta",
            n: m.n,
          }))}
        />
      ) : (
        <Empty
          title="Provenienza non ancora disponibile"
          description="Servono consenso, collegamento verificabile e gruppi sufficientemente numerosi. I cambi browser o sottodominio non collegabili non vengono ricostruiti."
        />
      )}
    </Card>
  );
}
