/* ==========================================================================
   Sitekaari — Progressive Enhancement Script (Masthead + Lead Story)
   All content stays readable even if this script fails or reduced motion is on.
   ========================================================================== */

(() => {
  const prefersMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const supportsScrollTimeline =
    typeof CSS !== 'undefined' &&
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

  const masthead = document.getElementById('masthead');
  const replayBtn = document.getElementById('replay-print');
  const scrollTopBtn = document.getElementById('scroll-top-btn');

  // 1. Trigger masthead print-in once on load when motion is allowed
  function triggerMastheadPrint() {
    if (!masthead || !prefersMotion.matches) return;
    masthead.classList.remove('is-printing');
    // Force reflow so clicking "Replay print-in" cleanly restarts keyframes
    void masthead.offsetWidth;
    masthead.classList.add('is-printing');
  }

  triggerMastheadPrint();

  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersMotion.matches ? 'smooth' : 'auto',
      });
      if (prefersMotion.matches) {
        // Delay slightly when scrolling up from the lead story so user sees it print
        const delay = window.scrollY > 40 ? 280 : 0;
        window.setTimeout(triggerMastheadPrint, delay);
      }
    });
  }

  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersMotion.matches ? 'smooth' : 'auto',
      });
    });
  }

  // 2. Fallback for the recurring red ink stamp when CSS Scroll-Driven
  //    Animations are unavailable (only runs when user allows motion).
  const scrollStamps = document.querySelectorAll('.ink-stamp--scroll');

  if (!supportsScrollTimeline && prefersMotion.matches && scrollStamps.length > 0) {
    const stampObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-stamped');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.25 }
    );

    scrollStamps.forEach((stamp) => {
      const rect = stamp.getBoundingClientRect();
      // Only defer stamps that start below the initial fold
      if (rect.top > window.innerHeight * 0.9) {
        stamp.classList.add('is-awaiting-stamp');
        stampObserver.observe(stamp);
      } else {
        stamp.classList.add('is-stamped');
      }
    });
  }
})();
