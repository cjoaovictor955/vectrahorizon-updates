// Só o quadro de origem opaca precisa responder por mensagem.
document.documentElement.dataset.ran = 'yes';
if (window.parent !== window && window.origin === 'null') {
  let storage = 'unknown';
  try {
    if (window.sessionStorage) storage = 'accessible';
  } catch (error) {
    if (error.name === 'SecurityError') storage = 'denied';
  }
  // location.origin identifica a origem da URL do arquivo mesmo dentro do sandbox.
  if (location.origin !== 'null') {
    parent.postMessage({ test: 'vectra-sandbox', storage }, location.origin);
  }
}
