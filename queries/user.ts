import { clearQuizDrafts } from '@/lib/quizDraft';
import { storage } from '../lib/storage';
import { supabase } from '../lib/supabase';
import { useUserProfileStore } from '../store/user';


export async function fetchUserProfile(userId?: string) {
  if (!userId) {
    const sessionStr = await storage.get('@auth_session');  
    if (!sessionStr) return null;
    const session = JSON.parse(sessionStr);
    userId = session?.user?.id || session?.id;
  }
  
  if (!userId) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
    
  if (error) throw error;
  if (data) {
    useUserProfileStore.getState().setProfile(data);
    return data;
  }
  return null;
}

export async function updateUserLanguage(languageId: string | null, type: 'primary' | 'secondary') {
  const profile = useUserProfileStore.getState().user;
  if (!profile) throw new Error('User profile not found');

  const { data, error } = await supabase
    .from('profiles')
    .update({ [`lang_${type}`]: languageId })
    .eq('id', profile.id)
    .select('*')
    .single();

  if (error) throw error;
  if (data) {
    useUserProfileStore.getState().setProfile(data);
    return data;
  }
  return null;
}

/** Swap support: persists both languages in a single update. */
export async function updateUserLanguages(primary: string | null, secondary: string | null) {
  const profile = useUserProfileStore.getState().user;
  if (!profile) throw new Error('User profile not found');

  const { data, error } = await supabase
    .from('profiles')
    .update({ lang_primary: primary, lang_secondary: secondary })
    .eq('id', profile.id)
    .select('*')
    .single();

  if (error) throw error;
  if (data) {
    useUserProfileStore.getState().setProfile(data);
    return data;
  }
  return null;
}

export async function deleteUserAccount() {
  const userId = useUserProfileStore.getState().user?.id;
  let {error}=await supabase.rpc('delete_user_account');
  if(error?.message.includes('billing_deletion_required')){
    const prepared=await supabase.functions.invoke('billing-delete',{body:{}});
    if(prepared.error)throw prepared.error;
    ({error}=await supabase.rpc('delete_user_account'));
  }
  if(error)throw error;
  if (userId) await clearQuizDrafts(userId);
}
