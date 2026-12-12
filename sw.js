// เก็บไฟล์แอปไว้ในเครื่อง เพื่อเปิดได้แม้สัญญาณอ่อน (ภาพดาวเทียมยังต้องใช้เน็ต)
const CACHE='drone-ledger-v118';
const FILES=['./','index.html','leaflet.js','thgeo.js','chart.umd.js','firebase-config.js','firebase-app-compat.js','firebase-auth-compat.js','firebase-firestore-compat.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
// ติดตั้ง: เก็บทีละไฟล์ ไฟล์ไหนโหลดไม่ได้ก็ข้ามไป ไม่ให้ไฟล์เดียวทำให้ทั้งแอปเปิดออฟไลน์ไม่ได้
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
const FONTS='fonts-v1';
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==FONTS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// สัญญาณอ่อน: รอเน็ตไม่เกิน 3.5 วินาที แล้วเปิดจากเครื่องไปก่อน — เน็ตยังโหลดต่อเบื้องหลัง เปิดครั้งหน้าได้เวอร์ชันใหม่
const WAIT=3500;
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  // ฟอนต์ (Anuphan/Bai Jamjuree): ใช้ของในเครื่องก่อน เปิดในสวนที่สัญญาณอ่อนก็ยังสวยเหมือนเดิม
  if(e.request.method==='GET'&&/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.open(FONTS).then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok||res.type==='opaque')c.put(e.request,res.clone());return res}))));return}
  if(e.request.method!=='GET'||u.origin!==location.origin)return; // ภาพแผนที่ ปล่อยให้โหลดจากเน็ตตามปกติ
  // เก็บเฉพาะไฟล์ที่โหลดสำเร็จ (หน้า error จากเซิร์ฟเวอร์จะไม่ทับของดีในเครื่อง) · ลิงก์ที่มี ?… ไม่เก็บ
  const net=fetch(e.request).then(r=>{if(r&&r.ok&&!u.search){const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}return r});
  e.waitUntil(net.then(()=>{},()=>{}));
  const local=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):undefined));
  e.respondWith(new Promise(res=>{let done=false;const fin=r=>{if(!done&&r){done=true;res(r)}};
    const t=setTimeout(()=>{local().then(fin)},WAIT);
    net.then(r=>{if(r.ok){clearTimeout(t);fin(r)}else local().then(c=>{clearTimeout(t);fin(c||r)})},()=>local().then(c=>{clearTimeout(t);fin(c||Response.error())}))}));
});
