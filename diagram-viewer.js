(() => {
  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return;
  dialog.id = 'diagram-viewer';
  dialog.className = 'viewer';
  dialog.setAttribute('aria-labelledby', 'viewer-title');
  dialog.innerHTML = `
    <div class="viewer-bar">
      <h2 id="viewer-title"></h2><a id="viewer-original" target="_blank" rel="noopener">打开原图 ↗</a>
      <button class="viewer-close" type="button" aria-label="关闭预览" title="关闭预览" autofocus>×</button>
    </div>
    <div class="viewer-pane">
      <button class="viewer-zoom" type="button" aria-label="放大图像" aria-pressed="false"><img alt=""></button>
    </div>`;
  document.body.append(dialog);

  const title = dialog.querySelector('h2');
  const original = dialog.querySelector('#viewer-original');
  const pane = dialog.querySelector('.viewer-pane');
  const zoom = dialog.querySelector('.viewer-zoom');
  const image = zoom.querySelector('img');
  let opener;

  function updateSize() {
    if (!dialog.open || !image.naturalWidth) return;
    zoom.style.setProperty('--diagram-width', image.naturalWidth + 'px');
    zoom.disabled = zoom.dataset.format === 'raster' && zoom.getAttribute('aria-pressed') === 'false'
      && image.naturalWidth <= pane.clientWidth && image.naturalHeight <= pane.clientHeight;
  }
  image.addEventListener('load', updateSize);
  window.addEventListener('resize', updateSize);

  for (const thumbnail of document.querySelectorAll('.project .diagram-link, figure .figure-link')) {
    const project = thumbnail.closest('.project');
    const preview = thumbnail.querySelector('img');
    const name = project?.querySelector('h3').firstChild.textContent.trim();
    const caption = thumbnail.dataset.caption || '架构图';
    const heading = project ? (thumbnail.dataset.caption ? name + ' · ' + caption : name)
      : thumbnail.closest('figure').querySelector('figcaption').textContent
          .trim().replace(/^图\s*\d+\s*·\s*/, '').split(' · ')[0];
    const label = '预览' + (project ? ' ' + name + ' ' + caption : ' ' + heading);
    const links = project ? [...project.querySelectorAll('a')].filter(link => link.href === thumbnail.href) : [thumbnail];
    for (const link of links) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.setAttribute('aria-controls', dialog.id);
      link.setAttribute('aria-label', label);
      link.title = label;
      link.querySelector('.arrow')?.remove();
      link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        opener = link;
        title.textContent = heading;
        original.href = link.href;
        zoom.disabled = false;
        zoom.dataset.format = /\.svg$/i.test(new URL(link.href).pathname) ? 'vector' : 'raster';
        image.src = link.href;
        image.alt = preview.alt;
        zoom.style.setProperty('--diagram-width', preview.getAttribute('width') + 'px');
        zoom.setAttribute('aria-pressed', 'false');
        dialog.showModal();
        updateSize();
        pane.scrollTo(0, 0);
      });
    }
  }

  zoom.addEventListener('click', event => {
    const expand = zoom.getAttribute('aria-pressed') !== 'true';
    const box = image.getBoundingClientRect();
    const scale = Math.min(zoom.dataset.format === 'raster' ? 1 : Infinity,
      box.width / image.naturalWidth, box.height / image.naturalHeight);
    const axis = (point, start, extent, drawn) => event.detail && drawn
      ? Math.max(0, Math.min(1, (point - start - (extent - drawn) / 2) / drawn)) : 0.5;
    const x = axis(event.clientX, box.left, box.width, image.naturalWidth * scale);
    const y = axis(event.clientY, box.top, box.height, image.naturalHeight * scale);
    zoom.setAttribute('aria-pressed', String(expand));
    pane.scrollTo(expand ? x * image.clientWidth - pane.clientWidth / 2 : 0,
      expand ? y * image.clientHeight - pane.clientHeight / 2 : 0);
    updateSize();
  });
  dialog.querySelector('.viewer-close').addEventListener('click', () => dialog.close());
  let pressedBackdrop = false;
  dialog.addEventListener('pointerdown', event => { pressedBackdrop = event.target === dialog; });
  dialog.addEventListener('click', event => {
    if (pressedBackdrop && event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
})();
