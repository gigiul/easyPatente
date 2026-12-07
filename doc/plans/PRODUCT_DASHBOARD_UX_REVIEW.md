# Dashboard amministrativa · revisione UX/UI

Stato: proposta implementata nel branch locale `codex/product-dashboard-ux`, da approvare prima di integrare in `development`. Nessuna migrazione o distribuzione backend. Nessun push o merge autorizzato per questa revisione.

## Avviare la revisione

Da easyPatente, eseguire `npm run dashboard:preview` e aprire http://localhost:5434/dashboardPreview. Il comando esporta in dist-dashboard, distinto dall’export ordinario dist, e avvia il server locale. Non serve un account. La preview richiede EXPO_PUBLIC_DASHBOARD_PREVIEW=true e un hostname loopback; nelle build ordinarie è disabilitata. Non offre una modalità live senza autenticazione. Usare un’origine locale dedicata per non condividere la sessione dell’app. L’anteprima non invia eventi prodotto o richieste ai report amministrativi e non modifica il database.

L’interfaccia di /productDashboard usa gli stessi componenti con le quattro RPC aggregate già esistenti, mantiene i controlli amministrativi server e non ripiega mai su dati fittizi in caso di errore. Il pagamento contabile può risultare indisponibile senza bloccare gli altri report. Un diniego di autorizzazione mostra una schermata riservata; un errore temporaneo permette di riprovare.

## Gerarchia

| Sezione | Domanda amministrativa | Visualizzazione |
| --- | --- | --- |
| Panoramica | Quante persone arrivano, iniziano davvero e tornano? Il servizio funziona? | Quattro KPI con denominatori, funnel di iscrizione, attivazione, uso delle funzioni e anelli D1/D7 |
| Acquisizione | Dove si ferma la registrazione e da quali sorgenti arrivano? | Funnel a quattro passaggi, barre per sorgente, azioni indipendenti sulla landing |
| Attivazione | Completano un modulo? Dove si interrompe la prima guida? | Attivazione reale, ritorno D1/D7, prima guida/replay, esiti maturi per fase |
| Utilizzo | Quali strumenti aprono e come esplorano la landing? | Barre per funzione e conteggi delle tre azioni dimostrative |
| Conversione | Da quale proposta arrivano al primo pagamento? | Funnel distinto per punto di ingresso e totale contabile separato |
| Affidabilità | Quali operazioni falliscono e quanto impiegano? | Totali server, tasso ponderato, fasce di latenza, ultima ora registrata e diagnostica client separata |

Sidebar su desktop, schede di navigazione orizzontali su mobile. Contenuto a colonne sui monitor e impilato sui telefoni. La tabella operativa diventa schede sul mobile. Tooltip disponibili con hover, focus e tocco; Escape li chiude. La guida alle metriche contiene le definizioni estese, gestisce il focus ed è chiudibile con Escape.

## Significato dei dati

- Tutti i numeri nell’anteprima sono sintetici. Il banner Demo locale resta sempre riconoscibile. I filtri simulano periodo, piattaforma e release.
- Nei dati reali, piattaforma e release filtrano la popolazione del report prodotto. Il filtro release current del backend attuale corrisponde a 1.0.12. Contatori server, totale contabile e abbandono maturo della guida applicano soltanto il periodo: ogni sezione lo dichiara.
- Le celle assenti non diventano zero. Con denominatore zero o non valido non si calcola una percentuale. Si conservano le soglie privacy del backend.
- Attivazione e retention usano coorti mature, diverse dalle visite nel periodo. La guida non apre un tentativo reale. I contatori di inizio/fine guida nel periodo non vengono divisi per costruire un tasso scorretto.
- Sorgenti e uso delle funzioni possono sovrapporsi: le barre non rappresentano quote di un totale. I funnel Premium di punti di ingresso diversi non vanno sommati.
- Il totale contabile comprende rinnovi e account senza consenso. I primi acquirenti osservati per piano hanno invece filtri e consenso prodotto: non sono la ripartizione del totale contabile. Non si inventano ricavi dai conteggi.
- Il tasso server è somma fallimenti / somma operazioni, non la media delle percentuali per operazione. La diagnostica client ha consenso e soppressioni proprie e non è usata per ricostruire un tasso completo.
- Le API attuali non espongono serie giornaliere o un periodo precedente confrontabile. Non sono stati aggiunti trend, variazioni percentuali o mediana/p95 inventati.

## Scenari da provare

Dal selettore Scenario: Dati completi, Dati insufficienti, Dati non aggiornati, Raccolta disattivata, Accesso negato. Tornare a Dati completi per proseguire la revisione. Provare 7/28 giorni, tutte le piattaforme e release. I report operativi mantengono correttamente il proprio ambito quando cambia il solo filtro piattaforma.

1. La Panoramica permette di identificare in pochi secondi le quattro metriche principali?
2. I nomi delle sezioni e delle metriche sono comprensibili senza leggere il codice?
3. I tooltip chiariscono popolazione e denominatore? Sono leggibili e chiudibili sul telefono?
4. Prima guida e replay, dati contabili e funnel, diagnostica server e client risultano distinti?
5. Sul telefono si raggiungono tutte le sezioni, si vedono le opzioni dei filtri e si leggono le schede operative senza overflow della pagina?
6. I messaggi di dati insufficienti, raccolta spenta e accesso negato chiariscono cosa sta succedendo?

## File e verifiche

- components/productDashboard: modello, fixture demo, grafici SVG/CSS, tooltip, viste per sezione e controller web. Il fallback nativo invita ad aprire il browser.
- queries/productDashboard.ts: adattatore delle RPC esistenti con gestione di diniego, errori parziali e assenza di dati; nessuna modifica dei permessi.
- app/(public)/dashboardPreview.tsx: punto di ingresso della sola anteprima locale. Il layout esclude consenso e bootstrap prodotto su questa anteprima esplicita.
- tests/product-dashboard.cjs: nessuna rete o credenziale. Copre celle mancanti, denominatori, tassi ponderati, ambiti dei filtri, indisponibilità parziale e diniego. Eseguire anche npm run typecheck, npm run lint ed export web.

Dopo l’approvazione UX: completare il collaudo con l’account amministratore Dev su dati reali e con un account ordinario per il diniego; solo successivamente valutare il merge in development. Questa consegna lascia il rilascio Dev attuale invariato.

## Esito del collaudo locale · 7 dicembre 2026

- Typecheck e catalogo eventi passati. Lint: zero errori e dieci avvisi preesistenti, nessuno nei nuovi componenti. Test product-dashboard.cjs passati.
- Export web riuscito sia con flag preview sia nella build ordinaria. Sul server della build ordinaria la route di anteprima mostra soltanto il messaggio di indisponibilità; non carica la dashboard demo senza flag.
- Chrome: panoramica desktop 1440×1000, cinque sezioni di dettaglio a 390×844 e 768×1024, conversione e tooltip esteso a 320×740. Nessun overflow orizzontale della pagina. Su mobile la diagnostica usa schede con conteggi e fasce di latenza; sul tablet la tabella scorre nel proprio contenitore.
- Verificati tooltip al tocco, Escape, apertura della guida, focus iniziale e ciclo Tab/Shift+Tab. Il tooltip esteso resta entro il viewport anche a 320 px.
- Verificati i cinque scenari demo, il cambio punto di ingresso Premium, i filtri 7/28 giorni e piattaforma. I report operativi mantengono il proprio ambito quando cambia il solo filtro piattaforma. Ripristinati dati completi, 7 giorni, tutte le piattaforme/release e panoramica.
- Nessun errore nella console della pagina di anteprima. Le prove non creano account, eventi, tentativi o pagamenti. Nessuna modifica remota. Revisione su dati reali ancora da svolgere dopo l’approvazione UX.
