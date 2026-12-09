import { Link,type Href } from 'expo-router';
import Head from 'expo-router/head';
import Constants from 'expo-constants';
import {SeoHead} from '@/components/SeoHead';
import {publicPages,editorialGuides} from '@/lib/seo/pages';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  campaignAtEntry,
  canTrack,
  subscribeChoice,
  track,
} from '@/lib/productAnalytics';
import { SITE_BASES } from '@/lib/siteConfig';
import { copy, landingPaths, type LandingLanguage } from './copy';

const languageNames = { it: 'Italiano', es: 'Español', bn: 'বাংলা' };
const languages = Object.keys(copy) as LandingLanguage[];
const disabled = () => false;

export default function Landing({ language }: { language: LandingLanguage }) {
  const t = copy[language];
  const page = publicPages.find(p=>p.id==='landing'&&p.language===language)!;
  const [answer, setAnswer] = useState<boolean | null>(null);
  const aiSeen = useRef(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [source, setSource] = useState<ReturnType<typeof campaignAtEntry>>(null);
  const [ownDomain, setOwnDomain] = useState(false);
  const tracking = useSyncExternalStore(subscribeChoice, canTrack, disabled);
  const seen = useRef(false);

  useEffect(() => {
    document.documentElement.lang = language;
    setOwnDomain(Object.values(SITE_BASES).includes(window.location.origin));
    setSource(campaignAtEntry());
    return () => {
      document.documentElement.lang = 'it';
    };
  }, [language]);
  useEffect(() => {
    if (tracking && !seen.current) {
      seen.current = true;
      track('landing_viewed', { campaign: campaignAtEntry() ?? 'unknown' });
    }
  }, [tracking]);

  const signup = source ? { pathname: '/signup' as const, params: { utm_source: source } } : '/signup';
  const register = () => track('landing_action', { action: 'signup_click' });
  function respond(value: boolean) {
    if (answer === null) track('landing_action', { action: 'quiz_answered' });
    setAnswer(value);
  }
  function explain() {
    if (!aiSeen.current) track('landing_action', { action: 'ai_opened' });
    aiSeen.current = true;
    setDemoOpen(true);
  }
  const brand = (
    <>
      <img src="/landing/brand.webp" width="38" height="38" alt="" />
      <span>
        quiz<b>Patente</b>
      </span>
    </>
  );

  return (
    <main className="ep" lang={language}>
      <SeoHead {...page} description={t.description}/>
      <Head><link rel="stylesheet" href="/landing/site.css"/></Head>
      <header className="epNav">
        <a className="epBrand" href={landingPaths[language]}>
          {brand}
        </a>
        <nav>
          <a href="#quiz">{t.quiz}</a>
          <a href="#assistente">{t.ai}</a>
        </nav>
        <div className="epTools">
          <select
            aria-label={t.language}
            value={language}
            onChange={(e) => {
              const lang = e.target.value as LandingLanguage;
              window.location.assign(
                (ownDomain ? SITE_BASES[lang] : '') +
                  landingPaths[lang] +
                  (source ? '?utm_source=' + source : ''),
              );
            }}
          >
            {languages.map((l) => (
              <option key={l} value={l}>
                {languageNames[l]}
              </option>
            ))}
          </select>
          <Link className="epLogin" href="/login">
            {t.login} <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>
      <div className="epHero">
        <section className="epIntro">
          <div className="epLabel">
            <i />
            {t.tag}
          </div>
          <h1>
            {t.title}
            <br />
            <em>{t.accent}</em>
          </h1>
          <p>{t.intro}</p>
          <div className="epActions">
            <Link className="epPrimary" href={signup} onPress={register}>
              {t.start} <span aria-hidden="true">→</span>
            </Link>
            <a className="epText" href="#quiz">
              {t.try} <span aria-hidden="true">↓</span>
            </a>
          </div>
        </section>
        <section id="quiz" aria-label={t.quiz} className="epStage">
          <div className="epOrbit" aria-hidden="true" />
          <div className="epRoad" aria-hidden="true" />
          <div className="epSign" aria-hidden="true">
            <div className="epPole" />
            <div className="epOct">
              <div>
                <strong>STOP</strong>
              </div>
            </div>
          </div>
          <div className="epQuiz">
            <div className="epMeta">
              <span className="epDot" />
              {t.sample}
              <span className="epDivider" /> {t.topic}
            </div>
            <h2>{t.question}</h2>
            <div className="epChoices">
              {[true, false].map((v) => (
                <button type="button" aria-pressed={answer === v} key={String(v)} onClick={() => respond(v)}>
                  <span aria-hidden="true">{v ? '✓' : '×'}</span>
                  {v ? t.yes : t.no}
                </button>
              ))}
            </div>
            {answer !== null && (
              <div className="epFeedback" role="status">
                <b>{answer ? t.correct : t.wrong}</b> {t.solution}{' '}
                <a href="#demo-ai" onClick={explain}>
                  {t.why} →
                </a>
              </div>
            )}
          </div>
        </section>
      </div>
      <section id="assistente" className="epAi">
        <div className="epAiCopy">
          <div className="epLabel">
            <span aria-hidden="true">✦</span> {t.ai}
          </div>
          <h2>
            {t.aiTitle}
            <br />
            <em>{t.aiAccent}</em>
          </h2>
          <p>{t.aiIntro}</p>
        </div>
        <div id="demo-ai" className="epConversation">
          <div className="epConversationHead">
            <span className="epConversationIcon" aria-hidden="true">✦</span>
            <div><strong>{t.demoTutor}</strong><small>{t.demo}</small></div>
            <span className="epConversationStatus" aria-hidden="true">●</span>
          </div>
          <div className="epConversationBody">
            <p className="epConversationContext">{t.demoContext}</p>
            <div className="epConversationQuestion"><span>{t.demoYou}</span><p>{t.prompts[0]}</p></div>
            {demoOpen ? (
              <div className="epConversationAnswer" role="status">
                <span>✦ {t.demoTutor}</span>
                <p>{t.replies[0]}</p>
              </div>
            ) : (
              <button type="button" className="epConversationButton" onClick={explain}>
                ✦ {t.demoOpen} <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </div>
      </section>
      <section className="epLast">
        <figure>
          <img src="/landing/road.webp" width="602" height="378" loading="lazy" alt={t.imgAlt} />
          <figcaption>
            {t.shot}
            <strong>{t.road}</strong>
          </figcaption>
        </figure>
        <div>
          <h2>{t.ready}</h2>
          <Link className="epPrimary" href={signup} onPress={register}>
            {t.practice} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
      {language!=='bn'&&<section className="epGuideRelated"><h2>{language==='it'?'Guide per prepararti':'Guías para prepararte'}</h2><div>{editorialGuides.filter(g=>g.language===language).map(g=><Link key={g.id} href={g.path as Href}>{g.title} →</Link>)}</div></section>}
      <nav className="epLanguageLinks" aria-label={t.language}>{languages.map(l=><a key={l} href={(Constants.expoConfig?.extra?.seoIndexable ? SITE_BASES[l] : '')+landingPaths[l]} lang={l} hrefLang={l}>{languageNames[l]}</a>)}</nav>
      <footer>
        <span className="epBrand">{brand}</span>
        <div>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">{t.terms}</Link>
        </div>
      </footer>
    </main>
  );
}
