import {authenticated,command,stripe,type Order} from '../_shared/stripe.ts';
Deno.serve(authenticated(async(_req,uid)=>{
 const orders=await command<Order[]>('deleting',uid);
 if(orders.length){
   const api=stripe();
   for(const o of orders){
     if(!o.session_id && o.state==='pending')throw Error('pending');
     if(!o.session_id)continue;
     const s=await api.checkout.sessions.retrieve(o.session_id);
     if(s.status==='open')await api.checkout.sessions.expire(s.id);
     if(s.status==='complete' && s.payment_status==='unpaid')throw Error('pending');
     if(typeof s.subscription==='string'){
       const sub=await api.subscriptions.retrieve(s.subscription);
       if(!['canceled','incomplete_expired'].includes(sub.status))await api.subscriptions.cancel(sub.id);
     }
   }
 }
 await command('deletion_ready',uid);return {ready:true};
}));
