(async function () {
  const report = document.getElementById('visitor-map');
  const canvas = report.querySelector('.visitor-canvas');
  const svg = canvas.querySelector('svg');
  const label = canvas.querySelector('.visitor-label');
  const status = document.getElementById('status');
  const atlas = new URL('../visitor-map.json', document.currentScript.src);
  const counts = 'https://feed-pulse.com/api/widget/flags/' + report.dataset.site + '?include_bots=0';

  async function readJSON(url) {
    const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
    if (!response.ok) throw new Error('Unavailable data');
    return response.json();
  }

  function visits(n) {
    return n.toLocaleString('en') + (n === 1 ? ' visit' : ' visits');
  }

  function placeDot([x, y], count, text) {
    const dot = document.createElementNS(svg.namespaceURI, 'circle');
    // A fixed logarithmic scale keeps both new and frequent locations visible.
    const radius = 6 + 5 * Math.log10(count);
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
    dot.setAttribute('r', radius);
    dot.setAttribute('tabindex', '0');
    dot.setAttribute('role', 'img');
    dot.setAttribute('aria-label', text);

    function show() {
      label.textContent = text;
      label.hidden = false;
      const width = canvas.clientWidth;
      const inset = label.offsetWidth / 2;
      label.style.left = Math.max(inset, Math.min(width - inset, width * x / 900)) + 'px';
      label.style.top = (width * (y - radius) / 900 - 4) + 'px';
    }
    function hide() { label.hidden = true; }
    dot.addEventListener('pointerenter', show);
    dot.addEventListener('focus', show);
    dot.addEventListener('click', () => { dot.focus(); show(); });
    dot.addEventListener('pointerleave', hide);
    dot.addEventListener('blur', hide);
    dot.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
    svg.append(dot);
  }

  // Totals and the country list still work if the map file is unavailable.
  const mapReady = readJSON(atlas).catch(() => null);
  try {
    const data = await readJSON(counts);
    const total = data.all_time ?? data.total;
    if (!Number.isSafeInteger(total)) throw new Error('Missing visit total');
    document.getElementById('all-time').textContent = total.toLocaleString('en');
    document.getElementById('today').textContent = data.today?.toLocaleString('en') ?? '—';

    const entries = (data.countries || []).filter(item => Number.isSafeInteger(item.count) && item.count > 0)
      .sort((a, b) => b.count - a.count);
    const list = report.querySelector('ol');
    const names = typeof Intl.DisplayNames === 'function'
      ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
    const map = await mapReady;
    if (map) {
      svg.querySelector('path').setAttribute('d', map.land);
      canvas.hidden = false;
    }
    // Draw the smaller circles last so neighbouring places stay reachable.
    for (const item of entries) {
      const code = String(item.country_code).toUpperCase();
      const name = item.country_name || (names && /^[A-Z]{2}$/.test(code) ? names.of(code) : code);
      const row = document.createElement('li');
      const number = document.createElement('b');
      number.textContent = item.count.toLocaleString('en');
      row.append(name, number);
      list.append(row);
      const point = map?.positions[code];
      if (point) placeDot(point, item.count, name + ' · ' + visits(item.count));
    }
    report.querySelector('section').hidden = entries.length === 0;
    if (!map) status.textContent = 'Map unavailable. Reload to try again.';
    else if (!entries.length) status.textContent = 'No locations recorded yet.';
    else status.hidden = true;
  } catch {
    status.textContent = 'Visit statistics are unavailable. Reload to try again.';
  }
})();
