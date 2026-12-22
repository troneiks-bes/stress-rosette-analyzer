const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('../js/validation-cases.js');

for (const testCase of [...V.stress, ...V.rosette]) {
  test(`${testCase.id} matches the hand calculation: ${testCase.title}`, () => {
    for (const row of V.compareCase(testCase)) {
      assert.ok(row.pass, `${row.key}: hand ${row.expected}, app ${row.computed}`);
    }
  });
}
