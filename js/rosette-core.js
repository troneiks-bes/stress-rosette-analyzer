/*
 * rosette-core.js: strain rosette reduction and plane-stress Hooke's law.
 * Pure functions with no DOM access, shared by the web app and the Node tests.
 *
 * Units: strains in microstrain (µε), E in GPa, stresses in MPa.
 * γxy is the ENGINEERING shear strain (twice the tensor component εxy).
 * Gauge a lies along +x; gauge angles are measured CCW from +x.
 */
(function (global) {
  'use strict';

  const StressCore =
    typeof module !== 'undefined' && module.exports ? require('./stress-core.js') : global.StressCore;
  const { DEG, wrapAxisAngle, assertFinite } = StressCore;

  const ROSETTES = Object.freeze({
    rectangular: Object.freeze({ label: 'Rectangular (0°, 45°, 90°)', angles: Object.freeze([0, 45, 90]) }),
    delta: Object.freeze({ label: 'Delta (0°, 60°, 120°)', angles: Object.freeze([0, 60, 120]) }),
  });

  /** Closed-form reduction of the three readings to εx, εy, γxy. */
  function reduceRosette(type, [ea, eb, ec]) {
    switch (type) {
      case 'rectangular':
        return { ex: ea, ey: ec, gxy: 2 * eb - ea - ec };
      case 'delta':
        return { ex: ea, ey: (2 * (eb + ec) - ea) / 3, gxy: (2 * (eb - ec)) / Math.sqrt(3) };
      default:
        throw new RangeError(`Unknown rosette type: ${type}`);
    }
  }

  /** Strain a gauge at angle φ reads: ε(φ) = εx cos²φ + εy sin²φ + γxy sinφ cosφ. */
  function strainAt({ ex, ey, gxy }, phiDeg) {
    const c = Math.cos(phiDeg * DEG);
    const s = Math.sin(phiDeg * DEG);
    return ex * c * c + ey * s * s + gxy * s * c;
  }

  /** Half the engineering shear strain, γ/2, for axes rotated by φ (strain Mohr's circle). */
  function halfShearAt({ ex, ey, gxy }, phiDeg) {
    return (-(ex - ey) / 2) * Math.sin(2 * phiDeg * DEG) + (gxy / 2) * Math.cos(2 * phiDeg * DEG);
  }

  /**
   * Solve three gauge equations for ANY three distinct angles (Cramer's rule).
   * The app uses the closed forms above; this is an independent check used in the tests.
   */
  function solveGauges(anglesDeg, readings) {
    const A = anglesDeg.map((a) => {
      const c = Math.cos(a * DEG);
      const s = Math.sin(a * DEG);
      return [c * c, s * s, s * c];
    });
    const det = (m) =>
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const d = det(A);
    if (Math.abs(d) < 1e-9) throw new RangeError('Gauge directions must be distinct');
    const solveColumn = (col) =>
      det(A.map((row, i) => row.map((v, j) => (j === col ? readings[i] : v)))) / d;
    return { ex: solveColumn(0), ey: solveColumn(1), gxy: solveColumn(2) };
  }

  function principalStrains({ ex, ey, gxy }) {
    const avg = (ex + ey) / 2;
    const R = Math.hypot((ex - ey) / 2, gxy / 2);
    const scale = Math.max(Math.abs(ex), Math.abs(ey), Math.abs(gxy), 1);
    const isotropic = R < 1e-9 * scale;
    const thetaP1 = isotropic ? null : wrapAxisAngle((0.5 * Math.atan2(gxy, ex - ey)) / DEG);
    return {
      avg,
      R,
      e1: avg + R,
      e2: avg - R,
      thetaP1,
      thetaP2: isotropic ? null : wrapAxisAngle(thetaP1 + 90),
      gammaMax: 2 * R, // maximum in-plane engineering shear strain
      isotropic,
    };
  }

  function checkMaterial(E, nu) {
    if (!(Number.isFinite(E) && E > 0)) throw new RangeError('Young’s modulus E must be greater than 0');
    if (!(Number.isFinite(nu) && nu > -1 && nu <= 0.5)) {
      throw new RangeError('Poisson’s ratio ν must be greater than −1 and at most 0.5');
    }
  }

  /** Plane-stress Hooke's law for the x–y components (E in GPa, strain in µε, result in MPa). */
  function stressFromStrain({ ex, ey, gxy }, E, nu) {
    checkMaterial(E, nu);
    const k = (E * 1000) / (1 - nu * nu); // MPa
    const G = (E * 1000) / (2 * (1 + nu)); // MPa
    return {
      sx: k * (ex + nu * ey) * 1e-6,
      sy: k * (ey + nu * ex) * 1e-6,
      txy: G * gxy * 1e-6,
    };
  }

  /** Full rosette analysis. */
  function analyzeRosette({ type, readings, E, nu }) {
    assertFinite({ 'εa': readings[0], 'εb': readings[1], 'εc': readings[2] });
    checkMaterial(E, nu);

    const strain = reduceRosette(type, readings);
    const principal = principalStrains(strain);
    const stress = stressFromStrain(strain, E, nu);

    const k = (E * 1000) / (1 - nu * nu);
    const s1 = k * (principal.e1 + nu * principal.e2) * 1e-6;
    const s2 = k * (principal.e2 + nu * principal.e1) * 1e-6;

    return {
      strain,
      principal,
      stress,
      s1,
      s2,
      tauMax: (s1 - s2) / 2, // in-plane
      tauAbsMax: (Math.max(s1, 0) - Math.min(s2, 0)) / 2, // includes σ3 = 0
      ez: (-nu / (1 - nu)) * (strain.ex + strain.ey), // out-of-plane strain (plane stress)
      G: (E * 1000) / (2 * (1 + nu)),
    };
  }

  const RosetteCore = {
    ROSETTES,
    reduceRosette,
    strainAt,
    halfShearAt,
    solveGauges,
    principalStrains,
    stressFromStrain,
    analyzeRosette,
  };

  global.RosetteCore = RosetteCore;
  if (typeof module !== 'undefined' && module.exports) module.exports = RosetteCore;
})(typeof window !== 'undefined' ? window : globalThis);
