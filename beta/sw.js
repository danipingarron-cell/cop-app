/* BETA sin conexión. Solo gobierna /beta/. Sus cachés empiezan por «beta-cop-» y nunca borra las de la app de siempre; el lector de fotos y los
   vídeos de la ayuda los comparte con ella (mismas direcciones), para no bajarlos dos veces. */
const V='beta-cop-3ad7cc5b52',OCR='cop-ocr',AYU='cop-ayuda-3d';
const APP=['./','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png','letras/barlow-latin-400-normal.woff2','letras/barlow-latin-500-normal.woff2','letras/barlow-latin-600-normal.woff2','letras/barlow-latin-700-normal.woff2','letras/barlow-semi-condensed-latin-600-normal.woff2','letras/barlow-semi-condensed-latin-700-normal.woff2',
  '../palfinger-datos.js','../pesaje-datos.js','../reformas-datos.js','../lib/pdfjs/pdf.min.js','../lib/pdfjs/pdf.worker.min.js','../lib/docx-preview.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(APP)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('beta-cop-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// la app de siempre, al actualizarse, borra las cachés que no conoce (también esta): al abrir la beta se repone lo que falte
const repone=async()=>{const c=await caches.open(V);for(const u of APP)if(!await c.match(u))try{await c.add(u)}catch(e){}};
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),propia=u.origin===location.origin;
  if(propia&&/\/ocr\/[^/]+$/.test(u.pathname)||u.host==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/onnxruntime-web@')){
    e.respondWith(caches.open(OCR).then(c=>c.match(r,{ignoreSearch:true}).then(m=>m||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return;
  }
  if(propia&&/\/ayuda\/(pal\/)?[^/]+\.(mp4|jpg)$/.test(u.pathname)){
    e.respondWith(caches.open(AYU).then(c=>c.match(u.href).then(m=>m||fetch(u.href).then(res=>{if(res.status===200)c.put(u.href,res.clone());return res}))));return;
  }
  if(propia){
    const nav=r.mode==='navigate';
    const red=nav?fetch(u.href,{cache:'no-cache',credentials:'same-origin'}).then(res=>res.redirected?fetch(r):res):fetch(r,{cache:'no-cache'});
    e.respondWith(red.then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})
      .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(nav?caches.match('./'):Response.error()))));
    if(nav)e.waitUntil(red.then(repone,()=>{}));
  }else if(/^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.host)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})));
  }
});
