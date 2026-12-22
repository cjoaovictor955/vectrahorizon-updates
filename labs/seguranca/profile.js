// Independent observations. These values never contribute to the policy score.
const permissions = {notifications:'Notificações',camera:'Câmera',microphone:'Microfone',geolocation:'Localização','clipboard-read':'Leitura da área de transferência'};
const scripts = {adscript:'adsbygoogle.js',auction:'prebid-bundle.js',generic:'ads.js',stats:'analytics.js'};
const boxes = {banner:'ad-banner',slot:'ad-slot',unit:'ad-unit',sponsored:'sponsored'};
const rights = {granted:'Permitido',prompt:'Sob consulta',denied:'Negado'};
const files = {loaded:'Executou',absent:'Não carregou',changed:'Sem sinal'};
const appearance = {visible:'Visível',hidden:'Oculto'};
export const fields = [
  ...Object.keys(scripts).map(id=>({id,title:scripts[id],group:'Arquivos de teste',labels:files})),
  ...Object.keys(boxes).map(id=>({id,title:'.'+boxes[id],group:'Espaços de anúncio',labels:appearance})),
  ...Object.keys(permissions).map(id=>({id,title:permissions[id],group:'Permissões deste site',labels:rights})),
  {id:'privacy',title:'Preferência GPC',group:'Privacidade',labels:{on:'Ativa',off:'Inativa',none:'Não exposta'}}
];
export const label = (field,value) => value === 'mixed' ? 'Variou' : field.labels[value] ?? 'Sem medição';

export function combine(rounds) {
  return Object.fromEntries(fields.map(({id})=>{
    const values = rounds.map(round=>round[id]);
    return [id,new Set(values).size === 1 ? values[0] : 'mixed'];
  }));
}

function marker(file,signal) {
  return new Promise(resolve=>{
    const script = document.createElement('script');
    const finish = value=>{
      signal.removeEventListener('abort',cancel);
      script.onload = script.onerror = null;
      script.remove();
      resolve(value);
    };
    const cancel = ()=>finish('unknown');
    if (signal.aborted) return cancel();
    signal.addEventListener('abort',cancel,{once:true});
    script.onload = ()=>finish(script.dataset.prisma === 'ready' ? 'loaded' : 'changed');
    script.onerror = ()=>finish('absent');
    script.src = new URL('fixtures/'+file,import.meta.url);
    document.head.append(script);
  });
}

async function visuals(signal) {
  const tray = document.createElement('div');
  tray.className = 'prisma-samples';
  tray.setAttribute('aria-hidden','true');
  const nodes = ['reference',...Object.values(boxes)].map(name=>{
    const node = document.createElement('div');
    node.className = name;
    tray.append(node);
    return node;
  });
  document.body.append(tray);
  try {
    await new Promise(resolve=>{
      const timer = setTimeout(done,600);
      function done(){
        clearTimeout(timer);
        signal.removeEventListener('abort',done);
        resolve();
      }
      signal.addEventListener('abort',done,{once:true});
      if(signal.aborted) done();
    });
    const shown = node=>{
      const css = getComputedStyle(node);
      return node.offsetWidth > 0 && node.offsetHeight > 0 && css.visibility === 'visible' && css.opacity !== '0';
    };
    if (signal.aborted || !shown(nodes[0])) return {};
    return Object.fromEntries(Object.keys(boxes).map((id,i)=>[id,shown(nodes[i+1])?'visible':'hidden']));
  } finally { tray.remove(); }
}

export async function observe(signal, timed = (_,work)=>work) {
  const scope = new AbortController();
  const stop = ()=>scope.abort();
  signal?.addEventListener('abort',stop,{once:true});
  if(signal?.aborted) stop();
  const timer = setTimeout(stop,3500);
  const values = Object.fromEntries(fields.map(({id})=>[id,'unknown']));
  const gpc = navigator.globalPrivacyControl;
  values.privacy = gpc === true ? 'on' : gpc === false ? 'off' : 'none';
  try {
    const done = new Promise(resolve=>scope.signal.addEventListener('abort',()=>resolve({}),{once:true}));
    const states = Promise.all(Object.keys(permissions).map(async name=>{
      try {
        const {state} = await navigator.permissions.query({name});
        return [name,Object.hasOwn(rights,state) ? state : 'unknown'];
      } catch { return [name,'unknown']; }
    })).then(Object.fromEntries);
    const [access,view,control,...samples] = await Promise.all([
      timed('access',scope.signal.aborted ? Promise.resolve({}) : Promise.race([done,states])),
      timed('visual',visuals(scope.signal)),
      timed('reference',marker('reference.js',scope.signal)),
      ...Object.entries(scripts).map(([id,file])=>timed(id,marker(file,scope.signal)))
    ]);
    if(control==='loaded') Object.keys(scripts).forEach((key,i)=>{ values[key]=samples[i]; });
    return {...values,...access,...view};
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',stop);
    stop();
  }
}
