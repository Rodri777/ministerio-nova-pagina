# Ministério Nova Página — site

Site do Ministério Nova Página (grupo musical gospel de jovens de Sorriso/MT), com página inicial e página "Nossa história".
HTML, CSS e JavaScript puros: não há build, framework nem `npm install`.

No ar em: https://ministerionovapagina.com.br/ (endereço anterior, que redireciona: https://rodri777.github.io/ministerio-nova-pagina/)

## Como abrir no computador

**Windows (recomendado):** dê dois cliques em `iniciar-site.bat`. Ele sobe um servidor local e abre `http://localhost:8000` no navegador.
Precisa do Python instalado (https://www.python.org/downloads/ — marque "Add python.exe to PATH" na instalação).

**Manual (qualquer sistema):**

```
cd E:\ministerio-nova-pagina
python -m http.server 8000
```

Depois abra http://localhost:8000.

> Abrir o `index.html` com dois cliques não basta: os dados (`data/*.json`), o player do Spotify, o YouTube e a agenda
> exigem que o site seja servido por `http://` (servidor local ou hospedagem) e, os três últimos, internet.

## Estrutura

```
index.html              página inicial: Hero, Sobre (linha do tempo), Discografia, Vídeos, Galeria, Agenda, Agendamentos e rodapé
nossa-historia.html     "Nossa história": Quem somos, significado do nome, propósito, integrantes, liderança,
                        Trajetória (álbum folheado pela rolagem) e fechamento com rodapé
404.html                página de erro do GitHub Pages (caminhos absolutos a partir da raiz do domínio)
robots.txt, CNAME       permissão de indexação com o endereço do sitemap; domínio próprio do GitHub Pages
sitemap.xml             as duas páginas, para o Google Search Console

styles.css              estilos gerais e tokens (cores, fontes, container), rodapé, alvos de toque
nossa-historia.css      estilos só da "Nossa história" (cards dos integrantes, card do Davi, fechamento)
main.js                 menu, Hero, linha do tempo do Sobre, links do rodapé
discografia.css/.js     Discografia (gerada de data/releases.js) + prévia do Spotify
videos.css/.js          Reels curados (data/videos.json) + reels do Instagram (data/instagram.json), com lightbox
gallery.css/.js         Galeria em carrossel, legenda, lightbox e "Ver fotos →" da linha do tempo
                        (data/gallery.json + fotos e carrosséis de data/instagram.json)
instagram.css/-embed.js painel com o embed oficial do Instagram (usado pela Galeria e pelos Vídeos)
album.css/.js           álbum da Trajetória (motor; o conteúdo fica em data/album.js) — usa vendor/gsap
agenda-publica.css/.js  "Próximos encontros", lidos de uma agenda pública do Google Calendar
agendamento.js          Agendamentos: tipo de evento e botão do WhatsApp com mensagem pronta
transitions.css/.js     páginas empilhadas ao rolar, virada de página no menu, costura de luz
velaris.css/.js         fundo animado das seções escuras

data/                   CONTEÚDO do site — veja "Editar o conteúdo"
assets/                 logos, capas, fotos (WebP), imagens de compartilhamento (assets/og/)
fonts/                  fontes locais: Cormorant Garamond, Ubuntu, Allura (licença SIL OFL)
vendor/gsap/            GSAP + ScrollTrigger (licença em vendor/gsap/LICENSE.txt)
favicon-32.png, apple-touch-icon.png   ícones
scripts/                atualizar-instagram.mjs (rotina do Instagram) e um feed de exemplo para teste (não vão para o site)

.github/workflows/pages.yml       publicação no GitHub Pages (veja "Publicação")
.github/workflows/instagram.yml   rotina semanal do Instagram (veja "Galeria e Instagram")
docs/                   relatório técnico, capturas de tela e evidências (não vão para o site)
design/                 arquivos originais do Claude Design (não vão para o site)
iniciar-site.bat        atalho do servidor local no Windows (não vai para o site)
```

## Editar o conteúdo (pasta `data/`)

Cada arquivo traz no topo (ou no campo `_leia`, nos `.json`) a explicação dos campos. Valores entre colchetes, como
`[N]` ou `[LINK]`, são marcadores de pendência: o site esconde o elemento correspondente até haver um valor real.

| Arquivo | O que controla |
|---|---|
| `data/site.js` | Redes sociais (Instagram, Facebook, YouTube, Spotify): ícones do cabeçalho, menu do celular e rodapé |
| `data/releases.js` | Lançamentos da Discografia (capa, Spotify, plataformas, letra). O mais recente vira o destaque. `emBreve: true` vira card "Em breve" |
| `data/videos.json` | Reels do Instagram e vídeos locais (capa em `assets/videos/`, WebP 9:16) |
| `data/gallery.json` | Fotos curadas da Galeria e ligação de cada evento com a linha do tempo (`linhaDoTempo`) |
| `data/instagram.json` | **Gerado automaticamente** pela rotina do Instagram. Não edite à mão |
| `data/instagram-ocultos.json` | Ids de publicações do Instagram que não devem aparecer no site |
| `data/album.js` | Aberturas do álbum da Trajetória; só referencia marcos, fotos e vídeos que já existem |
| `data/agendamento.js` | WhatsApp e e-mail da assessoria, tempo de resposta, números da faixa de estatísticas, tipos de evento e mensagens |
| `data/agenda-publica.js` | ID da agenda pública do Google Calendar e chave da API (restrita por referenciador; veja abaixo) |

Os marcos da linha do tempo (data, título e texto) ficam em `main.js`, no array `MILESTONES`.
Os integrantes ficam em `nossa-historia.html` (seção "12 vozes"); a ordem por naipe é automática (`ORDEM_NAIPES`).

**Imagens novas:** salve em WebP (fotos com até ~1280 px de largura) e informe `width`/`height` reais.

### Publicar um lançamento novo

Abra `data/releases.js` e copie um item do array `NP_RELEASES`. Preencha `id`, `titulo`, `tipo`, `ano`, `data` (AAAA-MM-DD),
`capa` (quadrada), `spotifyId`, `links` e `letra`. Para um lançamento futuro, use `emBreve: true` e `preSaveUrl`.

## Publicação

O site é publicado pelo GitHub Actions (`.github/workflows/pages.yml`) a cada push na `main`:

1. o workflow monta a pasta `_site/` **só com os arquivos do site** (páginas, `*.css`, `*.js`, `data/`, `assets/`, `fonts/`,
   `vendor/`, ícones e `sitemap.xml`);
2. envia essa pasta ao GitHub Pages (`upload-pages-artifact` + `deploy-pages`).

`design/`, `docs/`, `README.md`, `THIRD-PARTY-NOTICES.md` e `iniciar-site.bat` continuam no repositório, mas não são servidos
pelo site. Se o repositório for público, eles seguem visíveis no próprio GitHub.

Configuração única no GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
O andamento de cada publicação aparece na aba **Actions**.

## Galeria e Instagram

O site recebe sozinho as publicações do Instagram do grupo (@ministerionovapagina), sem seção nova:

- **fotos e carrosséis** entram no carrossel da **Galeria**, junto com as fotos curadas, em ordem de data, com a marca
  "Instagram";
- **reels e vídeos** entram na fileira de **Vídeos/Apresentações**, junto com os reels curados (no máximo 6 cards, do
  mais recente ao mais antigo), seguidos do link "Ver no Instagram".

Ao abrir um item do Instagram, aparece um painel com o **embed oficial** do Instagram. O script do Instagram só é
carregado nesse primeiro clique. Se ele não carregar, o painel mostra o link "Ver no Instagram". Nenhum vídeo é
baixado nem hospedado no site.

**Como os dados chegam**

1. O serviço [Behold](https://behold.so) (plano gratuito) gera um feed JSON da conta do grupo.
2. A rotina **Atualizar Instagram** (`.github/workflows/instagram.yml`) roda **toda segunda-feira às 07:17 (Cuiabá)**
   e executa `scripts/atualizar-instagram.mjs`, que:
   - lê o feed uma única vez (o navegador do visitante nunca chama o Behold);
   - acrescenta as publicações novas a `data/instagram.json` — as antigas ficam, e é assim que o acervo cresce;
   - baixa só a imagem de capa de cada publicação nova para `assets/instagram/` (até 400 KB);
   - se algo mudou, faz um commit `dados: atualiza publicações do Instagram` e dispara a rotina **Publicar site**.
3. Para atualizar na hora (por exemplo, depois de um evento com muitas publicações): aba **Actions** →
   **Atualizar Instagram** → **Run workflow**.

**Segredo:** o endereço do feed fica só no segredo do repositório **`BEHOLD_FEED_URL`**
(Settings → Secrets and variables → Actions). Ele não aparece em nenhum arquivo nem nos logs.

**Esconder uma publicação:** coloque o `id` dela (está em `data/instagram.json`) na lista de
`data/instagram-ocultos.json`, por exemplo `["18012345678901234"]`, e rode **Atualizar Instagram**. Ela sai do acervo e a
capa local é apagada. Para mostrar de novo, tire o id da lista: ela só volta enquanto estiver entre as 6 mais recentes do
feed.

**Limites do plano gratuito do Behold:** até 6 publicações por feed (as mais recentes), atualização do feed 1 vez por
dia e 1.200 requisições por mês ao feed. A rotina semanal faz cerca de 5 por mês. Se o grupo publicar mais de 6 posts
numa semana, rode a rotina manualmente no meio da semana para nada ficar de fora.

**Testar o script sem o Behold:** `FEED_ARQUIVO=scripts/exemplo-feed.json node scripts/atualizar-instagram.mjs` (feed
fictício com uma foto, um reel e um carrossel). Depois do teste, desfaça as mudanças em `data/instagram.json` e apague as
imagens de exemplo de `assets/instagram/`.

## Transições entre seções

- **Ao rolar:** cada seção assenta na tela quando o fim dela chega ao pé da tela e a próxima sobe por cima;
  a de trás recua levemente e escurece. Ajustes no topo de `transitions.js` (`STACK_SCALE`, `STACK_VEIL`).
- **No menu:** saltos longos usam a "virada de página"; seções próximas usam rolagem suave.
- Com "reduzir movimento" ligado no sistema, as animações são substituídas por transições simples ou desligadas.

## Dependências externas (precisam de internet)

| Serviço | Onde | Quando carrega |
|---|---|---|
| Google Calendar API | Agenda → "Próximos encontros" | ao abrir a página inicial |
| Spotify iFrame API | Discografia → "Tocar prévia" | só ao clicar |
| YouTube (`youtube-nocookie.com`) | Vídeos e álbum → clipe "Eu Vou Falar" | na página inicial ao abrir; no álbum só ao clicar |
| Instagram (`embed.js` e player) | Reels e publicações do Instagram | só ao clicar |

Todo o resto (fontes, imagens, scripts) está neste repositório.

**Chave da Google Calendar API:** fica visível no código (é inevitável em site estático). Ela precisa estar restrita no
Google Cloud Console por referenciador HTTP e só à Calendar API. Use `https://ministerionovapagina.com.br/*`, `https://www.ministerionovapagina.com.br/*` e `https://rodri777.github.io/*` (o navegador envia ao
Google só a origem do site, sem o caminho `/ministerio-nova-pagina/`; uma regra com o caminho bloqueia a agenda). A regra de `localhost` foi retirada
em 11/12/2026; para testar no computador, adicione-a só durante o teste.

## Pendências de conteúdo

- Faixa de estatísticas (eventos, cidades, anos) em `data/agendamento.js` — oculta até ter os números.
- Link do Amazon Music de "Eu Vou Falar" em `data/releases.js` — o ícone não aparece enquanto for `null`.
- Ano ou década da fundação do grupo Faces (linha do tempo do Davi) — hoje "Ao longo dos anos".
