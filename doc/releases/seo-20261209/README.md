# Rilascio SEO e acquisizione · 9 dicembre 2026

Il gestore ha autorizzato l’integrazione SEO in development e main e la pubblicazione. Questa approvazione non certifica una revisione madrelingua delle guide. Stripe rimane sul proprio branch, con `premium_checkout` disattivato.

## Pacchetto

- SEO: commit `92d8152`, tre landing e otto guide, sitemap e robots specifici per host, canonical e hreflang, attribuzione delle guide subordinata al consenso.
- Migrazione RAG dei 22 chunk e verifiche SQL: commit `94a57af`; le migrazioni risultavano già applicate ai due database. Non rieseguire le fasi di scrittura del runner di allineamento.
- Sorgenti e snapshot RAG: easyPatenteRagPipeline PR #2, main `0717d9c`.
- Funzioni core `chat`, `live`, `explain-question`, `product-events`: distribuite in entrambi gli ambienti. Tutti i file dei quattro bundle scaricati per ciascun ambiente coincidono con i sorgenti locali del rilascio, inclusi i moduli condivisi. Nessuna funzione Stripe è stata promossa.

## Verifiche prima della promozione web

Passati typecheck, catalogo eventi, privacy, attribuzione contenuti, dashboard e verifiche SEO. Export Dev e build Production verificati: 11 pagine pubbliche. Il test `node tests/release-edge.mjs dev|prod` verifica ingestione di una guida, retry, revoca, rifiuto di token revocati e proprietà estranee, autenticazione chat/voce e validazione degli input spiegazioni. I visitatori sintetici vengono cancellati; non vengono creati account, progressi o spiegazioni AI.

In Vercel sono configurati per Production `SEO_EDITORIAL_APPROVED=true`, `EXPO_PUBLIC_ENV=production` e `EXPO_PUBLIC_PRODUCT_ANALYTICS=true`. La raccolta client resta subordinata al consenso. L’export di una preview Dev resta escluso dall’indicizzazione; non va promosso come artefatto Production.

## Controllo dopo il deploy

La prima verifica HTTP ha rilevato che i file radice di fallback precedevano le riscritture Vercel: le sitemap specifiche per host contenevano gli URL corretti, mentre `/sitemap.xml` serviva il fallback vuoto. L’export Production ora elimina i due fallback radice, conservati soltanto nelle preview. Il test copre anche il riuso della directory di output da preview a Production.

Attendere il deploy Vercel del commit main e verificare HTTP 200, canonical e contenuto iniziale di tutte le pagine del registro `content/public-pages.json`. Verificare robots e sitemap sui tre host (5 URL IT, 5 ES, 1 BN), assenza di noindex sulle pagine pubbliche Production e sua presenza sulle route applicative. Gli host Dev devono mantenere noindex.

Le prove e i backup delle funzioni sono fuori Git in `../_local_backups/web-release-20261209/`. I dati operativi, gli amministratori, i consensi e le credenziali rimangono specifici dell’ambiente. Dev e Prod usano pgvector 0.8.2; le versioni della piattaforma Postgres restano rispettivamente 17.12 e 17.6.

Il rollback web usa il precedente deploy Production. Per le funzioni usare soltanto i bundle precedenti dell’ambiente interessato, senza ripristinare il database sopra dati degli utenti. Search Console e invio delle sitemap richiedono separatamente la verifica della proprietà DNS.
