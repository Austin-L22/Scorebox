// Builds the installable, offline app at the top of this repository from src/index.html.
// Run: node build-app.js
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const out=__dirname;
let s=fs.readFileSync(path.join(out,'src','index.html'),'utf8').replace(/<meta name="claude:search"[^>]*>\n/,'');
const swap=(a,b)=>{if(s.split(a).length!==2)throw Error('expected once: '+a);s=s.replace(a,()=>b)};
swap('<meta name="viewport" content="width=device-width,initial-scale=1">',`<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="A scoreboard for any game. Works offline and keeps scores on this device.">
<meta name="theme-color" content="#ffc8d8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#241029" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Scorebox">`);
swap('</style>','body{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}\n</style>');
swap('</style>','</style>\n<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png">');
swap('</body>',`<script>if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.storage?.persist?.().catch(()=>{});</script></body>`);
fs.writeFileSync(path.join(out,'index.html'),s);
fs.writeFileSync(path.join(out,'manifest.webmanifest'),JSON.stringify({name:'Scorebox',short_name:'Scorebox',description:'A scoreboard for any game.',id:'./',start_url:'./',scope:'./',display:'standalone',background_color:'#ffc8d8',theme_color:'#ffc8d8',icons:[192,512].map(n=>({src:`icon-${n}.png`,sizes:`${n}x${n}`,type:'image/png',purpose:'any maskable'}))},null,1));
const v=crypto.createHash('sha256').update(s).digest('hex').slice(0,10);
fs.writeFileSync(path.join(out,'sw.js'),`// Keeps the whole app on the device. Scores are in localStorage and are never touched here.
const C='scorebox-${v}',F=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('scorebox-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.open(C).then(c=>c.match(e.request.mode==='navigate'?'./':e.request)).then(r=>r||fetch(e.request)))});
`);
