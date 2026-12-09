import {
  type DemoScenario,
  type Filters,
  type Metric,
  type Snapshot,
} from "./model";

/** Synthetic aggregates only. No account IDs, tracking subjects or real requests. */
export function demoSnapshot(
  filters: Filters,
  scenario: DemoScenario,
): Snapshot {
  const dayFactor = filters.days === 28 ? 3.4 : 1;
  const platformFactor = { all: 1, web: 0.72, android: 0.24, ios: 0.04 }[
    filters.platform
  ];
  const factor =
    dayFactor * platformFactor * (filters.release === "current" ? 0.72 : 1);
  const metrics: Metric[] = [];
  const add = (
    section: string,
    key: string,
    n: number,
    base: number | null = null,
  ) => {
    const count = Math.round(n * factor),
      denominator = base === null ? null : Math.round(base * factor);
    // Match the server's suppression behaviour; filtered low-volume cells stay absent.
    if (
      count >= 5 &&
      (denominator === null ||
        denominator === count ||
        denominator - count >= 5)
    )
      metrics.push({ section, key, n: count, base: denominator });
  };
  add("acquisition", "landing", 1240);
  add("acquisition", "signup_started", 496, 1240);
  add("acquisition", "signup_accepted", 372, 496);
  add("acquisition", "first_login", 335, 372);
  add("acquisition", "activation_7d", 126, 210);
  for (const [source, n] of Object.entries({
    search: 560,
    social: 380,
    school: 180,
    unknown: 150,
    other: 45,
  }))
    add("acquisition", "source/" + source, n);
  add("retention", "D1", 162, 280);
  add("retention", "D7", 88, 220);
  for (const [feature, n] of Object.entries({
    study: 284,
    review: 176,
    statistics: 142,
    chat: 96,
  }))
    add("usage", feature, n);
  for (const [action, n] of Object.entries({
    signup_click: 496,
    quiz_answered: 660,
    ai_opened: 360,
  }))
    add("landing", action, n);
  for (const [entry, counts] of Object.entries({
    first_run: [310, 232, 46],
    profile_replay: [54, 42, 8],
  })) {
    for (const [i, event] of [
      "tutorial_started",
      "tutorial_completed",
      "tutorial_skipped",
    ].entries())
      add("tutorial", `${event}/${entry}`, counts[i]);
  }
  for (const [origin, counts] of Object.entries({
    home_category: [320, 96, 42, 20],
    study_category: [180, 62, 30, 12],
    profile: [140, 48, 24, 10],
    chat: [100, 40, 20, 8],
  }))
    ["view", "click", "checkout", "paid"].forEach((key, index) =>
      add(
        "conversion",
        `${origin}/${key}`,
        counts[index],
        counts[Math.max(0, index - 1)],
      ),
    );
  add("conversion", "purchase_confirmed/monthly/first", 18);
  add("conversion", "purchase_confirmed/six_month_pass/first", 12);
  add("conversion", "purchase_confirmed/monthly/renewal", 10);
  for (const [operation, result, n] of [
    ["auth", "failure", 18],
    ["image", "failure", 22],
    ["submit", "failure", 6],
    ["chat", "failure", 14],
  ] as const)
    add("reliability", `${operation}/${result}/web/1.0.12`, n);
  for (const language of ['it','es']) {
    const p='stop/'+language+'/';
    add('content_activity',p+'view',240);add('content_activity',p+'click',120);
    for (const [key,n,base] of [['view',200,200],['click',100,200],['signup',60,100],['login',50,60],['practice',30,50]] as const) add('content',p+key,n,base);
    add('content_sources',p+'search_referral',120);add('content_sources',p+'direct_unknown',80);
  }
  const latest = new Date(
    Date.now() - (scenario === "stale" ? 72 * 3600000 : 12 * 60000),
  ).toISOString();
  const op = (
    operation: string,
    total: number,
    failed: number,
    lt1s: number,
    lt5s: number,
  ) => ({
    operation,
    total: Math.round(total * dayFactor),
    failed: Math.round(failed * dayFactor),
    percent_failed: (failed / total) * 100,
    lt1s: Math.round(lt1s * dayFactor),
    lt5s: Math.round(lt5s * dayFactor),
    gte5s: Math.round((total - lt1s - lt5s) * dayFactor),
    latest,
  });
  const scale = (n: number) => Math.round(n * dayFactor);
  return {
    report: {
      metrics: scenario === "sparse" ? [] : metrics,
      enabled: scenario !== "disabled",
      latest: scenario === "sparse" ? null : latest,
      quota_exhausted: false,
    },
    operations:
      scenario === "sparse"
        ? []
        : [
            op("chat", 1820, 24, 1210, 510),
            op("explain", 2460, 12, 2080, 350),
            op("live", 420, 18, 220, 162),
          ],
    dropoff:
      scenario === "sparse"
        ? []
        : [
            {
              step: "1",
              base: scale(250),
              skips: scale(30),
              abandoned: scale(20),
            },
            {
              step: "2",
              base: scale(200),
              skips: scale(15),
              abandoned: scale(15),
            },
            {
              step: "3",
              base: scale(170),
              skips: scale(10),
              abandoned: scale(20),
            },
            {
              step: "4",
              base: scale(140),
              skips: scale(5),
              abandoned: scale(10),
            },
          ],
    payments: scenario === "sparse" ? null : scale(40),
    partial: [],
    receivedAt: new Date().toISOString(),
  };
}
