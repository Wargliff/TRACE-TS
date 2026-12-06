/* TRACE-TS explainer: clock, controls and drawing helpers (window.XP).
   Every element's state is a pure function of the clock T (seconds), so pausing, jumping to a chapter,
   resizing and switching theme never desynchronise the film. Scenes live in explainer.js. */
(function () {
  'use strict';
  const SVGNS = 'http://www.w3.org/2000/svg';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function el(tag, props, kids) {
    const n = document.createElement(tag);
    for (const k in props || {}) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(c => { if (c != null) n.append(c); });
    return n;
  }
  function sv(tag, attrs, kids) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    (kids || []).forEach(c => { if (c != null) n.append(c); });
    return n;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const lerp = (a, b, k) => a + (b - a) * k;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* Trace DSL parser (same grammar as the graphs further down the page). */
  function parseTrace(text) {
    const field = (b, k) => { const m = b.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : ''; };
    const list = x => x.split(/\s*,\s*/).filter(Boolean);
    const out = { obs: [], inf: [], syn: '', synRefs: [], act: '' };
    for (const blk of text.trim().split(/\n\s*\n/)) {
      const b = blk.trim(); let m;
      if ((m = b.match(/^\[OBSERVATION \| id: (O\d+)\]/))) out.obs.push({ id: m[1], ch: field(b, 'sensor'), t: field(b, 'temporal'), pat: field(b, 'pattern'), cf: field(b, 'confidence') });
      else if ((m = b.match(/^\[INFERENCE \| id: (I\d+)\]/))) out.inf.push({ id: m[1], refs: list(field(b, 'based_on')), txt: field(b, 'inference'), cf: field(b, 'confidence') });
      else if (b.startsWith('[SYNTHESIS]')) {
        const body = b.replace(/^\[SYNTHESIS\]\s*/, '');
        out.synRefs = list(field(body, 'based_on'));
        out.syn = body.replace(/^based_on:.*\n?/, '').replace(/\[ACTIVITY\]:.*$/m, '').trim();
        const a = body.match(/\[ACTIVITY\]:\s*(.*)/); if (a) out.act = a[1].trim();
      } else if ((m = b.match(/\[ACTIVITY\]:\s*(.*)/))) out.act = m[1].trim();
    }
    return out;
  }
  /* The coarse time labels map to these fractions of the window (centre-based, as in the teacher prompt). */
  const TBAND = { early: [0, 0.25], early_to_mid: [0.25, 0.4], mid: [0.4, 0.6], mid_to_late: [0.6, 0.75], late: [0.75, 1], full_window: [0, 1] };
  const tWords = t => (t || '').replace(/_/g, ' ');

  /**
   * Player: owns the clock and the controls.
   * scenes: [{ key, name, dur, headline }]; render(T, S) draws the whole stage at time T, where S maps key -> start.
   */
  function Player(root, scenes, opts) {
    const S = {}; let acc = 0;
    scenes.forEach(s => { S[s.key] = acc; s.start = acc; acc += s.dur; });
    const TOTAL = acc;
    let T = 0, playing = false, last = 0, raf = 0, visible = false, userPaused = false, ended = false;

    const playBtn = el('button', { type: 'button', class: 'xp-play', 'aria-label': 'Play the explainer', text: 'Play' });
    const steps = el('ol', { class: 'xp-steps', 'aria-label': 'Chapters' });
    const fills = [];
    scenes.forEach((s, i) => {
      const fill = el('i', { class: 'fill' });
      fills.push(fill);
      steps.append(el('li', {}, [el('button', { type: 'button', 'aria-label': 'Chapter ' + (i + 1) + ': ' + s.name,
        onclick: () => { goChapter(i); } }, [fill, el('span', { text: (i + 1) + '. ' + s.name })])]));
    });
    const live = el('p', { class: 'xp-sr', 'aria-live': 'polite' });
    root.ctrl.append(playBtn, steps, live);

    function sceneAt(t) { let k = 0; for (let i = 0; i < scenes.length; i++) if (t >= scenes[i].start - 1e-6) k = i; return k; }
    let lastScene = -1;
    function paint() {
      opts.render(T, S);
      const k = sceneAt(T);
      steps.querySelectorAll('button').forEach((b, i) => {
        if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        const s = scenes[i];
        fills[i].style.width = (clamp((T - s.start) / s.dur, 0, 1) * 100).toFixed(1) + '%';
      });
      if (k !== lastScene) { lastScene = k; live.textContent = scenes[k].headline; opts.onScene && opts.onScene(k); }
    }
    function loop(now) {
      if (!playing) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      T += dt;
      if (T >= TOTAL) { T = TOTAL; playing = false; ended = true; setBtn(); }
      paint();
      if (playing) raf = requestAnimationFrame(loop);
    }
    function setBtn() {
      if (reduce.matches) {   // no animation: the button steps through the chapters
        const last = sceneAt(T) === scenes.length - 1;
        playBtn.textContent = last ? 'Start again' : 'Next chapter';
        playBtn.setAttribute('aria-label', last ? 'Back to the first chapter' : 'Show the next chapter');
        return;
      }
      playBtn.textContent = playing ? 'Pause' : ended ? 'Replay' : 'Play';
      playBtn.setAttribute('aria-label', (playing ? 'Pause' : ended ? 'Replay' : 'Play') + ' the explainer');
    }
    function play() {
      if (ended) { T = 0; ended = false; }
      if (playing) return;
      playing = true; last = performance.now(); setBtn(); raf = requestAnimationFrame(loop);
    }
    function pause() { playing = false; cancelAnimationFrame(raf); setBtn(); }
    function goChapter(i) {
      const s = scenes[clamp(i, 0, scenes.length - 1)];
      ended = false;
      if (reduce.matches) { pause(); T = s.start + s.dur - 0.001; userPaused = true; }
      else { T = s.start; userPaused = false; play(); }
      paint(); setBtn();
    }
    playBtn.addEventListener('click', () => {
      if (playing) { userPaused = true; pause(); }
      else { userPaused = false; if (reduce.matches) { const k = sceneAt(T); goChapter(k === scenes.length - 1 ? 0 : k + 1); return; } play(); }
    });
    root.stage.addEventListener('keydown', e => {
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); playBtn.click(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goChapter(sceneAt(T) + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goChapter(sceneAt(T) - (T - scenes[sceneAt(T)].start < 1.2 ? 1 : 0)); }
    });
    /* Autoplay when on screen (not for reduced motion); pause when scrolled away. */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        visible = es.some(e => e.isIntersecting);
        if (!visible && playing) pause();
        else if (visible && !playing && !userPaused && !ended && !reduce.matches) play();
      }, { threshold: 0.7 }).observe(root.stage);   // start only once most of the stage is on screen
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
    /* idle frame: the end of chapter 1 (window drawn, its headline shown); autoplay continues from there */
    T = scenes[0].start + scenes[0].dur - 0.001;
    setBtn();
    /* seek(t): jump to a time and hold there (used by the ?xpt= review hook) */
    function seek(t) { pause(); userPaused = true; ended = false; T = clamp(t, 0, TOTAL); paint(); setBtn(); }
    return { paint, play, pause, goChapter, seek, get T() { return T; }, TOTAL, S };
  }

  window.XP = { el, sv, clamp, ease, lerp, esc, parseTrace, TBAND, tWords, Player, reduce };
})();
