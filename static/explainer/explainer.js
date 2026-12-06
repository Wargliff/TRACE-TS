/* TRACE-TS explainer: the scenes. One stage: the sensor window stays on the left (top on phones) for chapters
   1-8; a single-column panel beside it changes from scene to scene, and objects carry over between scenes
   (regions -> records -> teacher trace -> training target; R2 -> the student's O1). Data: window.TRACE_XP_DATA
   (UCI-HAR test window s1974). Units are the stage viewBox: 1200 wide (480 on phones); height follows content. */
(function () {
  'use strict';
  const X = window.XP, D = window.TRACE_XP_DATA;
  const host = document.getElementById('explainer');
  if (!X || !D || !host) return;
  const { el, sv, clamp, ease, lerp, parseTrace, TBAND, tWords } = X;

  const TEACH = parseTrace(D.teacher), STUD = parseTrace(D.student);
  const byId = (arr, id) => arr.find(o => o.id === id);
  const T_CHAIN = byId(TEACH.inf, 'I1');                    // I1: O1, O2, O3 (all gyro_x, records R1-R3)
  const S_INF = byId(STUD.inf, 'I1');                       // I1: O1, O3
  const S_O1 = byId(STUD.obs, 'O1'), S_O3 = byId(STUD.obs, 'O3');
  const ROW_ORDER = { wide: ['gyro_x', 'total_acc_y', 'gyro_z', 'body_acc_z'], tall: ['total_acc_y', 'gyro_z', 'body_acc_z', 'gyro_x'] };
  let ROWS = ROW_ORDER.wide;
  const STEPS = D.steps;
  const R2 = D.records[1];
  const NOEV = parseTrace(D.noevidence);
  /* the paper's own marks: Figure 1's snowflake (frozen) and flame (trained); Figure 2's green (right) and red (wrong) */
  const ICON = {
    frozen: '<svg class="xp-ic" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="#3b8fd9" stroke-width="2.1" stroke-linecap="round"><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/><path d="M9.6 4.3 12 6.4l2.4-2.1M9.6 19.7 12 17.6l2.4 2.1M4.3 10.4l3-.9-.7-3M19.7 13.6l-3 .9.7 3M4.3 13.6l3 .9-.7 3M19.7 10.4l-3-.9.7-3"/></g></svg>',
    trained: '<svg class="xp-ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ee6a24" d="M12 1.6c1.3 3.6 5.7 5.7 5.7 11.2 0 4.6-2.7 8.1-5.7 8.1s-5.7-3.5-5.7-8.1c0-2.6 1.1-4.3 2.4-5.5.2 1.9 1.1 3.2 2.3 3.7-.3-3.4.1-6.5 1-9.4z"/><path fill="#ffc43a" d="M12 11.3c1.1 1.7 2.7 2.8 2.7 5.2a2.7 2.7 0 0 1-5.4 0c0-1.7 1.2-2.6 2-3.6.1.9.4 1.5 1 1.8-.3-1.2 0-2.3-.3-3.4z"/></svg>',
    right: '<svg class="xp-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#00890D"/><path d="m7 12.4 3.2 3.2L17 8.8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    wrong: '<svg class="xp-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#E71212"/><path d="m8.2 8.2 7.6 7.6m0-7.6-7.6 7.6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>'
  };

  const SCENES = [
    { key: 'window', name: 'Window', dur: 4.8, headline: 'We follow one 2.56-second window from a wearable sensor.' },
    { key: 'problem', name: 'Problem', dur: 7.2, headline: 'Without evidence, the answer can be right while the reasoning points at nothing.' },
    { key: 'evidence', name: 'Evidence', dur: 7.8, headline: 'For training, a region counts as evidence only where two attribution methods agree.' },
    { key: 'records', name: 'Records', dur: 7.8, headline: 'The top ten regions become records: channel, steps, strength and values.' },
    { key: 'teacher', name: 'Teacher', dur: 9.6, headline: 'A teacher model turns the records into a trace that cites them.' },
    { key: 'student', name: 'Student', dur: 9.6, headline: 'A 4B-parameter student learns to write that trace from the full window.' },
    { key: 'inference', name: 'Inference', dur: 8.4, headline: 'At inference the student reads all nine channels and writes the trace.' },
    { key: 'check', name: 'Check', dur: 9, headline: 'Each observation names a channel and a time span you can check.' },
    { key: 'results', name: 'Results', dur: 6.6, headline: 'Averaged over seven benchmarks, TRACE-TS has the best accuracy of the methods tested.' }
  ];

  /* Paper Table 1: average accuracy over the seven benchmarks. */
  const BARS = [['TRACE-TS (Gemma 4 4B)', 84.43, true], ['MantisV2', 81.14], ['Attend & Discriminate', 80.10], ['SensorLLM', 66.73], ['OpenTSLM (fine-tuned)', 54.73]];

  const LAYOUTS = {
    wide: { VW: 1200, VH: 675, head: [44, 28, 1112], cap: [44, 92], labX: 44, x0: 168, x1: 600, rowY: [204, 304, 404, 504], amp: 74, axisY: 566,
      panel: [684, 100, 472], lane: 118 },
    tall: { VW: 480, VH: 900, head: [22, 18, 436], cap: [22, 120], labX: 22, x0: 146, x1: 458, rowY: [206, 264, 322, 380], amp: 40, axisY: 416,
      panel: [22, 456, 436], lane: 0 }
  };

  /* ---------- DOM skeleton ---------- */
  const stage = el('div', { class: 'xp-stage', tabindex: '0', role: 'group', 'aria-roledescription': 'animation',
    'aria-label': 'Animated walkthrough of TRACE-TS on one sensor window. Space plays or pauses; arrow keys change chapter.' });
  const svg = sv('svg', { class: 'xp-svg', 'aria-hidden': 'true' });
  const layer = el('div', { class: 'xp-layer' });
  stage.append(svg, layer);
  const ctrl = el('div', { class: 'xp-ctrl' });
  host.append(stage, ctrl);

  let L = null, E = {}, built = false, wide = true;
  /* Positions are in stage units (calc with --u), so they scale with the stage width only and the stage
     height can follow the measured content. box() measures; B() returns the cached measurement. */
  const pos = (n, x, y, w) => { n.style.left = `calc(var(--u) * ${x})`; n.style.top = `calc(var(--u) * ${y})`; if (w != null) n.style.width = `calc(var(--u) * ${w})`; };
  const shift = (n, dx, dy) => { n.style.transform = (dx || dy) ? `translate(calc(var(--u) * ${dx.toFixed(2)}), calc(var(--u) * ${dy.toFixed(2)}))` : ''; };
  const mk = (x, y, w, h) => ({ x, y, w, h, r: x + w, b: y + h, cx: x + w / 2, cy: y + h / 2 });
  const box = n => { const r = n.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = L.VW / s.width;
    return mk((r.left - s.left) * k, (r.top - s.top) * k, r.width * k, r.height * k); };
  const B = n => n._b || (n._b = box(n));
  const Xs = s => L.x0 + (s / (STEPS - 1)) * (L.x1 - L.x0);
  const rowOf = ch => ROWS.indexOf(ch);
  const regRect = (ch, s, e) => { const i = rowOf(ch); if (i < 0) return null; const y = L.rowY[i]; return mk(Xs(s - 0.5), y - L.amp / 2 - 6, Xs(e + 0.5) - Xs(s - 0.5), L.amp + 12); };
  const f1 = v => v.toFixed(1);
  /* curves with horizontal (hc) or vertical (vc) end tangents, in either direction */
  const hc = (x1, y1, x2, y2) => { const d = (x2 - x1) / 2; return `M${f1(x1)} ${f1(y1)}C${f1(x1 + d)} ${f1(y1)} ${f1(x2 - d)} ${f1(y2)} ${f1(x2)} ${f1(y2)}`; };
  const vc = (x1, y1, x2, y2) => { const d = (y2 - y1) / 2; return `M${f1(x1)} ${f1(y1)}C${f1(x1)} ${f1(y1 + d)} ${f1(x2)} ${f1(y2 - d)} ${f1(x2)} ${f1(y2)}`; };
  /* orthogonal route through points with rounded corners (radius r) */
  const ortho = (pts, r) => {
    let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
      const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), rr = Math.min(r, l1 / 2, l2 / 2);
      const p = [bx - (bx - ax) / (l1 || 1) * rr, by - (by - ay) / (l1 || 1) * rr], q = [bx + (cx - bx) / (l2 || 1) * rr, by + (cy - by) / (l2 || 1) * rr];
      d += `L${f1(p[0])} ${f1(p[1])}Q${f1(bx)} ${f1(by)} ${f1(q[0])} ${f1(q[1])}`;
    }
    const z = pts[pts.length - 1]; return d + `L${f1(z[0])} ${f1(z[1])}`;
  };
  const pathLen = p => { try { return p.getTotalLength(); } catch (e) { return 600; } };

  function H(tag, cls, props, kids) { const n = el(tag, Object.assign({ class: cls }, props || {}), kids); layer.append(n); return n; }
  function obsBox(o, cls) {
    const pat = el('span', { class: 'pat', text: o.pat });
    const n = H('div', 'xp-box ' + (cls || ''), {}, [el('div', { class: 'hd' }, [el('b', { text: o.id }), el('span', { class: 'ch', text: o.ch }), el('span', { text: tWords(o.t) + ', ' + o.cf })]), pat]);
    n._type = pat; n._full = o.pat; return n;
  }
  function infBox(inf) {
    const t = el('span', { text: inf.txt });
    const n = H('div', 'xp-box ink', {}, [el('div', { class: 'hd' }, [el('b', { text: inf.id }), el('span', { text: 'based on ' + inf.refs.join(', ') })]), t]);
    n._type = t; n._full = inf.txt; return n;
  }
  const link = (cls, parent) => { const p = sv('path', { class: 'link' + (cls ? ' ' + cls : '') }); (parent || E.gOver).append(p); return p; };

  function build() {
    wide = host.getBoundingClientRect().width >= 760;
    L = LAYOUTS[wide ? 'wide' : 'tall'];
    ROWS = ROW_ORDER[wide ? 'wide' : 'tall'];
    stage.dataset.layout = wide ? 'wide' : 'tall';
    L.H = L.VH; stage.style.aspectRatio = `${L.VW} / ${L.H}`;
    svg.setAttribute('viewBox', `0 0 ${L.VW} ${L.H}`);
    svg.replaceChildren(); layer.replaceChildren(); E = {};
    const [px, py, pw] = L.panel;

    /* headline (two copies for the change between scenes) */
    E.h = [H('p', 'xp-h'), H('p', 'xp-h')];
    E.h.forEach(n => pos(n, L.head[0], L.head[1], L.head[2]));

    /* ---- window: rows, labels, axis ---- */
    E.cap = H('div', 'xp-lab xp-ww', { text: 'UCI-HAR, test window s1974, 4 of its 9 channels, 128 steps at 50 Hz' });
    pos(E.cap, L.cap[0], L.cap[1], L.VW - 2 * L.cap[0]);
    const gReg = sv('g'), gSig = sv('g'), gTop = sv('g'); E.gOver = sv('g');
    svg.append(gReg, gSig, gTop, E.gOver);
    E.rows = ROWS.map((ch, i) => {
      const v = D.signals[ch], lo = Math.min(...v), hi = Math.max(...v), y = L.rowY[i];
      const d = v.map((val, t) => (t ? 'L' : 'M') + Xs(t).toFixed(1) + ' ' + (y + L.amp / 2 - (val - lo) / (hi - lo || 1) * L.amp).toFixed(1)).join('');
      const base = sv('line', { class: 'base', x1: L.x0, x2: L.x1, y1: y + L.amp / 2 + 5, y2: y + L.amp / 2 + 5 });
      const p = sv('path', { class: 'sig', d });
      gSig.append(base, p);
      const lab = H('div', 'xp-ch', { text: ch }); pos(lab, L.labX, y - 10);
      return { p, base, lab, len: 0 };
    });
    const ax = sv('g');
    ax.append(sv('line', { class: 'axis', x1: L.x0, x2: L.x1, y1: L.axisY, y2: L.axisY }));
    [0, 32, 64, 96, 127].forEach(s => ax.append(sv('line', { class: 'axis', x1: Xs(s), x2: Xs(s), y1: L.axisY, y2: L.axisY + 5 })));
    [[0, '0', 'start'], [64, '64', 'middle'], [127, '128 steps', 'end']].forEach(([s, t, a]) => ax.append(sv('text', { class: 'axtext', x: Xs(s), y: L.axisY + 22, 'text-anchor': a }, [document.createTextNode(t)])));
    gSig.append(ax); E.axis = ax;
    const midY = (L.rowY[1] + L.rowY[2]) / 2;
    E.src = wide ? [L.x1 + 10, midY] : [L.x0 + (L.x1 - L.x0) / 2, L.axisY + 32];   // where arrows leave the window

    /* ---- attribution regions (all above the p90 threshold, on drawn rows) and the top ten ---- */
    const maxImp = Math.max(...D.regions.map(r => r.imp));
    E.regs = D.regions.filter(r => rowOf(r.ch) >= 0).map(r => {
      const R = regRect(r.ch, r.s, r.e), n = sv('rect', { class: 'reg', x: R.x, y: R.y, width: R.w, height: R.h, rx: 2 });
      gReg.append(n); return { n, a: 0.12 + 0.3 * r.imp / maxImp };
    });
    E.tops = D.records.map((r, k) => {
      const R = regRect(r.ch, r.s, r.e);
      if (!R) return { r, k, R: null };
      const fill = sv('rect', { class: 'top', x: R.x, y: R.y, width: R.w, height: R.h, rx: 2 });
      const line = sv('rect', { class: 'topline', x: R.x, y: R.y, width: R.w, height: R.h, rx: 2 });
      gTop.append(fill, line);
      const lab = H('div', 'xp-tag xp-rl', { text: r.id });
      pos(lab, clamp(R.x + R.w / 2 - 12, L.x0, L.x1 - 22), R.y - 21);
      return { r, k, R, fill, line, lab };
    });

    /* ---- 2 problem: the same student trained without attribution evidence (paper ablation), real output ---- */
    E.pr = {};
    E.pr.blk = H('div', 'xp-blk', { html: 'The same student, trained on traces written without evidence<small>an ablation in the paper</small>' });
    E.pr.lab = H('div', 'xp-tag', { text: 'Its output for this window, verbatim excerpt' });
    E.pr.o0 = obsBox(NOEV.obs[0], 'xp-bad');
    E.pr.inf = infBox(NOEV.inf[0]);
    E.pr.act = H('div', 'xp-act xp-good', { text: 'Activity: ' + NOEV.act });
    E.pr.note = H('div', 'xp-numlab xp-marks', { html: '<span>' + ICON.wrong + 'No channel, no time span</span><span>' + ICON.right + 'Right activity</span>' });
    E.pr.feed = link('grey'); E.pr.toI = link('grey');
    E.pr.dash = sv('path', { class: 'dash' }); E.gOver.append(E.pr.dash);

    /* ---- 3 evidence ---- */
    E.ev = {};
    E.ev.clf = H('div', 'xp-blk', { html: 'Expert classifier<small>Attend &amp; Discriminate</small>' });
    E.ev.pred = H('div', 'xp-act', { text: D.activity });
    E.ev.leg = H('div', 'xp-numlab', { text: 'Integrated Gradients and SHAP, fused by their geometric mean, mark the steps behind this answer.' });
    E.ev.note = H('div', 'xp-numlab', { html: 'Grey: above the 90th percentile. <span style="color:var(--accent)">Crimson</span>: the ten strongest.' });
    pos(E.ev.clf, px, py + 40, 230); pos(E.ev.pred, px + 290, py + 52);
    E.ev.in = link('grey'); E.ev.out = link('grey'); E.ev.back = link();

    /* ---- 4 records ---- */
    E.rc = {};
    E.rc.title = H('div', 'xp-lab', { text: 'Records sent to the teacher' }); pos(E.rc.title, px, py + 4);
    E.rc.list = H('div', 'xp-recs'); pos(E.rc.list, px, py + 30, pw);
    E.rc.rows = D.records.map(r => {
      const row = el('div', { class: 'xp-rec' }, [el('b', { text: r.id }), el('span', { class: 'ch', text: r.ch }),
        el('span', { class: 'meta', text: (r.s === r.e ? 'step ' + r.s : 'steps ' + r.s + '–' + r.e) + ', ' + tWords(r.t) + ', ' + r.cf })]);
      E.rc.list.append(row); return row;
    });
    E.rc.r9 = H('div', 'xp-tag xp-ww', { text: 'R9 is on gyro_y, not drawn.' });
    /* R2 opened up: its strength and the values sent with it (region +/-2 steps, at most 12 points, as in the teacher prompt) */
    E.rc.card = H('div', 'xp-box lit');
    E.rc.card.append(el('div', { class: 'hd' }, [el('b', { text: R2.id }), el('span', { class: 'ch', text: R2.ch }), el('span', { text: 'steps ' + R2.s + '–' + R2.e + ', fused strength ' + R2.imp.toFixed(2) })]));
    const vals = D.signals[R2.ch].slice(Math.max(0, R2.s - 2), R2.e + 3);
    const sub = vals.length > 12 ? Array.from({ length: 12 }, (_, j) => vals[Math.round(j * (vals.length - 1) / 11)]) : vals;
    E.rc.card.append(el('div', { class: 'xp-lab xp-ww', style: 'margin-top:calc(var(--u)*4)', text: 'Values sent with it: ' + sub.map(v => v.toFixed(2)).join(', ') }));
    E.rc.fly = D.records.map(() => { const n = sv('rect', { class: 'top', rx: 2 }); E.gOver.append(n); return n; });
    E.rc.lead = link();

    /* ---- 5 teacher ---- */
    E.te = {};
    E.te.in = H('div', 'xp-box', {}, [el('div', { class: 'hd' }, [el('b', { text: 'R1–R10' }), el('span', { text: 'ten records' })]), el('span', { class: 'xp-lab xp-ww', text: 'and the classifier’s label: ' + D.activity })]);
    E.te.blk = H('div', 'xp-blk', { html: 'Teacher LLM<small>Qwen 3.5-122B-A10B</small>' });
    E.te.lab = H('div', 'xp-tag', { text: 'Teacher trace, verbatim excerpt' });
    E.te.obs = T_CHAIN.refs.map(id => obsBox(byId(TEACH.obs, id)));
    E.te.inf = infBox(T_CHAIN);
    E.te.more = H('div', 'xp-tag', { text: '+ 7 more observations and a synthesis' });
    E.te.act = H('div', 'xp-act', { text: 'Activity: ' + TEACH.act });
    E.te.a = link('grey'); E.te.down = link('grey');
    E.te.toR = T_CHAIN.refs.map(() => link());
    E.te.toI = T_CHAIN.refs.map(() => link('grey'));

    /* ---- 6 student training ---- */
    E.st = {};
    E.st.chips = H('div', 'xp-lab', { text: 'All 9 channels of the window' });
    E.st.enc = H('div', 'xp-blk frozen', { html: 'MantisV2 encoder ' + ICON.frozen + '<small>one embedding per channel</small>' });
    E.st.proj = H('div', 'xp-blk trained', { html: 'Projector ' + ICON.trained + '<small>concatenated embeddings in, memory out</small>' });
    E.st.toks = H('div', '', { style: 'display:flex;gap:calc(var(--u)*7);align-items:center' }, Array.from({ length: 8 }, () => el('i', { class: 'xp-tok' })));
    E.st.toklab = H('div', 'xp-lab', { text: 'Sensor memory: 8 tokens' });
    E.st.lm = H('div', 'xp-blk frozen xp-lm');
    E.st.lm.append(el('div', { class: 'xp-lmh', html: 'Gemma 4 4B decoder ' + ICON.frozen }));
    E.st.adapters = [];
    for (let i = 0; i < (wide ? 3 : 2); i++) {
      const ad = el('i', { class: 'xp-cell trained', html: ICON.trained + ' gated cross-attention' });
      E.st.adapters.push(ad);
      E.st.lm.append(el('div', { class: 'xp-layer-row' }, [ad, el('i', { class: 'xp-cell', text: 'self-attention' }), el('i', { class: 'xp-cell', text: 'feed-forward' })]));
    }
    E.st.lm.append(el('div', { class: 'xp-lmf', text: 'the same in every decoder layer' }));
    E.st.tgt = H('div', 'xp-lab xp-ww', { text: 'Target: the teacher’s trace and label, language-modelling loss' });
    E.st.leg = H('div', 'xp-numlab xp-marks', { html: '<span>' + ICON.trained + 'trained</span><span>' + ICON.frozen + 'frozen, as in the paper\u2019s Figure 1</span>' });
    E.st.links = [link('grey'), link('grey'), link('grey'), link('grey')];
    E.st.bus = E.st.adapters.map(() => link());
    E.st.feed = link('grey');

    /* ---- 7 inference ---- */
    E.in = {};
    E.in.blk = H('div', 'xp-blk trained', { html: 'TRACE-TS student<small>encoder, projector and adapted Gemma 4 4B</small>' });
    E.in.note = H('div', 'xp-numlab', { text: 'No classifier, attribution or teacher.' });
    E.in.lab = H('div', 'xp-tag', { text: 'Student output, verbatim excerpt' });
    E.in.o1 = obsBox(S_O1, 'ink');
    E.in.tags = H('div', '', { style: 'display:flex;flex-wrap:wrap;gap:calc(var(--u)*5)' });
    /* the cited observation (O3) goes first, so its links leave from the left edge without crossing other chips */
    const rest = STUD.obs.filter(o => o.id !== 'O1').sort((a, b) => (b.id === 'O3') - (a.id === 'O3'));
    E.in.tagEls = rest.map(o => {
      const t = el('span', { class: 'xp-chip' }, [el('b', { text: o.id + ' ' }), el('span', { text: o.ch })]);
      E.in.tags.append(t); return t;
    });
    E.in.o3 = E.in.tagEls[0];
    E.in.inf = infBox(S_INF);
    E.in.act = H('div', 'xp-act', { text: 'Activity: ' + STUD.act });
    E.in.scan = sv('line', { class: 'head' }); E.gOver.append(E.in.scan);
    E.in.feed = link('grey');
    E.in.toI = [link('grey'), link('grey')];

    /* ---- 8 check ---- */
    E.ck = {};
    const band = o => { const [a, b] = TBAND[o.t] || [0, 1]; return [Math.round(a * STEPS), Math.min(STEPS - 1, Math.round(b * STEPS))]; };
    E.ck.items = [S_O1, S_O3].map(o => {
      const [s, e] = band(o), R = regRect(o.ch, s, e);
      const rect = sv('rect', { class: 'band', x: R.x, y: R.y, width: R.w, height: R.h, rx: 2 });
      gTop.append(rect);
      const lab = H('div', 'xp-tag xp-rl', { text: o.id + (wide ? ', ' + tWords(o.t) : '') + ': steps ' + s + '–' + e });   // phones: shorter, to stay clear of the rows
      return { o, R, rect, lab, lead: link() };
    });
    const r2R = regRect(R2.ch, R2.s, R2.e);
    E.ck.ghost = sv('rect', { class: 'dash', x: r2R.x, y: r2R.y - 4, width: r2R.w, height: r2R.h + 8, rx: 2 }); E.gOver.append(E.ck.ghost);
    E.ck.note = H('div', 'xp-numlab', { html: 'Dashed: the teacher’s record R2, which the student never saw. O1 covers the same peak.' });

    /* ---- 9 results: the chart takes the stage ---- */
    E.rs = {};
    const cx0 = wide ? 44 : 22, cw = wide ? 1112 : 436, cy0 = wide ? 142 : 150;
    E.rs.title = H('div', 'xp-lab', { text: 'Average accuracy over seven wearable benchmarks, %' }); pos(E.rs.title, cx0, cy0);
    const nameW = wide ? 300 : 0, barX = cx0 + nameW, barMax = cw - nameW - 70, rowH = wide ? 62 : 70;
    E.rs.rows = BARS.map(([name, v, ours], i) => {
      const y = cy0 + 40 + i * rowH;
      const lab = H('div', 'xp-numlab xp-bigl' + (ours ? ' ours' : ''), { text: name }); pos(lab, cx0, wide ? y + 4 : y);
      const by = wide ? y + 8 : y + 26;
      const bar = sv('rect', { class: 'bar' + (ours ? ' ours' : ''), x: barX, y: by, height: wide ? 20 : 16, rx: 3, width: 0 }); E.gOver.append(bar);
      const val = H('div', 'xp-numlab xp-bigl', { text: v.toFixed(2) });
      return { lab, bar, val, v, by, barX, barMax };
    });
    E.rs.exp = H('div', 'xp-numlab xp-bigl', { html: 'Five experts rated the generated reasoning <b style="color:var(--fg)">4.26 / 5</b> overall.' });
    pos(E.rs.exp, cx0, cy0 + 40 + 5 * rowH + 10, cw);

    built = true;
    layoutPanels();
  }

  /* Panel items whose position depends on measured heights (wrapped text) are stacked here. */
  function layoutPanels() {
    if (!built) return;
    const [px, py, pw] = L.panel;
    const all = [...layer.querySelectorAll('*')];
    all.forEach(n => { n._b = null; });
    let y;
    [E.te.inf, E.in.o1, E.in.inf, ...E.te.obs].forEach(n => { if (n._type) n._type.textContent = n._full; shift(n, 0, 0); });
    shift(E.te.act, 0, 0);

    /* 2 problem */
    [E.pr.o0, E.pr.inf].forEach(n => { if (n._type) n._type.textContent = n._full; });
    y = py + 4;
    pos(E.pr.blk, px, y, pw); y += box(E.pr.blk).h + 26;
    pos(E.pr.lab, px, y); y += 24;
    pos(E.pr.o0, px, y, pw); y += box(E.pr.o0).h + 8;
    pos(E.pr.inf, px, y, pw); y += box(E.pr.inf).h + 12;
    pos(E.pr.act, px + pw - box(E.pr.act).w, y);
    pos(E.pr.note, px, y + 6, pw - box(E.pr.act).w - 16);

    /* 3 evidence */
    y = py + 40 + Math.max(box(E.ev.clf).h, box(E.ev.pred).h) + 22;
    pos(E.ev.leg, px, y, pw); y += box(E.ev.leg).h + 14;
    pos(E.ev.note, px, y, pw);

    /* 4 records */
    y = box(E.rc.list).b + 8;
    pos(E.rc.r9, px, y, pw); y += box(E.rc.r9).h + 12;
    pos(E.rc.card, px, y, pw);

    /* 5 teacher */
    y = py + 4;
    pos(E.te.in, px, y, pw * 0.46); pos(E.te.blk, px + pw * 0.56, y + 6, pw * 0.44);
    y += Math.max(box(E.te.in).h, box(E.te.blk).h) + 28;
    pos(E.te.lab, px, y); y += 24;
    E.te.obs.forEach(n => { pos(n, px, y, pw); y += box(n).h + 8; });
    pos(E.te.inf, px, y + 6, pw); y += box(E.te.inf).h + 20;
    pos(E.te.more, px, y + 8); pos(E.te.act, px + pw - box(E.te.act).w, y);
    const teInfY = box(E.te.inf).y, teActY = box(E.te.act).y, hInf = box(E.te.inf).h;

    /* 6 student; the teacher's I1 card and activity slide down into the training-target slot */
    y = py + 4;
    pos(E.st.chips, px, y); y += 26;
    pos(E.st.enc, px, y, pw); y += box(E.st.enc).h + 18;
    pos(E.st.proj, px, y, pw); y += box(E.st.proj).h + 14;
    pos(E.st.toks, px, y + 2); pos(E.st.toklab, px + 8 * 27 + 10, y + 3); y += 36;
    pos(E.st.lm, px, y, pw); y += box(E.st.lm).h + 22;
    pos(E.st.tgt, px, y, pw); y += box(E.st.tgt).h + 8;
    if (wide) { E.slotInf = y - teInfY; y += hInf + 10; } else E.slotInf = 0;
    E.slotAct = y - teActY; y += box(E.te.act).h + 14;
    pos(E.st.leg, px, y, pw);
    E.stBottom = box(E.st.leg).b;

    /* 7 inference / 8 check */
    y = py + 4;
    pos(E.in.blk, px, y, pw); y += box(E.in.blk).h + 8;
    pos(E.in.note, px, y, pw); y += box(E.in.note).h + 16;
    pos(E.in.lab, px, y); y += 24;
    pos(E.in.o1, px, y, pw); y += box(E.in.o1).h + 8;
    pos(E.in.tags, px, y, pw); y += box(E.in.tags).h + 12;
    pos(E.in.inf, px, y, pw); y += box(E.in.inf).h + 12;
    pos(E.in.act, px + pw - box(E.in.act).w, y);
    pos(E.ck.note, px, y + box(E.in.act).h + 14, pw);
    /* check-scene span labels: right-aligned to their band, inside the stage; below the band on the wide layout,
       above it on phones (where the bands sit on the lower rows) */
    E.ck.items.forEach(it => { const w = box(it.lab).w; pos(it.lab, clamp(it.R.r - w, L.labX, L.VW - 10 - w), wide ? it.R.b + 3 : it.R.y - 20); });

    /* 9 results: value labels at the bar ends */
    E.rs.rows.forEach(r => pos(r.val, r.barX + r.barMax * r.v / 100 + 10, wide ? r.by - 3 : r.by - 5));

    /* fit the stage height to the tallest stack, then cache every measurement */
    all.forEach(n => { n._b = null; });
    const bottom = Math.max(E.stBottom, ...[E.te.act, E.te.more, E.ck.note, E.in.act, E.rc.card, E.rs.exp, E.pr.note, E.pr.act, E.ev.note].map(n => box(n).b));
    L.H = Math.max(L.VH, Math.ceil(bottom + 26));
    stage.style.aspectRatio = `${L.VW} / ${L.H}`;
    svg.setAttribute('viewBox', `0 0 ${L.VW} ${L.H}`);
    all.forEach(n => { n._b = box(n); });
    E.rows.forEach(r => { r.len = pathLen(r.p); r.p.style.strokeDasharray = r.len; });
    paintNow();
  }

  /* ---------- render: every state is a function of the clock ---------- */
  let S = null, T_ = 0;
  const P = (key, a, b) => clamp((T_ - (S[key] + a)) / Math.max(1e-6, b - a), 0, 1);
  const Pe = (key, a, b) => ease(P(key, a, b));
  const op = (n, v) => { if (!n) return; n.style.opacity = v < 0.002 ? '0' : v.toFixed(3); n.style.visibility = v < 0.002 ? 'hidden' : ''; };
  const sop = (n, v) => { n.setAttribute('opacity', v < 0.002 ? 0 : v.toFixed(3)); n.style.visibility = v < 0.002 ? 'hidden' : ''; };
  const type = (n, k) => { if (n._type) n._type.textContent = k > 0 ? n._full : ''; };   // whole text, shown with its box
  const drawPath = (p, d, k, alpha) => { if (d !== p._d) { p.setAttribute('d', d); p._d = d; p._len = pathLen(p); } p.style.strokeDasharray = p._len; p.style.strokeDashoffset = p._len * (1 - k); sop(p, k > 0 ? (alpha == null ? 1 : alpha) : 0); };
  const vis = (inK, outK) => inK * (1 - outK);
  const intoBox = b => wide ? hc(E.src[0], E.src[1], b.x - 4, b.cy) : vc(E.src[0], E.src[1], b.x + 30, b.y - 4);
  const bracket = (y1, y2) => { const x = L.panel[0]; return `M${x - 2} ${f1(y1)}C${x - 18} ${f1(y1)} ${x - 18} ${f1(y2)} ${x - 2} ${f1(y2)}`; };

  function render(T, starts) {
    if (!built) return;
    T_ = T; S = starts;
    const [px, py, pw] = L.panel;

    /* headline: the old one fades out, then the new one fades in */
    let k = 0; for (let i = 0; i < SCENES.length; i++) if (T >= S[SCENES[i].key] - 1e-6) k = i;
    const cur = SCENES[k], fadeIn = P(cur.key, 0.16, 0.5), fadeOld = P(cur.key, 0, 0.16);
    const [hA, hB] = E.h;
    if (hA.textContent !== cur.headline) {
      if (hB.textContent === cur.headline) E.h.reverse(); else { hB.textContent = hA.textContent; hA.textContent = cur.headline; }
    }
    op(E.h[0], k === 0 ? Pe('window', 0, 0.5) : fadeIn); op(E.h[1], k === 0 ? 0 : 1 - fadeOld);

    /* window: draws in, leaves for the results chart */
    const gone = Pe('results', 0.1, 0.7);
    op(E.cap, Pe('window', 0, 0.5) * (1 - gone));
    E.rows.forEach((r, i) => {
      const kk = Pe('window', 0.3 + i * 0.18, 2.3 + i * 0.18);
      r.p.style.strokeDashoffset = r.len * (1 - kk);
      sop(r.p, 1 - gone);
      op(r.lab, Pe('window', 0.2 + i * 0.18, 0.7 + i * 0.18) * (1 - gone));
      sop(r.base, Pe('window', 0.2, 0.8) * (1 - gone));
    });
    sop(E.axis, Pe('window', 1.0, 1.6) * (1 - gone));

    /* 2 problem: the no-evidence student writes its trace; a dashed line toward the signal gives out */
    {
      const out = Pe('evidence', 0, 0.5);
      const bb = B(E.pr.blk), o0 = B(E.pr.o0), ib = B(E.pr.inf);
      drawPath(E.pr.feed, intoBox(bb), Pe('problem', 0.1, 0.7), 1 - out);
      op(E.pr.blk, vis(Pe('problem', 0.3, 0.8), out));
      op(E.pr.lab, vis(Pe('problem', 0.9, 1.2), out));
      op(E.pr.o0, vis(Pe('problem', 1.0, 1.3), out));
      type(E.pr.o0, P('problem', 1.1, 2.0));
      op(E.pr.inf, vis(Pe('problem', 2.1, 2.4), out));
      type(E.pr.inf, P('problem', 2.2, 3.4));
      drawPath(E.pr.toI, bracket(o0.cy, ib.cy), Pe('problem', 2.2, 2.7), 1 - out);
      op(E.pr.act, vis(Pe('problem', 3.5, 3.9), out));
      drawPath(E.pr.dash, wide ? hc(o0.x - 2, o0.cy, L.x1 + 16, L.rowY[1]) : vc(o0.x + 40, o0.y - 2, L.x1 - 60, L.axisY + 8), Pe('problem', 3.9, 4.8) * 0.55, (1 - Pe('problem', 4.5, 5.3)) * (1 - out));
      op(E.pr.note, vis(Pe('problem', 4.6, 5.0), out));
    }

    /* 3 evidence: the classifier answers, attribution marks the regions behind its answer */
    {
      const out = Pe('records', 0, 0.45);
      const bc = B(E.ev.clf), bp = B(E.ev.pred);
      drawPath(E.ev.in, intoBox(bc), Pe('evidence', 0.3, 0.8), 1 - out);
      op(E.ev.clf, vis(Pe('evidence', 0.4, 0.9), out));
      drawPath(E.ev.out, `M${bc.r + 4} ${bc.cy}L${bp.x - 6} ${bp.cy}`, Pe('evidence', 0.9, 1.2), 1 - out);
      op(E.ev.pred, vis(Pe('evidence', 1.1, 1.5), out));
      const back = wide ? hc(bc.x - 4, bc.b - 10, L.x1 + 6, L.rowY[0]) : vc(bc.x + 60, bc.y - 4, L.x1 - 60, L.axisY + 10);
      drawPath(E.ev.back, back, Pe('evidence', 1.5, 2.2), 0.8 * (1 - out));
      op(E.ev.leg, vis(Pe('evidence', 1.6, 2.1), out));
      op(E.ev.note, vis(Pe('evidence', 4.6, 5.1), out));
      const regOut = Pe('student', 0.3, 1.0);
      E.regs.forEach(r => sop(r.n, Pe('evidence', 2.0, 3.0) * r.a * (1 - regOut) * (1 - 0.5 * Pe('evidence', 3.2, 5.6))));
      E.tops.forEach(t => {
        if (!t.R) return;
        const a = 3.2 + t.k * 0.24, kk = Pe('evidence', a, a + 0.35);
        const chainLit = t.k < 3 ? Pe('teacher', 1.2 + t.k * 1.0, 1.6 + t.k * 1.0) : 0;
        const r2Lit = t.k === 1 ? Pe('records', 3.6, 4.0) * (1 - Pe('teacher', 0, 0.5)) : 0;
        const dimOthers = t.k >= 3 ? 0.55 * Pe('teacher', 0.8, 1.4) : 0;
        sop(t.fill, kk * (0.22 + 0.25 * Math.max(chainLit, r2Lit)) * (1 - regOut) * (1 - dimOthers));
        sop(t.line, kk * (1 - regOut) * (1 - dimOthers));
        op(t.lab, kk * (1 - regOut) * (1 - dimOthers));
      });
    }

    /* 4 records: each region flies into its row; R2 opens up with the values the teacher receives */
    {
      const out = Pe('teacher', 0, 0.45);
      op(E.rc.title, vis(Pe('records', 0.1, 0.5), out));
      op(E.rc.list, 1 - out);
      E.rc.rows.forEach((row, i) => {
        const a = 0.3 + i * 0.22, kk = Pe('records', a + 0.45, a + 0.75);
        op(row, kk * (1 - out));
        row.classList.toggle('on', (i < 3 && T >= S.records + 3.0) || (i === 1 && T >= S.records + 3.4));
        const fly = E.rc.fly[i], t = E.tops[i], f = P('records', a, a + 0.55);
        if (f > 0 && f < 1 && !out) {
          const rb0 = B(row), rb = { x: rb0.x, y: rb0.y, w: Math.min(44, rb0.w), h: rb0.h }, from = t.R || { x: L.x1 - 20, y: L.rowY[0], w: 10, h: 20 };
          const e = ease(f);
          fly.setAttribute('x', lerp(from.x, rb.x, e)); fly.setAttribute('y', lerp(from.y, rb.y, e));
          fly.setAttribute('width', lerp(from.w, rb.w, e)); fly.setAttribute('height', lerp(from.h, rb.h, e));
          sop(fly, (t.R ? 0.35 : 0.2) * (1 - e * 0.7));
        } else sop(fly, 0);
      });
      op(E.rc.r9, vis(Pe('records', 2.8, 3.2), out));
      op(E.rc.card, vis(Pe('records', 3.6, 4.2), out));
      /* leader from R2 on the plot to its card */
      const t2 = E.tops[1].R, cb = B(E.rc.card);
      const lead = wide ? ortho([[t2.cx, t2.y - 24], [t2.cx, L.lane], [px - 22, L.lane], [px - 22, cb.cy], [px - 2, cb.cy]], 10)
        : ortho([[t2.cx, t2.b + 2], [t2.cx, L.axisY + 34], [10, L.axisY + 34], [10, cb.cy], [px - 2, cb.cy]], 8);
      drawPath(E.rc.lead, lead, Pe('records', 3.7, 4.5), 1 - out);
    }

    /* 5 teacher */
    {
      const out = Pe('student', 0, 0.5);
      op(E.te.in, vis(Pe('teacher', 0.2, 0.7), out));
      op(E.te.blk, vis(Pe('teacher', 0.4, 0.9), out));
      const bi = B(E.te.in), bt = B(E.te.blk), bl = B(E.te.lab);
      drawPath(E.te.a, `M${bi.r + 4} ${bi.cy}L${bt.x - 6} ${bt.cy}`, Pe('teacher', 0.6, 0.9), 1 - out);
      drawPath(E.te.down, ortho([[bt.cx, bt.b + 3], [bt.cx, bl.y - 8], [bl.x + 60, bl.y - 8], [bl.x + 60, bl.y - 1]], 6), Pe('teacher', 0.9, 1.2), 1 - out);
      op(E.te.lab, vis(Pe('teacher', 1.0, 1.3), out));
      const ib = B(E.te.inf);
      E.te.obs.forEach((n, i) => {
        const a = 1.2 + i * 1.0;
        op(n, vis(Pe('teacher', a, a + 0.25), out));
        type(n, P('teacher', a + 0.1, a + 0.85));
        const t = E.tops[i].R, nb = B(n);
        /* wide: run in a lane above the plot and drop onto the record's label; phones: rise from below */
        const lane = L.lane + 2 + i * 5;
        const d = wide ? ortho([[nb.x - 2, nb.y + 16], [px - 30 - i * 8, nb.y + 16], [px - 30 - i * 8, lane], [t.cx, lane], [t.cx, t.y - 23]], 8)
          : vc(px + pw * 0.48 + i * 10, nb.y - 2, t.cx, t.b + 2);
        drawPath(E.te.toR[i], d, Pe('teacher', a + 0.2, a + 0.95), 0.85 * (1 - out));
        drawPath(E.te.toI[i], bracket(nb.cy, ib.cy), Pe('teacher', 4.4 + i * 0.12, 4.9 + i * 0.12), 1 - out);
      });
      /* I1 and the activity stay on into the student scene, where they slide into the training-target slot */
      const outI = Pe('inference', 0, 0.5), slide = Pe('student', 0.6, 1.8);
      op(E.te.inf, vis(Pe('teacher', 4.4, 4.7), wide ? outI : out));
      type(E.te.inf, P('teacher', 4.5, 6.4));
      shift(E.te.inf, 0, E.slotInf * slide);
      op(E.te.more, vis(Pe('teacher', 6.3, 6.7), out));
      op(E.te.act, vis(Pe('teacher', 6.8, 7.2), outI));
      shift(E.te.act, 0, E.slotAct * slide);
    }

    /* 6 student training */
    {
      const out = Pe('inference', 0, 0.5);
      const items = [[E.st.chips, 0.9], [E.st.enc, 1.1], [E.st.proj, 2.0], [E.st.toks, 2.7], [E.st.toklab, 2.9], [E.st.lm, 3.5], [E.st.tgt, 1.6], [E.st.leg, 6.2]];
      items.forEach(([n, a]) => op(n, vis(Pe('student', a, a + 0.45), out)));
      [...E.st.toks.children].forEach((c, i) => { c.style.opacity = Pe('student', 2.7 + i * 0.08, 2.9 + i * 0.08).toFixed(3); });
      const be = B(E.st.enc), bp = B(E.st.proj), bk = B(E.st.toks), bl = B(E.st.lm), bt = B(E.st.tgt);
      drawPath(E.st.feed, wide ? hc(E.src[0], E.src[1], be.x - 4, be.cy) : `M${E.src[0]} ${E.src[1]}L${be.cx} ${be.y - 26}`, Pe('student', 1.0, 1.5), 1 - out);
      drawPath(E.st.links[0], `M${be.cx} ${be.b + 2}L${bp.cx} ${bp.y - 4}`, Pe('student', 1.8, 2.1), 1 - out);
      drawPath(E.st.links[1], `M${bp.cx} ${bp.b + 2}L${bp.cx} ${bk.y - 3}`, Pe('student', 2.5, 2.8), 1 - out);
      E.st.bus.forEach((p, i) => { const c = B(E.st.adapters[i]), xb = bl.x - 14;
        drawPath(p, ortho([[bk.x + 10, bk.b + 2], [bk.x + 10, bk.b + 10], [xb, bk.b + 10], [xb, c.cy], [c.x - 3, c.cy]], 6), Pe('student', 3.6 + i * 0.15, 4.3 + i * 0.15), 0.9 * (1 - out)); });
      sop(E.st.links[2], 0);
      /* the loss: from the target slot up into the language model */
      drawPath(E.st.links[3], `M${px + pw * 0.75} ${bt.y - 3}L${px + pw * 0.75} ${bl.b + 4}`, Pe('student', 5.2, 5.7), 1 - out);
    }

    /* 7 inference */
    {
      const out = Pe('results', 0, 0.5);
      op(E.in.blk, vis(Pe('inference', 0.4, 0.9), out));
      op(E.in.note, vis(Pe('inference', 0.8, 1.2), out));
      const sk = P('inference', 0.7, 2.2);
      if (sk > 0 && sk < 1) { const x = lerp(L.x0, L.x1, ease(sk)); E.in.scan.setAttribute('x1', x); E.in.scan.setAttribute('x2', x); E.in.scan.setAttribute('y1', L.rowY[0] - L.amp / 2 - 10); E.in.scan.setAttribute('y2', L.rowY[3] + L.amp / 2 + 10); sop(E.in.scan, 0.8); }
      else sop(E.in.scan, 0);
      const bb = B(E.in.blk);
      drawPath(E.in.feed, wide ? hc(E.src[0], E.src[1], bb.x - 4, bb.cy) : `M${E.src[0]} ${E.src[1]}L${bb.cx} ${bb.y - 4}`, Pe('inference', 1.8, 2.3), 1 - out);
      op(E.in.lab, vis(Pe('inference', 2.1, 2.4), out));
      op(E.in.o1, vis(Pe('inference', 2.2, 2.5), out));
      type(E.in.o1, P('inference', 2.3, 3.2));
      E.in.tagEls.forEach((t, i) => op(t, vis(Pe('inference', 3.2 + i * 0.07, 3.4 + i * 0.07), out)));
      op(E.in.tags, 1 - out);
      op(E.in.inf, vis(Pe('inference', 4.0, 4.3), out));
      type(E.in.inf, P('inference', 4.1, 5.7));
      op(E.in.act, vis(Pe('inference', 6.0, 6.4), out));
      const ib = B(E.in.inf), o1 = B(E.in.o1), o3 = B(E.in.o3);
      drawPath(E.in.toI[0], bracket(o1.cy, ib.cy - 6), Pe('inference', 4.1, 4.6), 1 - out);
      drawPath(E.in.toI[1], bracket(o3.cy, ib.cy + 6), Pe('inference', 4.2, 4.7), 1 - out);
      /* the two cited observations are marked while their links show; crimson in the check scene */
      const inCheck = T >= S.check + 0.3 && T < S.results;
      E.in.o1.classList.toggle('lit', inCheck);
      E.in.o3.classList.toggle('cited', T >= S.inference + 4.2 && T < S.results);
      E.in.o3.classList.toggle('lit', T >= S.check + 2.2 && T < S.results);
    }

    /* 8 check */
    {
      const out = Pe('results', 0, 0.5);
      E.ck.items.forEach((it, i) => {
        const a = 0.4 + i * 1.8;
        sop(it.rect, Pe('check', a + 0.5, a + 1.1) * 0.28 * (1 - out));
        op(it.lab, vis(Pe('check', a + 0.8, a + 1.2), out));
        const src = i === 0 ? B(E.in.o1) : B(E.in.o3);
        let d;
        if (wide && i === 0) d = ortho([[src.x - 2, src.y + 16], [px - 30, src.y + 16], [px - 30, L.lane], [it.R.cx, L.lane], [it.R.cx, it.R.y - 2]], 8);   // O1: lane above the plot, into the band's top
        else if (wide) d = ortho([[src.x - 2, src.cy], [px - 30, src.cy], [px - 30, L.rowY[3]], [it.R.r + 3, L.rowY[3]]], 8);                         // O3: along the gutter into the band's side
        else d = vc(src.x + 20, src.y - 2, it.R.cx, it.R.b + 2);
        drawPath(it.lead, d, Pe('check', a, a + 0.7), 1 - out);
      });
      sop(E.ck.ghost, Pe('check', 4.0, 4.5) * (1 - out));
      op(E.ck.note, vis(Pe('check', 4.3, 4.8), out));
    }

    /* 9 results */
    {
      op(E.rs.title, Pe('results', 0.5, 0.9));
      E.rs.rows.forEach((r, i) => {
        const a = 0.7 + i * 0.22, kk = Pe('results', a, a + 0.6);
        op(r.lab, Pe('results', a - 0.1, a + 0.3));
        r.bar.setAttribute('width', (r.barMax * (r.v / 100) * kk).toFixed(1));
        sop(r.bar, kk > 0 ? 1 : 0);
        op(r.val, Pe('results', a + 0.5, a + 0.8));
      });
      op(E.rs.exp, Pe('results', 2.5, 3.0));
    }
  }

  let player = null;
  function paintNow() { if (player) player.paint(); }
  build();
  player = X.Player({ stage, ctrl }, SCENES, { render: (T, St) => render(T, St) });
  player.paint();

  /* review hooks: ?xpt=<seconds> holds the film at that time; ?xptheme=light|dark forces a theme; ?xpsolo hides the rest of the page */
  { const q = location.search, m = q.match(/[?&]xpt=([\d.]+)/), th = q.match(/[?&]xptheme=(light|dark)/);
    if (th) document.documentElement.dataset.theme = th[1];
    if (m) player.seek(parseFloat(m[1]));
    if (/[?&]xpsolo/.test(q)) document.querySelectorAll('header.hero, footer, main > :not(#how)').forEach(n => { n.hidden = true; n.style.display = 'none'; }); }

  /* rebuild on a layout switch or resize (positions of wrapped text are measured) */
  let rt = 0, lastW = host.getBoundingClientRect().width;
  new ResizeObserver(() => {
    const w = host.getBoundingClientRect().width;
    if (Math.abs(w - lastW) < 2) return; lastW = w;
    clearTimeout(rt); rt = setTimeout(build, 120);
  }).observe(host);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutPanels);
})();
