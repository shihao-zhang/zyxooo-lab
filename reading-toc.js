(() => {
  const menu = document.querySelector('.toc details');
  if (!menu) return;
  const wide = matchMedia('(min-width:70rem)');
  const links = [...menu.querySelectorAll('a')];
  const sections = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  const syncLayout = () => { menu.open = wide.matches; };
  syncLayout();
  wide.addEventListener('change', syncLayout);
  menu.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || wide.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    menu.open = false;
    const target = sections[links.indexOf(link)];
    target.tabIndex = -1;
    target.focus({ preventScroll:true });
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !wide.matches) {
      menu.open = false;
      menu.querySelector('summary').focus({ preventScroll:true });
    }
  });

  let current = -1, queued = false;
  function update() {
    queued = false;
    const top = wide.matches ? 24 : menu.querySelector('summary').offsetHeight + 24;
    let next = 0;
    for (let i = 1; i < sections.length && sections[i].getBoundingClientRect().top <= top; i++) next = i;
    if (next === current) return;
    links[current]?.removeAttribute('aria-current');
    links[next].setAttribute('aria-current', 'location');
    current = next;
  }
  function schedule() {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', schedule, { passive:true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  update();
})();
