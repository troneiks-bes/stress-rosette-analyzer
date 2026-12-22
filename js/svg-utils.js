/* svg-utils.js: small helpers for drawing SVG, placing labels and formatting numbers. */
(function (global) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs = {}, parent) {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value !== undefined && value !== null) node.setAttribute(key, value);
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function text(parent, x, y, content, attrs = {}) {
    const node = el('text', { x, y, ...attrs }, parent);
    node.textContent = content;
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  /** Fixed decimals with a true minus sign, and never "−0.00". */
  function fmt(value, decimals = 2) {
    if (value === null || value === undefined || !Number.isFinite(value)) return '—';
    const rounded = Number(value.toFixed(decimals));
    const digits = Math.abs(rounded).toFixed(decimals);
    return rounded < 0 ? `−${digits}` : digits;
  }

  /** Like fmt, but without trailing zeros (for axis ticks and compact labels). */
  function short(value, decimals = 2) {
    return fmt(value, decimals).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  }

  /** A readable tick spacing: 1, 2 or 5 × 10ⁿ. */
  function niceStep(range, target = 6) {
    const raw = range / target;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const norm = raw / mag;
    return (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  }

  function ticks(lo, hi, step) {
    const out = [];
    for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + step * 1e-9; i++) out.push(i * step);
    return out;
  }

  /** Straight arrow with a filled head at (x2, y2). */
  function arrow(parent, x1, y1, x2, y2, { color, width = 2.5, head = 10 } = {}) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length < 0.5) return;
    const h = Math.min(head, length * 0.65);
    const ux = (x2 - x1) / length;
    const uy = (y2 - y1) / length;
    const bx = x2 - ux * h;
    const by = y2 - uy * h;
    el('line', { x1, y1, x2: bx, y2: by, stroke: color, 'stroke-width': width }, parent);
    el('polygon', {
      points: `${x2},${y2} ${bx - uy * h * 0.45},${by + ux * h * 0.45} ${bx + uy * h * 0.45},${by - ux * h * 0.45}`,
      fill: color,
    }, parent);
  }

  /** Arc path. Angles are in degrees, counter-clockwise as seen on screen. */
  function arcPath(cx, cy, r, startDeg, sweepDeg) {
    const sweep = Math.max(-359.9, Math.min(359.9, sweepDeg));
    const point = (deg) => {
      const a = (deg * Math.PI) / 180;
      return `${cx + r * Math.cos(a)} ${cy - r * Math.sin(a)}`;
    };
    const largeArc = Math.abs(sweep) > 180 ? 1 : 0;
    const sweepFlag = sweep > 0 ? 0 : 1;
    return `M ${point(startDeg)} A ${r} ${r} 0 ${largeArc} ${sweepFlag} ${point(startDeg + sweep)}`;
  }

  const overlap = (a, b) =>
    Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
    Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

  /**
   * Greedy label placement: try positions around a point and keep the one that
   * overlaps least with what is already drawn while staying inside the picture.
   */
  function labelPlacer(width, height) {
    const boxes = [];
    return {
      reserve(cx, cy, w, h) {
        boxes.push({ x: cx - w / 2, y: cy - h / 2, w, h });
      },
      /** Keep labels off a thick line such as an arrow or a strain gauge. */
      reserveLine(x1, y1, x2, y2, thickness) {
        const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (thickness * 0.7)));
        for (let i = 0; i <= n; i++) {
          this.reserve(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, thickness, thickness);
        }
      },
      place(parent, px, py, content, dirDeg, { size = 12.5, fill, offset = 11, weight } = {}) {
        const w = content.length * size * 0.56 + 4;
        const h = size + 3;
        let best = null;
        for (const r of [offset, offset + 14, offset + 30]) {
          for (const turn of [0, 30, -30, 60, -60, 90, -90, 135, -135, 180]) {
            const a = ((dirDeg + turn) * Math.PI) / 180;
            const c = Math.cos(a);
            const s = Math.sin(a);
            const anchor = c > 0.35 ? 'start' : c < -0.35 ? 'end' : 'middle';
            const x = px + r * c;
            const y = py - r * s + (anchor === 'middle' ? (-Math.sign(s) * h) / 3 : 0);
            const box = { x: anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2, y: y - h / 2, w, h };
            const inside = box.x >= 1 && box.y >= 1 && box.x + w <= width - 1 && box.y + h <= height - 1;
            const cost = (inside ? 0 : 1e6) + boxes.reduce((sum, b) => sum + overlap(box, b), 0);
            if (!best || cost < best.cost) best = { cost, x, y, anchor, box };
            if (best.cost === 0) break;
          }
          if (best.cost === 0) break;
        }
        boxes.push(best.box);
        return text(parent, best.x, best.y, content, {
          'text-anchor': best.anchor,
          'dominant-baseline': 'central',
          'font-size': size,
          'font-weight': weight,
          class: 'halo',
          style: fill ? `fill:${fill}` : undefined,
        });
      },
    };
  }

  /**
   * Draw at the size the picture is actually shown, so labels stay readable on
   * phones. Returns `design` when the SVG is hidden.
   */
  function drawingWidth(svg, design, min) {
    const shown = svg.getBoundingClientRect().width || design;
    return Math.round(Math.max(min, Math.min(design, shown)));
  }

  /** Pointer position in the SVG's own (viewBox) coordinates. */
  function svgPoint(svg, event) {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }

  /** Mouse, touch and pen dragging. onStart returns false to ignore the press. */
  function draggable(svg, { onStart, onMove, onHover, onLeave }) {
    let active = false;
    svg.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      active = onStart(svgPoint(svg, e)) !== false;
      if (active) {
        svg.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    });
    svg.addEventListener('pointermove', (e) => {
      if (active) onMove(svgPoint(svg, e));
      else if (onHover) onHover(svgPoint(svg, e));
    });
    const stop = () => { active = false; };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
    svg.addEventListener('pointerleave', () => { if (!active && onLeave) onLeave(); });
  }

  global.SvgUtils = { el, text, clear, fmt, short, niceStep, ticks, arrow, arcPath, labelPlacer, drawingWidth, draggable };
})(window);
