/* App COP sin conexión: la app (index.html) va primero por la red, para coger siempre la última versión, y sin red sale la
   guardada; las librerías (jszip, pdf.js, lector de fotos, letras), que llevan versión fija, se guardan la primera vez. */
const V='cop-72e5e34d7e';
const COMP='cop-compartido'; // el COC que llega desde «Compartir» del móvil, hasta que la app lo recoge
const OCR='cop-ocr'; // lector de fotos sin internet (unos 43 MB): no se borra al actualizar la app; si cambian los modelos, cambia su ruta (nov. 2026: det6, rec6 y keys6)
const AYU='cop-ayuda-3d'; // vídeos y pósters de la ayuda «?»: se guardan la primera vez que se ven (sirven sin cobertura) y no se borran al actualizar; si se rehace un vídeo, cambiar este nombre
const APP=['./','palfinger-datos.js','pesaje-datos.js','reformas-datos.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png',
  // librerías en la propia web (3 dic): guardadas desde el principio para que el COC en PDF, la vista previa, etc. vayan sin internet
  'lib/jszip.min.js','lib/pdfjs/pdf.min.js','lib/pdfjs/pdf.worker.min.js','lib/docx-preview.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(APP)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==COMP&&k!==OCR&&k!==AYU).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;
  // «Compartir» → COP (share_target del manifest): se guarda el archivo y se abre la app, que lo lee como «Añadir COC»
  if(r.method==='POST'&&/\/compartir$/.test(new URL(r.url).pathname)){
    e.respondWith((async()=>{
      let n=0;
      try{const fd=await r.formData(),fs=fd.getAll('coc').filter(f=>f&&f.size),c=await caches.open(COMP);
        for(const k of await c.keys())await c.delete(k);
        for(const f of fs)await c.put('./compartido/'+(n++),new Response(f,{headers:{'content-type':f.type||'application/octet-stream','x-nombre':encodeURIComponent(f.name||'COC.pdf')}}));
      }catch(err){}
      return Response.redirect('./?compartido='+n,303);
    })());return;
  }
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(/\/ocr\/[^/]+$/.test(u.pathname)&&u.origin===location.origin||u.host==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/onnxruntime-web@')){
    e.respondWith(caches.open(OCR).then(c=>c.match(r,{ignoreSearch:true}).then(m=>m||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return;
  }
  if(u.origin===location.origin&&/\/ayuda\/(pal\/)?[^/]+\.(mp4|jpg)$/.test(u.pathname)){
    // el vídeo se pide por trozos (Range): se baja entero (son ~200 KB) y se sirve completo
    e.respondWith(caches.open(AYU).then(c=>c.match(u.href).then(m=>m||fetch(u.href).then(res=>{if(res.status===200)c.put(u.href,res.clone());return res}))));return;
  }
  if(u.origin===location.origin){
    // sin la caché del navegador (GitHub guarda 10 min): pregunta siempre al servidor si hay versión nueva
    const red=r.mode==='navigate'?fetch(u.href,{cache:'no-cache',credentials:'same-origin'}).then(res=>res.redirected?fetch(r):res):fetch(r,{cache:'no-cache'});
    e.respondWith(red.then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})
      .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('./'):Response.error()))));
  }else if(/^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.host)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})));
  }
});
