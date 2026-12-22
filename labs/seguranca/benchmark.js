import {runChecks,checks} from './checks.js?v=3';
import {observe} from './profile.js?v=4';

// Latency until each result is available, including shared iframe startup.
// Work runs concurrently. Adding the individual values would double-count it.
export const stages = {
  total:'Rodada completa', controls:'15 verificações', access:'Consulta de permissões',
  reference:'Arquivo neutro',adscript:'adsbygoogle.js',auction:'prebid-bundle.js',
  generic:'ads.js',stats:'analytics.js',visual:'Observação visual (espera de 600 ms)',
  ...Object.fromEntries(checks.map(c=>['check/'+c.id,c.title]))
};
export async function benchmark(onResult,signal) {
  const begin=performance.now(), times={};
  const stamp=id=>{times[id]=Math.round((performance.now()-begin)*10)/10;};
  const timed=async (key,work)=>{
    const value=await work;
    stamp(key);
    return value;
  };
  const [profile]=await Promise.all([
    observe(signal,timed),
    timed('controls',runChecks(item=>{
      stamp('check/'+item.id);
      onResult(item);
    },signal))
  ]);
  stamp('total');
  return {profile,times};
}
export function median(rows,key){
  const values=rows.map(row=>row[key]).sort((a,b)=>a-b);
  return values[Math.floor(values.length/2)];
}
export function validateTimes(times,rounds) {
  if(!Array.isArray(times) || times.length!==rounds ||
    !times.every(row=>Object.keys(stages).every(k=>Number.isFinite(row?.[k]) && row[k]>=0 && row[k]<=row.total && row.total<=3600000))) {
    throw new Error('Tempos inválidos');
  }
  return times;
}
