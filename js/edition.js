
(() => {
  'use strict';


  const DENSITE = 1;

  const COULEURS = ['#1a1917', '#b8321f'];


  const params = new URLSearchParams(location.search);
  let seed = parseInt(params.get('seed'), 10) || Math.floor(Math.random() * 1e6) + 1;
  let niveau = parseInt(params.get('surplus'), 10) || 0;    
  let nbElements = 0;


  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  let rand = mulberry32(seed);

  const between = (a, b) => a + rand() * (b - a);                
  const int     = (a, b) => Math.floor(between(a, b + 1));       
  const pick    = (arr)  => arr[Math.floor(rand() * arr.length)];
  const chance  = (p)    => rand() < p;                         
  const cqw     = (n)    => `${n.toFixed(2)}cqw`;                
  const couleur = ()     => pick(COULEURS);

  function melanger(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }


  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }


  const libre = (w) => ({ x: between(-4, Math.max(0, 100 - w + 4)), y: between(-3, 86) });

  function placer(e, { x, y, rot = 0 }) {
    e.style.left = `${x.toFixed(1)}%`;
    e.style.top = `${y.toFixed(1)}%`;
    return e;
  }



  const nombre = () => int(1, 9999999).toLocaleString('fr-FR');





  function mosaique() {
    const n = int(6, 14), h1 = int(0, 359), h2 = (h1 + int(60, 200)) % 360;
    const carres = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const t = Math.min(1, Math.max(0, (x + y) / (2 * n - 2) + between(-.18, .18)));
        const h = Math.round(h1 + (h2 - h1) * t);
        carres.push(`<rect x="${x}" y="${y}" width="0.65" height="0.65" fill="hsl(${h}, 85%, ${int(35, 75)}%)"/>`);
      }
    }
    return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-hidden="true">${carres.join('')}</svg>`;
  }

  const nomFichier = () => pick([`IMG_${int(1000, 9999)}.jpg`, `capture d’écran ${int(1, 31)}.png`,
                                  `image(${int(1, 12)}).jpeg`, `sans-titre-${int(1, 99)}.png`]);



  // ---- Archives : l'image, et les mots qui prétendent l'interpréter
  const A = () => pick(ARCHIVES);
  const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const codeTexte = (a) => esc(`<img src="${a.src}" alt="${a.description}">`) + '\n' +
    Object.entries(a.exif).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join('\n');
  const LIGNES = {
    description: (a) => a.description,
    legende:     (a) => `« ${a.legende} »`,
    lieu:        (a) => a.lieu,
    date:        (a) => a.date,
    auteur:      (a) => a.auteur,
    commentaire: (a) => a.commentaire,
    reseau:      (a) => a.reseau
  };

  const ETIQ = { description: 'Description', legende: 'Légende', lieu: 'Lieu', date: 'Date', commentaire: 'Notes catalogue', reseau: 'Diffusion', auteur: 'Photographe' };

  const archive = () => {
    const a = A(), w = between(34, 66);
    const mots = melanger(Object.keys(LIGNES)).slice(0, int(2, 4))
      .map(t => `<p data-t="${t}" class="${['lieu', 'date', 'auteur'].includes(t) ? 'ligne' : 'bloc'}"><span class="k">${ETIQ[t]}</span><span class="v">${LIGNES[t](a)}</span></p>`).join('');
    const e = el('figure', 'item archive',
      `<div class="photo" data-t="image"><img src="${a.src}" alt="${esc(a.description)}" style="aspect-ratio:${a.ratio || '4/3'}"></div>` +
      `<figcaption>${mots}${chance(.5) ? `<pre data-t="code">${codeTexte(a)}</pre>` : ''}</figcaption>`);
    e.querySelector('img').addEventListener('error', (ev) =>
      ev.target.replaceWith(el('div', 'manque', `ERREUR 404<br>image introuvable<br>${esc(a.src)}`)));
    e.style.width = cqw(w);
    return placer(e, { ...libre(w), rot: chance(.3) ? between(-6, 6) : 0 });
  };

  const mot = () => {                                   // lieu ou date, en très grand
    const t = pick(['lieu', 'date']), txt = LIGNES[t](A());
    const s = Math.min(between(0, 4), 21 / (txt.length * .34));
    const e = el('div', 'item mot', LIGNES[t](A()));
    e.dataset.t = t;
    e.style.fontSize = cqw(s);
    e.style.setProperty('--c', couleur());
    return placer(e, { ...libre(s * .62 * txt.length), rot: chance(.5) ? 0 : between(-10, 10) });
  };

  const note = () => {                                  // description, légende, commentaire, légende réseau
    const t = pick(['description', 'legende', 'commentaire', 'reseau']), w = between(45, 85);
    const e = el('div', 'item note', LIGNES[t](A()));
    e.dataset.t = t;
    e.style.width = cqw(w);
    e.style.fontSize = cqw(between(2.2, 3.1));
    return placer(e, { ...libre(w), rot: chance(.3) ? between(-5, 5) : 0 });
  };

  const fichier = () => {                               // le code du fichier lui-même
    const w = between(50, 90), e = el('pre', 'item fichier', codeTexte(A()));
    e.dataset.t = 'code';
    e.style.width = cqw(w);
    e.style.fontSize = cqw(between(0.6, 2));
    return placer(e, libre(w));
  };


  const AMBIANCES = {
    archives:   [[archive, 1, 3],  [note, 0, 3],    [mot, 0, 2], [fichier, 0, 1]],
    fichier:    [[fichier, 1, 3],  [archive, 0, 2], [mot, 0, 2]],
    notices:    [[note, 2, 5],     [archive, 1, 2], [mot, 0, 2]],
    saturation: [[archive, 2, 4],  [mot, 1, 3],     [note, 1, 3]]
  };

  function defauts(page) {                              // erreurs d'impression : bande de toner, pli, poussière
    page.style.setProperty('--bx', between(5, 90) + '%');
    page.style.setProperty('--bw', between(.2, 1.4) + '%');
    page.style.setProperty('--bo', chance(.6) ? between(.06, .26) : 0);
    page.style.setProperty('--py', between(12, 88) + '%');
  }

  function fond(layer) {
    [mot(), note()].forEach(x => layer.append(x));
    nbElements += 2;
  }

  function remplir(layer, recette, multiplicateur) {
    const fabriques = [];
    recette.forEach(([fabrique, min, max]) => {
      const n = Math.round(int(min, max) * multiplicateur);
      for (let i = 0; i < n; i++) fabriques.push(fabrique());
    });
    melanger(fabriques).forEach(e => { if (!e.matches('.archive')) e.dataset.t ||= 'interface'; layer.append(e); });       
    nbElements += fabriques.length;
  }

  function colophon(page) {
    const c = el('div', 'item colophon',
      `<b>#toomuch</b> — édition n° ${seed}<br>` +
      `${nbElements} éléments · surplus ×${niveau + 1}<br>` +
      `${new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}<br>` +
      'Aucune édition identique.');
    page.querySelector('.layer').append(c);
  }

  function construire() {
    rand = mulberry32(seed);
    nbElements = 0;

    const pages = [...document.querySelectorAll('.page')];
    const noms = Object.keys(AMBIANCES);
    let paquet = [];
    const ambiances = pages.map(() => {                      
      if (!paquet.length) paquet = melanger(noms);
      return paquet.pop();
    });

    pages.forEach((page, i) => {
      page.querySelector('.layer')?.remove();
      page.dataset.ambiance = ambiances[i];
      page.append(el('div', 'layer'));
    });

    for (let n = 0; n <= niveau; n++) {
      pages.forEach((page, i) => {
        const layer = page.querySelector('.layer');
        remplir(layer, AMBIANCES[ambiances[i]], (n === 0 ? 1 : 0.7) * DENSITE);
        if (n === 0) fond(layer);
      });
    }

    colophon(pages[pages.length - 1]);
    pages.forEach(defauts);
    appliquer();
  }


  document.querySelector('#doregen')?.addEventListener('click', () => {
    seed = Math.floor(Math.random() * 1e6) + 1;
    niveau = 0;
    construire();
  });

  document.querySelector('#domore')?.addEventListener('click', () => {
    niveau++;
    construire();
  });

  document.querySelectorAll('.page').forEach(page => {
    page.addEventListener('click', (ev) => {
      const r = page.getBoundingClientRect();
      let x = (ev.clientX - r.left) / r.width * 100;
      let y = (ev.clientY - r.top) / r.height * 100;

      const m = new DOMMatrix(getComputedStyle(page).transform);
      if (m.a < 0 && m.d < 0) { x = 100 - x; y = 100 - y; }

      const e = pick([mot, note])(); e.dataset.t ||= 'interface';
      e.style.left = `${(x - 6).toFixed(1)}%`;
      e.style.top = `${(y - 5).toFixed(1)}%`;
      page.querySelector('.layer').append(e);
      appliquer();
    });
  });

  // ---- Filtres : garder l'image, ou seulement les mots qui l'entourent
  const filtres = { voir: 100, off: new Set() };
  const TYPES = ['description', 'legende', 'lieu', 'date', 'auteur', 'commentaire', 'reseau', 'code'];

  function appliquer() {
    document.documentElement.style.setProperty('--voir', filtres.voir / 100);
    document.querySelectorAll('[data-t]').forEach(n =>
      n.classList.toggle('off', n.dataset.t === 'image' ? filtres.voir === 0 : filtres.off.has(n.dataset.t)));
    document.querySelector('#voir').value = filtres.voir;
    document.querySelectorAll('.filtres input[type=checkbox]').forEach(c => { c.checked = !filtres.off.has(c.value); });
  }
  const regler = (voir, gardes) => { filtres.voir = voir; filtres.off = new Set(TYPES.filter(t => !gardes.includes(t))); appliquer(); };
  const PRESETS = { tout: () => regler(100, TYPES), mots: () => regler(0, TYPES), images: () => regler(100, []) };

  document.querySelector('#voir').addEventListener('input', e => { filtres.voir = +e.target.value; appliquer(); });
  document.querySelectorAll('.filtres input[type=checkbox]').forEach(c => c.addEventListener('change', () => {
    c.checked ? filtres.off.delete(c.value) : filtres.off.add(c.value);
    appliquer();
  }));
  document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => PRESETS[b.dataset.preset]()));

  // ---- Onglets : #toomuch, #a-propos, #contact
  function route() {
    const v = ['toomuch', 'a-propos', 'contact'].find(x => x === location.hash.slice(1)) || 'toomuch';
    document.body.dataset.vue = v;
    document.querySelectorAll('.menu a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + v || (a.classList.contains('logo') && v === 'toomuch')));
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  route();
  document.querySelector('.logo').addEventListener('click', e => {
    e.preventDefault();
    history.replaceState(null, '', location.pathname);
    location.reload();
  });

  construire();
})();
