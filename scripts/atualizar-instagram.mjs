#!/usr/bin/env node
/*
 * Atualiza data/instagram.json com as publicações mais recentes do Instagram do grupo, lidas do feed do Behold.
 *
 * Uso (rotina do GitHub):  BEHOLD_FEED_URL=... node scripts/atualizar-instagram.mjs
 * Uso (teste local):       FEED_ARQUIVO=scripts/exemplo-feed.json node scripts/atualizar-instagram.mjs
 *
 * - Só Node 20+ (fetch nativo e fs); nenhuma dependência.
 * - O endereço do feed é segredo: nunca é impresso. O log mostra só contagens.
 * - Posts antigos são mantidos (o feed gratuito traz só os 6 mais recentes; é assim que o acervo cresce).
 * - Para cada post novo, baixa só a IMAGEM de capa para assets/instagram/<id>.<ext>. Nenhum vídeo é baixado.
 * - Ids em data/instagram-ocultos.json não entram no acervo (e a capa local deles é apagada).
 * - Se o feed falhar, sai com código diferente de 0 sem alterar nenhum arquivo.
 */
import { readFile, writeFile, mkdir, rename, unlink, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARQ_DADOS = path.join(RAIZ, 'data', 'instagram.json');
const ARQ_OCULTOS = path.join(RAIZ, 'data', 'instagram-ocultos.json');
const PASTA_CAPAS = path.join(RAIZ, 'assets', 'instagram');
const PASTA_CAPAS_REL = 'assets/instagram';

const TIMEOUT_MS = 20000;
const LIMITE_CAPA = 400 * 1024;      // bytes
const LIMITE_LEGENDA = 220;          // caracteres
const LIMITE_ALT = 160;
const ALT_PADRAO = 'Publicação do Ministério Nova Página no Instagram';
const FUSO = 'America/Cuiaba';
const LEIA = 'Gerado automaticamente por scripts/atualizar-instagram.mjs. Para esconder um post, coloque o id em data/instagram-ocultos.json.';
const TIPOS_IMAGEM = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };

const FEED_ARQUIVO = process.env.FEED_ARQUIVO || '';   // SOMENTE para teste local
const FEED_URL = process.env.BEHOLD_FEED_URL || '';

function falhar(msg) {
  console.error('Erro: ' + msg + ' Nenhum arquivo foi alterado.');
  process.exit(1);
}

/* Mensagem de erro de rede sem o endereço: só o tipo e o código. */
function motivo(err) {
  if (!err) return 'desconhecido';
  if (err.name === 'TimeoutError' || err.name === 'AbortError') return 'tempo esgotado';
  const code = err.cause && err.cause.code;
  return code ? `falha de rede (${code})` : (err.name || 'falha');
}

async function lerJSON(arq, padrao) {
  try { return JSON.parse(await readFile(arq, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return padrao; throw new Error(`${path.relative(RAIZ, arq)} não é um JSON válido`); }
}

async function gravarSeMudou(arq, texto) {
  let atual = null;
  try { atual = await readFile(arq, 'utf8'); } catch { /* novo */ }
  if (atual === texto) return false;
  const tmp = arq + '.tmp';
  await writeFile(tmp, texto);
  await rename(tmp, arq);
  return true;
}

/* ---------- 1. ler o feed ---------- */
async function lerFeed() {
  if (FEED_ARQUIVO) {
    try { return JSON.parse(await readFile(path.resolve(RAIZ, FEED_ARQUIVO), 'utf8')); }
    catch { falhar('FEED_ARQUIVO não pôde ser lido como JSON.'); }
  }
  if (!FEED_URL) falhar('a variável BEHOLD_FEED_URL não está definida (configure o segredo do repositório).');
  if (!/^https:\/\//i.test(FEED_URL)) falhar('BEHOLD_FEED_URL precisa começar com https://.');
  let res;
  try { res = await fetch(FEED_URL, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: 'application/json' } }); }
  catch (e) { falhar(`não foi possível buscar o feed: ${motivo(e)}.`); }
  if (res.status !== 200) falhar(`o feed respondeu com status ${res.status}.`);
  try { return await res.json(); }
  catch { falhar('a resposta do feed não é um JSON válido.'); }
}

/* ---------- 2. normalizar um post do Behold ---------- */
const limpar = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

/* corta no fim de uma palavra e acrescenta reticências */
function cortar(s, max) {
  s = limpar(s);
  if (s.length <= max) return s;
  const corte = s.slice(0, max - 1);
  const ult = corte.lastIndexOf(' ');
  return (ult > max * 0.6 ? corte.slice(0, ult) : corte).replace(/[\s.,;:!?—–-]+$/, '') + '…';
}

function dataLocal(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

function tipoDe(p) {
  if (p.mediaType === 'IMAGE') return 'foto';
  if (p.mediaType === 'CAROUSEL_ALBUM') return 'carrossel';
  if (p.mediaType === 'VIDEO') return p.isReel ? 'reel' : 'video';
  return null;
}

/* a imagem "medium" (até 700 px): no carrossel, a do primeiro item; no vídeo, a capa */
function imagemDe(p) {
  const tamanho = s => s && s.medium && s.medium.mediaUrl ? s.medium : (s && s.small && s.small.mediaUrl ? s.small : null);
  let t = tamanho(p.sizes);
  if (!t && p.mediaType === 'CAROUSEL_ALBUM' && Array.isArray(p.children) && p.children[0]) t = tamanho(p.children[0].sizes);
  if (t) return { url: t.mediaUrl, largura: Number(t.width) || null, altura: Number(t.height) || null };
  if (p.mediaType === 'VIDEO' && p.thumbnailUrl) return { url: p.thumbnailUrl, largura: null, altura: null };
  return null;
}

function permalinkValido(u) {
  return typeof u === 'string' && /^https:\/\/(www\.)?instagram\.com\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?/.test(u);
}

function normalizar(p) {
  const id = limpar(p && p.id);
  const tipo = tipoDe(p || {});
  const data = dataLocal(p && p.timestamp);
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id) || !tipo || !data || !permalinkValido(p.permalink)) return null;
  const legenda = cortar(p.prunedCaption || p.caption || '', LIMITE_LEGENDA);
  const alt = cortar(p.altText || '', LIMITE_ALT) || cortar(legenda, LIMITE_ALT) || ALT_PADRAO;
  return { id, data, timestamp: new Date(p.timestamp).toISOString(), tipo, permalink: p.permalink.split('?')[0], legenda, alt };
}

/* ---------- 3. baixar a capa (só imagem) ---------- */
async function baixarCapa(post, img) {
  let buf, tipo;
  if (FEED_ARQUIVO && !/^https?:\/\//i.test(img.url)) {
    // teste local: caminho relativo ao feed de exemplo
    const arq = path.resolve(path.dirname(path.resolve(RAIZ, FEED_ARQUIVO)), img.url);
    buf = await readFile(arq);
    const ext = path.extname(arq).slice(1).toLowerCase();
    tipo = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext] || '';
  } else {
    if (!/^https:\/\//i.test(img.url)) throw new Error('endereço da imagem inválido');
    const res = await fetch(img.url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (res.status !== 200) throw new Error(`status ${res.status}`);
    tipo = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const declarado = Number(res.headers.get('content-length')) || 0;
    if (declarado > LIMITE_CAPA) throw new Error(`imagem com ${Math.round(declarado / 1024)} KB (limite ${LIMITE_CAPA / 1024} KB)`);
    buf = Buffer.from(await res.arrayBuffer());
  }
  const ext = TIPOS_IMAGEM[tipo];
  if (!ext) throw new Error('o conteúdo não é uma imagem');
  if (buf.length > LIMITE_CAPA) throw new Error(`imagem com ${Math.round(buf.length / 1024)} KB (limite ${LIMITE_CAPA / 1024} KB)`);
  await mkdir(PASTA_CAPAS, { recursive: true });
  const nome = `${post.id}.${ext}`;
  await writeFile(path.join(PASTA_CAPAS, nome), buf);
  return `${PASTA_CAPAS_REL}/${nome}`;
}

/* ---------- principal ---------- */
const feed = await lerFeed();
if (!feed || typeof feed !== 'object' || !Array.isArray(feed.posts)) falhar('o feed não tem a lista "posts".');

let acervo, ocultos;
try {
  acervo = await lerJSON(ARQ_DADOS, { posts: [] });
  ocultos = await lerJSON(ARQ_OCULTOS, null);
} catch (e) { falhar(e.message + '.'); }
if (!Array.isArray(acervo.posts)) acervo.posts = [];
const criarOcultos = ocultos === null;
const idsOcultos = new Set(Array.isArray(ocultos) ? ocultos.map(String) : []);

const porId = new Map(acervo.posts.filter(p => p && p.id).map(p => [String(p.id), p]));
let novos = 0, atualizados = 0, pulados = 0, removidos = 0;

for (const bruto of feed.posts) {
  const p = normalizar(bruto);
  if (!p) { pulados++; continue; }
  if (idsOcultos.has(p.id)) continue;
  const antigo = porId.get(p.id);
  if (antigo) {
    // post já conhecido: só legenda e texto alternativo mudam
    if (antigo.legenda !== p.legenda || antigo.alt !== p.alt) { antigo.legenda = p.legenda; antigo.alt = p.alt; atualizados++; }
    continue;
  }
  const img = imagemDe(bruto);
  if (!img) { console.warn(`Aviso: post ${p.id} sem imagem de capa; fica para a próxima execução.`); pulados++; continue; }
  try {
    const capa = await baixarCapa(p, img);
    porId.set(p.id, { ...p, capa, largura: img.largura, altura: img.altura });
    novos++;
  } catch (e) {
    console.warn(`Aviso: capa do post ${p.id} não baixada (${e.message || motivo(e)}); fica para a próxima execução.`);
    pulados++;
  }
}

// ocultos: saem do acervo e a capa local é apagada
for (const id of idsOcultos) {
  const p = porId.get(id);
  if (!p) continue;
  porId.delete(id);
  removidos++;
  if (p.capa && p.capa.startsWith(PASTA_CAPAS_REL + '/')) {
    try { await unlink(path.join(RAIZ, p.capa)); } catch { /* já não existe */ }
  }
}

const posts = [...porId.values()]
  .map(p => ({ id: p.id, data: p.data, timestamp: p.timestamp, tipo: p.tipo, permalink: p.permalink, legenda: p.legenda, alt: p.alt, capa: p.capa, largura: p.largura, altura: p.altura }))
  .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));

const mudou = JSON.stringify(posts) !== JSON.stringify(acervo.posts || []);
const saida = { _leia: LEIA, atualizadoEm: mudou || !acervo.atualizadoEm ? new Date().toISOString() : acervo.atualizadoEm, posts };
await mkdir(path.dirname(ARQ_DADOS), { recursive: true });
await gravarSeMudou(ARQ_DADOS, JSON.stringify(saida, null, 2) + '\n');
if (criarOcultos) await gravarSeMudou(ARQ_OCULTOS, '[]\n');
try { await stat(PASTA_CAPAS); } catch { await mkdir(PASTA_CAPAS, { recursive: true }); await writeFile(path.join(PASTA_CAPAS, '.gitkeep'), ''); }

const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const partes = [plural(novos, 'post novo', 'posts novos'), `${feed.posts.length} no feed`, `${posts.length} no acervo`];
if (atualizados) partes.push(plural(atualizados, 'legenda atualizada', 'legendas atualizadas'));
if (removidos) partes.push(plural(removidos, 'oculto removido', 'ocultos removidos'));
if (pulados) partes.push(plural(pulados, 'pulado', 'pulados'));
console.log(partes.join(', ') + '.');
