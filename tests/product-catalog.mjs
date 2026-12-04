import assert from 'node:assert/strict';
import {validProperties} from '../supabase/functions/_shared/eventCatalog.ts';
for(const [name,props,ok] of [
 ['landing_viewed',{campaign:'other'},true],['signup_started',{},true],
 ['tutorial_step_viewed',{step:'2',entry_point:'first_run'},true],['purchase_confirmed',{plan:'monthly',entry_point:'profile',kind:'renewal'},true],
 ['operation_result',{operation:'auth',result:'failure',latency:'lt1s',code:'network'},true],
 ['landing_action',{action:'ai_opened'},true],['landing_action',{action:'free text'},false],
 ['landing_action',{action:'quiz_answered',answer:'true'},false],
 ['unknown',{},false],['__proto__',{},false],['landing_viewed',{campaign:'https://example.com?mail=x'},false],
 ['signup_accepted',{email:'sentinel@localhost'},false],['paywall_viewed',{},false],['feature_opened',null,false]
])assert.equal(validProperties(name,props),ok,name);
console.log('PASS product event catalogue');
