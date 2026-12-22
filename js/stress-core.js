/*
 * stress-core.js: two-dimensional (plane) stress transformation.
 * Pure functions with no DOM access, shared by the web app and the Node tests.
 *
 * Sign convention
 *   σ    tension positive, compression negative.
 *   τxy  positive when it acts in the +y direction on the face whose outward normal is +x.
 *   θ    degrees, counter-clockwise (CCW) from the +x axis to the normal of the plane (x′ axis).
 */
(function (global) {
  'use strict';

  const DEG = Math.PI / 180;

  /** A principal axis is a line, so it repeats every 180°. Wrap it into (−90°, 90°]. */
  function wrapAxisAngle(deg) {
    let a = deg % 180;
    if (a <= -90) a += 180;
    else if (a > 90) a -= 180;
    return a === 0 ? 0 : a; // never return −0
  }

  function assertFinite(values) {
    for (const [name, value] of Object.entries(values)) {
      if (!Number.isFinite(value)) throw new RangeError(`${name} must be a number`);
    }
  }

  /** Stresses on the planes whose normals are at θ (x′) and θ + 90° (y′). */
  function transformStress({ sx, sy, txy }, thetaDeg) {
    const avg = (sx + sy) / 2;
    const half = (sx - sy) / 2;
    const c = Math.cos(2 * thetaDeg * DEG);
    const s = Math.sin(2 * thetaDeg * DEG);
    return {
      sx1: avg + half * c + txy * s, // σx′
      sy1: avg - half * c - txy * s, // σy′
      txy1: -half * s + txy * c, // τx′y′
    };
  }

  /** Principal stresses, maximum shear and the stresses on the plane at θ. */
  function analyzeStress(state, thetaDeg = 0) {
    const { sx, sy, txy } = state;
    assertFinite({ 'σx': sx, 'σy': sy, 'τxy': txy, 'θ': thetaDeg });

    const avg = (sx + sy) / 2; // centre of Mohr's circle
    const half = (sx - sy) / 2;
    const R = Math.hypot(half, txy); // radius of Mohr's circle
    const s1 = avg + R;
    const s2 = avg - R;

    // If R = 0 the circle is a point: every direction is principal.
    const scale = Math.max(Math.abs(sx), Math.abs(sy), Math.abs(txy), 1);
    const isotropic = R < 1e-9 * scale;

    // atan2 keeps the correct quadrant, so thetaP1 always belongs to σ1 (not σ2).
    const thetaP1 = isotropic ? null : wrapAxisAngle((0.5 * Math.atan2(txy, half)) / DEG);
    const thetaP2 = isotropic ? null : wrapAxisAngle(thetaP1 + 90);
    const thetaS1 = isotropic ? null : wrapAxisAngle(thetaP1 - 45); // τx′y′ = +τmax
    const thetaS2 = isotropic ? null : wrapAxisAngle(thetaP1 + 45); // τx′y′ = −τmax

    // Plane stress has a third principal stress σ3 = 0, so the largest shear
    // stress in the body can be bigger than the largest in-plane shear stress.
    const tauAbsMax = (Math.max(s1, 0) - Math.min(s2, 0)) / 2;

    return {
      avg,
      R,
      s1,
      s2,
      thetaP1,
      thetaP2,
      tauMax: R,
      thetaS1,
      thetaS2,
      tauAbsMax,
      isotropic,
      theta: thetaDeg,
      plane: transformStress(state, thetaDeg),
    };
  }

  const StressCore = { DEG, wrapAxisAngle, assertFinite, transformStress, analyzeStress };

  global.StressCore = StressCore;
  if (typeof module !== 'undefined' && module.exports) module.exports = StressCore;
})(typeof window !== 'undefined' ? window : globalThis);
