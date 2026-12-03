import {useEffect,useState} from 'react';
import {Platform,ScrollView} from 'react-native';
import {supabase} from '@/lib/supabase';
import {ThemedText} from '@/components/ThemedText';
import {ThemedButton} from '@/components/ThemedButton';
type Report={enabled:boolean;latest:string|null;metrics:{section:string;key:string;n:number}[]};
export default function ProductDashboard(){
 const [ops,setOps]=useState<{operation:string;total:number;failed:number;percent_failed:number}[]>([]);
 const [days,setDays]=useState(7),[report,setReport]=useState<Report|null>(null),[error,setError]=useState(false);
 useEffect(()=>{let active=true;setReport(null);setError(false);
 setOps([]);
 if(Platform.OS==='web') void supabase.rpc('product_ops_report',{days}).then(({data})=>{if(active)setOps(data??[]);});
 if(Platform.OS==='web') void supabase.rpc('product_dashboard',{days}).then(({data,error})=>{if(active){setReport(data);setError(!!error);}});
 return ()=>{active=false;};},[days]);
 if(Platform.OS!=='web'||error)return <ThemedText>Dashboard non disponibile</ThemedText>;
 return <ScrollView contentContainerStyle={{padding:20,gap:12}}><ThemedText type="title">Metriche prodotto</ThemedText>
 <ThemedButton title={days===7?'Mostra 28 giorni':'Mostra 7 giorni'} onPress={()=>setDays(days===7?28:7)}/>
 <ThemedText>Utenti consenzienti · {days} giorni · {report?.latest??'—'}</ThemedText>
 {report&&!report.enabled&&<ThemedText>Raccolta disattivata</ThemedText>}
 {ops.map(o=><ThemedText key={o.operation}>{o.operation} · {o.failed}/{o.total} ({o.percent_failed}%)</ThemedText>)}
 {['acquisition','usage','retention','conversion','reliability'].map(section=>{
 const rows=report?.metrics.filter(row=>row.section===section)??[];
 return <ThemedText key={section}>{section}{'\n'}{rows.length?rows.map(r=>r.key+' · '+r.n).join('\n'):'Dati insufficienti'}</ThemedText>;})}</ScrollView>;
}
