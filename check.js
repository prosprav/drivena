// Self-check of scenarios.json: run `node check.js` after editing scenarios.
const assert = require('assert');
const list = require('./scenarios.json');
for (const s of list) {
  assert(s.steps[s.start], `${s.id}: no start step`);
  const said = Object.values(s.steps).flatMap(st => st.say).join('\n');
  for (const [id, st] of Object.entries(s.steps))
    for (const c of st.choices) {
      assert(c.go ? s.steps[c.go] : s.ends[c.end], `${s.id}/${id}: broken choice "${c.text}"`);
    }
  assert(s.ends.win, `${s.id}: no "win" ending`);
  for (const f of s.flags) assert(said.includes(f.phrase), `${s.id}: flag phrase not found: "${f.phrase}"`);
}
console.log(`OK: ${list.length} scenarios`);
