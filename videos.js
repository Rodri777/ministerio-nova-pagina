/* Vídeos (#videos): cards dos Reels a partir de data/videos.json (curados) e dos reels/vídeos de
   data/instagram.json (rotina semanal), mais o lightbox com o player oficial.
   Reels vindos do Instagram abrem o embed oficial no painel compartilhado (instagram-embed.js).
   Nenhum script ou iframe do Instagram é carregado até o visitante abrir um Reel. Nenhum vídeo é hospedado. */
(function () {
  'use strict';

  // sem #video-side (seção virou o álbum), o lightbox continua disponível via window.NP_openReel
  const side = document.getElementById('video-side');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TIMEOUT = 10000;
  const MAX_CARDS = 6;
  const MES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const igCodigo = u => { const m = /instagram\.com\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)/.exec(u || ''); return m ? m[1] : null; };
  // título limpo a partir da legenda: primeira frase ou corte numa palavra inteira
  const tituloDe = (txt, max = 60) => {
    let t = String(txt || '').replace(/\s+/g, ' ').trim();
    const frase = /^(.{12,}?[.!?])(\s|$)/.exec(t);
    if (frase && frase[1].length <= max) return frase[1].replace(/[.]$/, '');
    if (t.length <= max) return t;
    t = t.slice(0, max - 1);
    const sp = t.lastIndexOf(' ');
    return (sp > max * 0.5 ? t.slice(0, sp) : t).replace(/[\s.,;:!?—–-]+$/, '') + '…';
  };
  // chave de ordenação: data ISO; nos curados sem data, o mês de "dataExibicao" (ex.: "DEZ 2025")
  const chaveData = v => {
    if (v.data) return String(v.data);
    const m = /^([A-Z]{3})\s+(\d{4})$/.exec(String(v.dataExibicao || '').trim().toUpperCase());
    return m && MES.includes(m[1]) ? `${m[2]}-${String(MES.indexOf(m[1]) + 1).padStart(2, '0')}` : '';
  };

  let list = [];
  let cur = 0;
  let origin = null;
  let lb = null, frameEl, coverEl, loadEl, errEl, eyebrowEl, titleEl, metaEl, linkEl, altEl, prevEl, nextEl, closeEl;
  let timer = null;

  /* ---------- cards ---------- */
  function eyebrowOf(v) {
    return [v.dataExibicao, v.tipo].filter(Boolean).join(' · ').toUpperCase();
  }
  function metaOf(v) {
    return [v.evento, v.local].filter(Boolean).join(' · ');
  }
  const NS = 'http://www.w3.org/2000/svg';
  function svgIcone(viewBox, filho) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    if (viewBox) svg.setAttribute('viewBox', viewBox);
    svg.append(filho);
    return svg;
  }
  function card(v, i) {
    const art = el('article', 'reel');
    art.style.setProperty('--i', i);
    const btn = el('button', 'reel__btn');
    btn.type = 'button';
    btn.dataset.i = i;
    btn.setAttribute('aria-label', `Assistir ${v.titulo} no Instagram`);
    const media = el('span', 'reel__media');
    const img = document.createElement('img');
    img.src = v.capa;
    if (Number(v.capaLargura)) img.width = Number(v.capaLargura);
    if (Number(v.capaAltura)) img.height = Number(v.capaAltura);
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    media.append(img);
    const use = document.createElementNS(NS, 'use');
    use.setAttribute('href', '#i-instagram');
    const selo = el('span', 'reel__badge');
    selo.append(svgIcone(null, use), v.ig && v.igTipo === 'video' ? 'VÍDEO' : 'REELS');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', 'M4 2.2v9.6L12 7z');
    path.setAttribute('fill', 'currentColor');
    const play = el('span', 'reel__play');
    play.setAttribute('aria-hidden', 'true');
    play.append(svgIcone('0 0 14 14', path));
    btn.append(media, selo, play);
    const corpo = el('div', 'reel__body');
    const titulo = el('h3', 'reel__title', v.titulo);
    titulo.title = v.titulo;
    corpo.append(el('p', 'reel__eyebrow', eyebrowOf(v)), titulo, el('p', 'reel__meta', metaOf(v)));
    if (v.descricao) corpo.append(el('p', 'reel__desc', v.descricao));
    art.append(btn, corpo);
    return art;
  }

  const CHEV_L = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CHEV_R = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const pad2 = n => String(n).padStart(2, '0');
  function navHTML(n) {
    return `<nav class="reel-nav" aria-label="Navegar pelos vídeos">
  <button type="button" class="reel-nav__btn" data-dir="-1" aria-label="Vídeos anteriores">${CHEV_L}</button>
  <span class="reel-nav__count" aria-live="polite">01 / ${pad2(n)}</span>
  <button type="button" class="reel-nav__btn" data-dir="1" aria-label="Próximos vídeos">${CHEV_R}</button>
</nav>`;
  }

  // Trilho com rolagem: setas avançam um card por vez; o contador mostra o primeiro visível.
  function setupRail() {
    const rail = side.querySelector('.video-rail');
    const nav = side.querySelector('.reel-nav');
    if (!rail || !nav) return;
    const prev = nav.querySelector('[data-dir="-1"]');
    const next = nav.querySelector('[data-dir="1"]');
    const count = nav.querySelector('.reel-nav__count');
    const step = () => {
      const c = rail.querySelector('.reel');
      if (!c) return 0;
      const gap = parseFloat(getComputedStyle(rail).columnGap) || 20;
      return c.getBoundingClientRect().width + gap;
    };
    const update = () => {
      const max = rail.scrollWidth - rail.clientWidth - 2;
      prev.disabled = rail.scrollLeft <= 2;
      next.disabled = rail.scrollLeft >= max;
      const s = step() || 1;
      const total = rail.querySelectorAll('.reel').length;
      const idx = Math.min(total, Math.round(rail.scrollLeft / s) + 1);
      count.textContent = `${pad2(idx)} / ${pad2(total)}`;
    };
    const go = dir => rail.scrollBy({ left: dir * step(), behavior: reduce ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    rail.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(rail);
    requestAnimationFrame(update);
    update();
  }

  /* reels e vídeos do Instagram no formato dos itens curados; fotos e carrosséis ficam na Galeria */
  function doInstagram(ig, curados) {
    const vistos = new Set(curados.map(v => igCodigo(v.url) || v.codigo).filter(Boolean));
    return ((ig && ig.posts) || [])
      .filter(p => p && (p.tipo === 'reel' || p.tipo === 'video') && p.capa && p.permalink)
      .filter(p => { const c = igCodigo(p.permalink); if (!c || vistos.has(c)) return false; vistos.add(c); return true; })
      .map(p => {
        const m = /^(\d{4})-(\d{2})/.exec(p.data || '');
        return {
          id: 'ig-' + p.id, ig: true, igTipo: p.tipo, plataforma: 'instagram', url: p.permalink,
          titulo: tituloDe(p.legenda) || (p.tipo === 'reel' ? 'Reel no Instagram' : 'Vídeo no Instagram'),
          dataExibicao: m ? `${MES[+m[2] - 1]} ${m[1]}` : null, data: p.data,
          tipo: p.tipo === 'reel' ? 'Reels' : 'Vídeo', evento: null, local: null, descricao: null,
          capa: p.capa, capaLargura: p.largura, capaAltura: p.altura
        };
      });
  }

  function render(items, ig) {
    const curados = items.filter(v => v && ((typeof v.codigo === 'string' && v.codigo.trim()) || (typeof v.arquivo === 'string' && v.arquivo.trim())));
    // curados e Instagram juntos, do mais recente para o mais antigo (sem data vão para o fim, na ordem do arquivo)
    list = curados.concat(doInstagram(ig, curados))
      .map((v, k) => ({ v, k, d: chaveData(v) }))
      .sort((a, b) => (a.d && b.d ? b.d.localeCompare(a.d) : a.d ? -1 : b.d ? 1 : 0) || a.k - b.k)
      .map(x => x.v);
    if (!side) return;
    // a fileira mostra até 6; a lista completa continua disponível para o álbum (NP_openReel) e o lightbox
    const visiveis = list.slice(0, MAX_CARDS);
    side.dataset.count = String(visiveis.length);
    if (visiveis.length > 2) side.setAttribute('data-scroll', ''); else side.removeAttribute('data-scroll');
    const rail = el('div', 'video-rail');
    rail.tabIndex = -1;
    rail.append(...visiveis.map(card));
    side.replaceChildren(rail);
    if (visiveis.length > 2) side.insertAdjacentHTML('beforeend', navHTML(visiveis.length));
    const perfil = window.NP_SITE && window.NP_SITE.social && window.NP_SITE.social.instagram;
    if (perfil && /^https:\/\//.test(perfil)) {
      const mais = el('a', 'link-line video-side__more', 'Ver no Instagram →');
      mais.href = perfil; mais.target = '_blank'; mais.rel = 'noopener noreferrer';
      side.append(mais);
    }
    if (visiveis.length > 2) setupRail();
    if (!reduce) observe();
    else side.classList.add('is-in');
  }

  function observe() {
    if (!('IntersectionObserver' in window)) { side.classList.add('is-in'); return; }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { side.classList.add('is-in'); io.disconnect(); }
    }, { threshold: 0.2 });
    io.observe(side);
  }

  if (side) side.addEventListener('click', e => {
    const b = e.target.closest('.reel__btn');
    if (!b) return;
    abrir(Number(b.dataset.i), b);
  });

  /* item do Instagram: painel com o embed oficial; curados: lightbox com o player */
  function abrir(i, from) {
    const v = list[i];
    if (!v) return;
    if (v.ig) {
      const ok = window.NP_igPanel && window.NP_igPanel.open({ permalink: v.url, titulo: v.titulo, sobretitulo: eyebrowOf(v) }, from);
      if (!ok) window.open(v.url, '_blank', 'noopener');
      return;
    }
    openLb(i, from);
  }

  /* ---------- lightbox ---------- */
  function buildLb() {
    lb = document.createElement('div');
    lb.className = 'vb';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Reel do Instagram');
    lb.innerHTML = `
      <div class="vb__bg" data-close></div>
      <button type="button" class="vb__close">Fechar</button>
      <button type="button" class="vb__nav vb__prev" aria-label="Reel anterior">&larr;</button>
      <button type="button" class="vb__nav vb__next" aria-label="Próximo Reel">&rarr;</button>
      <div class="vb__panel">
        <div class="vb__frame">
          <img class="vb__cover" alt="" aria-hidden="true">
          <div class="vb__load" aria-hidden="true"></div>
          <div class="vb__err" hidden>
            <p>Não foi possível carregar o vídeo aqui.</p>
            <a class="vb__alt" target="_blank" rel="noopener noreferrer">Assistir no Instagram &#8599;</a>
          </div>
        </div>
        <div class="vb__info">
          <p class="reel__eyebrow vb__eyebrow"></p>
          <h3 class="vb__title"></h3>
          <p class="reel__meta vb__meta"></p>
          <a class="vb__link" target="_blank" rel="noopener noreferrer">Abrir no Instagram &#8599;</a>
        </div>
      </div>`;
    document.body.appendChild(lb);
    frameEl = lb.querySelector('.vb__frame');
    coverEl = lb.querySelector('.vb__cover');
    loadEl = lb.querySelector('.vb__load');
    errEl = lb.querySelector('.vb__err');
    eyebrowEl = lb.querySelector('.vb__eyebrow');
    titleEl = lb.querySelector('.vb__title');
    metaEl = lb.querySelector('.vb__meta');
    linkEl = lb.querySelector('.vb__link');
    altEl = lb.querySelector('.vb__alt');
    prevEl = lb.querySelector('.vb__prev');
    nextEl = lb.querySelector('.vb__next');
    closeEl = lb.querySelector('.vb__close');

    lb.addEventListener('click', e => {
      if (e.target.closest('[data-close]') || e.target.closest('.vb__close')) close();
    });
    prevEl.addEventListener('click', () => step(-1));
    nextEl.addEventListener('click', () => step(1));
    lb.addEventListener('keydown', onKey);
    window.addEventListener('resize', () => { if (!lb.hidden) sizeFrame(cur); });
  }

  // Largura do player: até 400px; altura = largura × 16/9 + 160px (moldura), até 90vh.
  function sizeFrame(i) {
    const vw = window.innerWidth, vh = window.innerHeight;
    const desktop = vw >= 900;
    const v = list[i == null ? cur : i] || {};
    const local = !!v.arquivo;
    const ratio = local && v.capaLargura && v.capaAltura ? v.capaAltura / v.capaLargura : 16 / 9;
    const extra = local ? 0 : 160;
    let w = Math.min(400, vw * 0.92 - (desktop ? 312 : 0));
    if (w * ratio + extra > vh * 0.9) w = (vh * 0.9 - extra) / ratio;
    w = Math.max(200, Math.round(w));
    const h = Math.round(w * ratio + extra);
    lb.style.setProperty('--fw', w + 'px');
    lb.style.setProperty('--fh', h + 'px');
  }

  function clearFrame() {
    clearTimeout(timer);
    timer = null;
    frameEl.querySelectorAll('video').forEach(n => { n.pause(); n.removeAttribute('src'); n.load(); n.remove(); });
    frameEl.querySelectorAll('iframe').forEach(n => n.remove());
  }

  function showItem(i) {
    const v = list[i];
    clearFrame();
    cur = i;
    coverEl.src = v.capa;
    coverEl.alt = '';
    eyebrowEl.textContent = eyebrowOf(v);
    titleEl.textContent = v.titulo;
    metaEl.textContent = metaOf(v);
    linkEl.href = v.url || v.arquivo || '#';
    altEl.href = v.url || v.arquivo || '#';
    errEl.hidden = true;
    loadEl.hidden = false;
    prevEl.hidden = nextEl.hidden = list.filter(x => !x.ig).length < 2;

    if (v.arquivo) {
      const vid = document.createElement('video');
      vid.controls = true; vid.playsInline = true; vid.preload = 'metadata';
      vid.poster = v.capa || '';
      vid.setAttribute('aria-label', v.titulo);
      vid.style.cssText = 'width:100%;height:100%;position:relative;z-index:1;background:#0a0806;display:block';
      const done = () => { clearTimeout(timer); timer = null; loadEl.hidden = true; };
      vid.addEventListener('loadeddata', done);
      vid.addEventListener('error', () => { clearTimeout(timer); timer = null; vid.remove(); loadEl.hidden = true; errEl.hidden = false; });
      vid.src = v.arquivo;
      frameEl.appendChild(vid);
      timer = setTimeout(() => { vid.remove(); loadEl.hidden = true; errEl.hidden = false; timer = null; }, TIMEOUT);
      return;
    }
    const f = document.createElement('iframe');
    f.src = 'https://www.instagram.com/reel/' + encodeURIComponent(v.codigo) + '/embed';
    f.title = v.titulo + ' no Instagram';
    f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; clipboard-write');
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('scrolling', 'no');
    f.style.cssText = 'border:0;width:100%;height:100%;position:relative;z-index:1;background:transparent';
    f.addEventListener('load', () => {
      if (!f.isConnected) return;
      clearTimeout(timer); timer = null;
      loadEl.hidden = true;
    });
    frameEl.appendChild(f);
    timer = setTimeout(() => {
      f.remove();
      loadEl.hidden = true;
      errEl.hidden = false;
      timer = null;
    }, TIMEOUT);
  }

  function openLb(i, from) {
    if (!lb) buildLb();
    origin = from || null;
    lb.hidden = false;
    sizeFrame(i);
    showItem(i);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => lb.classList.add('is-on'));
    closeEl.focus();
  }

  function close() {
    if (!lb || lb.hidden) return;
    clearFrame();
    lb.classList.remove('is-on');
    document.body.style.overflow = '';
    const done = () => { lb.hidden = true; };
    if (reduce) done(); else setTimeout(done, 200);
    if (origin && origin.isConnected) origin.focus();
    origin = null;
  }

  function step(d) {
    const n = list.length;
    if (n < 2) return;
    let i = cur;
    for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!list[i].ig) break; }
    if (i !== cur && !list[i].ig) showItem(i);
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); return; }
    if (e.key === 'Tab') {
      const f = Array.from(lb.querySelectorAll('button, a[href]')).filter(n => !n.hidden && n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !lb.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  /* ---------- carga ---------- */
  // instagram.json é opcional: se faltar ou falhar, a seção segue só com os curados
  const instagram = fetch('data/instagram.json', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
  fetch('data/videos.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(json => instagram.then(ig => render(json.itens || [], ig)))
    .catch(() => { if (side) side.hidden = true; });

  /* abre um vídeo pelo id (usado pelo álbum); from = elemento que recebe o foco ao fechar */
  window.NP_openReel = (id, from) => {
    const i = list.findIndex(v => v.id === id);
    if (i < 0) return false;
    abrir(i, from);
    return true;
  };
})();
