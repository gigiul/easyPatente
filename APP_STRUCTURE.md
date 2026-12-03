# Architettura easyPatente

La documentazione architetturale esistente è in [doc/APP_STRUCTURE.md](doc/APP_STRUCTURE.md).
Le modifiche al ledger e alla schermata statistiche sono documentate anche in [doc/LEARNING_STATISTICS.md](doc/LEARNING_STATISTICS.md).

Il processo di rilascio dei contenuti Dev → Prod è documentato in [doc/CONTENT_RELEASES.md](doc/CONTENT_RELEASES.md).

L'ordinamento deterministico dei moduli è gestito da `lib/quizBatchOrder.ts` e
documentato nella sezione Selezione Quiz Batch; la correzione locale richiede il
rilascio del client per raggiungere le versioni già distribuite.

Branch e responsabilità dei tre progetti: [doc/REPOSITORY_WORKFLOW.md](doc/REPOSITORY_WORKFLOW.md).
