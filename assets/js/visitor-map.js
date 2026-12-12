(async function () {
  const section = document.getElementById('visitor-map');
  const canvas = section.querySelector('.visitor-canvas');
  const svg = canvas.querySelector('svg');
  const label = canvas.querySelector('.visitor-label');
  const site = 'd880023b-c29d-41a1-a881-0ae9df0b038d'; // Public FeedPulse widget ID
  const host = 'wanyunfeialex.github.io';
  const api = 'https://feed-pulse.com/api';
  const atlas = new URL('../visitor-map.json', document.currentScript.src);
  const options = { credentials: 'omit', referrerPolicy: 'no-referrer' };

  // Only count the published homepage. Never forward query strings, referrers or session IDs.
  async function getVisits() {
    if (location.hostname === host && location.pathname === '/' &&
        navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      try {
        await fetch(api + '/track-pixel/' + site + '?path=%2F&host=' + host, {
          ...options, mode: 'no-cors', cache: 'no-store', keepalive: true, signal: controller.signal
        });
      } catch {
        // A blocked counter should not prevent previously collected totals from displaying.
      } finally {
        clearTimeout(timer);
      }
    }
    return readJSON(api + '/widget/flags/' + site + '?include_bots=0');
  }

  async function readJSON(url) {
    const response = await fetch(url, options);
    if (!response.ok) throw new Error('Unavailable visitor data');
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

  try {
    const [map, data] = await Promise.all([readJSON(atlas), getVisits()]);
    svg.querySelector('path').setAttribute('d', map.land);
    const names = typeof Intl.DisplayNames === 'function'
      ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
    const entries = data.countries.filter(item => Number.isSafeInteger(item.count) && item.count > 0)
      .sort((a, b) => b.count - a.count);
    const list = section.querySelector('ol');
    // Draw smaller circles last so neighbouring locations stay reachable.
    for (const item of entries) {
      const code = String(item.country_code).toUpperCase();
      const point = map.positions[code];
      const name = point ? (names ? names.of(code) : code) : 'Unknown location';
      const row = document.createElement('li');
      const number = document.createElement('b');
      number.textContent = item.count.toLocaleString('en');
      row.append(name, number);
      list.append(row);
      if (point) placeDot(point, item.count, name + ' · ' + visits(item.count));
    }
    section.querySelector('.visitor-total').textContent = visits(data.all_time ?? data.total);
    if (!entries.length) {
      section.querySelector('details').replaceWith('No locations recorded yet');
    }
    section.hidden = false;
    if (location.hash === '#visitor-map' && window.scrollY === 0) section.scrollIntoView();
  } catch {
    // Leave the rest of the academic homepage intact if the service is unavailable.
    section.hidden = true;
  }
})();
