const origins = ['home_category', 'study_category', 'profile', 'chat'] as const;
const plans = ['monthly', 'six_month_pass'] as const;
const tutorial = { entry_point: ['first_run', 'profile_replay'] } as const;
const article_id = ['stop','study_spanish','rain_distance','review_errors'] as const;
const language = ['it','es'] as const;
export const fields = {
  content_viewed: {article_id,language,source:['campaign','search_referral','external_referral','direct_unknown'],campaign:['school','social','search','other','unknown']},
  content_cta_clicked: {article_id,language,destination:['landing','signup']},
  landing_viewed: { campaign: ['school', 'social', 'search', 'other', 'unknown'] },
  landing_action: { action: ['signup_click', 'quiz_answered', 'ai_opened'] },
  signup_started: {},
  signup_accepted: {},
  first_login: {},
  tutorial_started: tutorial,
  tutorial_completed: tutorial,
  tutorial_skipped: tutorial,
  tutorial_step_viewed: { ...tutorial, step: ['1', '2', '3', '4'] },
  practice_started: {},
  practice_completed: {},
  exam_started: {},
  exam_completed: {},
  feature_opened: { feature: ['study', 'review', 'statistics', 'chat'] },
  premium_cta_viewed: { entry_point: origins },
  premium_cta_clicked: { entry_point: origins },
  paywall_viewed: { entry_point: origins },
  checkout_created: { plan: plans, entry_point: origins },
  purchase_confirmed: { plan: plans, kind: ['first', 'renewal'], entry_point: origins },
  operation_result: {
    operation: ['auth', 'image', 'submit', 'chat', 'live', 'explain', 'checkout', 'webhook', 'render'],
    result: ['success', 'failure', 'cancel', 'declined'],
    latency: ['lt1s', 'lt5s', 'gte5s', 'unknown'],
    code: [
      'ok',
      'network',
      'unexpected',
      'unauthorized',
      'rate_limit',
      'provider',
      'invalid',
      'cancel',
      'declined',
    ],
  },
} as const;
export type EventName = keyof typeof fields;
export type Properties<K extends EventName> = {
  [P in keyof (typeof fields)[K]]: (typeof fields)[K][P] extends readonly (infer V)[] ? V : never;
};
export function validProperties(name: string, value: unknown): boolean {
  if (!Object.hasOwn(fields, name) || !value || typeof value !== 'object' || Array.isArray(value))
    return false;
  const schema = fields[name as EventName] as Record<string, readonly string[]>;
  const entries = Object.entries(value);
  return (
    entries.length === Object.keys(schema).length &&
    entries.every(([key, val]) => Object.hasOwn(schema, key) && schema[key].includes(val))
  );
}
