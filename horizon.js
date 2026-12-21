const byId = id => document.getElementById(id);
const img = byId('tela');
const gallery = {
  inicio: ['Nova aba com busca, atalhos e a paisagem do lago', 'Nova aba · Prévia da 1.6.0'],
  trabalho: ['Painel de projetos com a lista de links de trabalho', 'Trabalho · Prévia da 1.6.1'],
  cores: ['Escolha do tema e da cor de destaque', 'Personalizar · Prévia da 1.6.0']
};
const choices = document.querySelectorAll('[data-screen]');
choices.forEach(button => button.addEventListener('click', () => {
  const key = button.dataset.screen;
  choices.forEach(entry => entry.setAttribute('aria-pressed', String(button === entry)));
  img.classList.toggle('panel', key !== 'inicio');
  img.src = key + '.png';
  img.alt = gallery[key][0];
  byId('legenda').textContent = gallery[key][1];
}));
byId('ampliar').addEventListener('click', () => {
  const dialog = document.querySelector('dialog');
  const zoom = dialog.querySelector('img');
  zoom.src = img.src;
  zoom.alt = img.alt;
  dialog.showModal();
});

const metric = byId('metrica');
const scope = byId('cenario');
const titles = { simples:'Sites leves', pesada:'Sites pesados', wikipedia:'Wikipédia' };
const modes = { economia:'Economia', adaptativo:'Adaptativo', desempenho:'Desempenho' };
const element = (tag, text, props = {}) => Object.assign(document.createElement(tag), {textContent:text}, props);
const product = r => r.navegador + (r.modo === 'padrao' ? '' : ' · ' + modes[r.modo]);
const col = (label, attrs = {}) => element('th',label,{scope:'col',...attrs});
const heading = label => col(label,{scope:'row'});
function renderTable(rows, groups, reader) {
  const wrapper = element('div','',{className:'overflow',tabIndex:0,role:'region'});
  const title = (reader ? 'Leitura Rust · Só texto e links' : 'Sites completos') + ' — ' + metric.selectedOptions[0].text;
  wrapper.setAttribute('aria-label', title);
  const table = document.createElement('table');
  table.createCaption().textContent = title;
  const head = table.createTHead();
  const first = head.insertRow();
  first.append(col('Navegador',{rowSpan:2}));
  const second = head.insertRow();
  const columns = [];
  const applicable = rows.filter(r => r.leitura === reader && groups.includes(r.cenario));
  for (const group of groups) {
    first.append(col(titles[group],{colSpan:2,scope:'colgroup'}));
    for (const count of [1,10]) {
      second.append(col(count === 1 ? '1 aba' : '10 abas'));
      const values = new Map(applicable.filter(r => r.cenario === group && r.abas === count)
        .map(r => [product(r),r[metric.value]]));
      columns.push({values,min:Math.min(...[...values.values()].filter(Number.isFinite))});
    }
  }
  const body = table.createTBody();
  const names = [...new Set(applicable.map(product))];
  const order = ['Economia','Adaptativo','Desempenho'].map(m => 'VectraHorizon · ' + m);
  names.sort((a,b) => (order.includes(a)?order.indexOf(a):3) - (order.includes(b)?order.indexOf(b):3) || a.localeCompare(b));
  const digits = {cpu_pct:3,processos:0,ram_mib:2,comprometida_mib:2}[metric.value];
  const format = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  for (const name of names) {
    const row = body.insertRow();
    if (order.includes(name)) row.className='vh';
    row.append(heading(name));
    for (const {values,min} of columns) {
      const n = values.get(name);
      const cell = row.insertCell();
      cell.textContent = Number.isFinite(n) ? format.format(n) : '—';
      if (n === min && metric.value !== 'processos') {
        cell.className='min';
        cell.append(element('span',' · mínimo',{className:'sr'}));
      }
    }
  }
  wrapper.append(table);
  return wrapper;
}
function render(data) {
  const groups = scope.value === 'todos' ? Object.keys(titles) : [scope.value];
  const parts = [renderTable(data.resultados,groups,false)];
  if (groups.includes('wikipedia')) parts.push(renderTable(data.resultados,['wikipedia'],true));
  byId('dados').replaceChildren(...parts);
  byId('estado').textContent = scope.selectedOptions[0].text + ' · ' + metric.selectedOptions[0].text +
    (metric.value === 'processos' ? '. Mais processos também podem indicar isolamento.' :
      '. O menor valor de cada coluna está em verde. Diferenças pequenas podem variar entre rodadas.') +
    (metric.value === 'cpu_pct' ? ' Zero indica ausência de atividade detectada no intervalo.' : '');
}
function csv(rows) {
  const cols = ['navegador','versao','modo','cenario','abas','leitura','ram_mib','comprometida_mib','cpu_pct','processos','suspensas','liberadas'];
  const lines = rows.map(row => cols.map(key => {
    const value = row[key];
    if (typeof value === 'number') return String(value).replace('.',',');
    return '"' + String(value ?? '').replaceAll('"','""') + '"';
  }).join(';'));
  const url = URL.createObjectURL(new Blob(['\ufeff',[cols.join(';'), ...lines].join('\r\n')],{type:'text/csv;charset=utf-8'}));
  element('a','',{href:url,download:'vectrahorizon-1.6.2.csv'}).click();
  setTimeout(() => URL.revokeObjectURL(url),5000);
}
async function compare(){
  const response = await fetch('resultados.json');
  if (!response.ok) throw Error('Dados indisponíveis');
  const data = await response.json();
  if (!data.resultados?.length) throw Error('Sem medições');
  for (const [key,name] of Object.entries(titles)) {
    const block = document.createElement('div');
    const links = document.createElement('ol');
    block.append(element('strong', name),links);
    for (const addr of data.urls[key]) {
      const url = new URL(addr);
      if (url.protocol !== 'https:') continue;
      const li = document.createElement('li');
      li.append(element('a',decodeURI(url.hostname.replace(/^www\./,'') + url.pathname),{href:url.href,referrerPolicy:'no-referrer'}));
      links.append(li);
    }
    byId('urls').append(block);
  }
  byId('metodo').textContent = data.metodologia;
  const versions = new Set(data.resultados.map(r=>r.navegador+' '+r.versao));
  byId('versoes').append(element('p',[...versions,'WebView2 '+data.ambiente.webview2].join(' · ')));
  if (data.falhas?.length) byId('falhas').append(element('p','Tentativas interrompidas ou inválidas foram excluídas da tabela. Consulte os detalhes no arquivo de dados.'));
  render(data);
  for(const input of [metric,scope]) input.addEventListener('change',()=>render(data));
  byId('csv').addEventListener('click',()=>csv(data.resultados));
  byId('controles').hidden = false;
}
compare().catch(()=>{
  byId('estado').textContent = 'Não foi possível abrir a tabela. Recarregue a página ou use o arquivo JSON abaixo.';
});
const menu = byId('menu');
const nav = byId('nav');
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
}
menu.addEventListener('click',()=>toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown',event=>{
  if(event.key === 'Escape' && nav.classList.contains('open')){
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener('click',e=>{
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('focusin',e=>{
  if (!nav.contains(e.target) && !menu.contains(e.target)) toggleMenu(false);
});
