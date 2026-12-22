/*
 * mohr-circle.js: interactive Mohr's circle, used for stress and for strain.
 *
 * Plotting convention: the shear axis is positive DOWNWARD. The point for the
 * x-face is (σx, τxy), and turning the plane by θ CCW on the element moves the
 * point by 2θ CCW on the circle (same direction, double the angle).
 */
(function (global) {
  'use strict';

  const { el, text, clear, fmt, short, niceStep, ticks, arcPath, labelPlacer, drawingWidth, draggable } = global.SvgUtils;

  const M = { left: 52, right: 14, top: 30, bottom: 38 };
  const toDeg = 180 / Math.PI;

  const wrap180 = (a) => {
    const r = ((((a + 180) % 360) + 360) % 360) - 180;
    return r === -180 ? 180 : r;
  };

  /**
   * @param {SVGSVGElement} svg
   * @param {(theta: number) => void} onAngle called when the user picks a point on the circle
   */
  function createMohrCircle(svg, onAngle) {
    let W = 560;
    let H = 470;
    let spec = null;
    let geo = null;
    let hoverLayer = null;

    function layout({ center: C, radius: R, defaultSpan }) {
      let lo = C - R;
      let hi = C + R;
      // Keep the origin in view unless that would shrink the circle to a dot.
      const diameter = R > 0 ? 2 * R : Math.abs(C);
      if (lo > 0 && lo <= 3 * diameter) lo = 0;
      if (hi < 0 && -hi <= 3 * diameter) hi = 0;
      let span = Math.max(hi - lo, 2 * R);
      if (!(span > 0)) span = defaultSpan;
      const mid = (lo + hi) / 2;
      const plotW = W - M.left - M.right;
      const plotH = H - M.top - M.bottom;
      const k = Math.min(plotW / (span * 1.55), plotH / (2 * (Math.max(R, span * 0.25) + span * 0.17)));
      const ox = M.left + plotW / 2;
      const oy = M.top + plotH / 2;
      return {
        k,
        X: (v) => ox + (v - mid) * k,
        Y: (t) => oy + t * k, // shear positive downward
        x0: mid - plotW / 2 / k,
        x1: mid + plotW / 2 / k,
        t: plotH / 2 / k,
        cx: ox + (C - mid) * k,
        cy: oy,
        rp: R * k,
      };
    }

    function drawAxes(g, s) {
      const { X, Y, x0, x1, t } = geo;
      const step = niceStep(x1 - x0, 7);
      const decimals = Math.max(0, -Math.floor(Math.log10(step)));
      for (const v of ticks(x0, x1, step)) {
        el('line', { x1: X(v), x2: X(v), y1: M.top, y2: H - M.bottom, class: 'grid' }, g);
        text(g, X(v), H - M.bottom + 14, fmt(v, decimals), { class: 'tick', 'text-anchor': 'middle' });
      }
      for (const v of ticks(-t, t, step)) {
        el('line', { x1: M.left, x2: W - M.right, y1: Y(v), y2: Y(v), class: 'grid' }, g);
        text(g, M.left - 6, Y(v) + 4, fmt(v, decimals), { class: 'tick', 'text-anchor': 'end' });
      }
      el('line', { x1: M.left, x2: W - M.right, y1: Y(0), y2: Y(0), class: 'axis' }, g);
      if (x0 <= 0 && x1 >= 0) el('line', { x1: X(0), x2: X(0), y1: M.top, y2: H - M.bottom, class: 'axis' }, g);
      text(g, W - M.right, H - 6, `${s.xName} (${s.unit}) →`, { class: 'axis-title', 'text-anchor': 'end' });
      text(g, 8, 16, `${s.yName} (${s.unit}), positive ↓`, { class: 'axis-title' });
    }

    function render(next) {
      spec = next;
      W = drawingWidth(svg, 560, 340);
      H = Math.round(W * 0.84);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      geo = layout(spec);
      clear(svg);
      const { X, Y, cx, cy, rp } = geo;
      const { center: C, radius: R, ref, current, theta, labels, decimals = 2 } = spec;
      const names = { x: spec.xName, y: spec.yName };

      drawAxes(el('g', {}, svg), spec);
      const g = el('g', {}, svg);
      el('circle', { cx, cy, r: rp, class: 'mohr-circle' }, g);

      // Diameters: reference (θ = 0) and current plane.
      const opp = (p) => ({ x: 2 * C - p.x, y: -p.y });
      const refOpp = opp(ref);
      const curOpp = opp(current);
      el('line', { x1: X(ref.x), y1: Y(ref.y), x2: X(refOpp.x), y2: Y(refOpp.y), class: 'diam-ref' }, g);
      el('line', { x1: X(current.x), y1: Y(current.y), x2: X(curOpp.x), y2: Y(curOpp.y), class: 'diam-cur' }, g);

      const placer = labelPlacer(W, H);
      placer.reserve(M.left / 2, H / 2, M.left, H); // shear-axis tick labels
      placer.reserve(W / 2, H - M.bottom / 2, W, M.bottom); // normal-axis tick labels
      const screen = (p) => ({ px: X(p.x), py: Y(p.y), dir: Math.atan2(cy - Y(p.y), X(p.x) - cx) * toDeg });
      const atCentre = (p) => Math.hypot(X(p.x) - cx, Y(p.y) - cy) < 2;

      const dot = (p, r, cls, color) => {
        el('circle', { cx: X(p.x), cy: Y(p.y), r, class: cls, style: color ? `fill:${color}` : undefined }, g);
        placer.reserve(X(p.x), Y(p.y), r * 2, r * 2);
      };

      const P1 = { x: C + R, y: 0 };
      const P2 = { x: C - R, y: 0 };
      const S1 = { x: C, y: R };
      const S2 = { x: C, y: -R };
      dot({ x: C, y: 0 }, 3.5, 'pt-centre');
      if (R > 0) {
        [P1, P2].forEach((p) => dot(p, 5, 'pt-principal'));
        [S1, S2].forEach((p) => dot(p, 5, 'pt-shear'));
      }
      dot(ref, 5, 'pt-ref');
      dot(refOpp, 5, 'pt-ref');
      for (const m of spec.markers || []) dot(m, 6, 'pt-marker');
      dot(curOpp, 5.5, 'pt-current-opp');
      el('circle', { cx: X(current.x), cy: Y(current.y), r: 14, class: 'handle-ring' }, g);
      dot(current, 7.5, 'pt-current');

      // Angle arcs (angles on the circle are twice the angles on the element).
      if (R > 0 && rp > 34) {
        const alphaRef = Math.atan2(-ref.y, ref.x - C) * toDeg;
        const r1 = Math.min(Math.max(rp * 0.26, 20), 44);
        const r2 = r1 + 17;
        const arcs = [];
        if (spec.showPrincipalArc) arcs.push({ r: r1, sweep: wrap180(-alphaRef), cls: 'arc-principal', label: '2θp1', color: 'var(--principal)' });
        arcs.push({ r: r2, sweep: 2 * wrap180(theta), cls: 'arc-current', label: spec.angleName, color: 'var(--current)' });
        for (const a of arcs) {
          if (Math.abs(a.sweep) < 0.5) continue;
          el('path', { d: arcPath(cx, cy, a.r, alphaRef, a.sweep), class: a.cls }, g);
          const mid = ((alphaRef + a.sweep / 2) * Math.PI) / 180;
          placer.place(g, cx + a.r * Math.cos(mid), cy - a.r * Math.sin(mid), `${a.label} = ${short(a.sweep)}°`,
            alphaRef + a.sweep / 2, { fill: a.color, offset: 5, size: 11.5 });
        }
      }

      // Labels, most important first.
      const pair = (p) => `(${short(p.x, decimals)}, ${short(p.y, decimals)})`;
      const put = (p, content, options, centreDir = 90) => {
        const s = screen(p);
        placer.place(g, s.px, s.py, content, atCentre(p) ? centreDir : s.dir, options);
      };
      const hasMarker = (p) => (spec.markers || []).some((m) => near(m, p));
      const near = (a, b) => Math.hypot(X(a.x) - X(b.x), Y(a.y) - Y(b.y)) < 9;

      put(current, `${labels.current} ${pair(current)}`, { fill: 'var(--current)', weight: 700, offset: 13 });
      for (const m of spec.markers || []) put(m, m.label, { fill: 'var(--gauge)', weight: 700 });
      if (R > 0) {
        put(P1, `${labels.p1} = ${fmt(P1.x, decimals)}`, { fill: 'var(--principal)', weight: 600 });
        put(P2, `${labels.p2} = ${fmt(P2.x, decimals)}`, { fill: 'var(--principal)', weight: 600 });
        put(S1, `${names.y} = +${fmt(R, decimals)}`, { fill: 'var(--maxshear)' });
        put(S2, `${names.y} = ${fmt(-R, decimals)}`, { fill: 'var(--maxshear)' });
      } else {
        put({ x: C, y: 0 }, `point circle: ${names.x} = ${fmt(C, decimals)}, ${names.y} = 0`, { offset: 18 }, -90);
      }
      if (!near(curOpp, ref) && R > 0) put(curOpp, labels.opposite, { fill: 'var(--current)' });
      if (!hasMarker(ref) && !near(ref, current) && R > 0) put(ref, `${labels.ref} ${pair(ref)}`, { fill: 'var(--muted)' });
      if (!hasMarker(refOpp) && !near(refOpp, curOpp) && !near(refOpp, current) && R > 0) put(refOpp, `${labels.refOpp} ${pair(refOpp)}`, { fill: 'var(--muted)' });
      if (R > 0) put({ x: C, y: 0 }, `C = ${fmt(C, decimals)}`, { fill: 'var(--muted)', size: 11.5 });

      hoverLayer = el('g', { 'pointer-events': 'none' }, svg);
    }

    /** Plane angle θ of the circle point nearest to a screen position. */
    function thetaAt(p) {
      const alphaRef = Math.atan2(-spec.ref.y, spec.ref.x - spec.center) * toDeg;
      const alpha = Math.atan2(geo.cy - p.y, p.x - geo.cx) * toDeg;
      return wrap180(alpha - alphaRef) / 2;
    }

    const inReach = (p) => spec && spec.radius > 0 && Math.hypot(p.x - geo.cx, p.y - geo.cy) <= geo.rp + 36;

    function hover(p) {
      if (!hoverLayer) return;
      clear(hoverLayer);
      const d = spec && Math.hypot(p.x - geo.cx, p.y - geo.cy);
      const onRing = inReach(p) && Math.abs(d - geo.rp) < 30;
      svg.style.cursor = inReach(p) ? 'pointer' : 'default';
      if (!onRing) return;
      const theta = thetaAt(p);
      const alpha = Math.atan2(geo.cy - p.y, p.x - geo.cx);
      const sigma = spec.center + spec.radius * Math.cos(alpha);
      const tau = -spec.radius * Math.sin(alpha);
      el('circle', { cx: geo.cx + geo.rp * Math.cos(alpha), cy: geo.cy - geo.rp * Math.sin(alpha), r: 5, class: 'pt-hover' }, hoverLayer);
      text(hoverLayer, W - M.right - 4, 16,
        `${spec.angleSymbol} = ${fmt(theta, 1)}°   ${spec.xName} = ${fmt(sigma, spec.decimals)}   ${spec.yName} = ${fmt(tau, spec.decimals)}`,
        { class: 'readout', 'text-anchor': 'end' });
    }

    draggable(svg, {
      onStart: (p) => {
        if (!inReach(p)) return false;
        onAngle(thetaAt(p));
        return true;
      },
      onMove: (p) => onAngle(thetaAt(p)),
      onHover: hover,
      onLeave: () => hoverLayer && clear(hoverLayer),
    });

    return { render };
  }

  global.createMohrCircle = createMohrCircle;
})(window);
