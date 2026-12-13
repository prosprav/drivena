// Self-check of scenarios.json: run `node check.js` after editing scenarios.
const assert = require('assert');
const list = require('./scenarios.json');
const LANGS = ['ru', 'kk'];
const tr = (x, l) => typeof x === 'string' ? x : x[l];
for (const s of list) {
  assert(s.steps[s.start], `${s.id}: no start step`);
  assert(s.ends.win, `${s.id}: no "win" ending`);
  for (const l of LANGS) {
    assert(s.badge && s.badge.icon, `${s.id}: no badge`);
    const all = [s.title, s.from, s.badge.name, ...Object.values(s.ends), ...s.flags.flatMap(f => [f.phrase, f.why]),
      ...Object.values(s.steps).flatMap(st => [...st.say, ...st.choices.map(c => c.text)])];
    for (const x of all) assert(tr(x, l), `${s.id}: missing "${l}" text for ${JSON.stringify(x)}`);
    const said = Object.values(s.steps).flatMap(st => st.say.map(x => tr(x, l))).join('\n');
    for (const f of s.flags) assert(said.includes(tr(f.phrase, l)), `${s.id}/${l}: flag phrase not found: "${tr(f.phrase, l)}"`);
  }
  for (const [id, st] of Object.entries(s.steps))
    for (const c of st.choices) assert(c.go ? s.steps[c.go] : s.ends[c.end], `${s.id}/${id}: broken choice`);
}
console.log(`OK: ${list.length} scenarios, ${LANGS.join('+')}`);
