const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const path = require('node:path');
const mod = {exports:{}};
const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../lib/onboardingLanguages.ts'), 'utf8'), {
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},
}).outputText;
vm.runInNewContext(`(function(exports){${source}\n})`, {})(mod.exports);
const {onboardingLanguages: choices, onboardingSecondary: secondary} = mod.exports;
const languages = [
  {code:'bn',is_active:true}, {code:'it',is_active:true},
  {code:'es',is_active:true}, {code:'fr',is_active:false},
];
const plain = value => JSON.parse(JSON.stringify(value));
for (const language of ['es','bn']) {
  const site = {languages:['it',language]};
  assert.deepEqual(plain(choices(languages,site).map(l => l.code)), ['it',language]);
  assert.equal(secondary(language,languages,site),'it');
  assert.equal(secondary('it',languages,site),language);
  assert.throws(() => secondary(language === 'es' ? 'bn' : 'es',languages,site));
}
assert.deepEqual(plain(choices(languages,null).map(l => l.code)), ['it','bn','es']);
assert.equal(secondary('es',languages,null),'it');
assert.equal(secondary('bn',languages,null),'it');
assert.equal(secondary('it',languages,null),null,'Italian does not silently select an arbitrary support language');
assert.equal(secondary('it',languages,null,'es'),'es');
assert.equal(secondary('it',languages,null,'fr'),null,'inactive support languages are rejected');
assert.equal(secondary('it',languages,null,'it'),null,'primary and support must differ');
assert.throws(() => secondary('fr',languages,null));
assert.equal(secondary('it',[{code:'it',is_active:true}],null),null);
console.log('PASS onboarding language pairs: ES, BN, generic, inactive languages and distinct preferences');
