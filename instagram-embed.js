/* Painel com o embed oficial do Instagram, usado pela Galeria (fotos e carrosséis) e pelos Vídeos (reels).
 *
 *   window.NP_igPanel.open({ permalink, titulo, sobretitulo }, elementoDeOrigem)
 *
 * - O script https://www.instagram.com/embed.js só é carregado no primeiro clique (desempenho e privacidade).
 * - Todo texto vindo do Instagram entra com textContent. Nada de innerHTML com dados.
 * - Esc fecha; o foco fica preso no painel e volta ao elemento de origem ao fechar.
 * - Se o embed não carregar, o painel mostra o link "Ver no Instagram".
 */
(function () {
  'use strict';

  const EMBED_JS = 'https://www.instagram.com/embed.js';
  const TIMEOUT = 12000;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const valido = u => typeof u === 'string' && /^https:\/\/(www\.)?instagram\.com\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(u);

  let painel = null, corpo, titulo, sobretitulo, link, pe, fechar, carregando, erro, linkErro;
  // avisa quem estiver ouvindo (ex.: a galeria pausa o carrossel enquanto o painel está aberto)
  const avisar = aberto => document.dispatchEvent(new CustomEvent('np:igpanel', { detail: { aberto } }));
  let origem = null, timer = null, observador = null, promessaScript = null, aberto = false;

  /* cria um elemento com classe e texto (sempre textContent) */
  function el(tag, classe, texto) {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    return n;
  }

  function montar() {
    painel = el('div', 'igp');
    painel.hidden = true;
    painel.setAttribute('role', 'dialog');
    painel.setAttribute('aria-modal', 'true');
    painel.setAttribute('aria-labelledby', 'igp-titulo');

    const fundo = el('div', 'igp__bg');
    fundo.dataset.fechar = '';
    const caixa = el('div', 'igp__box');
    const topo = el('div', 'igp__head');
    const textos = el('div', 'igp__texts');
    sobretitulo = el('p', 'igp__eyebrow');
    titulo = el('h2', 'igp__title');
    titulo.id = 'igp-titulo';
    textos.append(sobretitulo, titulo);
    fechar = el('button', 'igp__close', 'Fechar');
    fechar.type = 'button';
    topo.append(textos, fechar);

    const palco = el('div', 'igp__stage');
    corpo = el('div', 'igp__embed');
    carregando = el('div', 'igp__load');
    carregando.setAttribute('aria-hidden', 'true');
    erro = el('div', 'igp__err');
    erro.hidden = true;
    erro.append(el('p', null, 'Não foi possível mostrar a publicação aqui.'));
    linkErro = el('a', 'igp__link', 'Ver no Instagram ↗');
    linkErro.target = '_blank'; linkErro.rel = 'noopener noreferrer';
    erro.append(linkErro);
    palco.append(corpo, carregando, erro);

    pe = el('div', 'igp__foot');
    link = el('a', 'igp__link', 'Ver no Instagram ↗');
    link.target = '_blank'; link.rel = 'noopener noreferrer';
    pe.append(link);

    caixa.append(topo, palco, pe);
    painel.append(fundo, caixa);
    document.body.appendChild(painel);

    painel.addEventListener('click', e => { if (e.target.closest('[data-fechar]') || e.target === fechar) close(); });
    painel.addEventListener('keydown', aoTeclar);
  }

  function carregarScript() {
    if (window.instgrm && window.instgrm.Embeds) return Promise.resolve();
    if (promessaScript) return promessaScript;
    promessaScript = new Promise((ok, falha) => {
      const s = document.createElement('script');
      s.src = EMBED_JS;
      s.async = true;
      s.onload = () => (window.instgrm && window.instgrm.Embeds ? ok() : falha(new Error('embed.js')));
      s.onerror = () => falha(new Error('embed.js'));
      document.head.appendChild(s);
    }).catch(e => { promessaScript = null; throw e; });   // permite tentar de novo no próximo clique
    return promessaScript;
  }

  function limpar() {
    clearTimeout(timer); timer = null;
    if (observador) { observador.disconnect(); observador = null; }
    corpo.replaceChildren();
  }

  function mostrarErro() {
    clearTimeout(timer); timer = null;
    carregando.hidden = true;
    erro.hidden = false;
    pe.hidden = true;   // o link já está na mensagem de erro
  }

  /* blockquote oficial do Instagram; o link dentro dele já é a alternativa enquanto o script não chega */
  function blockquote(permalink) {
    const q = el('blockquote', 'instagram-media');
    q.setAttribute('data-instgrm-permalink', permalink);
    q.setAttribute('data-instgrm-version', '14');
    q.setAttribute('data-instgrm-captioned', '');
    const a = el('a', null, 'Ver esta publicação no Instagram');
    a.href = permalink; a.target = '_blank'; a.rel = 'noopener noreferrer';
    q.append(a);
    return q;
  }

  function open(post, de) {
    const permalink = post && post.permalink;
    if (!valido(permalink)) return false;
    if (!painel) montar();
    limpar();
    origem = de || document.activeElement;
    sobretitulo.textContent = post.sobretitulo || 'Instagram';
    titulo.textContent = post.titulo || 'Publicação no Instagram';
    link.href = linkErro.href = permalink;
    erro.hidden = true;
    pe.hidden = false;
    carregando.hidden = false;
    corpo.append(blockquote(permalink));

    // o embed troca o blockquote por um iframe: quando ele carregar, some o indicador
    observador = new MutationObserver(() => {
      const f = corpo.querySelector('iframe');
      if (!f || f.dataset.npOuvindo) return;
      f.dataset.npOuvindo = '1';
      f.addEventListener('load', () => { clearTimeout(timer); timer = null; carregando.hidden = true; });
    });
    observador.observe(corpo, { childList: true, subtree: true });
    timer = setTimeout(mostrarErro, TIMEOUT);
    carregarScript()
      .then(() => { if (aberto) window.instgrm.Embeds.process(); })
      .catch(() => { if (aberto) mostrarErro(); });

    aberto = true;
    painel.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => painel.classList.add('is-on'));
    fechar.focus({ preventScroll: true });
    avisar(true);
    return true;
  }

  function close() {
    if (!painel || !aberto) return;
    aberto = false;
    painel.classList.remove('is-on');
    document.body.style.overflow = '';
    const fim = () => { if (!aberto) { painel.hidden = true; limpar(); } };
    if (reduce) fim(); else setTimeout(fim, 200);
    if (origem && origem.isConnected) origem.focus({ preventScroll: true });
    origem = null;
    avisar(false);
  }

  function aoTeclar(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const foco = [fechar, link, linkErro].filter(n => n && !n.closest('[hidden]') && n.offsetParent !== null);
    if (!foco.length) return;
    const primeiro = foco[0], ultimo = foco[foco.length - 1];
    if (e.shiftKey && (document.activeElement === primeiro || !painel.contains(document.activeElement))) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && (document.activeElement === ultimo || !painel.contains(document.activeElement))) { e.preventDefault(); primeiro.focus(); }
  }

  // Esc também funciona com o foco dentro do iframe do embed não alcançável: escuta no documento
  document.addEventListener('keydown', e => { if (aberto && e.key === 'Escape' && !painel.contains(document.activeElement)) { e.preventDefault(); close(); } });

  window.NP_igPanel = { open, close, valido };
})();
