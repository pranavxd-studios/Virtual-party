(() => {
  'use strict';

  // --- SOUND ENGINE (Web Audio API, zero external audio files needed) ---
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.musicPlaying = false;
      this.muted = false;
      this.timer = null;
      this.step = 0;
    }
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }
    tone(freq, dur = 0.14, type = 'triangle', gain = 0.1, delay = 0) {
      if (this.muted) return;
      try {
        this.ensure();
        if (!this.ctx) return;
        const t = this.ctx.currentTime + delay;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(t);
        o.stop(t + dur + 0.02);
      } catch {}
    }
    sfx(kind) {
      if (kind === 'click') this.tone(660, 0.08, 'sine', 0.09);
      else if (kind === 'portal') {
        this.tone(440, 0.12, 'triangle', 0.1, 0);
        this.tone(660, 0.14, 'triangle', 0.1, 0.07);
        this.tone(880, 0.2, 'sine', 0.12, 0.14);
      } else if (kind === 'success') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.11, i * 0.08));
      } else if (kind === 'error') {
        this.tone(220, 0.18, 'sawtooth', 0.08, 0);
        this.tone(175, 0.22, 'sawtooth', 0.08, 0.12);
      }
    }
    startMusic() {
      if (this.musicPlaying) return;
      this.ensure();
      this.musicPlaying = true;
      const notes = [440, 523.25, 659.25, 783.99, 349.23, 440, 523.25, 659.25, 523.25, 659.25, 783.99, 987.77, 392, 493.88, 587.33, 783.99];
      this.timer = setInterval(() => {
        if (!this.musicPlaying || this.muted) return;
        const n = notes[this.step % notes.length];
        this.tone(n, 0.25, 'sine', 0.06);
        if (this.step % 4 === 0) this.tone(n / 2, 0.42, 'triangle', 0.05);
        this.step++;
      }, 320);
      updateMusicBtn();
    }
    stopMusic() {
      this.musicPlaying = false;
      clearInterval(this.timer);
      this.timer = null;
      updateMusicBtn();
    }
    toggle() {
      if (this.musicPlaying) this.stopMusic();
      else this.startMusic();
    }
  }
  const sound = new SoundEngine();

  // --- STATE & PROGRESS ---
  const ALL_ZONES = ['plaza', 'arcade', 'celebration', 'gifts', 'wishes', 'secret'];
  let visited = [];
  try { visited = JSON.parse(localStorage.getItem('pranavxd_visited') || '[]'); } catch {}

  function markVisited(zone) {
    if (!ALL_ZONES.includes(zone) || visited.includes(zone)) return;
    visited.push(zone);
    try { localStorage.setItem('pranavxd_visited', JSON.stringify(visited)); } catch {}
    updateProgress();
  }

  function updateProgress() {
    const text = `${visited.length}/${ALL_ZONES.length}`;
    document.getElementById('progress-badge').textContent = text;
    const secText = document.getElementById('secret-progress-text');
    if (secText) secText.textContent = `Quest Completion: ${text} zones explored.`;
  }

  function updateMusicBtn() {
    const btn = document.getElementById('music-toggle-btn');
    if (btn) btn.textContent = sound.musicPlaying ? '🔊' : '🔇';
  }

  // --- NAVIGATION ---
  let currentZone = 'entrance';
  function navigate(zone) {
    currentZone = zone;
    document.getElementById('view-entrance').classList.toggle('hidden', zone !== 'entrance');
    document.getElementById('hud').classList.toggle('hidden', zone === 'entrance');

    ALL_ZONES.forEach((z) => {
      const el = document.getElementById(`view-${z}`);
      if (el) el.classList.toggle('hidden', z !== zone);
    });

    document.querySelectorAll('.hud-nav .cyber-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === zone);
    });

    if (zone !== 'entrance') markVisited(zone);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      sound.sfx('click');
      navigate(el.dataset.nav);
    });
  });

  document.getElementById('start-party-btn').addEventListener('click', () => {
    sound.startMusic();
    sound.sfx('portal');
    navigate('plaza');
  });

  document.getElementById('skip-intro-btn').addEventListener('click', () => {
    navigate('plaza');
  });

  document.getElementById('music-toggle-btn').addEventListener('click', () => {
    sound.toggle();
  });

  // --- MODAL & HOST DIALOGUE ---
  const DIALOGUES = [
    { sprite: 'pointing', width: 135, text: 'Welcome to my birthday party. You actually clicked the link. Interesting decision.' },
    { sprite: 'bust', width: 145, text: 'Before you ask: no, there is no free PlayStation at the end. Just pure digital glory and bragging rights.' },
    { sprite: 'laughing', width: 135, text: 'Explore the Plaza portals, beat my Arcade scores, blow out the cyber-candles, and sign the Wishes Wall!' },
  ];
  let dialogueIdx = 0;

  function openModal(title, html) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    renderAllSpriteCanvases(document.getElementById('modal-backdrop'));
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });

  function showHostDialogue() {
    const d = DIALOGUES[dialogueIdx % DIALOGUES.length];
    dialogueIdx++;
    openModal(
      'PRANAVXD — BIRTHDAY HOST',
      `<div style="display:flex; gap:16px; align-items:center; flex-wrap:wrap;">
        <canvas class="sprite-canvas" data-sprite="${d.sprite}" data-width="${d.width}"></canvas>
        <div style="flex:1; min-width:200px;">
          <p style="font-size:1rem; line-height:1.5; margin-top:0;">“${d.text}”</p>
          <div class="btn-row">
            <button type="button" id="next-dialogue-btn" class="cyber-btn cyber-btn--primary">Next Line →</button>
            <button type="button" id="goto-arcade-btn" class="cyber-btn">Go to Arcade</button>
          </div>
        </div>
      </div>`
    );
    document.getElementById('next-dialogue-btn').onclick = () => {
      sound.sfx('click');
      showHostDialogue();
    };
    document.getElementById('goto-arcade-btn').onclick = () => {
      closeModal();
      navigate('arcade');
    };
  }

  document.getElementById('talk-host-btn').addEventListener('click', () => {
    sound.sfx('click');
    showHostDialogue();
  });

  document.getElementById('menu-open-btn').addEventListener('click', () => {
    sound.sfx('click');
    const items = [
      ['plaza', '🌐 Birthday Plaza (2D World)'],
      ['arcade', '🕹️ Mini-Game Arcade'],
      ['celebration', '🎂 Birthday Celebration Room'],
      ['gifts', '🎁 Virtual Gift Vault'],
      ['wishes', '💬 Public Wishes Wall'],
      ['secret', 'terminal:// Secret Dev Room'],
    ];
    openModal(
      'SYSTEM MENU & WORLD MAP',
      `<div style="display:grid; gap:8px;">
        <div class="cyber-badge">QUEST PROGRESS: ${visited.length} / ${ALL_ZONES.length} ZONES</div>
        ${items
          .map(
            ([id, label]) =>
              `<button type="button" class="cyber-btn ${currentZone === id ? 'cyber-btn--primary' : ''}" data-menu-nav="${id}" style="justify-content:flex-start;">${label}</button>`
          )
          .join('')}
      </div>`
    );
    document.querySelectorAll('[data-menu-nav]').forEach((b) => {
      b.onclick = () => {
        closeModal();
        navigate(b.dataset.menuNav);
      };
    });
  });

  // --- ZONE 02: 2D PLAZA CANVAS ---
  const canvas = document.getElementById('plaza-canvas');
  const ctx = canvas.getContext('2d');
  const player = { x: 450, y: 375, r: 16, speed: 3.6 };
  const input = { up: false, down: false, left: false, right: false };
  const sheetImg = new Image();
  sheetImg.src = './pranavxd-sheet.png';
  sheetImg.onload = () => renderAllSpriteCanvases();

  // --- EXACT PIXEL SPRITE ATLAS (1536 x 1024 pranavxd-sheet.png) ---
  const SPRITE_RECTS = {
    full:      [48, 45, 295, 965],
    front:     [380, 48, 120, 405],
    side:      [535, 48, 82, 405],
    back:      [650, 48, 120, 405],
    bust:      [785, 16, 305, 385],
    neutral:   [1110, 52, 125, 145],
    happy:     [1245, 52, 128, 145],
    surprised: [1385, 52, 125, 145],
    annoyed:   [1110, 200, 125, 142],
    tired:     [1245, 200, 128, 142],
    confused:  [1385, 200, 128, 142],
    shouting:  [1110, 346, 125, 144],
    blushing:  [1245, 346, 128, 144],
    smug:      [1385, 346, 128, 144],
    crossed:   [352, 725, 160, 295],
    ear:       [522, 712, 198, 308],
    pointing:  [728, 712, 190, 308],
    laughing:  [925, 712, 195, 308],
    sitting:   [1122, 720, 208, 298],
  };

  function renderAllSpriteCanvases(root = document) {
    root.querySelectorAll('canvas.sprite-canvas').forEach((cv) => {
      const key = cv.dataset.sprite || 'bust';
      const rect = SPRITE_RECTS[key] || SPRITE_RECTS.bust;
      const [sx, sy, sw, sh] = rect;
      const targetW = Number(cv.dataset.width || 140);
      const targetH = Math.round(targetW * (sh / sw));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = targetW * dpr;
      cv.height = targetH * dpr;
      cv.style.width = targetW + 'px';
      cv.style.height = targetH + 'px';
      const c2 = cv.getContext('2d');
      c2.clearRect(0, 0, cv.width, cv.height);
      if (sheetImg.complete && sheetImg.naturalWidth > 0) {
        c2.drawImage(sheetImg, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
      }
    });
  }


  const targets = [
    { id: 'host', label: 'Talk to PRANAVXD', x: 450, y: 270, r: 65, color: '#00e5ff', isNpc: true },
    { id: 'arcade', label: '🕹️ ARCADE', x: 150, y: 130, r: 58, color: '#00e5ff' },
    { id: 'celebration', label: '🎂 CAKE ROOM', x: 750, y: 130, r: 58, color: '#1e90ff' },
    { id: 'gifts', label: '🎁 GIFT VAULT', x: 150, y: 455, r: 58, color: '#10e898' },
    { id: 'wishes', label: '💬 WISHES WALL', x: 750, y: 455, r: 58, color: '#38bdf8' },
    { id: 'secret', label: 'terminal:// ???', x: 835, y: 58, r: 44, color: '#ffb800', secret: true },
  ];

  let activeTarget = null;
  const actionBtn = document.getElementById('plaza-action-btn');

  function activateTarget(t) {
    if (!t) return;
    if (t.id === 'host') {
      sound.sfx('click');
      showHostDialogue();
    } else {
      sound.sfx('portal');
      navigate(t.id);
    }
  }

  actionBtn.addEventListener('click', () => activateTarget(activeTarget));

  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const dir = btn.dataset.dir;
    const setD = (val) => (input[dir] = val);
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); setD(true); });
    btn.addEventListener('pointerup', () => setD(false));
    btn.addEventListener('pointerleave', () => setD(false));
    btn.addEventListener('pointercancel', () => setD(false));
  });

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'w', 'W'].includes(e.key)) input.up = true;
    if (['ArrowDown', 's', 'S'].includes(e.key)) input.down = true;
    if (['ArrowLeft', 'a', 'A'].includes(e.key)) input.left = true;
    if (['ArrowRight', 'd', 'D'].includes(e.key)) input.right = true;
    if ((e.key === 'e' || e.key === 'E' || e.key === 'Enter') && currentZone === 'plaza' && activeTarget) {
      activateTarget(activeTarget);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (['ArrowUp', 'w', 'W'].includes(e.key)) input.up = false;
    if (['ArrowDown', 's', 'S'].includes(e.key)) input.down = false;
    if (['ArrowLeft', 'a', 'A'].includes(e.key)) input.left = false;
    if (['ArrowRight', 'd', 'D'].includes(e.key)) input.right = false;
  });

  function plazaLoop(ts) {
    if (currentZone === 'plaza') {
      let vx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let vy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (vx && vy) { vx *= 0.7071; vy *= 0.7071; }
      player.x = Math.max(36, Math.min(canvas.width - 36, player.x + vx * player.speed));
      player.y = Math.max(36, Math.min(canvas.height - 36, player.y + vy * player.speed));

      // Background & Neon Grid
      ctx.fillStyle = '#050e21';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = 'rgba(0, 229, 255, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= canvas.width; x += 45) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
      for (let y = 0; y <= canvas.height; y += 45) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

      // Center Emblem Ring
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(450, 290, 96, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#00e5ff';
      ctx.font = 'bold 15px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PRANAVXD BIRTHDAY PLAZA • 17 DEC 2026', 450, 182);

      const pulse = 1 + Math.sin(ts / 320) * 0.08;

      // Draw Portals & Host NPC
      targets.forEach((t) => {
        if (t.isNpc) {
          ctx.fillStyle = 'rgba(0, 229, 255, 0.25)';
          ctx.beginPath();
          ctx.ellipse(t.x, t.y + 30, 34, 11, 0, 0, Math.PI * 2);
          ctx.fill();

          if (sheetImg.complete && sheetImg.naturalWidth > 0) {
            const [fsx, fsy, fsw, fsh] = SPRITE_RECTS.front;
            const npcH = 104;
            const npcW = Math.round(npcH * (fsw / fsh));
            ctx.drawImage(sheetImg, fsx, fsy, fsw, fsh, t.x - npcW / 2, t.y - npcH + 28, npcW, npcH);
          } else {
            ctx.fillStyle = '#1e90ff';
            ctx.beginPath();
            ctx.arc(t.x, t.y, 24, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#00e5ff';
          ctx.font = 'bold 12px "Chakra Petch", sans-serif';
          ctx.fillText('★ PRANAVXD (HOST)', t.x, t.y - 84);
        } else {
          const rad = (t.secret ? 22 : 34) * pulse;
          ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
          ctx.strokeStyle = t.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(t.x, t.y, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = t.secret ? '#ffb800' : '#eef6ff';
          ctx.font = 'bold 13px "Chakra Petch", sans-serif';
          ctx.fillText(t.label, t.x, t.y - (t.secret ? 30 : 44));
        }
      });

      // Draw Player
      ctx.fillStyle = 'rgba(0, 229, 255, 0.24)';
      ctx.beginPath();
      ctx.arc(player.x, player.y, 23, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#00e5ff';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText('YOU', player.x, player.y - 24);

      // Proximity check
      let nearest = null;
      let best = Infinity;
      targets.forEach((t) => {
        const d = Math.hypot(player.x - t.x, player.y - t.y);
        if (d <= t.r && d < best) { best = d; nearest = t; }
      });

      if (nearest !== activeTarget) {
        activeTarget = nearest;
        if (nearest) {
          actionBtn.disabled = false;
          actionBtn.classList.add('cyber-btn--primary');
          actionBtn.textContent = `⚡ ${nearest.label}`;
        } else {
          actionBtn.disabled = true;
          actionBtn.classList.remove('cyber-btn--primary');
          actionBtn.textContent = 'Move to Portal';
        }
      }
    }
    requestAnimationFrame(plazaLoop);
  }
  requestAnimationFrame(plazaLoop);

  // --- ZONE 03: MINI-GAME ARCADE ---
  const arcadeBox = document.getElementById('arcade-container');
  const QUIZ = [
    { q: 'What is the official date of PRANAVXD Birthday World?', opts: ['17 December 2026', '31 February 2026', '1 April 2026', '25 December 2026'], ans: 0, quip: '17 December 2026 is locked into the mainframe!' },
    { q: 'What is PRANAVXD Studios signature color aesthetic?', opts: ['Pastel Pink', 'Dark Futuristic Blue & Electric Cyan Neon', 'Beige Gray', 'Lime Green'], ans: 1, quip: 'Electric blue & cyan neon — straight off the hoodie!' },
    { q: 'What is Pranav’s #1 excuse when a feature acts weird?', opts: ['"It works on my machine."', '"Cosmic rays flipped a bit."', '"It’s an undocumented Easter egg."', 'All of the above simultaneously'], ans: 3, quip: 'True developers use all three!' },
    { q: 'What is the motto on the PRANAVXD character sheet?', opts: ['Sleep Later, Debug Forever', 'Play • Create • Explore — Dream Bigger... Create More...', '404 Motivation Not Found', 'Ctrl+C, Ctrl+V'], ans: 1, quip: 'Exact match from the character sheet!' },
    { q: 'What is your official reward for completing this quest?', opts: ['A private island', '10,000 V-Bucks', 'Absolutely nothing. Probably. (Plus elite friend status)', 'Admin password'], ans: 2, quip: 'Honesty in quest design is rare.' },
  ];

  function renderQuiz() {
    let idx = 0, score = 0, locked = false;
    function draw() {
      if (idx >= QUIZ.length) {
        arcadeBox.innerHTML = `<div style="text-align:center;">
          <span class="cyber-badge">${score === QUIZ.length ? 'S-RANK: DAY-ONE LEGEND' : 'A-RANK: CERTIFIED SQUAD'}</span>
          <h3 class="cyan-text" style="font-size:1.5rem; margin:12px 0;">SCORE: ${score} / ${QUIZ.length}</h3>
          <button type="button" id="quiz-retry" class="cyber-btn cyber-btn--primary">↻ Replay Quiz</button>
        </div>`;
        document.getElementById('quiz-retry').onclick = () => renderQuiz();
        return;
      }
      const item = QUIZ[idx];
      arcadeBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
          <span class="cyber-badge">QUESTION ${idx + 1} / ${QUIZ.length}</span>
          <span class="cyber-badge">SCORE: ${score}</span>
        </div>
        <h3 style="margin-bottom:14px;">${item.q}</h3>
        <div style="display:grid; gap:10px;">
          ${item.opts.map((o, i) => `<button type="button" class="cyber-btn quiz-opt" data-i="${i}" style="justify-content:flex-start; text-transform:none; font-family:var(--font-body);">${o}</button>`).join('')}
        </div>
        <div id="quiz-fb" style="margin-top:14px;"></div>`;
      locked = false;
      document.querySelectorAll('.quiz-opt').forEach((btn) => {
        btn.onclick = () => {
          if (locked) return;
          locked = true;
          const pick = Number(btn.dataset.i);
          if (pick === item.ans) {
            score++;
            btn.style.borderColor = 'var(--success)';
            sound.sfx('success');
          } else {
            btn.style.borderColor = 'var(--danger)';
            sound.sfx('error');
          }
          document.getElementById('quiz-fb').innerHTML = `
            <p class="cyan-text" style="margin:0 0 10px;">${item.quip}</p>
            <button type="button" id="quiz-next" class="cyber-btn cyber-btn--primary">Next →</button>`;
          document.getElementById('quiz-next').onclick = () => { idx++; draw(); };
        };
      });
    }
    draw();
  }

  let catchRaf = null;
  function renderCatchGame() {
    cancelAnimationFrame(catchRaf);
    arcadeBox.innerHTML = `
      <div style="text-align:center;">
        <h3 class="cyan-text">CATCH THE BIRTHDAY GIFTS</h3>
        <p class="muted-note">Slide your finger across the box to catch 🎁 & 🎂 (+10) and dodge 🐛 bugs (-15)!</p>
        <div style="display:flex; justify-content:center; gap:12px; margin-bottom:12px;">
          <span id="catch-score" class="cyber-badge">SCORE: 0</span>
          <span id="catch-time" class="cyber-badge">TIME: 25s</span>
        </div>
        <canvas id="catch-canvas" width="360" height="300" style="width:100%; max-width:380px; border-radius:12px; border:1px solid var(--border-neon); touch-action:none; background:#040c1d;"></canvas>
        <div style="margin-top:12px;">
          <button type="button" id="catch-start" class="cyber-btn cyber-btn--primary">▶ Start Gift Catcher</button>
        </div>
      </div>`;

    const c = document.getElementById('catch-canvas');
    const gctx = c.getContext('2d');
    let bx = 180, items = [], score = 0, timeLeft = 25, running = false, tick = 0, timerId = null;

    function moveX(clientX) {
      const r = c.getBoundingClientRect();
      bx = Math.max(40, Math.min(c.width - 40, ((clientX - r.left) / r.width) * c.width));
    }
    c.addEventListener('mousemove', (e) => running && moveX(e.clientX));
    c.addEventListener('touchmove', (e) => { if (running && e.touches[0]) moveX(e.touches[0].clientX); });

    document.getElementById('catch-start').onclick = () => {
      score = 0; timeLeft = 25; items = []; running = true;
      document.getElementById('catch-score').textContent = 'SCORE: 0';
      document.getElementById('catch-time').textContent = 'TIME: 25s';
      clearInterval(timerId);
      timerId = setInterval(() => {
        timeLeft--;
        const tEl = document.getElementById('catch-time');
        if (tEl) tEl.textContent = `TIME: ${timeLeft}s`;
        if (timeLeft <= 0) { running = false; clearInterval(timerId); sound.sfx('success'); }
      }, 1000);
      loop();
    };

    function loop() {
      if (!running || !document.getElementById('catch-canvas')) return;
      gctx.fillStyle = '#040c1d';
      gctx.fillRect(0, 0, c.width, c.height);
      if (++tick % 26 === 0) {
        const bug = Math.random() < 0.25;
        items.push({ x: 24 + Math.random() * (c.width - 48), y: -16, vy: 2.8 + Math.random() * 2, bug, icon: bug ? '🐛' : Math.random() > 0.5 ? '🎁' : '🎂' });
      }
      gctx.fillStyle = '#00e5ff';
      gctx.fillRect(bx - 36, c.height - 26, 72, 14);
      gctx.font = '22px sans-serif';
      gctx.textAlign = 'center';

      items = items.filter((it) => {
        it.y += it.vy;
        gctx.fillText(it.icon, it.x, it.y);
        if (Math.abs(it.x - bx) < 46 && it.y >= c.height - 34 && it.y <= c.height - 8) {
          score = it.bug ? Math.max(0, score - 15) : score + 10;
          sound.sfx(it.bug ? 'error' : 'click');
          const sEl = document.getElementById('catch-score');
          if (sEl) sEl.textContent = `SCORE: ${score}`;
          return false;
        }
        return it.y < c.height + 24;
      });
      catchRaf = requestAnimationFrame(loop);
    }
  }

  function renderReflexGame() {
    let state = 'idle', start = 0, tId = null;
    arcadeBox.innerHTML = `
      <div style="text-align:center;">
        <h3 class="cyan-text">CYBER REFLEX CHALLENGE</h3>
        <p class="muted-note">Wait for the reactor box to turn CYAN, then tap immediately!</p>
        <button type="button" id="reflex-pad" style="width:100%; max-width:400px; height:180px; border-radius:16px; border:2px solid var(--cyan-neon); background:#081836; color:#eef6ff; font-family:var(--font-display); font-size:1.2rem; font-weight:700; cursor:pointer;">
          TAP TO ARM REFLEX SENSOR
        </button>
      </div>`;
    const pad = document.getElementById('reflex-pad');
    pad.onclick = () => {
      if (state === 'idle' || state === 'done' || state === 'early') {
        state = 'wait';
        pad.style.background = '#1a103c';
        pad.style.color = '#eef6ff';
        pad.textContent = 'HOLD STEADY... WAIT FOR CYAN...';
        clearTimeout(tId);
        tId = setTimeout(() => {
          state = 'ready';
          start = performance.now();
          pad.style.background = '#00e5ff';
          pad.style.color = '#020814';
          pad.textContent = '⚡ TAP NOW! ⚡';
        }, 1400 + Math.random() * 2200);
      } else if (state === 'wait') {
        clearTimeout(tId);
        state = 'early';
        pad.style.background = '#4a1026';
        pad.textContent = 'TOO EARLY! Tap to retry';
        sound.sfx('error');
      } else if (state === 'ready') {
        const ms = Math.round(performance.now() - start);
        state = 'done';
        pad.style.background = '#081836';
        pad.style.color = '#eef6ff';
        pad.textContent = `${ms} ms! (${ms < 270 ? 'Pro Gamer Reflexes' : 'Nice!'}) — Tap again`;
        sound.sfx('success');
      }
    };
  }

  function renderMemeGame() {
    const SCENARIOS = [
      { s: 'Pranav invites you to a "quick 15-minute match" at 11:45 PM.', c: ['Join immediately', 'Ask "Ranked or chill?"', 'Pretend Wi-Fi died'], r: 'You finally log off at 3:40 AM after 4 losses and 1 "can’t end on a loss" win!' },
      { s: 'Someone asks: "Wait, how old is Pranav turning in 2026?"', c: ['Check the system logs', 'Guess a random number', 'Say "Old enough to debug CSS"'], r: 'Classification: LEVEL UP (Age withheld until confirmed by the project owner).' },
    ];
    let step = 0;
    function draw() {
      if (step >= SCENARIOS.length) {
        arcadeBox.innerHTML = `<div style="text-align:center;"><h3 class="cyan-text">+200 PARTY AURA UNLOCKED!</h3><button type="button" id="meme-retry" class="cyber-btn cyber-btn--primary" style="margin-top:12px;">↻ Replay</button></div>`;
        document.getElementById('meme-retry').onclick = () => { step = 0; draw(); };
        return;
      }
      const sc = SCENARIOS[step];
      arcadeBox.innerHTML = `
        <div class="alert-box">“${sc.s}”</div>
        <div style="display:grid; gap:10px;">
          ${sc.c.map((label) => `<button type="button" class="cyber-btn meme-opt" style="justify-content:flex-start; text-transform:none; font-family:var(--font-body);">${label}</button>`).join('')}
        </div>
        <div id="meme-res" style="margin-top:14px;"></div>`;
      document.querySelectorAll('.meme-opt').forEach((b) => {
        b.onclick = () => {
          sound.sfx('success');
          document.getElementById('meme-res').innerHTML = `<p class="cyan-text">${sc.r}</p><button type="button" id="meme-next" class="cyber-btn cyber-btn--primary">Next →</button>`;
          document.getElementById('meme-next').onclick = () => { step++; draw(); };
        };
      });
    }
    draw();
  }

  document.querySelectorAll('.arcade-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.arcade-tab').forEach((t) => t.classList.remove('cyber-btn--primary'));
      tab.classList.add('cyber-btn--primary');
      sound.sfx('click');
      const id = tab.dataset.tab;
      if (id === 'quiz') renderQuiz();
      else if (id === 'catch') renderCatchGame();
      else if (id === 'reflex') renderReflexGame();
      else if (id === 'meme') renderMemeGame();
    });
  });
  renderQuiz();

  // --- ZONE 04: CELEBRATION CAKE ---
  let candles = [true, true, true, true, true];
  const candlesRow = document.getElementById('candles-row');
  const celebCard = document.getElementById('celebration-card');
  const celebChar = document.getElementById('celebration-char');
  const banner = document.getElementById('overdrive-banner');
  const confettiLayer = document.getElementById('confetti-layer');

  function activateOverdrive() {
    celebCard.classList.add('overdrive');
    celebChar.dataset.sprite = 'laughing';
    celebChar.dataset.width = '140';
    renderAllSpriteCanvases();
    banner.classList.remove('hidden');
    confettiLayer.innerHTML = Array.from({ length: 22 })
      .map((_, i) => `<span class="confetti-dot" style="left:${(i * 19) % 95}%; top:${(i * 13) % 85}%; background:${i % 2 ? '#00e5ff' : '#ffffff'};"></span>`)
      .join('');
    sound.sfx('success');
  }

  function renderCandles() {
    candlesRow.innerHTML = candles
      .map(
        (lit, i) => `<button type="button" class="candle-btn" data-c="${i}" aria-label="Candle ${i + 1}">
          <span class="flame ${lit ? '' : 'out'}"></span>
          <span class="candle-stick"></span>
        </button>`
      )
      .join('');
    document.querySelectorAll('.candle-btn').forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.c);
        candles[i] = !candles[i];
        sound.sfx('click');
        renderCandles();
        if (candles.every((v) => !v)) activateOverdrive();
      };
    });
  }
  renderCandles();

  document.getElementById('trigger-reveal-btn').onclick = activateOverdrive;
  document.getElementById('relight-candles-btn').onclick = () => {
    candles = [true, true, true, true, true];
    celebCard.classList.remove('overdrive');
    celebChar.dataset.sprite = 'happy';
    celebChar.dataset.width = '130';
    renderAllSpriteCanvases();
    banner.classList.add('hidden');
    confettiLayer.innerHTML = '';
    renderCandles();
  };

  // --- ZONE 05: GIFT VAULT ---
  const GIFTS = [
    { id: 1, box: 'CRATE #01', tier: 'MYTHIC', icon: '⚡', title: 'Infinite FPS Pass', msg: 'Grants +240 FPS in every game you play this year—purely psychological.' },
    { id: 2, box: 'CRATE #02', tier: 'LEGENDARY', icon: '🛡️', title: 'Zero-Bug Deployment Token', msg: 'Redeemable once when pushing code on a Friday night.' },
    { id: 3, box: 'CRATE #03', tier: 'EPIC', icon: '🎧', title: 'PRANAVXD VIP Hoodie Skin', msg: 'Unlocks signature cyber-blue headphones and main-character posture.' },
    { id: 4, box: 'CRATE #04', tier: 'RARE', icon: '🍰', title: 'Holographic Cake Slice', msg: '100% digital, 0 calories, completely immune to melting.' },
    { id: 5, box: 'CRATE #05', tier: 'CHAOTIC', icon: '🎲', title: 'Excuse Generator v2026', msg: 'Instant 999ms ping excuse whenever you miss a shot.' },
    { id: 6, box: 'CRATE #06', tier: 'SECRET KEY', icon: '🔑', title: 'Encrypted Dev Coordinates', msg: 'Secret Room unlock code: PRANAV2026' },
  ];
  const openedGifts = new Set();

  function renderGifts() {
    document.getElementById('gifts-opened-badge').textContent = `OPENED: ${openedGifts.size} / ${GIFTS.length}`;
    document.getElementById('gifts-grid').innerHTML = GIFTS.map((g) => {
      const open = openedGifts.has(g.id);
      return `<div class="cyber-panel" style="padding:18px; display:flex; flex-direction:column; justify-content:space-between; border-color:${open ? 'var(--success)' : ''};">
        <div>
          <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
            <span class="cyber-badge">${g.box}</span>
            <span class="cyber-badge">${g.tier}</span>
          </div>
          ${
            open
              ? `<div style="font-size:2rem; margin-bottom:6px;">${g.icon}</div><h3 class="cyan-text">${g.title}</h3><p class="muted-note" style="margin-top:6px;">${g.msg}</p>`
              : `<div style="text-align:center; padding:22px 8px;"><div style="font-size:2.4rem;">🎁</div><p class="muted-note">Encrypted birthday crate. Tap below to open!</p></div>`
          }
        </div>
        <button type="button" class="cyber-btn ${open ? '' : 'cyber-btn--primary'}" data-gift="${g.id}" style="width:100%; margin-top:12px;">
          ${open ? '✓ Unsealed' : '⚡ Open Crate'}
        </button>
      </div>`;
    }).join('');

    document.querySelectorAll('[data-gift]').forEach((b) => {
      b.onclick = () => {
        openedGifts.add(Number(b.dataset.gift));
        sound.sfx('success');
        renderGifts();
      };
    });
  }
  renderGifts();

  // --- ZONE 06: WISHES WALL (localStorage powered so it works 100% offline/static) ---
  const DEFAULT_WISHES = [
    { nick: 'PRANAVXD_System', msg: 'Welcome to the 2026 Birthday Guestbook! Drop your wish on the left.', date: '17 Dec 2026' },
  ];
  let wishes = [];
  try {
    wishes = JSON.parse(localStorage.getItem('pranavxd_wishes_v1') || 'null') || DEFAULT_WISHES;
  } catch {
    wishes = DEFAULT_WISHES;
  }

  function renderWishes() {
    document.getElementById('wishes-list').innerHTML = wishes
      .map(
        (w) => `<article class="cyber-panel" style="padding:16px;">
          <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
            <strong class="cyan-text">@${w.nick.replace(/[<>]/g, '')}</strong>
            <span style="font-size:0.75rem; color:var(--text-muted);">${w.date}</span>
          </div>
          <p style="margin:0; line-height:1.5;">${w.msg.replace(/[<>]/g, '')}</p>
        </article>`
      )
      .join('');
  }
  renderWishes();

  document.getElementById('wish-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nick = document.getElementById('wish-nickname').value.trim();
    const msg = document.getElementById('wish-message').value.trim();
    if (nick.length < 2 || msg.length < 3) return;
    wishes.unshift({ nick, msg, date: new Date().toLocaleDateString() });
    try { localStorage.setItem('pranavxd_wishes_v1', JSON.stringify(wishes)); } catch {}
    document.getElementById('wish-nickname').value = '';
    document.getElementById('wish-message').value = '';
    const fb = document.getElementById('wish-feedback');
    fb.textContent = '✓ Birthday wish posted to the wall!';
    fb.classList.remove('hidden');
    sound.sfx('success');
    renderWishes();
  });

  // --- ZONE 07: SECRET DEV ROOM ---
  const logs = [
    '> Booting PRANAVXD_DEV_NODE v2026.12.17 (Vanilla Edition)...',
    '> Status: Zero npm dependencies. Zero white screens. Pure speed.',
    '> Hint: Check Crate #06 in the Gift Vault for the secret code.',
  ];
  const termBox = document.getElementById('terminal-log');
  function renderLogs() {
    termBox.innerHTML = logs.map((l) => `<div>${l}</div>`).join('');
  }
  renderLogs();

  document.getElementById('mystery-dev-btn').onclick = () => {
    const jokes = [
      '> DIAGNOSTIC: Birthday hype at 9001%. Build time: 0.00 seconds.',
      '> PATCH NOTE: Removed 300MB of node_modules and replaced with pure JS.',
      '> SYSTEM: Ready for instant GitHub Pages deployment from main branch!',
    ];
    logs.push(jokes[logs.length % jokes.length]);
    sound.sfx('portal');
    renderLogs();
  };

  document.getElementById('secret-code-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = document.getElementById('secret-code-input').value.trim().toUpperCase();
    if (val === 'PRANAV2026') {
      document.getElementById('secret-unlocked-box').classList.remove('hidden');
      sound.sfx('success');
    } else {
      logs.push(`> ACCESS DENIED for "${val}". Hint: Open Crate #06 in Gifts.`);
      sound.sfx('error');
      renderLogs();
    }
  });

  updateProgress();
})();
