import React from 'react';
import { Composition, staticFile } from 'remotion';
import { QuizDaily, ChatAI, VoiceAI, QuizProps, ChatProps, VoiceProps } from './templates';

// PREVIEW only. For production, inject approved question data and real chat transcripts.
// Quiz sample is from the database and its answer is intentionally not shown in the video.
const quiz: QuizProps = {
  number: 1,
  category: 'Regolazione della velocità',
  question: 'Il conducente deve regolare la velocità tenendo conto esclusivamente dei limiti massimi',
  answer: false,
  explanation: '[DA VERIFICARE] Inserire una spiegazione revisionata nel commento fissato.',
  revealMode: 'comments',
};

const chat: ChatProps = {
  headline: 'Il tuo istruttore AI per la patente.',
  question: 'Perché devo aumentare la distanza quando piove?',
  answer: 'Con la pioggia il fondo può diventare scivoloso e lo spazio necessario per fermarsi aumenta. Mantieni più distanza dal veicolo davanti e riduci la velocità.',
};

const voice: VoiceProps = {
  headline: "Parla con l'assistente AI",
  // Quando pronto, aggiungi public/audio/voce-01.mp3 e decommenta:
  audioUrl: staticFile('audio/voce-01.mp3'),
  userSpeech: 'Come funziona la distanza di sicurezza?',
  assistantSpeech: '[ANTEPRIMA] Aggiungere audio generato con domanda e risposta.',
};

export const Root: React.FC = () => <>
  <Composition id="QuizDaily" component={QuizDaily} durationInFrames={210} fps={30}
    width={1080} height={1920} defaultProps={quiz} />
  <Composition id="ChatAI" component={ChatAI} durationInFrames={540} fps={30}
    width={1080} height={1920} defaultProps={chat} />
  <Composition id="VoiceAI" component={VoiceAI} durationInFrames={600} fps={30}
    width={1080} height={1920} defaultProps={voice} />
</>;
