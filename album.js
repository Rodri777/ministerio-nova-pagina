/*
 * Álbum da linha do tempo (nossa-historia.html › Trajetória) — livro de memórias folheado pela rolagem.
 *
 * Motor adaptado do template "Biryani Legends" (Kedhareswer Naidu, licença MIT — ver THIRD-PARTY-NOTICES.md),
 * portado de React para JavaScript puro. Preservado do original:
 *   - measure(): tamanho do livro, modo de uma página no celular (largura < 760 ou tela estreita);
 *   - apply(): rotação das folhas com easing cosseno, sombras, --lift, z-index e visibilidade só das folhas vizinhas;
 *   - estágio CSS position: sticky dentro de uma seção alta (sem pinning) e GSAP ScrollTrigger com scrub;
 *   - altura da rolagem proporcional ao número de viradas; texturas de papel geradas em canvas.
 * Adaptado (requisitos do álbum):
 *   - a capa abre pela rolagem (primeiro trecho), não por tempo — e fecha ao subir;
 *   - sem snap: a rolagem nunca se move sozinha; o livro assenta onde a pessoa parou;
 *   - entradas de conteúdo reversíveis (voltam a tocar ao retornar);
 *   - sem teclas, swipe, abas, setas, índice clicável ou clique na capa: só a rolagem nativa folheia;
 *   - conteúdo do ministério (data/album.js) no lugar do conteúdo do template.
 */
(() => {
  'use strict';

  const root = document.querySelector('[data-album]');
  const cfg = window.NP_ALBUM;
  if (!root || !cfg) return;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const fmtData = iso => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? `${+m[3]} de ${MESES[+m[2] - 1]} de ${m[1]}` : '';
  };
  // gerador do template (blRng): texturas iguais a cada carga
  const rng = seed => {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const spreads = (cfg.aberturas || []).slice().sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  const N = spreads.length;
  if (N < 2) return;

  let D = { fotos: new Map(), videos: new Map(), marcos: new Map() };

  /* ---------------- conteúdo das páginas ---------------- */

  const photoBlock = (id, k, semData) => {
    const f = D.fotos.get(id);
    if (!f) return '';
    const data = semData ? '' : f.dataLabel || fmtData(f.data);
    const meta = [data, f.local].filter(Boolean).join(' · ');
    return `<figure class="al-photo al-in" style="--ar:${(f.width / f.height).toFixed(4)};--tilt:${k % 2 ? 1.1 : -0.9}deg">
      <button type="button" class="al-photo__btn" data-zoom="${esc(id)}" aria-label="Ampliar foto: ${esc(f.alt || f.evento)}">
        <img src="${esc(f.src)}" width="${f.width}" height="${f.height}" alt="${esc(f.alt || '')}" loading="lazy" decoding="async">
      </button>
      <figcaption><span class="al-cap">${esc(f.evento || '')}</span>${meta ? `<span class="al-meta">${esc(meta)}</span>` : ''}${f.legenda ? `<span class="al-leg">${esc(f.legenda)}</span>` : ''}</figcaption>
    </figure>`;
  };

  const storyBlock = iso => {
    const m = D.marcos.get(iso);
    if (!m) return '';
    return `<div class="al-story al-in"><p class="al-date">${esc(m.label)}</p><h3 class="al-h">${esc(m.title)}</h3><p class="al-txt">${esc(m.text)}</p></div>`;
  };

  const videoBlock = (id, k) => {
    const v = D.videos.get(id);
    if (!v) return '';
    const local = !!v.arquivo;
    const meta = [v.dataExibicao, v.local].filter(Boolean).join(' · ');
    const ar = v.capaLargura && v.capaAltura ? v.capaLargura / v.capaAltura : 9 / 16;
    const label = local ? `Assistir: ${v.titulo}` : `Assistir no Instagram: ${v.titulo}`;
    return `<figure class="al-photo al-video al-in" style="--ar:${ar.toFixed(4)};--tilt:${k % 2 ? 0.8 : -0.7}deg" data-video="${esc(id)}" data-kind="${local ? 'local' : 'reel'}">
      <div class="al-media">
        <img src="${esc(v.capa)}" width="${v.capaLargura || 900}" height="${v.capaAltura || 1600}" alt="" loading="lazy" decoding="async">
        <button type="button" class="al-play" aria-label="${esc(label)}"><span aria-hidden="true"></span></button>
      </div>
      <figcaption><span class="al-cap">${esc(v.titulo)}</span>${meta ? `<span class="al-meta">${esc(meta)}</span>` : ''}${!local && v.url ? `<a class="al-alt" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">Abrir no Instagram</a>` : ''}</figcaption>
    </figure>`;
  };

  const youtubeBlock = b => `<figure class="al-photo al-video al-in" style="--ar:1.7778;--tilt:-0.6deg" data-video="yt:${esc(b.id)}" data-kind="youtube" data-yt="${esc(b.id)}" data-title="${esc(b.titulo)}">
      <div class="al-media">
        <img src="${esc(b.poster)}" width="${b.posterLargura || 639}" height="${b.posterAltura || 637}" alt="" loading="lazy" decoding="async">
        <button type="button" class="al-play" aria-label="Assistir: ${esc(b.titulo)}"><span aria-hidden="true"></span></button>
      </div>
      <figcaption><span class="al-cap">${esc(b.titulo)}</span><a class="al-alt" href="${esc(b.link)}" target="_blank" rel="noopener noreferrer">Ver no YouTube</a></figcaption>
    </figure>`;

  const tocBlock = () => {
    const items = spreads.map((s, i) => s.titulo ? `<li><span>${esc(s.titulo)}</span><i>${i * 2}</i></li>` : '').join('');
    return items ? `<ol class="al-toc al-in" aria-label="Neste álbum">${items}</ol>` : '';
  };

  const blocksHTML = blocos => {
    let k = 0;
    return (blocos || []).map(b => {
      switch (b.tipo) {
        case 'marco': return storyBlock(b.data);
        case 'foto': return photoBlock(b.id, k++, b.semData);
        case 'video': return videoBlock(b.id, k++);
        case 'youtube': return youtubeBlock(b);
        case 'titulo': return `<div class="al-title al-in">${b.sobretitulo ? `<p class="al-kicker">${esc(b.sobretitulo)}</p>` : ''}<p class="al-display">${esc(b.texto)}</p></div>`;
        case 'sumario': return tocBlock();
        case 'nota': return `<p class="al-note al-in">${esc(b.texto)}</p>`;
        case 'texto': return `<p class="al-lead al-in">${esc(b.texto)}</p>`;
        case 'encerramento': {
          const e = window.NP_TL_END;
          return e ? `<p class="al-note al-in">${esc(e.title)}</p><p class="al-txt al-in">${esc(e.text)}</p>` : '';
        }
        case 'link': return `<a class="al-link al-in" href="${esc(b.href)}"${b.externo ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(b.texto)} <span aria-hidden="true">→</span></a>`;
        default: return '';
      }
    }).join('');
  };

  const guardHTML = () => `<div class="al-endpaper" aria-hidden="true"><span class="al-endmark"></span><span class="al-endname">${esc(cfg.marca || '')}</span></div>`;

  // uma página: lado 0 = esquerda, 1 = direita
  const page = (sp, side, back) => {
    const s = spreads[sp];
    const p = side ? s.direita : s.esquerda;
    const layout = (p && p.layout) || 'historia';
    const num = sp * 2 + side; // mesma numeração do fólio (pp. 2–3, 4–5…)
    const body = layout === 'guarda' ? guardHTML() : blocksHTML(p && p.blocos);
    const folio = layout === 'guarda' || layout === 'rosto' ? '' : `<span class="al-folio-n" aria-hidden="true">${num}</span>`;
    return `<div class="al-face al-page al-p-${esc(layout)}${back ? ' al-back' : ''} al-side-${side}" data-sp="${sp}" data-side="${side}">
      <div class="al-fx al-grain"></div>
      <div class="al-sheet al-l-${esc(layout)}">${body}</div>
      ${folio}
      <div class="al-fx al-gutter-${side ? 'r' : 'l'}"></div>
      <div class="al-fx al-light"></div>
      <div class="al-fx al-age"></div>
      <div class="al-fx al-shade"></div>
    </div>`;
  };

  const coverHTML = () => `<div class="al-face al-cover">
      <div class="al-fx al-leather"></div>
      <div class="al-fx al-cover-spine"></div>
      <div class="al-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="al-cover-c">
        <div class="al-emboss"><div class="al-foil al-foil-logo" role="img" aria-label="${esc(cfg.marca || '')}"></div></div>
        <div class="al-cover-rule" aria-hidden="true"><span></span></div>
        <p class="al-cover-sub">${esc(cfg.titulo || '')}</p>
      </div>
      <div class="al-fx al-cover-gloss"></div>
      <div class="al-fx al-shade"></div>
    </div>
    <div class="al-cover-edge" aria-hidden="true"></div><div class="al-cover-edge-b" aria-hidden="true"></div>`;

  /* ---------------- texturas (geradas uma vez, como no template) ---------------- */

  const makeTex = (n, paint) => new Promise(res => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const ctx = c.getContext('2d');
    if (!ctx) return res('');
    paint(ctx, rng(n));
    if (c.toBlob) c.toBlob(b => res(b ? 'url(' + URL.createObjectURL(b) + ')' : ''), 'image/png');
    else res('url(' + c.toDataURL('image/png') + ')');
  });

  // papel: o mesmo desenho do template (grão + fibras + manchas suaves)
  const paperTex = () => makeTex(240, (ctx, r) => {
    const img = ctx.createImageData(240, 240);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 120 + r() * 120;
      img.data[i] = v; img.data[i + 1] = v * 0.92; img.data[i + 2] = v * 0.8;
      img.data[i + 3] = r() < 0.5 ? 26 : 10;
    }
    ctx.putImageData(img, 0, 0);
    for (let i = 0; i < 90; i++) {
      const x = r() * 240, y = r() * 240, a = r() * Math.PI, l = 4 + r() * 16;
      ctx.strokeStyle = 'rgba(110,80,40,' + (0.05 + r() * 0.12) + ')';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 2, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * 240, y = r() * 240;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 6 + r() * 26);
      g.addColorStop(0, 'rgba(140,100,50,0.07)');
      g.addColorStop(1, 'rgba(140,100,50,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 240, 240);
    }
  });

  // couro granulado (no lugar do tecido do template): poros, granulado e vincos, sem emendas
  const leatherTex = () => makeTex(512, (ctx, r) => {
    const n = 512;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, n, n);
    const blot = (x, y, rx, ry, a, fill) => {
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
        const px = x + dx, py = y + dy;
        if (px < -12 || px > n + 12 || py < -12 || py > n + 12) continue;
        ctx.beginPath(); ctx.ellipse(px, py, rx, ry, a, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
      }
    };
    // granulado (pebble grain): células escuras com borda clara
    for (let i = 0; i < 7000; i++) {
      const x = r() * n, y = r() * n, rad = 1.4 + r() * 3.2, a = r() * Math.PI;
      blot(x, y + 0.7, rad, rad * (0.6 + r() * 0.3), a, 'rgba(255,255,255,' + (0.05 + r() * 0.07) + ')');
      blot(x, y, rad, rad * (0.6 + r() * 0.3), a, 'rgba(0,0,0,' + (0.08 + r() * 0.12) + ')');
    }
    // vincos finos
    ctx.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      let x = r() * n, y = r() * n;
      const a0 = r() * Math.PI * 2;
      ctx.strokeStyle = 'rgba(0,0,0,' + (0.10 + r() * 0.12) + ')';
      ctx.lineWidth = 0.5 + r() * 0.6;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += Math.cos(a0 + (r() - 0.5)) * 6; y += Math.sin(a0 + (r() - 0.5)) * 6; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // ruído fino
    const img = ctx.getImageData(0, 0, n, n);
    for (let i = 0; i < img.data.length; i += 4) {
      const d = (r() - 0.5) * 22;
      img.data[i] += d; img.data[i + 1] += d; img.data[i + 2] += d;
    }
    ctx.putImageData(img, 0, 0);
  });

  /* ---------------- estado e montagem ---------------- */

  let single = null;           // modo de uma página (celular)
  let reduced = mqReduce.matches;
  let turns = 0;
  let leaves = [];
  let els = {};
  let st = null, tw = null;
  const state = { d: 0, idx: -1, c: 0, t: 0 };
  const H_UNITS = () => {
    const r = cfg.rolagem || {};
    return { capa: r.capa || 0.9, per: single ? (r.pagina || 0.62) : (r.livro || 0.85) };
  };

  root.innerHTML = `
    <div class="al-scroller">
      <div class="al-stage" role="region" aria-roledescription="livro" aria-label="${esc(cfg.titulo)}: álbum de fotos e vídeos. Role a página para folhear.">
        <div class="al-bar al-top" aria-hidden="true"><span class="al-mark"><b>${esc(cfg.marca || '')}</b><i>${esc(cfg.titulo || '')}</i></span></div>
        <div class="al-3d"><div class="al-book"></div></div>
        <div class="al-bar al-bottom"><span class="al-hint" aria-hidden="true">Role para folhear</span><span class="al-folio" aria-live="polite"></span></div>
        <div class="al-progress" aria-hidden="true"></div>
      </div>
    </div>`;
  const scroller = root.querySelector('.al-scroller');
  const stage = root.querySelector('.al-stage');
  const book = root.querySelector('.al-book');
  const folio = root.querySelector('.al-folio');

  const build = () => {
    const parts = [];
    leaves = [];
    parts.push('<div class="al-boards"></div><div class="al-ribbon" aria-hidden="true"></div><div class="al-under al-under-l"></div><div class="al-under al-under-r"></div>');
    parts.push(`<div class="al-leaf al-base" style="z-index:1">${page(N - 1, 1)}</div>`);
    // folhas: no livro aberto, uma por virada (frente: direita da abertura i; verso: esquerda da i + 1);
    // no celular, uma por página, só frente
    if (single) for (let p = 0; p < N * 2 - 1; p++) parts.push(`<div class="al-leaf">${page(Math.floor(p / 2), p % 2)}</div>`);
    else for (let i = 0; i < N - 1; i++) parts.push(`<div class="al-leaf">${page(i, 1)}${page(i + 1, 0, true)}</div>`);
    parts.push(`<div class="al-leaf al-cover-leaf" style="z-index:1000">${coverHTML()}${single ? '' : page(0, 0, true)}</div>`);
    book.innerHTML = parts.join('');
    leaves = Array.from(book.querySelectorAll('.al-leaf:not(.al-base):not(.al-cover-leaf)'));
    els = { base: book.querySelector('.al-base'), cover: book.querySelector('.al-cover-leaf') };
    turns = leaves.length;
    root.classList.toggle('al-single', single);
    state.idx = -1;
  };

  // ---- medir o estágio e dimensionar o livro (measure() do template)
  const measure = () => {
    const W = stage.clientWidth, H = stage.clientHeight;
    if (!W || !H) return false;
    const one = W < 760 || W / H < 0.95;
    const top = 56, bot = 52;
    const availW = W - (one ? 20 : 64);
    const availH = H - top - bot - (one ? 14 : 28);
    let w, h;
    if (one) {
      w = Math.max(240, Math.min(availW, availH * 0.7));
      h = Math.max(320, Math.min(availH, w / 0.48));
    } else {
      w = Math.max(300, Math.min(availW, availH * 1.414));
      h = w / 1.414;
    }
    const changed = one !== single;
    single = one;
    if (changed) build();
    const u = one ? ((w * 2) / 100) * 1.32 : w / 100;
    Object.assign(book.style, { left: (W - w) / 2 + 'px', top: top + (availH - h) / 2 + (one ? 7 : 14) + 'px', width: w + 'px', height: h + 'px' });
    root.style.setProperty('--u', u.toFixed(3) + 'px');
    const { capa, per } = H_UNITS();
    scroller.style.height = Math.round(H * (1 + capa + turns * per)) + 'px';
    return changed;
  };

  // ---- aplica uma posição da rolagem ao livro (apply() do template, com a capa no primeiro trecho)
  const apply = () => {
    const s = state;
    const { capa, per } = H_UNITS();
    // d = alturas de tela percorridas desde o início do álbum
    const cRaw = clamp(s.d / capa, 0, 1);
    const raw = clamp((s.d - capa) / per, 0, turns);
    const c = reduced ? (cRaw >= 0.5 ? 1 : 0) : cRaw;
    const t = reduced ? Math.round(raw) : raw;
    s.c = c; s.t = t;
    for (let i = 0; i < leaves.length; i++) {
      const el = leaves[i];
      // easing do template: a folha descola devagar e assenta, sem bater
      const p = 0.5 - 0.5 * Math.cos(clamp(t - i, 0, 1) * Math.PI);
      const lift = Math.sin(p * Math.PI);
      el.style.transform = 'rotateY(' + (-180 * p).toFixed(3) + 'deg)';
      el.style.zIndex = String(p > 0 && p < 1 ? 900 : p >= 1 ? 100 + i : 600 - i);
      el.style.visibility = Math.abs(t - i - 0.5) < 2 ? 'visible' : 'hidden';
      el.style.setProperty('--lift', lift.toFixed(3));
      const shades = el.querySelectorAll(':scope > .al-face > .al-shade');
      if (shades[0]) shades[0].style.opacity = (p * 0.9).toFixed(3);
      if (shades[1]) shades[1].style.opacity = ((1 - p) * 0.9).toFixed(3);
    }
    if (els.base) els.base.style.visibility = t > leaves.length - 2.2 ? 'visible' : 'hidden';
    const cover = els.cover;
    if (cover) {
      cover.style.transform = 'rotateY(' + (-180 * c).toFixed(3) + 'deg)';
      cover.style.zIndex = String(c > 0 && c < 1 ? 950 : c >= 1 ? 50 : 1000);
      cover.style.setProperty('--lift', Math.sin(c * Math.PI).toFixed(3));
      cover.style.visibility = single && c >= 1 ? 'hidden' : t < 1.6 ? 'visible' : 'hidden';
      const sh = cover.querySelectorAll(':scope > .al-face > .al-shade');
      if (sh[0]) sh[0].style.opacity = (c * 0.9).toFixed(3);
      if (sh[1]) sh[1].style.opacity = ((1 - c) * 0.9).toFixed(3);
    }
    book.style.transform = 'translateX(' + (single ? 0 : -25 * (1 - c)).toFixed(3) + '%) rotateX(' + (reduced ? 0 : 10 * (1 - c)).toFixed(3) + 'deg)';
    root.style.setProperty('--open', c.toFixed(3));
    stage.style.setProperty('--prog', String(clamp(s.d / (capa + turns * per), 0, 1)));
    // a abertura "chega" quando a folha quase assentou (critério do template); antes da capa abrir, nada chegou
    // chega na metade da virada (como descreve o README do template), com histerese pelo sentido da rolagem
    let i = t >= s.idx ? Math.floor(t + 0.5) : Math.ceil(t - 0.5);
    if (c <= 0.55) i = -1;
    if (i !== s.idx) { s.idx = i; arrive(i); }
  };

  /* ---------------- chegada de uma abertura: entradas reversíveis, fólio, pausa dos vídeos ---------------- */

  const facesOf = i => {
    if (i < 0) return [];
    if (single) return Array.from(book.querySelectorAll(`.al-page[data-sp="${Math.floor(i / 2)}"][data-side="${i % 2}"]`));
    return Array.from(book.querySelectorAll(`.al-page[data-sp="${i}"]`));
  };
  const near = (face, i) => {
    const sp = +face.dataset.sp, side = +face.dataset.side;
    const k = single ? sp * 2 + side : sp;
    return i >= 0 && Math.abs(k - i) <= 1;
  };
  // pré-carrega as imagens das páginas vizinhas, para nenhuma foto aparecer em branco durante a virada
  const preload = i => {
    book.querySelectorAll('.al-page').forEach(f => {
      const sp = +f.dataset.sp, side = +f.dataset.side;
      const k = single ? sp * 2 + side : sp;
      if (Math.abs(k - Math.max(i, 0)) <= 2) f.querySelectorAll('img[loading="lazy"]').forEach(im => { im.loading = 'eager'; });
    });
  };
  const arrive = i => {
    preload(i);
    const on = new Set(facesOf(i));
    book.querySelectorAll('.al-page').forEach(f => {
      if (on.has(f)) f.classList.add('is-in');
      // só zera o que já saiu de vista; assim, voltar a rolagem toca a entrada de novo
      else if (!near(f, i)) f.classList.remove('is-in');
    });
    if (i < 0) folio.textContent = '';
    else if (single) folio.textContent = i <= 1 ? 'Abertura' : 'p. ' + i;
    else folio.textContent = i === 0 ? 'Abertura' : 'pp. ' + (i * 2) + '–' + (i * 2 + 1);
    Players.pauseExcept(on);
  };

  /* ---------------- vídeos: só com clique, um por vez, pausa automática ---------------- */

  const Players = (() => {
    const active = new Set();   // figures com player montado
    const pauseFig = fig => {
      const v = fig.querySelector('video');
      if (v && !v.paused) v.pause();
      const f = fig.querySelector('iframe');
      if (f && f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }), '*');
    };
    const pauseAll = except => active.forEach(fig => { if (fig !== except) pauseFig(fig); });
    const pauseExcept = faces => active.forEach(fig => { if (!faces || !faces.has(fig.closest('.al-page'))) pauseFig(fig); });
    const mount = (fig, btn) => {
      const kind = fig.dataset.kind;
      const id = fig.dataset.video;
      if (kind === 'reel') {
        pauseAll();
        if (!(window.NP_openReel && window.NP_openReel(id, btn))) {
          const a = fig.querySelector('.al-alt');
          if (a) window.open(a.href, '_blank', 'noopener');
        }
        return;
      }
      const media = fig.querySelector('.al-media');
      pauseAll(fig);
      if (kind === 'local') {
        let v = media.querySelector('video');
        if (!v) {
          const src = D.videos.get(id);
          v = document.createElement('video');
          v.controls = true; v.playsInline = true; v.preload = 'metadata';
          v.poster = src.capa || '';
          v.setAttribute('aria-label', src.titulo);
          v.src = src.arquivo;
          v.addEventListener('play', () => pauseAll(fig));
          media.appendChild(v);
        }
        fig.classList.add('is-playing');
        active.add(fig);
        const p = v.play();
        if (p && p.catch) p.catch(() => {});
        v.focus({ preventScroll: true });
        return;
      }
      if (kind === 'youtube') {
        let f = media.querySelector('iframe');
        if (!f) {
          f = document.createElement('iframe');
          f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(fig.dataset.yt) + '?rel=0&autoplay=1&playsinline=1&enablejsapi=1';
          f.title = fig.dataset.title || 'Vídeo';
          f.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen');
          f.setAttribute('allowfullscreen', '');
          media.appendChild(f);
        } else {
          f.contentWindow && f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: '' }), '*');
        }
        fig.classList.add('is-playing');
        active.add(fig);
      }
    };
    return { mount, pauseAll, pauseExcept };
  })();

  root.addEventListener('click', e => {
    const play = e.target.closest('.al-play');
    if (play) { const fig = play.closest('[data-video]'); if (fig) Players.mount(fig, play); return; }
    const z = e.target.closest('[data-zoom]');
    if (z) Zoom.open(z.dataset.zoom, z);
  });
  // vídeo ou página fora da tela: pausa
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { if (!en.isIntersecting) Players.pauseAll(); }, { threshold: 0 }).observe(stage);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) Players.pauseAll(); });

  /* ---------------- ampliar foto (diálogo simples, acessível) ---------------- */

  const Zoom = (() => {
    let dlg = null, img, cap, origin = null;
    const close = () => {
      if (!dlg || dlg.hidden) return;
      dlg.hidden = true;
      document.removeEventListener('keydown', onKey, true);
      if (origin && origin.isConnected) origin.focus({ preventScroll: true });
    };
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') { e.preventDefault(); dlg.querySelector('.al-zoom__close').focus(); }
    };
    const open = (id, from) => {
      const f = D.fotos.get(id);
      if (!f) return;
      if (!dlg) {
        dlg = document.createElement('div');
        dlg.className = 'al-zoom';
        dlg.setAttribute('role', 'dialog');
        dlg.setAttribute('aria-modal', 'true');
        dlg.setAttribute('aria-label', 'Foto ampliada');
        dlg.innerHTML = '<button type="button" class="al-zoom__close" aria-label="Fechar">×</button><figure><img alt=""><figcaption></figcaption></figure>';
        document.body.appendChild(dlg);
        img = dlg.querySelector('img'); cap = dlg.querySelector('figcaption');
        dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.al-zoom__close')) close(); });
      }
      origin = from;
      img.src = f.src; img.alt = f.alt || '';
      cap.textContent = [f.evento, f.dataLabel || fmtData(f.data), f.local].filter(Boolean).join(' · ');
      dlg.hidden = false;
      document.addEventListener('keydown', onKey, true);
      dlg.querySelector('.al-zoom__close').focus({ preventScroll: true });
    };
    return { open };
  })();

  /* ---------------- rolagem → livro (ScrollTrigger com scrub, sem snap) ---------------- */

  const naturalTop = el => (window.NP_naturalTop ? window.NP_naturalTop(el) : el.getBoundingClientRect().top + window.scrollY);
  const span = () => {
    const { capa, per } = H_UNITS();
    return capa + turns * per;
  };

  const bind = () => {
    if (tw) { tw.scrollTrigger && tw.scrollTrigger.kill(); tw.kill(); tw = null; }
    if (!gsap || !ScrollTrigger) {
      // sem GSAP: a mesma conta, direto do scroll nativo (sem suavização)
      const H = () => stage.clientHeight || window.innerHeight;
      const onScroll = () => {
        const y = window.scrollY - naturalTop(scroller);
        state.d = clamp(y / H(), 0, span());
        apply();
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
      return;
    }
    tw = gsap.to(state, {
      d: span(),
      ease: 'none',
      onUpdate: apply,
      scrollTrigger: {
        trigger: scroller,
        // posição "natural" (a seção é sticky no empilhamento do site): conta independente do que está grudado
        start: () => naturalTop(scroller),
        end: () => naturalTop(scroller) + scroller.offsetHeight - stage.offsetHeight,
        scrub: reduced ? true : 0.9,
        invalidateOnRefresh: true
      }
    });
    st = tw.scrollTrigger;
  };

  // luz que segue o ponteiro (template); não folheia nada
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    stage.addEventListener('pointermove', e => {
      if (reduced) return;
      const r = stage.getBoundingClientRect();
      root.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      root.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
  }

  const relayout = () => {
    const changed = measure();
    if (changed) bind();
    if (ScrollTrigger) ScrollTrigger.refresh();
    apply();
  };

  const init = data => {
    D = data;
    if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
    measure();
    bind();
    apply();
    root.classList.add('is-ready');
    let raf = 0;
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(relayout); };
    if ('ResizeObserver' in window) {
      new ResizeObserver(later).observe(stage);
      // outras seções (agenda, galeria) mudam de altura ao carregar: recalcula as posições
      const main = document.querySelector('main');
      if (main) new ResizeObserver(later).observe(main);
    }
    window.addEventListener('load', later);
    const onMq = () => { reduced = mqReduce.matches; bind(); apply(); };
    mqReduce.addEventListener ? mqReduce.addEventListener('change', onMq) : mqReduce.addListener(onMq);
    paperTex().then(u => u && root.style.setProperty('--al-grain', u));
    leatherTex().then(u => u && root.style.setProperty('--al-leather-tex', u));
  };

  const getJSON = url => fetch(url, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  Promise.all([getJSON('data/gallery.json'), getJSON('data/videos.json')]).then(([g, v]) => {
    init({
      fotos: new Map(((g && g.itens) || []).map(i => [i.id, i])),
      videos: new Map(((v && v.itens) || []).map(i => [i.id, i])),
      marcos: new Map((window.NP_MILESTONES || []).map(m => [m.date, m]))
    });
  });
})();
