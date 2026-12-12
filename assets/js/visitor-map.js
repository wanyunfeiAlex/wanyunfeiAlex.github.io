(async () => {
  const $ = selector => document.querySelector(selector);
  const {service, site} = $('#visitor-map').dataset;
  const status = $('#status'), canvas = $('.visitor-canvas'), svg = $('svg');
  const label = $('.visitor-label'), points = $('svg g'), reset = $('#reset');
  const byCountry = $('#by-country'), byCity = $('#by-city');
  const format = value => value.toLocaleString('en');
  const visits = n => format(n) + (n === 1 ? ' visit' : ' visits');
  const atlas = new URL('../visitor-map.json?v=3', document.currentScript.src);
  const endpoint = service ? service + location.pathname.replace(/index\.html$/, '') + 'summary' :
    'https://feed-pulse.com/api/widget/flags/' + site + '?include_bots=0';
  const names = typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], {type: 'region'}) : null;
  const countryName = code => code === 'ZZ' ? 'Unknown location' : names?.of(code) || code;

  async function read(url) {
    const response = await fetch(url, {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error('Data unavailable');
    return response.json();
  }

  // Natural Earth I with the same scale and translation as visitor-map.json.
  function project({lat, lon}) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const phi = lat * Math.PI / 180;
    const a = phi ** 2, b = a ** 2;
    const x = lon * Math.PI / 180 * (.8707 - .131979*a + b*(-.013791 + b*(.003971*a - .001529*b)));
    const y = phi * (1.007226 + a*(.015085 + b*(-.044475 + .028874*a - .005916*b)));
    return [450 + 157.63114074*x, 239.96764506 - 157.63114074*y];
  }

  let items = [], active = null;
  function focusOn(selected) {
    active = selected;
    label.hidden = true;
    const scale = selected ? 20 : 1;
    const [cx, cy] = selected?.point || [450, 220];
    const width = 900 / scale, height = 440 / scale;
    svg.setAttribute('viewBox', [cx-width/2, cy-height/2, width, height].join(' '));
    reset.hidden = !selected;
    for (const item of items) {
      if (!item.dot) continue;
      const radius = (6 + 5 * Math.log10(item.count)) / scale;
      item.dot.setAttribute('r', radius);
      const visible = Math.abs(item.point[0]-cx) <= width/2 && Math.abs(item.point[1]-cy) <= height/2;
      item.dot.setAttribute('tabindex', visible ? '0' : '-1');
      item.dot.classList.toggle('active', item === selected);
      item.button.setAttribute('aria-current', String(item === selected));
    }
    if (selected) {
      points.append(selected.dot);
      if (canvas.getBoundingClientRect().bottom < 50) canvas.scrollIntoView({block:'center'});
      showLabel(selected);
    }
  }

  function showLabel(item) {
    const rect = item.dot.getBoundingClientRect();
    const box = canvas.getBoundingClientRect();
    if (rect.right < box.left || rect.left > box.right || rect.top > box.bottom || rect.bottom < box.top) return;
    label.textContent = item.name + ' · ' + visits(item.count);
    label.hidden = false;
    const inset = label.offsetWidth / 2;
    label.style.left = Math.max(inset, Math.min(box.width - inset, rect.x + rect.width/2 - box.x)) + 'px';
    label.style.top = (rect.y - box.y - 5) + 'px';
  }

  function addRow(item) {
    const row = document.createElement('li');
    const title = document.createElement(item.point ? 'button' : 'span');
    title.textContent = item.name;
    if (item.detail) {
      const detail = document.createElement('small');
      detail.textContent = item.detail;
      title.append(detail);
    }
    const count = document.createElement('b');
    count.textContent = format(item.count);
    row.append(title, count);
    $('ol').append(row);
    if (!item.point) return;
    const dot = document.createElementNS(svg.namespaceURI, 'circle');
    item.dot = dot;
    item.button = title;
    dot.setAttribute('cx', item.point[0]);
    dot.setAttribute('cy', item.point[1]);
    dot.setAttribute('role', 'button');
    dot.setAttribute('tabindex', '0');
    dot.setAttribute('aria-label', [item.name, item.detail, visits(item.count)].filter(Boolean).join(' · '));
    const select = () => focusOn(active === item ? null : item);
    title.addEventListener('click', select);
    dot.addEventListener('click', select);
    dot.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(); }
    });
    for (const e of ['focus','pointerenter']) dot.addEventListener(e, () => showLabel(item));
    for (const e of ['blur','pointerleave']) dot.addEventListener(e, () => {
      label.hidden = true;
      if (active) showLabel(active);
    });
    points.append(dot);
  }

  const mapReady = read(atlas).catch(() => null);
  try {
    const data = await read(endpoint);
    const total = data.all_time ?? data.total;
    if (!Number.isSafeInteger(total)) throw new Error('Missing visit total');
    $('#all-time').textContent = format(total);
    $('#today').textContent = data.today == null ? '—' : format(data.today);
    $('#zone').textContent = service ? '(JST)' : '';
    const cities = data.cities || [];
    $('#cities').textContent = service ? format(cities.length) : '—';
    $('#source').textContent = service ? 'Earlier country totals are included.' : 'Source: FeedPulse.';
    const map = await mapReady;
    const countries = data.countries || [];
    if (map) {
      $('svg path').setAttribute('d', map.land);
      status.hidden = true;
    } else status.textContent = 'The map could not load. Totals are still available.';
    $('.controls').hidden = !service;
    function display(cityMode) {
      byCountry.setAttribute('aria-pressed', String(!cityMode));
      byCity.setAttribute('aria-pressed', String(cityMode));
      $('h2').textContent = cityMode ? 'Visits by city' : 'Visits by country and region';
      $('ol').replaceChildren();
      points.replaceChildren();
      items = (cityMode ? cities : countries).map(item => {
        const {count, country_code: code, country, region, city} = item;
        if (!cityMode) return {name:item.country_name || countryName(code), count, point:map?.positions[code]};
        const detail = [region !== city && region, countryName(country)].filter(Boolean).join(', ');
        return {name:city, detail, count, point:map && project(item)};
      }).sort((a,b) => b.count - a.count || a.name.localeCompare(b.name));
      let coverage = '';
      if (cityMode) {
        const known = cities.reduce((sum, row) => sum + row.count, 0);
        coverage = known ? format(known) + ' of ' + visits(total) + ' with a reported city.'
          : 'No city data yet. Earlier visits are included in country totals.';
        if (data.unlocated) {
          items.push({name:'City unknown', detail:'Earlier visits and unresolved locations', count:data.unlocated});
        }
        if (data.suppressed) items.push({name:'Other cities', count:data.suppressed});
      }
      for (const item of items) addRow(item);
      const plotted = items.some(i => i.dot);
      canvas.hidden = !plotted;
      $('section').hidden = !items.length;
      if (plotted) coverage += ' Select a dot or location name to zoom in.';
      if (!total) coverage = 'No visits recorded yet.';
      $('#coverage').textContent = coverage.trim();
      focusOn(null);
    }
    byCountry.addEventListener('click', () => display(false));
    byCity.addEventListener('click', () => display(true));
    reset.addEventListener('click', () => focusOn(null));
    document.addEventListener('keydown', event => { if (event.key === 'Escape') focusOn(null); });
    window.addEventListener('resize', () => { if (active) showLabel(active); else label.hidden = true; });
    display(cities.length > 0);
  } catch {
    status.hidden = false;
    status.textContent = 'Visit statistics are unavailable. Reload to try again.';
  }
})();
