import {authenticated,command,origins,price,returnBase,stripe,syncOrder} from '../_shared/stripe.ts';
import {observe} from '../_shared/observe.ts';
Deno.serve(observe('checkout',authenticated(async(req,uid)=>{
 const {plan,origin}=await req.json();
 if(!['monthly','six_month_pass'].includes(plan)||!origins.includes(origin))throw Error('invalid');
 const api=stripe();
 for(let attempt=0;attempt<2;attempt++){
   const order=await command('open',uid,{plan,origin});
   let customer=order.customer;
   if(!customer){const c=await api.customers.create({metadata:{account:uid}},{idempotencyKey:'buyer-'+uid});
     customer=(await command('customer',uid,{customer:c.id})).customer!;}
   // Create using the stored plan even on retry after a lost response.
   const base=returnBase(req);
   const session=order.session_id?await api.checkout.sessions.retrieve(order.session_id):
     await api.checkout.sessions.create({customer,client_reference_id:uid,metadata:{order:order.id},
       line_items:[{price:price(order.plan),quantity:1}],mode:order.plan==='monthly'?'subscription':'payment',
       ...(order.plan==='monthly'?{subscription_data:{metadata:{order:order.id}}}:{payment_intent_data:{metadata:{order:order.id}}}),
       success_url:base+'/premiumReturn',cancel_url:base+'/premiumReturn?cancel=1'},
       {idempotencyKey:'checkout-'+order.id});
   await command('session',uid,{order:order.id,session:session.id});
   if(session.status==='complete'){await syncOrder(uid,{...order,session_id:session.id,customer},'return:'+session.id);throw Error('pending');}
   if(session.status==='expired'||order.plan!==plan){
     if(session.status==='open')await api.checkout.sessions.expire(session.id);
     await command('expire',uid,{order:order.id});continue;
   }
   if(!session.url)throw Error('pending');
   return {url:session.url};
 }
 throw Error('pending');
})));
