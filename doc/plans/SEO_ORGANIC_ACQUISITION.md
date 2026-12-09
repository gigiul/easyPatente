# SEO e acquisizione editoriale · quizPatente

Branch: `codex/seo-organic-acquisition`, da `development` (`bf0f864`).
Stato al 9 dicembre 2026: il gestore ha autorizzato l’integrazione in development e main e la pubblicazione SEO. Le migrazioni sono già applicate in entrambi gli ambienti. La configurazione Production di Vercel contiene SEO_EDITORIAL_APPROVED=true per questa autorizzazione di pubblicazione; non certifica una revisione madrelingua e non attribuisce crediti di revisione non effettuata. Il rilascio comprende verifica del collector product-events, dei file pubblici e dell’ambiente Supabase usato dalla build.

## URL e registro

`content/public-pages.json` contiene le 11 pagine; `content/guides.json` contiene gli otto articoli e le fonti. I quattro identificativi condivisi fra le traduzioni sono `stop`, `study_spanish`, `rain_distance`, `review_errors`.

| Lingua | Origine canonica | Landing | Guide |
| --- | --- | --- | --- |
| IT | https://www.quizpatenteitaliana.it | `/inizia` | `/guide/stop-e-dare-precedenza`, `/guide/patente-italiana-studiare-in-spagnolo`, `/guide/distanza-sicurezza-pioggia`, `/guide/ripassare-errori-quiz-patente` |
| ES | https://es.quizpatenteitaliana.it | `/empieza` | `/guias/stop-y-ceda-el-paso`, `/guias/preparar-permiso-italiano-en-espanol`, `/guias/distancia-seguridad-lluvia`, `/guias/repasar-errores-test-permiso-italiano` |
| BN | https://bn.quizpatenteitaliana.it | `/bn/start` | Nessuna guida BN prevista |

`SeoHead` produce metadati statici e client coerenti: lingua, canonical, alternate reciproci e x-default italiano, OG/Twitter e JSON-LD. Article/BreadcrumbList sono riservati alle guide; nessun prezzo, voto o recensore inventato. Il font locale è precaricato. Le landing collegano le guide e tutte le lingue con link HTML.

`scripts/seo-export.mjs` genera sitemap e robots per host dal registro e aggiunge noindex alle route applicative, comprese radice e anteprime. Le sitemap Prod hanno 5/5/1 URL. Le build Dev hanno sitemap vuote e HTML noindex; tutti gli host diversi dai tre canonici ricevono anche X-Robots-Tag noindex. Robots permette la lettura del noindex, senza usare Disallow come protezione dell’app. L’autorizzazione continua a essere applicata dalle API.

`vercel.json` è generato con `node scripts/seo-export.mjs --config`: redirect permanenti delle copie pubbliche sull’host linguistico sbagliato e rewrite sitemap/robots. I percorsi privati non vengono spostati. I redirect conservano le query secondo le regole Vercel; verificarlo nel deploy con una campagna sintetica. Le preview non vengono reindirizzate in Prod. Il dominio italiano apex → www rimane una configurazione del dominio Vercel già presente.

`npm run seo:export` usa `scripts/vercel-build.mjs`: ambiente Dev per preview/local, Prod solo per VERCEL_ENV=production. Il progetto Supabase viene verificato prima dell’export per evitare build collegate all’ambiente sbagliato. La build Prod si arresta senza `SEO_EDITORIAL_APPROVED=true`: il flag registra l’approvazione del gestore alla pubblicazione e non attesta qualifiche di un revisore. L’utente ha autorizzato esplicitamente il passaggio development → main il 9 dicembre; Stripe resta nel suo branch separato e il checkout disabilitato.

## Eventi, consenso e attribuzione

Il catalogo Edge condiviso aggiunge eventi senza modificare i contratti esistenti:

- `content_viewed`: article_id enum, language it/es, source campaign/search_referral/external_referral/direct_unknown, campaign school/social/search/other/unknown.
- `content_cta_clicked`: article_id, language, destination landing/signup.

Il client legge provenienza e campagna soltanto dopo consenso e per la pagina attualmente aperta. Non invia visite passate. Non conserva o trasmette URL, referrer, ricerche o titoli liberi. Campagne esterne note hanno precedenza sulla classificazione del referrer. Una provenienza da Google/Bing/DuckDuckGo/Yahoo non dimostra traffico organico. I passaggi tra host/browser senza collegamento verificabile rimangono sconosciuti.

Link interni senza UTM, navigazione sullo stesso host e coda/identità già esistenti. La campagna esterna resta registrata nell’evento d’ingresso e non viene sostituita da campagne interne. Il token visitatore dura al massimo sette giorni; il server lo collega all’account e invalida il precedente al login. Revoca e cancellazione eliminano anche gli eventi delle guide. Nessuna tabella analytics viene copiata da Dev a Prod durante la promozione dei contenuti.

Migrazioni Dev applicate:

1. `20261208084953_content_acquisition_metrics.sql`: indice parziale, helper privato, estensione additiva di product_dashboard mantenendo firma, amministratori e soglie privacy.
2. `20261208090313_content_cohort_history_window.sql`: riserva sette giorni di storia precedente a ogni coorte per evitare attribuzioni false al limite della retention.

Il server costruisce finestre non sovrapposte di sette giorni dalla prima guida osservata per soggetto. Le altre guide nella finestra sono interazioni. Un’altra piattaforma/release non può sostituire il primo ingresso. Il funnel richiede clic → registrazione → primo accesso → completamento reale entro sette giorni dall’ingresso. La conferma Auth può arrivare prima del pacchetto signup client senza perdere l’attribuzione. Replay del tutorial e dati dimostrativi non valgono come esercitazioni reali.

Il report mantiene sezioni precedenti e aggiunge `content`, `content_sources`, `content_activity`. Conteggi di soggetti distinti, celle inferiori a cinque soppresse anche per il complemento del denominatore. Le letture correnti sono distinte dai percorsi maturi. La finestra 7 giorni è completa; con 28 giorni e retention 30 giorni si mostrano al massimo circa 16 giorni di ingressi maturi, perché servono sette giorni precedenti e sette successivi. Non estendere implicitamente la retention per far apparire completo il filtro.

In `/productDashboard` → Acquisizione, la scheda Guide offre selettori guida/lingua, funnel, provenienza e tooltip. Le soglie sono server; modificare la UI non consente di leggere dati individuali. `/dashboardPreview` è disponibile soltanto nella build locale dedicata, con numeri esplicitamente inventati.

## Verifiche ripetibili

```sh
npm run typecheck
node tests/product-catalog.mjs
node tests/content-attribution.cjs
node tests/product-privacy.cjs
node tests/product-dashboard.cjs
npm run seo:export
node tests/seo-export.mjs dist
node tests/content-edge.mjs
supabase db query --linked -f tests/content-acquisition.sql -o json
```

Il test Edge verifica esplicitamente il ref Dev e usa token inesistenti: gli eventi validi raggiungono il rifiuto delle credenziali, gli eventi sconosciuti/proprietà extra vengono respinti prima. Non inserisce eventi. Le fixture SQL sono racchiuse in BEGIN/ROLLBACK e verificano amministratore, deduplicazione, doppia guida, cambio dispositivo, ordine dei pacchetti Auth, maturità, retention, link visitatore/account, scadenza, revoca e celle piccole. Il test client verifica zero invii/identificativi prima del consenso, rifiuto, nessuna ricostruzione retroattiva, svuotamento coda e conflitto account.

L’export HTML verifica 11 H1, canonical, lingue, JSON-LD, alternate e noindex privati. Fixture separate verificano la configurazione Prod senza pubblicare né rimuovere realmente il gate editoriale. Gli advisory di sicurezza Dev prima/dopo non hanno nuove segnalazioni; gli avvisi preesistenti restano fuori da questa modifica.

Controllo browser eseguito su IT/ES a 390×844 e desktop: lettura con consenso rifiutato, cambio lingua, canonical/noindex dopo idratazione, nessun overflow, report Guide con filtri e tooltip. Verificata anche la landing BN. La prova di asyncRoutes web è stata scartata perché introduceva una regressione dopo l’idratazione; non è inclusa nel branch.

## Rilascio e ripristino

Ordine Dev: backup funzione dashboard e collector → test transazionali → migrazioni → product-events → client preview → controlli HTTP/browser. Il collector aggiornato accetta anche i vecchi client. Backup precedenti fuori dal repository: `../_local_backups/seo-20261208/`.

Prima di Prod:

- [ ] Approvare testo e responsabilità editoriale, regole stradali e traduzioni madrelingua ES. Aggiornare modified solo se il contenuto cambia.
- [ ] Riesaminare il report e le misure di prestazione riportate sotto; INP richiede dati sul campo.
- [ ] Approvare separatamente il rilascio Prod e integrare soltanto il lavoro approvato.
- [ ] Applicare le due migrazioni Prod, distribuire product-events, configurare il gate editoriale e distribuire il client.
- [ ] Verificare 11 URL canonici 200 senza login, redirect con query, robots/sitemap per host, canonical/noindex dopo idratazione e route privata noindex. Controllare anche HTML leggibile senza JS.
- [ ] Il proprietario verifica la proprietà Domain Search Console via DNS; invia le tre sitemap per host e ispeziona una landing e una guida per lingua disponibile.
- [ ] Dopo 30/60/90 giorni confrontare indicizzazione, impression, clic, CTR e query per pagina/lingua con le conversioni aggregate consenzienti. Nessun collegamento individuale con Search Console.

Disattivazione: ripristinare il client precedente per rimuovere guide/report. Il collector può restare aggiornato perché il contratto è additivo. Se necessario ripristinare solo la precedente definizione product_dashboard dal backup tramite una nuova migrazione; non cancellare eventi o altre tabelle, non ripristinare l’intero database. I dati analytics rimangono specifici dell’ambiente e seguono la retention già approvata.

## Riferimenti

[Google sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [versioni linguistiche](https://developers.google.com/search/docs/specialty/international/localized-versions), [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing), [contenuti utili](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals), [configurazione Vercel](https://vercel.com/docs/project-configuration/vercel-json).

## Misure Lighthouse locali · 8 dicembre 2026

Build statica finale, Lighthouse 13.0.1, profilo mobile, Chrome headless, server locale con compressione. Una misura di laboratorio non sostituisce i Core Web Vitals sul campo.

| Pagina / modalità | Performance | Accessibilità | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- |
| Landing IT / simulazione Lighthouse standard | 68 | 100 | 1,6 s | 0,007 | 2.400 ms |
| Guida STOP IT / simulazione Lighthouse standard | 68 | 100 | 1,7 s | 0,007 | 2.530 ms |
| Landing IT / throttling effettivo DevTools | 37 | 100 | 4,9 s | 0,007 | 1.570 ms |

Il controllo SEO in Dev vale 69 perché noindex è intenzionale: non rimuoverlo per aumentare il punteggio. Il font locale viene ora precaricato; immagini hanno dimensioni esplicite e la foto non iniziale resta lazy. La regressione asyncRoutes è stata esclusa dal rilascio, quindi non usare i suoi punteggi per valutare la build finale. Il bundle condiviso dell’app rimane circa 3,3 MB non compressi: la reattività su telefoni lenti e l’LCP con throttling effettivo richiedono ulteriore lavoro prima di dichiarare raggiunti gli obiettivi prestazionali. INP non è ricavabile da questi test di caricamento; richiede dati sul campo/interazioni rappresentative. Ripetere le misure sul dominio di preview e dopo la pubblicazione, senza promettere i target sulla base del solo server locale.

Report completi conservati fuori dal repository in `../_local_backups/seo-20261208/lighthouse/`.
