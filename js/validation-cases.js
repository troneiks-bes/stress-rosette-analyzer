/*
 * validation-cases.js: validation scenarios.
 *
 * Every number under `expected` comes from the step-by-step hand calculations in
 * docs/VALIDATION.md and is typed in as a literal. It is NOT produced by the app's
 * own functions.
 * The Validation tab and tests/validation.test.js compare the app against them.
 */
(function (global) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const StressCore = isNode ? require('./stress-core.js') : global.StressCore;
  const RosetteCore = isNode ? require('./rosette-core.js') : global.RosetteCore;

  const TOLERANCE = 0.005; // hand values are quoted to 3 decimals

  const stress = [
    {
      id: 'S1',
      title: 'Biaxial tension with positive shear',
      input: { sx: 100, sy: 40, txy: 40, theta: 30 },
      expected: {
        s1: 120, s2: 20, thetaP1: 26.565, thetaP2: -63.435, tauMax: 50, thetaS1: -18.435,
        tauAbsMax: 60, sx1: 119.641, sy1: 20.359, txy1: -5.981,
      },
    },
    {
      id: 'S2',
      title: 'Compression and tension with negative shear (quadrant check)',
      input: { sx: -40, sy: 80, txy: -25, theta: 120 },
      expected: {
        s1: 85, s2: -45, thetaP1: -78.69, thetaP2: 11.31, tauMax: 65, thetaS1: 56.31,
        tauAbsMax: 65, sx1: 71.651, sy1: -31.651, txy1: -39.462,
      },
    },
    {
      id: 'S3',
      title: 'Pure shear',
      input: { sx: 0, sy: 0, txy: 60, theta: 45 },
      expected: {
        s1: 60, s2: -60, thetaP1: 45, thetaP2: -45, tauMax: 60, thetaS1: 0,
        tauAbsMax: 60, sx1: 60, sy1: -60, txy1: 0,
      },
    },
    {
      id: 'S4',
      title: 'Equal biaxial tension (no unique principal direction)',
      input: { sx: 50, sy: 50, txy: 0, theta: 25 },
      expected: {
        s1: 50, s2: 50, thetaP1: null, thetaP2: null, tauMax: 0, thetaS1: null,
        tauAbsMax: 25, sx1: 50, sy1: 50, txy1: 0,
      },
    },
  ];

  const rosette = [
    {
      id: 'R1',
      title: 'Rectangular rosette on steel',
      input: { type: 'rectangular', readings: [500, 450, 100], E: 200, nu: 0.3 },
      expected: {
        ex: 500, ey: 100, gxy: 300, e1: 550, e2: 50, thetaP1: 18.435, gammaMax: 500, ez: -257.143,
        sx: 116.484, sy: 54.945, txy: 23.077, s1: 124.176, s2: 47.253, tauMax: 38.462, tauAbsMax: 62.088,
      },
    },
    {
      id: 'R2',
      title: 'Delta rosette on aluminium',
      input: { type: 'delta', readings: [400, -200, 100], E: 70, nu: 0.33 },
      expected: {
        ex: 400, ey: -200, gxy: -346.41, e1: 446.41, e2: -246.41, thetaP1: -15, gammaMax: 692.82, ez: -98.507,
        sx: 26.237, sy: -5.342, txy: -9.116, s1: 28.68, s2: -7.784, tauMax: 18.232, tauAbsMax: 18.232,
      },
    },
    {
      id: 'R3',
      title: 'Physics check: steel bar in 100 MPa uniaxial tension',
      input: { type: 'rectangular', readings: [500, 175, -150], E: 200, nu: 0.3 },
      expected: {
        ex: 500, ey: -150, gxy: 0, e1: 500, e2: -150, thetaP1: 0, gammaMax: 650, ez: -150,
        sx: 100, sy: 0, txy: 0, s1: 100, s2: 0, tauMax: 50, tauAbsMax: 50,
      },
    },
  ];

  /** Run one case through the app's core functions and return a flat result object. */
  function computeCase(testCase) {
    const { input } = testCase;
    if (input.type) {
      const r = RosetteCore.analyzeRosette(input);
      return {
        ex: r.strain.ex, ey: r.strain.ey, gxy: r.strain.gxy,
        e1: r.principal.e1, e2: r.principal.e2, thetaP1: r.principal.thetaP1,
        gammaMax: r.principal.gammaMax, ez: r.ez,
        sx: r.stress.sx, sy: r.stress.sy, txy: r.stress.txy,
        s1: r.s1, s2: r.s2, tauMax: r.tauMax, tauAbsMax: r.tauAbsMax,
      };
    }
    const r = StressCore.analyzeStress(input, input.theta);
    return {
      s1: r.s1, s2: r.s2, thetaP1: r.thetaP1, thetaP2: r.thetaP2,
      tauMax: r.tauMax, thetaS1: r.thetaS1, tauAbsMax: r.tauAbsMax,
      sx1: r.plane.sx1, sy1: r.plane.sy1, txy1: r.plane.txy1,
    };
  }

  /** Compare computed against hand values. `null` means "undefined" on both sides. */
  function compareCase(testCase) {
    const computed = computeCase(testCase);
    return Object.entries(testCase.expected).map(([key, expected]) => {
      const value = computed[key];
      const pass =
        expected === null ? value === null : value !== null && Math.abs(value - expected) <= TOLERANCE;
      return { key, expected, computed: value, pass };
    });
  }

  const ValidationCases = { TOLERANCE, stress, rosette, computeCase, compareCase };

  global.ValidationCases = ValidationCases;
  if (typeof module !== 'undefined' && module.exports) module.exports = ValidationCases;
})(typeof window !== 'undefined' ? window : globalThis);
