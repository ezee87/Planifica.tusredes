// Rediseño visual v8 — «El recorrido».
// Un hilo se dibuja con el scroll y une todas las secciones: sale de la etiqueta del hero,
// pasa por las tres estaciones de «Cómo funciona», cruza la noche de la oferta y termina en
// el destino del CTA final. Cada tramo acompaña la historia con su propia animación.
// Solo agrega clases y elementos decorativos con aria-hidden: no modifica textos ni enlaces.
// Sin JS la página se ve completa; con movimiento reducido el recorrido queda dibujado y quieto.
(() => {
  'use strict';
  const root = document.documentElement;
  const main = document.querySelector('main');
  const header = document.querySelector('.site-header');
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}) => {
    const el = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(key => el.setAttribute(key, attrs[key]));
    return el;
  };
  const decor = (tag, className, html) => {
    const el = document.createElement(tag);
    el.className = className;
    el.setAttribute('aria-hidden', 'true');
    if (html) el.innerHTML = html;
    return el;
  };

  // Video del hero. La portada (cuadro 0) es el LCP y se ve desde el primer render;
  // el video se pide recién después de "load" para no competir con la carga inicial.
  // Con movimiento reducido o ahorro de datos se queda la imagen estática.
  const media = document.querySelector('.hero-media');
  const video = media && media.querySelector('.hero-video');
  if (video) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    const toggle = media.querySelector('.hero-media-toggle');
    let pausedByUser = false;
    const setPaused = paused => {
      media.classList.toggle('is-paused', paused);
      toggle.setAttribute('aria-label', paused ? 'Reproducir la demostración' : 'Pausar la demostración');
    };
    const play = () => { const p = video.play(); if (p) p.catch(() => {}); };
    const start = () => {
      if (reduce.matches || saveData) return;
      if (!video.dataset.ready) {
        video.dataset.ready = '1';
        video.muted = true;
        video.querySelectorAll('source[data-src]').forEach(source => { source.src = source.dataset.src; });
        video.load();
        // El botón aparece solo cuando hay algo que pausar.
        video.addEventListener('playing', () => { toggle.hidden = false; setPaused(false); }, {once: true});
      }
      if (!pausedByUser) play();
    };
    toggle.addEventListener('click', () => {
      pausedByUser = !video.paused;
      if (pausedByUser) { video.pause(); setPaused(true); } else { play(); setPaused(false); }
    });
    reduce.addEventListener('change', () => {
      if (reduce.matches) { video.pause(); setPaused(true); } else start();
    });
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, {once: true});
  }

  if (!main) return;

  const hero = $('.hero');
  const stage = $('.hero-stage');
  const offer = $('#precio');
  const fin = $('.final');

  // Posición dentro de <main> sin transformaciones: las apariciones y los hover no la alteran.
  const rel = el => {
    let x = 0, y = 0, node = el;
    while (node && node !== main) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent; }
    return {x, y, w: el.offsetWidth, h: el.offsetHeight};
  };

  // ---------- Hero: publicaciones y planillas sueltas alrededor del teléfono ----------
  const BULB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6m-5 3h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 2H9s0-1-1-2Z"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5.5 12.5 4 4L18.5 7.5"/></svg>';
  if (stage) {
    stage.appendChild(decor('div', 'hero-chips',
      '<span class="chip chip-post" style="--k:0"><i><b style="--c:var(--c4)"></b><s></s><s></s><u></u></i></span>' +
      '<span class="chip chip-sheet is-back" style="--k:1"><i></i></span>' +
      '<span class="chip chip-idea" style="--k:2"><i>' + BULB + '</i></span>' +
      '<span class="chip chip-check is-back" style="--k:3"><i>' + CHECK + '</i></span>' +
      '<span class="chip chip-post" style="--k:4"><i><b style="--c:var(--c2)"></b><s></s><s></s><u class="is-sky"></u></i></span>'));
  }

  // ---------- Funcionalidades: mini demostraciones sin texto ----------
  const calendar = () => {
    const dots = {3: 'var(--c1)', 6: 'var(--c2)', 9: 'var(--c3)', 11: 'var(--c4)', 15: 'var(--green)', 20: 'var(--c1)'};
    let cells = '', n = 0;
    for (let i = 0; i < 21; i++) {
      cells += dots[i] ? '<i class="on" style="--c:' + dots[i] + ';--i:' + (n++) + '"></i>' : (i === 8 ? '<i class="today"></i>' : '<i></i>');
    }
    return '<span class="mv-grid">' + cells + '</span><b></b>';
  };
  const minis = [
    ['mv-cal', calendar()],
    ['mv-ideas', '<i></i><i></i><i></i><b></b>'],
    ['mv-track', '<span class="done"><i></i><em></em></span><span class="done"><i></i><em></em></span><span class="wait"><i></i><em></em></span>']
  ];
  const playMini = mv => { mv.classList.remove('mv-play'); void mv.offsetWidth; mv.classList.add('mv-play'); };
  const miniEls = $$('#funcionalidades .feature').slice(0, 3).map((card, i) => {
    const mv = decor('div', 'mv ' + minis[i][0] + (motion ? ' mv-armed' : ''), minis[i][1]);
    card.appendChild(mv);
    if (motion) {
      card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') playMini(mv); });
      card.addEventListener('click', () => playMini(mv));
    }
    return mv;
  });

  // ---------- Flechas de los botones: el glifo se envuelve para animarlo (mismo texto) ----------
  $$('.button > span').forEach(span => {
    if (span.children.length || !span.textContent.trim()) return;
    const arrow = document.createElement('i');
    arrow.className = 'arr';
    arrow.textContent = span.textContent;
    span.textContent = '';
    span.appendChild(arrow);
  });

  // ---------- CTA final: clientes que convergen en un solo lugar ----------
  let dots = null;
  if (motion && fin) {
    dots = decor('div', 'final-dots');
    const colors = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--green)', '#8fae84'];
    for (let i = 0; i < 14; i++) {
      const dot = document.createElement('i');
      dot.style.setProperty('--c', colors[i % colors.length]);
      dot.style.setProperty('--dl', (i * 0.05).toFixed(2) + 's');
      dot.style.setProperty('--s', (5 + (i % 3) * 2) + 'px');
      dots.appendChild(dot);
    }
    fin.appendChild(dots);
  }
  // Los puntos nacen en la franja entre las preguntas y la tarjeta final (nunca sobre el
  // título) y vuelan al destino, en el borde superior de la tarjeta.
  const placeDots = () => {
    if (!dots) return;
    const w = fin.offsetWidth, items = dots.children, n = items.length;
    const band = w <= 600 ? 64 : 92;
    for (let i = 0; i < n; i++) {
      const rnd = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      let x = w * (0.05 + 0.9 * (i + 0.5) / n) + (rnd - 0.5) * w * 0.04;
      if (Math.abs(x - w / 2) < 46) x += x < w / 2 ? -46 : 46;
      const y = -band + (band + 14) * rnd;
      items[i].style.setProperty('--x', x.toFixed(1) + 'px');
      items[i].style.setProperty('--y', y.toFixed(1) + 'px');
      items[i].style.setProperty('--tx', (w / 2).toFixed(1) + 'px');
      items[i].style.setProperty('--ty', '0px');
    }
  };
  let arrived = false;
  const arrive = () => {
    if (arrived || !fin) return;
    arrived = true;
    fin.setAttribute('data-arrived', '');
    if (dots) dots.classList.add('is-go');
  };

  // ---------- Oferta: estrellas en su propia capa (se mueven sin recalcular la sección) ----------
  let stars = null;
  if (motion && offer) {
    stars = decor('div', 'offer-stars');
    offer.insertBefore(stars, offer.firstChild);
    root.classList.add('has-stars');
  }

  // ---------- El hilo del recorrido ----------
  // Dos capas: el camino punteado (estático, miles de puntos) y el trazo vivo. Así, al
  // redibujar el trazo con el scroll, el navegador no vuelve a rasterizar los puntos.
  const layer = decor('div', 'journey');
  const roadSvg = svgEl('svg', {class: 'journey-svg', focusable: 'false'});
  const svg = svgEl('svg', {class: 'journey-svg', focusable: 'false'});
  const tone = svgEl('linearGradient', {id: 'journey-tone', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: 1});
  const defs = svgEl('defs');
  defs.appendChild(tone);
  const road = svgEl('path', {class: 'j-road', stroke: 'url(#journey-tone)'});
  const glow = svgEl('path', {class: 'j-glow', stroke: 'url(#journey-tone)'});
  const line = svgEl('path', {class: 'j-line', stroke: 'url(#journey-tone)'});
  const stationLayer = svgEl('g', {class: 'j-stations'});
  const traveler = svgEl('g', {class: 'j-trav'});
  const halo = svgEl('circle', {class: 'halo', r: 14}), travelerDot = svgEl('circle', {class: 'dot', r: 5.5});
  traveler.append(halo, travelerDot);
  if (!motion) traveler.setAttribute('display', 'none');
  roadSvg.append(defs, road);
  svg.append(glow, line, stationLayer, traveler);
  layer.append(roadSvg, svg);
  main.appendChild(layer);

  const J = {ok: false, keys: [], lens: [], total: 0, samples: [], stations: [], minL: 0, shown: 0, night: false, hp: -1, op: -1};
  const DAY = '#4f7356', NIGHT = '#dfedb9';
  const r1 = n => Math.round(n * 10) / 10;
  let introUntil = 0, built = false, headerH = header ? header.offsetHeight : 0;

  const lengthAt = s => {
    const k = J.keys, n = k.length - 1;
    if (s <= k[0]) return 0;
    if (s >= k[n]) return J.lens[n];
    let lo = 0, hi = n;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (k[mid] <= s) lo = mid; else hi = mid; }
    return J.lens[lo] + (J.lens[hi] - J.lens[lo]) * (s - k[lo]) / (k[hi] - k[lo]);
  };

  function build() {
    const W = main.clientWidth, H = main.offsetHeight, vh = innerHeight;
    const q = sel => $(sel, main);
    const eyebrow = q('.hero .eyebrow'), heroWrap = q('.hero .wrap');
    const fHead = q('#funcionalidades .section-heading'), sHead = q('#como-funciona .section-heading');
    const badges = $$('#como-funciona .step .number', main);
    const oWrap = q('#precio .wrap'), purchase = q('#precio .purchase'), bonus = q('#precio .offer-bonus-block');
    const faqHead = q('.faq .section-heading'), faqBody = q('.faq .faq-grid > div:last-child');
    if (!W || !eyebrow || !heroWrap || !fHead || !sHead || badges.length !== 3 || !offer || !oWrap || !purchase || !bonus || !faqHead || !faqBody || !fin) {
      layer.hidden = true;
      J.ok = false;
      return;
    }
    layer.hidden = false;
    headerH = header ? header.offsetHeight : 0;
    // En pantallas angostas los márgenes son mínimos: viajero más chico.
    halo.setAttribute('r', W <= 600 ? 10 : 14);
    travelerDot.setAttribute('r', W <= 600 ? 4.5 : 5.5);

    // Rieles: el hilo corre por los márgenes y se acerca al contenido cuando hay lugar.
    const rail = g => (g > 76 ? g - 38 : Math.max(8, Math.round(g / 2)));
    const hw = rel(heroWrap), ow = rel(oWrap), fb = rel(faqBody);
    const railL = rail(hw.x);
    const railR = W - rail(W - hw.x - hw.w);
    const railRO = W - rail(W - ow.x - ow.w);
    const railLF = fb.x > 96 ? fb.x - 46 : rail(fb.x);

    // Puntos de paso. dir: tangente vertical (v) u horizontal (h); r: altura de lectura propia.
    const A = [];
    const add = (x, y, dir, extra) => A.push(Object.assign({x, y, dir}, extra));
    const eb = rel(eyebrow), ey = eb.y + eb.h / 2;
    add(eb.x - 2, ey, 'h');
    add(railL, ey + clamp((eb.x - 2 - railL) * 0.85, 26, 64), 'v');
    const fh = rel(fHead);
    add(railL, fh.y + 6, 'v', {station: true});
    const b = badges.map(el => { const r = rel(el); return {x: r.x + r.w / 2, y: r.y + r.h / 2}; });
    const row = Math.abs(b[0].y - b[2].y) < 4;
    const sh = rel(sHead);
    if (row) {
      const t = b[0].y;
      add(railL, t - clamp(t - (sh.y + sh.h) - 4, 36, 110), 'v', {r: 1});
      add(b[0].x, t, 'h', {badge: 0, r: 0.9});
      add(b[1].x, t, 'h', {badge: 1, r: 0.72});
      add(b[2].x, t, 'h', {badge: 2, r: 0.54});
      add(railR, t + 76, 'v', {r: 0.52});
    } else {
      add(railL, b[0].y - 84, 'v');
      b.forEach((p, i) => add(p.x, p.y, 'v', {badge: i}));
    }
    const of = rel(offer), pu = rel(purchase), bo = rel(bonus);
    add(railRO, of.y - (row ? 70 : 24), 'v');
    const right = pu.x + pu.w;
    const hug = Math.min(railRO, right + Math.min(46, (W - right) / 2));
    add(hug, pu.y + 26, 'v', {station: true});
    add(hug, pu.y + pu.h - 26, 'v');
    add(railRO, bo.y + 4, 'v');
    add(railRO, of.y + of.h - 18, 'v');
    const fq = rel(faqHead);
    add(railLF, fq.y + 6, 'v', {station: true});
    add(railLF, fb.y + fb.h, 'v');
    const fi = rel(fin);
    add(W / 2, fi.y, 'v', {end: true});
    for (let i = 1; i < A.length; i++) if (A[i].y < A[i - 1].y) A[i].y = A[i - 1].y;

    // Curvas cúbicas con tangentes según la dirección de cada punto; longitudes por muestreo.
    // Las muestras sirven también para ubicar al viajero sin consultar al DOM en cada frame.
    const segs = [], lens = [0], samples = [];
    let total = 0;
    const at = (s, t) => {
      const u = 1 - t;
      return [u * u * u * s[0] + 3 * u * u * t * s[2] + 3 * u * t * t * s[4] + t * t * t * s[6],
        u * u * u * s[1] + 3 * u * u * t * s[3] + 3 * u * t * t * s[5] + t * t * t * s[7]];
    };
    for (let i = 1; i < A.length; i++) {
      const a = A[i - 1], c = A[i], dx = c.x - a.x, dy = c.y - a.y;
      let s;
      if (a.dir === 'v' && c.dir === 'v') s = [a.x, a.y, a.x, a.y + dy * 0.5, c.x, c.y - dy * 0.5, c.x, c.y];
      else if (a.dir === 'h' && c.dir === 'h') s = [a.x, a.y, a.x + dx * 0.5, a.y, c.x - dx * 0.5, c.y, c.x, c.y];
      else if (a.dir === 'v') s = [a.x, a.y, a.x, a.y + dy * 0.56, c.x - dx * 0.56, c.y, c.x, c.y];
      else s = [a.x, a.y, a.x + dx * 0.56, a.y, c.x, c.y - dy * 0.56, c.x, c.y];
      let len = 0, prev = [a.x, a.y];
      const pts = [prev], acc = [total];
      for (let k = 1; k <= 32; k++) {
        const p = at(s, k / 32);
        len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
        prev = p;
        pts.push(p);
        acc.push(total + len);
      }
      total += len;
      lens.push(total);
      segs.push(s);
      samples.push({pts, acc});
    }
    const d = 'M' + r1(A[0].x) + ' ' + r1(A[0].y) + segs.map(s => 'C' + [s[2], s[3], s[4], s[5], s[6], s[7]].map(r1).join(' ')).join('');
    [roadSvg, svg].forEach(el => {
      el.setAttribute('width', W);
      el.setAttribute('height', H);
      el.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    });
    [road, glow, line].forEach(p => p.setAttribute('d', d));
    // pathLength en las mismas unidades del muestreo: el trazo y el viajero coinciden.
    [glow, line].forEach(p => p.setAttribute('pathLength', total.toFixed(2)));

    // Color: verde de día, lima de noche (la oferta), con transiciones suaves.
    const nightTop = of.y, nightBottom = of.y + of.h;
    tone.setAttribute('y2', H);
    tone.replaceChildren(...[[0, DAY], [nightTop - 170, DAY], [nightTop - 10, NIGHT], [nightBottom + 10, NIGHT], [nightBottom + 160, DAY], [H, DAY]]
      .map(([y, color]) => svgEl('stop', {offset: clamp(y / H, 0, 1).toFixed(4), 'stop-color': color})));

    // Scroll → longitud: cada punto se alcanza cuando cruza su altura de lectura, con una
    // velocidad máxima del viajero para los tramos horizontales.
    const mainTop = main.getBoundingClientRect().top + scrollY;
    const r0 = W <= 600 ? 0.6 : 0.62;
    const keys = A.map(a => mainTop + a.y - (a.r != null ? a.r : r0) * vh);
    for (let i = 1; i < keys.length; i++) keys[i] = Math.max(keys[i], keys[i - 1] + 0.3 * (lens[i] - lens[i - 1]));
    const maxScroll = Math.max(1, root.scrollHeight - vh);
    const last = keys.length - 1;
    if (keys[last] > maxScroll - 1) {
      keys[last] = maxScroll - 1;
      for (let i = last - 1; i >= 0; i--) keys[i] = Math.min(keys[i], keys[i + 1] - 1);
    }

    // Estaciones: nodos del hilo y los números de los pasos.
    stationLayer.replaceChildren();
    const stations = [];
    A.forEach((a, i) => {
      if (a.badge != null) stations.push({L: lens[i], el: badges[a.badge].closest('.step'), on: false});
      if (!a.station && !a.end) return;
      const night = a.y > nightTop && a.y < nightBottom;
      const g = svgEl('g', {class: 'j-st' + (a.end ? ' j-end' : '') + (night ? ' is-night' : ''), transform: 'translate(' + r1(a.x) + ' ' + r1(a.y) + ')'});
      if (a.end) g.append(svgEl('circle', {class: 'ring', r: 11}), svgEl('circle', {class: 'ring ring2', r: 11}), svgEl('circle', {class: 'core', r: 10}), svgEl('circle', {class: 'pip', r: 4}));
      else g.append(svgEl('circle', {class: 'ring', r: 6}), svgEl('circle', {class: 'core', r: 5.5}));
      stationLayer.appendChild(g);
      stations.push({L: lens[i], node: g, end: Boolean(a.end), on: false});
    });

    // El header pasa a modo noche cuando queda sobre la parte oscura del atardecer.
    const fades = getComputedStyle(offer);
    const fadeTop = parseFloat(fades.getPropertyValue('--ft')) || 200;
    const fadeBottom = parseFloat(fades.getPropertyValue('--fb')) || 200;
    Object.assign(J, {
      ok: true, keys, lens, total, samples, stations, minL: lens[1], vh,
      nightTop, nightBottom, offerTop: mainTop + of.y, offerBottom: mainTop + of.y + of.h,
      nightFrom: mainTop + of.y - fadeTop * 0.45, nightTo: mainTop + of.y + of.h + fadeBottom * 0.35,
      stageMid: stage ? mainTop + rel(stage).y + stage.offsetHeight / 2 : 0
    });
    placeDots();

    if (!motion) { render(total); return; }
    if (!built) { J.shown = 0; introUntil = performance.now() + 1900; }
    else if (performance.now() > introUntil) J.shown = Math.max(lengthAt(scrollY), J.minL);
    built = true;
    render(J.shown);
  }

  // Punto del recorrido a una longitud dada, interpolando las muestras (sin leer el DOM).
  const pointAt = L => {
    const lens = J.lens;
    let lo = 0, hi = lens.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (lens[mid] <= L) lo = mid; else hi = mid; }
    const {pts, acc} = J.samples[Math.min(lo, J.samples.length - 1)];
    let k = 1;
    while (k < acc.length - 1 && acc[k] < L) k++;
    const span = acc[k] - acc[k - 1] || 1, t = clamp((L - acc[k - 1]) / span, 0, 1);
    return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * t, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * t];
  };

  function render(L) {
    L = clamp(L, 0, J.total);
    const dash = r1(L) + ' ' + Math.ceil(J.total + 40);
    line.style.strokeDasharray = dash;
    glow.style.strokeDasharray = dash;
    if (motion) {
      const p = pointAt(L);
      traveler.setAttribute('transform', 'translate(' + r1(p[0]) + ' ' + r1(p[1]) + ')');
      const night = p[1] > J.nightTop && p[1] < J.nightBottom;
      if (night !== J.night) { J.night = night; layer.classList.toggle('is-night', night); }
    }
    J.stations.forEach(st => {
      const on = L >= st.L - 1.5;
      if (on === st.on) return;
      st.on = on;
      if (st.node) st.node.classList.toggle('is-on', on);
      if (st.el && motion) st.el.classList.toggle('is-reached', on);
      if (st.end && on) arrive();
    });
  }

  // ---------- Un solo bucle por frame para todo lo que depende del scroll ----------
  const pointer = {x: 0, y: 0, tx: 0, ty: 0, sx: '', sy: ''};
  let raf = 0, lastT = 0;
  function frame(now) {
    raf = 0;
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    const s = scrollY;
    let busy = false;
    if (header) {
      header.classList.toggle('is-scrolled', s > 8);
      header.classList.toggle('is-night', J.ok && s + headerH > J.nightFrom && s + headerH * 0.5 < J.nightTo);
    }
    if (J.ok && motion) {
      const target = Math.max(lengthAt(s), J.minL);
      const tau = now < introUntil ? 0.45 : 0.1;
      J.shown += (target - J.shown) * (1 - Math.exp(-dt / tau));
      if (Math.abs(target - J.shown) < 0.35) J.shown = target; else busy = true;
      render(J.shown);
      if (stage) {
        // Las publicaciones sueltas entran al teléfono a medida que se deja el hero.
        const hp = clamp((0.5 - (J.stageMid - s) / J.vh) / 0.58, 0, 1);
        if (Math.abs(hp - J.hp) > 0.002) { J.hp = hp; stage.style.setProperty('--hp', hp.toFixed(3)); }
      }
      if (stars) {
        const op = clamp((s + J.vh - J.offerTop) / (J.offerBottom - J.offerTop + J.vh), 0, 1);
        if (Math.abs(op - J.op) > 0.002) { J.op = op; stars.style.transform = 'translate3d(0,' + (-90 * op).toFixed(1) + 'px,0)'; }
      }
    }
    if (motion && finePointer && stage) {
      const k = 1 - Math.exp(-dt / 0.16);
      pointer.x += (pointer.tx - pointer.x) * k;
      pointer.y += (pointer.ty - pointer.y) * k;
      if (Math.abs(pointer.tx - pointer.x) > 0.002 || Math.abs(pointer.ty - pointer.y) > 0.002) busy = true;
      else { pointer.x = pointer.tx; pointer.y = pointer.ty; }
      const sx = pointer.x.toFixed(3), sy = pointer.y.toFixed(3);
      if (sx !== pointer.sx || sy !== pointer.sy) {
        // En el escenario (no en todo el hero): menos elementos que recalcular.
        pointer.sx = sx; pointer.sy = sy;
        stage.style.setProperty('--px', sx);
        stage.style.setProperty('--py', sy);
      }
    }
    if (busy) raf = requestAnimationFrame(frame); else lastT = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  window.addEventListener('scroll', kick, {passive: true});

  build();
  kick();
  let rebuildTimer = 0;
  const scheduleBuild = () => {
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => requestAnimationFrame(() => { build(); kick(); }), 120);
  };
  if ('ResizeObserver' in window) new ResizeObserver(scheduleBuild).observe(main);
  window.addEventListener('resize', scheduleBuild, {passive: true});
  window.addEventListener('load', scheduleBuild, {once: true});
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleBuild);
  root.classList.add('has-journey');

  if (!motion) return;

  // ---------- Interacción con el cursor (solo mouse) ----------
  if (finePointer) {
    // Cada elemento mide su caja una vez y la vuelve a medir solo si hubo scroll.
    let scrollGen = 0;
    window.addEventListener('scroll', () => { scrollGen++; }, {passive: true});
    const boxOf = el => {
      if (!el._box || el._boxGen !== scrollGen) { el._box = el.getBoundingClientRect(); el._boxGen = scrollGen; }
      return el._box;
    };
    if (hero) {
      hero.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const box = boxOf(hero);
        pointer.tx = clamp((e.clientX - box.left) / box.width * 2 - 1, -1, 1);
        pointer.ty = clamp((e.clientY - box.top) / box.height * 2 - 1, -1, 1);
        kick();
      });
      hero.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0; kick(); });
    }
    // Luz que sigue al cursor e inclinación leve en tarjetas.
    const follow = (el, tiltX, tiltY) => {
      el.addEventListener('pointerenter', () => { el._box = null; });
      el.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const box = boxOf(el);
        const x = clamp((e.clientX - box.left) / box.width, 0, 1), y = clamp((e.clientY - box.top) / box.height, 0, 1);
        el.style.setProperty('--sx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--sy', (y * 100).toFixed(1) + '%');
        if (tiltX) {
          el.style.setProperty('--rx', ((0.5 - y) * tiltX).toFixed(2) + 'deg');
          el.style.setProperty('--ry', ((x - 0.5) * tiltY).toFixed(2) + 'deg');
        }
      });
      el.addEventListener('pointerleave', () => {
        if (!tiltX) return;
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    };
    $$('#funcionalidades .feature, .offer-bonuses .bonus').forEach(el => follow(el, 7, 8));
    $$('.offer .purchase').forEach(el => follow(el, 0, 0));
    // Botones con flecha: un imán suave hacia el cursor. La caja se mide al entrar (sin el
    // desplazamiento del imán) y se vuelve a medir solo si hubo scroll.
    $$('.button').filter(btn => btn.querySelector(':scope > span')).forEach(btn => {
      btn.addEventListener('pointerenter', () => { btn._box = null; });
      btn.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const box = boxOf(btn);
        btn.style.setProperty('--mx', clamp((e.clientX - box.left - box.width / 2) * 0.1, -10, 10).toFixed(1) + 'px');
        btn.style.setProperty('--my', clamp((e.clientY - box.top - box.height / 2) * 0.28, -6, 6).toFixed(1) + 'px');
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.setProperty('--mx', '0px');
        btn.style.setProperty('--my', '0px');
      });
    });
  }

  if (!('IntersectionObserver' in window)) return;

  // ---------- Mini demostraciones: se reproducen cuando la tarjeta llega a la vista ----------
  const miniObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    playMini(entry.target);
    miniObserver.unobserve(entry.target);
  }), {rootMargin: '0px 0px -28% 0px', threshold: 0.6});
  miniEls.forEach(mv => miniObserver.observe(mv));

  // ---------- Apariciones al hacer scroll ----------
  // Títulos palabra por palabra; el resto en secuencia. Las palabras se envuelven sin
  // alterar el texto (mismos espacios, mismo textContent).
  const splitWords = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let i = 0;
    nodes.forEach(node => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const w = document.createElement('span');
        const wi = document.createElement('span');
        w.className = 'w';
        wi.className = 'wi';
        wi.style.setProperty('--i', i++);
        wi.textContent = part;
        w.appendChild(wi);
        frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
    el.classList.add('is-split');
  };
  const io = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    io.unobserve(entry.target);
  }), {rootMargin: '0px 0px -9% 0px', threshold: 0.12});
  const reveal = (els, variant, step = 0.08) => els.filter(Boolean).forEach((el, i) => {
    el.classList.add('rv');
    if (variant) el.classList.add(variant);
    el.style.setProperty('--d', (Math.min(i, 6) * step).toFixed(2) + 's');
    io.observe(el);
  });
  $$('main section:not(.hero) h2, .bonus-heading h3').forEach(h => splitWords(h));
  reveal($$('main section:not(.hero) h2, .bonus-heading h3'), 'rv-words', 0);
  reveal($$('main section:not(.hero) .section-heading .lead, .bonus-heading p'), 'rv-fade', 0);
  reveal($$('#funcionalidades .feature'), null, 0.11);
  reveal($$('#como-funciona .step'), null, 0.13);
  reveal([$('#como-funciona .wrap > .button')]);
  reveal([$('.offer .purchase')], 'rv-land');
  reveal($$('.offer-bonuses .bonus'), 'rv-deal', 0.1);
  reveal([$('.guarantee-card')]);
  reveal([$('.offer .offer-footnote')], 'rv-fade');
  reveal($$('.faq details'), null, 0.06);
  reveal($$('.faq .support'), 'rv-fade', 0.06);
  reveal($$('.final .wrap > :not(h2)'), null, 0.1);
  reveal([dots], 'rv-fade');
  root.classList.add('reveal-on');

  // Si se imprime, no dejar nada oculto.
  window.addEventListener('beforeprint', () => $$('.rv').forEach(el => el.classList.add('is-in')));
})();
