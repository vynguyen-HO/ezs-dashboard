/* Đăng nhập + giải mã dữ liệu theo kênh (tools/crypt/ezcrypt.py).
   keys.json: khoá từng kênh, bọc bằng mật khẩu của từng tài khoản (PBKDF2-SHA256 → AES-GCM).
   enc/<file>.bin: "EZS1" + iv(12) + AES-GCM(gzip(file)). Không có khoá kênh thì file đó coi như rỗng. */
(()=>{
const TE=new TextEncoder(),TD=new TextDecoder(),SK='ezsAuth';
const ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const metaP=fetch('../keys.json?t='+Date.now()).then(r=>{if(!r.ok)throw new Error('keys.json');return r.json()});
let A=null;const CK={};
const st=()=>{try{return JSON.parse(sessionStorage.getItem(SK)||localStorage.getItem(SK)||'null')}catch(e){return null}};
const clear=()=>{try{sessionStorage.removeItem(SK);localStorage.removeItem(SK)}catch(e){}};
async function uid(n){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',TE.encode('ezs:'+n.trim().toLowerCase())));return [...h].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,16)}
async function unwrap(name,pw){const M=await metaP,e=M.users[await uid(name)];if(!e)throw new Error('bad');
  const base=await crypto.subtle.importKey('raw',TE.encode(pw),'PBKDF2',false,['deriveKey']);
  const kek=await crypto.subtle.deriveKey({name:'PBKDF2',salt:ub(e.s),iterations:e.i,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
  const w=ub(e.w);return JSON.parse(TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:w.slice(0,12)},kek,w.slice(12))))}
const ckey=ch=>CK[ch]||(CK[ch]=crypto.subtle.importKey('raw',ub(A.k[ch]),'AES-GCM',false,['decrypt']));
class NoKey extends Error{}
async function text(path){const M=await metaP,ch=M.files[path];if(!ch||!A.k[ch])throw new NoKey(path);
  const r=await fetch('../enc/'+path+'.bin?v='+Date.now().toString(36));if(!r.ok)throw new Error(path);
  const b=new Uint8Array(await r.arrayBuffer());let pt;
  try{pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(4,16)},await ckey(ch),b.slice(16))}
  catch(e){/* khoá kênh đã đổi: đăng nhập lại */clear();location.reload();throw e}
  return await new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}
function form(M){return new Promise(res=>{
  const d=document.createElement('div');d.id='ezLogin';
  d.innerHTML=`<style>#ezLogin{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#F6F7FB;font-family:Inter,system-ui,sans-serif;padding:16px}
  #ezLogin form{background:#fff;border:1px solid #E5E7EB;border-radius:14px;padding:28px 24px;width:100%;max-width:340px;box-shadow:0 8px 30px rgba(0,0,0,.06)}
  #ezLogin h1{font-size:20px;margin:0 0 4px}#ezLogin p{margin:0 0 18px;color:#6B7280;font-size:13px}
  #ezLogin label{display:block;font-size:12px;font-weight:600;color:#374151;margin:10px 0 4px}
  #ezLogin input[type=text],#ezLogin input[type=password]{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #D1D5DB;border-radius:8px;font-size:15px}
  #ezLogin .rm{display:flex;gap:6px;align-items:center;font-size:13px;color:#4B5563;margin:12px 0 16px;font-weight:400}
  #ezLogin button{width:100%;padding:11px;border:0;border-radius:8px;background:#DB2777;color:#fff;font-weight:700;font-size:15px;cursor:pointer}
  #ezLogin button:disabled{opacity:.6}#ezLogin .err{color:#B91C1C;font-size:13px;min-height:18px;margin-top:10px}</style>
  <form autocomplete="on"><h1>EZS Dashboard</h1><p>Đăng nhập để xem số liệu các kênh bạn được cấp.</p>
  <label for="ezU">Tài khoản</label><input type="text" id="ezU" name="username" autocomplete="username" required autofocus>
  <label for="ezP">Mật khẩu</label><input type="password" id="ezP" name="password" autocomplete="current-password" required>
  <label class="rm"><input type="checkbox" id="ezR"> Ghi nhớ trên máy này</label>
  <button type="submit">Đăng nhập</button><div class="err" id="ezE"></div></form>`;
  document.body.appendChild(d);
  d.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=d.querySelector('button');b.disabled=true;b.textContent='Đang kiểm tra…';d.querySelector('#ezE').textContent='';
    try{const a=await unwrap(d.querySelector('#ezU').value,d.querySelector('#ezP').value);
      try{(d.querySelector('#ezR').checked?localStorage:sessionStorage).setItem(SK,JSON.stringify(a))}catch(x){}
      d.remove();res(a)}
    catch(x){d.querySelector('#ezE').textContent=x.message==='keys.json'?'Không tải được cấu hình đăng nhập.':'Sai tài khoản hoặc mật khẩu.';b.disabled=false;b.textContent='Đăng nhập'}}})}
const ready=(async()=>{const M=await metaP.catch(()=>({users:{},files:{}}));A=st();if(!A||!A.k)A=await form(M);return A})();
window.EZ={ready,NoKey,text,
  has:ch=>!!(A&&A.k&&A.k[ch]),name:()=>A&&A.n,
  logout(){clear();location.hash='';location.reload()}};
})();
