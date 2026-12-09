# Onboarding e attivazione

## Specifica aggiornata il 7 dicembre 2026

La guida è un walkthrough sulla UI effettiva. Si usa il primo modulo della prima categoria attiva gratuita, ordinata dal catalogo. Il percorso parte dalla Home, evidenzia la categoria, richiede il tap sulla categoria e sul primo modulo, quindi spiega i comandi nella schermata quiz reale. La precedente domanda fittizia è sostituita da questo percorso. La guida esclude AI, generazione di spiegazioni e audio remoto.

## Percorso verificabile

1. Prima della guida, il nuovo account sceglie la lingua principale. Su es.quizpatenteitaliana.it sono ammesse solo IT/ES, su bn.quizpatenteitaliana.it solo IT/BN; l’altra lingua della coppia diventa automaticamente secondaria. Sul dominio generico e nelle build senza sito dedicato si mostrano tutte le lingue attive. ES/BN affiancano automaticamente IT; scegliendo IT con più alternative si può scegliere il supporto o Nessuna. Il salvataggio atomico di entrambe le lingue e onboarding_language_confirmed sul profilo permette di proseguire e vale su tutti i dispositivi. La schermata usa inizialmente la lingua del sito, poi quella selezionata. Il replay non richiede una nuova scelta.

   Il nuovo account riceve la guida dopo il primo ingresso ordinario in Home, secondo il rollout onboarding_v1 esistente. Gli account precedenti usano Rivedi il tutorial nel profilo.
2. Si evidenzia la categoria accessibile con bordo e oscuramento del resto della schermata. Il popup invita a toccare la card reale. Il tap porta ai moduli.
3. Il primo modulo evidenziato si apre attraverso il suo normale controllo. Il quiz legge domande, immagini e lingue reali con i permessi della sessione.
4. Il popup descrive testo, immagine e seconda lingua. La conferma evidenzia Vero/Falso e attende un tap sul comando reale. La correzione viene presentata con il componente ordinario. La guida evidenzia Avanti e, dopo il tap, la barra di avanzamento.
5. Inizia il modulo apre la sessione ordinaria. Torna alla Home conclude la guida. Salta è sempre disponibile. Durante la guida le risposte rimangono in memoria e non inizializzano tentativi, progressi, errori o bozze reali. Il replay conserva un modulo già svolto o una bozza esistente.

## Implementazione

- store/walkthrough.ts conserva sessione, fase, riferimenti dei target e stato di navigazione della guida in memoria.
- components/Walkthrough.tsx misura i target reali, costruisce il ritaglio interattivo, posiziona il popup entro il viewport e aggiorna le misure durante scroll e resize. La larghezza del popup è limitata anche su desktop.
- components/OnboardingLanguageChoice.tsx e lib/onboardingLanguages.ts gestiscono scelta, filtro, coppia e fallimenti di lettura/salvataggio. La guida attende la conferma persistita e l’aggiornamento della lingua UI. Il consenso analytics non condiziona queste preferenze funzionali.
- app/onboarding.tsx risolve categoria e modulo usando le query esistenti, inizializza la guida e conduce alla schermata pertinente. Errori di caricamento offrono riprova e uscita.
- Home, quizBatch e quiz registrano i target e fanno avanzare la guida dopo l'azione richiesta. Il parametro guided isola la persistenza del quiz anche dopo un reload. tourReplay conserva il contesto di replay nella ripresa.
- useQuizProgression disabilita l'inizializzazione della sessione durante guided. useQuizSession usa un'identità di persistenza vuota durante la guida, mantenendo le risposte locali. Al passaggio alla sessione ordinaria riparte l'idratazione dai progressi effettivi.
- Le sette indicazioni visive si raggruppano nelle quattro fasi già supportate dalla tabella onboarding e dal catalogo analytics. Gli eventi tutorial distinguono first_run e profile_replay e rispettano il consenso.

## Ripresa e protezioni

Il checkpoint funzionale conserva la fase 1–4 anche con analytics rifiutate. Un reload della guida nel quiz riparte dalla presentazione della domanda, con risposte temporanee azzerate. Il ritorno volontario alla Home non riattiva il percorso. Il cambio account termina la guida. Disattivare onboarding_v1 interrompe l'avvio automatico; il replay resta accessibile dal profilo.

## Consenso pubblico e impostazioni

ProductConsent è un popup modale animato dal basso, montato una sola volta nel layout. Login e signup mantengono il proprio form senza controlli privacy inseriti fra titolo e campi. La landing usa lo stesso popup. Privacy mostra lo stato e un comando per riaprire le preferenze. La chiusura del popup iniziale equivale a continuare senza statistiche; la chiusura delle impostazioni conserva la scelta corrente. L'inizializzazione aspetta la lettura delle preferenze prima di presentare il popup.

## Collaudo e rilascio Dev

Verificare il percorso completo su desktop e 390×844, il primo accesso, il replay, Salta, Home finale, reload del modulo guidato e ingresso esplicito nel modulo reale. Confrontare tentativi, progressi ed errori prima e dopo la sola guida. Provare consenso iniziale su login e landing, chiusura, rifiuto persistente, accettazione, riapertura e revoca. Controllare che il link all'informativa sia nel popup e che la sua chiusura liberi il form.

Applicare 20261207151536_onboarding_language_choice.sql prima del client. La migrazione aggiunge un flag funzionale al profilo con default false e il solo privilegio di UPDATE su quella colonna, mantenendo le policy sul proprio account. Non modifica lingue, diritti o stato del tutorial degli account esistenti. Per disattivare la nuova UI si può ripristinare il client precedente lasciando la colonna, senza perdere le preferenze salvate. tests/onboarding-languages.cjs verifica le coppie; tests/onboarding-languages.sql verifica persistenza, isolamento RLS e aggiornamenti falliti in transazioni annullate. I profili sono dati operativi e restano esclusi dalla promozione dei contenuti Dev → Prod. Rilascio attraverso development e preview Vercel. Il checkout Stripe resta nel branch dedicato.
