# Ministério Nova Página — site

Site do Ministério Nova Página (grupo musical gospel de jovens de Sorriso/MT), com página inicial e página "Nossa história".
HTML, CSS e JavaScript puros: não há build, framework nem `npm install`.

No ar em: https://rodri777.github.io/ministerio-nova-pagina/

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
404.html                página de erro do GitHub Pages (caminhos absolutos com /ministerio-nova-pagina/)
sitemap.xml             as duas páginas, para o Google Search Console

styles.css              estilos gerais e tokens (cores, fontes, container), rodapé, alvos de toque
nossa-historia.css      estilos só da "Nossa história" (cards dos integrantes, card do Davi, fechamento)
main.js                 menu, Hero, linha do tempo do Sobre, links do rodapé
discografia.css/.js     Discografia (gerada de data/releases.js) + prévia do Spotify
videos.css/.js          Reels e vídeo local (data/videos.json), com lightbox
gallery.css/.js         Galeria em carrossel, legenda, lightbox e "Ver fotos →" da linha do tempo (data/gallery.json)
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

.github/workflows/pages.yml   publicação no GitHub Pages (veja "Publicação")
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
| `data/gallery.json` | Fotos da Galeria e ligação de cada evento com a linha do tempo (`linhaDoTempo`) |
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
| Instagram | Reels | só ao clicar |

Todo o resto (fontes, imagens, scripts) está neste repositório.

**Chave da Google Calendar API:** fica visível no código (é inevitável em site estático). Ela precisa estar restrita no
Google Cloud Console por referenciador HTTP (`https://rodri777.github.io/ministerio-nova-pagina/*`) e só à Calendar API.

## Pendências de conteúdo

- Faixa de estatísticas (eventos, cidades, anos) em `data/agendamento.js` — oculta até ter os números.
- Link do Amazon Music de "Eu Vou Falar" em `data/releases.js` — o ícone não aparece enquanto for `null`.
- Ano ou década da fundação do grupo Faces (linha do tempo do Davi) — hoje "Ao longo dos anos".
