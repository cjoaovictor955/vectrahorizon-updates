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
  img.src = 'assets/' + key + '.png';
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
const titles = { simples:'Exemplos e IANA', pesada:'Produtos da Apple', wikipedia:'Wikipédia' };
const modes = { economia:'Economia', adaptativo:'Adaptativo', desempenho:'Desempenho' };
const sizes = {MB:1e6, MiB:2**20, GB:1e9, GiB:2**30};
const units = document.querySelectorAll('.unit');
let unit = 'MB';
let study, races;
const formatters = new Map();
function fmt(number,digits=2) {
  if (!formatters.has(digits)) formatters.set(digits,new Intl.NumberFormat('pt-BR',{
    minimumFractionDigits:digits,maximumFractionDigits:digits
  }));
  return formatters.get(digits).format(number);
}
const precision = () => unit.startsWith('G') ? 5 : 2;
const convert = mib => mib * sizes.MiB / sizes[unit];
const memory = mib => fmt(convert(mib),precision());
const isMemory = () => metric.value.endsWith('_mib');
const measureName = () => metric.selectedOptions[0].text + (isMemory()?' ('+unit+')':'');
const valueText = n => !Number.isFinite(n) ? '—' : isMemory() ? memory(n) : fmt(n,metric.value === 'cpu_pct' ? 3 : 0);
const element = (tag,text,props={}) => Object.assign(document.createElement(tag),{textContent:text},props);
const product = r => r.navegador + (r.modo === 'padrao' ? '' : ' · ' + modes[r.modo]);
const col = (label,attrs={}) => element('th',label,{scope:'col',...attrs});
const heading = label => col(label,{scope:'row'});
function grid(title,labels) {
  const wrapper=element('div','',{className:'overflow',tabIndex:0,role:'region'});
  wrapper.setAttribute('aria-label',title);
  const table=document.createElement('table');
  table.createCaption().textContent=title;
  const head=table.createTHead();
  if(labels) head.insertRow().append(...labels.map(label=>col(label)));
  const body=table.createTBody();
  wrapper.append(table);
  return {wrapper,head,body};
}
function addRow(body,name,values){
  const tr=body.insertRow();
  tr.append(heading(name));
  for(const v of values) tr.insertCell().textContent=v;
  return tr;
}
function fullSites(rows,groups) {
  const {wrapper,head,body}=grid('Sites completos · '+measureName());
  const first=head.insertRow();
  first.append(col('Navegador',{rowSpan:2}));
  const second=head.insertRow();
  const columns=[];
  const applicable=rows.filter(r=>!r.leitura && groups.includes(r.cenario));
  for(const group of groups){
    first.append(col(titles[group],{colSpan:2,scope:'colgroup'}));
    for(const count of [1,10]){
      second.append(col(count===1?'1 aba':'10 abas'));
      const values=new Map(applicable.filter(r=>r.cenario===group && r.abas===count)
        .map(r=>[product(r),r[metric.value]]));
      columns.push({values,min:Math.min(...[...values.values()].filter(Number.isFinite))});
    }
  }
  const names=[...new Set(applicable.map(product))];
  const order=Object.values(modes).map(m=>'VectraHorizon · '+m);
  const rank = name => order.includes(name) ? order.indexOf(name) : order.length;
  names.sort((a,b)=>rank(a)-rank(b) || a.localeCompare(b));
  for(const name of names){
    const row=addRow(body,name,columns.map(({values})=>valueText(values.get(name))));
    if(order.includes(name)) row.className='vh';
    columns.forEach(({values,min},i)=>{
      if(isMemory() && values.get(name)===min){
        const cell=row.cells[i+1];
        cell.className='min';
        cell.append(element('span',' · mínimo',{className:'sr'}));
      }
    });
  }
  return wrapper;
}
const narrowReader=matchMedia('(max-width:680px)');
narrowReader.addEventListener('change',()=>{if(study) render(study)});
function wikipedia(rows){
  const section=element('section','',{className:'reader'});
  const label='Wikipédia no VectraHorizon';
  section.append(element('h3',label),element('p','Os mesmos artigos em dois formatos. O site completo inclui imagens e scripts. A Leitura Rust mantém texto e links e, nesta rodada, usou um único processo para todos os artigos.'));
  const {wrapper,head,body}=grid(measureName()+' · VectraHorizon 1.6.2');
  if(narrowReader.matches){
    head.insertRow().append(col('Modo'),col('Completo'),col('Leitura Rust'));
  }else{
    head.insertRow().append(col('Modo',{rowSpan:2}), ...['1 artigo','10 artigos'].map(s=>col(s,{colSpan:2,scope:'colgroup'})));
    head.insertRow().append(...['Completo','Leitura Rust','Completos','Leitura Rust'].map(s=>col(s)));
  }
  const samples=rows.filter(r=>r.cenario==='wikipedia' && r.navegador==='VectraHorizon');
  for(const [mode,name] of Object.entries(modes)){
    const values=[1,10].flatMap(n=>[false,true].map(reader=>
      samples.find(r=>r.modo===mode && r.abas===n && r.leitura===reader)?.[metric.value]));
    if(narrowReader.matches){
      for(const [i,label] of ['1 artigo','10 artigos'].entries()){
        const row=addRow(body,name,values.slice(i*2,i*2+2).map(valueText));
        row.cells[0].append(element('small',label));
      }
    }else addRow(body,name,values.map(valueText));
  }
  section.append(wrapper,element('p','Os três modos administram principalmente as páginas completas. Com o leitor sozinho, as diferenças entre os modos foram pequenas demais para indicar um vencedor.',{className:'note'}));
  return section;
}
function render(data) {
  const groups=scope.value==='todos'?Object.keys(titles):[scope.value];
  const parts=[fullSites(data.resultados,groups)];
  if(groups.includes('wikipedia')) parts.push(wikipedia(data.resultados));
  byId('dados').replaceChildren(...parts);
  byId('carga').hidden=!groups.includes('pesada');
  byId('estado').textContent=scope.selectedOptions[0].text+' · '+measureName()+
    (isMemory()?'. Mínimos destacados por coluna nos sites completos. Pequenas diferenças podem variar entre rodadas.':
      metric.value==='processos'?'. Mais processos também podem indicar isolamento.':
      '. Amostra de dois segundos. Zero indica ausência de atividade detectada nesse intervalo.');
}
function csv(rows) {
  const cols=['navegador','versao','modo','cenario','abas','leitura','ram_mib','comprometida_mib','cpu_pct','processos','suspensas','liberadas'];
  const fields=cols.map(k=>k.replace(/_mib$/,'_'+unit.toLowerCase()));
  const lines=rows.map(row=>cols.map(key=>{
    const value=row[key];
    if(key.endsWith('_mib')) return Number.isFinite(value)?convert(value).toFixed(precision()).replace('.',','):'';
    if(typeof value==='number') return String(value).replace('.',',');
    return '"' + String(value ?? '').replaceAll('"','""') + '"';
  }).join(';'));
  const url=URL.createObjectURL(new Blob(['\ufeff',[fields.join(';'),...lines].join('\r\n')],{type:'text/csv;charset=utf-8'}));
  element('a','',{href:url,download:'vectrahorizon-1.6.2-'+unit+'.csv'}).click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function median(rows,get){
  const sorted=rows.map(get).sort((a,b)=>a-b);
  const half=Math.floor(sorted.length/2);
  if(!sorted.length || !sorted.every(Number.isFinite)) throw Error('Série inválida');
  return sorted.length%2?sorted[half]:(sorted[half-1]+sorted[half])/2;
}
const fps = row => row.quadros / row.segundos;
function raceSummary(rows,enabled) {
  const group=rows.filter(row=>row.enabled===enabled);
  return {
    name:enabled?'Ligado':'Desligado',count:group.length,
    ram:median(group,r=>r.browser.ram),vram:median(group,r=>r.browser.vram),
    cpu:median(group,r=>r.browser.cpu),fps:median(group,fps),
    p95:median(group,r=>r.p95_ms)
  };
}
function raceTable(title,rows){
  const {wrapper,body}=grid(title,['Modo externo','Corridas','FPS do jogo','RAM ('+unit+')','VRAM ('+unit+')','CPU (%)','p95 (ms)']);
  for (const enabled of [false,true]){
    const m=raceSummary(rows,enabled);
    addRow(body,m.name,[m.count,fmt(m.fps),memory(m.ram),memory(m.vram),fmt(m.cpu,3),fmt(m.p95,3)]);
  }
  return wrapper;
}
function pairedTable(title,rows){
  const {wrapper,body}=grid(title,['Par','Desligado','Ligado','Diferença (FPS)']);
  for(const off of rows.filter(r=>!r.enabled)){
    const on=rows.find(r=>r.enabled && r.run===off.run);
    const change=fps(on)-fps(off);
    addRow(body,String(off.run),[fmt(fps(off)),fmt(fps(on)),(change>0?'+':'')+fmt(change)]);
  }
  return wrapper;
}
function raceOverview(data){
  const {wrapper,body}=grid('SuperTuxKart · Mediana de FPS com dez abas',['Teste','Pares','Desligado','Ligado','Diferença']);
  const series=[['Original',data.final],['Repetição',data.repeticao],['Espera de 10 s',data.estavel]];
  for(const [name,rows] of series){
    const off=raceSummary(rows,false);
    const on=raceSummary(rows,true);
    const delta=(on.fps/off.fps-1)*100;
    addRow(body,name,[off.count,fmt(off.fps),fmt(on.fps),(delta>0?'+':'')+fmt(delta,1)+'%']);
  }
  return wrapper;
}
function renderGames(data){
  const ref=data.preliminar.filter(r=>r.version==='1.6.1');
  const early=data.preliminar.filter(r=>r.version==='1.6.2');
  byId('anteriores').replaceChildren(raceTable('1.6.1 · Primeira série',ref),raceTable('1.6.2 · Compilação preliminar',early));
  byId('pares').replaceChildren(raceTable('1.6.2 · Teste publicado anteriormente',data.final),
    pairedTable('FPS do jogo · Teste publicado anteriormente',data.final),
    raceTable('1.6.2 · Repetição',data.repeticao),
    pairedTable('FPS do jogo · Repetição',data.repeticao));
  const control=data.controle.map(fps);
  byId('controle').replaceChildren(element('p',
    'Sem abrir a instância de teste do Vectra, o jogo marcou '+control.map(n=>fmt(n)).join(' / ')+
    ' FPS. Essas quatro corridas mostram a variação com os demais aplicativos do PC abertos. Elas ficaram fora da comparação entre os modos.',{className:'scenario'}));
  const regular=[...data.final,...data.repeticao];
  const off=raceSummary(regular,false),on=raceSummary(regular,true);
  byId('corridas').replaceChildren(raceOverview(data),element('p',
    'Nas duas séries sem espera, a mediana da RAM privada do navegador foi de '+memory(off.ram)+' '+unit+
    ' com o modo desligado e '+memory(on.ram)+' '+unit+' com ele ligado. A VRAM do processo gráfico ficou em '+
    memory(off.vram)+' '+unit+' nos dois casos.',{className:'scenario'}));
  byId('estavel').replaceChildren(raceTable('1.6.2 · Jogo aberto após dez segundos',data.estavel),
    pairedTable('FPS do jogo · Após a espera',data.estavel));
}
function setUnit(next) {
  if (!Object.hasOwn(sizes,next)) return;
  unit=next;
  for(const input of units) input.value=unit;
  byId('file-size').textContent=fmt(Number(byId('file-size').dataset.bytes) / sizes[unit],precision())+' '+unit;
  if(study) render(study);
  if(races) renderGames(races);
}
for(const input of units){
  input.parentElement.hidden=false;
  input.addEventListener('change',()=>setUnit(input.value));
}
setUnit('MB');
async function games(){
  const response=await fetch('dados/corridas.json');
  if(!response.ok) throw Error('Sem corridas');
  const data=await response.json();
  renderGames(data);
  races=data;
}
games().catch(()=>{
  byId('corridas').textContent='Tabela indisponível. Consulte as corridas no JSON ou o relatório original abaixo.';
});
async function compare(){
  const response = await fetch('dados/resultados.json');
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
  byId('metodo').textContent = data.metodologia.replace('em MiB são','no arquivo original (MiB) são');
  const versions = new Set(data.resultados.map(r=>r.navegador+' '+r.versao));
  byId('versoes').append(element('p',[...versions,'WebView2 '+data.ambiente.webview2].join(' · ')));
  if (data.falhas?.length) byId('falhas').append(element('p','Tentativas interrompidas ou inválidas foram excluídas da tabela. Consulte os detalhes no arquivo de dados.'));
  render(data);
  study=data;
  for(const input of [metric,scope]) input.addEventListener('change',()=>render(data));
  byId('csv').addEventListener('click',()=>csv(data.resultados));
  byId('controles').hidden = false;
}
compare().catch(()=>{
  byId('estado').textContent = 'Não foi possível abrir a tabela. Recarregue a página ou use o arquivo JSON abaixo.';
});
const menu = byId('menu');
async function showPrisma(){
  const response=await fetch('labs/seguranca/comparativo.json?v=4',{credentials:'omit'});
  if (!response.ok) throw new Error('Medições indisponíveis');
  const {browsers}=await response.json();
  const selector=byId('prisma-select');
  const buttons=[...selector.querySelectorAll('button')];
  const metrics=[
    ['Espaços simulados ocultos', b=>['banner','slot','unit','sponsored'].filter(id=>b.profile[id]==='hidden').length],
    ['Arquivos de teste executados', b=>['adscript','auction','generic','stats'].filter(id=>b.profile[id]==='loaded').length],
    ['15 verificações · mediana em ms', b=>b.times.map(t=>t.controls).sort((a,c)=>a-c)[Math.floor(b.rounds/2)]]
  ];
  function show(index){
    const [title,read]=metrics[index];
    const values=browsers.map(read);
    const max=index===2 ? Math.max(1,...values) : 4;
    byId('prisma-title').textContent=title;
    byId('prisma-demo').replaceChildren(...browsers.map((b,i)=>{
      const item=element('div');
      item.className='lab-bar';
      const name=b.title.split(' ')[0];
      const meter=document.createElement('meter');
      meter.max=max;
      meter.value=values[i];
      meter.setAttribute('aria-label',name+' · '+title);
      item.append(element('span',name),meter,element('b',values[i].toLocaleString('pt-BR')+(index===2?' ms':' de 4')));
      return item;
    }));
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>show(i)));
  show(0);
  selector.hidden=false;
}
showPrisma().catch(()=>{byId('prisma-demo').textContent='Abra o Prisma para consultar os dados.';});
async function showWaves(){
  const response = await fetch('dados/ondas.json',{credentials:'omit'});
  if (!response.ok) throw new Error('Medições indisponíveis');
  const {stages,runs} = await response.json();
  const selector = byId('wave-select');
  const chart = byId('wave-demo');
  const buttons = [...selector.querySelectorAll('button')];
  const number = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
  function show(index){
    const samples = runs[index].wavesMiBFpsP95;
    chart.replaceChildren(...samples.map(([,fps],i)=>{
      const item = document.createElement('div');
      const label = document.createElement('span');
      label.textContent = stages[i];
      const meter = document.createElement('meter');
      meter.max = 150;
      meter.value = fps;
      meter.setAttribute('aria-label',stages[i]+' em FPS');
      const value = document.createElement('b');
      value.textContent = number.format(fps);
      item.className = 'lab-bar';
      item.append(label,meter,value);
      return item;
    }));
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
  }
  buttons.forEach((btn,i)=>btn.addEventListener('click',()=>show(i)));
  show(0);
  selector.hidden = false;
}
showWaves().catch(()=>{
  byId('wave-demo').textContent = 'Gráfico indisponível. Consulte a tabela no histórico.';
});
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
