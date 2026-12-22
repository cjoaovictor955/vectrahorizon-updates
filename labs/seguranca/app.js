import {checks, runChecks} from './checks.js';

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
$('helpBtn').onclick = () => document.querySelector('dialog').showModal();

let controller = null;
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
  $('done').textContent = results.size;
  $('total').textContent = 'de ' + checks.length + ' testes';
  $('progress').setAttribute('stroke-dasharray', (results.size/checks.length*100) + ' 100');
  $('save').disabled = results.size !== checks.length;
  $('start').querySelector('span').textContent = controller ? 'Cancelar' : results.size ? 'Testar de novo' : 'Iniciar teste';
  $('start').querySelector('use').setAttribute('href',controller ? '#chev' : '#scan');
}

const report = () => ({
  test:'Prisma', version:1,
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
  controller = new AbortController();
  announce('Executando as verificações neste navegador…');
  draw();
  try {
    await runChecks(item => { results.set(item.id,item); draw(); },controller.signal);
    if (controller.signal.aborted) {
      results.clear();
      announce('Teste cancelado. Os quadros temporários foram removidos.');
    } else {
      const num = status => [...results.values()].filter(item => item.status === status).length;
      announce('Teste concluído. '+num('pass')+' confirmados · '+num('warn')+' alertas · '+num('info')+' informativos · '+num('skip')+' inconclusivos.');
      for (const {folder,items} of groups) {
        if (items.some(item => ['skip','warn'].includes(results.get(item.id)?.status))) folder.open = true;
      }
    }
  } catch {
    results.clear();
    announce('Não foi possível concluir. Confira se os arquivos do teste estão acessíveis e tente novamente.');
  } finally {
    controller = null;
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
  if (data?.test !== 'Prisma' || data.version !== 1 || !Array.isArray(data.results) ||
      data.results.length !== checks.length) throw new Error('Formato');
  const items = new Map(data.results.map(item => [item.id,item.status]));
  for (const {id} of checks) {
    if (!Object.hasOwn(names,items.get(id)) || typeof items.get(id) !== 'string') throw new Error('Valor');
  }
  return items;
}
function matrix() {
  const columns = [...lab, ...imported];
  if (results.size === checks.length) columns.unshift({title:'Este teste',data:validate(report())});
  $('remove').hidden = !imported.length;
  const table = $('matrix');
  table.replaceChildren();
  if (!columns.length) return;
  const head = table.createTHead().insertRow();
  for (const label of ['Verificação',...columns.map(c => c.title)]) {
    const th = make('th',label);
    th.scope = 'col';
    head.append(th);
  }
  const body = table.createTBody();
  for (const check of checks) {
    const row = body.insertRow();
    const th = make('th',check.title);
    th.scope = 'row';
    row.append(th);
    for (const col of columns) {
      const badge = make('span');
      tag(badge, col.data.get(check.id));
      row.insertCell().append(badge);
    }
  }
}
async function loadTable() {
  matrix();
  if (requested) return;
  requested = true;
  $('method').textContent = 'Carregando o comparativo…';
  try {
    const response = await fetch('comparativo.json',{credentials:'omit',signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error();
    const study = await response.json();
    lab = study.browsers.map(b => ({title:b.title,data:validate(b)}));
    $('method').textContent = study.method;
    matrix();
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
    const data = validate(JSON.parse(await file.text()));
    imported.push({title:'Importado '+(imported.length+1),data});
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
for (const link of document.querySelectorAll('.views a,.vpn-card')) {
  link.onclick = event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (link.hash !== location.hash) history.pushState(null,'',link.hash);
    view();
    if (link.classList.contains('vpn-card')) document.querySelector('.views a[href="#vpn"]').focus();
  };
}
window.addEventListener('popstate', view);
view();
draw();

// One voluntary request per address family. Never send the baseline to the second endpoint.
let readings = {}, pending, show = false;
async function ip(family,signal) {
  const host = family === 4 ? 'api.ipify.org' : 'api6.ipify.org';
  const res = await fetch('https://'+host+'?format=json',{
    signal, credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',redirect:'error'
  });
  if (!res.ok) throw new Error();
  const {ip} = await res.json();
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
