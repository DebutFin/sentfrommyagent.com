/* The static page contains every row. URL state is optional and shareable. */
(() => {
  const bar = document.querySelector('.rec-filter');
  if (!bar) return;
  const buttons = Array.from(bar.querySelectorAll('button[data-v]'));
  const rows = Array.from(document.querySelectorAll('.claims > li'));
  const note = bar.querySelector('.rec-filter-n');
  const valid = new Set(buttons.map(el => el.dataset.v));
  function show() {
    const url = new URL(location.href);
    let value = url.searchParams.get('verdict');
    const row = rows.find(el => url.hash === '#' + el.id);
    if (!valid.has(value)) value = 'all';
    if (row && value !== 'all' && !row.classList.contains('v-' + value)) {
      value = 'all';
      url.searchParams.delete('verdict');
      history.replaceState(history.state, '', url.href);
    }
    buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.v === value)));
    let count = 0;
    rows.forEach(el => {
      el.hidden = value !== 'all' && !el.classList.contains('v-' + value);
      if (!el.hidden) count++;
    });
    if (note) note.textContent = count + ' of ' + rows.length + ' checks shown';
    if (row) requestAnimationFrame(() => {
      row.focus({preventScroll:true});
      row.scrollIntoView({block:'start'});
    });
  }
  bar.addEventListener('click', event => {
    const btn = event.target.closest('button[data-v]');
    if (!btn || !valid.has(btn.dataset.v)) return;
    const url = new URL(location.href);
    url.hash = '';
    if (btn.dataset.v === 'all') url.searchParams.delete('verdict');
    else url.searchParams.set('verdict', btn.dataset.v);
    if (url.href !== location.href) history.pushState(null, '', url.href);
    show();
  });
  bar.hidden = false;
  window.addEventListener('hashchange', show);
  window.addEventListener('popstate', show);
  show();
})();
