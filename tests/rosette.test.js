const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/rosette-core.js');
const { analyzeStress } = require('../js/stress-core.js');

const near = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol, `${a} is not close to ${b}`);

let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2000 - 1000;
};

for (const type of ['rectangular', 'delta']) {
  const { angles } = R.ROSETTES[type];

  test(`${type}: closed form equals the general 3×3 solution`, () => {
    for (let i = 0; i < 200; i++) {
      const readings = [random(), random(), random()];
      const a = R.reduceRosette(type, readings);
      const b = R.solveGauges(angles, readings);
      near(a.ex, b.ex); near(a.ey, b.ey); near(a.gxy, b.gxy);
    }
  });

  test(`${type}: back-substituting the components reproduces the readings`, () => {
    for (let i = 0; i < 200; i++) {
      const readings = [random(), random(), random()];
      const strain = R.reduceRosette(type, readings);
      angles.forEach((angle, k) => near(R.strainAt(strain, angle), readings[k]));
    }
  });

  test(`${type}: principal stresses agree with those found from σx, σy, τxy`, () => {
    for (let i = 0; i < 200; i++) {
      const readings = [random(), random(), random()];
      const r = R.analyzeRosette({ type, readings, E: 200, nu: 0.3 });
      const s = analyzeStress(r.stress);
      near(r.s1, s.s1); near(r.s2, s.s2);
      // Isotropic material: principal stress and strain directions coincide.
      near(r.principal.thetaP1, s.thetaP1, 1e-6);
      // In-plane maximum shear: τ = G·γmax
      near(r.tauMax, r.G * r.principal.gammaMax * 1e-6);
    }
  });
}

test('ε1 is read by a gauge aligned with θp1, with zero shear strain', () => {
  const strain = R.reduceRosette('delta', [400, -200, 100]);
  const p = R.principalStrains(strain);
  near(R.strainAt(strain, p.thetaP1), p.e1);
  near(R.halfShearAt(strain, p.thetaP1), 0);
});

test('equal readings mean an isotropic strain state with no unique direction', () => {
  const r = R.analyzeRosette({ type: 'delta', readings: [300, 300, 300], E: 200, nu: 0.3 });
  assert.equal(r.principal.isotropic, true);
  assert.equal(r.principal.thetaP1, null);
});

test('impossible material constants and bad readings are rejected', () => {
  const base = { type: 'rectangular', readings: [1, 2, 3], E: 200, nu: 0.3 };
  assert.throws(() => R.analyzeRosette({ ...base, E: 0 }), RangeError);
  assert.throws(() => R.analyzeRosette({ ...base, E: -5 }), RangeError);
  assert.throws(() => R.analyzeRosette({ ...base, nu: 0.6 }), RangeError);
  assert.throws(() => R.analyzeRosette({ ...base, nu: -1 }), RangeError);
  assert.throws(() => R.analyzeRosette({ ...base, readings: [1, NaN, 3] }), RangeError);
  assert.throws(() => R.reduceRosette('tee', [1, 2, 3]), RangeError);
});
