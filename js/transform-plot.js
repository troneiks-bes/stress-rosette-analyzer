/* transform-plot.js: σx′, σy′ and τx′y′ plotted against the plane angle θ. */
(function (global) {
  'use strict';

  const { el, text, clear, fmt, niceStep, ticks, drawingWidth, draggable } = global.SvgUtils;
  const { transformStress, wrapAxisAngle } = global.StressCore;

  const M = { left: 50, right: 16, top: 36, bottom: 42 };

  function createTransformPlot(svg, onAngle) {
    let W = 1100;
    let H = 320;
    const X = (theta) => M.left + ((theta + 90) / 180) * (W - M.left - M.right);

    function render({ state, theta, result }) {
      W = drawingWidth(svg, 1100, 340);
      const narrow = W < 620;
      H = narrow ? 290 : 320;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      clear(svg);
      const samples = [];
      for (let a = -90; a <= 90; a += 1) samples.push({ a, ...transformStress(state, a) });
      let lo = Math.min(0, result.s2, -result.tauMax);
      let hi = Math.max(0, result.s1, result.tauMax);
      if (hi - lo < 1e-9) { lo = -100; hi = 100; }
      const pad = (hi - lo) * 0.08;
      lo -= pad;
      hi += pad;
      const Y = (v) => M.top + ((hi - v) / (hi - lo)) * (H - M.top - M.bottom);

      const step = niceStep(hi - lo, 6);
      const decimals = Math.max(0, -Math.floor(Math.log10(step)));
      for (const v of ticks(lo, hi, step)) {
        el('line', { x1: M.left, x2: W - M.right, y1: Y(v), y2: Y(v), class: 'grid' }, svg);
        text(svg, M.left - 7, Y(v) + 4, fmt(v, decimals), { class: 'tick', 'text-anchor': 'end' });
      }
      for (let a = -90; a <= 90; a += narrow ? 30 : 15) {
        el('line', { x1: X(a), x2: X(a), y1: M.top, y2: H - M.bottom, class: 'grid' }, svg);
        text(svg, X(a), H - M.bottom + 16, `${fmt(a, 0)}°`, { class: 'tick', 'text-anchor': 'middle' });
      }
      el('line', { x1: M.left, x2: W - M.right, y1: Y(0), y2: Y(0), class: 'axis' }, svg);
      const xTitle = narrow ? 'plane angle θ (repeats every 180°)' : 'plane angle θ, CCW from +x (values repeat every 180°)';
      text(svg, (M.left + W - M.right) / 2, H - 6, xTitle, { class: 'axis-title', 'text-anchor': 'middle' });
      text(svg, 6, 22, 'stress (MPa)', { class: 'axis-title' });

      // Principal and maximum-shear angles.
      if (!result.isotropic) {
        [['θp1', result.thetaP1, 'principal'], ['θp2', result.thetaP2, 'principal'],
          ['θs1', result.thetaS1, 'shear'], ['θs2', result.thetaS2, 'shear']].forEach(([name, a, kind]) => {
          el('line', { x1: X(a), x2: X(a), y1: M.top, y2: H - M.bottom, class: `mark-${kind}` }, svg);
          text(svg, X(a), M.top - 5, name, { class: `mark-text-${kind}`, 'text-anchor': 'middle' });
        });
      }

      for (const [key, cls] of [['sy1', 'curve-sy'], ['sx1', 'curve-sx'], ['txy1', 'curve-txy']]) {
        const d = samples.map((p, i) => `${i ? 'L' : 'M'} ${X(p.a).toFixed(2)} ${Y(p[key]).toFixed(2)}`).join(' ');
        el('path', { d, class: cls }, svg);
      }

      // Cursor at the selected angle.
      const w = wrapAxisAngle(theta);
      const now = transformStress(state, w);
      el('line', { x1: X(w), x2: X(w), y1: M.top, y2: H - M.bottom, class: 'cursor-line' }, svg);
      for (const [v, color] of [[now.sx1, 'var(--normal)'], [now.sy1, 'var(--normal-light)'], [now.txy1, 'var(--shear)']]) {
        el('circle', { cx: X(w), cy: Y(v), r: 5.5, style: `fill:${color}`, class: 'cursor-dot' }, svg);
      }

      // Legend.
      const gap = narrow ? 76 : 100;
      let lx = W - 3 * gap - 8;
      for (const [name, cls] of [['σx′', 'curve-sx'], ['σy′', 'curve-sy'], ['τx′y′', 'curve-txy']]) {
        el('line', { x1: lx, x2: lx + 24, y1: 14, y2: 14, class: cls }, svg);
        text(svg, lx + 30, 18, name, { class: 'legend-text' });
        lx += gap;
      }
    }

    const pick = (p) => onAngle(Math.max(-90, Math.min(90, ((p.x - M.left) / (W - M.left - M.right)) * 180 - 90)));
    draggable(svg, {
      onStart: (p) => {
        if (p.x < M.left - 8 || p.x > W - M.right + 8) return false;
        pick(p);
        return true;
      },
      onMove: pick,
    });

    return { render };
  }

  global.createTransformPlot = createTransformPlot;
})(window);
