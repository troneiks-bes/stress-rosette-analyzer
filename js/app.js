/* app.js: connects the inputs to the calculation cores and the graphics. */
(function () {
  'use strict';

  const { analyzeStress, wrapAxisAngle } = window.StressCore;
  const { ROSETTES, analyzeRosette, strainAt, halfShearAt } = window.RosetteCore;
  const V = window.ValidationCases;
  const { fmt, short } = window.SvgUtils;

  const $ = (id) => document.getElementById(id);
  const trim = (v, d = 4) => String(Number(v.toFixed(d)));

  const state = {
    stress: { sx: 100, sy: 40, txy: 40, theta: 30 },
    rosette: { type: 'rectangular', readings: [500, 450, 100], E: 200, nu: 0.3, phi: 30 },
  };
  let stressResult = null; // last valid analysis, used by the buttons
  let rosetteResult = null;

  const MATERIALS = [
    ['Custom', null, null],
    ['Structural steel', 200, 0.3],
    ['Stainless 304', 193, 0.29],
    ['Aluminium alloy', 70, 0.33],
    ['Copper', 117, 0.34],
    ['Brass', 100, 0.34],
    ['Ti-6Al-4V', 113.8, 0.342],
  ];

  /* ───────────── shared helpers ───────────── */

  const resultTable = (groups) =>
    groups.map(({ title, rows, note }) => `
      <h3>${title}</h3>
      <table class="results">${rows.map(([label, value, unit]) =>
        `<tr><th scope="row">${label}</th><td>${value}</td><td>${unit}</td></tr>`).join('')}</table>
      ${note ? `<p class="note">${note}</p>` : ''}`).join('');

  const steps = (list) => `<ol class="working">${list.map((s) => `<li>${s}</li>`).join('')}</ol>`;
  const paren = (v, d = 2) => (v < 0 ? `(${short(v, d)})` : short(v, d));

  function showError(id, message) {
    const node = $(id);
    node.textContent = message || '';
    node.hidden = !message;
  }

  /** Read a number box; returns NaN (and flags the box) if it is empty or invalid. */
  function readNumber(input) {
    const value = input.value.trim() === '' ? NaN : Number(input.value);
    input.setAttribute('aria-invalid', String(!Number.isFinite(value)));
    return value;
  }

  /* ───────────── 1. stress analysis ───────────── */

  const mohrStress = window.createMohrCircle($('mohr-stress'), (t) => pickTheta(t, true));
  const element = window.createStressElement($('element'), (t) => pickTheta(t, false));
  const curves = window.createTransformPlot($('curves'), (t) => pickTheta(t, false));

  function renderStress() {
    const s = state.stress;
    let r;
    try {
      r = analyzeStress(s, s.theta);
    } catch (err) {
      showError('stress-error', `${err.message}. The graphs show the last valid input.`);
      return;
    }
    showError('stress-error', '');
    stressResult = r;
    const p = r.plane;
    const angle = (a) => (a === null ? 'any' : `${fmt(a)}°`);

    $('stress-results').innerHTML = resultTable([
      {
        title: `On the plane at θ = ${short(s.theta)}°`,
        rows: [['σx′', fmt(p.sx1), 'MPa'], ['σy′ (θ + 90°)', fmt(p.sy1), 'MPa'], ['τx′y′', fmt(p.txy1), 'MPa']],
      },
      {
        title: 'Principal stresses',
        rows: [
          ['σ1', fmt(r.s1), 'MPa'], ['direction θp1', angle(r.thetaP1), ''],
          ['σ2', fmt(r.s2), 'MPa'], ['direction θp2', angle(r.thetaP2), ''],
        ],
        note: r.isotropic ? 'The circle is a point: every in-plane direction is principal.' : '',
      },
      {
        title: 'Maximum shear stress',
        rows: [
          ['τmax (in-plane)', fmt(r.tauMax), 'MPa'],
          ['on plane θs', angle(r.thetaS1), ''],
          ['σ on that plane', fmt(r.avg), 'MPa'],
          ['τ absolute max', fmt(r.tauAbsMax), 'MPa'],
        ],
        note: 'Absolute maximum includes the third principal stress σ3 = 0 of plane stress.',
      },
    ]);

    const half = (s.sx - s.sy) / 2;
    $('stress-working').querySelector('div').innerHTML = steps([
      `C = (σx + σy)/2 = (${short(s.sx)} + ${paren(s.sy)})/2 = <b>${fmt(r.avg)}</b>`,
      `(σx − σy)/2 = ${fmt(half)}`,
      `R = √(${paren(half)}² + ${paren(s.txy)}²) = <b>${fmt(r.R)}</b>`,
      `σ1 = C + R = ${fmt(r.s1)},  σ2 = C − R = ${fmt(r.s2)}`,
      r.isotropic ? 'θp: undefined because R = 0'
        : `θp1 = ½·atan2(${short(2 * s.txy)}, ${short(s.sx - s.sy)}) = <b>${fmt(r.thetaP1)}°</b>`,
      `σx′ = ${fmt(r.avg)} + ${paren(half)}·cos(${short(2 * s.theta)}°) + ${paren(s.txy)}·sin(${short(2 * s.theta)}°) = <b>${fmt(p.sx1)}</b>`,
      `τx′y′ = −${paren(half)}·sin(${short(2 * s.theta)}°) + ${paren(s.txy)}·cos(${short(2 * s.theta)}°) = <b>${fmt(p.txy1)}</b>`,
      `σy′ = σx + σy − σx′ = <b>${fmt(p.sy1)}</b>`,
    ]);

    mohrStress.render({
      center: r.avg, radius: r.isotropic ? 0 : r.R, theta: s.theta,
      ref: { x: s.sx, y: s.txy }, current: { x: p.sx1, y: p.txy1 },
      xName: 'σ', yName: 'τ', unit: 'MPa', decimals: 2, defaultSpan: 100,
      angleName: '2θ', angleSymbol: 'θ', showPrincipalArc: !r.isotropic,
      labels: { current: 'x′', opposite: 'y′', p1: 'σ1', p2: 'σ2', ref: 'X', refOpp: 'Y' },
    });
    element.render({
      theta: s.theta, sx1: p.sx1, sy1: p.sy1, txy1: p.txy1,
      maxMag: Math.max(Math.abs(r.s1), Math.abs(r.s2), r.R),
      labels: {
        sx: `σx′ = ${fmt(p.sx1)} MPa`,
        sy: `σy′ = ${fmt(p.sy1)} MPa`,
        txy: `τx′y′ = ${fmt(p.txy1)} MPa`,
      },
    });
    curves.render({ state: s, theta: s.theta, result: r });
  }

  function setTheta(theta) {
    state.stress.theta = theta;
    $('theta').value = trim(theta, 3);
    $('theta').setAttribute('aria-invalid', 'false');
    $('theta-range').value = theta;
    renderStress();
  }

  /**
   * Angle chosen by dragging a graphic: snap to principal / max-shear planes,
   * otherwise to whole degrees.
   */
  function pickTheta(raw, keepBranch) {
    stopAnimation();
    const r = stressResult;
    let theta = Math.round(raw);
    if (r && !r.isotropic) {
      for (const special of [r.thetaP1, r.thetaP2, r.thetaS1, r.thetaS2]) {
        const diff = wrapAxisAngle(raw - special);
        if (Math.abs(diff) < 1.5) theta = raw - diff;
      }
    }
    // The circle only fixes θ to within 180°: take the value nearest the current one.
    if (keepBranch && Number.isFinite(state.stress.theta)) {
      theta += 180 * Math.round((state.stress.theta - theta) / 180);
    }
    if (theta > 180) theta -= 360;
    if (theta <= -180) theta += 360;
    setTheta(theta);
  }

  let animation = null;
  function stopAnimation() {
    if (!animation) return;
    cancelAnimationFrame(animation);
    animation = null;
    $('animate').textContent = '▶ Rotate';
  }
  function toggleAnimation() {
    if (animation) return stopAnimation();
    const start = Number.isFinite(state.stress.theta) ? state.stress.theta : 0;
    let t0 = null;
    const frame = (now) => {
      t0 ??= now;
      const swept = Math.min(180, ((now - t0) / 1000) * 30); // 30° per second
      let theta = Math.round((start + swept) * 10) / 10;
      if (theta > 180) theta -= 360;
      setTheta(theta);
      if (swept < 180) animation = requestAnimationFrame(frame);
      else stopAnimation();
    };
    $('animate').textContent = '■ Stop';
    animation = requestAnimationFrame(frame);
  }

  function syncStressInputs() {
    for (const key of ['sx', 'sy', 'txy', 'theta']) {
      $(key).value = trim(state.stress[key]);
      $(key).setAttribute('aria-invalid', 'false');
    }
    $('theta-range').value = state.stress.theta;
  }

  for (const key of ['sx', 'sy', 'txy', 'theta']) {
    $(key).addEventListener('input', () => {
      stopAnimation();
      state.stress[key] = readNumber($(key));
      if (key === 'theta' && Number.isFinite(state.stress.theta)) $('theta-range').value = state.stress.theta;
      renderStress();
    });
  }
  $('theta-range').addEventListener('input', (e) => { stopAnimation(); setTheta(Number(e.target.value)); });
  $('stress-form').addEventListener('submit', (e) => e.preventDefault());
  $('go-principal').addEventListener('click', () => { stopAnimation(); if (stressResult && !stressResult.isotropic) setTheta(stressResult.thetaP1); });
  $('go-shear').addEventListener('click', () => { stopAnimation(); if (stressResult && !stressResult.isotropic) setTheta(stressResult.thetaS1); });
  $('go-zero').addEventListener('click', () => { stopAnimation(); setTheta(0); });
  $('animate').addEventListener('click', toggleAnimation);

  /* ───────────── 2. strain rosette ───────────── */

  const rosetteView = window.createRosetteView($('rosette-layout'));
  const mohrStrain = window.createMohrCircle($('mohr-strain'), (phi) => {
    const near = [0, 1, 2].map((i) => ROSETTES[state.rosette.type].angles[i])
      .concat(rosetteResult && !rosetteResult.principal.isotropic
        ? [rosetteResult.principal.thetaP1, rosetteResult.principal.thetaP2] : []);
    let value = Math.round(phi);
    for (const special of near) if (Math.abs(wrapAxisAngle(phi - special)) < 1.5) value = phi - wrapAxisAngle(phi - special);
    value += 180 * Math.round((state.rosette.phi - value) / 180);
    if (value > 180) value -= 360;
    if (value <= -180) value += 360;
    state.rosette.phi = value;
    renderRosette();
  });
  const principalElement = window.createStressElement($('rosette-element'));

  function rosetteWorking(input, r) {
    const [a, b, c] = input.readings;
    const { ex, ey, gxy } = r.strain;
    const p = r.principal;
    const k = (input.E * 1000) / (1 - input.nu ** 2);
    const reduction = input.type === 'rectangular'
      ? [`εx = εa = <b>${short(ex)}</b>,  εy = εc = <b>${short(ey)}</b>`,
        `γxy = 2εb − εa − εc = 2(${short(b)}) − ${paren(a)} − ${paren(c)} = <b>${fmt(gxy)}</b>`]
      : [`εx = εa = <b>${short(ex)}</b>`,
        `εy = (2εb + 2εc − εa)/3 = (2(${short(b)}) + 2(${short(c)}) − ${paren(a)})/3 = <b>${fmt(ey)}</b>`,
        `γxy = 2(εb − εc)/√3 = 2(${short(b)} − ${paren(c)})/√3 = <b>${fmt(gxy)}</b>`];
    return steps([
      ...reduction,
      `centre = (εx + εy)/2 = ${fmt(p.avg)};  R = √(${paren((ex - ey) / 2)}² + ${paren(gxy / 2)}²) = ${fmt(p.R)}`,
      `ε1 = centre + R = <b>${fmt(p.e1)}</b>,  ε2 = centre − R = <b>${fmt(p.e2)}</b> µε`,
      p.isotropic ? 'θp: undefined because R = 0'
        : `θp1 = ½·atan2(γxy, εx − εy) = ½·atan2(${short(gxy)}, ${short(ex - ey)}) = <b>${fmt(p.thetaP1)}°</b>`,
      `E/(1 − ν²) = ${fmt(k, 1)} MPa`,
      `σ1 = ${fmt(k, 1)} × (${short(p.e1)} + ${input.nu} × ${paren(p.e2)}) × 10⁻⁶ = <b>${fmt(r.s1)} MPa</b>`,
      `σ2 = ${fmt(k, 1)} × (${short(p.e2)} + ${input.nu} × ${paren(p.e1)}) × 10⁻⁶ = <b>${fmt(r.s2)} MPa</b>`,
    ]);
  }

  function renderRosette() {
    const input = state.rosette;
    const angles = ROSETTES[input.type].angles;
    ['a', 'b', 'c'].forEach((g, i) => { $(`e${g}-label`).innerHTML = `ε<sub>${g}</sub> gauge at ${angles[i]}°`; });
    const preset = MATERIALS.findIndex(([, E, nu]) => E === input.E && nu === input.nu);
    $('material').value = String(Math.max(preset, 0));

    let r;
    try {
      r = analyzeRosette(input);
    } catch (err) {
      showError('rosette-error', `${err.message}. The graphs show the last valid input.`);
      return;
    }
    showError('rosette-error', '');
    rosetteResult = r;
    const p = r.principal;
    const angle = (a) => (a === null ? 'any' : `${fmt(a)}°`);

    $('rosette-results').innerHTML = resultTable([
      {
        title: 'Strain components',
        rows: [['εx', fmt(r.strain.ex), 'µε'], ['εy', fmt(r.strain.ey), 'µε'],
          ['γxy (engineering)', fmt(r.strain.gxy), 'µε'], ['εz (out of plane)', fmt(r.ez), 'µε']],
      },
      {
        title: 'Principal strains',
        rows: [['ε1', fmt(p.e1), 'µε'], ['direction θp1', angle(p.thetaP1), ''],
          ['ε2', fmt(p.e2), 'µε'], ['direction θp2', angle(p.thetaP2), ''], ['γmax (in-plane)', fmt(p.gammaMax), 'µε']],
        note: p.isotropic ? 'Equal strain in every direction: no unique principal axis.' : '',
      },
      {
        title: 'Principal stresses (plane stress)',
        rows: [['σ1', fmt(r.s1), 'MPa'], ['σ2', fmt(r.s2), 'MPa'],
          ['τmax (in-plane)', fmt(r.tauMax), 'MPa'], ['τ absolute max', fmt(r.tauAbsMax), 'MPa']],
        note: 'Principal stress directions are the same as θp1 and θp2 (isotropic material).',
      },
      {
        title: 'Stress components',
        rows: [['σx', fmt(r.stress.sx), 'MPa'], ['σy', fmt(r.stress.sy), 'MPa'], ['τxy', fmt(r.stress.txy), 'MPa']],
      },
    ]) + '<button type="button" class="primary" id="to-stress">Analyse these stresses in 2D →</button>';
    $('to-stress').addEventListener('click', () => {
      stopAnimation();
      state.stress = { ...r.stress, theta: p.thetaP1 ?? 0 };
      syncStressInputs();
      renderStress();
      showTab('stress');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    $('rosette-working').innerHTML = rosetteWorking(input, r);

    const phiStrain = strainAt(r.strain, input.phi);
    $('phi').value = input.phi;
    $('phi-out').textContent = `${short(input.phi, 1)}°  reads  ${fmt(phiStrain, 1)} µε`;
    rosetteView.render({ angles, readings: input.readings, principal: p, phi: input.phi, phiStrain });

    const point = (a) => ({ x: strainAt(r.strain, a), y: halfShearAt(r.strain, a) });
    mohrStrain.render({
      center: p.avg, radius: p.isotropic ? 0 : p.R, theta: input.phi,
      ref: point(0), current: point(input.phi),
      markers: angles.map((a, i) => ({ ...point(a), label: 'abc'[i] })),
      xName: 'ε', yName: 'γ/2', unit: 'µε', decimals: 1, defaultSpan: 1000,
      angleName: '2φ', angleSymbol: 'φ', showPrincipalArc: !p.isotropic,
      labels: { current: 'φ', opposite: 'φ+90°', p1: 'ε1', p2: 'ε2', ref: 'X', refOpp: 'Y' },
    });

    principalElement.render({
      theta: p.thetaP1 ?? 0, sx1: r.s1, sy1: r.s2, txy1: 0,
      maxMag: Math.max(Math.abs(r.s1), Math.abs(r.s2)),
      axisNames: ['1', '2'], angleName: 'θp1',
      labels: { sx: `σ1 = ${fmt(r.s1)} MPa`, sy: `σ2 = ${fmt(r.s2)} MPa`, txy: 'τ = 0' },
    });
  }

  function syncRosetteInputs() {
    const input = state.rosette;
    document.querySelector(`input[name="rtype"][value="${input.type}"]`).checked = true;
    ['ea', 'eb', 'ec'].forEach((id, i) => { $(id).value = trim(input.readings[i]); });
    $('E').value = trim(input.E);
    $('nu').value = trim(input.nu);
    for (const id of ['ea', 'eb', 'ec', 'E', 'nu']) $(id).setAttribute('aria-invalid', 'false');
  }

  MATERIALS.forEach(([name, E, nu], i) => {
    const option = new Option(E === null ? name : `${name} (${E} GPa, ${nu})`, String(i));
    $('material').add(option);
  });
  $('material').addEventListener('change', (e) => {
    const [, E, nu] = MATERIALS[Number(e.target.value)];
    if (E === null) return;
    Object.assign(state.rosette, { E, nu });
    syncRosetteInputs();
    renderRosette();
  });
  document.querySelectorAll('input[name="rtype"]').forEach((radio) =>
    radio.addEventListener('change', () => { state.rosette.type = radio.value; renderRosette(); }));
  ['ea', 'eb', 'ec'].forEach((id, i) => $(id).addEventListener('input', () => {
    state.rosette.readings[i] = readNumber($(id));
    renderRosette();
  }));
  for (const key of ['E', 'nu']) {
    $(key).addEventListener('input', () => { state.rosette[key] = readNumber($(key)); renderRosette(); });
  }
  $('phi').addEventListener('input', (e) => { state.rosette.phi = Number(e.target.value); renderRosette(); });
  $('rosette-form').addEventListener('submit', (e) => e.preventDefault());

  /* ───────────── 3. validation ───────────── */

  const QUANTITIES = {
    s1: ['σ1', 'MPa'], s2: ['σ2', 'MPa'], thetaP1: ['θp1', '°'], thetaP2: ['θp2', '°'],
    tauMax: ['τmax (in-plane)', 'MPa'], thetaS1: ['θs', '°'], tauAbsMax: ['τ absolute max', 'MPa'],
    sx1: ['σx′', 'MPa'], sy1: ['σy′', 'MPa'], txy1: ['τx′y′', 'MPa'],
    ex: ['εx', 'µε'], ey: ['εy', 'µε'], gxy: ['γxy', 'µε'], e1: ['ε1', 'µε'], e2: ['ε2', 'µε'],
    gammaMax: ['γmax', 'µε'], ez: ['εz', 'µε'], sx: ['σx', 'MPa'], sy: ['σy', 'MPa'], txy: ['τxy', 'MPa'],
  };

  function describeInput(input) {
    if (!input.type) {
      return `σx = ${fmt(input.sx, 0)}, σy = ${fmt(input.sy, 0)}, τxy = ${fmt(input.txy, 0)} MPa, θ = ${input.theta}°`;
    }
    const [a, b, c] = input.readings;
    return `${ROSETTES[input.type].label}: εa = ${fmt(a, 0)}, εb = ${fmt(b, 0)}, εc = ${fmt(c, 0)} µε; E = ${input.E} GPa, ν = ${input.nu}`;
  }

  function renderValidation() {
    const cases = [...V.stress, ...V.rosette];
    let checks = 0;
    let passed = 0;
    $('validation-list').innerHTML = cases.map((testCase) => {
      const rows = V.compareCase(testCase);
      const ok = rows.every((r) => r.pass);
      checks += rows.length;
      passed += rows.filter((r) => r.pass).length;
      const show = (v) => (v === null ? 'undefined' : fmt(v, 3));
      return `
        <article class="card case">
          <h3><span class="badge ${ok ? 'pass' : 'fail'}">${ok ? 'PASS' : 'FAIL'}</span> ${testCase.id}: ${testCase.title}</h3>
          <p class="note">${describeInput(testCase.input)}</p>
          <table class="compare">
            <thead><tr><th>Quantity</th><th>Hand</th><th>App</th><th>|Difference|</th><th></th></tr></thead>
            <tbody>${rows.map((r) => `
              <tr>
                <th scope="row">${QUANTITIES[r.key][0]} <small>${QUANTITIES[r.key][1]}</small></th>
                <td>${show(r.expected)}</td><td>${show(r.computed)}</td>
                <td>${r.expected === null || r.computed === null ? '–' : Math.abs(r.computed - r.expected).toFixed(4)}</td>
                <td class="${r.pass ? 'ok' : 'bad'}">${r.pass ? '✓' : '✗'}</td>
              </tr>`).join('')}
            </tbody>
          </table>
          <button type="button" data-load="${testCase.id}">Load into calculator</button>
        </article>`;
    }).join('');
    $('validation-summary').textContent =
      `${passed} of ${checks} checks pass across ${V.stress.length} stress cases and ${V.rosette.length} rosette cases (tolerance ±${V.TOLERANCE}).`;
    $('validation-summary').classList.toggle('bad', passed !== checks);
  }

  $('validation-list').addEventListener('click', (e) => {
    const id = e.target.dataset?.load;
    if (!id) return;
    const testCase = [...V.stress, ...V.rosette].find((c) => c.id === id);
    if (testCase.input.type) {
      state.rosette = { ...testCase.input, readings: [...testCase.input.readings], phi: state.rosette.phi };
      syncRosetteInputs();
      renderRosette();
      showTab('rosette');
    } else {
      stopAnimation();
      state.stress = { ...testCase.input };
      syncStressInputs();
      renderStress();
      showTab('stress');
    }
    window.scrollTo({ top: 0 });
  });

  /* ───────────── 4. theory ───────────── */

  window.createStressElement($('sign-diagram')).render({
    theta: 0, sx1: 1, sy1: 0.8, txy1: 0.7, maxMag: 1, plain: true,
    labels: { sx: '+σx', sy: '+σy', txy: '+τxy' },
  });
  $('sign-diagram').setAttribute('viewBox', '80 30 390 390'); // crop the empty margin

  /* ───────────── tabs ───────────── */

  const tabButtons = [...document.querySelectorAll('[role="tab"]')];
  function showTab(name) {
    if (!tabButtons.some((b) => b.dataset.tab === name)) name = 'stress';
    for (const button of tabButtons) {
      const active = button.dataset.tab === name;
      button.setAttribute('aria-selected', String(active));
      $(`panel-${button.dataset.tab}`).hidden = !active;
    }
    if (location.hash !== `#${name}`) history.replaceState(null, '', `#${name}`);
    redraw(); // graphics size themselves to the visible width
  }
  function redraw() {
    if (!$('panel-stress').hidden) renderStress();
    if (!$('panel-rosette').hidden) renderRosette();
  }
  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(redraw);
  });
  tabButtons.forEach((b) => b.addEventListener('click', () => { stopAnimation(); showTab(b.dataset.tab); }));
  window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));

  /* ───────────── start ───────────── */

  syncStressInputs();
  syncRosetteInputs();
  renderStress();
  renderRosette();
  renderValidation();
  showTab(location.hash.slice(1)); // redraws the visible tab at its real size
})();
