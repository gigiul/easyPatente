export type Section =
  | "overview"
  | "acquisition"
  | "activation"
  | "usage"
  | "conversion"
  | "reliability";
export type Filters = {
  days: 7 | 28;
  platform: "all" | "web" | "android" | "ios";
  release: "all" | "current";
};
export type Metric = {
  section: string;
  key: string;
  n: number;
  base: number | null;
};
export type Report = {
  enabled: boolean;
  latest: string | null;
  quota_exhausted: boolean;
  metrics: Metric[];
};
export type Operation = {
  operation: string;
  total: number;
  failed: number;
  percent_failed: number;
  lt1s: number;
  lt5s: number;
  gte5s: number;
  latest: string;
};
export type Dropoff = {
  step: string;
  base: number;
  skips: number;
  abandoned: number;
};
export type Snapshot = {
  report: Report;
  operations: Operation[] | null;
  payments: number | null;
  dropoff: Dropoff[] | null;
  receivedAt: string;
  partial: string[];
};
export type DemoScenario =
  | "complete"
  | "sparse"
  | "stale"
  | "disabled"
  | "denied";
export const defaultFilters: Filters = {
  days: 7,
  platform: "all",
  release: "all",
};
export const sections: {
  id: Section;
  label: string;
  icon: string;
  description: string;
}[] = [
  {
    id: "overview",
    label: "Panoramica",
    icon: "grid",
    description:
      "Una lettura rapida di acquisizione, apprendimento e salute del servizio.",
  },
  {
    id: "acquisition",
    label: "Acquisizione",
    icon: "users",
    description:
      "Da dove arrivano le persone e dove si ferma la registrazione.",
  },
  {
    id: "activation",
    label: "Attivazione",
    icon: "spark",
    description: "Il primo modulo, la guida iniziale e il ritorno allo studio.",
  },
  {
    id: "usage",
    label: "Utilizzo",
    icon: "layers",
    description:
      "Quali strumenti vengono aperti e come viene esplorata la landing.",
  },
  {
    id: "conversion",
    label: "Conversione",
    icon: "card",
    description: "Dall’interesse per Premium al primo acquisto confermato.",
  },
  {
    id: "reliability",
    label: "Affidabilità",
    icon: "pulse",
    description:
      "Operazioni riuscite, errori e tempi di risposta del servizio.",
  },
];
export const featureLabels: Record<string, string> = {
  study: "Studio",
  review: "Ripasso errori",
  statistics: "Statistiche",
  chat: "Chat AI",
};
export const operationLabels: Record<string, string> = {
  auth: "Accesso",
  image: "Immagini quiz",
  submit: "Salvataggio quiz",
  chat: "Chat AI",
  live: "Voce AI",
  explain: "Spiegazioni",
  checkout: "Checkout",
  webhook: "Conferme pagamento",
  render: "Interfaccia",
};
export const originLabels: Record<string, string> = {
  home_category: "Categoria in Home",
  study_category: "Categoria in Studio",
  profile: "Profilo",
  chat: "Ingresso chat",
};
export const sourceLabels: Record<string, string> = {
  search: "Ricerca",
  social: "Social",
  school: "Autoscuole",
  other: "Altre campagne",
  unknown: "Sorgente sconosciuta",
};
export const stageLabels = [
  "Categoria",
  "Primo modulo",
  "Risposta al quiz",
  "Navigazione",
];
export const help = {
  coverage:
    "Le metriche di prodotto descrivono soltanto chi ha accettato le statistiche. Non rappresentano tutti i visitatori o tutti gli iscritti. I dati dei gruppi piccoli vengono nascosti dal server.",
  privacy:
    "Le celle prodotto con meno di 5 soggetti e alcune differenze piccole vengono nascoste. Un trattino significa dato assente, nascosto o non ancora maturo: non significa zero.",
  visitors:
    "Soggetti analytics distinti con una visita osservata alla landing nel periodo. La stessa persona su browser diversi può essere contata più volte. Sono inclusi solo i consenzienti.",
  funnel:
    "Percorso dei visitatori osservati sulla landing nel periodo: visita, inizio iscrizione, registrazione accettata da Auth e primo login successivo. Ogni percentuale usa il denominatore restituito per quel passaggio. Le iscrizioni non collegabili alla visita non entrano in questo percorso.",
  activation:
    "Persone che completano un modulo reale entro 7 giorni dal primo login osservabile, divise per i primi login della coorte matura restituita dal server. La guida non conta come esercitazione. Questa coorte può precedere il periodo delle visite.",
  retention:
    "Quota della coorte di primo login osservabile che compie un’azione reale esattamente il giorno successivo (D1) o dopo 7 giorni (D7). Giorni di calendario Europe/Rome. Le coorti non ancora mature sono escluse.",
  sources:
    "Soggetti distinti per codice campagna consentito. Uno stesso soggetto può comparire in più sorgenti: questi conteggi non vanno sommati. Sconosciuta include visite senza attribuzione verificabile.",
  usage:
    "Soggetti distinti che aprono una funzione nel periodo. Una persona può usare più funzioni. Questi conteggi non sono sessioni, tempo di studio o moduli completati. Il backend attuale espone Studio, Ripasso, Statistiche e Chat.",
  landing:
    "Soggetti distinti che fanno ciascuna azione sulla landing. Le azioni non sono necessariamente in sequenza: non sono un funnel e non vanno sommate come visitatori unici.",
  tutorial:
    "Conteggi nel periodo, separati fra prima esecuzione e replay. Inizi, completamenti e salti possono riferirsi a persone che hanno iniziato in periodi diversi: non ricavare un tasso dividendo questi contatori.",
  dropoff:
    "Prima esecuzione della guida, osservata per 7 giorni dopo ogni fase. Prosegue significa fase successiva raggiunta o guida completata; Salta è una chiusura esplicita senza avanzamento; Non prosegue è l’assenza di entrambi gli esiti. Usa tutte le piattaforme e release. Le celle piccole sono nascoste.",
  conversion:
    "Per ciascun punto di ingresso, segue i soggetti consenzienti dalla prima esposizione alla CTA al pagamento iniziale entro 7 giorni. Include solo esposizioni mature. Lo stesso soggetto può comparire in più punti di ingresso: non sommare i funnel.",
  payments:
    "Totale contabile dei pagamenti confermati, inclusi rinnovi e account senza consenso analytics. È un conteggio di pagamenti, non di persone o di ricavi. Usa solo il periodo, tutte le piattaforme e release. Indisponibile non significa zero.",
  reliability:
    "Fallimenti divisi per tutte le operazioni registrate lato server. Si calcola sommando prima i conteggi, non facendo la media delle percentuali delle righe. Sono contatori operativi aggregati, indipendenti dal consenso analytics. Si applica solo il periodo.",
  latency:
    "Distribuzione delle operazioni registrate: meno di 1 secondo, da 1 a meno di 5 secondi, almeno 5 secondi. I conteggi non permettono di ricavare mediana o p95. Le fasce possono non coprire operazioni senza una durata misurata.",
  client:
    "Diagnostica client dei soli consenzienti, distinta per operazione, esito, piattaforma e release. Le celle piccole possono essere nascoste: il rapporto tra le sole righe visibili non è un tasso di errore completo.",
  filters:
    "Piattaforma e release selezionano la popolazione del report prodotto. Il backend attuale usa la release 1.0.12 per il filtro Release configurata. Diagnostica server, pagamenti contabili e abbandono maturo della guida usano soltanto il periodo.",
};
export function metric(
  snapshot: Snapshot | null,
  section: string,
  key: string,
): Metric | undefined {
  return snapshot?.report.metrics.find(
    (row) => row.section === section && row.key === key,
  );
}
export function value(row?: Metric | null): number | null {
  return row && Number.isFinite(row.n) && row.n >= 0 ? row.n : null;
}
export function rate(row?: Metric | null): number | null {
  const n = value(row);
  return n !== null &&
    row?.base != null &&
    Number.isFinite(row.base) &&
    row.base > 0 &&
    n <= row.base
    ? n / row.base
    : null;
}
export function operationTotals(rows: Operation[] | null | undefined) {
  if (!rows?.length) return null;
  if (
    rows.some(
      (row) =>
        !Number.isFinite(row.total) ||
        !Number.isFinite(row.failed) ||
        row.total < 0 ||
        row.failed < 0 ||
        row.failed > row.total,
    )
  )
    return null;
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const failed = rows.reduce((sum, row) => sum + row.failed, 0);
  return { total, failed, errorRate: total > 0 ? failed / total : null };
}
export function tutorialOutcome(row: Dropoff) {
  return row.base > 0 &&
    row.skips >= 0 &&
    row.abandoned >= 0 &&
    row.skips + row.abandoned <= row.base
    ? {
        advanced: row.base - row.skips - row.abandoned,
        skipped: row.skips,
        abandoned: row.abandoned,
        base: row.base,
      }
    : null;
}
export const number = (n: number | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat("it-IT").format(n);
export const percent = (n: number | null | undefined) =>
  n == null || !Number.isFinite(n)
    ? "—"
    : new Intl.NumberFormat("it-IT", {
        style: "percent",
        maximumFractionDigits: 1,
      }).format(n);
