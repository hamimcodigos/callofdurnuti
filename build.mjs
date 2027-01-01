import fs from 'fs';

const src = fs.readFileSync('src/cod_cheat.js', 'utf8');
const key = 'hamimcodigos-2027-cod'; // change this to your own key

function encode(str, key) {
  const bytes = Buffer.from(str, 'utf8');
  const k = Buffer.from(key, 'utf8');
  const out = Buffer.alloc(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ k[i % k.length];
  return out.toString('base64');
}

const payload = encode(src, key);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/payload.txt', payload);

const loader = `// ==UserScript==
// @name         Call of Durniti - Loader
// @namespace    cod-cheat
// @version      1.0.0
// @description  Loader for Call of Durniti cheat (by @hamimcodigos)
// @match        https://callofdurniti.com/*
// @match        https://play.callofdurniti.com/*
// @match        https://*.callofdurniti.com/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @connect      githubusercontent.com
// ==/UserScript==

(() => {
  'use strict';

  const PAYLOAD_URL = 'https://raw.githubusercontent.com/hamimcodigos/callofdurnuti/main/dist/payload.txt';
  const KEY = ${JSON.stringify(key)};

  // ---- bundle patch (must run at document-start) ----
  const PATCHES = [
    {
      find: 'function Qv(e){Yv!==e&&Xv++,Yv=e}',
      repl: 'function Qv(e){Yv!==e&&Xv++,Yv=e;if(e){window.__COD__=e;try{window.dispatchEvent(new CustomEvent("cod:instance",{detail:e}))}catch(_){}}}',
    },
    {
      find: 'o=p=new Jv(t.current,()=>n.current)',
      repl: 'o=p=new Jv(t.current,()=>n.current);window.__COD__=p;try{window.dispatchEvent(new CustomEvent("cod:instance",{detail:p}))}catch(_){}',
    },
  ];

  function patchSource(src, url) {
    if (typeof src !== 'string') return src;
    if (!src.includes('Jv=class{') && !src.includes('new Jv(')) return src;
    let out = src;
    let patched = 0;
    for (const p of PATCHES) {
      if (out.includes(p.find)) { out = out.replace(p.find, p.repl); patched++; }
    }
    if (patched) {
      console.log('[COD loader] patched bundle:', url, 'patches:', patched);
      if (out.includes('Zv=()=>Yv') && !out.includes('window.__COD_get__')) {
        out = out.replace('Zv=()=>Yv', 'Zv=()=>Yv;window.__COD_get__=Zv;');
      }
    } else {
      console.warn('[COD loader] bundle matched but no patch points found:', url);
    }
    return out;
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const isTarget = url.includes('/assets/index-') && url.endsWith('.js');
    const res = await origFetch(input, init);
    if (!isTarget) return res;
    try {
      const src = await res.text();
      const patched = patchSource(src, url);
      return new Response(patched, { status: res.status, statusText: res.statusText, headers: res.headers });
    } catch (e) {
      console.error('[COD loader] patch failed', e);
      return res;
    }
  };

  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__cod_url = String(url || '');
    return origOpen.call(this, method, url, ...rest);
  };
  XMLHttpRequest.prototype.send = function (...args) {
    const url = this.__cod_url || '';
    if (url.includes('/assets/index-') && url.endsWith('.js')) {
      this.addEventListener('load', function () {
        try {
          const patched = patchSource(this.responseText, url);
          if (patched !== this.responseText) {
            Object.defineProperty(this, 'responseText', { get: () => patched });
            Object.defineProperty(this, 'response', { get: () => patched });
          }
        } catch (_) {}
      });
    }
    return origSend.apply(this, args);
  };

  // ---- payload loader ----
  function decode(b64, key) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const k = new TextEncoder().encode(key);
    const out = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ k[i % k.length];
    return new TextDecoder().decode(out);
  }

  function inject(code) {
    const s = document.createElement('script');
    s.textContent = code;
    (document.documentElement || document.head).appendChild(s);
    s.remove();
  }

  function fetchPayload() {
    if (typeof GM_xmlhttpRequest === 'function') {
      GM_xmlhttpRequest({
        method: 'GET',
        url: PAYLOAD_URL + '?t=' + Date.now(),
        onload: (r) => {
          try {
            if (r.status !== 200) throw new Error('HTTP ' + r.status);
            const code = decode(r.responseText.trim(), KEY);
            inject(code);
            console.log('[COD loader] payload loaded');
          } catch (e) {
            console.error('[COD loader] decode/run failed', e);
          }
        },
        onerror: (e) => console.error('[COD loader] fetch failed', e),
      });
      return;
    }
    fetch(PAYLOAD_URL + '?t=' + Date.now())
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(t => { inject(decode(t.trim(), KEY)); console.log('[COD loader] payload loaded'); })
      .catch(e => console.error('[COD loader] fetch failed', e));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fetchPayload, { once: true });
  } else {
    fetchPayload();
  }

  console.log('[COD loader] hook installed');
})();
`;

fs.writeFileSync('dist/loader.user.js', loader);
console.log('built payload:', payload.length, 'bytes');
console.log('loader: dist/loader.user.js');
