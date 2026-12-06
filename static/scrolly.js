/* TRACE-TS project page: the clip's reasoning, step by step.
   Left: the clip, cropped to the person. Right: the teacher's reference, then TRACE-TS's trace (verbatim, window
   s9025). When a step reaches the trigger line, the left side shows the frame for it, with a ring on the body part
   the step talks about. Before the first step and on the last one, the clip plays.
   Frames come from inside the 0.8 s sensor window (1.937 to 2.704 s; the clip runs at 10 frames a second). An
   observation's frame follows the moment its own text names ("at start", "midway", "after the main event"); an
   inference's frame follows the motion it describes. Rings follow the body part a step names: the channel's
   placement for an observation (rla right lower arm, lua left upper arm, rua right upper arm, back), or the body part
   an inference or the synthesis mentions. The person faces the camera, so their right arm is on the viewer's left.
   Coordinates are pixels of the 832 x 624 clip; the view shows the crop CROP. */
(function () {
  'use strict';
  const root = document.getElementById('scrolly');
  if (!root) return;
  const CROP = { x: 250, y: 200, w: 320, h: 240 };
  const WIN = [1.937, 2.704], GES = [1.0, 8.533];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TRACES = { model: "[OBSERVATION | id: O1]\nsensor: imu_rla_gyrx\ntemporal: early\npattern: sharp peak at start then drops immediately\nconfidence: high\n\n[OBSERVATION | id: O2]\nsensor: acc_lua^_accz\ntemporal: early\npattern: strong initial spike followed by rapid decline\nconfidence: high\n\n[OBSERVATION | id: O3]\nsensor: imu_back_accz\ntemporal: early\npattern: distinct rise peaking midway through this short window\nconfidence: high\n\n[OBSERVATION | id: O4]\nsensor: imu_rua_quat4\ntemporal: early\npattern: isolated single point deviation with no surrounding movement\nconfidence: moderate\n\n[OBSERVATION | id: O5]\nsensor: imu_back_magy\ntemporal: early\npattern: brief fluctuation appearing briefly before returning to baseline\nconfidence: moderate\n\n[OBSERVATION | id: O6]\nsensor: imu_back_accz\ntemporal: early\npattern: small bump occurring just after the main event ends\nconfidence: moderate\n\n[OBSERVATION | id: O7]\nsensor: imu_lla_gyrx\ntemporal: early\npattern: slight variation right at the beginning of the sequence\nconfidence: low\n\n[OBSERVATION | id: O8]\nsensor: imu_rua_quat2\ntemporal: early\npattern: minor blip in orientation data without sustained change\nconfidence: low\n\n[OBSERVATION | id: O9]\nsensor: imu_back_gyrz\ntemporal: early\npattern: tiny rotation detected only at the very start\nconfidence: low\n\n[OBSERVATION | id: O10]\nsensor: imu_back_accz\ntemporal: early\npattern: gradual return toward normal levels following the earlier peak\nconfidence: low\n\n[INFERENCE | id: I1]\nbased_on: O1, O2\ninference: the dominant arm rotates sharply while vertical acceleration spikes, indicating a lifting motion of an object from below\nconfidence: high\n\n[INFERENCE | id: I2]\nbased_on: O3, O6\ninference: the torso experiences a quick upward shift followed by stabilization, consistent with bringing a cup to the mouth\nconfidence: high\n\n[SYNTHESIS]\nbased_on: I1, I2\nThe primary signals show a coordinated lift where the right arm rotates rapidly while the trunk adjusts vertically. This specific combination of upper limb rotation and torso elevation matches the biomechanics of raising a vessel to drink. The brevity and lack of continuous rhythmic motion confirm a discrete drinking action rather than locomotion or static posture.\n\n[ACTIVITY]: Drink from Cup", teacher: "[OBSERVATION | id: O1]\nsensor: imu_back_accz\ntemporal: early\npattern: single sharp peak at the very start\nconfidence: high\n\n[OBSERVATION | id: O2]\nsensor: imu_back_accz\ntemporal: early\npattern: strong signal with highest point right at the beginning\nconfidence: high\n\n[OBSERVATION | id: O3]\nsensor: imu_rla_gyrx\ntemporal: early\npattern: long stretch of high activity peaking early\nconfidence: high\n\n[OBSERVATION | id: O4]\nsensor: imu_rla_gyrx\ntemporal: early\npattern: strongest signal on the entire record at the start\nconfidence: moderate\n\n[OBSERVATION | id: O5]\nsensor: imu_rua_quat2\ntemporal: early\npattern: noticeable rise in signal level initially\nconfidence: moderate\n\n[OBSERVATION | id: O6]\nsensor: acc_lua^_accz\ntemporal: early\npattern: distinct peak appearing shortly after the start\nconfidence: moderate\n\n[OBSERVATION | id: O7]\nsensor: acc_rua_accz\ntemporal: early\npattern: isolated small spike at the very first moment\nconfidence: low\n\n[OBSERVATION | id: O8]\nsensor: imu_rua_quat2\ntemporal: early\npattern: rising trend reaching a peak midway through the phase\nconfidence: low\n\n[OBSERVATION | id: O9]\nsensor: imu_back_gyry\ntemporal: early\npattern: single small spike with no further movement\nconfidence: low\n\n[OBSERVATION | id: O10]\nsensor: imu_back_accz\ntemporal: early\npattern: mild increase followed by stabilization later in the phase\nconfidence: low\n\n[INFERENCE | id: I1]\nbased_on: O1, O2, O3, O4\ninference: the back and right lower arm show immediate, intense rotational and vertical changes right at the start\nconfidence: high\n\n[INFERENCE | id: I2]\nbased_on: O5, O6, O7, O8\ninference: the upper arms exhibit coordinated lifting and tilting motions synchronized with the trunk movement\nconfidence: moderate\n\n[SYNTHESIS]\nbased_on: I1, I2\nThe data reveals a rapid, coordinated sequence where the torso and right arm initiate a strong upward rotation and lift simultaneously. This is immediately followed by synchronized upper arm movements suggesting a cup is raised to the mouth. The concentrated energy at the start followed by stabilization matches the biomechanics of bringing a vessel to the lips and drinking.\n\n[ACTIVITY]: Drink from Cup" };

  /* ---------- trace text -> nodes ---------- */
  const field = (b, k) => { const m = b.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : ''; };
  const list = x => x.split(/\s*,\s*/).filter(Boolean);
  function parse(text) {
    const out = { obs: {}, inf: {}, syn: null, act: '' , order: [] };
    for (const blk of text.trim().split(/\n\s*\n/)) {
      const b = blk.trim(); let m;
      if ((m = b.match(/^\[OBSERVATION \| id: (O\d+)\]/))) { out.obs[m[1]] = { id: m[1], ch: field(b, 'sensor'), pat: field(b, 'pattern'), cf: field(b, 'confidence') }; out.order.push(m[1]); }
      else if ((m = b.match(/^\[INFERENCE \| id: (I\d+)\]/))) out.inf[m[1]] = { id: m[1], refs: list(field(b, 'based_on')), txt: field(b, 'inference'), cf: field(b, 'confidence') };
      else if (b.startsWith('[SYNTHESIS]')) out.syn = { refs: list(field(b, 'based_on')), txt: b.replace(/^\[SYNTHESIS\]\s*/, '').replace(/^based_on:.*\n?/, '').trim() };
      else if ((m = b.match(/\[ACTIVITY\]:\s*(.*)/))) out.act = m[1].trim();
    }
    return out;
  }
  const TR = { teacher: parse(TRACES.teacher), student: parse(TRACES.model) };

  /* ---------- steps: what each one shows on the clip ---------- */
  const P = {   // body-part places per frame: centre x, centre y, radius x, radius y (checked on zoomed frames)
    20: { rla: [378, 400, 28, 13], lua: [476, 370, 17, 22], trunk: [425, 368, 19, 24] },
    21: { rua: [372, 337, 20, 20], lua: [475, 372, 17, 22], trunk: [423, 370, 20, 26] },
    23: { arm: [374, 360, 36, 46], cup: [431, 403, 12, 10], trunk: [430, 366, 19, 23] },
    26: { trunk: [428, 401, 22, 19] },
    27: { torso: [425, 400, 24, 22], cup: [396, 369, 11, 11], rua: [340, 320, 24, 23] }
  };
  const M = (f, part, label, lx, ly, side) => ({ ring: P[f][part], label, lx, ly, side });
  /* the back sensor sits behind the trunk; the camera sees the front, so its ring is on the trunk */
  const STEPS = [
    { id: 't1', who: 'teacher', nodes: ['O1', 'O2', 'O3', 'O4', 'I1'], frame: 20, cap: 'start of the window',
      marks: [M(20, 'trunk', 'back sensor', 506, 300, 'r'), M(20, 'rla', 'right lower arm', 318, 428, 'l')] },
    { id: 't2', who: 'teacher', nodes: ['O5', 'O6', 'O7', 'O8', 'I2'], frame: 21, cap: 'early in the window',
      marks: [M(21, 'rua', 'right upper arm', 322, 262, 'l'), M(21, 'lua', 'left upper arm', 506, 318, 'r'), M(21, 'trunk', 'trunk', 506, 420, 'r')] },
    { id: 't3', who: 'teacher', nodes: ['SYN', 'ACT'], frame: 27, cap: 'end of the window',
      marks: [M(27, 'rua', 'right arm', 318, 258, 'l'), M(27, 'torso', 'torso', 506, 420, 'r')] },
    { id: 's1', who: 'student', nodes: ['O1'], frame: 20, cap: 'start of the window',
      marks: [M(20, 'rla', 'right lower arm', 318, 428, 'l')] },
    { id: 's2', who: 'student', nodes: ['O2'], frame: 20, cap: 'start of the window',
      marks: [M(20, 'lua', 'left upper arm', 506, 420, 'r')] },
    { id: 's3', who: 'student', nodes: ['I1'], frame: 23, cap: 'middle of the window',
      marks: [M(23, 'arm', 'dominant arm rotates', 322, 268, 'l'), M(23, 'cup', 'lifting an object', 506, 428, 'r')] },
    { id: 's4', who: 'student', nodes: ['O3'], frame: 23, cap: 'middle of the window',
      marks: [M(23, 'trunk', 'back sensor', 506, 318, 'r')] },
    { id: 's5', who: 'student', nodes: ['O6'], frame: 26, cap: 'late in the window',
      marks: [M(26, 'trunk', 'back sensor', 506, 330, 'r')] },
    { id: 's6', who: 'student', nodes: ['I2'], frame: 27, cap: 'end of the window',
      marks: [M(27, 'torso', 'torso shifts up', 506, 424, 'r'), M(27, 'cup', 'cup toward the mouth', 318, 430, 'l')] },
    { id: 's7', who: 'student', nodes: ['SYN'], frame: 27, cap: 'end of the window',
      marks: [M(27, 'rua', 'right arm rotates', 318, 258, 'l'), M(27, 'torso', 'trunk adjusts', 506, 424, 'r')] },
    { id: 's8', who: 'student', nodes: ['ACT'], frame: null, cap: '', marks: [] }
  ];

  /* ---------- right column: the two traces, step by step ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const node = (t, id) => {
    if (id === 'SYN') return `<div class="svn syn"><div class="hd"><b>Synthesis</b><span>based on ${esc(t.syn.refs.join(', '))}</span></div>${esc(t.syn.txt)}</div>`;
    if (id === 'ACT') return `<div class="sv-act">Activity: ${esc(t.act)}</div>`;
    if (id[0] === 'I') { const i = t.inf[id]; return `<div class="svn inf"><div class="hd"><b>${i.id}</b><span>based on ${esc(i.refs.join(', '))}</span><span class="cf">${esc(i.cf)}</span></div>${esc(i.txt)}</div>`; }
    const o = t.obs[id]; return `<div class="svn ob"><div class="hd"><b>${o.id}</b><span class="ch">${esc(o.ch)}</span><span class="cf">${esc(o.cf)}</span></div>${esc(o.pat)}</div>`;
  };
  const uncited = t => {
    const cited = new Set(Object.values(t.inf).flatMap(i => i.refs));
    const rest = t.order.filter(id => !cited.has(id));
    return rest.length ? `<p class="sv-rest">Not cited by any inference: ${rest.map(id => `<span><b>${id}</b> ${esc(t.obs[id].ch)}</span>`).join(' ')}</p>` : '';
  };
  const cards = { teacher: root.querySelector('[data-who="teacher"] .sv-list'), student: root.querySelector('[data-who="student"] .sv-list') };
  STEPS.forEach(st => {
    const t = TR[st.who];
    if (st.id === 't3' || st.id === 's7') cards[st.who].insertAdjacentHTML('beforeend', uncited(t));
    cards[st.who].insertAdjacentHTML('beforeend', `<div class="sv-step" id="sv-${st.id}" data-step="${st.id}">${st.nodes.map(id => node(t, id)).join('')}</div>`);
  });
  const stepEls = [...root.querySelectorAll('.sv-step')];

  /* ---------- left panel ---------- */
  const view = root.querySelector('.sv-view'), video = root.querySelector('.sv-video'), img = root.querySelector('.sv-img');
  const svg = root.querySelector('.sv-marks'), labels = root.querySelector('.sv-labels');
  const cap = root.querySelector('.sv-cap'), head = root.querySelector('.sv-track .head');
  const pct = t => Math.max(0, Math.min(100, t / 9.5 * 100));
  root.querySelector('.sv-track .ges').style.cssText = `left:${pct(GES[0])}%;width:${pct(GES[1]) - pct(GES[0])}%`;
  root.querySelector('.sv-track .win').style.cssText = `left:${pct(WIN[0])}%;width:${pct(WIN[1]) - pct(WIN[0])}%`;
  const frames = {};
  STEPS.forEach(st => { if (st.frame && !frames[st.frame]) { const im = new Image(); im.src = `static/frames/f${st.frame}.jpg`; frames[st.frame] = im.src; } });

  const toPct = (x, y) => [((x - CROP.x) / CROP.w * 100), ((y - CROP.y) / CROP.h * 100)];
  function drawMarks(st) {
    svg.innerHTML = ''; labels.innerHTML = '';
    if (!st || !st.marks.length) return;
    const V = view.getBoundingClientRect(), k = CROP.w / V.width;   // frame units per css pixel
    let rings = '';
    st.marks.forEach(m => {
      const [cx, cy, rx, ry] = m.ring;
      rings += `<ellipse class="ring" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
      const lab = document.createElement('span');
      lab.className = 'sv-lab'; lab.dataset.side = m.side; lab.textContent = m.label;
      const [lx, ly] = toPct(m.lx, m.ly);
      lab.style.left = lx + '%'; lab.style.top = ly + '%';
      labels.append(lab);
      /* keep the label inside the view, then join the ring to the label's nearest edge */
      const r = lab.getBoundingClientRect(), pad = 4;
      let dx = 0, dy = 0;
      if (r.left < V.left + pad) dx = V.left + pad - r.left; else if (r.right > V.right - pad) dx = V.right - pad - r.right;
      if (r.top < V.top + pad) dy = V.top + pad - r.top; else if (r.bottom > V.bottom - pad) dy = V.bottom - pad - r.bottom;
      if (dx || dy) lab.style.translate = `${dx}px ${dy}px`;
      const L = { l: r.left + dx, r: r.right + dx, t: r.top + dy, b: r.bottom + dy };
      const fx = cx => CROP.x + (cx - V.left) * k, fy = cy => CROP.y + (cy - V.top) * k;
      const bx = Math.max(L.l, Math.min(L.r, V.left + (cx - CROP.x) / k)), by = Math.max(L.t, Math.min(L.b, V.top + (cy - CROP.y) / k));
      const tx = fx(bx), ty = fy(by);
      const a = Math.atan2((ty - cy) / ry, (tx - cx) / rx), ex = cx + rx * Math.cos(a), ey = cy + ry * Math.sin(a);
      rings += `<line class="lead" x1="${ex.toFixed(1)}" y1="${ey.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}"/>`;
    });
    svg.innerHTML = rings;
  }

  let cur = null, inView = false;
  function playVideo() { if (!reduce && inView) video.play().catch(() => {}); }
  function show(st) {
    if (st === cur) return;
    cur = st;
    stepEls.forEach(el => el.classList.toggle('on', !!st && el.dataset.step === st.id));
    root.dataset.who = st ? st.who : '';
    if (st && st.frame) {
      img.src = frames[st.frame];
      view.classList.add('still');
      video.pause();
      head.style.left = pct(st.frame / 10) + '%';
      cap.innerHTML = `<b>${st.who === 'teacher' ? 'Teacher' : 'TRACE-TS'}, ${st.nodes.filter(n => n !== 'ACT').map(n => n === 'SYN' ? 'synthesis' : n).join(', ')}</b> ${(st.frame / 10).toFixed(1)} s, ${st.cap}`;
    } else {
      view.classList.remove('still');
      cap.innerHTML = st ? `<b>Activity: ${esc(TR.student.act)}</b> the whole clip` : '<b>The clip</b> red: the 0.8 s the model reads';
      playVideo();
    }
    drawMarks(st);
  }
  /* idle: the clip plays and the head follows it */
  (function tick() { if (!view.classList.contains('still')) head.style.left = pct(video.currentTime) + '%'; requestAnimationFrame(tick); })();

  /* ---------- scroll: the step whose top has passed the trigger line is shown ---------- */
  const narrow = window.matchMedia('(max-width: 760px)');
  let raf = 0;
  function update() {
    raf = 0;
    const R = root.getBoundingClientRect();
    inView = R.bottom > 0 && R.top < innerHeight;
    if (!inView) { video.pause(); return; }
    const panelB = root.querySelector('.sv-panel').getBoundingClientRect().bottom;
    const trig = narrow.matches ? panelB + (innerHeight - panelB) * 0.45 : innerHeight * 0.55;
    let k = -1;
    stepEls.forEach((el, i) => { if (el.getBoundingClientRect().top < trig) k = i; });
    show(k < 0 ? null : STEPS[k]);
    if (!cur || !cur.frame) playVideo();
  }
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  addEventListener('resize', () => { const st = cur; cur = undefined; show(st); update(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const st = cur; cur = undefined; show(st); });
  /* review hook: ?svstep=<id> holds the section on one step (for screenshots) */
  const hold = (location.search.match(/[?&]svstep=(\w+)/) || [])[1];
  if (hold) { const st = STEPS.find(x => x.id === hold); inView = true; show(st || null); if (document.fonts) document.fonts.ready.then(() => { cur = undefined; show(st || null); }); return; }
  show(null);
  update();
})();
