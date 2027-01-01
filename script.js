/* ==========================================================================
   Sitekaari — Progressive Enhancement Script (Steps 1–3)
   1. Active nav dot via IntersectionObserver (#top, #about, #work, #notes).
   2. Smooth scroll-linked atmosphere: Dawn -> Daylight Blue -> Dusk -> Twilight
      + auto light/dark theme inversion on body.is-twilight.
   3. Section-anchored Hero split-fan & dot exit (independent of total page height).
   4. Native <dialog> Project Detail Overlay with top-layer exit & light-dismiss
      fallbacks.
   5. Ambient fixed <canvas> particles (38 mobile / 54 desktop).
   6. Scroll-linked Twilight Notes <canvas> particle morph (220 mobile / 300
      desktop): Stage A scatter -> Stage B curving wireframe grid -> Stage C
      scatter & reform into dot-matrix words: plan, craft, ship.
      Both canvas loops pause when hidden or under prefers-reduced-motion.
   ========================================================================== */

(() => {
  const prefersMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const supportsScrollTimeline =
    typeof CSS !== 'undefined' &&
    CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');

  const topNav = document.getElementById('top-nav');
  const navDot = document.getElementById('nav-dot');
  const navLinks = Array.from(document.querySelectorAll('.top-nav__link'));
  const aboutLink = document.querySelector('.top-nav__link[data-section="about"]');
  const workLink = document.querySelector('.top-nav__link[data-section="work"]');
  const notesLink = document.querySelector('.top-nav__link[data-section="notes"]');

  const heroSection = document.getElementById('top');
  const aboutSection = document.getElementById('about');
  const workSection = document.getElementById('work');
  const notesSection = document.getElementById('notes');
  const notesTrack = document.getElementById('notes-track');
  const notesLead = document.getElementById('notes-lead');
  const navNote = document.getElementById('nav-note');

  const progressBar = document.getElementById('scroll-progress');
  const skyAbout = document.getElementById('sky-about');
  const skyDusk = document.getElementById('sky-dusk');
  const skyTwilight = document.getElementById('sky-twilight');
  const heroDots = document.getElementById('hero-dots');
  const scrollCueWrap = document.getElementById('scroll-cue-wrap');
  const sheetGrid = document.querySelector('.paper-sheet--grid');
  const sheetCream = document.querySelector('.paper-sheet--cream');
  const sheetFolio = document.querySelector('.paper-sheet--folio');
  const sheetAccent = document.querySelector('.paper-sheet--accent');

  let activeLink = null;
  let noteTimer = null;
  let lastDotX = 0;
  let lastViewportWidth = window.innerWidth;

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => t * t * (3 - 2 * t);

  // --------------------------------------------------------------------------
  // 1. Active Nav Dot (IntersectionObserver across #top, #about, #work, #notes)
  // --------------------------------------------------------------------------
  function positionDot(link, bounce = false) {
    if (!navDot || !topNav) return;
    if (!link) {
      navDot.classList.remove('is-visible', 'is-bouncing');
      navDot.style.transform = `translate3d(${lastDotX}px, 0, 0) scale(0)`;
      return;
    }
    const navRect = topNav.querySelector('.top-nav__inner').getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    const x = linkRect.left - navRect.left + linkRect.width / 2 - 2.75;
    lastDotX = x;
    navDot.style.transform = `translate3d(${x}px, 0, 0) scale(1)`;
    navDot.classList.add('is-visible');

    if (bounce && prefersMotion.matches) {
      navDot.classList.remove('is-bouncing');
      void navDot.offsetWidth;
      navDot.classList.add('is-bouncing');
    }
  }

  function setActiveLink(link) {
    if (activeLink === link) return;
    navLinks.forEach((item) => item.removeAttribute('aria-current'));
    const changed = Boolean(link);
    activeLink = link;
    if (activeLink) {
      activeLink.setAttribute('aria-current', 'location');
    }
    positionDot(activeLink, changed);
  }

  function showUpcomingNotice(label) {
    if (!navNote) return;
    window.clearTimeout(noteTimer);
    navNote.textContent = `${label} is planned for a later step.`;
    navNote.hidden = false;
    noteTimer = window.setTimeout(() => {
      navNote.hidden = true;
    }, 2400);
  }

  navLinks.forEach((link) => {
    const upcoming = link.dataset.upcoming;
    if (upcoming) {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        setActiveLink(link);
        showUpcomingNotice(upcoming);
      });
    } else {
      link.addEventListener('click', () => {
        setActiveLink(link);
      });
    }
  });

  const observedSections = [
    { el: heroSection, link: null },
    { el: aboutSection, link: aboutLink },
    { el: workSection, link: workLink },
    { el: notesSection, link: notesLink },
  ].filter((item) => item.el);

  if (observedSections.length > 0) {
    const sectionRatios = new Map();
    const sectionById = new Map();
    observedSections.forEach(({ el, link }) => {
      sectionRatios.set(el.id, 0);
      sectionById.set(el.id, link);
    });

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          sectionRatios.set(entry.target.id, entry.intersectionRatio);
        }

        let bestId = null;
        let bestRatio = -1;
        for (const [id, ratio] of sectionRatios) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }

        if (bestId !== null && bestRatio > 0) {
          setActiveLink(sectionById.get(bestId));
        }
      },
      {
        rootMargin: '-20% 0px -20% 0px',
        threshold: [0, 0.15, 0.35, 0.6, 0.85, 1],
      }
    );

    observedSections.forEach(({ el }) => sectionObserver.observe(el));
  }

  window.addEventListener(
    'resize',
    () => {
      if (window.innerWidth !== lastViewportWidth && activeLink) {
        positionDot(activeLink, false);
      }
    },
    { passive: true }
  );

  // --------------------------------------------------------------------------
  // 2. Section-Anchored Atmosphere, Hero Exit & Twilight Theme Inversion
  // --------------------------------------------------------------------------
  let notesMorphProgress = 0;

  function applyScrollChoreography() {
    const sy = window.scrollY;
    const vh = window.innerHeight || 1;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    const totalP = clamp01(sy / maxScroll);

    if (topNav) {
      topNav.classList.toggle('is-scrolled', sy > 16);
    }

    if (!supportsScrollTimeline && progressBar) {
      progressBar.style.transform = `scaleX(${totalP})`;
    }

    // Track #notes bounds for dusk/twilight sky & nav polarity inversion
    if (notesSection) {
      const notesRect = notesSection.getBoundingClientRect();
      const isTwilight = notesRect.top < vh * 0.42 && notesRect.bottom > vh * 0.15;
      document.body.classList.toggle('is-twilight', isTwilight);

      if (prefersMotion.matches) {
        // Dusk fades in smoothly as #notes climbs up the viewport
        const duskP = smoothstep(clamp01((vh * 0.92 - notesRect.top) / (vh * 0.72)));
        // Deep twilight navy takes over as we enter the morph track
        const twilightP = smoothstep(clamp01((vh * 0.28 - notesRect.top) / (vh * 0.68)));
        if (skyDusk) skyDusk.style.opacity = duskP.toFixed(4);
        if (skyTwilight) skyTwilight.style.opacity = twilightP.toFixed(4);
      } else {
        if (skyDusk) skyDusk.style.opacity = '0';
        if (skyTwilight) skyTwilight.style.opacity = isTwilight ? '1' : '0';
      }
    }

    // Section-anchored Hero exit & Dawn -> Daylight sky (stable at any page length)
    if (heroSection && prefersMotion.matches) {
      const heroH = Math.max(1, heroSection.offsetHeight);
      const hp = clamp01(sy / heroH);

      const skyP = smoothstep(clamp01((hp - 0.08) / 0.7));
      if (skyAbout) skyAbout.style.opacity = skyP.toFixed(4);

      const fan = (end) => clamp01(hp / end);
      const flOuter = fan(0.58);
      const flInner = fan(0.54);
      const frInner = fan(0.54);
      const frOuter = fan(0.58);
      const dotP = fan(0.6);
      const cueP = fan(0.28);

      if (heroDots) {
        heroDots.style.transform = `translate3d(${-14 * dotP}px, ${-42 * dotP}px, 0) scale(${1 - 0.14 * dotP})`;
        heroDots.style.opacity = (1 - dotP).toFixed(4);
      }
      if (sheetGrid) {
        sheetGrid.style.transform = `translate3d(${-44 * flOuter}%, ${14 * flOuter}%, 0) rotate(${-6 - 10 * flOuter}deg)`;
        sheetGrid.style.opacity = (1 - flOuter).toFixed(4);
      }
      if (sheetCream) {
        sheetCream.style.transform = `translate3d(${-28 * flInner}%, ${18 * flInner}%, 0) rotate(${2.8 - 8.8 * flInner}deg)`;
        sheetCream.style.opacity = (1 - flInner).toFixed(4);
      }
      if (sheetFolio) {
        sheetFolio.style.transform = `translate3d(${28 * frInner}%, ${18 * frInner}%, 0) rotate(${-2.5 + 8.5 * frInner}deg)`;
        sheetFolio.style.opacity = (1 - frInner).toFixed(4);
      }
      if (sheetAccent) {
        sheetAccent.style.transform = `translate3d(${44 * frOuter}%, ${14 * frOuter}%, 0) rotate(${7.5 + 10.5 * frOuter}deg)`;
        sheetAccent.style.opacity = (1 - frOuter).toFixed(4);
      }
      if (scrollCueWrap) {
        scrollCueWrap.style.opacity = (1 - cueP).toFixed(4);
        scrollCueWrap.style.transform = `translate3d(0, ${10 * cueP}px, 0)`;
      }
    }

    // Update #notes morph stage progress (0 = dusk entry, 1 = deep twilight words)
    if (notesTrack && prefersMotion.matches) {
      const tr = notesTrack.getBoundingClientRect();
      const travel = Math.max(1, tr.height - vh);
      notesMorphProgress = clamp01(-tr.top / travel);

      // Fade Stage A editorial quote cleanly out as wireframe grid settles in
      if (notesLead) {
        const leadFade = smoothstep(clamp01((notesMorphProgress - 0.14) / 0.2));
        notesLead.style.opacity = (1 - leadFade).toFixed(4);
        notesLead.style.transform = `translate3d(0, ${-18 * leadFade}px, 0)`;
      }
    }
  }

  function syncBlendedClass() {
    const active = prefersMotion.matches;
    if (aboutSection) aboutSection.classList.toggle('is-blended', active);
    if (workSection) workSection.classList.toggle('is-blended', active);
    if (notesSection) notesSection.classList.toggle('is-blended', active);
  }

  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      applyScrollChoreography();
      scrollTicking = false;
    });
  }

  syncBlendedClass();
  window.addEventListener('scroll', onScroll, { passive: true });
  applyScrollChoreography();

  // --------------------------------------------------------------------------
  // 3. Project Detail Overlay (Native <dialog> modal)
  // --------------------------------------------------------------------------
  const PROJECTS = [
    {
      index: '01 / 04',
      title: 'Sitekaari',
      status: 'In progress',
      active: true,
      summary: 'This studio site: scroll-driven atmosphere, plain HTML/CSS/JS, mobile-first craft.',
      detail:
        'Built step by step without frameworks to practice readable typography, calm spacing, scroll-driven atmospheric shifts, and accessible progressive enhancement.',
      goal: 'Create a calm, fast practice studio site that reads effortlessly on narrow phones before scaling up.',
      stack: 'Plain HTML5, CSS3, vanilla JavaScript, Google Fonts (Fraunces + DM Sans)',
      note: 'Currently in active development — Contact sheet is planned next.',
    },
    {
      index: '02 / 04',
      title: 'Local Restaurant Demo',
      status: 'Coming soon',
      active: false,
      summary: 'Planned showcase site: menu clarity, hours, and mobile table-booking flow.',
      detail:
        'An upcoming practice demo designed around the essentials diners actually look up on a phone—menu scanning, opening times, location details, and a clear booking path.',
      goal: 'Explore scannable menu hierarchy and quick thumb-friendly actions without cluttered popups.',
      stack: 'Planned: plain HTML, CSS, minimal JavaScript',
      note: 'Practice concept only — no live URL or real restaurant client attached.',
    },
    {
      index: '03 / 04',
      title: 'Neighborhood Clinic Demo',
      status: 'Coming soon',
      active: false,
      summary: 'Planned showcase site: calm layout, services, and appointment info.',
      detail:
        'An upcoming practice concept focused on reassuring clarity: clear service summaries, plain-language visiting info, and high-contrast contact details for anxious or busy visitors.',
      goal: 'Practice trustworthy editorial pacing, generous line height, and accessible contrast.',
      stack: 'Planned: plain HTML, CSS, minimal JavaScript',
      note: 'Practice concept only — no live URL or real clinic client attached.',
    },
    {
      index: '04 / 04',
      title: 'Independent Shop Demo',
      status: 'Coming soon',
      active: false,
      summary: 'Planned showcase site: simple product showcase built for fast phone browsing.',
      detail:
        'An upcoming practice demo exploring a lightweight catalog layout for small makers—clean product framing, honest descriptions, and crisp mobile browsing without heavy storefront bloat.',
      goal: 'Balance warm visual character with fast-loading, uncomplicated navigation.',
      stack: 'Planned: plain HTML, CSS, minimal JavaScript',
      note: 'Practice concept only — no live URL or real shop client attached.',
    },
  ];

  const dialog = document.getElementById('project-dialog');
  const dialogCloseBtn = document.getElementById('dialog-close');
  const dialogNextBtn = document.getElementById('dialog-next');
  const dialogCounter = document.getElementById('dialog-counter');
  const dialogStatus = document.getElementById('dialog-status');
  const dialogTitle = document.getElementById('project-dialog-title');
  const dialogSummary = document.getElementById('dialog-summary');
  const dialogDetail = document.getElementById('dialog-detail');
  const dialogGoal = document.getElementById('dialog-goal');
  const dialogStack = document.getElementById('dialog-stack');
  const dialogMetaStatus = document.getElementById('dialog-meta-status');
  const dialogNote = document.getElementById('dialog-note');
  const projectButtons = document.querySelectorAll('.work-card__action[data-project]');

  let currentProjectIndex = 0;
  let supportsDisplayTransition;

  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
  }

  function renderProject(idx) {
    const project = PROJECTS[idx];
    if (!project || !dialog) return;
    currentProjectIndex = idx;
    dialogCounter.textContent = project.index;
    dialogTitle.textContent = project.title;
    dialogStatus.textContent = project.status;
    dialogStatus.classList.toggle('status-pill--active', project.active);
    dialogSummary.textContent = project.summary;
    dialogDetail.textContent = project.detail;
    dialogGoal.textContent = project.goal;
    dialogStack.textContent = project.stack;
    dialogMetaStatus.textContent = project.status;
    dialogNote.textContent = project.note;
    dialog.scrollTop = 0;
  }

  async function closeProjectDialog() {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => window.setTimeout(r, 400)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  if (dialog) {
    projectButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number.parseInt(btn.dataset.project, 10);
        if (Number.isNaN(idx) || !PROJECTS[idx]) return;
        renderProject(idx);
        dialog.removeAttribute('data-closing');
        dialog.showModal();
      });
    });

    if (dialogCloseBtn) dialogCloseBtn.addEventListener('click', closeProjectDialog);
    if (dialogNextBtn) {
      dialogNextBtn.addEventListener('click', () => {
        renderProject((currentProjectIndex + 1) % PROJECTS.length);
      });
    }

    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeProjectDialog();
    });
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) closeProjectDialog();
      });
    }
  }

  // --------------------------------------------------------------------------
  // 4. Ambient Fixed Particle Canvas (paused under reduced motion / hidden)
  // --------------------------------------------------------------------------
  const ambientCanvas = document.getElementById('ambient-particles');
  const ambientCtx = ambientCanvas?.getContext?.('2d', { alpha: true });
  const AMBIENT_COLORS = ['255, 250, 240', '248, 203, 171', '255, 255, 255'];

  let ambW = 0;
  let ambH = 0;
  let ambientParticles = [];
  let ambientRaf = null;
  let ambientLast = 0;

  function createAmbientParticles() {
    const count = ambW < 720 ? 38 : 54;
    ambientParticles = Array.from({ length: count }, (_, i) => {
      const depth = 0.2 + Math.random() * 0.45;
      return {
        x: Math.random() * ambW,
        y: Math.random() * ambH,
        r: 1.3 + depth * 3.1,
        vy: 5 + depth * 11,
        swayAmp: 6 + Math.random() * 14,
        swaySpeed: 0.35 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        depth,
        alpha: 0.22 + Math.random() * 0.32,
        color: AMBIENT_COLORS[i % AMBIENT_COLORS.length],
      };
    });
  }

  function resizeAmbientCanvas() {
    if (!ambientCanvas || !ambientCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ambW = window.innerWidth;
    ambH = window.innerHeight;
    lastViewportWidth = ambW;
    ambientCanvas.width = Math.round(ambW * dpr);
    ambientCanvas.height = Math.round(ambH * dpr);
    ambientCanvas.style.width = `${ambW}px`;
    ambientCanvas.style.height = `${ambH}px`;
    ambientCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const target = ambW < 720 ? 38 : 54;
    if (ambientParticles.length === 0 || Math.abs(ambientParticles.length - target) > 8) {
      createAmbientParticles();
    } else {
      ambientParticles.forEach((p) => {
        if (p.x > ambW) p.x = Math.random() * ambW;
        if (p.y > ambH) p.y = Math.random() * ambH;
      });
    }
    drawAmbientFrame(0);
  }

  function drawAmbientFrame(dt) {
    if (!ambientCtx) return;
    ambientCtx.clearRect(0, 0, ambW, ambH);
    const scrollOffset = window.scrollY;
    const pad = 12;
    const wrapH = ambH + pad * 2;

    for (let i = 0; i < ambientParticles.length; i += 1) {
      const p = ambientParticles[i];
      if (dt > 0) {
        p.y -= p.vy * dt;
        p.phase += p.swaySpeed * dt;
        if (p.y < -pad) {
          p.y = ambH + pad;
          p.x = Math.random() * ambW;
        }
      }
      const drawX = p.x + Math.sin(p.phase) * p.swayAmp;
      const drawY = ((p.y - scrollOffset * p.depth * 0.45) % wrapH + wrapH) % wrapH - pad;
      ambientCtx.beginPath();
      ambientCtx.fillStyle = `rgba(${p.color}, ${p.alpha.toFixed(3)})`;
      ambientCtx.arc(drawX, drawY, p.r, 0, Math.PI * 2);
      ambientCtx.fill();
    }
  }

  function ambientLoop(time) {
    if (!prefersMotion.matches || document.hidden) {
      ambientRaf = null;
      return;
    }
    const dt = ambientLast ? Math.min((time - ambientLast) / 1000, 0.05) : 0.016;
    ambientLast = time;
    drawAmbientFrame(dt);
    ambientRaf = window.requestAnimationFrame(ambientLoop);
  }

  // --------------------------------------------------------------------------
  // 5. Twilight Notes Scroll-Linked Particle Morph Canvas
  //    Stage A: scatter outward from center
  //    Stage B: curving responsive wireframe grid of dots
  //    Stage C: scatter briefly -> dot-matrix words: plan, craft, ship
  // --------------------------------------------------------------------------
  const notesCanvas = document.getElementById('notes-canvas');
  const notesCtx = notesCanvas?.getContext?.('2d', { alpha: true });

  let nW = 0;
  let nH = 0;
  let morphDots = [];
  let notesInView = false;
  let notesRaf = null;

  // Deterministic pseudo-random helper for consistent scatter geometry
  function seeded(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // Sample crisp dot coordinates for "plan", "craft", "ship" from an offscreen canvas
  function sampleWordDots(targetCount, boxW, boxH) {
    const words = ['plan', 'craft', 'ship'];
    const off = document.createElement('canvas');
    const octx = off.getContext('2d', { willReadFrequently: true });
    off.width = Math.max(120, Math.round(boxW));
    off.height = Math.max(120, Math.round(boxH));

    const fontSize = Math.round(Math.min(off.height * 0.24, off.width * 0.23, 98));
    octx.clearRect(0, 0, off.width, off.height);
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `500 ${fontSize}px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif`;

    const lineGap = fontSize * 1.18;
    const startY = off.height * 0.5 - lineGap;
    words.forEach((word, i) => {
      octx.fillText(word, off.width * 0.5, startY + i * lineGap);
    });

    const data = octx.getImageData(0, 0, off.width, off.height).data;
    const step = off.width < 460 ? 5 : 6;
    const candidates = [];

    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        if (data[(y * off.width + x) * 4 + 3] > 128) {
          candidates.push({ x, y });
        }
      }
    }

    // Evenly subsample down to exact targetCount for crisp, balanced words
    const sampled = [];
    if (candidates.length === 0) {
      for (let i = 0; i < targetCount; i += 1) {
        sampled.push({ x: off.width * 0.5, y: off.height * 0.5 });
      }
      return sampled;
    }

    if (candidates.length <= targetCount) {
      for (let i = 0; i < targetCount; i += 1) {
        sampled.push(candidates[i % candidates.length]);
      }
      return sampled;
    }

    const stride = candidates.length / targetCount;
    for (let i = 0; i < targetCount; i += 1) {
      sampled.push(candidates[Math.floor(i * stride)]);
    }
    return sampled;
  }

  function buildMorphTargets() {
    if (!notesCanvas) return;
    const isReduced = !prefersMotion.matches;
    const count = nW < 640 ? 228 : 300; // crisp 180-240 budget on phones

    const cx = nW * 0.5;
    const cy = isReduced ? nH * 0.5 : nH * 0.53;
    const boxW = Math.min(nW - 36, 560);
    const boxH = isReduced ? nH * 0.92 : Math.min(nH * 0.58, 380);
    const wordPts = sampleWordDots(count, boxW, boxH);
    const wordOffsetX = cx - boxW * 0.5;
    const wordOffsetY = cy - boxH * 0.5;

    // Responsive curving wireframe grid geometry (Stage B)
    const cols = nW < 640 ? 12 : 15;
    const rows = Math.ceil(count / cols);
    const gridW = Math.min(nW - 44, 520);
    const gridH = Math.min(nH * 0.42, 260);
    const gridX0 = cx - gridW * 0.5;
    const gridY0 = cy - gridH * 0.5;

    morphDots = Array.from({ length: count }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const u = cols > 1 ? col / (cols - 1) : 0.5;
      const v = rows > 1 ? row / (rows - 1) : 0.5;
      const arch = Math.sin(u * Math.PI) * -22 + Math.sin(v * Math.PI) * 10;

      // Radial scatter vectors for Stage A & Stage C transition burst
      const angleA = seeded(i + 1) * Math.PI * 2;
      const distA = (0.14 + seeded(i + 51) * 0.36) * Math.min(nW, nH);
      const angleB = seeded(i + 131) * Math.PI * 2;
      const distB = (0.2 + seeded(i + 191) * 0.34) * Math.min(nW, nH);

      const wx = wordOffsetX + wordPts[i].x;
      const wy = wordOffsetY + wordPts[i].y;

      return {
        // Current rendered position
        x: isReduced ? wx : cx + Math.cos(angleA) * distA * 0.4,
        y: isReduced ? wy : cy + Math.sin(angleA) * distA * 0.4,
        // Stage A: outward scatter from center
        ax: cx + Math.cos(angleA) * distA,
        ay: cy + Math.sin(angleA) * distA,
        // Stage B: gently curving wireframe grid
        gx: gridX0 + u * gridW,
        gy: gridY0 + v * gridH + arch,
        // Brief scatter burst between Stage B and Stage C
        bx: cx + Math.cos(angleB) * distB,
        by: cy + Math.sin(angleB) * distB,
        // Stage C: dot-matrix words (plan, craft, ship)
        wx,
        wy,
        r: nW < 640 ? 1.7 + seeded(i + 9) * 0.7 : 2.0 + seeded(i + 9) * 0.8,
        twinkle: seeded(i + 29) * Math.PI * 2,
      };
    });
  }

  function resizeNotesCanvas() {
    if (!notesCanvas || !notesCtx) return;
    const rect = notesCanvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    nW = rect.width;
    nH = rect.height;
    notesCanvas.width = Math.round(nW * dpr);
    notesCanvas.height = Math.round(nH * dpr);
    notesCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildMorphTargets();
    drawNotesFrame(true, 0);
  }

  function drawNotesFrame(instant, timeSec) {
    if (!notesCtx || morphDots.length === 0) return;
    notesCtx.clearRect(0, 0, nW, nH);

    const isReduced = !prefersMotion.matches;
    const m = isReduced ? 1 : notesMorphProgress;

    // Subtle hairline connectors during Stage B wireframe grid
    if (!isReduced && m > 0.24 && m < 0.72) {
      const gridAlpha = Math.sin(clamp01((m - 0.24) / 0.48) * Math.PI) * 0.14;
      const cols = nW < 640 ? 12 : 15;
      notesCtx.strokeStyle = `rgba(246, 242, 234, ${gridAlpha.toFixed(3)})`;
      notesCtx.lineWidth = 1;
      notesCtx.beginPath();
      for (let i = 0; i < morphDots.length; i += 1) {
        const d = morphDots[i];
        if ((i % cols) < cols - 1 && i + 1 < morphDots.length) {
          notesCtx.moveTo(d.x, d.y);
          notesCtx.lineTo(morphDots[i + 1].x, morphDots[i + 1].y);
        }
      }
      notesCtx.stroke();
    }

    const lerpRate = instant ? 1 : 0.16;

    for (let i = 0; i < morphDots.length; i += 1) {
      const d = morphDots[i];
      let tx;
      let ty;
      let alpha = 0.92;
      let radius = d.r;

      if (isReduced) {
        tx = d.wx;
        ty = d.wy;
        alpha = 0.95;
        radius = d.r * 1.05;
      } else if (m < 0.26) {
        // Stage A: scatter smoothly outward from center
        const t = smoothstep(clamp01(m / 0.26));
        tx = lerp(d.ax * 0.5 + nW * 0.25, d.ax, t);
        ty = lerp(d.ay * 0.5 + nH * 0.265, d.ay, t);
        alpha = 0.45 + 0.4 * t;
      } else if (m < 0.58) {
        // Stage B: morph cleanly into curving wireframe grid
        const t = smoothstep(clamp01((m - 0.26) / 0.22));
        tx = lerp(d.ax, d.gx, t);
        ty = lerp(d.ay, d.gy, t);
        alpha = 0.72 + 0.2 * t;
      } else if (m < 0.72) {
        // Brief outward scatter before reforming words
        const t = smoothstep(clamp01((m - 0.58) / 0.14));
        tx = lerp(d.gx, d.bx, t);
        ty = lerp(d.gy, d.by, t);
        alpha = 0.85 - 0.25 * t;
      } else {
        // Stage C: snap cleanly into dot-matrix words: plan, craft, ship
        const t = smoothstep(clamp01((m - 0.72) / 0.18));
        tx = lerp(d.bx, d.wx, t);
        ty = lerp(d.by, d.wy, t);
        alpha = 0.65 + 0.33 * t;
        radius = d.r * (1 + 0.08 * t);
      }

      if (!isReduced) {
        const sway = m < 0.72 ? Math.sin(timeSec * 0.9 + d.twinkle) * 2.5 : 0;
        tx += sway;
      }

      d.x = lerp(d.x, tx, lerpRate);
      d.y = lerp(d.y, ty, lerpRate);

      notesCtx.fillStyle = `rgba(246, 242, 234, ${alpha.toFixed(3)})`;
      notesCtx.beginPath();
      notesCtx.arc(d.x, d.y, radius, 0, Math.PI * 2);
      notesCtx.fill();
    }
  }

  function notesLoop(time) {
    if (!prefersMotion.matches || document.hidden || !notesInView) {
      notesRaf = null;
      return;
    }
    drawNotesFrame(false, time / 1000);
    notesRaf = window.requestAnimationFrame(notesLoop);
  }

  function syncCanvasLoops() {
    if (prefersMotion.matches && !document.hidden) {
      if (ambientRaf === null && ambientCanvas) {
        ambientLast = 0;
        ambientRaf = window.requestAnimationFrame(ambientLoop);
      }
      if (notesRaf === null && notesInView && notesCanvas) {
        notesRaf = window.requestAnimationFrame(notesLoop);
      }
    } else {
      if (ambientRaf !== null) {
        window.cancelAnimationFrame(ambientRaf);
        ambientRaf = null;
        drawAmbientFrame(0);
      }
      if (notesRaf !== null) {
        window.cancelAnimationFrame(notesRaf);
        notesRaf = null;
      }
      if (notesCanvas) drawNotesFrame(true, 0);
    }
  }

  if (notesSection) {
    const notesVisObserver = new IntersectionObserver(
      (entries) => {
        notesInView = entries[0].isIntersecting;
        syncCanvasLoops();
      },
      { rootMargin: '25% 0px 25% 0px' }
    );
    notesVisObserver.observe(notesSection);
  }

  resizeAmbientCanvas();
  resizeNotesCanvas();
  syncCanvasLoops();

  // Re-sample dot-matrix words once DM Sans finishes loading
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      buildMorphTargets();
      drawNotesFrame(!prefersMotion.matches, 0);
    });
  }

  window.addEventListener(
    'resize',
    () => {
      resizeAmbientCanvas();
      resizeNotesCanvas();
      applyScrollChoreography();
    },
    { passive: true }
  );

  document.addEventListener('visibilitychange', syncCanvasLoops);
  if (typeof prefersMotion.addEventListener === 'function') {
    prefersMotion.addEventListener('change', () => {
      syncBlendedClass();
      resizeNotesCanvas();
      applyScrollChoreography();
      syncCanvasLoops();
    });
  }
})();
