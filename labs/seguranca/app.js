import {checks} from './checks.js?v=3';
import {benchmark,stages,median,validateTimes} from './benchmark.js';
import {prepareTraining} from './training.js';
import {fields as observations, label, combine} from './profile.js?v=4';

const $ = id => document.getElementById(id);
const names = {pass:'Confirmado', warn:'Atenção', info:'Informativo', skip:'Inconclusivo'};
const categories = {
  Isolamento: ['layers','Isolamento entre páginas'],
  Conteúdo: ['code','Proteção de conteúdo'],
  Privacidade: ['lock','Privacidade e permissões'],
  Conexão: ['globe','Conexões e transporte']
};
const make = (name, text, className) => {
  const el = document.createElement(name);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
};
const glyph = id => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use = document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#'+id);
  svg.append(use);
  svg.setAttribute('aria-hidden','true');
  return svg;
};
const tag = (el, status, text) => {
  el.className = 'tag ' + (status || '');
  el.textContent = text || names[status] || 'Pendente';
};
const announce = text => { $('notice').textContent = text; };
const groups = [], fields = new Map();
const results = new Map();
for (const [group,[icon,title]] of Object.entries(categories)) {
  const items = checks.filter(check => check.group === group);
  const folder = make('details'), summary = make('summary');
  const badge = make('span'), box = make('div'), logo = make('span', null,'icon');
  logo.append(glyph(icon));
  box.append(make('b', title), make('small', items.length + ' verificações'));
  summary.append(logo, box, badge, glyph('chev'));
  folder.append(summary);
  for (const item of items) {
    const row = make('article', null, 'result');
    const line = make('div', null, 'row');
    const chip = make('span'), evidence = make('p', null,'evidence');
    evidence.hidden = true;
    line.append(make('b',item.title),chip);
    row.append(line, make('p',item.description), evidence);
    folder.append(row);
    fields.set(item.id, {chip, evidence});
  }
  groups.push({folder, items, badge});
  folder.ontoggle = () => {
    $('expand').textContent = groups.every(g => g.folder.open) ? 'Recolher tudo' : 'Expandir tudo';
  };
  $('groups').append(folder);
}

$('expand').onclick = () => {
  const shouldOpen = groups.some(g => !g.folder.open);
  groups.forEach(g => { g.folder.open = shouldOpen; });
};
$('helpBtn').onclick = () => $('guide').showModal();
prepareTraining();

let controller = null;
let repetitions = 1;
let completedRounds = 0;
const directives = ['script-src','connect-src','base-uri','img-src','style-src','worker-src'];
const hits = new Map();

function showSignals() {
  $('signals').hidden = !results.size;
  $('signalList').replaceChildren();
  let confirmed = 0;
  for (const id of directives) {
    const n = hits.get(id) || 0;
    confirmed += n;
    $('signalList').append(make('dt', id), make('dd', n+' / '+repetitions));
  }
  $('signalTotal').textContent = confirmed+' de '+directives.length*repetitions;
}

// Preserve the most serious observation, even if a later run succeeds.
const priority = {pass:0, info:1, skip:2, warn:3};
function record(item, round) {
  if (directives.includes(item.id) && item.status === 'pass') {
    hits.set(item.id, (hits.get(item.id) || 0) + 1);
  }
  const previous = results.get(item.id);
  if (!previous || priority[item.status] > priority[previous.status]) {
    results.set(item.id, {...item, detail: repetitions === 1 ? item.detail :
      'Rodada '+round+' · '+item.detail});
  }
}
function draw() {
  const counts = {pass:0,warn:0,info:0,skip:0};
  for (const [id,field] of fields) {
    const result = results.get(id);
    tag(field.chip,result?.status);
    field.evidence.hidden = !result;
    field.evidence.textContent = result?.detail || '';
    if (result) counts[result.status]++;
  }
  for (const [status,n] of Object.entries(counts)) $(status).textContent = n;
  for (const {items,badge} of groups) {
    const list = items.map(i => results.get(i.id)?.status);
    if (list.includes('warn')) tag(badge,'warn');
    else if (list.includes('skip')) tag(badge,'skip');
    else if (list.includes(undefined)) tag(badge, null, controller ? 'Em teste' : 'Pendente');
    else tag(badge, list.includes('pass') ? 'pass' : 'info', 'Concluído');
  }
  const done = controller ? completedRounds * checks.length : results.size * repetitions;
  $('done').textContent = done;
  $('total').textContent = 'de ' + checks.length * repetitions + ' testes';
  $('progress').setAttribute('stroke-dasharray', (done/(checks.length*repetitions)*100) + ' 100');
  $('save').disabled = !!controller || results.size !== checks.length;
  $('start').querySelector('span').textContent = controller ? 'Cancelar' : results.size ? 'Testar de novo' : 'Iniciar teste';
  $('start').querySelector('use').setAttribute('href',controller ? '#chev' : '#scan');
}

const profiles = [];
const timings = [];
const milliseconds = new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
function timeTable(table,columns){
  table.replaceChildren();
  if(!columns.length)return;
  const head=table.createTHead().insertRow();
  for(const title of ['Etapa',...columns.map(c=>c.title)]){
    const cell=make('th',title);
    cell.scope='col';
    head.append(cell);
  }
  const body=table.createTBody();
  for(const [key,title] of Object.entries(stages)){
    const row=body.insertRow();
    const th=make('th',title);
    th.scope='row';
    row.append(th);
    for(const column of columns){
      const cell=row.insertCell();
      cell.dataset.browser=column.title;
      cell.textContent=column.times ? milliseconds.format(median(column.times,key))+' ms' : '—';
    }
  }
}
function showProfile() {
  const profile = combine(profiles);
  $('latency').textContent=milliseconds.format(median(timings,'controls'))+' ms nas verificações · '+
    milliseconds.format(median(timings,'total'))+' ms na rodada completa'+(repetitions>1?' (medianas)':'');
  const rounds=timings.map((times,i)=>({title:'Rodada '+(i+1),times:[times]}));
  if(timings.length>1) rounds.unshift({title:'Mediana',times:timings});
  timeTable($('ownTimes'),rounds);
  const values = Object.values(profile);
  const tiles = $('tiles'), list = $('breakdown');
  tiles.replaceChildren();
  list.replaceChildren();
  for (const [state,caption,group] of [
    ['loaded','Arquivos executados','Arquivos de teste'],
    ['hidden','Espaços ocultos','Espaços de anúncio'],
    ['granted','Permissões concedidas','Permissões deste site']
  ]) {
    const tile = make('div');
    const sample = observations.filter(f=>f.group===group).map(f=>profile[f.id]);
    const known = sample.filter(x=>!['unknown','mixed'].includes(x));
    tile.append(make('strong',known.length ? known.filter(x=>x===state).length+' de '+known.length : '—'),make('span',caption));
    tiles.append(tile);
  }
  const granted = observations.filter(f=>profile[f.id]==='granted').map(f=>f.title.toLowerCase());
  $('advice').textContent = [
    granted.length ? 'Este site já tem permissão para '+granted.join(', ')+'. Revise os acessos nas configurações do navegador.' : 'A consulta não ativou sensores nem leu a área de transferência.',
    values.includes('mixed') || values.includes('unknown') ? 'Os totais excluem itens sem medição estável.' : '',
    'Os arquivos são inofensivos. Uma falha de carga isolada não prova bloqueio.'
  ].filter(Boolean).join(' ');
  for(const field of observations){
    const row = make('div');
    row.append(make('span',field.title),make('b',label(field,profile[field.id])));
    list.append(row);
  }
  $('observations').hidden = false;
}
const report = () => ({
  test:'Prisma', version:4, rounds:repetitions, profile:combine(profiles),times:timings,
  results:checks.map(({id}) => ({id, status:results.get(id).status}))
});
$('start').disabled = false;
$('start').onclick = async () => {
  if (controller) {
    controller.abort();
    return;
  }
  if ($('testes').hidden) {
    history.replaceState(null,'','#testes');
    view();
  }
  results.clear();
  profiles.length = 0;
  timings.length = 0;
  $('observations').hidden = true;
  hits.clear();
  repetitions = $('intense').checked ? 5 : 1;
  completedRounds = 0;
  $('intense').disabled = $('practice').disabled = true;
  $('save').disabled = true;
  if (!$('comparar').hidden) matrix();
  showSignals();
  controller = new AbortController();
  announce('Executando as verificações neste navegador…');
  draw();
  try {
    for (let round=1; round<=repetitions && !controller.signal.aborted; round++) {
      announce('Rodada '+round+' de '+repetitions+' · Verificações locais em andamento…');
      const {profile,times} = await benchmark(item => record(item, round),controller.signal);
      if (controller.signal.aborted) break;
      profiles.push(profile);
      timings.push(times);
      completedRounds = round;
      showSignals();
      draw();
      if (round < repetitions && !controller.signal.aborted) {
        await new Promise(resolve => setTimeout(resolve, 280));
      }
    }
    if (controller.signal.aborted) {
      results.clear();
      hits.clear();
      announce('Teste cancelado. Os quadros temporários foram removidos.');
    } else {
      showProfile();
      const summary = Object.entries(names).map(([status, label]) => {
        const n = [...results.values()].filter(item => item.status === status).length;
        const word = status === 'warn' ? 'alerta' : label.toLowerCase();
        return n+' '+word+(n === 1 ? '' : 's');
      });
      announce((repetitions === 1 ? 'Teste concluído. ' : '5 rodadas concluídas. ')+summary.join(' · '));
      for (const {folder,items} of groups) {
        if (items.some(item => ['skip','warn'].includes(results.get(item.id)?.status))) folder.open = true;
      }
    }
  } catch {
    results.clear();
    announce('Não foi possível concluir. Confira se os arquivos do teste estão acessíveis e tente novamente.');
  } finally {
    controller = null;
    $('intense').disabled = $('practice').disabled = false;
    showSignals();
    draw();
    if (!$('comparar').hidden) matrix();
  }
};
$('save').onclick = () => {
  if ($('save').disabled) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}));
  const link = make('a');
  link.href = url;
  link.download = 'prisma-'+Date.now()+'.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),30000);
};

// Only fixed control IDs and categorical results cross the import/export boundary.
const imported = [];
let lab = [], requested = false;
function validate(data) {
  if (data?.test !== 'Prisma' || ![1,2,3,4].includes(data.version) || !Array.isArray(data.results)) throw new Error('Formato');
  if(data.version===4) validateTimes(data.times,data.rounds);
  if (data.version >= 2 && ![1,3,5].includes(data.rounds)) throw new Error('Rodadas');
  const required = data.version === 1 ? checks.filter(c => !['img-src','style-src','worker-src'].includes(c.id)) : checks;
  if (data.results.length !== required.length) throw new Error('Quantidade');
  const items = new Map(data.results.map(item => [item.id,item.status]));
  for (const {id} of required) {
    if (!Object.hasOwn(names,items.get(id)) || typeof items.get(id) !== 'string') throw new Error('Valor');
  }
  if(data.version >= 3) {
    for (const field of observations) {
      const value = data.profile?.[field.id];
      if(typeof value !== 'string' || !(Object.hasOwn(field.labels,value) || ['mixed','unknown'].includes(value))) throw new Error('Perfil');
      items.set('profile/'+field.id,value);
    }
  }
  return items;
}
function matrix() {
  const columns = [...lab, ...imported];
  if (!controller && results.size === checks.length) columns.unshift({title:'Este teste · '+repetitions+'×',data:validate(report()),times:timings});
  timeTable($('times'),columns);
  $('remove').hidden = !imported.length;
  const table = $('matrix');
  table.replaceChildren();
  $('diffCount').textContent = '';
  $('noDiff').hidden = true;
  if (!columns.length) return;
  const head = table.createTHead().insertRow();
  for (const label of ['Verificação',...columns.map(c => c.title)]) {
    const th = make('th',label);
    th.scope = 'col';
    head.append(th);
  }
  const body = table.createTBody();
  let count = 0, group;
  const rows = [...observations.map(field=>({...field,id:'profile/'+field.id})),
    ...checks.map(check=>({...check,group:'Controles e contexto'}))];
  for (const check of rows) {
    const measured = columns.map(c=>c.data.get(check.id)).filter(v=>v && v !== 'unknown');
    const different = new Set(measured).size > 1;
    if (different) count++;
    if ($('different').checked && !different) continue;
    if (group !== check.group) {
      group = check.group;
      const heading = make('th',group,'group');
      heading.colSpan = columns.length+1;
      body.insertRow().append(heading);
    }
    const row = body.insertRow();
    if (different) row.className = 'distinct';
    const th = make('th',check.title);
    th.scope = 'row';
    row.append(th);
    for (const col of columns) {
      const badge = make('span');
      if (check.labels) badge.textContent = label(check,col.data.get(check.id));
      else if (col.data.has(check.id)) tag(badge, col.data.get(check.id));
      else tag(badge, null, 'Sem medição');
      const cell = row.insertCell();
      cell.dataset.browser = col.title;
      cell.append(badge);
    }
  }
  $('diffCount').textContent = count+' '+(count===1?'diferença observada':'diferenças observadas');
  $('noDiff').hidden = !$('different').checked || count > 0;
}
$('different').onchange = matrix;
async function loadTable() {
  matrix();
  if (requested) return;
  requested = true;
  $('method').textContent = 'Carregando o comparativo…';
  try {
    const response = await fetch('comparativo.json?v=172',{mode:'same-origin',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error();
    const study = await boundedJSON(response, 256 * 1024);
    const columns = rows => rows.map(b => ({title:b.title,data:validate(b),times:b.version===4?b.times:null}));
    const normal = columns(study.browsers);
    const alternate = columns(study.controlsByOrigin.withException);
    const changeOrigin = () => {
      const enabled = $('exception').checked;
      lab = enabled ? alternate : normal;
      $('sourceHost').textContent = 'Laboratório · ' + (enabled ? '127.0.0.1' : '127.0.0.2');
      matrix();
    };
    $('exception').onchange = changeOrigin;
    $('originChoice').hidden = false;
    $('method').textContent = study.method;
    changeOrigin();
  } catch {
    requested = false;
    $('method').textContent = 'Não foi possível carregar a tabela do laboratório. Você ainda pode comparar relatórios locais.';
  }
}
$('import').onclick = () => $('file').click();
$('file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  if (imported.length >= 4) return announce('Limite de quatro importações. Remova os relatórios anteriores para continuar.');
  try {
    if (file.size > 16384) throw new Error();
    const parsed = JSON.parse(await file.text());
    const data = validate(parsed);
    const rounds = parsed.version >= 2 ? parsed.rounds : 1;
    imported.push({title:'Importado '+(imported.length+1)+' · '+rounds+'×',data,times:parsed.version===4?parsed.times:null});
    matrix();
    announce('Relatório adicionado apenas nesta aba.');
  } catch { announce('Escolha um relatório JSON compatível, exportado pelo Prisma.'); }
};
$('remove').onclick = () => { imported.length=0; matrix(); announce('Relatórios removidos.'); };

function view() {
  const id = ['#comparar','#vpn'].includes(location.hash) ? location.hash.slice(1) : 'testes';
  for (const link of document.querySelectorAll('.views a')) {
    const name = link.hash.slice(1);
    $(name).hidden = id !== name;
    if (name === id) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
  if (id === 'comparar') loadTable();
  announce('');
}
for (const link of document.querySelectorAll('.views a,.vpn-card,#compareNow')) {
  link.onclick = event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (link.hash !== location.hash) history.pushState(null,'',link.hash);
    view();
    if (link.id === 'compareNow') {
      document.querySelector('.views a[href="#comparar"]').focus();
      document.querySelector('.views').scrollIntoView();
    }
    if (link.classList.contains('vpn-card')) document.querySelector('.views a[href="#vpn"]').focus();
  };
}
window.addEventListener('popstate', view);
view();
draw();

// One voluntary request per address family. Never send the baseline to the second endpoint.
let readings = {}, pending, show = false;
async function boundedJSON(response, limit) {
  if (!response.ok || !response.body) throw Error('Resposta indisponível');
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal:true});
  let text = '';
  try {
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      limit -= value.byteLength;
      if (limit < 0) throw Error('Resposta acima do limite');
      text += decoder.decode(value, {stream:true});
    }
  } catch (error) {
    await reader.cancel();
    throw error;
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(text + decoder.decode());
}
async function ip(family,signal) {
  const host = family === 4 ? 'api.ipify.org' : 'api6.ipify.org';
  const res = await fetch('https://'+host+'?format=json',{
    signal, credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',redirect:'error'
  });
  if (!res.ok) throw new Error();
  const {ip} = await boundedJSON(res, 1024);
  if (typeof ip !== 'string' || ip.length > 45) throw new Error();
  if (family === 4 && /^(\d{1,3}\.){3}\d{1,3}$/.test(ip) && ip.split('.').every(o => +o<=255)) return ip;
  if (family === 6 && /^[0-9a-f:]+$/i.test(ip) && ip.includes(':')) return new URL('https://['+ip+']/').hostname.slice(1,-1);
  throw new Error();
}
function display() {
  for (const id of ['first','last']) {
    const data = readings[id];
    $(id).textContent = !data ? 'Sem leitura' : [4,6].map((f,i) => 'IPv'+f+' · '+(!data[i] ? 'Indisponível' : show ? data[i] : 'Oculto')).join('\n');
  }
  $('reveal').setAttribute('aria-pressed',String(show));
  $('reveal').textContent = show ? 'Ocultar endereços' : 'Mostrar endereços';
  if (readings.first && readings.last) {
    $('verdict').textContent = [4,6].map((f,i) => 'IPv'+f+' · '+(
      !readings.first[i] || !readings.last[i] ? 'Sem comparação' :
      readings.first[i] === readings.last[i] ? 'Mesmo endereço' : 'Endereço mudou'
    )).join('   /   ');
  }
}
async function read(key) {
  if (pending) return;
  const task = pending = new AbortController();
  const timer = setTimeout(() => task.abort(),8000);
  $('read1').disabled = $('read2').disabled = true;
  $('verdict').textContent = 'Consultando IPv4 e IPv6…';
  try {
    const data = await Promise.allSettled([ip(4,task.signal),ip(6,task.signal)]);
    if (task !== pending) return;
    readings[key] = data.map(r => r.value || null);
    if (key === 'first') delete readings.last;
    $('verdict').textContent = readings[key].some(Boolean) ? 'Leitura concluída.' : 'Sem resposta do serviço. A rede pode estar filtrando os pedidos.';
    display();
  } finally {
    clearTimeout(timer);
    if (task === pending) {
      pending = null;
      $('read1').disabled = $('read2').disabled = false;
    }
  }
}
function reset() {
  pending?.abort();
  pending = null;
  show = false;
  readings = {};
  $('read1').disabled = $('read2').disabled = false;
  $('verdict').textContent = '';
  display();
}
$('read1').onclick = () => read('first');
$('read2').onclick = () => read('last');
$('clear').onclick = reset;
$('reveal').onclick = () => { show = !show; display(); };
window.addEventListener('pagehide', () => {reset();controller?.abort();});
document.addEventListener('visibilitychange', () => { if (document.hidden) controller?.abort(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('guide').open) controller?.abort();
});


// Refuse interactions inside a frame, including keyboard activation.
if (window.self !== window.top) {
  document.body.inert = true;
  const notice = document.createElement('p');
  notice.textContent = 'Para sua segurança, abra esta página diretamente em uma nova aba.';
  document.body.prepend(notice);
  for (const child of document.body.children) if (child !== notice) child.hidden = true;
}
