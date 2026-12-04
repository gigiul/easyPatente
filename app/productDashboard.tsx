import { useEffect, useState } from 'react';
import { Platform, ScrollView } from 'react-native';
import { supabase, supabaseUrl } from '@/lib/supabase';
import { ThemedText } from '@/components/ThemedText';
import { ThemedButton } from '@/components/ThemedButton';
type Report = {
  enabled: boolean;
  latest: string | null;
  quota_exhausted: boolean;
  metrics: { section: string; key: string; n: number; base: number | null }[];
};
type Ops = {
  operation: string;
  total: number;
  failed: number;
  percent_failed: number;
  lt1s: number;
  lt5s: number;
  gte5s: number;
  latest: string;
};
type Dropoff = { step: string; base: number; skips: number; abandoned: number };
const landingLabels: Record<string, string> = {
  signup_click: 'Clic su iscrizione',
  quiz_answered: 'Risposta al quiz dimostrativo',
  ai_opened: 'Apertura spiegazione AI dimostrativa',
};
const sections = {
  acquisition: 'Acquisizione',
  landing: 'Interazioni landing · utenti distinti',
  usage: 'Uso delle funzioni',
  retention: 'Ritorno degli studenti',
  tutorial: 'Tutorial',
  conversion: 'Conversione',
  reliability: 'Affidabilità client',
};
export default function ProductDashboard() {
  const [days, setDays] = useState(7),
    [platform, setPlatform] = useState(0),
    [current, setCurrent] = useState(false);
  const platforms = ['all', 'web', 'android', 'ios'],
    client = platforms[platform];
  const [ops, setOps] = useState<Ops[]>([]),
    [report, setReport] = useState<Report | null>(null),
    [error, setError] = useState(false);
  const [payments, setPayments] = useState<number | null>(null);
  const [dropoff, setDropoff] = useState<Dropoff[]>([]);
  useEffect(() => {
    let active = true;
    setReport(null);
    setOps([]);
    setDropoff([]);
    setError(false);
    setPayments(null);
    if (Platform.OS === 'web')
      void Promise.all([
        supabase.rpc('product_dashboard', {
          days,
          client_platform: client,
          client_release: current ? 'current' : 'all',
        }),
        supabase.rpc('product_ops_report', { days }),
        supabase.rpc('product_payment_count', { days }),
        supabase.rpc('product_tutorial_dropoff', { days }),
      ]).then(([product, health, billing, tutorial]) => {
        if (active) {
          if (product.error || health.error || tutorial.error) {
            setError(true);
            return;
          }
          setReport(product.data);
          setDropoff(tutorial.data ?? []);
          setOps(health.data ?? []);
          setPayments(billing.error ? null : billing.data);
        }
      });
    return () => {
      active = false;
    };
  }, [days, client, current]);
  if (Platform.OS !== 'web' || error) return <ThemedText>Dashboard non disponibile</ThemedText>;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
      <ThemedText type="title">Metriche prodotto</ThemedText>
      <ThemedText>Ambiente {new URL(supabaseUrl!).hostname.split('.')[0]} · utenti consenzienti</ThemedText>
      <ThemedButton title={days + ' giorni'} onPress={() => setDays(days === 7 ? 28 : 7)} />
      <ThemedButton
        title={'Piattaforma · ' + client}
        onPress={() => setPlatform((platform + 1) % platforms.length)}
      />
      <ThemedButton
        title={current ? 'Versione attuale' : 'Tutte le versioni'}
        onPress={() => setCurrent(!current)}
      />
      <ThemedText>Ultimo evento · {report?.latest ?? '—'}</ThemedText>
      {report && !report.enabled && <ThemedText>Raccolta disattivata</ThemedText>}
      {report?.quota_exhausted && <ThemedText>Quota giornaliera raggiunta</ThemedText>}
      {report?.latest && Date.now() - Date.parse(report.latest) > 86400000 && (
        <ThemedText>Dati non aggiornati da oltre 24 ore</ThemedText>
      )}
      {Object.entries(sections).map(([section, title]) => {
        const rows = report?.metrics.filter((row) => row.section === section) ?? [];
        return (
          <ThemedText key={section}>
            {title}
            {'\n'}
            {rows.length
              ? rows
                  .map(
                    (r) =>
                      (section === 'landing' ? landingLabels[r.key] ?? r.key : r.key) +
                      ' · ' +
                      r.n +
                      (r.base ? ' / ' + r.base + ' (' + Math.round((100 * r.n) / r.base) + '%)' : ''),
                  )
                  .join('\n')
              : 'Dati insufficienti'}
          </ThemedText>
        );
      })}
      <ThemedText>Primo tutorial · esito dopo 7 giorni, tutte le piattaforme e versioni</ThemedText>
      {dropoff.length === 0 && <ThemedText>Dati insufficienti</ThemedText>}
      {dropoff.map((row) => (
        <ThemedText key={row.step}>
          Passo {row.step} · {row.base} utenti · {row.skips} salti espliciti · {row.abandoned} abbandoni
        </ThemedText>
      ))}
      <ThemedText>
        Pagamenti confermati, inclusi rinnovi (tutti gli account) · {payments ?? 'Dati non disponibili'}
      </ThemedText>
      <ThemedText>Affidabilità server · tutte le piattaforme e versioni</ThemedText>
      {ops.length === 0 && <ThemedText>Dati insufficienti</ThemedText>}
      {ops.map((o) => (
        <ThemedText key={o.operation}>
          {o.operation} · {o.failed} errori su {o.total} operazioni ({o.percent_failed}%)
          {'\n'}Meno di 1 s · {o.lt1s} · Da 1 a 5 s · {o.lt5s} · Almeno 5 s · {o.gte5s}
          {'\n'}Ultima ora registrata · {o.latest}
        </ThemedText>
      ))}
    </ScrollView>
  );
}
