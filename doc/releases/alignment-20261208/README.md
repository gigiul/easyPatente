# Allineamento SQL Dev / Prod · 8 dicembre 2026

Su richiesta dell’utente sono state applicate in Prod tutte le dieci migrazioni mancanti, dopo la promozione dei 22 chunk RAG. Le migrazioni sono state provate prima in una transazione annullata su Prod, poi applicate atomicamente e registrate con la CLI. Il branch locale è `codex/align-dev-prod`, da `development`; include le due migrazioni SEO e la migrazione RAG già provate in Dev, senza promuovere le modifiche frontend dei rispettivi branch.

## Risultato verificato

- **28 versioni di migrazione in entrambi gli ambienti**, stessi nomi e versioni, nessuna mancante.
- Schema SQL applicativo identico: tabelle, colonne, vincoli, indici, funzioni e relativi privilegi, RLS, trigger e ACL degli schemi.
- SHA-256 corrente dello schema normalizzato: `3fe987c67662b208f4679b512d20868eeeb45650299622dc2bc41f804ae21565` in entrambi gli ambienti. La normalizzazione espande anche i permessi impliciti del proprietario, equivalenti ai precedenti grant espliciti compattati da `pg_upgrade`; non cambia alcun permesso.
- Feature flag allineati: analytics, diagnostica e onboarding attivi come in Dev; `premium_checkout=false` in entrambi. Il provisioning Stripe resta separato.
- Quattro job Cron uguali: pulizia eventi, pulizia operazioni, aggregazione giornaliera e riconciliazione billing. Il worker billing termina senza richieste se mancano le credenziali Vault configurate per l’ambiente.
- Conservazione verificata all’interno della transazione su 19 tabelle preesistenti, comprese attività, statistiche, profili e utenti Auth. Il confronto dei profili esclude soltanto la nuova colonna funzionale `onboarding_language_confirmed`, inizializzata a `false`.
- Verificati anche la permanenza dei diritti Premium/AI manuali, il ticket voce utilizzabile una sola volta e il diniego per dashboard e reset amministrativo a un account ordinario. Le scritture dei test funzionali sono state annullate.

I dati operativi rimangono specifici dell’ambiente: utenti, amministratori, consensi, progresso onboarding, cronologia, clienti/ordini e date di attivazione non vengono copiati da Dev sopra Prod. L’attivazione onboarding in Prod registra la data di questo rilascio, senza retrodatare il rollout alla data Dev.

## Contenuti e immagini

Controllo condiviso con il pacchetto RAG in `easyPatenteRagPipeline/data/rag-quiz-exam-20261208/`: 9.000 domande, 18.000 testi, 300 moduli, 9.000 collegamenti, 48 categorie e 144 traduzioni di categoria corrispondenti. Corpus con 590 righe complete identiche e 204 associazioni dei segnali. I 19 test di retrieval Prod sono passati con gli stessi primi cinque risultati Dev.

Entrambi i bucket hanno 1.432 oggetti, senza riferimenti mancanti. Un oggetto ha ETag diversi per caricamento multipart: `QB_ADDITIONALPANELS_img_35 (1).jpg`. I due file sono stati scaricati e hanno lo stesso SHA-256, `41b5c757beba2827672a235e497548bca082950d305497124bfa26955b4f8835`; nessun override è stato necessario. Per gli altri oggetti il controllo rapido confronta filename, dimensione, ETag e MIME; non è un nuovo download SHA-256 dell’intero bucket.

## Aggiornamento Dev completato

Su successiva autorizzazione dell’utente, l’istanza Dev è stata aggiornata da `17.6.1.166` a **`17.12.0.002`** con l’upgrade gestito di Supabase. Il progetto è tornato `ACTIVE_HEALTHY`, il backup automatico finale della piattaforma è completato e **pgvector è ora 0.8.2 in entrambi gli ambienti**. Prod è rimasto su Postgres 17.6: l’aggiornamento software ha interessato soltanto Dev.

Prima dell’upgrade è stato creato un archivio completo `pg_dump` di Dev, con Auth, dati applicativi, metadati Storage e migrazioni, decodificato integralmente e verificato tramite SHA-256. Si trova in `../_local_backups/dev-instance-upgrade-20261208/`, fuori dai file versionati e con accesso riservato. Sono state confrontate **59 tabelle**, senza differenze nei dati. Schema, permessi effettivi, flag e job sono preservati; anche le 28 migrazioni applicative restano invariate.

I **19/19 test di retrieval** dopo l’upgrade restituiscono gli stessi primi cinque chunk. Auth health e lettura Storage rispondono 200; l’immagine di controllo ha lo stesso SHA-256. Questi sono controlli di servizi e recupero RAG, non nuovi login utente o prove della generazione AI.

`pg_upgrade` ha trasformato otto grant espliciti riservati al proprietario nella rappresentazione implicita equivalente (`NULL` nel catalogo). Il confronto è stato corretto espandendo `acldefault`, verificando anche il proprietario nell’archivio precedente. Non sono stati aggiunti o revocati privilegi per ottenere l’uguaglianza del confronto.

Il precedente tentativo di pinning SQL resta archiviato fuori dal repository e non è registrato come migrazione. Il motivo del suo mancato effetto è documentato nel [changelog ufficiale Supabase](https://supabase.com/changelog/extension-version-pinning-ignored). L’upgrade gestito ha risolto la differenza senza riscrivere embedding o contenuti.

L’allineamento qui certificato riguarda il database SQL. Questa attività non ha pubblicato build frontend o bundle Edge, né confrontato tutti i secret e le configurazioni infrastrutturali. Credenziali, URL e nomi dei bucket rimangono specifici dei rispettivi ambienti.

## Evidenze e ripetibilità

- `source_manifest.json`: dieci file sorgenti verificati contro le istruzioni realmente applicate in Dev, con SHA-256.
- `dry_run.json`: rollback completo della prova, controllo schema e conservazione dati.
- `applied.json`: applicazione Prod e registrazione dello storico.
- `verification.json`: confronto schema e 28 versioni.
- `configuration_check.json`: flag, job e versioni delle estensioni.
- `functional_checks.json`: diritti, ticket e controlli amministrativi.
- `pgvector_status.json`: estensioni allineate e provenienza della precedente differenza.
- `dev_instance_upgrade.json` e `dev_instance_upgrade_verification.json`: aggiornamento effettivo, backup, dati e versioni verificati.
- `post_upgrade_retrieval.json` e `post_upgrade_service_checks.json`: recupero dei chunk e stato dei servizi.
- `acl_normalization.json`: equivalenza verificata dei permessi prima/dopo l’upgrade.

Backup privati fuori dai repository: `../_local_backups/alignment-20261208/`, directory con accesso riservato. Contengono definizioni e permessi precedenti, backup dei profili, impronte dei dati, transazioni di prova e schema successivo. Non ripristinare l’intero database sopra gli utenti: l’eventuale ripristino va selezionato per gli oggetti interessati.

Il runner `scripts/ops/align_migrations_20261208.py` conserva le fasi `prepare`, `test-prod`, `apply-prod`, `verify`. È una procedura specifica di questa release: le fasi di scrittura non vanno rieseguite dopo la promozione. `verify` è in lettura. Non usa reset, truncation o import dei dati operativi Dev. La preparazione iniziale non aveva prodotto commit; il 9 dicembre il gestore ha autorizzato la consegna Git e il commit `94a57af` ha versionato migrazione, strumenti ed evidenze, poi integrati in development insieme alla SEO.
