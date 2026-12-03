# Migrazioni non applicate

`20261203004330_align_vector_extension_release.sql` è archiviata fuori da
`supabase/migrations/`: l'utente ha accettato esplicitamente pgvector 0.8.0 in Dev
e 0.8.2 in Prod per il rilascio v4. Nessun aggiornamento della piattaforma è stato
avviato. La migrazione non fa parte delle 17 versioni applicate nei due ambienti.

Il primo tentativo non aveva modificato l'estensione perché Supabase ignorava la
versione richiesta e manteneva il default della piattaforma. Le sole registrazioni
senza effetto sono state rimosse selettivamente dalla cronologia prima di accettare
l'eccezione. La versione qui conservata include una precondizione sul default e
una postcondizione sulla versione effettivamente installata.

Per un futuro allineamento occorre verificare prima l'upgrade della piattaforma,
con impatto e durata, e creare una nuova migrazione dopo averlo autorizzato.
Questo file non va riportato automaticamente nella directory delle migrazioni.
