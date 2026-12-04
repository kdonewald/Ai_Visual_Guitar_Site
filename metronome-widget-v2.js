/**
 * Vizi Metronome — inline nav controls v3
 * Row 1: [Home] [Hold On/Off] [Theory On/Off] [Metro] [Reset]
 * Row 2: [3/4] [4/4] [−] [BPM] [+] [▶]  — full width, no slider, no tap
 * Hold-to-repeat with acceleration on − and + buttons.
 * API: window.viziMetro = { setBpm, getBpm, start, stop, setBeats }
 */
(function(){
  'use strict';

  const VM_RAILWAY_URL = 'https://vizi-tts-proxy-production.up.railway.app';

  // ── CSS ──────────────────────────────────────────────────────
  const css = `
nav, .site-nav {
  flex-direction: column !important;
  align-items: center !important;
  padding: .5rem 1rem !important;
  gap: .45rem !important;
}
.nav-logo { display: none !important; }

/* Row 1 — nav-links holds Home + hold buttons */
nav .nav-links, .site-nav .nav-links {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center;
  gap: .4rem !important;
  row-gap: .4rem !important;
  width: 100%;
  justify-content: center !important;
}
/* Forced line break: pushes Return-to-Vizi + Reset onto their own second row */
nav .nav-links .vm-nav-break, .site-nav .nav-links .vm-nav-break {
  flex-basis: 100% !important;
  width: 100% !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
}

/* Row 2 — metronome bar (collapsed by default; toggled via #vm-metro-toggle) */
#vm-metro-row {
  display: none;
  align-items: center;
  width: 100%;
  gap: .4rem;
  box-sizing: border-box;
}
#vm-metro-row.open { display: flex; }

/* Shared button base */
.nav-ctrl-btn {
  display: flex; align-items: center; justify-content: center;
  padding: 0 .75rem; height: 38px; border-radius: 8px;
  border: 1.5px solid rgba(255,255,255,0.15);
  background: transparent;
  font-size: .82rem; font-weight: 600; letter-spacing: .02em;
  cursor: pointer; transition: all .18s; flex-shrink: 0;
  font-family: 'DM Sans', sans-serif; line-height: 1;
  white-space: nowrap; color: var(--text, #f0ede8);
}

/* Home — bigger and more distinctive than the other controls, since it's the primary escape hatch */
#vm-home {
  height: 42px;
  padding: 0 1rem;
  font-size: .88rem;
  font-weight: 700;
  border-width: 2px;
  border-color: var(--vizi, #3dba72);
  color: var(--vizi, #3dba72);
  background: rgba(61,186,114,0.10);
  text-decoration: none;
}
#vm-home:hover { border-color: var(--vizi, #3dba72); background: rgba(61,186,114,0.20); }

/* Hold + Theory toggles — label reflects STATE, color reflects active/inactive.
   The button now READS OUT the setting instead of offering an action, which is
   why the word can no longer be misread as a command:
   data-state="on"  = setting IS on  → lit gold + faint fill. Label "Hold On" / "Theory On".
   data-state="off" = setting IS off → grayed out.           Label "Hold Off" / "Theory Off". */
#vm-hold-toggle[data-state="on"], #vm-theory-toggle[data-state="on"] {
  border-color: var(--gold, #e8a020);
  color: var(--gold, #e8a020);
  background: rgba(232,160,32,0.16);
  font-weight: 700;
}
#vm-hold-toggle[data-state="off"], #vm-theory-toggle[data-state="off"] {
  border-color: rgba(255,255,255,0.14);
  color: rgba(255,255,255,0.4);
  background: transparent;
}
/* Off-state hover stays GRAY (never gold). On touch screens :hover sticks to the
   last-tapped element, so a gold off-hover made a just-turned-off toggle look lit
   ("Hold Off" but still gold). Keeping off gray in every state fixes that. */
#vm-hold-toggle[data-state="off"]:hover, #vm-theory-toggle[data-state="off"]:hover {
  border-color: rgba(255,255,255,0.32);
  color: rgba(255,255,255,0.65);
  background: transparent;
}

/* Metronome toggle — grayed when the metro bar is closed, lit teal when open
   (the bar appearing below is its own confirmation, so no On/Off word needed). */
#vm-metro-toggle { border-color: rgba(255,255,255,0.14); color: rgba(255,255,255,0.4); }
#vm-metro-toggle:hover { border-color: rgba(45,212,191,0.55); color: var(--teal, #2dd4bf); }
#vm-metro-toggle.open { border-color: var(--teal, #2dd4bf); color: var(--teal, #2dd4bf); background: rgba(45,212,191,0.16); font-weight: 700; }

/* Reset */
#vm-reset { border-color: rgba(79,142,247,0.35); color: rgba(79,142,247,0.85); }
#vm-reset:hover { border-color: var(--blue, #4f8ef7); color: #4f8ef7; background: rgba(79,142,247,0.08); }

/* Time sig toggle buttons */
.vm-ts-btn {
  display: flex; align-items: center; justify-content: center;
  height: 42px; width: 52px; border-radius: 8px; flex-shrink: 0;
  border: 1.5px solid rgba(255,255,255,0.15);
  background: transparent;
  font-family: 'DM Mono', monospace; font-size: .88rem; font-weight: 700;
  color: rgba(255,255,255,0.5); cursor: pointer; transition: all .18s;
}
.vm-ts-btn.active {
  border-color: var(--teal, #2dd4bf);
  color: var(--teal, #2dd4bf);
  background: rgba(45,212,191,0.1);
}
.vm-ts-btn:hover:not(.active) {
  border-color: rgba(255,255,255,0.35);
  color: rgba(255,255,255,0.8);
}

/* BPM − + display */
#vm-bpm-minus, #vm-bpm-plus {
  display: flex; align-items: center; justify-content: center;
  height: 42px; width: 42px; border-radius: 8px; flex-shrink: 0;
  border: 1.5px solid rgba(255,255,255,0.15);
  background: rgba(255,255,255,0.04);
  font-size: 1.2rem; font-weight: 700; color: #fff;
  cursor: pointer; transition: all .15s; user-select: none;
  font-family: 'DM Mono', monospace;
}
#vm-bpm-minus:hover, #vm-bpm-plus:hover {
  border-color: rgba(255,255,255,0.4);
  background: rgba(255,255,255,0.1);
}
#vm-bpm-minus:active, #vm-bpm-plus:active {
  background: rgba(255,255,255,0.16);
}

#vm-bpm-display {
  font-family: 'DM Mono', monospace; font-size: 1.05rem; font-weight: 700;
  color: #fff; min-width: 3.2rem; text-align: center;
  display: flex; flex-direction: column; align-items: center; line-height: 1.1;
  flex-shrink: 0;
}
#vm-bpm-display .vm-bpm-num { font-size: 1.1rem; }
#vm-bpm-display .vm-bpm-label {
  font-size: .6rem; letter-spacing: .1em; text-transform: uppercase;
  color: rgba(255,255,255,0.4); font-weight: 500;
}

/* Play button */
#vm-play {
  height: 42px; width: 42px; border-radius: 50%; border: none; flex-shrink: 0;
  background: #2e7d52; color: #fff; font-size: .75rem;
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  transition: all .15s; margin-left: auto;
}
#vm-play.playing { background: #c93820; }
#vm-play:hover { filter: brightness(1.15); }
`;

  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ── State ────────────────────────────────────────────────────
  let bpm = 80, beats = 4, beat = 0;
  let playing = false, audioCtx = null, timer = null;
  let vmAlreadyInjected = false;

  // Hold-to-repeat state
  let repeatTimer = null, repeatInterval = null;

  function buildElements() {
    // ── Row 1: Home + hold toggle + metronome toggle + reset ──
    const homeBtn = document.createElement('a');
    homeBtn.id = 'vm-home';
    homeBtn.className = 'nav-ctrl-btn';
    homeBtn.href = 'index.html';
    homeBtn.textContent = '🏠 Return to Vizi and Stages';

    // Single toggle button — label reads out state ("Hold On" lit / "Hold Off" gray)
    // and color shows active/inactive, so the word can't be misread as an action.
    const holdToggleBtn = document.createElement('button');
    holdToggleBtn.id = 'vm-hold-toggle';
    holdToggleBtn.className = 'nav-ctrl-btn';
    holdToggleBtn.dataset.state = 'off'; // 'off' = hold is off → label "Hold Off" (gray)
    holdToggleBtn.title = 'Toggle fretboard LED hold';
    holdToggleBtn.textContent = 'Hold Off';

    // Single toggle button — label reads out state ("Theory On" lit / "Theory Off" gray),
    // same pattern as the hold toggle. Sends COLOR T / COLOR F.
    const theoryToggleBtn = document.createElement('button');
    theoryToggleBtn.id = 'vm-theory-toggle';
    theoryToggleBtn.className = 'nav-ctrl-btn';
    theoryToggleBtn.dataset.state = 'off'; // 'off' = finger-color mode → label "Theory Off" (gray)
    theoryToggleBtn.title = 'Toggle root/3rd/5th theory coloring';
    theoryToggleBtn.textContent = 'Theory Off';

    const metroToggleBtn = document.createElement('button');
    metroToggleBtn.id = 'vm-metro-toggle';
    metroToggleBtn.className = 'nav-ctrl-btn';
    metroToggleBtn.title = 'Show/hide metronome';
    metroToggleBtn.textContent = 'Metro';

    const resetBtn = document.createElement('button');
    resetBtn.id = 'vm-reset';
    resetBtn.className = 'nav-ctrl-btn';
    resetBtn.title = 'Reset fretboard';
    resetBtn.textContent = 'Reset';

    // ── Row 2: metronome bar — collapsed by default, opened via metroToggleBtn ──
    const metroRow = document.createElement('div');
    metroRow.id = 'vm-metro-row';
    metroRow.innerHTML = `
      <button class="vm-ts-btn" id="vm-ts-3" title="3/4 time">3/4</button>
      <button class="vm-ts-btn active" id="vm-ts-4" title="4/4 time">4/4</button>
      <button id="vm-bpm-minus">−</button>
      <div id="vm-bpm-display">
        <span class="vm-bpm-num">80</span>
        <span class="vm-bpm-label">BPM</span>
      </div>
      <button id="vm-bpm-plus">+</button>
      <button id="vm-play">▶</button>
    `;

    return { homeBtn, holdToggleBtn, theoryToggleBtn, metroToggleBtn, resetBtn, metroRow };
  }

  function init() {
    if (vmAlreadyInjected) return;
    const nav = document.querySelector('nav') || document.querySelector('.site-nav');
    const navLinks = nav && nav.querySelector('.nav-links');
    if (!nav || !navLinks) { setTimeout(init, 100); return; }

    const { homeBtn, holdToggleBtn, theoryToggleBtn, metroToggleBtn, resetBtn, metroRow } = buildElements();

    // Clear existing nav-links children, replace with our rows.
    // Row 1: Hold / Theory / Metro / Reset. Row 2 (after the forced break): Return to Vizi (alone).
    navLinks.innerHTML = '';
    navLinks.appendChild(holdToggleBtn);
    navLinks.appendChild(theoryToggleBtn);
    navLinks.appendChild(metroToggleBtn);
    navLinks.appendChild(resetBtn);
    const navBreak = document.createElement('div');
    navBreak.className = 'vm-nav-break';
    navLinks.appendChild(navBreak);
    navLinks.appendChild(homeBtn);

    // Row 2 appended directly to nav
    nav.appendChild(metroRow);

    vmAlreadyInjected = true;
    try { setup(); } catch(err) { console.error('Vizi metronome setup failed:', err); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  function setup() {
    const bpmNumEl = document.querySelector('#vm-bpm-display .vm-bpm-num');
    const playBtn  = document.getElementById('vm-play');
    const minusBtn = document.getElementById('vm-bpm-minus');
    const plusBtn  = document.getElementById('vm-bpm-plus');
    const ts3Btn   = document.getElementById('vm-ts-3');
    const ts4Btn   = document.getElementById('vm-ts-4');

    if (!bpmNumEl || !playBtn || !minusBtn || !plusBtn) {
      console.warn('Vizi metronome: elements missing'); return;
    }

    // Restore saved BPM
    try {
      const saved = parseInt(localStorage.getItem('viziMetroBpm') || '80', 10);
      if (saved >= 40 && saved <= 220) bpm = saved;
    } catch(e){}
    bpmNumEl.textContent = bpm;

    // ── Hold toggle ──────────────────────────────────────────
    // Label reads out the STATE: on → "Hold On" (lit), off → "Hold Off" (gray).
    function renderHoldToggle(){
      const holdBtn = document.getElementById('vm-hold-toggle');
      if (!holdBtn) return;
      holdBtn.textContent = holdBtn.dataset.state === 'on' ? 'Hold On' : 'Hold Off';
    }

    // Post a command straight to the fretboard queue (no Claude in the loop, so it can't be
    // refused or spoken aloud). Resolves true only if the server accepted it.
    async function postFretboardCmd(cmd){
      try {
        const r = await fetch(VM_RAILWAY_URL + '/fretboard-command', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ command: cmd })
        });
        return r.ok;
      } catch(e){ return false; }
    }

    function setHoldState(on){
      const b = document.getElementById('vm-hold-toggle');
      if (!b) return;
      b.dataset.state = on ? 'on' : 'off';
      renderHoldToggle();
    }

    async function sendHoldToggle() {
      const btn = document.getElementById('vm-hold-toggle');
      if (!btn) return;
      const goingOn = btn.dataset.state !== 'on'; // currently off (or unknown) → this click turns it on
      btn.textContent = goingOn ? 'Turning On…' : 'Turning Off…';
      btn.style.opacity = '.5'; btn.disabled = true;
      const ok = await postFretboardCmd(goingOn ? 'HOLD ON' : 'HOLD OFF');
      if (ok) btn.dataset.state = goingOn ? 'on' : 'off'; // only flip if the fretboard command was accepted
      btn.style.opacity = ''; btn.disabled = false;
      renderHoldToggle();
    }

    // Keep the Hold label truthful when Vizi's spoken reply carries hardware commands:
    // the server prepends HOLD ON before every SCALE; RESET clears Hold and Theory.
    window.vmApplyHardwareState = function(commands){
      const c = String(commands || '');
      if (/(^|\|)\s*RESET\b/i.test(c)) {
        setHoldState(false);
        const t = document.getElementById('vm-theory-toggle');
        if (t){ t.dataset.state = 'off'; renderTheoryToggle(); }
      } else if (/(^|\|)\s*HOLD\s+OFF\b/i.test(c)) {
        setHoldState(false);
      } else if (/(^|\|)\s*(HOLD\s+ON|SCALE)\b/i.test(c)) {
        setHoldState(true);
      }
    };

    async function sendReset() {
      const btn = document.getElementById('vm-reset');
      if (!btn) return;
      const orig = btn.textContent; btn.textContent = '…'; btn.style.opacity = '.5';
      const ok = await postFretboardCmd('RESET');
      btn.textContent = orig; btn.style.opacity = '';
      if (!ok) return; // fretboard didn't get it — leave the toggles as they were
      // RESET clears holdMode AND theoryColorMode on the fretboard itself — mirror both in the UI.
      setHoldState(false);
      const theoryBtn = document.getElementById('vm-theory-toggle');
      if (theoryBtn){ theoryBtn.dataset.state = 'off'; renderTheoryToggle(); }
    }

    // ── Theory/Fingering toggle ──────────────────────────────
    // Label reads out the STATE: on → "Theory On" (lit), off → "Theory Off" (gray).
    function renderTheoryToggle(){
      const theoryBtn = document.getElementById('vm-theory-toggle');
      if (!theoryBtn) return;
      theoryBtn.textContent = theoryBtn.dataset.state === 'on' ? 'Theory On' : 'Theory Off';
    }

    async function sendTheoryToggle() {
      const btn = document.getElementById('vm-theory-toggle');
      if (!btn) return;
      const goingOn = btn.dataset.state !== 'on'; // currently off (or unknown) → this click turns it on
      btn.textContent = goingOn ? 'Turning On…' : 'Turning Off…';
      btn.style.opacity = '.5'; btn.disabled = true;
      const MIN_VISIBLE_MS = 1200; // keep the transient text up long enough to actually read
      const startedAt = Date.now();
      try {
        const msg = goingOn
          ? 'Please return the COLOR THEORY command to the fretboard immediately.'
          : 'Please return the COLOR FINGER command to the fretboard immediately.';
        await fetch(VM_RAILWAY_URL + '/claude-tts', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ message: msg, mode: 'talk' })
        });
        btn.dataset.state = goingOn ? 'on' : 'off';
      } catch(e){}
      const elapsed = Date.now() - startedAt;
      if (elapsed < MIN_VISIBLE_MS) await new Promise(r => setTimeout(r, MIN_VISIBLE_MS - elapsed));
      btn.style.opacity = ''; btn.disabled = false;
      renderTheoryToggle();
    }

    document.getElementById('vm-hold-toggle')  .addEventListener('click', sendHoldToggle);
    document.getElementById('vm-theory-toggle').addEventListener('click', sendTheoryToggle);
    document.getElementById('vm-reset')        .addEventListener('click', sendReset);
    renderHoldToggle();
    renderTheoryToggle();

    // ── Metronome show/hide ─────────────────────────────────────
    const metroToggleBtn = document.getElementById('vm-metro-toggle');
    const metroRowEl     = document.getElementById('vm-metro-row');
    if (metroToggleBtn && metroRowEl){
      metroToggleBtn.addEventListener('click', () => {
        const open = metroRowEl.classList.toggle('open');
        metroToggleBtn.classList.toggle('open', open);
      });
    }

    // ── Audio ────────────────────────────────────────────────
    function click(accent) {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const t = audioCtx.currentTime;
      o.frequency.value = accent ? 1100 : 750;
      g.gain.setValueAtTime(accent ? 0.45 : 0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t + 0.09);
    }

    function tick() {
      if (!playing) return;
      click(beat === 0);
      beat = (beat + 1) % beats;
      timer = setTimeout(tick, 60000 / bpm);
    }

    function start() {
      if (playing) return;
      playing = true; beat = 0;
      playBtn.textContent = '■'; playBtn.classList.add('playing');
      tick();
    }

    function stop() {
      playing = false; clearTimeout(timer); timer = null;
      playBtn.textContent = '▶'; playBtn.classList.remove('playing');
    }

    function setBpm(v) {
      bpm = Math.max(40, Math.min(220, parseInt(v, 10) || 80));
      bpmNumEl.textContent = bpm;
      try { localStorage.setItem('viziMetroBpm', bpm); } catch(e){}
      if (playing) { stop(); start(); }
    }

    function setBeats(n) {
      beats = n; beat = 0;
      if (playing) { stop(); start(); }
    }

    // ── Hold-to-repeat with acceleration ────────────────────
    function startRepeat(delta) {
      let stepCount = 0;
      setBpm(bpm + delta);
      repeatTimer = setTimeout(function fire() {
        stepCount++;
        // Accelerate: after 10 steps jump by 5, after 20 jump by 10
        const step = stepCount > 20 ? 10 : stepCount > 10 ? 5 : 1;
        setBpm(bpm + delta * step);
        repeatInterval = setTimeout(fire, stepCount > 10 ? 60 : 120);
      }, 400);
    }

    function stopRepeat() {
      clearTimeout(repeatTimer);
      clearTimeout(repeatInterval);
      repeatTimer = repeatInterval = null;
    }

    function addHoldRepeat(btn, delta) {
      btn.addEventListener('mousedown',  () => startRepeat(delta));
      btn.addEventListener('touchstart', (e) => { e.preventDefault(); startRepeat(delta); }, { passive: false });
      btn.addEventListener('mouseup',    stopRepeat);
      btn.addEventListener('mouseleave', stopRepeat);
      btn.addEventListener('touchend',   stopRepeat);
      btn.addEventListener('touchcancel',stopRepeat);
    }

    addHoldRepeat(minusBtn, -1);
    addHoldRepeat(plusBtn,  +1);

    // ── Time signature toggle ────────────────────────────────
    ts3Btn.addEventListener('click', () => {
      ts3Btn.classList.add('active');
      ts4Btn.classList.remove('active');
      setBeats(3);
    });
    ts4Btn.addEventListener('click', () => {
      ts4Btn.classList.add('active');
      ts3Btn.classList.remove('active');
      setBeats(4);
    });

    // ── Play ─────────────────────────────────────────────────
    playBtn.addEventListener('click', () => playing ? stop() : start());

    // ── Public API ───────────────────────────────────────────
    window.viziMetro = { setBpm, getBpm: () => bpm, start, stop, setBeats };
  }

})();
