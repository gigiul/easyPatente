# Conversione a Premium e pagamenti Stripe

Specifica di implementazione v2 · terza PR verso `development` · branch `codex/stripe-monetization`. Integrare il [contratto tracking](TRACKING_AND_OBSERVABILITY.md) prima dei produttori server. Il pagamento e l'attivazione dei diritti devono funzionare anche con consenso rifiutato o analytics offline.

Un utente Free che incontra una categoria bloccata deve capire cosa può sbloccare, quanto paga e quando termina o si rinnova l'accesso. Vendere su web, PWA e APK Android distribuito direttamente. Lo stesso account deve ritrovare i diritti sui dispositivi consentiti dal device binding. Usare Checkout ospitato e Customer Portal. Mettere a budget le commissioni per pagamento e Billing applicabili al mensile. [Tariffe Stripe Italia](https://stripe.com/it/pricing)

## S1 · Offerta, pagina Premium e criteri per le CTA

| Piano | Configurazione commerciale | Stato da mostrare |
|---|---|---|
| Mensile | EUR 10,00 ogni mese, Price ricorrente mensile, Checkout subscription | Prezzo, rinnovo automatico, data prossimo addebito e gestione dal portale. Dopo disdetta a fine periodo mostrare la data di fine pagata. Per un rinnovo fallito concedere 3 giorni dalla fine del periodo già pagato |
| Pass sei mesi | EUR 50,00 una volta, Price una tantum, Checkout payment | Indicare pagamento unico e data di fine. Calcolare sei mesi di calendario dall'istante di pagamento confermato, in UTC, con ultimo giorno valido se il giorno originale manca nel mese finale. Alla scadenza l'utente può effettuare un nuovo acquisto |

1. Pagina offerta condivisa, localizzata IT/ES/BN. Esporre totale, cadenza, benefici e chiusura. Free comprende categorie gratuite, spiegazioni, statistiche e simulazioni. Premium aggiunge categorie riservate in Home e Studio e chat AI quando disponibile.
2. Origini CTA enumerate: home_category, study_category, profile, chat. Nella Home e in Studio rendere premibile il blocco visibile, nel profilo offrire gestione o acquisto, nella chat proporre Premium solo se il diritto manca. Considerare la visibilità reale dell'ingresso chat nelle tab. Per flag disabilitato, manutenzione, limite giornaliero, caricamento o errore profilo mostrare lo stato appropriato.
3. Identificare `direct_apk` esplicitamente nella configurazione di build. Il formato .apk e Platform.OS da soli non distinguono la distribuzione. Su web/PWA e APK diretto mostrare l'acquisto. Nei client distribuiti tramite store e con canale sconosciuto leggere i diritti già acquisiti. Collaudare tutte le build effettivamente distribuite. [Apple App Review](https://developer.apple.com/app-store/review/guidelines/) · [Google Play Payments](https://support.google.com/googleplay/android-developer/answer/9858738)
4. Se c'è già un diritto a pagamento valido bloccare nuovi acquisti. Con una sessione Checkout aperta per lo stesso piano, riprendere la sessione. Se il piano richiesto cambia, chiudere quella precedente prima di crearne un'altra e ricontrollare se nel frattempo è stata pagata. Evitare offerte che non aggiungano benefici a un utente già abilitato manualmente.

**Verifica S1.** Eseguire la matrice Free, solo AI manuale, solo Premium manuale, entrambi manuali, mensile, pass, scaduto, chat spenta e quota esaurita contro i canali abilitati/esclusi. Ogni pulsante visibile deve avere una destinazione funzionante. Il pass deve riportare pagamento unico anche nel Checkout.

## S2 · Autorità server per i diritti

- Inventariare in Dev i lettori e scrittori di profiles.is_premium, profiles.has_ai, is_premium(), hook usePremiumStatus e useSubscription, query profilo, guardChatAccess e policy su categorie/moduli/domande. L'hook useSubscription contiene un update dal client su subscriptions. Verificare callers e schema reale prima di sostituirlo. Provare gli accessi reali alle righe con account Free. Se servono informazioni per mostrare card bloccate, esporre solo metadati di catalogo strettamente necessari.
- Generare una nuova migrazione CLI. Conservare i flag manuali e aggiungere uno schema privato per customer, ordini, sottoscrizioni, periodi di diritto ed eventi elaborati. Un customer per account/ambiente e associazione inversa univoca. Vincoli su ID evento, sessione e identificativo commerciale del pagamento che genera il diritto. Limitare le scritture a ruoli server autorizzati. Verificare anche che il client non possa promuovere i flag manuali tramite update del proprio profilo.
- Definire un calcolo centrale del diritto alla data server. Premium effettivo = flag Premium manuale oppure diritto pagato valido (inclusa tolleranza mensile). AI effettiva = flag AI manuale oppure diritto pagato valido. Continuare ad applicare flag di servizio, limiti AI e device binding. Premium manuale da solo conserva esattamente i benefici precedenti. Un rinnovo fallito non deve spostare ripetutamente in avanti il termine di tolleranza.
- API per l'utente corrente: premium_active, ai_allowed, source (concessioni applicabili), valid_until, billing_state, can_manage. Rappresentare distintamente accesso manuale e data di fine del prodotto pagato. La possibilità di aprire il portale dipende dall'esistenza del customer dell'account. Non restituire ID Stripe o dati fiscali. Riutilizzare il calcolo nelle policy, nelle RPC e nel guard condiviso chat/live, oltre che nel client. Calcolare scadenze a lettura anche se il job non è partito.
- Prima della migrazione acquisire conteggi e matrice dei diritti manuali per confronto in Dev. Gli oggetti billing sono operativi e specifici di Dev/Prod. Escludere customer, ordini, eventi, amministratori e associazioni analytics dalla promozione dei contenuti.

**Verifica S2.** Con due account provare sia UI sia accesso diretto alle API. Verificare isolamento, impossibilità di autoassegnazione, uguaglianza dei diritti preesistenti, scadenza fra due letture senza job, accesso residuo manuale dopo revoca del pagamento.

## S3 · Checkout, webhook, riconciliazione e cancellazione account

| Interfaccia | Input e responsabilità |
|---|---|
| create-checkout-session | POST con JWT verificato, plan monthly/six_month_pass e origine enumerata. Server determina importo, valuta, Price ID, customer e URL di ritorno da configurazione per ambiente e sito. Restituisce URL Stripe e associazione all'ordine interno |
| create-portal-session | POST con JWT. Risolve il customer dell'utente corrente e il return URL autorizzato lato server. Consente gestione/cancellazione del mensile senza offrire cambio verso un abbonamento semestrale |
| stripe-webhook | Endpoint per Stripe con verifica firma sul corpo originale prima del parsing. Secret dedicato per endpoint/ambiente. Verificare modalità test/live, account previsto, ordine, customer, prezzo, valuta e stato del pagamento |
| Stato account | Lettura autenticata di S2. Dopo il ritorno dal Checkout mostrare “in attesa di conferma”, aggiornare con polling limitato e offrire aggiornamento manuale. Un redirect non modifica i diritti |

**A. Creazione.** Creare ordine locale durabile prima di contattare Stripe. Usare chiavi di idempotenza stabili per creazione customer e sessione e un vincolo su ordine attivo per account. In caso di timeout riprendere lo stesso ordine. Registrare la sessione prima della risposta client. Un secondo tap non deve produrre due acquisti. Configurare test/live con chiavi, Price ID, webhook secret e lista origini distinte sul server. Valori pubblici nel bundle limitati a flag e canale.

**B. Eventi e diritti.** Fissare e documentare la versione API Stripe usata in Dev e Prod. Per il pass usare la sessione collegata all'ordine e il pagamento verificato, inclusi esiti asincroni. Per il mensile registrare la fattura pagata e l'esatto periodo della relativa voce Premium. Una sessione completata ma ancora non pagata resta pendente. Usare ID sessione/pagamento o fattura/periodo per idempotenza commerciale oltre all'ID del webhook. [Fulfillment con Stripe Checkout](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page)

| Evento commerciale | Effetto richiesto |
|---|---|
| Primo pagamento o rinnovo riuscito | Concedere una sola volta il periodo acquistato e distinguere prima vendita/rinnovo. L'utente che chiude il browser prima del ritorno riceve comunque l'accesso |
| Rinnovo mensile fallito | Stato pagamento in sospeso. Accesso fino alla tolleranza stabilita in S1. Un successivo pagamento riuscito ripristina il periodo corretto |
| Disdetta a fine periodo | Conservare il termine pagato. Mostrare data di cessazione e interrompere il rinnovo |
| Fine pass | Accesso pagato termina alla data calcolata in S1. Nessuna fattura di rinnovo |
| Rimborso totale/parziale | Revocare il diritto relativo al pagamento totalmente rimborsato. Per il parziale mantenere accesso e segnalare la pratica alla gestione amministrativa |
| Contestazione | Sospendere la sola concessione coinvolta. Se si chiude a favore del venditore ripristinare al massimo fino al termine originale. Conservare gli altri diritti |

**C. Affidabilità.** Registrare evento elaborato e variazione di diritto nella stessa transazione con lock sull'ordine/abbonamento. Con consegna fuori ordine recuperare da Stripe lo stato correntemente autorevole e impedire che una notifica vecchia annulli un rimborso o ripristini un periodo revocato. Rispondere con successo dopo commit o duplicato già completato. Usare errore ritentabile in caso di guasto temporaneo. Prevedere job periodico e comando di riconciliazione idempotente per ordini pendenti e stati discordanti, con riepilogo di scarti, data ed errori. [Webhook Stripe](https://docs.stripe.com/webhooks)

**D. Diritti privacy e gestione account.** Aggiornare termini, privacy, route legali e profilo nelle lingue supportate. Esplicitare Stripe e i flussi necessari alla transazione. Prima di eliminare un account con mensile rinnovabile, registrare una richiesta di cancellazione durabile, impedire nuovi checkout, fermare il rinnovo in Stripe e verificare la conferma. In caso di errore comunicare lo stato pendente e ritentare senza perdere il collegamento al customer. Gestire anche ordini pendenti e webhook tardivi senza ricreare l'account. Adeguare anche il percorso RPC esistente di autoeliminazione. Il titolare indica tempi e finalità per i documenti contabili da conservare. Eliminare o disassociare gli altri dati come previsto dall'informativa.

**Verifica S3.** In Stripe Test Mode verificare successo, rifiuto, autenticazione aggiuntiva, chiusura del browser, pagamento differito, firme non valide, webhook duplicati, simultanei e fuori ordine. Simulare errore fra Stripe e commit, retry dello stesso ordine, recupero mediante riconciliazione e perdita del redirect. Testare rinnovo, tolleranza con orologio controllato, rimborso, contestazione, fine mese per il pass e cancellazione account con abbonamento attivo. Allegare stati iniziali/finali e numero di concessioni, senza chiavi o dati personali.

## S4 · Integrazione e rilascio

1. Collegare Home, Studio, Profilo e Chat alla pagina offerta. Unificare badge, hook e protezione effettiva usando S2. Alla riapertura app, ritorno da portale o Checkout, ricaricare dal server. Con APK diretto usare browser di sistema e ritorno HTTPS autorizzato con apertura app e fallback web.
2. Registrare vista e click solo per CTA effettivamente esposta. Checkout creato e acquisto confermato sono eventi server deduplicati, collegabili al funnel solo con consenso corrente. Se il consenso viene revocato fra checkout e webhook, il pagamento si registra in contabilità e il diritto viene concesso senza invio analytics.
3. Rilasciare migrazione → backend e riconciliazione → webhook verificato → client → abilitazione flag premium_checkout. Tenere disattivata la vendita fino a completamento delle verifiche Dev, della configurazione commerciale, condizioni di acquisto, commissioni e procedura di disdetta. Per interrompere nuove vendite spegnere la creazione sessioni anche lato server, continuando a elaborare pagamenti aperti, diritti, portal e webhook.
4. In Dev completare mensile da web e pass da APK diretto. Verificare accesso sul secondo dispositivo rispettando device binding, scadenza del pass, disdetta nel portale e accesso alle funzioni Free. Ripetere con analytics rifiutate e controllare sia contabilità sia assenza dal funnel individuale.

**Uscita dalla PR.** Allegare evidenze S1–S4, file modificati, migrazioni, configurazione per ambiente priva di segreti, risultato della riconciliazione e rollback delle vendite. Verificare in Dev il percorso visita → consenso → iscrizione → primo login → [tutorial](ONBOARDING_AND_ACTIVATION.md) → primo modulo → CTA → pagamento confermato. Ripeterlo con rifiuto. Entrambi devono consentire studio e acquisto, solo il primo deve alimentare il funnel. [Workflow di rilascio](../REPOSITORY_WORKFLOW.md)

### Configurazione e riconciliazione

Richieste Edge: STRIPE_SECRET_KEY, STRIPE_PRICE_MONTHLY, STRIPE_PRICE_PASS, STRIPE_WEBHOOK_SECRET, BILLING_SITE_ORIGINS (origini HTTPS separate da virgole, prima origine come fallback APK) e BILLING_RECONCILE_SECRET. Usare un account Stripe dedicato e configurare prezzi in EUR senza coupon o proratazioni. Il portale consente disdetta a termine e aggiornamento metodo di pagamento. API 2024-06-20. Sottoscrivere eventi checkout.session.completed/async_payment_succeeded/async_payment_failed/expired, invoice.paid/payment_failed, customer.subscription.updated/deleted, charge.refunded e charge.dispute.created/closed. Impostare premium_checkout dopo il collaudo con chiavi di test. Non attivare pagamenti live con il webhook di test.

Il comando node scripts/reconcile-billing.mjs legge BILLING_RECONCILE_URL e BILLING_RECONCILE_SECRET dall'ambiente del gestore. Programmarlo ogni giorno su un runner già disponibile e verificare conteggio e codice di uscita. Le build dirette richiedono EXPO_PUBLIC_DISTRIBUTION=direct_apk al build.

Il job SQL billing-reconcile completa una scansione al giorno, a pagine di dieci ordini. Per abilitarlo configurare in Vault billing_reconcile_url (URL completo della funzione nell'ambiente) e billing_reconcile_secret (stesso valore del secret Edge BILLING_RECONCILE_SECRET). Senza questi due valori il job termina senza effettuare chiamate. Il comando manuale usa lo stesso endpoint. Per una build APK diretta usare il profilo EAS direct_apk.

### Collaudo Dev del 4 dicembre 2026

Le cinque migrazioni sono installate in Dev. La prova SQL combinata usa un account sintetico e va eseguita avvolgendo *l'intero* file tests/product-release.sql fra BEGIN e ROLLBACK. Copre deduplica eventi e ordini, revoca, stato terminale onboarding, pass, rimborso, mensile, tolleranza, contestazione, concorrenza, diritti manuali e autorizzazione della dashboard.

Con Chrome e il bundle Expo web collegato a Dev sono stati verificati rifiuto pre-login senza invii, consenso, login, tutti e quattro i passi del tutorial, avvio del modulo reale, invio delle 30 risposte e revoca. L'account di prova è stato eliminato. Il pagamento hosted e i webhook generati da Stripe richiedono ancora i secret e i prezzi Stripe Test Mode. Il flag premium_checkout è disattivato.

Sull’APK diretto collegato a Dev, un secondo account sintetico ha rifiutato la raccolta, completato i quattro passi della demo e scelto la Home. La verifica sul database ha trovato il tutorial completato, zero eventi prodotto e zero tentativi reali. Anche questo account è stato eliminato.

Chrome ha installato la PWA dal manifest dell'export statico. Nella finestra standalone il rifiuto delle statistiche ha aggiornato la preferenza con zero richieste al collector. I metadati di installazione vengono serviti anche prima del caricamento della sessione.

### Stato del rilascio Dev e passi del gestore

Il backend Dev include cinque migrazioni e nove funzioni Edge. `product_analytics`, `operational_metrics` e `onboarding_v1` sono attivi; `premium_checkout` è spento. Il 7 dicembre 2026 l'implementazione Premium Stripe è separata nel branch `codex/stripe-monetization`, basato sul `development` ricostruito senza pagamenti. La migrazione già distribuita è conservata nello storico condiviso. Per collaudare il pagamento usare la preview del branch Stripe. Il collaudo Dev ordinario segue [DEV_UI_ACCEPTANCE](../DEV_UI_ACCEPTANCE.md). `vercel.json` abilita gli URL diretti delle route statiche.

1. Testare consenso e dashboard secondo TRACKING_AND_OBSERVABILITY, poi tutorial secondo ONBOARDING_AND_ACTIVATION. Per l'amministratore esistente usare il replay del tutorial; l'avvio automatico richiede un nuovo account.
2. Verificare le CTA da account Free in Home, Studio, Profilo e Chat. I prezzi attesi sono 10 €/mese con rinnovo e 50 € per sei mesi senza rinnovo. Finché il flag vendite è spento, l'acquisto è indisponibile.
3. Configurare Stripe in Test Mode: creare un prezzo ricorrente mensile EUR da 10 € e uno una tantum EUR da 50 €. Inserire nei secret Supabase Dev `STRIPE_SECRET_KEY`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_PASS` e `STRIPE_WEBHOOK_SECRET`. Conservare i valori nei secret, senza inserirli nei documenti o in chat.
4. Configurare `BILLING_SITE_ORIGINS` con le origini HTTPS effettivamente usate per il test. Creare il webhook Test Mode sull'endpoint Dev `/functions/v1/stripe-webhook`, sottoscrivendo gli eventi elencati sopra, e configurare il portale cliente per disdetta a termine e aggiornamento metodo di pagamento.
5. Configurare `BILLING_RECONCILE_SECRET` e i valori Vault `billing_reconcile_url` e `billing_reconcile_secret` per il job. Configurare il comportamento di ritorno dell'APK usando un'origine HTTPS stabile autorizzata.
6. Dopo questi controlli abilitare `premium_checkout` esclusivamente su Dev e collaudare un mensile dal web e un pass dall'APK. Verificare doppio tap, browser chiuso dopo il pagamento, ritorno il giorno dopo, sblocco dello stesso account, disdetta, rimborso, rinnovo fallito e recuperato. Ripetere un acquisto con consenso rifiutato: diritto attivo e contabilità presente, funnel individuale assente.

L'account amministratore abilitato alla dashboard può avere diritti manuali preesistenti. Usare un account Free sintetico per verificare le CTA e il pagamento. Le chiavi Stripe non erano disponibili durante il collaudo iniziale, quindi il percorso di pagamento con Stripe e i webhook esterni restano da verificare. I test SQL e i test simulati del contratto sono già passati.
