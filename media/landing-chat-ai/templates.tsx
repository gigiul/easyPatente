import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {Audio} from '@remotion/media';
import {useAudioData, visualizeAudio} from '@remotion/media-utils';
import {BRAND, theme as t} from './theme';

export type QuizProps = {
  number: number;
  category: string;
  question: string;
  answer: boolean; // retained for the accompanying pinned comment — NEVER shown in the video
  explanation?: string; // used for the accompanying pinned comment, not the MP4
  imageUrl?: string;
  revealMode?: 'comments' | 'website';
};

export type ChatProps = {
  headline: string;
  question: string;
  answer: string; // MUST be the authentic, reviewed answer before publication
  followUp?: string;
  cta?: string;
  screenRecordingUrl?: string;
};

export type VoiceProps = {
  headline: string;
  audioUrl?: string; // generated Q&A audio. e.g. staticFile('audio/voice-01.mp3')
  userSpeech?: string; // metadata; not shown in the video
  assistantSpeech?: string; // metadata; not shown in the video
  cta?: string; // metadata; not shown (deliberately minimalist visual)
  screenRecordingUrl?: string;
};

const easeIn = (frame:number, start:number, duration = 12) =>
  interpolate(frame, [start, start+duration], [0, 1], {
    extrapolateLeft:'clamp', extrapolateRight:'clamp',
  });

const BrandMark: React.FC = () => (
  <div style={{display:'flex', alignItems:'center', gap:16}}>
    <div style={{width:44,height:44,borderRadius:13,background:t.blue,
      display:'flex',alignItems:'center',justifyContent:'center',color:t.white,
      fontWeight:850,fontSize:26,letterSpacing:-1}}>Q</div>
    <div style={{fontSize:33,fontWeight:800,color:t.ink,letterSpacing:-0.8}}>{BRAND}</div>
  </div>
);

const Page: React.FC<{children:React.ReactNode; label?:string; number?:number; footer?:boolean}> =
  ({children,label,number,footer=true}) => (
    <AbsoluteFill style={{background:t.surface,color:t.ink,fontFamily:t.font,
      padding:'96px 76px',boxSizing:'border-box',overflow:'hidden'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',
        paddingBottom:30,borderBottom:`2px solid ${t.border}`}}>
        <BrandMark/>
        {number!==undefined&&<div style={{fontSize:31,fontWeight:800,color:t.blue}}>
          #{String(number).padStart(2,'0')}
        </div>}
        {label&&<div style={{fontSize:24,fontWeight:800,letterSpacing:2,color:t.muted}}>{label}</div>}
      </div>
      {children}
      {footer&&<div style={{position:'absolute',left:76,right:76,bottom:88,
        borderTop:`2px solid ${t.border}`,paddingTop:24,fontSize:24,color:t.muted,
        display:'flex',justifyContent:'space-between'}}>
        <span>Quiz e spiegazioni per la patente B</span><span>{BRAND}</span>
      </div>}
    </AbsoluteFill>
  );

const Pill:React.FC<{children:React.ReactNode}> = ({children}) =>
  <div style={{alignSelf:'flex-start',borderRadius:999,padding:'13px 23px',
    background:t.blueLight,color:t.blue,fontSize:25,fontWeight:800}}>{children}</div>;

const Surface:React.FC<{children:React.ReactNode;style?:React.CSSProperties}> = ({children,style}) =>
  <div style={{background:t.white,border:`2px solid ${t.border}`,borderRadius:30,
    boxShadow:'0 20px 65px rgba(17,24,39,0.035)',...style}}>{children}</div>;

const ShakeButton:React.FC<{isTrue:boolean;frame:number}> = ({isTrue,frame}) => {
  const begin=73;
  const active=frame>=begin && frame<165;
  // A short shake every ~0.8s attracts a vote without implying that a video button is clickable.
  const beat=(frame-begin)%27;
  const envelope=active&&beat<14? Math.sin(Math.PI*beat/14):0;
  const x=active?Math.sin(frame*2.12)*6*envelope:0;
  const tilt=active?Math.sin(frame*1.8)*1.35*envelope:0;
  const scale=active?1+0.027*envelope:1;
  return <div style={{flex:1,minHeight:156,borderRadius:24,
    background:isTrue?t.trueBackground:t.falseBackground,
    color:isTrue?t.trueText:t.falseText,
    border:`3px solid ${isTrue?t.trueBorder:t.falseBorder}`,
    display:'flex',alignItems:'center',justifyContent:'center',gap:20,
    fontWeight:850,fontSize:49,letterSpacing:0.4,
    boxShadow:'0 12px 24px rgba(17,24,39,0.04)',
    transform:`translateX(${x}px) rotate(${tilt}deg) scale(${scale})`}}>
    <div style={{width:51,height:51,border:`4px solid currentColor`,borderRadius:999,
      fontSize:32,lineHeight:1,display:'flex',alignItems:'center',justifyContent:'center'}}>
      {isTrue?'✓':'×'}
    </div>
    {isTrue?'VERO':'FALSO'}
  </div>;
};

/** ~7 seconds. The actual answer is intentionally NEVER displayed in the video. */
export const QuizDaily:React.FC<QuizProps> = ({number,category,question,imageUrl,revealMode='comments'}) => {
  const frame=useCurrentFrame();
  const {fps}=useVideoConfig();
  const intro=spring({frame,fps,config:{damping:21,stiffness:170}});
  const qSize=question.length>160?39:question.length>130?44:question.length>94?49:58;
  const cta=revealMode==='comments'?'Soluzione nel commento fissato':'Risposta sul sito: quizpatenteitaliana.it';
  const smallImage=!!imageUrl;
  return <Page number={number}>
    <div style={{marginTop:64,opacity:intro,
      transform:`translateY(${(1-intro)*32}px)`}}>
      <div style={{fontSize:31,letterSpacing:2.4,fontWeight:850,color:t.blue}}>QUIZ DEL GIORNO</div>
      <div style={{fontSize:106,letterSpacing:-4.5,lineHeight:1.07,fontWeight:850,marginTop:21}}>Vero o falso?</div>
    </div>
    <div style={{marginTop:46,opacity:easeIn(frame,4)}}><Pill>{category}</Pill></div>
    <div style={{opacity:easeIn(frame,5),transform:`translateY(${(1-easeIn(frame,5))*18}px)`}}>
      <Surface style={{marginTop:27,padding:47,height:smallImage?650:565,
        display:'flex',flexDirection:'column',justifyContent:'center',gap:20}}>
        {imageUrl&&<Img src={imageUrl} style={{maxWidth:'100%',height:250,objectFit:'contain'}}/>}
        <div style={{fontSize:qSize,fontWeight:720,letterSpacing:-0.9,lineHeight:1.25,
          overflowWrap:'anywhere'}}>{question}</div>
      </Surface>
    </div>
    <div style={{display:'flex',gap:22,marginTop:35,opacity:easeIn(frame,16)}}>
      <ShakeButton isTrue frame={frame}/>
      <ShakeButton isTrue={false} frame={frame}/>
    </div>
    <div style={{textAlign:'center',marginTop:51,opacity:easeIn(frame,72),
      fontSize:36,color:t.muted,fontWeight:680}}>Tu cosa risponderesti?</div>
    <div style={{position:'absolute',left:76,right:76,bottom:206,
      opacity:easeIn(frame,113),transform:`translateY(${(1-easeIn(frame,113))*22}px)`}}>
      <div style={{background:t.blue,borderRadius:26,color:t.white,padding:'30px 30px',
        fontSize:37,fontWeight:830,textAlign:'center'}}>Scrivi VERO o FALSO nei commenti ↓</div>
      <div style={{fontSize:26,color:t.muted,fontWeight:650,textAlign:'center',marginTop:17}}>{cta}</div>
    </div>
  </Page>;
};

const Dots:React.FC<{frame:number}>=({frame})=><div style={{display:'flex',alignItems:'center',gap:13}}>
  {[0,1,2].map(i=><div key={i} style={{width:17,height:17,borderRadius:99,
    background:t.blue,opacity:0.32+0.68*Math.max(0,Math.sin(frame*0.21+i*1.8))}}/>)}
</div>;

/** This is a staged explanatory animation, not telemetry of the live RAG pipeline. */
const Stage:React.FC<{frame:number}>=({frame})=>{
  const stages=[
    {at:94,text:'Analizzo la domanda'},
    {at:139,text:'Cerco nel manuale della patente'},
    {at:187,text:'Preparo una spiegazione chiara'},
  ];
  let i=0;
  if(frame>=stages[2].at)i=2;
  else if(frame>=stages[1].at)i=1;
  const active=stages[i];
  return <div style={{display:'flex',alignItems:'center',gap:20,fontWeight:720,fontSize:30,color:t.blue}}>
    <Dots frame={frame}/>
    <span key={i} style={{opacity:easeIn(frame,active.at,12)}}>{active.text}</span>
  </div>;
};

const ChatMessage:React.FC<{speaker:'user'|'ai';children:React.ReactNode;style?:React.CSSProperties}> =
 ({speaker,children,style}) => <div style={{padding:'30px 35px',fontSize:38,lineHeight:1.32,
   maxWidth:'86%',fontWeight:520,borderRadius:25,alignSelf:speaker==='user'?'flex-end':'flex-start',
   background:speaker==='user'?t.blue:t.white,
   color:speaker==='user'?t.white:t.ink,
   border:speaker==='ai' ?`2px solid ${t.border}`:'none',...style}}>{children}</div>;

export const ChatAI:React.FC<ChatProps> = ({headline,question,answer,cta='Scopri il tutor AI per la patente'})=>{
  const f=useCurrentFrame();
  const answerSize=answer.length>190?28:answer.length>125?31:36;
  return <Page label="TUTOR AI">
    <div style={{marginTop:72,opacity:easeIn(f,0)}}>
      <div style={{fontSize:33,fontWeight:800,color:t.blue,letterSpacing:2.4}}>NON UNA CHAT GENERICA</div>
      <div style={{fontSize:77,fontWeight:850,lineHeight:1.11,letterSpacing:-2.7,marginTop:18}}>{headline}</div>
      <div style={{fontSize:32,color:t.muted,marginTop:22,lineHeight:1.4}}>Un tutor AI specializzato per la patente, con il manuale come riferimento.</div>
    </div>
    <Surface style={{marginTop:66,height:845,padding:29,background:'#F1F5F9',overflow:'hidden'}}>
      <div style={{background:t.white,border:`2px solid ${t.border}`,borderRadius:21,
        display:'flex',alignItems:'center',padding:'20px 26px',gap:17}}>
        <div style={{width:55,height:55,background:t.blueLight,color:t.blue,borderRadius:15,
          display:'flex',alignItems:'center',justifyContent:'center',fontSize:33,fontWeight:900}}>✦</div>
        <div>
          <div style={{fontSize:29,fontWeight:830}}>Tutor AI · Patente B</div>
          <div style={{fontSize:24,color:t.muted}}>Spiegazioni basate sul manuale</div>
        </div>
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:28,padding:'41px 7px'}}>
        <ChatMessage speaker="user" style={{opacity:easeIn(f,35),
          transform:`translateY(${(1-easeIn(f,35))*25}px)`}}>{question}</ChatMessage>
        {f>=94&&f<237&&<div style={{background:t.white,border:`2px solid ${t.border}`,
          alignSelf:'flex-start',borderRadius:22,padding:'27px 31px',minWidth:480,
          opacity:easeIn(f,94),display:'flex',flexDirection:'column',gap:18}}>
          <Stage frame={f}/>
        </div>}
        {f>=237&&<ChatMessage speaker="ai" style={{opacity:easeIn(f,237,20),
          transform:`translateY(${(1-easeIn(f,237,20))*20}px)`,fontSize:answerSize}}>{answer}</ChatMessage>}
      </div>
    </Surface>
    <div style={{marginTop:48,opacity:easeIn(f,383)}}>
      <div style={{fontSize:31,fontWeight:700,color:t.muted,textAlign:'center',marginBottom:27}}>
        Sbagliare un quiz è l'inizio di una spiegazione.
      </div>
      <div style={{background:t.blue,borderRadius:25,color:t.white,padding:'30px 34px',
        textAlign:'center',fontSize:36,fontWeight:800}}>{cta}</div>
    </div>
  </Page>;
};

const Orb:React.FC<{frame:number;amplitude:number}>=({frame,amplitude})=>{
  const breath=(Math.sin(frame*0.064)+1)/2;
  const volume=Math.min(1,Math.max(0,amplitude));
  const scale=1+0.018*breath+0.12*volume;
  const spin=frame*0.17;
  return <div style={{position:'relative',width:700,height:700,
    display:'flex',alignItems:'center',justifyContent:'center',transform:`scale(${scale})`}}>
    <div style={{position:'absolute',inset:24,borderRadius:'50%',border:`3px solid ${t.blue}25`,
      transform:`scale(${1+volume*0.05})`}}/>
    <div style={{position:'absolute',inset:68,borderRadius:'50%',
      boxShadow:`0 40px 100px rgba(37,99,235,${0.08+volume*0.13}), 0 0 110px rgba(10,126,164,0.08)`,
      background:`radial-gradient(circle at ${40+Math.sin(spin*Math.PI/180)*12}% ${35+Math.cos(spin*Math.PI/180)*9}%, #C6EBF9 0%, #70B8E7 25%, #3577D1 57%, #183F91 88%)`}}/>
    <div style={{position:'absolute',inset:120,borderRadius:'50%',
      background:'radial-gradient(circle at 27% 21%, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.15) 19%, rgba(255,255,255,0) 50%)',
      filter:'blur(15px)',opacity:.7}}/>
    <div style={{position:'absolute',inset:105,borderRadius:'50%',
      border:'1px solid rgba(255,255,255,.25)',filter:'blur(.5px)',
      transform:`rotate(${spin}deg)`}}/>
  </div>;
};

// Hooks run inside a component which mounts only when audioUrl is supplied.
const AudioReactiveOrb:React.FC<{src:string}>=({src})=>{
  const frame=useCurrentFrame();
  const {fps}=useVideoConfig();
  const audioData=useAudioData(src);
  const frequencies=audioData?visualizeAudio({audioData,fps,frame,numberOfSamples:32}):[];
  const amp=frequencies.length ?
    Math.min(1,frequencies.slice(0,16).reduce((a,v)=>a+v,0)/16 * 3.5) : 0;
  return <><Orb frame={frame} amplitude={amp}/><Audio src={src}/></>;
};

export const VoiceAI:React.FC<VoiceProps> = ({headline,audioUrl})=>{
  const f=useCurrentFrame();
  return <Page footer={false}>
    <div style={{position:'absolute',top:340,left:72,right:72,textAlign:'center',
      fontSize:89,fontWeight:850,letterSpacing:-3.1,lineHeight:1.09,
      opacity:easeIn(f,4),transform:`translateY(${(1-easeIn(f,4))*20}px)`}}>{headline}</div>
    <div style={{position:'absolute',left:0,right:0,top:665,
      display:'flex',justifyContent:'center',alignItems:'center',height:755}}>
      {audioUrl?<AudioReactiveOrb src={audioUrl}/>:<Orb frame={f} amplitude={0}/>}
    </div>
    <div style={{position:'absolute',bottom:168,left:0,right:0,textAlign:'center',
      fontWeight:800,fontSize:35,color:t.blue,letterSpacing:.3}}>{BRAND}</div>
  </Page>;
};
