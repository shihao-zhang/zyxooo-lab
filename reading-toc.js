(() => {
  const menu = document.querySelector('.toc details');
  if (!menu) return;
  const wide = matchMedia('(min-width:70rem)');
  const links = [...menu.querySelectorAll('a')];
  const sections = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  const locationLabel = document.createElement('span');
  locationLabel.className = 'reading-location';
  menu.querySelector('summary').append(locationLabel);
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
    const heading = links[next].textContent.trim();
    const number = heading.match(/^([一二三四五六七八九十]+)、/);
    locationLabel.textContent = ' · ' + (number ? '第' + number[1] + '章' : heading.split('：')[0]);
    current = next;
  }
  function schedule() {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', schedule, { passive:true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  update();

  // Keep one copy of the data. Narrow layouts use the same table headers as field labels.
  for (const table of document.querySelectorAll('.prose .table-wrap table')) {
    const fields = Array.from(table.tHead.rows[0].cells, cell => cell.textContent.trim());
    if (fields.length < 3) continue;
    table.classList.add('records');
    const lastField = fields.at(-1);
    if (lastField === '核实') table.classList.add('references');
    for (const row of table.tBodies[0].rows) {
      for (const cell of row.cells) {
        const field = fields[cell.cellIndex];
        cell.dataset.field = field === '我们借了什么（章节）' ? '借鉴' :
          field === '类比在哪里失效' ? '边界' : field;
      }
      const verdict = row.cells[fields.length - 1];
      if (lastField === '核实' || lastField === '状态') {
        verdict.classList.add(verdict.textContent.trim().length > 4 ? 'record-note' : 'record-status');
      }
    }
  }
})();
