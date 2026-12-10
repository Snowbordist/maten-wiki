(() => {
  const cover = document.querySelector('.cover');
  const scene = cover.querySelector('.cover-scene');
  const art = scene.querySelector('.cover-art');
  const nav = cover.querySelector('.cover-nav');
  const links = [...nav.querySelectorAll('a')];
  const routes = cover.querySelector('.nav-routes');
  const template = document.querySelector('#nav-route-template').content.querySelector('.nav-route');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const compactCover = matchMedia('(max-width: 690px) and (orientation: portrait)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const easeOut = getComputedStyle(cover).getPropertyValue('--ease-out').trim();
  const flightDuration = 1280;
  const samples = Array.from({ length: 65 }, (_, i) => (1 - Math.cos(Math.PI * i / 64)) / 2);
  const fireflyPositions = [
    [.10, -6,  4], [.18,  8, -7], [.26, -4, -4], [.34,  6,  6],
    [.43, -8,  2], [.51,  5, -8], [.61, -4,  6], [.70,  8, -2],
    [.79, -5, -6], [.88,  4,  3], [.95, -4,  4],
  ];

  let hoveredLink;
  let focusedLink;
  let activeRoute;
  let departingRoute;

  function routePath(link) {
    const bounds = cover.getBoundingClientRect();
    const artwork = scene.getBoundingClientRect();
    const anchor = link.getBoundingClientRect();
    const index = links.indexOf(link);
    const startX = anchor.left - bounds.left + anchor.width / 2;
    const startY = anchor.top - bounds.top + 3;
    const artWidth = Number(art.getAttribute('width'));
    const artHeight = Number(art.getAttribute('height'));
    const coverScale = Math.max(artwork.width / artWidth, artwork.height / artHeight);
    // Same crop as the cover image, with the horizon at 83.7% of the artwork.
    const horizonY = artwork.top - bounds.top + artwork.height / 2 + artHeight * coverScale * .337;
    const endX = bounds.width * (.46 + .11 * index / (links.length - 1));
    const endY = Math.min(horizonY, startY - 52);
    const deltaX = endX - startX;
    const rise = startY - endY;
    const bend = Math.sign(deltaX) * Math.min(72, bounds.width * .055);
    const middleX = startX + deltaX * .45 + bend * .26;
    const middleY = startY - rise * .48;

    return [
      'M', startX, startY,
      'C', startX + deltaX * .055 + bend * .45, startY - rise * .45,
      startX + deltaX * .30, startY - rise * .65, middleX, middleY,
      'S', startX + deltaX * .80, startY - rise * .56,
      startX + deltaX * .76 + bend * .30, startY - rise * .76,
      'S', endX + bend * .60, endY + rise * .12, endX, endY,
    ].join(' ');
  }

  function addFireflies(group, path, length) {
    const layer = group.querySelector('.nav-route-fireflies');
    fireflyPositions.forEach(([fraction, offsetX, offsetY], index) => {
      const position = path.getPointAtLength(length * fraction);
      const fly = document.createElementNS(routes.namespaceURI, 'circle');
      fly.classList.add('nav-route-firefly');
      fly.setAttribute('cx', position.x + offsetX);
      fly.setAttribute('cy', position.y + offsetY);
      fly.setAttribute('r', (index % 3 === 0 ? 1.7 : 1.15) * (1 - fraction * .37));
      fly.style.setProperty('--fly-x', `${offsetX * 1.7}px`);
      fly.style.setProperty('--fly-y', `${-9 - (index % 4) * 2}px`);
      fly.style.setProperty('--fly-return-x', `${-offsetX * .65}px`);
      fly.style.setProperty('--fly-duration', `${1720 + (index % 5) * 185}ms`);
      const arrival = Math.acos(1 - 2 * fraction) / Math.PI * flightDuration;
      fly.style.setProperty('--fly-delay', `${arrival + 55 + (index % 3) * 55}ms`);
      layer.append(fly);
    });
  }

  function animateRoute(group, paths) {
    const path = paths[1];
    const length = path.getTotalLength();
    const spark = group.querySelector('.nav-route-spark');
    const flight = { duration: flightDuration, fill: 'both' };
    const offsets = samples.map(progress => String(1 - progress));
    for (const stroke of paths) stroke.animate({ strokeDashoffset: offsets }, flight);

    const positions = samples.map(progress => {
      const { x, y } = path.getPointAtLength(length * progress);
      return { transform: `translate(${x}px, ${y}px) scale(${1 - progress * .46})` };
    });
    spark.animate(positions, flight);
    spark.animate([
      { opacity: 0, offset: 0 },
      { opacity: 1, offset: .06 },
      { opacity: .95, offset: .91 },
      { opacity: 0, offset: 1 },
    ], { duration: flightDuration + 130, fill: 'both' });
    addFireflies(group, path, length);
  }

  function dismissRoute(immediate) {
    departingRoute?.remove();
    departingRoute = undefined;
    if (!activeRoute) return;

    const { group, animated } = activeRoute;
    activeRoute = undefined;
    if (immediate || !animated) {
      group.remove();
      return;
    }

    for (const animation of group.getAnimations({ subtree: true })) animation.pause();
    departingRoute = group;
    group.animate({ opacity: [1, 0] }, { duration: 185, easing: easeOut, fill: 'forwards' })
      .finished.then(() => {
        group.remove();
        if (departingRoute === group) departingRoute = undefined;
      });
  }

  function showRoute({ refresh = false, immediate = false } = {}) {
    const link = hoveredLink || focusedLink;
    const animated = Boolean(hoveredLink && !reducedMotion.matches);
    if (!refresh && activeRoute?.link === link && activeRoute?.animated === animated) return;

    dismissRoute(immediate || reducedMotion.matches);
    if (!link || compactCover.matches) return;

    const group = template.cloneNode(true);
    const paths = [...group.querySelectorAll('path')];
    const data = routePath(link);
    for (const path of paths) path.setAttribute('d', data);
    routes.append(group);
    activeRoute = { group, link, animated };

    if (animated) {
      animateRoute(group, paths);
    } else {
      group.querySelector('.nav-route-spark').remove();
    }
  }

  for (const link of links) {
    link.addEventListener('pointerenter', event => {
      if (!finePointer.matches || event.pointerType === 'touch') return;
      hoveredLink = link;
      showRoute();
    });
  }

  function clearHover() {
    hoveredLink = undefined;
    showRoute();
  }

  nav.addEventListener('pointermove', event => {
    if (hoveredLink && !event.target.closest('a')) clearHover();
  });
  nav.addEventListener('pointerleave', clearHover);
  nav.addEventListener('pointercancel', clearHover);
  nav.addEventListener('focusin', event => {
    const link = event.target.closest('a');
    focusedLink = link?.matches(':focus-visible') ? link : undefined;
    showRoute();
  });
  nav.addEventListener('focusout', () => {
    focusedLink = undefined;
    showRoute();
  });

  for (const preference of [finePointer, compactCover, reducedMotion]) {
    preference.addEventListener('change', () => {
      if (!finePointer.matches) hoveredLink = undefined;
      showRoute({ refresh: true, immediate: true });
    });
  }
  window.addEventListener('resize', () => showRoute({ refresh: true, immediate: true }));
})();
