/* Đăng nhập Google (Firebase Auth) + giải mã dữ liệu theo kênh (tools/crypt/ezcrypt.py).
   Firestore: users/{email} = {channels:[...], admin:bool}; keys/{kênh} = {k: base64 khoá AES-256}.
   Rules Firestore chỉ trả khoá kênh cho mail được cấp (tools/crypt/firestore.rules).
   enc/<file>.bin = "EZS1" + iv(12) + AES-GCM(gzip(file)). Không có khoá kênh thì file đó coi như rỗng. */
(()=>{
const TD=new TextDecoder();
const ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const metaP=fetch('../keys.json?t='+Date.now()).then(r=>{if(!r.ok)throw new Error('keys.json');return r.json()});
firebase.initializeApp(window.EZS_FIREBASE);
const auth=firebase.auth(),db=firebase.firestore();
let A=null;const CK={};
class NoKey extends Error{}
const ckey=ch=>CK[ch]||(CK[ch]=crypto.subtle.importKey('raw',ub(A.k[ch]),'AES-GCM',false,['decrypt']));
async function text(path){const M=await metaP,ch=M.files[path];if(!ch||!A.k[ch])throw new NoKey(path);
  const r=await fetch('../enc/'+path+'.bin?v='+Date.now().toString(36));if(!r.ok)throw new Error(path);
  const b=new Uint8Array(await r.arrayBuffer());
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(4,16)},await ckey(ch),b.slice(16));
  return await new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}

const box=document.createElement('div');box.id='ezLogin';
box.innerHTML=`<style>#ezLogin{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#F6F7FB;font-family:Inter,system-ui,sans-serif;padding:16px}
#ezLogin .c{background:#fff;border:1px solid #E5E7EB;border-radius:14px;padding:28px 24px;width:100%;max-width:360px;box-shadow:0 8px 30px rgba(0,0,0,.06);text-align:center}
#ezLogin h1{font-size:20px;margin:0 0 6px}#ezLogin p{margin:0 0 18px;color:#6B7280;font-size:13px;line-height:1.5}
#ezLogin button{width:100%;padding:11px;border:1px solid #D1D5DB;border-radius:8px;background:#fff;color:#111827;font-weight:600;font-size:15px;cursor:pointer;display:flex;gap:10px;align-items:center;justify-content:center}
#ezLogin button:hover{background:#F9FAFB}#ezLogin button:disabled{opacity:.6}#ezLogin .err{color:#B91C1C;font-size:13px;min-height:18px;margin-top:12px}
#ezLogin .lk{margin-top:10px;font-size:13px}#ezLogin .lk a{color:#DB2777}</style>
<div class="c"><h1>EZS Dashboard</h1><p id="ezMsg">Đăng nhập bằng mail công ty để xem số liệu các kênh bạn được cấp.</p>
<button id="ezG"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Đăng nhập bằng Google</button>
<div class="err" id="ezE"></div><div class="lk" id="ezOut" hidden><a href="#">Dùng mail khác</a></div></div>`;
const show=(msg,err)=>{if(!box.isConnected)document.body.appendChild(box);if(msg)box.querySelector('#ezMsg').textContent=msg;box.querySelector('#ezE').textContent=err||'';
  const b=box.querySelector('#ezG');b.disabled=false;box.querySelector('#ezOut').hidden=!auth.currentUser};
box.querySelector('#ezG').onclick=async()=>{const b=box.querySelector('#ezG');b.disabled=true;box.querySelector('#ezE').textContent='';
  try{const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});await auth.signInWithPopup(p)}
  catch(e){show(null,e.code==='auth/popup-closed-by-user'?'':'Không đăng nhập được: '+(e.code||e.message))}};
box.querySelector('#ezOut a').onclick=e=>{e.preventDefault();auth.signOut()};

const mail=u=>String(u.email||'').toLowerCase();
const ready=new Promise(res=>{let done=false;
  auth.onAuthStateChanged(async u=>{
    if(done){if(!u)location.reload();return}
    if(!u)return show();
    try{const M=await metaP,ref=db.collection('users').doc(mail(u));let me=await ref.get().catch(()=>null);
      /* lần đầu của chủ dashboard (OWNER trong rules): tự tạo hồ sơ admin; người khác bị rules chặn */
      if(!me||!me.exists){try{await ref.set({channels:[],admin:true,by:'owner'});me=await ref.get()}catch(e){me=null}}
      if(!me||!me.exists)return show('Mail '+mail(u)+' chưa được cấp quyền. Nhờ admin thêm vào tab Users.');
      const d=me.data(),chans=d.admin?Object.keys(M.labels):[...new Set([...(d.channels||[]),'common'])];
      const k={};await Promise.all(chans.map(c=>db.collection('keys').doc(c).get().then(s=>{if(s.exists&&s.data().k)k[c]=s.data().k}).catch(()=>{})));
      A={n:mail(u),admin:!!d.admin,k,ch:d.channels||[]};done=true;box.remove();res(A)}
    catch(e){show(null,'Không tải được quyền: '+(e.code||e.message))}})});

window.EZ={ready,NoKey,text,meta:()=>metaP,db,
  has:ch=>!!(A&&A.k[ch]),perm:p=>!!(A&&(A.admin||A.ch.includes(p))),name:()=>A&&A.n,isAdmin:()=>!!(A&&A.admin),
  logout(){auth.signOut().then(()=>{location.hash='';location.reload()})}};
})();
