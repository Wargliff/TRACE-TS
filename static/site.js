/* TRACE-TS project page. Plain JavaScript, no dependencies.
   The clip and its timeline, the results table and the BibTeX copy button. The walkthrough is in static/explainer/,
   the step-by-step reasoning for the clip in static/scrolly.js. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the clip: timeline, window marker, slow replay ---------- */
  const v = $('#video');
  if (v) {
    const WIN = [1.937, 2.704], GES = [1.0, 8.533];
    const fig = $('#clip'), track = $('#track'), head = $('#head'), playBtn = $('#play'), slowBtn = $('#slow');
    const SLOW = slowBtn.textContent;
    let dur = 9.5, slow = false;
    const pct = t => Math.max(0, Math.min(100, t / dur * 100));
    const place = () => {
      $('#ges').style.cssText = `left:${pct(GES[0])}%;width:${pct(GES[1]) - pct(GES[0])}%`;
      $('#win').style.cssText = `left:${pct(WIN[0])}%;width:${pct(WIN[1]) - pct(WIN[0])}%`;
    };
    const tick = () => {
      const t = v.currentTime;
      head.style.left = pct(t) + '%';
      track.setAttribute('aria-valuenow', Math.round(pct(t)));
      fig.classList.toggle('inwin', t >= WIN[0] && t <= WIN[1]);
      if (slow && t > WIN[1] + 0.5) { slow = false; v.playbackRate = 1; slowBtn.textContent = SLOW; }
      requestAnimationFrame(tick);
    };
    v.addEventListener('loadedmetadata', () => { if (isFinite(v.duration)) dur = v.duration; place(); });
    place();
    requestAnimationFrame(tick);
    const setPlayLabel = () => { playBtn.textContent = v.paused ? 'Play' : 'Pause'; };
    v.addEventListener('play', setPlayLabel); v.addEventListener('pause', setPlayLabel);
    if (!reduce) { v.autoplay = true; v.play().catch(() => {}); }
    setPlayLabel();
    playBtn.addEventListener('click', () => { if (v.paused) v.play().catch(() => {}); else v.pause(); });
    slowBtn.addEventListener('click', () => {
      v.currentTime = Math.max(0, WIN[0] - 0.5); v.playbackRate = 0.25; slow = true;
      slowBtn.textContent = 'Playing at 1/4 speed';
      v.play().catch(() => {});
    });
    track.addEventListener('click', e => { const r = track.getBoundingClientRect(); v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur; });
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { v.currentTime = Math.min(dur, v.currentTime + 0.5); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { v.currentTime = Math.max(0, v.currentTime - 0.5); e.preventDefault(); }
    });
  }

  /* ---------- results (paper Table 1: macro-F1 per dataset, average accuracy and macro-F1) ---------- */
  const mt = $('#main-table');
  if (mt) {
    const COLS = ['UCI-HAR', 'USC-HAD', 'PAMAP2', 'CAPTURE-24', 'MHEALTH', 'SHOAIB', 'OPPORTUNITY', 'Avg acc.', 'Avg F1'];
    const ROWS = [
      ['Specialist activity recognition models'],
      ['Attend &amp; Discriminate', 97.55, 73.24, 84.23, 57.77, 70.57, 92.64, 69.76, 80.10, 77.97],
      ['MantisV2', 96.97, 77.22, 63.98, 58.97, 67.29, 99.14, 77.77, 81.14, 77.33],
      ['PatchTST', 78.20, 53.73, 53.33, 53.10, 61.14, 91.92, 34.20, 64.67, 60.80],
      ['LLM-based methods'],
      ['SensorLLM', 94.66, 25.90, 61.25, 61.09, 98.22, 97.37, 4.49, 66.73, 63.28],
      ['OpenTSLM (fine-tuned)', 87.31, 26.02, 55.84, 17.09, 76.02, 89.01, 10.30, 54.73, 51.66],
      ['TimeMQA (Qwen 2.5)', 10.53, 3.13, 4.31, 4.87, 3.56, 4.66, 1.64, 13.30, 4.67],
      ['LLaSA-7B', 14.50, 2.36, 5.84, 0.46, 1.63, 17.75, 0.48, 9.35, 6.15],
      ['GPT-OSS 120B (CoT)', 27.91, 9.82, 13.03, 31.34, 23.06, 23.55, 3.80, 26.98, 18.93],
      ['Llama 3.3 70B (CoT)', 13.82, 4.81, 5.26, 19.51, 3.27, 15.23, 2.44, 19.24, 9.19],
      ['TRACE-TS, by student model'],
      ['Gemma 4 4B', 96.73, 64.36, 83.08, 60.20, 98.27, 99.40, 66.63, 84.43, 81.24, 'ours'],
      ['Llama 3.2 3B', 96.25, 65.43, 79.10, 58.81, 99.23, 99.24, 62.23, 83.83, 80.04, 'ours'],
      ['Qwen 3.5 4B', 96.71, 67.88, 78.64, 59.92, 98.38, 99.36, 61.08, 83.78, 80.28, 'ours']
    ];
    const data = ROWS.filter(r => r.length > 1);
    const rank = COLS.map((_, c) => [...new Set(data.map(r => r[c + 1]))].sort((a, b) => b - a));
    /* On a phone the two averages come first, so the headline columns are visible before any sideways scroll. */
    const mq = window.matchMedia('(max-width: 760px)');
    const build = () => {
      const order = mq.matches ? [7, 8, 0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6, 7, 8];
      const sepAt = mq.matches ? 2 : 7;   // a rule between the per-dataset block and the averages
      const cell = (r, c, i) => { const val = r[c + 1], k = val === rank[c][0] ? 'best' : val === rank[c][1] ? 'second' : ''; const t = val.toFixed(2); return `<td${i === sepAt ? ' class="sep"' : ''}>${k ? `<span class="${k}">${t}</span>` : t}</td>`; };
      mt.innerHTML =
        '<thead><tr><th>Method</th>' + order.map((c, i) => `<th${i === sepAt ? ' class="sep"' : ''}>${COLS[c]}</th>`).join('') + '</tr></thead><tbody>' +
        ROWS.map(r => r.length === 1
          ? `<tr class="grp"><td colspan="${COLS.length + 1}"><span>${r[0]}</span></td></tr>`
          : `<tr${r[10] === 'ours' ? ' class="ours"' : ''}><td>${r[0]}</td>${order.map((c, i) => cell(r, c, i)).join('')}</tr>`).join('') + '</tbody>';
    };
    build();
    mq.addEventListener('change', build);
  }

  /* ---------- BibTeX copy ---------- */
  const copyBtn = $('#copy');
  if (copyBtn) copyBtn.addEventListener('click', async () => {
    const pre = $('#bibtex-text');
    try { await navigator.clipboard.writeText(pre.textContent); copyBtn.textContent = 'Copied'; }
    catch (e) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); copyBtn.textContent = 'Selected'; }
    setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1600);
  });
})();
