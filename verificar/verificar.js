'use strict';
// Exported from src/update-key.blob as SubjectPublicKeyInfo. Public key only.
const spki = 'MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAo88TO1psNo3rXyaXK4JVoDS9o46+mc0AYlharG54UveywbBL5ZbTV+cNE8xxE9T1gTnMdLE8zRhDFfcewljlsAnU4TjGivxacSz86Dc+aSbQFixjdhT+BcqybMjSdycrDqYuCMY/HcD8bMj+V90e8HFh7zEgzJnfEC1qEGFomXU0VWZpIeriALIsPNY3E6iqXAMqPocgUMbTxmgoDZelCfADTINDnhMkpMmwRKbzzhPjwjd16bv5A7HOC4KiKyPQCyqs58eD+jFe5GZ5WgJk0N/T51+d3i0REhPSeaAjjtppDc/4VNree7y/hBUOEqaw6iakXJsFTcBUsFP1QXfCX1ss1k8LgpxjzUCN9tokoxF2wfTTOCnOP+kCdBqmHYZU5YdvetQDgOmVTXmEIL6kq9JE38yQL9i0/h01337l/Cx2+NtGJKijhZe/eroJQQQFV52YNOldMPK3m/KPFYyZzp95299pCxunOfu0ReqqFr69uGIGiddU3TD/Wfu3buNlAgMBAAE=';
const expected = document.querySelector('section > code').textContent.trim();
const bytes = 3510272;
const input = document.getElementById('msi');
const statusText = document.getElementById('status');
const actual = document.getElementById('actual');
let sequence = 0;

function result(kind, title, message = '') {
  statusText.parentElement.dataset.result = kind;
  statusText.textContent = title;
  document.getElementById('message').textContent = message;
}

async function signedManifest() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch('../latest.vhu', {
      cache: 'no-store', credentials: 'omit', redirect: 'error', signal: controller.signal
    });
    if (!response.ok || !response.body) throw new Error('Canal indisponível');
    const reader = response.body.getReader();
    const buffer = new Uint8Array(1024);
    let length = 0;
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      if (value.length > buffer.length - length) {
        await reader.cancel();
        throw new Error('Manifesto grande demais');
      }
      buffer.set(value, length);
      length += value.length;
    }
    if (length <= 384) return false;
    const key = await crypto.subtle.importKey('spki',
      Uint8Array.from(atob(spki), c => c.charCodeAt(0)),
      {name:'RSA-PSS', hash:'SHA-256'}, false, ['verify']);
    const message = buffer.subarray(384, length);
    const valid = await crypto.subtle.verify({name:'RSA-PSS', saltLength:32}, key,
      buffer.subarray(0,384), message);
    const reference = new TextEncoder().encode('VectraHorizon/win-x64/v1|1.8.1|' + bytes + '|' + expected);
    return valid && message.length === reference.length && message.every((b,i) => b === reference[i]);
  } finally {
    clearTimeout(timer);
  }
}

input.addEventListener('change', async () => {
  const id = ++sequence;
  actual.hidden = true;
  const file = input.files[0];
  if (!file) return result('idle', 'Aguardando arquivo');
  if (!/\.msi$/i.test(file.name) || file.size !== bytes) {
    return result('error','Arquivo diferente do esperado','A versão 1.8.1 deve ser um MSI de 3.510.272 bytes. Não execute esta cópia.');
  }
  result('busy','Conferindo assinatura e arquivo…');
  try {
    if (!await signedManifest()) {
      if (id === sequence) result('error','Manifesto não confirmado','A assinatura ou a versão do canal não corresponde. Não execute o arquivo.');
      return;
    }
    if (id !== sequence) return;
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
    if (id !== sequence) return;
    const hex = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    document.getElementById('digest').textContent = hex;
    actual.hidden = false;
    if (hex !== expected) return result('error','O conteúdo é diferente','O SHA-256 diverge do manifesto. Não execute esta cópia.');
    result('ok','Arquivo idêntico ao MSI publicado','Assinatura do manifesto, versão, tamanho e SHA-256 conferidos.');
  } catch {
    if (id === sequence) result('error','Não foi possível verificar','Confira a conexão ou use o verificador do PowerShell antes de instalar.');
  }
});


// Refuse interactions inside a frame, including keyboard activation.
if (window.self !== window.top) {
  document.body.inert = true;
  const notice = document.createElement('p');
  notice.textContent = 'Para sua segurança, abra esta página diretamente em uma nova aba.';
  document.body.prepend(notice);
  for (const child of document.body.children) if (child !== notice) child.hidden = true;
}
