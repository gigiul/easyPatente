import { Link } from 'expo-router';
import Head from 'expo-router/head';
import Constants from 'expo-constants';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  campaignAtEntry,
  canTrack,
  chooseProduct,
  currentChoice,
  productAvailable,
  subscribeChoice,
  track,
} from '@/lib/productAnalytics';
import { SITE_BASES } from '@/lib/siteConfig';
import { copy, landingPaths, type LandingLanguage } from './copy';

const languageNames = { it: 'Italiano', es: 'Español', bn: 'বাংলা' };
const languages = Object.keys(copy) as LandingLanguage[];
const noChoice = () => null;
const disabled = () => false;

export default function Landing({ language }: { language: LandingLanguage }) {
  const t = copy[language];
  const canonical = SITE_BASES[language] + landingPaths[language];
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [prompt, setPrompt] = useState<number | null>(null);
  const [source, setSource] = useState<ReturnType<typeof campaignAtEntry>>(null);
  const [ownDomain, setOwnDomain] = useState(false);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const choice = useSyncExternalStore(subscribeChoice, currentChoice, noChoice);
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
  function explain(index: number) {
    if (prompt === null) track('landing_action', { action: 'ai_opened' });
    setPrompt(index);
  }
  async function consent(value: boolean) {
    setSaving(true);
    setError(false);
    try {
      await chooseProduct(value);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }
  const brand = (
    <>
      <img src="/landing/brand.webp" width="38" height="38" alt="" />
      <span>
        easy<b>Patente</b>
      </span>
    </>
  );

  return (
    <main className="ep" lang={language}>
      <Head>
        <html lang={language} />
        <title>
          {t.title} {t.accent} | easyPatente
        </title>
        <meta name="description" content={t.description} />
        <link rel="canonical" href={canonical} />
        {languages.map((l) => (
          <link key={l} rel="alternate" hrefLang={l} href={SITE_BASES[l] + landingPaths[l]} />
        ))}
        <link rel="alternate" hrefLang="x-default" href={SITE_BASES.it + landingPaths.it} />
        <meta property="og:title" content={t.title + ' ' + t.accent} />
        <meta property="og:description" content={t.description} />
        <meta property="og:url" content={canonical} />
        <meta
          property="og:image"
          content={
            (Constants.expoConfig?.extra?.previewOrigin ?? SITE_BASES[language]) + '/landing/quiz-preview.jpg'
          }
        />
        <link rel="stylesheet" href="/landing/site.css" />
      </Head>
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
                <a href="#assistente" onClick={() => explain(0)}>
                  {t.why} →
                </a>
              </div>
            )}
          </div>
        </section>
      </div>
      {productAvailable && (!choice || error) && (
        <aside className="epConsent" aria-label={t.stats}>
          <div>
            <strong>{t.stats}</strong> {t.notice}
          </div>
          <div className="epConsentBtns">
            {[false, true].map((v) => (
              <button disabled={saving} key={String(v)} onClick={() => void consent(v)}>
                {v ? t.accept : t.refuse}
              </button>
            ))}
          </div>
          {error && <span role="alert">{t.retry}</span>}
        </aside>
      )}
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
        <div className="epChat">
          <div className="epChatHead">
            <span className="epSpark">✦</span>
            <strong>{t.ai}</strong>
            <small>{t.demo}</small>
          </div>
          <div className="epPrompts">
            {t.prompts.map((q, i) => (
              <button key={q} aria-pressed={prompt === i} onClick={() => explain(i)}>
                {q} <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
          {prompt !== null && (
            <p className="epReply" role="status">
              {t.replies[prompt]}
            </p>
          )}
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
