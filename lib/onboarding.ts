import { supabase } from './supabase';
import { storage } from './storage';
export type TutorialState = 'in_progress' | 'skipped' | 'completed';
const key = (uid: string) => '@onboarding/1/' + uid;
async function save(state: TutorialState, step: number) {
  const { error } = await supabase.rpc('save_my_onboarding', { new_state: state, new_step: step });
  if (error) throw error;
}
export async function checkpoint(uid: string, state: TutorialState, step: number) {
  if (state !== 'in_progress') await storage.set(key(uid), JSON.stringify({ state, step }));
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== uid) return;
  await save(state, step);
  if (state !== 'in_progress') await storage.delete(key(uid));
}
export async function nextTutorialStep(uid: string) {
  const pending = await storage.get(key(uid));
  if (pending) {
    const { state, step } = JSON.parse(pending);
    await checkpoint(uid, state, step).catch(() => {});
    return null;
  }
  const { data, error } = await supabase.rpc('my_onboarding');
  return !error && data?.eligible ? Number(data.step) : null;
}
