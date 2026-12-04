# Rilasci dei contenuti Dev → Prod

Dev comanda. A ogni rilascio contenuti, schema applicativo e pacchetto Edge devono
essere confrontati con lo stesso snapshot verificato. Cache generate durante l'uso
e attività degli utenti restano indipendenti. URL, credenziali e bucket sono
specifici dell'ambiente.

1. Identificare esplicitamente i progetti e creare nuovi backup verificati di
   contenuti, spiegazioni di tutte le lingue, schema, funzioni e immagini. Conservare
   i backup fuori dai file versionati e registrare SHA-256 e conteggi.
2. Aggiornare Dev. Ogni cancellazione intenzionale deve essere una fase esplicita:
   l'importatore ordinario preserva le spiegazioni omesse. Non rieseguire la
   migrazione storica `20260928120100_import_explanations_cache.sql`, che inizia
   azzerando tutte le spiegazioni.
3. Eseguire i controlli su ID, chiavi linguistiche, moduli, filename/Storage,
   compatibilità e dimensioni degli embedding, recupero per segnale e fallback
   testuale. Rimuovere solo le cache generate dai test prima dello snapshot.
   Verificare anche la numerazione vista dall'app: l'uguaglianza dei record non
   prova l'uguaglianza dell'ordine restituito da SQL con timestamp identici.
   Confrontare gli ID ordinati tramite il suffisso numerico dei moduli nelle
   liste semplici, con progressi e studio; preservare l'associazione delle bozze.
4. Esportare lo snapshot approvato da Dev: dati, metadati RAG, immagini, sorgenti
   Edge, migrazioni, configurazioni non segrete, provenienza e hash. Allineare
   `quizConverter/csv_export`, `extracted_images` e il nuovo dataset; archiviare
   la bozza precedente. `easyPatenteRagPipeline` è il repository canonico offline:
   il suo uploader deve validare `data/approved_release.json` prima di connettersi.
5. Prima di promuovere, confrontare con il backup Prod per rilevare deriva.
   Applicare migrazioni versionate già provate sui dati operativi; usare staging
   tipizzato e upsert delle sole tabelle gestite. Il corpus finale va caricato con
   gli ID Dev prima di un'eventuale migrazione idempotente che lo inserirebbe.
   Sincronizzare anche le sostituzioni Storage con gli stessi filename e byte.
6. Distribuire lo stesso pacchetto Edge verificato, confrontare hash del bundle e
   impostazioni JWT. Verificare hash delle righe, schema applicativo, policy,
   impostazioni dei modelli, immagini e dati operativi preservati. Congelare
   l'archivio completo e il report finale soltanto dopo tutti i controlli.

Le tabelle gestite nella v4 sono `languages`, `categories`,
`category_translations`, `questions`, `question_translations`, i soli
`quiz_batches` di tipo `module` non casuali e i loro collegamenti,
`manual_chunks`, `sign_to_chunk`, `feature_flags`, `allowed_email_domains`.
Sono esclusi Auth, profili, dispositivi, errori, progressi, conversazioni,
`learning_private`, esami/ripassi generati e relativi collegamenti. Non usare
reset, truncate o ripristini dell'intero database sopra gli utenti Prod.

`quizConverter/release_sync.py` e `rebuild_release.py` implementano la
ricostruzione v4 con invarianti e percorsi specifici. Per una release successiva
occorrono un nuovo percorso di backup, un nuovo snapshot e criteri espliciti;
non rieseguire i comandi mutanti contro il vecchio run già promosso.

Fermarsi prima della fase successiva in caso di collisioni, deriva, test falliti,
embedding incompatibili o migrazioni non conservative. Anche gli upgrade delle
estensioni vanno verificati con una postcondizione sulla versione effettiva:
Supabase può ignorare una versione esplicita e usare il default della piattaforma.
La presenza di un percorso in `pg_extension_update_paths` non prova che l'upgrade
sia stato eseguito. Un upgrade della piattaforma richiede un passaggio distinto,
con impatto e durata verificati prima di procedere.

La ricostruzione del 3 dicembre 2026 è completata: dati, immagini, funzioni Edge
e configurazione effettiva sono verificati. La migrazione Storage `20261203004132`
è applicata in Dev e Prod (17 versioni in entrambi). L’utente ha accettato pgvector
Dev 0.8.0 / Prod 0.8.2; `20261203004330` è archiviata in
`doc/archived-migrations/`, fuori dalla directory eseguita dalla CLI. Nessun upgrade
della piattaforma. I file sono versionati su main nei repository dati e RAG; il runtime dell’app segue development → main. Vedere [REPOSITORY_WORKFLOW.md](REPOSITORY_WORKFLOW.md).

`quizConverter/finalize_release.py audit` confronta il run v4 con entrambi i
progetti e i file locali; `package` congela l’archivio solo dopo il superamento
dei controlli. `smoke_release_rag.py --target prod` usa tre domande controllate
e ripristina soltanto le cache di quei test. Gli strumenti sono specifici della
v4: per un futuro rilascio servono nuovi backup e nuove invarianti approvate.
Le variabili legacy dei provider locali possono restare inattive: la parità
verificata riguarda Gemini e Cloudflare effettivamente selezionati. Le URL e
le credenziali restano specifiche di ciascun progetto.

### Tracking, tutorial e pagamenti

Nei rilasci successivi alla v4, escludere dagli snapshot di contenuto gli schemi `product_private`, `onboarding_private` e `billing_private`. Contengono consensi, amministratori, eventi, stato del tutorial e dati di acquisto propri di ciascun ambiente. Le modifiche allo schema passano attraverso le migrazioni dell'app. Prima di usare un esportatore storico, escludere da confronto e promozione le righe `product_analytics`, `operational_metrics`, `onboarding_v1` e `premium_checkout` di `feature_flags`. Abilitare questi flag secondo il rollout del singolo ambiente.
