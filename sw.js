/* Cache do app. Estratégia "rede primeiro": com internet, sempre pega a versão mais nova do servidor
   (e atualiza o cache); sem internet, usa o que está guardado. Assim nenhum arquivo fica velho no celular. */
const CACHE = 'dynamica-v26';
const ASSETS = ['./', './index.html', './alimentos-tabela.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, {cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin){
    e.respondWith(fetch(req, {cache:'no-cache'}).then(r => {
      if (r && r.ok){ const copy = r.clone(); caches.open(CACHE).then(c => c.put(req.mode === 'navigate' ? './index.html' : req, copy)); }
      return r;
    }).catch(() => caches.match(req.mode === 'navigate' ? './index.html' : req, {ignoreSearch:true})));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});

/* NOTIFICAÇÕES DA DUPLA: o servidor manda um aviso vazio; aqui buscamos a mensagem cifrada e mostramos o texto.
   O app guarda em "dyn-cfg" o código da dupla de cada perfil inscrito neste celular. */
async function duoCfgs(){ try { const r = await (await caches.open('dyn-cfg')).match('./duo-cfg'); return r ? await r.json() : []; } catch(e){ return []; } }
async function duoMsg(c){
  const r = await fetch(`${c.srv}/duo/${c.did}/msg/${c.slot}`, {cache:'no-store'}); const j = await r.json();
  if (!j.blob || j.em <= (c.visto || 0)) return null;
  const enc = new TextEncoder(), ch = c.codigo.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const key = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode('dyn-duo-key:' + ch)), 'AES-GCM', false, ['decrypt']);
  const u = Uint8Array.from(atob(j.blob), x => x.charCodeAt(0));
  return {em:j.em, ...JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:u.slice(0, 12)}, key, u.slice(12))))};
}
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let shown = false;
    for (const c of await duoCfgs()){
      try { const m = await duoMsg(c); if (!m) continue;
        await self.registration.showNotification('[ SISTEMA ] ' + (m.de || 'Sua dupla'), {body:m.txt, icon:'./icon-192.png', badge:'./icon-192.png', tag:'duo-' + m.em, data:{url:'./'}, vibrate:[120, 60, 120]});
        shown = true; } catch(err){}
    }
    if (!shown) await self.registration.showNotification('[ SISTEMA ] DYNAMICA', {body:'Sua dupla mandou uma mensagem. Abra o app para ver.', icon:'./icon-192.png', tag:'duo', data:{url:'./'}});
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(ws => { for (const w of ws) if ('focus' in w) return w.focus(); return self.clients.openWindow(e.notification.data && e.notification.data.url || './'); }));
});
