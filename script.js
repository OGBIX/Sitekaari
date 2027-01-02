/* ==========================================================================
   Sitekaari — Progressive Enhancement Script (Steps 1–4)
   1. Active nav dot via IntersectionObserver (#top, #about, #work, #notes, #contact).
   2. Smooth scroll-linked atmosphere: Dawn -> Daylight Blue -> Dusk -> Twilight
      -> Dawn loop + auto light/dark theme inversion on body.is-twilight.
   3. Section-anchored Hero split-fan & dot exit (independent of total page height).
   4. Native <dialog> Project Detail Overlay with top-layer exit & light-dismiss
      fallbacks.
   5. Ambient fixed <canvas> particles (38 mobile / 54 desktop).
   6. Scroll-linked Twilight Notes <canvas> particle morph (220 mobile / 260
      desktop) with delta-time smoothing and organic dot-matrix words.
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
  const contactLink = document.querySelector('.top-nav__link[data-section="contact"]');

  const heroSection = document.getElementById('top');
  const aboutSection = document.getElementById('about');
  const workSection = document.getElementById('work');
  const notesSection = document.getElementById('notes');
  const contactSection = document.getElementById('contact');
  const notesScope = document.getElementById('notes-scope');
  const notesStage = document.getElementById('notes-stage');
  const notesSpacer = document.getElementById('notes-spacer');
  const notesList = document.querySelector('.notes-list');
  const noteItems = Array.from(document.querySelectorAll('.notes-item[data-word]'));
  const notesLead = document.getElementById('notes-lead');

  const progressBar = document.getElementById('scroll-progress');
  const skyAbout = document.getElementById('sky-about');
  const skyDusk = document.getElementById('sky-dusk');
  const skyTwilight = document.getElementById('sky-twilight');
  const skyClouds = document.getElementById('sky-clouds');
  const cloudEls = Array.from(document.querySelectorAll('#sky-clouds .cloud'));
  const skyBirds = document.getElementById('sky-birds');
  const birdEls = Array.from(document.querySelectorAll('#sky-birds .bird'));
  const heroDots = document.getElementById('hero-dots');
  const scrollCueWrap = document.getElementById('scroll-cue-wrap');
  const paperLayers = document.getElementById('paper-layers');
  const sheetGrid = document.querySelector('.paper-sheet--grid');
  const sheetCream = document.querySelector('.paper-sheet--cream');
  const sheetFolio = document.querySelector('.paper-sheet--folio');
  const sheetAccent = document.querySelector('.paper-sheet--accent');
  const workCards = Array.from(document.querySelectorAll('.work-card[data-project-index]'));

  let activeLink = null;
  let lastDotX = 0;
  let lastViewportWidth = window.innerWidth;
  let activeWordIndex = -1;
  let forceWorkVisible = window.location.hash === '#work';
  let workJumpUntil = 0;

  function clearCardInline(card) {
    card.classList.remove('is-entering');
    card.style.transform = '';
    card.style.opacity = '';
  }

  function setActiveWord(idx) {
    if (activeWordIndex === idx) return;
    activeWordIndex = idx;
    noteItems.forEach((item, i) => {
      item.classList.toggle('is-active', idx !== -1 && i === idx);
      item.classList.toggle('is-dimmed', idx !== -1 && i !== idx);
    });
  }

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

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      setActiveLink(link);
      if (link === workLink) {
        forceWorkVisible = true;
        workJumpUntil = performance.now() + 1400;
        workCards.forEach(clearCardInline);
      }
    });
  });

  const observedSections = [
    { el: heroSection, link: null },
    { el: aboutSection, link: aboutLink },
    { el: workSection, link: workLink },
    { el: notesSection, link: notesLink },
    { el: contactSection, link: contactLink },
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
  let targetDayProgress = 0;
  let targetCloudProgress = 0;
  let smoothDayProgress = 0;
  let smoothCloudProgress = 0;
  let atmoTime = 0;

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

    // Track daytime scroll progress across Hero -> About -> Work (for birds & clouds)
    const daySpan = workSection
      ? Math.max(1, workSection.offsetTop + workSection.offsetHeight - vh * 0.65)
      : vh * 2.5;
    targetDayProgress = clamp01(sy / daySpan);

    // Track #notes bounds for dusk/twilight sky & nav polarity inversion
    let contactExitingTwilight = false;
    let notesStageFade = 1;
    let cloudsOpacity = 1;
    let birdsOpacity = 1;
    if (notesSection) {
      const notesRect = notesSection.getBoundingClientRect();
      const contactRect = contactSection ? contactSection.getBoundingClientRect() : null;
      const isTwilight = notesRect.top < vh * 0.42 && notesRect.bottom > vh * 0.42;
      document.body.classList.toggle('is-twilight', isTwilight);

      if (prefersMotion.matches) {
        if (contactRect && contactRect.top < vh) {
          // Loop cleanly: Twilight -> Dusk glow -> Natural morning sky (zero blue flash)
          contactExitingTwilight = true;
          const contactRise = clamp01((vh - contactRect.top) / (vh * 0.85));
          const twilightOut = smoothstep(clamp01(contactRise / 0.5));
          const duskOut = smoothstep(clamp01((contactRise - 0.14) / 0.72));
          // Fade the sticky dot-matrix stage & dark mask away cleanly before #contact arrives
          notesStageFade = 1 - smoothstep(clamp01((vh - contactRect.top) / (vh * 0.46)));
          cloudsOpacity = duskOut * 0.92;
          birdsOpacity = 0;
          // Gently reset cloud framing while returning into #contact morning sky
          targetCloudProgress = (1 - contactRise) * 0.35;
          if (skyAbout) skyAbout.style.opacity = '0';
          if (skyTwilight) skyTwilight.style.opacity = (1 - twilightOut).toFixed(4);
          if (skyDusk) skyDusk.style.opacity = (1 - duskOut).toFixed(4);
        } else {
          // Dusk fades in smoothly as #notes climbs up the viewport
          const duskP = smoothstep(clamp01((vh * 0.92 - notesRect.top) / (vh * 0.72)));
          // Deep twilight navy takes over as we enter the morph track
          const twilightP = smoothstep(clamp01((vh * 0.28 - notesRect.top) / (vh * 0.68)));
          cloudsOpacity = 1 - duskP;
          // Fade distant birds cleanly out ahead of dusk
          birdsOpacity = 1 - smoothstep(clamp01((vh * 1.15 - notesRect.top) / (vh * 0.48)));
          targetCloudProgress = targetDayProgress;
          if (skyDusk) skyDusk.style.opacity = duskP.toFixed(4);
          if (skyTwilight) skyTwilight.style.opacity = twilightP.toFixed(4);
        }
        if (notesStage) {
          notesStage.style.opacity = notesStageFade.toFixed(4);
          notesStage.style.visibility = notesStageFade < 0.01 ? 'hidden' : '';
        }
      } else {
        cloudsOpacity = isTwilight ? 0 : 1;
        birdsOpacity = isTwilight ? 0 : 1;
        if (skyDusk) skyDusk.style.opacity = '0';
        if (skyTwilight) skyTwilight.style.opacity = isTwilight ? '1' : '0';
        if (notesStage) {
          notesStage.style.opacity = '';
          notesStage.style.visibility = '';
        }
      }
    }

    if (skyClouds) skyClouds.style.opacity = cloudsOpacity.toFixed(4);
    if (skyBirds) skyBirds.style.opacity = birdsOpacity.toFixed(4);

    // Continuous 3-stage paper handoff: Hero -> About (tucked depth) -> Work (cards emerge)
    const sheetSpecs = [
      {
        el: sheetGrid,
        r0: -6,
        aboutX: -22, aboutY: 5, aboutR: -9, aboutOp: 0.2, parallaxY: -18,
        gatherX: -4, gatherY: -30, gatherR: -2.5,
      },
      {
        el: sheetCream,
        r0: 2.8,
        aboutX: -26, aboutY: 11, aboutR: -3.2, aboutOp: 0.18, parallaxY: -12,
        gatherX: -12, gatherY: -38, gatherR: -1.4,
      },
      {
        el: sheetFolio,
        r0: -2.5,
        aboutX: 24, aboutY: 12, aboutR: 2.2, aboutOp: 0.16, parallaxY: -22,
        gatherX: -6, gatherY: -34, gatherR: -0.6,
      },
      {
        el: sheetAccent,
        r0: 7.5,
        aboutX: 20, aboutY: 5, aboutR: 10.5, aboutOp: 0.22, parallaxY: -16,
        gatherX: 4, gatherY: -28, gatherR: 2.2,
      },
    ];

    const cardSpecs = [
      { enterX: -26, enterXDesk: -40, enterY: 34, enterR: -4.2, targetR: -0.8 },  // 01 paper <- cream
      { enterX: -30, enterXDesk: -48, enterY: 40, enterR: -6.8, targetR: 1.15 },  // 02 grid  <- grid
      { enterX: 26,  enterXDesk: 40,  enterY: 36, enterR: 4.4,  targetR: -1.4 },  // 03 bright <- folio
      { enterX: 30,  enterXDesk: 48,  enterY: 42, enterR: 7.2,  targetR: 0.9 },   // 04 accent <- accent
    ];

    if (heroSection && prefersMotion.matches) {
      const heroH = Math.max(1, heroSection.offsetHeight);
      const hp = clamp01(sy / heroH);

      if (!contactExitingTwilight) {
        const skyP = smoothstep(clamp01((hp - 0.08) / 0.7));
        if (skyAbout) skyAbout.style.opacity = skyP.toFixed(4);
      }

      const dotP = clamp01(hp / 0.6);
      const cueP = clamp01(hp / 0.28);

      if (heroDots) {
        heroDots.style.transform = `translate3d(${-14 * dotP}px, ${-42 * dotP}px, 0) scale(${1 - 0.14 * dotP})`;
        heroDots.style.opacity = (1 - dotP).toFixed(4);
      }
      if (scrollCueWrap) {
        scrollCueWrap.style.opacity = (1 - cueP).toFixed(4);
        scrollCueWrap.style.transform = `translate3d(0, ${10 * cueP}px, 0)`;
      }

      const workRect = workSection ? workSection.getBoundingClientRect() : null;
      if (workRect && workRect.top > vh * 0.92 && performance.now() > workJumpUntil) {
        forceWorkVisible = false;
      }

      const tuckP = smoothstep(clamp01(hp / 0.72));
      const aboutParallax = clamp01((sy - heroH * 0.35) / Math.max(1, heroH));
      const workEnterP = workRect ? clamp01((vh * 0.96 - workRect.top) / (vh * 0.88)) : 0;
      const gatherP = smoothstep(clamp01(workEnterP / 0.72));
      const sheetOutP = smoothstep(clamp01((workEnterP - 0.44) / 0.46));
      const pastWork = workRect ? workRect.bottom < vh * 0.32 : false;
      const hideSheets =
        contactExitingTwilight ||
        pastWork ||
        workEnterP >= 0.96 ||
        (forceWorkVisible && workRect && workRect.top < vh * 0.55);

      if (paperLayers) {
        paperLayers.style.visibility = hideSheets ? 'hidden' : '';
        paperLayers.style.opacity = hideSheets ? '0' : '1';
      }

      if (!hideSheets) {
        sheetSpecs.forEach((s) => {
          if (!s.el) return;
          const xHeroToAbout = lerp(0, s.aboutX, tuckP);
          const yHeroToAbout = lerp(0, s.aboutY, tuckP);
          const rHeroToAbout = lerp(s.r0, s.aboutR, tuckP);
          const sHeroToAbout = lerp(1, 0.84, tuckP);
          const opHeroToAbout = lerp(1, s.aboutOp, tuckP);

          const x = lerp(xHeroToAbout, s.gatherX, gatherP);
          const y = lerp(yHeroToAbout, s.gatherY, gatherP);
          const pyPx = s.parallaxY * aboutParallax * tuckP * (1 - gatherP);
          const r = lerp(rHeroToAbout, s.gatherR, gatherP);
          const sc = lerp(sHeroToAbout, 0.96, gatherP);

          // Lift opacity slightly as sheets gather toward Work, then crossfade cleanly out
          const gatherLift = Math.sin(clamp01(workEnterP / 0.65) * Math.PI) * 0.14;
          const op = clamp01((opHeroToAbout + gatherLift * tuckP) * (1 - sheetOutP));

          s.el.style.transform = `translate3d(${x.toFixed(2)}%, calc(${y.toFixed(2)}% + ${pyPx.toFixed(1)}px), 0) rotate(${r.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
          s.el.style.opacity = op.toFixed(4);
        });
      }

      // Crossfade the 4 Work cards in from matching staggered sheet offsets/tilts
      const isWide = window.innerWidth >= 560;
      workCards.forEach((card, idx) => {
        const spec = cardSpecs[idx] || cardSpecs[0];
        const rect = card.getBoundingClientRect();
        if (forceWorkVisible || pastWork || rect.top < vh * 0.62) {
          clearCardInline(card);
          return;
        }
        const rawP = clamp01((vh * 1.04 - rect.top) / (vh * 0.44));
        const p = smoothstep(rawP);
        if (p >= 0.995) {
          clearCardInline(card);
          return;
        }
        card.classList.add('is-entering');
        const startX = isWide ? spec.enterXDesk : spec.enterX;
        const tx = lerp(startX, 0, p);
        const ty = lerp(spec.enterY, 0, p);
        const rot = lerp(spec.enterR, spec.targetR, p);
        const sc = lerp(0.94, 1, p);
        const op = lerp(0.08, 1, clamp01(p * 1.15));
        card.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        card.style.opacity = op.toFixed(4);
      });
    } else if (!prefersMotion.matches) {
      if (paperLayers) {
        paperLayers.style.visibility = '';
        paperLayers.style.opacity = '';
      }
      sheetSpecs.forEach((s) => {
        if (!s.el) return;
        s.el.style.transform = '';
        s.el.style.opacity = '';
      });
      workCards.forEach(clearCardInline);
    }

    // Update #notes morph stage progress & active note word (plan / craft / ship)
    if (notesScope && notesSpacer && prefersMotion.matches) {
      const sr = notesScope.getBoundingClientRect();
      const travel = Math.max(1, notesSpacer.offsetHeight - vh);
      notesMorphProgress = clamp01(-sr.top / travel);

      // Fade Stage A editorial quote cleanly out as wireframe grid settles in
      if (notesLead) {
        const leadFade = smoothstep(clamp01((notesMorphProgress - 0.16) / 0.22));
        notesLead.style.opacity = (1 - leadFade).toFixed(4);
        notesLead.style.transform = `translate3d(0, ${-18 * leadFade}px, 0)`;
      }

      // Highlight active word once the notes list scrolls into the lower half
      if (notesList && noteItems.length > 0) {
        const listRect = notesList.getBoundingClientRect();
        const inList = listRect.top < vh * 0.92 && listRect.bottom > vh * 0.25 && notesStageFade > 0.1;
        if (notesStage) {
          notesStage.classList.toggle('is-words-pinned', listRect.top < vh * 0.62);
        }

        if (inList) {
          const focusY = vh * 0.72;
          let bestIdx = 0;
          let bestDist = Infinity;
          noteItems.forEach((item, idx) => {
            const r = item.getBoundingClientRect();
            const dist = Math.abs((r.top + r.bottom) * 0.5 - focusY);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = idx;
            }
          });
          setActiveWord(bestIdx);
        } else {
          setActiveWord(-1);
        }
      }
    }
  }

  function syncBlendedClass() {
    const active = prefersMotion.matches;
    if (aboutSection) aboutSection.classList.toggle('is-blended', active);
    if (workSection) workSection.classList.toggle('is-blended', active);
    if (notesSection) notesSection.classList.toggle('is-blended', active);
    if (contactSection) contactSection.classList.toggle('is-blended', active);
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
      summary: 'This very page—a morning-to-twilight scroll study set in Fraunces, DM Sans, and hand-tuned CSS.',
      detail:
        'Built one section at a time without frameworks to practice readable type, unhurried spacing, natural sky transitions, and plain progressive enhancement.',
      goal: 'Make a small studio page that reads comfortably on a phone before stretching out to wider screens.',
      stack: 'Plain HTML5, CSS3, vanilla JavaScript, Google Fonts (Fraunces, DM Sans, IBM Plex Mono)',
      note: 'All four sections (About, Work, Notes, Contact) are live; the three mock demos below are next.',
    },
    {
      index: '02 / 04',
      title: 'Local Restaurant Demo',
      status: 'Coming soon',
      active: false,
      summary: 'A demo for a neighborhood eatery: a menu you can scan with one thumb, clear hours, and simple booking.',
      detail:
        'Built around the three things hungry visitors actually look up on a phone—what is on the menu, whether the kitchen is open, and how to grab a table without wrestling popups.',
      goal: 'Keep menu hierarchy scannable and every key action easy to reach with one hand.',
      stack: 'Planned: plain HTML, CSS, minimal JavaScript',
      note: 'Practice concept only — no real restaurant or live booking URL attached.',
    },
    {
      index: '03 / 04',
      title: 'Neighborhood Clinic Demo',
      status: 'Coming soon',
      active: false,
      summary: 'A quiet clinic demo built around plain-language services, clear visit info, and zero clutter.',
      detail:
        'A practice layout focused on calm reassurance: readable service notes, honest visiting hours, and high-contrast phone numbers for people in a hurry.',
      goal: 'Practice steady editorial pacing, generous line height, and effortless contrast.',
      stack: 'Planned: plain HTML, CSS, minimal JavaScript',
      note: 'Practice concept only — no real clinic or live URL attached.',
    },
    {
      index: '04 / 04',
      title: 'Independent Shop Demo',
      status: 'Coming soon',
      active: false,
      summary: 'A lightweight catalog study for a small maker—honest descriptions and fast browsing on slow data.',
      detail:
        'An upcoming practice build exploring a stripped-back catalog for handmade goods: clean framing, grounded notes on each item, and zero storefront bloat.',
      goal: 'Pair warm visual character with simple, fast-loading pages.',
      stack: 'Planned: plain HTML, CSS, minimal JavaScript',
      note: 'Practice concept only — no real shop or live URL attached.',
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

  const CLOUD_CONFIG = [
    { startX: -0.06, baseY: 0.05, driftSpeed: 4.1, scrollX: -0.055, scrollY: -0.032, breathAmp: 5, surgeAmp: 7, scaleAmp: 0.025, f1: 0.13, f2: 0.21, phase: 0.4 },  // far
    { startX: 0.34,  baseY: 0.18, driftSpeed: 6.3, scrollX: -0.095, scrollY: -0.052, breathAmp: 7, surgeAmp: 10, scaleAmp: 0.032, f1: 0.17, f2: 0.29, phase: 2.1 }, // mid-a
    { startX: 0.02,  baseY: 0.49, driftSpeed: 8.2, scrollX: -0.135, scrollY: -0.075, breathAmp: 8, surgeAmp: 12, scaleAmp: 0.028, f1: 0.11, f2: 0.19, phase: 3.7 }, // mid-b
    { startX: 0.50,  baseY: 0.31, driftSpeed: 9.8, scrollX: -0.185, scrollY: -0.105, breathAmp: 6, surgeAmp: 9, scaleAmp: 0.038, f1: 0.19, f2: 0.31, phase: 1.2 },  // near
  ];
  const cloudDrifts = CLOUD_CONFIG.map(() => 0);
  let smoothScrollY = 0;

  const BIRD_CONFIG = [
    { speedX: 1.03, riseY: 22, swayAmp: 2.8, swayFreq: 0.27, scaleBase: 1.04, scaleAmp: 0.04, phase: 0.2 }, // lead
    { speedX: 0.91, riseY: 17, swayAmp: 3.4, swayFreq: 0.19, scaleBase: 0.95, scaleAmp: 0.03, phase: 2.4 },
    { speedX: 0.97, riseY: 25, swayAmp: 2.4, swayFreq: 0.33, scaleBase: 1.0,  scaleAmp: 0.035, phase: 4.1 },
    { speedX: 0.85, riseY: 15, swayAmp: 3.1, swayFreq: 0.23, scaleBase: 0.92, scaleAmp: 0.03, phase: 1.5 }, // farthest
  ];

  function updateSkyAtmosphere(dt) {
    const viewW = ambW || window.innerWidth || 390;
    const viewH = ambH || window.innerHeight || 844;

    if (!prefersMotion.matches) {
      smoothDayProgress = 0;
      smoothCloudProgress = 0;
      smoothScrollY = 0;
      for (let i = 0; i < cloudEls.length; i += 1) {
        cloudDrifts[i] = 0;
        const cfg = CLOUD_CONFIG[i] || CLOUD_CONFIG[0];
        const px = cfg.startX * viewW;
        const py = cfg.baseY * viewH;
        cloudEls[i].style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }
      birdEls.forEach((el, i) => {
        const b = BIRD_CONFIG[i] || BIRD_CONFIG[0];
        el.style.transform = `translate3d(0, 0, 0) scale(${b.scaleBase.toFixed(2)})`;
      });
      return;
    }

    const stepDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);
    const targetSY = window.scrollY;
    if (dt > 0) {
      atmoTime += stepDt;
      const cloudAlpha = 1 - Math.exp(-6.2 * stepDt);
      const birdAlpha = 1 - Math.exp(-4.6 * stepDt);
      smoothScrollY = lerp(smoothScrollY, targetSY, cloudAlpha);
      smoothCloudProgress = lerp(smoothCloudProgress, targetCloudProgress, cloudAlpha);
      smoothDayProgress = lerp(smoothDayProgress, targetDayProgress, birdAlpha);
    } else {
      smoothScrollY = targetSY;
      smoothCloudProgress = targetCloudProgress;
      smoothDayProgress = targetDayProgress;
    }

    for (let i = 0; i < cloudEls.length; i += 1) {
      const el = cloudEls[i];
      const cfg = CLOUD_CONFIG[i] || CLOUD_CONFIG[0];
      if (dt > 0) {
        // Uneven breathing pace modulates horizontal drift gently
        const pace = 1 + 0.18 * Math.sin(atmoTime * cfg.f2 + cfg.phase);
        cloudDrifts[i] -= cfg.driftSpeed * pace * stepDt;
      }
      const cw = el.offsetWidth || viewW * 0.65;
      const ch = el.offsetHeight || viewH * 0.16;
      const xSpan = viewW + cw + 100;
      const ySpan = viewH * 0.88 + ch;

      // Dual incommensurate harmonics create soft non-mechanical breathing
      const surgeX = Math.sin(atmoTime * cfg.f1 + cfg.phase) * cfg.surgeAmp;
      const breathY =
        Math.sin(atmoTime * cfg.f1 * 1.15 + cfg.phase) * cfg.breathAmp +
        Math.cos(atmoTime * cfg.f2 * 0.72 + cfg.phase * 1.7) * (cfg.breathAmp * 0.45);
      const breathScale = 1 + Math.sin(atmoTime * cfg.f2 * 0.6 + cfg.phase) * cfg.scaleAmp;

      const rawX = cfg.startX * viewW + cloudDrifts[i] + surgeX + smoothScrollY * cfg.scrollX;
      const px = ((((rawX + cw + 50) % xSpan) + xSpan) % xSpan) - cw - 50;

      const rawY = cfg.baseY * viewH + breathY + smoothScrollY * cfg.scrollY;
      const py = ((((rawY + ch * 0.55) % ySpan) + ySpan) % ySpan) - ch * 0.55;

      el.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) scale(${breathScale.toFixed(4)})`;
    }

    const glideSpan = Math.max(180, Math.min(viewW, 640) * 0.44);
    for (let i = 0; i < birdEls.length; i += 1) {
      const b = BIRD_CONFIG[i] || BIRD_CONFIG[0];
      // Nearly horizontal, slight upward climb + gentle thermal sway & distance scale
      const swayY = Math.sin(atmoTime * b.swayFreq + b.phase) * b.swayAmp;
      const driftScale = b.scaleBase + Math.sin(atmoTime * b.swayFreq * 0.7 + b.phase) * b.scaleAmp;
      const bx = -smoothDayProgress * glideSpan * b.speedX;
      const by = -smoothDayProgress * b.riseY + swayY;
      birdEls[i].style.transform = `translate3d(${bx.toFixed(2)}px, ${by.toFixed(2)}px, 0) scale(${driftScale.toFixed(3)})`;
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
    updateSkyAtmosphere(dt);
    ambientRaf = window.requestAnimationFrame(ambientLoop);
  }

  // --------------------------------------------------------------------------
  // 5. Twilight Notes Scroll-Linked Particle Morph Canvas
  //    Frame-rate-independent delta-time smoothing (60Hz-120Hz consistent).
  //    Stages A & B: ~220 cream particles (scatter -> curving wireframe grid).
  //    Stage C: uniform bold 700 DM Sans dot-matrix words (plan / craft / ship)
  //    with tiny seeded organic offsets, varied dot sizes, staggered arrival,
  //    subtle breathing drift, and continuous activeAmount glow/scale/opacity.
  // --------------------------------------------------------------------------
  const notesCanvas = document.getElementById('notes-canvas');
  const notesCtx = notesCanvas?.getContext?.('2d', { alpha: true });

  const NOTE_WORDS = ['plan', 'craft', 'ship'];
  let nW = 0;
  let nH = 0;
  let morphDots = [];
  let wordGroups = [[], [], []];
  let wordCenters = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];
  let wordStates = [
    { active: 0, opacity: 1 },
    { active: 0, opacity: 1 },
    { active: 0, opacity: 1 },
  ];
  let smoothProgress = 0;
  let notesLast = 0;
  let notesInView = false;
  let notesRaf = null;

  function seeded(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function drawSpacedWord(octx, text, cx, cy, tracking) {
    if ('letterSpacing' in octx) {
      octx.letterSpacing = `${tracking}px`;
      octx.textAlign = 'center';
      octx.fillText(text, cx, cy);
      return;
    }
    const chars = Array.from(text);
    const widths = chars.map((ch) => octx.measureText(ch).width);
    const totalW = widths.reduce((sum, w) => sum + w, 0) + tracking * Math.max(0, chars.length - 1);
    let cursor = cx - totalW * 0.5;
    octx.textAlign = 'left';
    chars.forEach((ch, i) => {
      octx.fillText(ch, cursor, cy);
      cursor += widths[i] + tracking;
    });
  }

  function measureSpacedWordWidth(octx, text, tracking) {
    if ('letterSpacing' in octx) {
      octx.letterSpacing = `${tracking}px`;
      return octx.measureText(text).width;
    }
    const chars = Array.from(text);
    const total = chars.reduce((sum, ch) => sum + octx.measureText(ch).width, 0);
    return total + tracking * Math.max(0, chars.length - 1);
  }

  // Uniform true halftone dot-matrix sampler: 2-row editorial layout (plan / craft  ship)
  // Zero settled jitter; dot radius scaled strictly by sampled pixel alpha/coverage.
  function sampleWordMatrices() {
    const isMobile = nW < 640;
    const isReduced = !prefersMotion.matches;
    const step = isMobile ? 4 : 5;
    const maxR = step * 0.44;
    const minR = step * 0.13;

    const boxW = Math.min(nW - 24, 580);
    const topSafe = isReduced ? 16 : 78;
    const boxH = isReduced
      ? Math.max(190, nH - 32)
      : Math.min(Math.max(185, nH * 0.34), 270);

    // Row 2 has "craft" + gap + "ship" side-by-side; Row 1 centers "plan" wider above
    const row2FontSize = Math.round(Math.min(boxW / 5.75, boxH * 0.38, isMobile ? 66 : 78));
    const row1FontSize = Math.round(Math.min(row2FontSize * 1.18, boxW / 3.4, boxH * 0.44, isMobile ? 78 : 92));
    const rowGap = Math.round(row1FontSize * 1.14);
    const row1Y = topSafe + (boxH - rowGap) * 0.5;
    const row2Y = row1Y + rowGap;

    const off = document.createElement('canvas');
    const octx = off.getContext('2d', { willReadFrequently: true });
    off.width = Math.max(120, Math.round(nW));
    off.height = Math.max(120, Math.round(topSafe + boxH + 40));

    octx.fillStyle = '#ffffff';
    octx.textBaseline = 'middle';

    // Measure row 2 side-by-side horizontal placement accurately
    const r2Tracking = Math.round(row2FontSize * 0.055);
    octx.font = `700 ${row2FontSize}px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    const craftW = measureSpacedWordWidth(octx, 'craft', r2Tracking);
    const shipW = measureSpacedWordWidth(octx, 'ship', r2Tracking);
    const wordGap = Math.round(Math.min(Math.max(boxW * 0.08, 22), 48));
    const row2TotalW = craftW + wordGap + shipW;
    const row2Left = (off.width - row2TotalW) * 0.5;

    const placements = [
      { word: 'plan', cx: off.width * 0.5, cy: row1Y, fs: row1FontSize, tracking: Math.round(row1FontSize * 0.075) },
      { word: 'craft', cx: row2Left + craftW * 0.5, cy: row2Y, fs: row2FontSize, tracking: r2Tracking },
      { word: 'ship', cx: row2Left + craftW + wordGap + shipW * 0.5, cy: row2Y, fs: row2FontSize, tracking: r2Tracking },
    ];

    const groups = [[], [], []];
    const centers = [];
    let dotCounter = 0;

    placements.forEach(({ word, cx, cy, fs, tracking }, wIdx) => {
      centers.push({ x: cx, y: cy });

      octx.clearRect(0, 0, off.width, off.height);
      octx.font = `700 ${fs}px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
      drawSpacedWord(octx, word, cx, cy, tracking);

      const bandTop = Math.max(0, Math.floor((cy - fs * 0.72) / step) * step);
      const bandBottom = Math.min(off.height - 1, Math.ceil((cy + fs * 0.72) / step) * step);
      const data = octx.getImageData(0, 0, off.width, off.height).data;

      for (let y = bandTop; y <= bandBottom; y += step) {
        for (let x = 0; x < off.width; x += step) {
          const alpha = data[(y * off.width + x) * 4 + 3] / 255;
          if (alpha > 0.14) {
            const s = dotCounter * 7 + wIdx * 1009;
            dotCounter += 1;

            // True halftone radius scaled strictly by pixel alpha/coverage (no random jitter)
            const r = minR + Math.pow(alpha, 0.72) * (maxR - minR);

            // Seeded scatter origin & staggered arrival delay for smooth morph-in
            const angle = seeded(s + 4) * Math.PI * 2;
            const spread = (0.14 + seeded(s + 5) * 0.34) * Math.min(nW, nH);
            const sx = cx + Math.cos(angle) * spread;
            const sy = cy + nH * 0.12 + Math.sin(angle) * spread * 0.85;
            const delay = seeded(s + 6) * 0.18;

            groups[wIdx].push({
              x,
              y,
              sx,
              sy,
              delay,
              wordIndex: wIdx,
              r,
            });
          }
        }
      }
    });

    wordGroups = groups;
    wordCenters = centers;
  }

  function buildMorphTargets() {
    if (!notesCanvas) return;
    const isMobile = nW < 640;
    const count = isMobile ? 220 : 260;

    sampleWordMatrices();

    const cx = nW * 0.5;
    const cy = nH * 0.5;
    const cols = isMobile ? 11 : 13;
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

      const angleA = seeded(i + 1) * Math.PI * 2;
      const distA = (0.14 + seeded(i + 51) * 0.36) * Math.min(nW, nH);
      const angleB = seeded(i + 131) * Math.PI * 2;
      const distB = (0.22 + seeded(i + 191) * 0.34) * Math.min(nW, nH);

      return {
        x: cx + Math.cos(angleA) * distA * 0.4,
        y: cy + Math.sin(angleA) * distA * 0.4,
        ax: cx + Math.cos(angleA) * distA,
        ay: cy + Math.sin(angleA) * distA,
        gx: gridX0 + u * gridW,
        gy: gridY0 + v * gridH + arch,
        bx: cx + Math.cos(angleB) * distB,
        by: cy + Math.sin(angleB) * distB,
        r: isMobile ? 1.7 + seeded(i + 9) * 0.65 : 2.0 + seeded(i + 9) * 0.75,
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
    smoothProgress = notesMorphProgress;
    buildMorphTargets();
    drawNotesFrame(true, 0, 0.016);
  }

  function drawNotesFrame(instant, timeSec, rawDt) {
    if (!notesCtx) return;
    notesCtx.clearRect(0, 0, nW, nH);

    const dt = Math.min(Math.max(rawDt || 0.016, 0.001), 0.05);
    const isReduced = !prefersMotion.matches;

    // Frame-rate-independent exponential damping (identical feel on 60Hz-120Hz)
    const progAlpha = instant ? 1 : 1 - Math.exp(-6.5 * dt);
    const posAlpha = instant ? 1 : 1 - Math.exp(-9.0 * dt);
    const activeAlpha = instant ? 1 : 1 - Math.exp(-5.5 * dt);

    smoothProgress = isReduced ? 1 : lerp(smoothProgress, notesMorphProgress, progAlpha);
    const m = smoothProgress;

    // Stages A & B: ~220 morphing cream particles with constellation + H/V wireframe joining lines
    if (!isReduced && m < 0.88 && morphDots.length > 0) {
      const morphFade = m > 0.6 ? 1 - smoothstep(clamp01((m - 0.6) / 0.24)) : 1;
      const linesFade = m > 0.58 ? 1 - smoothstep(clamp01((m - 0.58) / 0.22)) : 1;
      const isMobile = nW < 640;
      const cols = isMobile ? 11 : 13;

      // Update particle positions first so joining lines match vertices on the same frame
      for (let i = 0; i < morphDots.length; i += 1) {
        const d = morphDots[i];
        let tx;
        let ty;

        if (m < 0.28) {
          const t = smoothstep(clamp01(m / 0.28));
          tx = lerp(d.ax * 0.5 + nW * 0.25, d.ax, t);
          ty = lerp(d.ay * 0.5 + nH * 0.25, d.ay, t);
        } else if (m < 0.6) {
          const t = smoothstep(clamp01((m - 0.28) / 0.22));
          tx = lerp(d.ax, d.gx, t);
          ty = lerp(d.ay, d.gy, t);
        } else {
          const t = smoothstep(clamp01((m - 0.6) / 0.18));
          tx = lerp(d.gx, d.bx, t);
          ty = lerp(d.gy, d.by, t);
        }

        tx += Math.sin(timeSec * 0.9 + d.twinkle) * 2.2;
        ty += Math.cos(timeSec * 0.7 + d.twinkle) * 1.4;
        d.x = lerp(d.x, tx, posAlpha);
        d.y = lerp(d.y, ty, posAlpha);
      }

      // Dynamic constellation mesh lines during floating scatter stages
      const scatterWeight =
        m < 0.30
          ? 1
          : m < 0.44
            ? 1 - smoothstep(clamp01((m - 0.30) / 0.14))
            : m > 0.56
              ? smoothstep(clamp01((m - 0.56) / 0.12)) * 0.55
              : 0;
      const cStrength = scatterWeight * linesFade;
      if (cStrength > 0.02) {
        const maxDist = isMobile ? 48 : 56;
        const maxDistSq = maxDist * maxDist;
        const cBuckets = [[], [], []];
        for (let i = 0; i < morphDots.length; i += 1) {
          const a = morphDots[i];
          for (let j = i + 1; j < morphDots.length; j += 1) {
            const b = morphDots[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < maxDistSq) {
              const closeness = 1 - Math.sqrt(dSq) / maxDist;
              const bi = closeness > 0.66 ? 2 : closeness > 0.33 ? 1 : 0;
              cBuckets[bi].push(a.x, a.y, b.x, b.y);
            }
          }
        }
        const cAlphas = [0.08, 0.15, 0.24];
        notesCtx.lineWidth = 0.85;
        for (let bi = 0; bi < 3; bi += 1) {
          const segs = cBuckets[bi];
          if (segs.length === 0) continue;
          notesCtx.strokeStyle = `rgba(246, 242, 234, ${(cAlphas[bi] * cStrength).toFixed(3)})`;
          notesCtx.beginPath();
          for (let k = 0; k < segs.length; k += 4) {
            notesCtx.moveTo(segs[k], segs[k + 1]);
            notesCtx.lineTo(segs[k + 2], segs[k + 3]);
          }
          notesCtx.stroke();
        }
      }

      // Curving wireframe grid lines: BOTH horizontal and vertical neighbors (~0.24 peak)
      const gridWeight =
        m > 0.20 && m < 0.78 ? Math.sin(clamp01((m - 0.20) / 0.58) * Math.PI) : 0;
      const gAlpha = gridWeight * 0.24 * linesFade;
      if (gAlpha > 0.01) {
        notesCtx.strokeStyle = `rgba(246, 242, 234, ${gAlpha.toFixed(3)})`;
        notesCtx.lineWidth = 0.9;
        notesCtx.beginPath();
        for (let i = 0; i < morphDots.length; i += 1) {
          const d = morphDots[i];
          if ((i % cols) < cols - 1 && i + 1 < morphDots.length) {
            notesCtx.moveTo(d.x, d.y);
            notesCtx.lineTo(morphDots[i + 1].x, morphDots[i + 1].y);
          }
          if (i + cols < morphDots.length) {
            notesCtx.moveTo(d.x, d.y);
            notesCtx.lineTo(morphDots[i + cols].x, morphDots[i + cols].y);
          }
        }
        notesCtx.stroke();
      }

      // Draw particle dots cleanly above the joining lines
      notesCtx.beginPath();
      for (let i = 0; i < morphDots.length; i += 1) {
        const d = morphDots[i];
        notesCtx.moveTo(d.x + d.r, d.y);
        notesCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      }
      notesCtx.fillStyle = `rgba(246, 242, 234, ${(0.88 * morphFade).toFixed(3)})`;
      notesCtx.fill();
    }

    // Stage C: true uniform halftone dot-matrix words (plan / craft  ship) with smooth active glow
    if (isReduced || m > 0.58) {
      const yShift = isReduced ? 0 : lerp(nH * 0.14, 0, smoothstep(clamp01((m - 0.68) / 0.3)));
      const fullySettled = isReduced || m >= 0.97;

      for (let w = 0; w < 3; w += 1) {
        const dots = wordGroups[w];
        if (!dots || dots.length === 0) continue;

        const hasFocus = !isReduced && activeWordIndex !== -1;
        const targetActive = !isReduced && activeWordIndex === w ? 1 : 0;
        const targetOpacity = isReduced ? 1 : hasFocus ? (targetActive ? 1 : 0.28) : 1;

        wordStates[w].active = isReduced
          ? 0
          : lerp(wordStates[w].active, targetActive, activeAlpha);
        wordStates[w].opacity = isReduced
          ? 1
          : lerp(wordStates[w].opacity, targetOpacity, activeAlpha);

        const activeAmt = wordStates[w].active;
        const baseAlpha = wordStates[w].opacity;
        if (baseAlpha < 0.01) continue;

        const c = wordCenters[w];
        const s = isReduced ? 1 : lerp(1, 1.08, activeAmt);
        const glowBlur = isReduced ? 0 : 10 * activeAmt;

        notesCtx.save();
        notesCtx.translate(c.x, c.y + yShift);
        notesCtx.scale(s, s);
        notesCtx.translate(-c.x, -c.y);

        if (glowBlur > 0.15) {
          notesCtx.shadowColor = `rgba(246, 242, 234, ${(0.78 * activeAmt).toFixed(3)})`;
          notesCtx.shadowBlur = glowBlur;
        }

        if (fullySettled) {
          // Crisp single batched fill on the exact uniform halftone grid
          notesCtx.fillStyle = `rgba(246, 242, 234, ${baseAlpha.toFixed(3)})`;
          notesCtx.beginPath();
          for (let i = 0; i < dots.length; i += 1) {
            const d = dots[i];
            notesCtx.moveTo(d.x + d.r, d.y);
            notesCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          }
          notesCtx.fill();
        } else {
          // Staggered arrival gliding smoothly into the exact halftone grid positions
          const buckets = [[], [], [], []];
          for (let i = 0; i < dots.length; i += 1) {
            const d = dots[i];
            const arriveT = smoothstep(clamp01((m - (0.6 + d.delay)) / 0.19));
            if (arriveT <= 0.01) continue;
            const dx = lerp(d.sx, d.x, arriveT);
            const dy = lerp(d.sy, d.y, arriveT);
            const bucketIdx = Math.min(3, Math.floor(arriveT * 4));
            buckets[bucketIdx].push(dx, dy, d.r);
          }

          const bucketAlphas = [0.22, 0.48, 0.76, 1];
          for (let b = 0; b < 4; b += 1) {
            const arr = buckets[b];
            if (arr.length === 0) continue;
            notesCtx.fillStyle = `rgba(246, 242, 234, ${(baseAlpha * bucketAlphas[b]).toFixed(3)})`;
            notesCtx.beginPath();
            for (let j = 0; j < arr.length; j += 3) {
              const px = arr[j];
              const py = arr[j + 1];
              const pr = arr[j + 2];
              notesCtx.moveTo(px + pr, py);
              notesCtx.arc(px, py, pr, 0, Math.PI * 2);
            }
            notesCtx.fill();
          }
        }

        notesCtx.restore();
      }
    }
  }

  function notesLoop(time) {
    if (!prefersMotion.matches || document.hidden || !notesInView) {
      notesRaf = null;
      notesLast = 0;
      return;
    }
    const dt = notesLast ? Math.min((time - notesLast) / 1000, 0.05) : 0.016;
    notesLast = time;
    drawNotesFrame(false, time / 1000, dt);
    notesRaf = window.requestAnimationFrame(notesLoop);
  }

  function syncCanvasLoops() {
    if (prefersMotion.matches && !document.hidden) {
      if (ambientRaf === null && ambientCanvas) {
        ambientLast = 0;
        ambientRaf = window.requestAnimationFrame(ambientLoop);
      }
      if (notesRaf === null && notesInView && notesCanvas) {
        notesLast = 0;
        notesRaf = window.requestAnimationFrame(notesLoop);
      }
    } else {
      if (ambientRaf !== null) {
        window.cancelAnimationFrame(ambientRaf);
        ambientRaf = null;
        drawAmbientFrame(0);
      }
      updateSkyAtmosphere(0);
      if (notesRaf !== null) {
        window.cancelAnimationFrame(notesRaf);
        notesRaf = null;
        notesLast = 0;
      }
      if (notesCanvas) drawNotesFrame(true, 0, 0.016);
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
  updateSkyAtmosphere(0);
  resizeNotesCanvas();
  syncCanvasLoops();

  // Re-sample uniform dot-matrix words once bold DM Sans finishes loading
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      sampleWordMatrices();
      drawNotesFrame(!prefersMotion.matches, 0, 0.016);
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
      setActiveWord(-1);
      wordStates = [
        { active: 0, opacity: 1 },
        { active: 0, opacity: 1 },
        { active: 0, opacity: 1 },
      ];
      resizeNotesCanvas();
      applyScrollChoreography();
      syncCanvasLoops();
    });
  }
})();
