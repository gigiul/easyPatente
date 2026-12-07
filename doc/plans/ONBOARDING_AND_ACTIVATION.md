# Onboarding dopo il login e attivazione

Specifica di implementazione · seconda PR verso `development` · branch `codex/onboarding-activation`. Partire da development dopo l'integrazione del [contratto tracking](TRACKING_AND_OBSERVABILITY.md). La demo e il suo stato persistente devono funzionare anche con analytics rifiutate o spente.

Il nuovo iscritto prova una domanda, capisce la risposta nella lingua scelta e trova una prima esercitazione. La metrica principale è la quota di nuovi iscritti osservabili che completa un modulo reale entro sette giorni dal primo login. Misurare separatamente completamento del tutorial e apertura del modulo. L'acquisizione prima del login appartiene al piano tracking.

## O1 · Ingresso, stato, ripresa e replay

1. Creare con la CLI una migrazione per lo stato funzionale per account e versione del tutorial. Chiave unica (utente, versione), stato in_progress/completed/skipped, ultimo step 1–4, data aggiornamento server. Derivare l'utente da Auth, consentire lettura e transizioni solo sul proprio stato, eliminare con l'account. Prevedere una transizione atomica che impedisca a una vecchia schermata di riaprire un percorso terminato da un altro dispositivo.
2. Conservare per ambiente e versione un istante UTC di prima attivazione. Il flag autenticato `onboarding_v1` controlla la proposta automatica. Riattivare dopo un rollback conserva il cutoff iniziale. Sono eleggibili gli account creati da quell'istante che arrivano nella Home autenticata e non hanno completato o saltato la versione. Gli account precedenti hanno accesso al replay da Profilo.
3. In `app/_layout.tsx` coordinare sessione, profilo, lingua e flag caricati prima di decidere l'ingresso. Oggi anche `app/login.tsx` naviga alle tab dopo il login. Consolidare la decisione e preservare la destinazione autorizzata per chi arriva su un deep link. Quiz, esame, checkout e pagine legali non devono essere intercettati. Proporre la demo al prossimo ingresso ordinario in Home. Se lo stato non è raggiungibile, mostrare la Home.
4. Alla prima apertura registrare in_progress. Aggiornare il checkpoint dopo ogni passaggio. Alla riapertura usare l'ultimo checkpoint confermato. Completamento e salto sono terminali per l'avvio automatico. Se la scrittura finale fallisce, conservare localmente l'intento per utente/versione e sincronizzarlo alla riconnessione, senza bloccare la navigazione. Non riutilizzare intenti di un altro account. Il replay ha stato transitorio separato e non modifica il risultato originale.
5. Introdurre la route autenticata del tutorial nello stack Expo e la voce **Rivedi il tutorial** nel profilo. Gestire back nativo, refresh web e perdita di sessione con lo stesso controllo d'accesso delle altre route autenticate.

**Verifica O1.** Usare in Dev un iscritto appena prima e uno appena dopo il cutoff. Sul primo verificare replay manuale, sul secondo proposta automatica. Provare app chiusa allo step 2, cambio dispositivo, stato lento, scrittura tardiva, logout/login con altro account, quiz da deep link e ritorno Checkout. Nessun doppio redirect o riproposizione dopo salto confermato.

## O2 · Quattro step con dati dimostrativi locali

| Step | Azioni e contenuti | Completamento osservabile |
|---|---|---|
| 1 · Orientamento | Presentare un obiettivo breve. Mostrare **Inizia** e **Salta** anche sul più piccolo schermo supportato | Inizia porta allo step 2. Salta salva skipped ed entra in Home |
| 2 · Esempio | Domanda Vero/Falso marcata “Esempio”, chiave di risposta e testi editoriali locali IT/ES/BN. Controllare le tre versioni prima della release | Entrambe le risposte producono feedback e consentono di proseguire. Disabilitare il doppio tap durante la transizione |
| 3 · Spiegazione | Aprire la spiegazione locale e, se presente, mostrare la lingua secondaria. Riutilizzare i componenti puramente visivi di quiz e studio | L'apertura funziona offline. Nessun permesso microfono, sintesi remota, richiesta AI, firma URL o download Storage |
| 4 · Prima esercitazione | **Inizia il primo modulo** oppure **Vai alla Home**. Rendere esplicito il passaggio dall'esempio a un quiz reale | Entrambe concludono il tutorial. Solo la prima apre un modulo e può avviare un tentativo reale |

- Tenere la fixture separata da UUID e dataset reali. Il componente demo riceve dati e callback locali. Non montare hook che aprono una learning session, salvano bozze, caricano domande reali o registrano errori didattici. Le statistiche non devono ricevere una risposta al finto quiz.
- Offrire **Indietro**, “Passo X di 4”, ordine di focus, etichette accessibili e feedback leggibile senza basarsi solo sul colore. Provare tastiera web, lettore di schermo, testo ingrandito e tema scuro. Applicare lingua primaria/secondaria già risolta dal layout, inclusi secondaria disattivata e sottodomini ES/BN.
- Alla CTA finale riutilizzare `queries/categories.ts` per la prima categoria attiva gratuita ordinata per sort_order. Usare `fetchQuizBatchesByCategory` e l'ordine numerico esistente. Aprire `/quiz` con batchId e batchTitle come in `app/quizBatch.tsx`. Bloccare una seconda navigazione durante il caricamento. Se categoria o modulo mancano, l'accesso è cambiato o la rete fallisce, entrare in Home e permettere di scegliere manualmente un modulo.

**Verifica O2.** Confrontare prima/dopo bozze, progressi, tentativi e registro errori su account sintetico e contare le chiamate ai servizi AI. Fare demo completa con uscita Home, salto e replay. Tutti i conteggi restano identici. Ripetere scegliendo il modulo reale e verificare batch e singola navigazione. Provare anche assenza moduli e perdita di rete alla CTA.

## O3 · Misurazione e rilascio

- Usare esclusivamente gli eventi tutorial del catalogo T1, con entry_point first_run/profile_replay. Ogni transizione corrisponde a un evento, dopo i controlli di consenso. Il tap sull'ultima CTA, il begin reale e il submit reale sono tre fatti diversi. Il completamento del quiz arriva dal flusso learning, dopo il salvataggio confermato.
- Per step mostrare raggiunti, passati allo step successivo, skip espliciti e percorsi senza avanzamento/completamento entro sette giorni. Separare i replay. Attivazione = nuovi account consenzienti con primo login e modulo reale completato entro 7 giorni / nuovi account consenzienti con primo login, nella stessa coorte matura. Dichiarare numerosità e copertura del consenso.
- Rilasciare migrazione e client, poi impostare cutoff e flag in Dev. Dopo verifica distribuire in Prod con lo stesso ordine. Spegnere il flag ripristina l'ingresso ordinario senza cancellare i checkpoint. Gli stati onboarding e le evidenze di test non vanno copiati nei dump Dev → Prod.

**Verifica O3 e uscita dalla PR.** Percorrere visita → signup → login → demo → primo modulo → completamento su web e APK in Dev. Con consenso attivo la dashboard riceve una singola attivazione anche dopo replay e retry del salvataggio. Con consenso rifiutato si studia e lo stato funzionale persiste, senza eventi analytics. Allegare confronto dei conteggi O2, prove di accessibilità, file modificati e risultati O1–O3. Riportare i confronti fra coorti come descrittivi. [Workflow di rilascio](../REPOSITORY_WORKFLOW.md)

### Collaudo manuale su Dev

- [ ] Con un nuovo account creato dopo l'attivazione, completare i quattro passi, provare Vero/Falso e cambiare lingua IT/ES/BN. Alla fine scegliere **Inizia il primo modulo** e verificare categoria gratuita e modulo corretto.
- [ ] Ripetere con un nuovo account e **Salta**. Alla successiva apertura deve comparire la Home.
- [ ] Chiudere durante un passo e riaprire: deve riprendere dal passo salvato.
- [ ] Con un account esistente scegliere **Rivedi il tutorial** dal profilo. La demo deve lasciare invariati progressi, errori e statistiche personali. Un account esistente entra normalmente nella Home.
- [ ] Ripetere con consenso analytics rifiutato, PWA e APK Dev. La stessa esperienza deve restare disponibile.

Il completamento del tutorial e del primo modulo è già stato collaudato sul web. Sull'APK la demo completata con consenso rifiutato ha prodotto zero eventi analytics e zero tentativi reali.
