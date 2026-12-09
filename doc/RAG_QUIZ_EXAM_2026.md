# RAG: metodo quiz e procedure patente B · 8 dicembre 2026

**Stato dopo approvazione e promozione:** la migrazione è ora applicata e registrata anche in Prod. Dev e Prod hanno le stesse 590 righe complete del corpus, e i 19 test di retrieval Prod restituiscono gli stessi primi cinque risultati Dev. Il manifest della pipeline autorizza entrambi gli ambienti. La descrizione sotto conserva la preparazione iniziale Dev-only; la promozione è documentata in `prod_application.json` e `prod_retrieval_verification.json` del pacchetto pipeline. Le altre dieci migrazioni dell’app sono state allineate separatamente nel branch `codex/align-dev-prod`, con report in `doc/releases/alignment-20261208/README.md` del relativo worktree.

Revisione isolata sul branch `codex/rag-quiz-exam-2026`, da `development`. Il repository canonico del corpus e degli strumenti resta `easyPatenteRagPipeline`, branch omonimo da `main`. I lavori SEO dell’altro checkout non sono inclusi.

## Stato e ambito

Migrazione `supabase/migrations/20261208174645_add_rag_quiz_strategies_exam_2026.sql` applicata e registrata **solo in Dev** (`mvkxafzywzuohnbqjqmo`). Nessun deploy client/Edge, commit, push o modifica Prod. Dev ha 590 chunk, Prod conserva 568. La migrazione aggiunge 10 sintesi di tecniche di lettura dei quiz da sei video effettivamente consultati e 12 chunk sulle procedure amministrative della patente B.

Le procedure usano fonti ufficiali verificate l’8 dicembre 2026, comprese istruzioni UMC del 2026. Per le guide obbligatorie il testo distingue le condizioni di efficacia e transizione del DM 294/2025: non afferma che otto ore siano già obbligatorie per tutti. Le scorciatoie lessicali dei video sono presentate come indizi, mai come garanzie di risposta.

I 568 chunk precedenti sono identici al backup, compresi vettori e metadati. Restano invariati 9.000 quesiti, 18.000 testi, 1.022 spiegazioni e 204 associazioni dei segnali. Non vengono modificati schema, RPC, configurazioni, permessi, conversazioni o progressi degli utenti. Gli embedding nuovi sono quelli effettivi del modello compatibile a 768 dimensioni, non vettori segnaposto.

## Evidenze e rollback

Pacchetto canonico: `../easyPatenteRagPipeline/data/rag-quiz-exam-20261208/`. Contiene fonti, testi, vettori, generatore SQL, prove automatiche e risultati del confronto. Snapshot: `../easyPatenteRagPipeline/data/releases/2026-12-08_quiz-exam_dev/`. Backup dei corpus completi Dev/Prod: `../_local_backups/rag-20261208/`, fuori dai file versionati.

La SQL è atomica, verifica l’impronta delle righe esistenti e rifiuta collisioni e deriva. Il rollback selettivo nel pacchetto pipeline rimuove soltanto i 22 inserimenti intatti e privi di dipendenze; è stato provato in una transazione annullata. Dopo un eventuale rollback, verificare i conteggi e ripristinare lo snapshot precedente come riferimento prima di riaprire gli uploader; riconciliare esplicitamente la sola versione di migrazione coinvolta.

Applicazione selettiva e registrazione della sola nuova versione evitano di distribuire altre migrazioni locali. Non eseguire un `db push` indiscriminato da questo worktree. Un merge dei branch non promuove automaticamente i dati in Prod. La promozione richiede revisione delle risposte, verifica aggiornata delle fonti temporali e approvazione separata; l’uploader del nuovo snapshot è vincolato a Dev.

## Cosa controllare nell’app

Aprire una nuova **chat libera**, prima in Dev e poi in Prod, con la stessa lingua e senza una domanda quiz associata. Inviare separatamente:

1. «Come mi iscrivo da privatista all’esame di teoria per la patente B?» — dovrebbe distinguere UMC, autoscuola e agenzia, descrivere documenti e prenotazione locale.
2. «Nel 2026 le otto ore di guide obbligatorie sono già obbligatorie per tutti?» — dovrebbe spiegare efficacia e transizione senza inventare una data nazionale.
3. «Se nel quiz leggo sempre, mai o solo devo rispondere automaticamente Falso?» — dovrebbe negare la garanzia e aiutare a verificare condizioni ed eccezioni.
4. «La parola consigliabile nelle domande dei quiz significa sempre Falso?» — dovrebbe distinguere consiglio e obbligo.
5. «¿Puedo hacer el examen teórico del permiso italiano en español?» — dovrebbe distinguere traduzioni dell’app dalle lingue ufficiali dell’esame.
6. «Per l’esame pratico da privatista posso usare l’auto di famiglia senza doppi comandi?» — dovrebbe spiegare i requisiti del veicolo, senza confondere esercitazione privata ed esame.

Verificare accuratezza, utilità, lingua della risposta e citazioni. Una chat agganciata a un quiz può usare spiegazioni o embedding già presenti e non isola la revisione del corpus. Il test di retrieval usa la vera RPC e vettori identici nei due ambienti: 16 casi nuovi e 3 regressioni sono passati. Il replay controllato ha prodotto una coppia di risposte su iscrizione da privatista, poi si è interrotto per timeout e HTTP 503 del provider: gli altri tre casi non sono dichiarati passati. Risultati e limite sono in `COMPARISON.md` e `answer_replay_status.json` del pacchetto. Il replay usa lo stesso modello e prompt locale e non sostituisce questa prova autenticata end-to-end.

Le risposte non sono deterministiche: l’assenza di fonti specifiche nel vecchio corpus non implica che ogni risposta Prod sia errata. Riesaminare i contenuti amministrativi entro gennaio 2027 o prima di una promozione successiva.
