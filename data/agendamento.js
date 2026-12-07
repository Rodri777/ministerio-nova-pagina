/*
 * Agendamentos do Ministério Nova Página — dados da seção #agendamentos.
 *
 * whatsapp:      número da assessoria em formato internacional, só dígitos (ex.: 5566999999999).
 *                Enquanto for "[NUMERO_WHATSAPP]", o botão aparece desabilitado.
 * email:         e-mail de contato (linha de apoio).
 * tempoResposta: ex.: "24 horas úteis". Se tiver colchetes, a frase de resposta não aparece.
 * estatisticas:  faixa de números. Se algum valor ou rótulo tiver colchetes, a faixa inteira fica oculta.
 * tipos:         cada chip. "mensagem" é o texto pré-preenchido enviado no WhatsApp
 *                (\n = quebra de linha; os campos no fim seguem o "Tenha em mãos" da seção).
 * padrao:        id do tipo selecionado ao abrir a página.
 */
window.NP_AGENDA = {
  whatsapp: '5566992361876', // assessoria: (66) 99236-1876
  email: 'novapaginagrupo@gmail.com',
  tempoResposta: '[X] horas úteis',
  estatisticas: [
    { valor: '[N]', rotulo: 'eventos' },
    { valor: '[N]', rotulo: 'cidades' },
    { valor: '[N]', rotulo: 'anos' }
  ],
  tipos: [
    { id: 'culto', rotulo: 'Culto', sujeitoTitulo: 'o seu culto', mensagem: 'Olá! Vim pelo site e gostaria de agendar o Ministério Nova Página para um culto. Vocês têm agenda disponível para a data que estou planejando?\n\nData:\nCidade e local:\nHorário:\nNome do responsável:' },
    { id: 'publico', rotulo: 'Evento público', sujeitoTitulo: 'o seu evento', mensagem: 'Olá! Vim pelo site e gostaria de agendar o Ministério Nova Página para um evento público. Vocês têm agenda disponível para a data que estou planejando?\n\nData:\nCidade e local:\nHorário:\nNome do responsável:' },
    { id: 'casamento', rotulo: 'Casamento', sujeitoTitulo: 'o seu casamento', mensagem: 'Olá! Vim pelo site e gostaria de agendar o Ministério Nova Página para um casamento. Vocês têm agenda disponível para a data que estou planejando?\n\nData:\nCidade e local:\nHorário:\nNome do responsável:' },
    { id: 'outro', rotulo: 'Outro', sujeitoTitulo: 'o seu evento', mensagem: 'Olá! Vim pelo site e gostaria de agendar o Ministério Nova Página. Vocês têm agenda disponível para a data que estou planejando?\n\nTipo de evento:\nData:\nCidade e local:\nHorário:\nNome do responsável:' }
  ],
  padrao: 'outro'
};
