/* ==========================================================================
   Sitekaari — Step 2 Progressive Enhancement Script
   1. Active vermilion nav dot stabilized via IntersectionObserver across
      #top, #about, and #work (zero window.innerHeight scroll-ratio checks).
   2. Transparent -> frosted glass top nav on scroll.
   3. Scroll-driven CSS fallback matched to the 3-section scroll height.
   4. Native <dialog> Project Detail Overlay with smooth top-layer exit
      fallback, light-dismiss fallback, and keyboard/focus safety.
   5. Fixed full-screen <canvas> ambient floating particles (38 mobile / 54
      desktop), paused under reduced motion or hidden tab.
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
  const heroSection = document.getElementById('top');
  const aboutSection = document.getElementById('about');
  const workSection = document.getElementById('work');
  const navNote = document.getElementById('nav-note');

  const progressBar = document.getElementById('scroll-progress');
  const skyAbout = document.getElementById('sky-about');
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

  // --------------------------------------------------------------------------
  // 1. Active Nav Dot (IntersectionObserver across #top, #about, and #work)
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
        threshold: [0, 0.25, 0.5, 0.75, 1],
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
  // 2. Frosted Nav + Scroll-Driven CSS Fallback (3-section ranges)
  // --------------------------------------------------------------------------
  function updateHeaderSurface() {
    if (!topNav) return;
    topNav.classList.toggle('is-scrolled', window.scrollY > 16);
  }

  let scrollTicking = false;

  function applyScrollFallback() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));

    if (progressBar) {
      progressBar.style.transform = `scaleX(${p})`;
    }

    if (prefersMotion.matches) {
      const skyP = Math.min(1, Math.max(0, (p - 0.06) / 0.28));
      if (skyAbout) skyAbout.style.opacity = String(skyP);

      const fan = (range) => Math.min(1, Math.max(0, p / range));
      const flOuter = fan(0.26);
      const flInner = fan(0.24);
      const frInner = fan(0.24);
      const frOuter = fan(0.26);
      const dotP = fan(0.26);
      const cueP = fan(0.12);

      if (heroDots) {
        heroDots.style.transform = `translate3d(${-14 * dotP}px, ${-42 * dotP}px, 0) scale(${1 - 0.14 * dotP})`;
        heroDots.style.opacity = String(1 - dotP);
      }
      if (sheetGrid) {
        sheetGrid.style.transform = `translate3d(${-44 * flOuter}%, ${14 * flOuter}%, 0) rotate(${-6 - 10 * flOuter}deg)`;
        sheetGrid.style.opacity = String(1 - flOuter);
      }
      if (sheetCream) {
        sheetCream.style.transform = `translate3d(${-28 * flInner}%, ${18 * flInner}%, 0) rotate(${2.8 - 8.8 * flInner}deg)`;
        sheetCream.style.opacity = String(1 - flInner);
      }
      if (sheetFolio) {
        sheetFolio.style.transform = `translate3d(${28 * frInner}%, ${18 * frInner}%, 0) rotate(${-2.5 + 8.5 * frInner}deg)`;
        sheetFolio.style.opacity = String(1 - frInner);
      }
      if (sheetAccent) {
        sheetAccent.style.transform = `translate3d(${44 * frOuter}%, ${14 * frOuter}%, 0) rotate(${7.5 + 10.5 * frOuter}deg)`;
        sheetAccent.style.opacity = String(1 - frOuter);
      }
      if (scrollCueWrap) {
        scrollCueWrap.style.opacity = String(1 - cueP);
        scrollCueWrap.style.transform = `translate3d(0, ${10 * cueP}px, 0)`;
      }
    }
  }

  if (!supportsScrollTimeline && prefersMotion.matches) {
    if (aboutSection) aboutSection.classList.add('is-blended');
    if (workSection) workSection.classList.add('is-blended');
  }

  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      updateHeaderSurface();
      if (!supportsScrollTimeline) {
        applyScrollFallback();
      }
      scrollTicking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  updateHeaderSurface();
  if (!supportsScrollTimeline) {
    applyScrollFallback();
  }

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
      note: 'Currently in active development — Notes and Contact sheets are planned next.',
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

    if (dialogCloseBtn) {
      dialogCloseBtn.addEventListener('click', () => {
        closeProjectDialog();
      });
    }

    if (dialogNextBtn) {
      dialogNextBtn.addEventListener('click', () => {
        renderProject((currentProjectIndex + 1) % PROJECTS.length);
      });
    }

    // Route Esc / cancel through animated exit fallback when needed
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeProjectDialog();
    });

    // Clear returnValue on close so stale values never linger
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });

    // Light-dismiss fallback for browsers without <dialog closedby="any">
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) closeProjectDialog();
      });
    }
  }

  // --------------------------------------------------------------------------
  // 4. Lightweight Ambient Particle Canvas (paused under reduced-motion)
  // --------------------------------------------------------------------------
  const canvas = document.getElementById('ambient-particles');
  if (!canvas || !canvas.getContext) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  const PARTICLE_COLORS = [
    '255, 250, 240', // soft cream
    '248, 203, 171', // warm peach
    '255, 255, 255', // soft white
  ];

  let width = 0;
  let height = 0;
  let particles = [];
  let rafId = null;
  let lastTime = 0;

  function createParticles() {
    const count = width < 720 ? 38 : 54;
    particles = Array.from({ length: count }, (_, i) => {
      const depth = 0.2 + Math.random() * 0.45;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.3 + depth * 3.1,
        vy: 5 + depth * 11,
        swayAmp: 6 + Math.random() * 14,
        swaySpeed: 0.35 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        depth,
        alpha: 0.22 + Math.random() * 0.32,
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
      };
    });
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    lastViewportWidth = width;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (particles.length === 0) {
      createParticles();
    } else {
      const target = width < 720 ? 38 : 54;
      if (Math.abs(particles.length - target) > 8) {
        createParticles();
      } else {
        particles.forEach((p) => {
          if (p.x > width) p.x = Math.random() * width;
          if (p.y > height) p.y = Math.random() * height;
        });
      }
    }
    drawFrame(0);
  }

  function drawFrame(dt) {
    ctx.clearRect(0, 0, width, height);
    const scrollOffset = window.scrollY;
    const pad = 12;
    const wrapH = height + pad * 2;

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (dt > 0) {
        p.y -= p.vy * dt;
        p.phase += p.swaySpeed * dt;
        if (p.y < -pad) {
          p.y = height + pad;
          p.x = Math.random() * width;
        }
      }

      const drawX = p.x + Math.sin(p.phase) * p.swayAmp;
      const drawY = ((p.y - scrollOffset * p.depth * 0.45) % wrapH + wrapH) % wrapH - pad;

      ctx.beginPath();
      ctx.fillStyle = `rgba(${p.color}, ${p.alpha.toFixed(3)})`;
      ctx.arc(drawX, drawY, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function animate(time) {
    if (!prefersMotion.matches || document.hidden) {
      rafId = null;
      return;
    }
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0.016;
    lastTime = time;
    drawFrame(dt);
    rafId = window.requestAnimationFrame(animate);
  }

  function syncParticleLoop() {
    if (prefersMotion.matches && !document.hidden) {
      if (rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(animate);
      }
    } else if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
      drawFrame(0);
    }
  }

  resizeCanvas();
  syncParticleLoop();

  window.addEventListener('resize', resizeCanvas, { passive: true });
  document.addEventListener('visibilitychange', syncParticleLoop);
  if (typeof prefersMotion.addEventListener === 'function') {
    prefersMotion.addEventListener('change', syncParticleLoop);
  }
})();
