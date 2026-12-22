// Fictional, inert decisions. No permissions, URLs, clipboard or storage.
const cases = [
  {
    title:'Instalador disfarçado', clue:'Fatura_de_julho.pdf.exe',
    story:'Uma página de cobrança oferece este arquivo para consultar o valor da conta.',
    options:['Conferir a cobrança no aplicativo oficial','Abrir como PDF'],
    correct:0, why:'O nome termina em .exe. A palavra “pdf” no meio não transforma um programa em documento. Descarte o arquivo inesperado.'
  },
  {
    title:'Endereço suspeito', clue:'https://conta.exemplo.test.revisao.invalid',
    story:'Uma mensagem urgente pede que você confirme sua identidade para manter a conta ativa.',
    options:['Confiar no cadeado HTTPS','Fechar a página e usar meu favorito'],
    correct:1, why:'O endereço termina em revisao.invalid. O nome esperado aparece só no início. HTTPS protege o transporte e não confirma a identidade da empresa esperada.'
  },
  {
    title:'Permissão fora de contexto', clue:'player.example.test • Notificações',
    story:'Um reprodutor exige permissão para enviar notificações antes de mostrar um vídeo.',
    options:['Recusar o pedido','Permitir para liberar o vídeo'],
    correct:0, why:'A reprodução normal de vídeo não depende de notificações. Conceda permissões apenas quando fizerem sentido para a tarefa.'
  },
  {
    title:'Origem diferente', clue:'portal.example.test → arquivos.example.test',
    story:'O portal oficial oferece um instalador em outro endereço. A página de suporte identifica esse servidor de distribuição.',
    options:['Concluir que é um vírus pela troca de origem','Conferir o fornecedor e a assinatura antes de abrir'],
    correct:1, why:'Uma origem diferente é uma pista. Muitos sites usam servidores próprios de distribuição. Verifique a procedência e o fornecedor esperado antes de executar.'
  },
  {
    title:'Alarme falso na página', clue:'“Ameaças detectadas. Resolva em 30 segundos.”',
    story:'Um anúncio diz que analisou todo o seu computador e oferece uma correção imediata.',
    options:['Instalar a correção do anúncio','Fechar a página e verificar a proteção do sistema'],
    correct:1, why:'Uma página comum não consegue examinar todo o computador. Use o aplicativo de segurança instalado e procure atualizações pelos canais oficiais.'
  }
];

export function prepareTraining() {
  const el = id => document.getElementById(id);
  const dialog = el('drill');
  let index = 0, score = 0;
  function answer(choice) {
    if (el('decide').hidden) return;
    const scenario = cases[index];
    const correct = choice === scenario.correct;
    if (correct) score++;
    el('decide').hidden = true;
    el('feedback').hidden = false;
    el('grade').textContent = correct ? 'Boa decisão' : 'Vale revisar essa escolha';
    el('why').textContent = scenario.why;
    el('next').textContent = index === cases.length-1 ? 'Ver resultado' : 'Próximo cenário';
    el('grade').focus();
  }
  function render() {
    const scenario = cases[index];
    el('answers').replaceChildren();
    el('feedback').hidden = true;
    el('decide').hidden = false;
    el('counter').textContent = 'CENÁRIO '+(index+1)+' / '+cases.length;
    el('threat').textContent = scenario.title;
    el('clue').textContent = scenario.clue;
    el('story').textContent = scenario.story;
    scenario.options.forEach((option, i) => {
      const button = document.createElement('button');
      button.textContent = option;
      button.onclick = () => answer(i);
      el('answers').append(button);
    });
    el('threat').focus();
  }
  el('practice').onclick = () => {
    index = score = 0;
    dialog.showModal();
    render();
  };
  el('next').onclick = () => {
    if (index >= cases.length) return dialog.close();
    if (++index < cases.length) return render();
    el('counter').textContent = 'TREINO CONCLUÍDO';
    el('threat').textContent = score+' de '+cases.length+' decisões recomendadas';
    el('clue').textContent = 'Fim da simulação';
    el('story').textContent = 'O resultado descreve suas escolhas no treino. As verificações do navegador permanecem separadas.';
    el('grade').textContent = 'Antes de confiar';
    el('why').textContent = 'Confira o domínio, a extensão final do arquivo e a necessidade de cada permissão.';
    el('next').textContent = 'Concluir';
    el('threat').focus();
  };
  dialog.onclose = () => { index = score = 0; };
}
