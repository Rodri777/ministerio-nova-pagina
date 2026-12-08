/*
 * Álbum da linha do tempo (nossa-historia.html › Trajetória) — conteúdo (separado do motor em album.js).
 *
 * Cada item de `aberturas` é uma abertura do livro: a página da esquerda e a da direita.
 * Os blocos só REFERENCIAM dados que já existem no site — nada é copiado aqui:
 *   { tipo: 'marco',  data: 'AAAA-MM-DD' }      → texto, título e data da linha do tempo (main.js, MILESTONES)
 *   { tipo: 'foto',   id: 'foto-…' }            → foto, legenda, local e data de data/gallery.json
 *                                                  (semData: true omite a data da legenda, p. ex. quando o marco da página já traz a data)
 *   { tipo: 'video',  id: '…' }                 → vídeo de data/videos.json (Reel do Instagram ou arquivo local)
 *   { tipo: 'youtube', id: 'ID', titulo, poster, link } → vídeo do YouTube (o clipe já usado no site)
 *   { tipo: 'titulo', texto, sobretitulo }      → título de página
 *   { tipo: 'sumario' }                         → lista das aberturas que têm `titulo`
 *   { tipo: 'nota',   texto }                   → frase curta (use só textos já publicados no site)
 *   { tipo: 'texto',  texto }                   → parágrafo de abertura (o resumo de 2025 que ficava acima da linha do tempo)
 *   { tipo: 'encerramento' }                    → título e texto do fim da linha do tempo (main.js, TL_END)
 *   { tipo: 'link',   texto, href, externo }    → link
 *
 * Campos de cada abertura: id, ordem, categoria, titulo (aparece no sumário) e, por página, layout e blocos.
 * Layouts de página: 'rosto', 'guarda', 'historia', 'foto', 'foto-historia', 'duas-fotos', 'midia', 'fim'.
 *
 * Para acrescentar um momento: copie uma abertura, ajuste `ordem` e os blocos. O livro ganha uma abertura.
 */
window.NP_ALBUM = {
  titulo: 'Nossa história',
  marca: 'Ministério Nova Página',
  // quanto de rolagem (em alturas de tela) cada virada de folha consome
  rolagem: { capa: 0.9, livro: 0.85, pagina: 0.62 },
  aberturas: [
    {
      id: 'abertura', ordem: 0, categoria: 'abertura',
      esquerda: { layout: 'guarda', blocos: [] },
      direita: {
        layout: 'rosto',
        blocos: [
          { tipo: 'titulo', sobretitulo: 'Linha do tempo', texto: '2025' },
          { tipo: 'texto', texto: 'Em pouco tempo, o grupo levou sua música a diferentes cidades, foi convidado a se apresentar na Câmara Municipal de Sorriso e participou do Natal Luz. Gravou suas músicas em estúdio, chegou às principais plataformas digitais e lançou seu primeiro clipe.' },
          { tipo: 'sumario' }
        ]
      }
    },
    {
      id: 'inicio', ordem: 1, categoria: 'historia', titulo: 'O início',
      esquerda: { layout: 'historia', blocos: [{ tipo: 'marco', data: '2025-08-30' }] },
      direita: { layout: 'foto-historia', blocos: [{ tipo: 'foto', id: 'foto-primeira-apresentacao', semData: true }, { tipo: 'marco', data: '2025-10-05' }] }
    },
    {
      id: 'eu-vou-falar', ordem: 2, categoria: 'historia', titulo: 'Eu Vou Falar',
      esquerda: { layout: 'foto-historia', blocos: [{ tipo: 'marco', data: '2025-10-27' }, { tipo: 'foto', id: 'foto-gravacao-estudio' }] },
      direita: {
        layout: 'midia',
        blocos: [
          { tipo: 'marco', data: '2025-11-06' },
          { tipo: 'youtube', id: 'G4Gm1hUOKLo', titulo: 'Eu Vou Falar — clipe oficial', poster: 'assets/foto-grupo.webp', link: 'https://www.youtube.com/watch?v=G4Gm1hUOKLo' }
        ]
      }
    },
    {
      id: 'camara', ordem: 3, categoria: 'apresentacao', titulo: 'Câmara Municipal de Sorriso',
      esquerda: { layout: 'foto', blocos: [{ tipo: 'foto', id: 'foto-camara-sorriso' }] },
      direita: { layout: 'midia', blocos: [{ tipo: 'marco', data: '2025-12-04' }, { tipo: 'video', id: 'apresentacao-camara-sorriso' }] }
    },
    {
      id: 'natal', ordem: 4, categoria: 'apresentacao', titulo: 'Natal 2025',
      esquerda: { layout: 'midia', blocos: [{ tipo: 'marco', data: '2025-12-16' }, { tipo: 'video', id: 'promic-2025' }] },
      direita: { layout: 'midia', blocos: [{ tipo: 'video', id: 'cantata-natal-2025' }] }
    },
    {
      id: 'evangelho', ordem: 5, categoria: 'historia', titulo: 'Evangelho',
      esquerda: { layout: 'historia', blocos: [{ tipo: 'marco', data: '2025-12-17' }, { tipo: 'nota', texto: 'Gravação em estúdio: o dia em que “Evangelho” foi gravada.' }] },
      direita: { layout: 'duas-fotos', blocos: [{ tipo: 'foto', id: 'foto-gravacao-estudio-2' }, { tipo: 'foto', id: 'foto-gravacao-estudio-3' }] }
    },
    {
      id: 'ano-2026', ordem: 6, categoria: 'fotos', titulo: '2026',
      esquerda: { layout: 'duas-fotos', blocos: [{ tipo: 'titulo', sobretitulo: 'Momentos', texto: '2026' }, { tipo: 'foto', id: 'foto-flor-do-cerrado' }, { tipo: 'foto', id: 'foto-musical-pascoa' }] },
      direita: { layout: 'duas-fotos', blocos: [{ tipo: 'foto', id: 'foto-casamento-2026' }, { tipo: 'foto', id: 'foto-apresentacao-sinop-2026' }] }
    },
    {
      id: 'fim', ordem: 7, categoria: 'fechamento',
      esquerda: {
        layout: 'fim',
        blocos: [
          { tipo: 'encerramento' },
          { tipo: 'link', texto: 'Ver galeria completa', href: 'index.html#galeria' },
          { tipo: 'link', texto: 'Mais momentos no Instagram', href: 'https://www.instagram.com/ministerionovapagina/', externo: true }
        ]
      },
      direita: { layout: 'guarda', blocos: [] }
    }
  ]
};
