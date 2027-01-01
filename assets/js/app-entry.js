/* Coordinates the NEXTGEN splash, branded skeleton and Home Feed readiness. */
(() => {
  const splash = document.getElementById("ng-entry");
  const skeleton = document.getElementById("ng-entry-skeleton");
  if (!splash || !skeleton) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const minSplashMs = reducedMotion ? 250 : 950;
  const maxWaitMs = 15000;
  const startedAt = Date.now();
  let finished = false;
  let skeletonShown = false;

  const showSkeleton = () => {
    if (skeletonShown || finished) return;
    skeletonShown = true;
    splash.classList.add("is-leaving");
    window.setTimeout(() => { splash.hidden = true; }, reducedMotion ? 0 : 380);
    skeleton.classList.add("is-visible");
  };

  const finish = (error = false) => {
    if (finished) return;
    finished = true;
    const elapsed = Date.now() - startedAt;
    const wait = Math.max(0, minSplashMs - elapsed);
    window.setTimeout(() => {
      if (!skeletonShown) showSkeleton();
      if (error) skeleton.classList.add("is-error");
      window.setTimeout(() => {
        skeleton.classList.remove("is-visible");
        window.setTimeout(() => { skeleton.hidden = true; }, reducedMotion ? 0 : 280);
      }, error ? 1800 : 220);
    }, wait);
  };

  const fallback = window.setTimeout(() => finish(true), maxWaitMs);
  window.addEventListener("nextgen:home-ready", () => {
    window.clearTimeout(fallback);
    finish(false);
  }, { once: true });
  window.addEventListener("nextgen:home-error", () => {
    window.clearTimeout(fallback);
    finish(true);
  }, { once: true });

  document.getElementById("ng-entry-retry")?.addEventListener("click", () => window.location.reload());
  window.setTimeout(showSkeleton, minSplashMs);
})();
