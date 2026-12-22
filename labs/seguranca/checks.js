// Os testes ativos usam somente recursos estáticos desta pasta.
const fixtures = new URL('./fixtures/', import.meta.url);
const sample = new URL('sample.js', fixtures).href;
const picture = new URL('pixel.svg', fixtures).href;
const sheet = new URL('control.css', fixtures).href;
const workerFile = new URL('worker.js', fixtures).href;
// SHA-384 dos bytes exatos de sample.js (sem quebra de linha final).
const integrity = 'sha384-omFriXa9NQ6OcEXCvnqzv1JZ6++2K8dqcpi5Y144SMvubyttzL7zkoyDnDOSV7JL';
const timeout = 5000;

const pass = detail => ({ status: 'pass', detail });
const warn = detail => ({ status: 'warn', detail });
const info = detail => ({ status: 'info', detail });
const skip = detail => ({ status: 'skip', detail });

export const checks = [
  { id: 'worker-src', group: 'Isolamento', title: 'Processamento em segundo plano', description: 'Um worker de teste envia uma única confirmação e termina. O quadro restrito deve impedir sua criação.' },
  { id: 'style-src', group: 'Conteúdo', title: 'Alteração de estilos', description: 'Confere se uma folha de estilos local só consegue definir uma propriedade no quadro permitido.' },
  { id: 'img-src', group: 'Conexão', title: 'Imagem de rastreamento simulada', description: 'Uma imagem local de 3 × 2 pixels, sem identificador, testa o bloqueio de imagens. Nenhum rastreador participa.' },
  { id: 'origin', group: 'Isolamento', title: 'Origem do quadro', description: 'Compara o acesso ao documento comum e ao mesmo documento em sandbox.' },
  { id: 'scripts', group: 'Isolamento', title: 'Scripts em sandbox', description: 'Confere se um quadro sem permissão para scripts exibe a alternativa sem JavaScript.' },
  { id: 'session', group: 'Isolamento', title: 'Dados da sessão', description: 'Grava e remove um marcador temporário no controle e verifica se a origem isolada recusa o armazenamento.' },
  { id: 'policy', group: 'Isolamento', title: 'Política de permissões', description: 'Compara o estado da permissão de localização em quadros com e sem restrição explícita.' },
  { id: 'script-src', group: 'Conteúdo', title: 'Scripts sob CSP', description: 'Tenta carregar um script local inofensivo em dois documentos com políticas diferentes.' },
  { id: 'base-uri', group: 'Conteúdo', title: 'Endereço base', description: 'Confere se a política de conteúdo impede a troca da base usada para resolver links relativos.' },
  { id: 'sri', group: 'Conteúdo', title: 'Integridade de scripts', description: 'Carrega o mesmo arquivo com um hash SHA-384 correto e outro divergente para testar o SRI.' },
  { id: 'referrer', group: 'Privacidade', title: 'Referência de navegação', description: 'Compara o que dois quadros locais recebem com as políticas origin e no-referrer.' },
  { id: 'permissions', group: 'Privacidade', title: 'Permissões deste site', description: 'Consulta os estados de câmera, microfone e localização sem pedir acesso ou ativar sensores.' },
  { id: 'gpc', group: 'Privacidade', title: 'Global Privacy Control', description: 'Consulta a preferência de privacidade GPC que o navegador expõe à página.' },
  { id: 'connect-src', group: 'Conexão', title: 'Conexões sob CSP', description: 'Compara uma leitura local permitida e outra proibida pela política de conteúdo.' },
  { id: 'context', group: 'Conexão', title: 'Contexto seguro', description: 'Consulta o protocolo da página e a classificação de confiança atribuída pelo navegador.' },
];

function loadFrame(signal, { file = 'control', sandbox, denyLocation = false, referrer = 'no-referrer' } = {}) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Verificação local';
    frame.referrerPolicy = referrer;
    if (sandbox) frame.setAttribute('sandbox', sandbox);
    if (denyLocation) frame.allow = "geolocation 'none'";
    frame.src = new URL(file + '.html?v=3', fixtures).href;

    signal.addEventListener('abort', () => frame.remove(), { once: true });
    if (sandbox === 'allow-scripts') {
      // Um evento load também ocorre em erros de navegação. Exigir resposta
      // do quadro específico, com origem opaca e formato conhecido.
      window.addEventListener('message', event => {
        if (event.source !== frame.contentWindow || event.origin !== 'null') return;
        if (event.data?.test !== 'vectra-sandbox') return;
        if (!['denied', 'accessible', 'unknown'].includes(event.data.storage)) return;
        resolve({ frame, storage: event.data.storage });
      }, { signal });
    }
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      if (!doc && sandbox === 'allow-scripts') return;
      if (doc?.URL !== frame.src || doc.documentElement?.dataset.lab !== file) {
        reject(new Error('Documento de controle indisponível.'));
      } else {
        resolve({ frame, doc });
      }
    }, { once: true, signal });
    document.body.append(frame);
  });
}

function sessionControl(win) {
  const key = 'vectra-lab-' + crypto.getRandomValues(new Uint32Array(4)).join('-');
  try {
    const store = win.sessionStorage;
    if (store.getItem(key) !== null) return false;
    store.setItem(key, 'ok');
    try {
      if (store.getItem(key) !== 'ok') return false;
    } finally {
      store.removeItem(key);
    }
    return store.getItem(key) === null;
  } catch {
    return false;
  }
}

async function permission(win, name) {
  try {
    const { state } = await win.navigator.permissions.query({ name });
    return ['granted', 'prompt', 'denied'].includes(state) ? state : null;
  } catch {
    // O suporte à consulta varia por permissão e por navegador.
    return null;
  }
}

async function permissionSummary() {
  const names = ['camera', 'microphone', 'geolocation'];
  const labels = ['Câmera', 'Microfone', 'Localização'];
  const states = await Promise.all(names.map(name => permission(window, name)));
  if (!states.some(Boolean)) return skip('O navegador não informou o estado dessas permissões.');
  const wording = { granted: 'permitida', prompt: 'sob consulta', denied: 'negada' };
  return info(states.map((state, i) => labels[i] + ' ' + (wording[state] || 'sem informação')).join(' · ') + '.');
}

async function permissionPolicy(regular, limited) {
  const states = await Promise.all([regular, limited].map(({ doc }) => permission(doc.defaultView, 'geolocation')));
  if (!states.every(Boolean)) return skip('A consulta de localização não está disponível nos dois quadros.');
  if (states[0] === 'denied') return skip('O controle já negava a localização. Não foi possível separar o efeito da política.');
  if (states[1] === 'denied') return pass('Só o quadro restrito indicou acesso negado. Nenhuma posição foi solicitada.');
  return info('A consulta não indicou bloqueio no quadro restrito. O acesso real à localização não foi solicitado.');
}

function runScript(doc, signal, hash) {
  return new Promise(resolve => {
    const script = doc.createElement('script');
    if (hash) script.integrity = hash;
    script.src = sample;
    script.addEventListener('load', () => resolve(script.dataset.ran === 'yes' ? 'ran' : 'unknown'), { once: true, signal });
    script.addEventListener('error', () => resolve(script.dataset.ran === 'yes' ? 'ran' : 'error'), { once: true, signal });
    doc.head.append(script);
  });
}

async function checkIntegrity(doc, signal) {
  if (!('integrity' in doc.createElement('script'))) return skip('O navegador não expõe o atributo de integridade.');
  const badHash = 'sha384-' + 'A'.repeat(64);
  const load = hash => runScript(doc, signal, hash);
  if (await load(integrity) !== 'ran') return skip('O script com o hash esperado não executou. Confira o arquivo de controle.');
  const mismatch = await load(badHash);
  if (mismatch === 'ran') return warn('O script executou mesmo com um hash divergente.');
  if (mismatch !== 'error' || await load(integrity) !== 'ran') return skip('Não foi possível confirmar que só o hash divergente falhou.');
  return pass('O script executou com o hash correto antes e depois da tentativa com hash divergente, que foi recusada.');
}

function changeBase(doc) {
  const base = doc.createElement('base');
  base.href = fixtures.href;
  doc.head.append(base);
  return doc.baseURI === fixtures.href ? 'ran' : doc.baseURI === doc.URL ? 'error' : 'unknown';
}

async function readSample(doc, signal) {
  try {
    const response = await doc.defaultView.fetch(sample, { credentials: 'omit', redirect: 'error', signal });
    return response.ok && response.url === sample ? 'ran' : 'unknown';
  } catch (error) {
    return error.name === 'TypeError' ? 'error' : 'unknown';
  }
}

function tryWorker(doc, signal) {
  return new Promise(resolve => {
    let worker;
    try {
      worker = new doc.defaultView.Worker(workerFile);
    } catch (err) {
      resolve(err.name === 'SecurityError' ? 'error' : 'unknown');
      return;
    }
    const finish = outcome => { worker.terminate(); resolve(outcome); };
    worker.onmessage = e => finish(e.data === 'prisma-worker' ? 'ran' : 'unknown');
    worker.onerror = () => finish('error');
    signal.addEventListener('abort', () => finish('unknown'), {once:true});
  });
}

function loadResource(doc, signal, image) {
  return new Promise(resolve => {
    const node = doc.createElement(image ? 'img' : 'link');
    node.addEventListener('error', () => resolve('error'), {once:true, signal});
    node.addEventListener('load', () => {
      const loaded = image ? node.naturalWidth === 3 && node.naturalHeight === 2 :
        doc.defaultView.getComputedStyle(doc.documentElement).getPropertyValue('--prisma-control').trim() === 'loaded';
      resolve(loaded ? 'ran' : 'unknown');
    }, {once:true, signal});
    if (image) {
      node.src = picture;
      doc.body.append(node);
    } else {
      node.rel = 'stylesheet';
      node.href = sheet;
      doc.head.append(node);
    }
  });
}

async function checkCsp({ control, restricted, signal }, directive, attempt, success, resource = sample) {
  const [{ doc: allowed }, { doc: denied }] = await Promise.all([control, restricted]);
  if (await attempt(allowed, signal) !== 'ran') return skip('A tentativa permitida falhou. O bloqueio não pôde ser avaliado.');
  // Um erro de rede isolado não prova que a CSP entrou em ação.
  const violation = new Promise(resolve => {
    denied.addEventListener('securitypolicyviolation', event => {
      if (!event.isTrusted || event.disposition !== 'enforce') return;
      const name = event.effectiveDirective;
      if (name !== directive && name !== directive + '-elem') return;
      if (directive !== 'base-uri' && event.blockedURI !== resource) return;
      resolve(pass(success));
    }, { signal });
  });
  const result = await attempt(denied, signal);
  if (result === 'ran') return warn('A operação também funcionou no documento com a restrição ' + directive + '.');
  if (result !== 'error') return skip('O resultado não permite confirmar o bloqueio.');
  return violation;
}

function connectionContext() {
  if (typeof window.isSecureContext !== 'boolean') return skip('O navegador não informou se considera a página um contexto seguro.');
  if (!window.isSecureContext) return warn('O navegador não considera esta página um contexto seguro. Alguns recursos podem estar indisponíveis.');
  if (location.protocol === 'https:') return info('Página em HTTPS e contexto seguro. Esta consulta não avalia a VPN nem inspeciona o certificado.');
  return info('Contexto considerado seguro sem HTTPS, como ocorre em servidores locais. Isso não comprova criptografia no transporte.');
}

const tests = {
  'worker-src': ctx => checkCsp(ctx, 'worker-src', tryWorker,
    'O worker respondeu no controle. O navegador confirmou o bloqueio por worker-src no outro quadro.', workerFile),
  'style-src': ctx => checkCsp(ctx, 'style-src', (doc, signal) => loadResource(doc, signal, false),
    'A folha de estilos só alterou o controle. O navegador registrou a recusa por style-src.', sheet),
  'img-src': ctx => checkCsp(ctx, 'img-src', (doc, signal) => loadResource(doc, signal, true),
    'Só o controle carregou a imagem. O navegador confirmou a recusa por img-src.', picture),
  async origin({ control, opaque }) {
    const [regular, isolated] = await Promise.all([control, opaque]);
    if (!regular.doc) return skip('O documento de controle não está acessível.');
    if (isolated.frame.contentDocument) return warn('O quadro em sandbox manteve um documento acessível à página.');
    return pass('O controle era legível. O quadro isolado respondeu com origem opaca e manteve seu documento inacessível.');
  },
  async scripts({ control, noScripts }) {
    const [{ doc }, { doc: limited }] = await Promise.all([control, noScripts]);
    if (doc.documentElement.dataset.ran !== 'yes' || doc.getElementById('disabled')) return skip('Não foi possível confirmar a execução no controle.');
    if (limited.documentElement.dataset.ran === 'yes') return warn('O marcador também executou no quadro sem permissão de scripts.');
    if (!limited.getElementById('disabled')) return skip('Não foi possível confirmar a alternativa sem JavaScript.');
    return pass('O script executou no controle. Só o quadro restrito exibiu o conteúdo de noscript.');
  },
  async session({ control, opaque }) {
    const [{ doc }, { storage }] = await Promise.all([control, opaque]);
    if (!sessionControl(doc.defaultView)) return skip('O controle não conseguiu gravar, ler e remover o marcador de sessão.');
    if (storage === 'accessible') return warn('O quadro em sandbox recebeu acesso à API de armazenamento.');
    if (storage !== 'denied') return skip('Não houve confirmação de recusa pelo navegador.');
    return pass('O controle gravou, leu e removeu o marcador. A origem opaca recebeu SecurityError ao acessar sessionStorage.');
  },
  async policy({ control, limited }) {
    return permissionPolicy(await control, await limited);
  },
  'script-src': ctx => checkCsp(ctx, 'script-src', runScript, 'O script executou no controle. No quadro restrito, o navegador confirmou o bloqueio por script-src.'),
  'base-uri': ctx => checkCsp(ctx, 'base-uri', changeBase, 'A base mudou apenas no controle. O navegador registrou um bloqueio por base-uri.'),
  async sri({ control, signal }) {
    return checkIntegrity((await control).doc, signal);
  },
  async referrer({ control, limited }) {
    const [{ doc }, { doc: hidden }] = await Promise.all([control, limited]);
    if (hidden.referrer) return warn('O quadro recebeu uma referência mesmo com a política no-referrer.');
    if (doc.referrer !== location.origin + '/') return skip('O controle não recebeu a origem esperada. Outra política pode reduzir a referência.');
    return pass('O controle recebeu apenas a origem. Com no-referrer, o documento não recebeu referência.');
  },
  permissions: permissionSummary,
  gpc() {
    if (navigator.globalPrivacyControl === true) return info('GPC ativo. O sinal expressa uma preferência e não confirma que sites a respeitem.');
    if (navigator.globalPrivacyControl === false) return info('O navegador indica que o sinal GPC está desligado.');
    return info('O navegador não expõe o estado do GPC a esta página.');
  },
  'connect-src': ctx => checkCsp(ctx, 'connect-src', readSample, 'A leitura local funcionou no controle. O navegador confirmou a recusa por connect-src no quadro restrito.'),
  context: connectionContext,
};

export async function runChecks(onResult, signal) {
  if (signal?.aborted) return;
  const scope = new AbortController();
  const stop = () => scope.abort();
  const deadline = new Promise(resolve => {
    scope.signal.addEventListener('abort', () => resolve(skip('Tempo esgotado sem confirmação suficiente.')), { once: true });
  });
  signal?.addEventListener('abort', stop, { once: true });
  const timer = setTimeout(stop, timeout);
  try {
    const ctx = {
      signal: scope.signal,
      control: loadFrame(scope.signal, { referrer: 'origin' }),
      restricted: loadFrame(scope.signal, { file: 'restricted' }),
      limited: loadFrame(scope.signal, { denyLocation: true }),
      noScripts: loadFrame(scope.signal, { sandbox: 'allow-same-origin' }),
      opaque: loadFrame(scope.signal, { sandbox: 'allow-scripts' }),
    };
    await Promise.all(checks.map(async ({ id }) => {
      let result;
      try {
        result = await Promise.race([tests[id](ctx), deadline]);
      } catch {
        result = skip('Não foi possível preparar ou concluir a verificação local.');
      }
      if (!signal?.aborted) onResult({ id, ...result });
    }));
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
    stop();
  }
}
