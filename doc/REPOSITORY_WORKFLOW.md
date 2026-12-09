# Repository, branch e rilasci

I tre progetti sono repository Git indipendenti. Due branch con lo stesso nome
non sono collegati e non sincronizzano commit, database o configurazioni.

| Repository | Responsabilità | Branch stabile e flusso |
|---|---|---|
| easyPatente | App, migrazioni e runtime Edge | `development` per integrazione e anteprima Vercel; PR verso `main` per produzione |
| easyPatenteRagPipeline | Strumenti offline e corpus RAG approvato | `main`; branch brevi `feat/*` o `fix/*`, eliminati dopo il merge |
| quizConverter | Dataset, export, patch e strumenti di importazione | `main`; branch brevi `feat/*` o `fix/*`, eliminati dopo il merge |

## Applicazione

Creare i branch di lavoro da `development`, integrarli dopo i controlli e
verificare l'anteprima. La promozione del client passa da una PR
`development` → `main`, quindi dal deploy Vercel di produzione. `development`
rimane attivo nel solo repository dell'app. Il riordino degli altri due
repository non implica il merge della PR dell'app né una pubblicazione in Prod.

## Dataset e pipeline

I branch `development` creati durante il rilascio v4 erano temporanei e non
necessari al flusso dell'app: le rispettive PR sono integrate in `main` e i
branch vengono eliminati sia localmente sia su origin dopo aver verificato
che tutti i commit siano raggiungibili da `main`. I futuri branch brevi
partono da `main` e tornano su `main` tramite PR e controlli pertinenti.

## Ambienti Supabase

Dev e Prod sono ambienti di esecuzione, non branch Git. `main` nei repository
dati e RAG non significa «carica direttamente in Prod»; `development` nell'app
non seleziona implicitamente il database per uno script. Ogni comando remoto
deve usare la configurazione e il project ref espliciti.

Dev resta la fonte corrente dei contenuti. La promozione comprende backup,
controlli, snapshot con hash, import selettivo e verifica Prod secondo
[CONTENT_RELEASES.md](CONTENT_RELEASES.md). Le migrazioni risiedono soltanto
in easyPatente/supabase/migrations e vengono provate su Dev prima di Prod.
Gli upgrade della piattaforma sono separati dai merge Git e richiedono una
finestra di fermo concordata.

`doc/plans/NETWORK_OBFUSCATION.md` rimane locale e fuori da questi commit.

## Chiusura dei worktree di allineamento · 9 dicembre 2026

`codex/align-dev-prod` e il worktree `easyPatente-alignment-20261208` servivano a isolare la preparazione e la verifica SQL. La migrazione RAG dei 22 chunk e le evidenze operative sono versionate nel commit `94a57af`, integrato in development prima del rilascio SEO. Dopo che i commit sono raggiungibili dai branch stabili e sono su origin, questi worktree non sono necessari: archiviare soltanto eventuali copie locali duplicate e rimuoverli con i controlli normali di Git, senza forzare l’eliminazione di lavoro non integrato.

Il corpus e gli strumenti RAG corrispondenti sono versionati in easyPatenteRagPipeline, PR #2 (`0717d9c` su main). Gli strumenti usano il checkout canonico di easyPatente per default e possono selezionare un altro checkout tramite `EASYPATENTE_APP_REPO`: non dipendono più da un worktree temporaneo.


## Premium Stripe in sviluppo

Dal 7 dicembre 2026 il codice dei pagamenti è isolato in codex/stripe-monetization. Development include tracking, onboarding, landing e voce con ticket. La cronologia precedente all'integrazione accidentale è ricostruita. La migrazione billing già applicata resta versionata per compatibilità con il database Dev. Il checkout resta disabilitato fino all'integrazione esplicita del branch Stripe e al collaudo Test Mode.
