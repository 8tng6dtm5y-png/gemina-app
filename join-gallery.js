(() => {
  const gallery = document.querySelector('.join-gallery');
  if (!gallery) return;
  const track = gallery.querySelector('.join-track');
  const controls = gallery.querySelector('.join-controls');
  const count = gallery.querySelector('.join-count');
  const status = gallery.querySelector('.join-status');
  const play = gallery.querySelector('.join-play');
  const total = track.children.length;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, target = null, timer, scrollTimer, inView = false, playing = !reduced.matches;
  const syncPlay = () => { play.textContent = playing ? 'Pausa' : 'Riproduci'; };
  const display = (i) => { count.textContent = (i + 1) + ' / ' + total; };
  function schedule() {
    clearTimeout(timer);
    if (playing && inView && !document.hidden) timer = setTimeout(() => move(1), 5500);
  }
  function stop() { playing = false; syncPlay(); schedule(); }
  function move(delta, manual = false) {
    if (manual) stop();
    if (!track.clientWidth) return;
    const source = target ?? index;
    const next = (source + delta + total) % total;
    target = next;
    clearTimeout(scrollTimer);
    track.scrollTo({left: track.clientWidth * next, behavior: reduced.matches || Math.abs(next - source) > 1 ? 'instant' : 'smooth'});
    display(next);
    if (manual) status.textContent = 'Foto ' + (next + 1) + ' di ' + total;
    settleSoon();
    schedule();
  }
  function settleSoon() {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      if (!track.clientWidth) return;
      index = Math.min(total - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth)));
      target = null;
      display(index);
    }, 140);
  }
  track.addEventListener('scroll', settleSoon, {passive:true});
  track.addEventListener('pointerdown', () => { target = null; stop(); }, {passive:true});
  track.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1, true);
  });
  gallery.querySelector('.join-prev').onclick = () => move(-1, true);
  gallery.querySelector('.join-next').onclick = () => move(1, true);
  play.onclick = () => { playing = !playing; syncPlay(); schedule(); };
  track.addEventListener('focus', stop);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', (event) => { if (event.matches) stop(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; schedule(); }, {threshold:0.35}).observe(track);
  } else { inView = true; schedule(); }
  syncPlay();
  controls.hidden = false;
})();
