# Collaudo UI Dev del 7 dicembre 2026

Integrazione di tracking, onboarding, landing, reset dispositivo e ticket voce nel branch development. La variante nativa della voce è inclusa. NETWORK_OBFUSCATION resta un documento locale escluso dal commit.

## Preparazione

Usare la preview Vercel associata all'ultimo commit di development, ricaricando completamente la pagina. Provare telefono e desktop, tema chiaro e scuro, IT/ES/BN. Per i flussi Free e il primo ingresso usare un nuovo account sintetico. L'account amministrativo esistente serve per la dashboard e il replay del tutorial. Registrare pagina, lingua, dispositivo, risultato atteso, risultato osservato e screenshot degli eventuali difetti.

## Percorsi da verificare

| Percorso | Azioni e risultato atteso |
|---|---|
| Landing | Aprire /inizia, /empieza e /bn/start da una finestra privata. Controllare testi e resa dei caratteri bengalesi, menu, immagini, demo AI, FAQ, CTA e ritorno dalla registrazione. La demo AI è locale. Controllare assenza di tagli e scorrimento orizzontale a 360 px e con testo ingrandito. |
| Consenso | Rifiutare e proseguire verso registrazione e studio. Ripetere accettando, poi revocare da Privacy. La preferenza deve essere modificabile e la piattaforma utilizzabile in entrambi i casi. Con rifiuto la rete deve mostrare zero richieste analytics. |
| Accesso | Registrazione, login, refresh, logout e cambio account. Verificare che tutorial, lingua, consenso e messaggi non restino associati all'account precedente. |
| Tutorial nuovo account | Seguire gli elementi evidenziati nella Home, aprire categoria e primo modulo, leggere i popup, rispondere con la barra reale e premere Avanti. Concludere sulla Home o iniziare esplicitamente il modulo reale. Nessun loop di navigazione. |
| Salto e replay | Saltare il tutorial e riaprire l'app. Dal Profilo avviare il replay e concludere sulla Home. Le domande demo devono lasciare invariati tentativi e progressi reali. |
| Esercitazione e Studio | Aprire categorie Free, svolgere un modulo, controllare immagini, spiegazioni, lingua secondaria, avanzamento e salvataggio finale. Tornare allo Studio e verificare posizione e progresso. |
| Esame e ripasso | Avviare esame, concludere e aprire risultato, errori e statistiche. Controllare che menu, modali e ritorni funzionino anche dopo refresh. |
| Chat e voce web | Con account AI autorizzato inviare testo e aprire voce. Provare permesso microfono negato e accettato, risposta audio, interruzione, stop e riapertura, navigazione fuori chat e riconnessione. Il microfono deve spegnersi allo stop. Nel WebSocket deve comparire ticket, senza access_token. |
| Voce Android | Usare una nuova development build o un APK ricostruito che includa il modulo audio nativo. Verificare permessi, cattura, riproduzione, interruzione della risposta e chiusura. Expo Go e gli APK precedenti richiedono un aggiornamento. |
| Dashboard | Aprire /productDashboard con l'account Dev autorizzato, cambiare 7/28 giorni, controllare stati vuoti e conteggi dopo azioni consenzienti. Un account ordinario deve ricevere diniego. I segmenti piccoli possono essere soppressi. |
| PWA | Installare o aggiornare la PWA. Provare login, refresh, navigazione, consenso e microfono dalla finestra standalone. |

## Stato e verifiche ancora necessarie

Dev ha product_analytics, operational_metrics, onboarding_v1, chat e voice attivi. Premium Stripe è sviluppato nel branch codex/stripe-monetization. Le migrazioni locali risultano allineate al database Dev al momento dell'integrazione.


Per la voce distribuire il gestore live con ticket insieme al client aggiornato. Le build precedenti usano un protocollo diverso. Promozione su main e Prod da pianificare dopo questo collaudo.


## Verifiche automatiche dell'integrazione


L'audit npm segnala 50 dipendenze vulnerabili, incluse due segnalazioni critiche su cross-spawn e shell-quote. Il dato riguarda l'albero delle dipendenze e richiede una revisione dedicata della raggiungibilità e degli aggiornamenti compatibili. Questa integrazione conserva il lockfile risultante dal merge.


## Separazione Stripe

Il 7 dicembre 2026 la cronologia di development è ricostruita escludendo l'implementazione Stripe. Il branch codex/stripe-monetization contiene il codice dei pagamenti su questa nuova base. Development mantiene tracking, onboarding, landing e voce con ticket. I controlli Premium manuali preesistenti restano disponibili.

La migrazione 20261203230321_premium_billing.sql è conservata come storico di schema già applicato su Dev. Questo mantiene utilizzabili migration list e db push senza rimuovere dati billing o modificare la cronologia del database. Le funzioni Stripe già distribuite su Dev sono inattive per le nuove vendite tramite il flag premium_checkout spento. Il loro codice applicativo è nel branch Stripe. Quando si integra Stripe, lo schema viene riconosciuto come già applicato. Un'eventuale disinstallazione del backend è un'operazione distinta da questa separazione Git.


## Controllo browser del 7 dicembre 2026

Verifica Chrome con sessione Dev già autenticata su localhost:5432, mobile 390×844 e desktop 1440×900. Il server locale era spento ed è stato riavviato sull'export corrente. La scheda precedente aveva ancora il bundle in memoria. Replay dal profilo, risposta errata su mobile, risposta corretta su desktop, apertura della spiegazione IT/BN, quattro passi e uscita sulla Home verificati. Il test ha usato il replay e non ha aperto un modulo reale. Profilo e sessione autenticata ripristinati al termine.

La preview pubblicata mostrava una regressione dopo la separazione Stripe: productAvailable leggeva il solo EXPO_PUBLIC_PRODUCT_ANALYTICS, ignorando extra.productAnalyticsEnabled impostato per le preview. Ripristinata la lettura del flag di configurazione. Il consenso è stato verificato su un'origine locale separata senza login, con banner iniziale, rifiuto persistente dopo reload, accettazione da Privacy e successiva revoca con stato Statistiche disattivate. La preferenza dell'account esistente è stata conservata.

Rilievi della prima verifica, superati dalla revisione popup/walkthrough descritta sotto:

- Il consenso sulla landing è inserito dopo il blocco iniziale. A 390×844 i suoi pulsanti richiedono scorrimento. Renderlo raggiungibile dalla prima schermata mantenendo pari evidenza per entrambe le scelte.
- Il tutorial desktop usa tutta la larghezza della finestra con molto spazio vuoto. Definire un contenitore con larghezza massima e spaziature responsive.
- Inizia, Continua, Indietro e Salta hanno tutti lo stesso stile blu. Distinguere azione primaria e secondarie e rendere più evidente la risposta selezionata.
- Nel tutorial le due spiegazioni sono una sotto l'altra con lo stesso trattamento. Aggiungere etichette delle lingue e una separazione visiva.

Il controllo copre il tema scuro dell'account e le lingue IT/BN del tutorial. Restano da estendere tema chiaro, interfaccia ES/BN, testo ingrandito e tastiera/screen reader. Typecheck, catalogo eventi ed export web sono passati dopo il ripristino del flag.


## Nuova UI del consenso e walkthrough

La revisione del 7 dicembre sostituisce il banner inserito nel form con un popup dal basso. Il link all'informativa appartiene al popup e scompare con esso. Il tutorial usa categorie, moduli e quiz reali con spotlight e popup contestuali. Le risposte della guida sono temporanee. Collaudo Chrome desktop e mobile 390×844 con account Dev sintetico: avvio automatico dopo il primo login, categoria, modulo, domanda reale, scelta Vero/Falso, feedback e Avanti verificati. Dopo la sola guida risultano zero tentativi e zero righe di progresso, con stato onboarding completed. Verificati replay, Salta dal modulo, ritorno Home finale e recupero dopo reload della route guidata. Il pulsante Inizia il modulo apre la prima domanda senza risposte precompilate; solo allora il database registra un tentativo e una riga di progresso. Account sintetico e dati collegati eliminati, con conteggi finali a zero. Il collaudo usa il bundle web locale con backend Dev; le build native richiedono un passaggio su dispositivo. Typecheck, lint senza errori, catalogo eventi ed export web superati.


## Lingua prima della prima guida

La migrazione 20261207151536_onboarding_language_choice.sql aggiunge un flag funzionale al profilo. La scelta principale/secondaria viene salvata in un solo UPDATE prima di iniziare la guida. Il flag è indipendente da consenso e stato del tutorial; replay e riprese dopo conferma non ripropongono la schermata. La migrazione conserva tutte le lingue e i diritti degli account esistenti. Si applica prima del client.

Collaudo del 7 dicembre con account Dev sintetico e statistiche rifiutate: sul sito generico compaiono IT/BN/ES; scegliendo IT si può specificare il supporto o Nessuna. Scegliendo ES vengono salvati ES/IT e la guida parte in spagnolo. Reload della Home riprende la guida senza nuova richiesta della lingua. Con configurazione BN compaiono solo IT/BN; la schermata iniziale è in bengalese, selezionando IT si aggiorna subito il testo e viene proposto BN come secondaria. La guida parte poi in italiano. Layout verificato in Chrome a 390×844 e desktop. Test di policy JS per entrambe le coppie ES/BN; test SQL transazionali per persistenza atomica, isolamento tra account, lingua non valida e impossibilità di concedersi Premium. Typecheck, lint senza nuovi avvisi, catalogo eventi ed export web generico/BN superati. Il test non apre tentativi reali. Sessioni del tester revocate, account sintetico e credenziali locali eliminati. Il conteggio e l’hash delle preferenze dei sette profili Dev originari coincidono con quelli precedenti alla migrazione.

Per la verifica manuale usare un nuovo account Dev: il replay di un account esistente conserva le preferenze e non mostra questa fase. Dopo il primo salvataggio, lingue modificabili dal profilo. Nelle build native senza sito dedicato si usa il catalogo completo; resta il controllo su dispositivo.
