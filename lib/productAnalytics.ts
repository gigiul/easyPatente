import { randomUUID } from 'expo-crypto';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from './supabase';
import { storage } from './storage';
import type { EventName, Properties } from '../supabase/functions/_shared/eventCatalog';

type Choice = 'accepted' | 'refused';
type Saved = { choice: Choice; account: string | null; token?: string; expires?: number; pending?: boolean };
type Item = { id: string; name: EventName; properties: object; platform: string; release: string };
const key = '@product-consent-v1';
export const productAvailable = process.env.EXPO_PUBLIC_PRODUCT_ANALYTICS === 'true' ||
  Constants.expoConfig?.extra?.productAnalyticsEnabled === true;
let saved: Saved | null = null,
  ready = false,
  initialized = false,
  epoch = 0;
let queue: Item[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let serial: Promise<unknown> = Promise.resolve();
const watchers = new Set<() => void>();
export const subscribeChoice = (fn: () => void) => {
  watchers.add(fn);
  return () => {
    watchers.delete(fn);
  };
};
export const canTrack = () => ready && productAvailable;
export const currentChoice = () => saved?.choice ?? null;
export const consentInitialized = () => initialized;
function changed() {
  watchers.forEach((fn) => fn());
}
function exclusive<T>(fn: () => Promise<T>) {
  const next = serial.then(fn, fn);
  serial = next.catch(() => {});
  return next;
}
function halt() {
  ready = false;
  epoch++;
  queue = [];
  clearTimeout(timer);
  timer = undefined;
}
async function remember(value: Saved | null) {
  saved = value;
  changed();
  if (value) await storage.set(key, JSON.stringify(value));
  else await storage.delete(key);
}
async function call(action: string, token?: string, batch?: Item[]) {
  const { data, error } = await supabase.functions.invoke('product-events', {
    body: { v: 1, action, token, batch },
  });
  if (error) throw error;
  return data as { allowed?: boolean; token?: string };
}
async function revoke(account: string | null, credential?: Saved | null) {
  if (account) {
    const { error } = await supabase.rpc('refuse_my_product_metrics', {
      visitor_token: credential?.token ?? null,
    });
    if (error) throw error;
  } else if (credential?.token) await call('revoke', credential.token);
}
export function campaignAtEntry() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('utm_source');
  if (!raw) return null;
  return raw === 'school' || raw === 'search' || raw === 'social' ? raw : 'other';
}
export function syncProduct(account: string | null) {
  initialized = false;
  halt();
  changed();
  const revision = epoch;
  return exclusive(async () => {
    const raw = await storage.get(key);
    saved = raw ? JSON.parse(raw) : null;
    changed();
    if (saved?.account && saved.account !== account) {
      if (saved.pending) await storage.set(key + '/revoke/' + saved.account, '1');
      await remember(null);
    }
    const outstanding = account && (await storage.get(key + '/revoke/' + account));
    if (outstanding || saved?.pending || (account && saved?.choice === 'refused' && !saved.account)) {
      await revoke(account, saved);
      if (account) await storage.delete(key + '/revoke/' + account);
      await remember({ choice: 'refused', account });
      return;
    }
    if (!productAvailable || saved?.choice === 'refused') return;
    if (account) {
      const { data: remote, error } = await supabase.rpc('my_product_preference');
      if (error) throw error;
      if (remote === false) {
        if (saved?.token && !saved.account) await call('revoke', saved.token);
        await remember({ choice: 'refused', account });
        return;
      }
      if (!saved && remote !== true) return;
      if (saved?.account !== account || !saved.expires || saved.expires < Date.now()) {
        const link = saved?.token && !saved.account && (saved.expires ?? 0) > Date.now();
        const response = await call(link ? 'link' : 'accept', link ? saved?.token : undefined);
        if (!response.token) {
          await remember({ choice: 'refused', account });
          return;
        }
        await remember({
          choice: 'accepted',
          account,
          token: response.token,
          expires: Date.now() + 7 * 86400000,
        });
      }
    } else if (saved?.choice === 'accepted' && (saved.expires ?? 0) <= Date.now()) {
      await call('revoke', saved.token);
      await remember(null);
      return;
    }
    ready = revision === epoch && !!saved?.token;
    changed();
  }).catch(() => {
    ready = false;
  }).finally(() => {
    if (revision === epoch) { initialized = true; changed(); }
  });
}
export function chooseProduct(yes: boolean) {
  halt();
  const revision = epoch;
  return exclusive(async () => {
    const { data } = await supabase.auth.getSession();
    const account = data.session?.user.id ?? null;
    if (!yes) {
      const token = saved?.token;
      const remote = !!token || !!account;
      await remember({ choice: 'refused', account, token, pending: remote });
      if (remote) {
        await revoke(account, saved);
        await remember({ choice: 'refused', account });
      }
      return;
    }
    const response = await call('accept', saved?.token);
    if (!response.token) throw Error('consent');
    await remember({
      choice: 'accepted',
      account,
      token: response.token,
      expires: Date.now() + 7 * 86400000,
    });
    if (revision !== epoch) return;
    ready = true;
    changed();
  });
}
async function flush() {
  timer = undefined;
  const token = saved?.token;
  if (!ready || !token) return;
  const batch = queue.splice(0, 20),
    generation = epoch;
  if (batch.length) {
    try {
      await call('batch', token, batch);
    } catch {
      if (generation === epoch && ready) await call('batch', token, batch).catch(() => {});
    }
  }
  if (queue.length && !timer) timer = setTimeout(flush, 250);
}
export function track<K extends EventName>(name: K, properties: Properties<K>, id?: string) {
  if (!ready || !productAvailable || queue.length >= 50) return;
  queue.push({
    id: id ?? randomUUID(),
    name,
    properties,
    platform: Platform.OS,
    release: Constants.expoConfig?.version ?? '0.0.0',
  });
  if (!timer) timer = setTimeout(flush, 250);
}
type Operation = Properties<'operation_result'>['operation'];
type ErrorCode = Properties<'operation_result'>['code'];
export async function observeRequest<T extends { error: unknown; status?: number }>(
  operation: Operation,
  run: () => PromiseLike<T>,
): Promise<T> {
  const started = Date.now();
  try {
    const result = await run();
    const status = result.status ?? (result.error as { status?: number } | null)?.status;
    const code: ErrorCode =
      status === 401 || status === 403
        ? 'unauthorized'
        : status === 429
          ? 'rate_limit'
          : status === 0
            ? 'network'
            : status && status >= 500
              ? 'provider'
              : status && status >= 400
                ? 'invalid'
                : 'unexpected';
    reportOperation(operation, !result.error, started, code);
    return result;
  } catch (error) {
    reportOperation(operation, false, started, error instanceof TypeError ? 'network' : 'unexpected');
    throw error;
  }
}
export function reportOperation(
  operation: Operation,
  success: boolean,
  started?: number,
  failure: ErrorCode = 'unexpected',
) {
  const elapsed = started === undefined ? undefined : Date.now() - started;
  track('operation_result', {
    operation,
    result: success ? 'success' : 'failure',
    code: success ? 'ok' : failure,
    latency: elapsed === undefined ? 'unknown' : elapsed < 1000 ? 'lt1s' : elapsed < 5000 ? 'lt5s' : 'gte5s',
  });
}
