const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeStress, transformStress, wrapAxisAngle } = require('../js/stress-core.js');

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} is not close to ${b}`);

// Repeatable pseudo-random numbers in [-200, 200].
let seed = 42;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 400 - 200;
};
const states = Array.from({ length: 200 }, () => ({ sx: random(), sy: random(), txy: random() }));

/** Independent method: rotate the stress tensor, σ' = Q σ Qᵀ (no double-angle formulas). */
function rotateTensor({ sx, sy, txy }, deg) {
  const t = (deg * Math.PI) / 180;
  const Q = [[Math.cos(t), Math.sin(t)], [-Math.sin(t), Math.cos(t)]];
  const S = [[sx, txy], [txy, sy]];
  const out = (i, j) =>
    Q[i][0] * (S[0][0] * Q[j][0] + S[0][1] * Q[j][1]) + Q[i][1] * (S[1][0] * Q[j][0] + S[1][1] * Q[j][1]);
  return { sx1: out(0, 0), sy1: out(1, 1), txy1: out(0, 1) };
}

test('transformation formulas agree with tensor rotation Qσ Qᵀ', () => {
  for (const s of states) {
    const angle = random();
    const a = transformStress(s, angle);
    const b = rotateTensor(s, angle);
    near(a.sx1, b.sx1, 1e-8);
    near(a.sy1, b.sy1, 1e-8);
    near(a.txy1, b.txy1, 1e-8);
  }
});

test('θ = 0° returns the inputs and θ = 90° swaps the normal stresses', () => {
  const s = { sx: 30, sy: -10, txy: 15 };
  const at0 = transformStress(s, 0);
  const at90 = transformStress(s, 90);
  near(at0.sx1, 30); near(at0.sy1, -10); near(at0.txy1, 15);
  near(at90.sx1, -10); near(at90.sy1, 30); near(at90.txy1, -15);
});

test('invariants σx′+σy′ and σx′σy′−τ² do not change with θ', () => {
  for (const s of states) {
    const p = transformStress(s, random());
    near(p.sx1 + p.sy1, s.sx + s.sy, 1e-8);
    near(p.sx1 * p.sy1 - p.txy1 ** 2, s.sx * s.sy - s.txy ** 2, 1e-6);
  }
});

test('on the principal planes τ = 0 and θp1 belongs to σ1', () => {
  for (const s of states) {
    const r = analyzeStress(s);
    const p1 = transformStress(s, r.thetaP1);
    const p2 = transformStress(s, r.thetaP2);
    near(p1.sx1, r.s1, 1e-8); near(p1.txy1, 0, 1e-8);
    near(p2.sx1, r.s2, 1e-8); near(p2.txy1, 0, 1e-8);
  }
});

test('on the maximum shear plane τ = +τmax and σ = average', () => {
  for (const s of states) {
    const r = analyzeStress(s);
    const p = transformStress(s, r.thetaS1);
    near(p.txy1, r.tauMax, 1e-8);
    near(p.sx1, r.avg, 1e-8);
    near(transformStress(s, r.thetaS2).txy1, -r.tauMax, 1e-8);
  }
});

test('absolute maximum shear includes σ3 = 0 (plane stress)', () => {
  near(analyzeStress({ sx: 100, sy: 40, txy: 0 }).tauAbsMax, 50);
  near(analyzeStress({ sx: -100, sy: -40, txy: 0 }).tauAbsMax, 50);
  near(analyzeStress({ sx: 100, sy: -40, txy: 0 }).tauAbsMax, 70);
});

test('a hydrostatic in-plane state has no unique principal direction', () => {
  const r = analyzeStress({ sx: 25, sy: 25, txy: 0 }, 10);
  assert.equal(r.isotropic, true);
  assert.equal(r.thetaP1, null);
  assert.equal(r.tauMax, 0);
});

test('axis angles are wrapped into (−90°, 90°]', () => {
  assert.equal(wrapAxisAngle(90), 90);
  assert.equal(wrapAxisAngle(-90), 90);
  assert.equal(wrapAxisAngle(135), -45);
  assert.equal(wrapAxisAngle(-135), 45);
  assert.equal(wrapAxisAngle(360), 0);
});

test('non-numeric input is rejected', () => {
  assert.throws(() => analyzeStress({ sx: NaN, sy: 0, txy: 0 }), RangeError);
  assert.throws(() => analyzeStress({ sx: 1, sy: 0, txy: 0 }, Infinity), RangeError);
});
