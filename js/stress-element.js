/*
 * stress-element.js: the rotated stress element.
 * Arrows show the true sense of each stress: tension points away from the face,
 * compression into it, and shear arrows follow the sign convention.
 */
(function (global) {
  'use strict';

  const { el, text, clear, arrow, arcPath, short, labelPlacer, drawingWidth, draggable } = global.SvgUtils;

  const toRad = Math.PI / 180;

  /**
   * @param {SVGSVGElement} svg
   * @param {(theta: number) => void} [onRotate] enables drag-to-rotate
   */
  function createStressElement(svg, onRotate) {
    let theta = 0;
    let CX = 270;
    let CY = 225;
    let k = 1; // geometry scale on narrow screens

    /** maths coordinates (x right, y up, origin at element centre) → screen */
    const at = (u, v) => [CX + u, CY - v];

    function render({ theta: t, sx1, sy1, txy1, maxMag, labels, axisNames = ['x′', 'y′'], angleName = 'θ', plain = false }) {
      theta = t;
      const W = drawingWidth(svg, 540, 340);
      k = W / 540;
      const H = Math.round(450 * Math.max(k, 0.8));
      CX = W / 2;
      CY = H / 2;
      const h = 76 * k; // half side of the element
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      clear(svg);
      const c = Math.cos(t * toRad);
      const s = Math.sin(t * toRad);
      const ex = [c, s]; // unit vector along x′
      const ey = [-s, c]; // unit vector along y′
      const comb = (a, u, b, v) => at(a * u[0] + b * v[0], a * u[1] + b * v[1]);
      const big = maxMag > 0 ? maxMag : 1;
      const tiny = 0.005;
      const placer = labelPlacer(W, H);

      // Fixed x–y axes.
      el('line', { x1: CX - 225 * k, y1: CY, x2: CX + 228 * k, y2: CY, class: 'ref-axis' }, svg);
      el('line', { x1: CX, y1: CY + 205 * k, x2: CX, y2: CY - 205 * k, class: 'ref-axis' }, svg);
      text(svg, CX + 228 * k + 6, CY + 4, 'x', { class: 'axis-title' });
      text(svg, CX - 3, CY - 205 * k - 6, 'y', { class: 'axis-title' });

      // Unrotated outline for comparison, then the rotated element.
      const off = Math.abs(t % 90);
      if (off > 0.5 && off < 89.5) el('rect', { x: CX - h, y: CY - h, width: 2 * h, height: 2 * h, class: 'element-ghost' }, svg);
      const corners = [[h, h], [-h, h], [-h, -h], [h, -h]].map(([a, b]) => comb(a, ex, b, ey).join(','));
      el('polygon', { points: corners.join(' '), class: 'element' }, svg);

      if (!plain) {
        // x′ and y′ axes inside the element.
        [[ex, axisNames[0]], [ey, axisNames[1]]].forEach(([u, name]) => {
          const [x2, y2] = at(u[0] * (h - 6), u[1] * (h - 6));
          arrow(svg, CX, CY, x2, y2, { color: 'var(--current)', width: 1.4, head: 7 });
          placer.reserveLine(CX, CY, x2, y2, 6);
          const n = u === ex ? ey : [-ex[0], -ex[1]];
          const [lx, ly] = comb(h - 16, u, -11, n);
          text(svg, lx, ly + 4, name, { class: 'local-axis', 'text-anchor': 'middle' });
          placer.reserve(lx, ly, 16, 16);
        });

        // θ arc from +x to +x′.
        const sweep = ((((t + 180) % 360) + 360) % 360) - 180 || (Math.abs(t) % 360 === 180 ? 180 : 0);
        if (Math.abs(sweep) > 0.5) {
          el('path', { d: arcPath(CX, CY, 32 * k, 0, sweep), class: 'arc-current' }, svg);
        }
        const mid = (sweep / 2) * toRad;
        placer.place(svg, CX + 32 * k * Math.cos(mid), CY - 32 * k * Math.sin(mid), `${angleName} = ${short(t)}°`,
          Math.abs(sweep) > 0.5 ? sweep / 2 : -45, { fill: 'var(--current)', offset: 4, size: 12 });
      }

      // Normal stresses on the four faces.
      const normalLength = (v) => (18 + 54 * (Math.abs(v) / big)) * k;
      [[ex, sx1], [[-ex[0], -ex[1]], sx1], [ey, sy1], [[-ey[0], -ey[1]], sy1]].forEach(([n, value]) => {
        if (Math.abs(value) < tiny) return;
        const inner = at(n[0] * (h + 17), n[1] * (h + 17));
        const outer = at(n[0] * (h + 17 + normalLength(value)), n[1] * (h + 17 + normalLength(value)));
        const [from, to] = value > 0 ? [inner, outer] : [outer, inner];
        arrow(svg, from[0], from[1], to[0], to[1], { color: 'var(--normal)', width: 3.2, head: 11 });
        placer.reserveLine(from[0], from[1], to[0], to[1], 11);
      });

      // Shear stresses: tangent is the direction of positive τ on each face.
      if (Math.abs(txy1) >= tiny) {
        const half = ((30 + 102 * (Math.abs(txy1) / big)) * k) / 2;
        const sign = Math.sign(txy1);
        const neg = (u) => [-u[0], -u[1]];
        [[ex, ey], [neg(ex), neg(ey)], [ey, ex], [neg(ey), neg(ex)]].forEach(([n, tan]) => {
          const from = comb(h + 8, n, -sign * half, tan);
          const to = comb(h + 8, n, sign * half, tan);
          arrow(svg, from[0], from[1], to[0], to[1], { color: 'var(--shear)', width: 2.4, head: 9 });
          placer.reserveLine(from[0], from[1], to[0], to[1], 9);
        });
      }

      // Value labels on the +x′ face, the +y′ face and the corner between them.
      const labelAt = (u, value, content, color, dir) => {
        const r = Math.abs(value) < tiny ? h + 18 : h + 20 + normalLength(value);
        const [px, py] = at(u[0] * r, u[1] * r);
        placer.place(svg, px, py, content, dir, { fill: color, weight: 700, offset: 6, size: 13 });
      };
      labelAt(ex, sx1, labels.sx, 'var(--normal)', t);
      labelAt(ey, sy1, labels.sy, 'var(--normal)', t + 90);
      const [qx, qy] = comb(h + 14, ex, h + 14, ey);
      placer.place(svg, qx, qy, labels.txy, t + 45, { fill: 'var(--shear)', weight: 700, offset: 6, size: 13 });
    }

    if (onRotate) {
      let last = 0;
      let angle = 0;
      const pointerAngle = (p) => Math.atan2(CY - p.y, p.x - CX) / toRad;
      svg.classList.add('rotatable');
      draggable(svg, {
        onStart: (p) => {
          if (Math.hypot(p.x - CX, p.y - CY) > 190 * k) return false;
          last = pointerAngle(p);
          angle = theta;
          return true;
        },
        onMove: (p) => {
          const now = pointerAngle(p);
          angle += ((((now - last + 180) % 360) + 360) % 360) - 180;
          last = now;
          onRotate(angle);
        },
      });
    }

    return { render };
  }

  global.createStressElement = createStressElement;
})(window);
