/* rosette-view.js: gauge layout with principal strain directions and a movable virtual gauge. */
(function (global) {
  'use strict';

  const { el, text, clear, arrow, arcPath, fmt, short, labelPlacer, drawingWidth } = global.SvgUtils;

  const toRad = Math.PI / 180;

  /** A foil strain gauge drawn along `angle`, from radius 46 to 146 (before scaling). */
  function drawGauge(svg, [cx, cy, k], angle, cls) {
    const g = el('g', { transform: `translate(${cx} ${cy}) rotate(${-angle}) scale(${k})`, class: cls }, svg);
    el('rect', { x: 46, y: -13, width: 100, height: 26, rx: 4, class: 'gauge-backing' }, g);
    const rows = [-8, -4, 0, 4, 8];
    const d = rows.map((y, i) => (i % 2 === 0 ? `${i ? 'L' : 'M'} 58 ${y} H 134` : `L 134 ${y} H 58`)).join(' ');
    el('path', { d, class: 'gauge-grid' }, g);
    el('rect', { x: 49, y: -10, width: 7, height: 6, class: 'gauge-tab' }, g);
    el('rect', { x: 49, y: 4, width: 7, height: 6, class: 'gauge-tab' }, g);
  }

  function createRosetteView(svg) {
    function render({ angles, readings, principal, phi, phiStrain }) {
      const W = drawingWidth(svg, 580, 340);
      const narrow = W < 460;
      const k = Math.min(1, W / (narrow ? 480 : 580));
      const H = Math.round(460 * Math.max(k, 0.8));
      const CX = W / 2;
      const CY = H / 2;
      const centre = [CX, CY, k];
      /** Polar coordinates in design units → screen. */
      const polar = (r, deg) => [CX + r * k * Math.cos(deg * toRad), CY - r * k * Math.sin(deg * toRad)];
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      clear(svg);
      const placer = labelPlacer(W, H);
      placer.reserve(CX, CY, 20, 20);

      el('line', { x1: CX - 215 * k, y1: CY, x2: CX + 225 * k, y2: CY, class: 'ref-axis' }, svg);
      el('line', { x1: CX, y1: CY + 212 * k, x2: CX, y2: CY - 212 * k, class: 'ref-axis' }, svg);
      text(svg, CX + 225 * k + 6, CY + 4, 'x', { class: 'axis-title' });
      text(svg, CX - 3, CY - 212 * k - 5, 'y', { class: 'axis-title' });

      angles.forEach((a) => {
        drawGauge(svg, centre, a, 'gauge');
        placer.reserveLine(...polar(58, a), ...polar(134, a), 30 * k);
      });
      drawGauge(svg, centre, phi, 'gauge virtual');
      placer.reserveLine(...polar(58, phi), ...polar(134, phi), 22 * k);

      // Angles between neighbouring gauges.
      for (let i = 0; i < 2; i++) {
        const sweep = angles[i + 1] - angles[i];
        el('path', { d: arcPath(CX, CY, (30 + i * 6) * k, angles[i], sweep), class: 'arc-gauge' }, svg);
        const [x, y] = polar(30 + i * 6, angles[i] + sweep / 2);
        placer.place(svg, x, y, `${sweep}°`, angles[i] + sweep / 2, { size: 11, fill: 'var(--muted)', offset: 6 });
      }

      // Principal directions: arrows point outward for stretch, inward for shortening.
      if (!principal.isotropic) {
        [[principal.thetaP1, principal.e1, 'ε1', 'principal-1'], [principal.thetaP2, principal.e2, 'ε2', 'principal-2']]
          .forEach(([dir, value, name, cls]) => {
            const color = cls === 'principal-1' ? 'var(--principal)' : 'var(--maxshear)';
            const [ax, ay] = polar(182, dir);
            const [bx, by] = polar(182, dir + 180);
            el('line', { x1: ax, y1: ay, x2: bx, y2: by, class: cls }, svg);
            for (const d of [dir, dir + 180]) {
              if (Math.abs(value) < 0.05) continue;
              const inner = polar(162, d);
              const outer = polar(192, d);
              const [from, to] = value > 0 ? [inner, outer] : [outer, inner];
              arrow(svg, from[0], from[1], to[0], to[1], { color, width: 3, head: 10 });
            }
            const [px, py] = polar(192, dir);
            const where = narrow ? '' : ` at ${short(dir)}°`;
            placer.place(svg, px, py, `${name} = ${fmt(value, 1)} µε${where}`, dir, { fill: color, weight: 700 });
          });
      }

      angles.forEach((a, i) => {
        const [x, y] = polar(148, a);
        placer.place(svg, x, y, `${'abc'[i]}: ${short(readings[i], 1)} µε`, a, { weight: 700, size: 13 });
      });

      if (angles.every((a) => Math.abs((((phi - a) % 360) + 360) % 360) > 3)) {
        const [vx, vy] = polar(146, phi);
        placer.place(svg, vx, vy, `φ: ${fmt(phiStrain, 1)} µε`, phi, { fill: 'var(--current)', size: 12, offset: 8 });
      }
    }

    return { render };
  }

  global.createRosetteView = createRosetteView;
})(window);
