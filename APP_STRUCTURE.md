# Architettura easyPatente

La documentazione architetturale esistente è in [doc/APP_STRUCTURE.md](doc/APP_STRUCTURE.md).
Le modifiche al ledger e alla schermata statistiche sono documentate anche in [doc/LEARNING_STATISTICS.md](doc/LEARNING_STATISTICS.md).

Il processo di rilascio dei contenuti Dev → Prod è documentato in [doc/CONTENT_RELEASES.md](doc/CONTENT_RELEASES.md).

L'ordinamento deterministico dei moduli è gestito da `lib/quizBatchOrder.ts` e
documentato nella sezione Selezione Quiz Batch; la correzione locale richiede il
rilascio del client per raggiungere le versioni già distribuite.

Branch e responsabilità dei tre progetti: [doc/REPOSITORY_WORKFLOW.md](doc/REPOSITORY_WORKFLOW.md).

La raccolta facoltativa usa product-events e product_private. La dashboard web /productDashboard richiede membership privata. Eventi e diritti di revoca sono descritti in [Tracking](doc/plans/TRACKING_AND_OBSERVABILITY.md).

Il layout propone /onboarding ai nuovi account eleggibili quando entrano in Home. Il Profilo offre il replay. Le RPC my_onboarding e save_my_onboarding usano onboarding_private; la demo usa solo traduzioni locali fino alla scelta del primo modulo.

Premium usa /premium e /premiumReturn. La fonte dei diritti effettivi è my_premium_status; il billing privato è gestito da create-checkout-session, create-portal-session, stripe-webhook, billing-reconcile e billing-delete. Vedere [operazioni e configurazione](doc/plans/STRIPE_MONETIZATION.md).
