# Tracking, osservabilità e dashboard amministrativa

Specifica di implementazione · prima PR verso `development` · branch `codex/tracking-observability`.

La dashboard serve a chi gestisce easyPatente. Deve spiegare da dove arrivano gli iscritti, quali funzioni usano, quando tornano, dove si interrompono registrazione e acquisto e quali operazioni peggiorano dopo un rilascio. Le statistiche didattiche personali continuano a usare il ledger dei tentativi. I dati analitici sono facoltativi e possono essere incompleti.

Usare client Expo, Edge Functions, Postgres e una route amministrativa web nello stesso progetto. Nessun nuovo servizio a pagamento. Per ogni step riportare nella PR file modificati, fixture, risultato atteso e osservato. Usare account di prova Dev. I dati di questo piano sono specifici dell'ambiente e vanno esclusi dai dump di promozione dei contenuti. Seguire il [workflow del progetto](../REPOSITORY_WORKFLOW.md).

## T1 · Catalogo e semantica

Un catalogo v1 condiviso tra Expo, Deno e dashboard definisce nomi, fonte autorizzata, proprietà, valori ammessi e deduplicazione. Derivare da lì i tipi TypeScript e la validazione runtime. L'envelope contiene versione, UUID evento e proprietà tipizzate. Il server determina ambiente, soggetto e ora di ricezione. La versione della release deve essere un valore di build validato. Vietare campi arbitrari, query string, identificativi pubblicitari o di device, email o domini, domande, risposte, messaggi, trascrizioni e dati di pagamento.

| Eventi | Emissione e deduplicazione | Utilizzo |
|---|---|---|
| `landing_viewed`, `signup_started`, `signup_accepted` | Prima vista pubblica dopo consenso, inizio interazione col form, risposta positiva Auth. Conservare il medesimo UUID sul retry. Un render del form non equivale a registrazione iniziata | Passaggi ordinati per visitatore consenziente, inclusi quelli senza campagna |
| `first_login` | Il server registra una volta per account osservabile dopo login verificato. Escludere semplice refresh del JWT. Distinguere nuovo account da account storico che concede oggi il consenso | Coorte di ingresso e attivazione |
| `tutorial_started`, `tutorial_step_viewed`, `tutorial_skipped`, `tutorial_completed` | Transizione effettiva nella demo con step 1–4 e origine first_run/profile_replay. Un ritorno sullo step è una nuova visita, il funnel conta persone distinte | Abbandono per step, salti espliciti e completamenti |
| `practice_started`, `practice_completed`, `exam_started`, `exam_completed` | Apertura di un tentativo reale e conferma server del submit finale. Usare la chiave stabile della transizione per ignorare riaperture e retry, con derivazione privata priva di risposte. Coprire invio differito della bozza | Attivazione, uso e ritorno |
| `feature_opened` | Focus effettivo su studio, ripasso errori, statistiche o chat. Deduplicare durante lo stesso focus | Utenti distinti per funzione |
| `premium_cta_viewed`, `premium_cta_clicked`, `paywall_viewed` | Visibilità, tap e apertura effettiva. Origini enumerate home_category, study_category, profile, chat. Deduplicare impression nella stessa esposizione | Funnel per punto di ingresso |
| `checkout_created`, `purchase_confirmed` | Solo da produttore server, dopo creazione della sessione e dopo conferma del pagamento. Chiave idempotente per sessione/pagamento, piano monthly/six_month_pass, tipo prima vendita o rinnovo | Confrontare checkout e primi acquisti |
| `operation_result` | Un risultato per operazione conclusa. Consentire solo operazione, esito, codice stabile, piattaforma, release, fascia di latenza | Fallimenti divisi per tutte le operazioni, inclusi i successi |

**Verifica T1.** Usare fixture con doppio render, stessa submission ripetuta, risposte offline poi inviate, doppio login e fattura di rinnovo. Attendersi una registrazione per transizione e nessuna seconda prima vendita. Rifiutare sia proprietà extra sia eventi riservati al server presentati dal client.

## T2 · Consenso e identità

1. Offrire **Accetta statistiche** e **Rifiuta** con pari rilievo prima del login. Esporre modifica e revoca sia dalla schermata pubblica sia da Profilo → Privacy. Login, signup, quiz e pagamenti funzionano con qualsiasi scelta. Prima della scelta e dopo il rifiuto si memorizza al più la preferenza necessaria. Non creare un ID analytics né inviare o accodare eventi pregressi.
2. Dopo accettazione creare pseudonimo casuale e token opaco visitatore. Conservare server-side solo il digest della credenziale. Prelevare solo i codici campagna ammessi ancora presenti al consenso. Valori sconosciuti diventano `other`; sorgente assente o collegamento perso diventano `unknown`. Scadenza dell'attribuzione a sette giorni. Nel redirect alla pagina di login preservare soltanto parametri ammessi nella navigazione, senza salvarli prima del consenso.
3. Al login collegare una volta il token visitatore valido all'account verificato. In tabella privata separare pseudonimo e UUID Auth. Se due scelte sono in conflitto prevale quella più restrittiva, fino a scelta esplicita. Al logout cancellare token, attribuzione e coda dal dispositivo. Prima di raccogliere per un altro account caricare la sua scelta. Su web controllare entrambi i supporti usati da `lib/storage.ts`.
4. Registrare finalità, versione informativa, decisione e istante. Alla revoca interrompere subito la raccolta locale, invalidare il token e cancellare gli eventi ancora associabili. Serializzare ingestione e revoca sul medesimo soggetto per impedire reinserimenti da richieste in volo. Consentire revoca anonima con la credenziale corrente. Se offline conservare solo la richiesta di revoca da ritentare, mantenendo la raccolta spenta. Gestire dallo stesso flusso esportazione dati ed eliminazione account.
5. Aggiornare insieme `PRIVACY.md`, route privacy e locali IT/ES/BN. Descrivere anche i log di piattaforma, accessi, destinatari, base giuridica per finalità, tempi, trasferimenti applicabili, diritti e trattamento dei minori. Il titolare definisce durata e accesso alla prova di consenso, verifica la modalità di consenso per il pubblico effettivamente ammesso e documenta necessità e proporzionalità della diagnostica essenziale. Abilitare in produzione dopo questa verifica. [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj) · [Linee guida del Garante](https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876)

**Verifica T2.** Ispezionare rete e storage su browser pulito, PWA e APK prima della scelta e dopo il rifiuto. Attendersi zero identificativi e richieste analytics. Verificare revoca anonima, batch in volo, revoca offline, cambio account, cancellazione e signup completato su un altro browser. Conservare evidenze senza credenziali.

## T3 · Raccolta, errori, budget e conservazione

- Generare una nuova migrazione CLI. Schema privato per consensi, mapping, eventi, contatori orari, aggregati giornalieri e amministratori. Nessuna lettura diretta dagli utenti. Privilegi espliciti per ogni RPC. L'endpoint di ingestione valida la credenziale visitatore oppure il JWT, ricava l'identità dal server e controlla consenso e flag prima della scrittura.
- Esporre `track(event, properties)` e `reportOperation(operation, result)`. Coda asincrona in memoria di massimo 50 eventi. Batch fino a 20 eventi e 16 KiB, un retry con gli stessi ID su errore temporaneo, poi scarto. Inserimento atomico con UUID univoco. Evitare che la diagnostica misuri se stessa. Con collector lento, offline, disabilitato o saturo il flusso applicativo procede.
- Imporre quote anche al rilascio dei token visitatore. Applicare limiti per credenziale e tetto globale giornaliero atomico per ambiente. Misurare in Dev eventi, byte, invocazioni e budget residuo del piano esistente per fissare il limite di Prod prima dell'abilitazione. Alla saturazione scartare telemetria, registrare il contatore di scarto aggregato, preservare capacità per login e quiz. Interruttori separati per analytics prodotto e diagnostica.
- Collegare la diagnostica a error boundary React, esito Auth, caricamento effettivo immagine e firma URL, invio finale quiz, operazioni AI ed esiti checkout/webhook della terza PR. Contare per ora sul server, senza soggetto, quando la finalità operativa è documentata. Per la diagnostica facoltativa sul client richiedere consenso. In `_shared/llm.ts` e `_shared/embedding.ts` sostituire i log dei corpi provider con codici e status consentiti. Verificare anche i catch esterni nelle Edge Functions.
- Job giornaliero idempotente per aggregazione, maturazione delle coorti e cancellazione. Eventi pseudonimi per 30 giorni, diagnostica oraria per 30 giorni, statistiche giornaliere adeguatamente anonimizzate fino a 12 mesi. Conservare nei report a lunga durata solo risultati approvati per la pubblicazione aggregata. Se la granularità permette di identificare persone, ridurla o scartare il gruppo. Monitorare data dell'ultimo job riuscito, uso disco, invocazioni e scarti.

**Verifica T3.** Duplicare un batch, revocare il token, inviare payload oltre limite e identità contraffatta, superare la quota e spegnere il collector. Cercare valori sentinella di email, prompt e token nelle righe e nei log applicativi. Verificare la scadenza con record appena prima e dopo il limite e ripetere il job due volte.

## T4 · Dashboard web riservata

Autorizzare ogni richiesta lato server tramite membership amministrativa privata. La sessione Auth fornisce l'account, senza usare metadata modificabili dall'utente. Restituire solo aggregati e stato della raccolta. Filtri chiusi a 7/28 giorni, piattaforma, release e ambiente. Ogni backend risponde per il proprio ambiente. Sopprimere segmenti prodotto con meno di cinque soggetti e totali complementari che consentano di dedurre le celle soppresse. Evitare query libere e confronti arbitrari fra combinazioni identificanti.

| Vista | Calcolo da verificare |
|---|---|
| Acquisizione | Visitatori unici consenzienti → signup accettati → primi login → primo modulo reale completato entro sette giorni dal primo login. Richiedere ordine temporale. Per ogni passaggio mostrare numero, denominatore precedente, sorgenti sconosciute e copertura limitata al consenso |
| Uso | Utenti distinti per funzione. Coorti D1/D7 per primo login osservabile e successiva azione reale nel giorno indicato, con giorni Europe/Rome. Includere solo coorti mature. Il replay del tutorial non è attività didattica |
| Conversione | Esposti → click → checkout → primo pagamento confermato entro sette giorni dall'esposizione. Separare origine e piano. Affiancare totale contabile dei pagamenti riusciti con rinnovi distinti, disponibile dalla PR Stripe. Prima di allora presentare “dati non disponibili” |
| Affidabilità | Successi, fallimenti, fallimenti/operazioni, fasce di latenza, release, ultimo dato. Distinguere annullamento, rifiuto del pagamento e guasto tecnico. Mostrare raccolta spenta, quota esaurita o dati obsoleti |

**Verifica T4.** Provare accesso diretto API come anonimo, utente e amministratore. Fixture con almeno cinque soggetti per cella visibile, due coorti, un ritorno D7, doppio errore e rinnovo. Controllare numeri a mano e provare il filtraggio sotto soglia. Mostrare “dati insufficienti” con denominatore zero.

**Uscita dalla PR.** Allegare migrazione, configurazione dei job e dei flag, risultati T1–T4, budget misurato e procedura di revoca accesso admin. Distribuire database → Edge → client → abilitazione Dev. Disattivare la raccolta preservando cancellazione e revoca. I produttori del [tutorial](ONBOARDING_AND_ACTIVATION.md) e dei [pagamenti](STRIPE_MONETIZATION.md) vengono collegati nelle rispettive PR. [Quote Supabase](https://supabase.com/docs/guides/platform/billing-on-supabase)

### Configurazione dell'implementazione

Distribuire product-events con la configurazione JWT del repository. Abilitare in Dev il flag product_analytics e la variabile di build EXPO_PUBLIC_PRODUCT_ANALYTICS. Per i contatori server occorrono operational_metrics e il secret OPERATIONAL_METRICS=true. Inserire l'UUID Auth dell'amministratore in product_private.admins tramite accesso DB amministrativo. La dashboard è /productDashboard. La RPC my_product_data esporta i dati dell'utente corrente. Verificare in cron.job_run_details le esecuzioni product-retention, operation-retention e product-daily.

Il rifiuto autenticato usa la RPC di preferenza `refuse_my_product_metrics`, che cancella nello stesso aggiornamento anche un eventuale storico visitatore. La dashboard separa i salti espliciti dai partecipanti che non proseguono entro sette giorni. Considera solo la prima esecuzione, su tutte le piattaforme, ed esclude coorti immature e celle piccole. Con 28 giorni selezionati sono disponibili al massimo 23 giorni di coorti mature per via dei 30 giorni di conservazione. Il test transazionale si trova in `tests/product-consent.sql`.

### Collaudo manuale su Dev

L'amministratore Dev è stato abilitato il 4 dicembre 2026 ed è stato verificato chiamando le RPC della dashboard con il suo ruolo autenticato. L'assegnazione è un dato operativo del database Dev. Le preview Vercel espongono il consenso tramite la configurazione Expo `productAnalyticsEnabled`; le altre build usano `EXPO_PUBLIC_PRODUCT_ANALYTICS=true`. Il server richiede comunque il flag `product_analytics` e il consenso valido del singolo visitatore.

- [ ] Aprire una finestra privata sulla preview completa, scegliere **Rifiuta statistiche** e verificare che login e quiz siano accessibili. Nei filtri Network cercare `product-events`: attesi zero invii.
- [ ] In una nuova finestra privata aprire `/?utm_source=school`, accettare le statistiche e registrare un account di prova. Completare un modulo reale. Verificare che gli eventi siano inviati soltanto dopo l'accettazione.
- [ ] Da Profilo → Privacy rifiutare le statistiche, poi usare ancora l'app. Atteso arresto degli invii; la preferenza deve resistere al ricaricamento.
- [ ] Con l'account amministratore aprire `/productDashboard`, alternare 7/28 giorni e i filtri. Un utente ordinario deve ricevere un diniego. Con meno di cinque soggetti nelle celle prodotto è atteso **Dati insufficienti**; i contatori server possono essere visibili anche in questa fase.
- [ ] Verificare ritorno D1 e D7 quando le coorti sono mature. I test sintetici già eseguiti hanno verificato i conteggi senza attendere sette giorni reali.

Per il rilascio pubblico restano da approvare informativa e modalità di consenso per il pubblico effettivamente ammesso e da stimare le quote con traffico rappresentativo. I test Dev hanno elaborato poche decine di eventi e non rappresentano una prova di carico.

### Landing pubblica in Dev · 5 dicembre 2026

Le route /inizia, /empieza e /bn/start emettono landing_viewed una volta per ingresso osservabile quando il consenso è pronto. Nelle build precedenti il dato era legato all'accettazione sulla schermata pubblica. Considerare la versione del client e la data di rollout nel confronto storico. Il clic su iscrizione, la prima risposta al quiz di esempio e l'apertura della spiegazione dimostrativa usano landing_action. La dashboard mostra soggetti distinti con gli stessi filtri e la stessa soglia delle metriche prodotto. Il primo modulo reale continua a essere contato solo al salvataggio. Le proprietà ammesse escludono risposta, testo della domanda e testo della spiegazione.

Distribuzione Dev: applicare la migrazione landing_engagement, distribuire product-events con il catalogo aggiornato e infine il client. Per un rollback ripristinare il client precedente. Il collector può continuare ad accettare gli eventi di entrambi i client.

## Revisione UX della dashboard · locale, in attesa di approvazione

Il branch locale codex/product-dashboard-ux sostituisce la lista tecnica con un workspace amministrativo responsive, grafici, tooltip e guida alle metriche. L’anteprima con dati sintetici è separata dai report reali e richiede il comando dashboard:preview. Specifica, limiti delle metriche e checklist in PRODUCT_DASHBOARD_UX_REVIEW.md. Nessun merge in development prima della revisione dell’interfaccia.

### Estensione guide · 8 dicembre 2026

Il branch SEO aggiunge `content_viewed` e `content_cta_clicked`, attribuzione server alla prima guida osservata entro sette giorni e scheda Guide in Acquisizione. Contratti precedenti invariati; solo consenzienti, nessun URL/referrer grezzo, soglia cinque soggetti. Migrazioni e collector applicati solo in Dev. Per finestre, retention, fixture e rilascio vedere [SEO_ORGANIC_ACQUISITION](SEO_ORGANIC_ACQUISITION.md).
