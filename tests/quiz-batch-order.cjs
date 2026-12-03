const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

let response = [];
const drafts = new Map();
const supabase = { from() {
  const query = {
    select() { return query; }, eq() { return query; },
    order() { return Promise.resolve({ data: response, error: null }); },
  };
  return query;
} };
const modules = new Map();
function load(file) {
  if (modules.has(file)) return modules.get(file).exports;
  const mod = { exports: {} }; modules.set(file, mod);
  const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const req = id => {
    if (id === '@/lib/supabase') return { supabase };
    if (id === '@/lib/quizDraft') return { readQuizDraft: async (_user, id) => drafts.get(id) ?? null };
    if (id.startsWith('@/')) return load(id.slice(2) + '.ts');
    return require(id);
  };
  vm.runInNewContext(`(function(require,module,exports){${source}\n})`, { console })(req, mod, mod.exports);
  return mod.exports;
}
const plain = value => JSON.parse(JSON.stringify(value));
const { sortQuizBatches } = load('lib/quizBatchOrder.ts');
const queries = load('queries/quizBatches.ts');
const batch = n => ({
  id: `batch-${n}`, title: `QB_VEHICLES_${n}`, batch_type: 'module', is_random: false,
  created_at: '2026-09-24T21:24:38.915322+00:00',
  user_quiz_progress: [{ completed: false, learning_revision: 4, answers: { [`remote-${n}`]: true }, current_question: 1 }],
  quiz_batch_questions: [{ question_id: `question-${n}`, questions: { id: `question-${n}`, is_correct: n % 2 === 0 } }],
});

(async () => {
  // Reproduce the actual PROD sequence, where module 8 was labelled module 1.
  response = [8, 1, 4, 7, 6, 2, 9, 10, 3, 5, 11].map(batch);
  const originalOrder = response.map(b => b.id);
  const fetchers = [
    () => queries.fetchQuizBatchesByCategory('category'),
    () => queries.fetchQuizBatchesWithProgress('category', 'user'),
  ];
  // Study mode may be a separate, uncommitted feature; cover it when present.
  if (typeof queries.fetchQuizBatchesWithQuestionCounts === 'function') {
    fetchers.push(() => queries.fetchQuizBatchesWithQuestionCounts('category'));
  }
  for (const fetch of fetchers) {
    const rows = await fetch();
    assert.deepEqual(plain(rows.map(b => b.id)), Array.from({ length: 11 }, (_, i) => `batch-${i + 1}`));
    assert.deepEqual(plain(rows.map(b => b.moduleIndex)), Array.from({ length: 11 }, (_, i) => i + 1));
  }
  assert.deepEqual(response.map(b => b.id), originalOrder, 'ordering does not mutate cached response arrays');
  for (let n = 1; n <= 11; n++) drafts.set(`batch-${n}`, {
    session: { revision: 4 }, answers: { [`draft-${n}`]: true }, current_question: n,
  });
  const withDrafts = await queries.fetchQuizBatchesWithProgress('category', 'user');
  for (const row of withDrafts) {
    const n = row.moduleIndex;
    assert.deepEqual(plain(row.progress.answers), { [`draft-${n}`]: true }, 'draft stays attached to the same batch ID');
    assert.equal(row.progress.current_question, n);
  }
  response = response.toReversed();
  assert.equal((await queries.fetchQuizBatchesByCategory('category'))[0].id, 'batch-1');
  assert.deepEqual(plain(sortQuizBatches([batch(10), batch(2), batch(1)]).map(b => b.id)), ['batch-1', 'batch-2', 'batch-10']);
  assert.deepEqual(plain(sortQuizBatches([])), []);
  console.log(`PASS: module identity and numbering stable across response orders, ${fetchers.length} query paths, progress and drafts preserved.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
