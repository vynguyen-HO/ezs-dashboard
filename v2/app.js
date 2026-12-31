/* EZS Dashboard v2 — desktop layout: sidebar + topbar time filter + KPI cards + Chart.js charts + sortable tables.
   Reads the same data files as the other pages (../shopee/data, ../tiktok/data, ../media/data, ../pr-mkt/data). */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dt=s=>Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10));
const ds=t=>new Date(t).toISOString().slice(0,10);
const addD=(s,n)=>ds(dt(s)+n*864e5);
const fd=s=>s?`${String(+s.slice(8,10)).padStart(2,'0')}/${s.slice(5,7)}`:'';
const fdy=s=>s?`${fd(s)}/${s.slice(0,4)}`:'';
const vnDay=ts=>ds(ts*1000+7*3600e3);
function money(v){if(v==null||!isFinite(v))return '–';const a=Math.abs(v);
  if(a>=1e12)return Math.round(v/1e9).toLocaleString('en-US')+' tỷ';/* từ 1.000 tỷ: dấu , ngăn hàng nghìn (2,804 tỷ) */
  if(a>=1e9)return (v/1e9).toFixed(a>=1e11?0:a>=1e10?1:2).replace('.',',')+' tỷ';
  if(a>=1e6)return (a>=1e8?Math.round(v/1e6):(v/1e6).toFixed(1).replace('.',','))+' tr';if(a>=1e3)return Math.round(v/1e3)+'k';return Math.round(v)+'đ'}
const int=v=>v==null||!isFinite(v)?'–':Math.round(v).toLocaleString('vi-VN');
const kf=v=>{if(v==null||!isFinite(v))return '–';const a=Math.abs(v),g=v<0?'-':'';return a>=1e6?g+(a/1e6).toFixed(1).replace('.',',')+'M':a>=1e4?g+Math.round(a/1e3)+'k':a>=1e3?g+(a/1e3).toFixed(1).replace('.',',')+'k':g+Math.round(a)};
const pct=v=>v==null||!isFinite(v)?'–':(v*100).toFixed(1).replace('.',',')+'%';
const xx=v=>v==null||!isFinite(v)?'–':v.toFixed(2).replace('.',',');
const chg=(c,p)=>(c==null||p==null||!p)?null:(c-p)/Math.abs(p);
const div=(a,b)=>b?a/b:null;
function parseCSV(t){const L=t.replace(/^﻿/,'').trim().split(/\r?\n/);const h=L[0].split(',');const out=new Array(L.length-1);
  for(let j=1;j<L.length;j++){const l=L[j];let c;if(l.indexOf('"')<0)c=l.split(',');else{c=[];let cur='',q=false;
    for(let i=0;i<l.length;i++){const ch=l[i];if(q){if(ch==='"'){if(l[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}else if(ch==='"')q=true;else if(ch===','){c.push(cur);cur=''}else cur+=ch}c.push(cur)}
    const o={};for(let i=0;i<h.length;i++)o[h[i]]=c[i];out[j-1]=o}return out}
const V='?v='+Date.now().toString(36);
/* dữ liệu đã mã hoá theo kênh (crypt.js); kênh không được cấp quyền = rỗng */
const noKey=d=>e=>{if(e instanceof EZ.NoKey)return d;throw e};
const csv=p=>EZ.text(p).then(parseCSV).catch(noKey([]));
const json=p=>EZ.text(p).then(JSON.parse).catch(noKey(/channels\.json$/.test(p)?[]:{}));
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
const YD=addD(today,-1);
const cleanTitle=s=>String(s||'').replace(/^(\s*[\[【][^\]】]*[\]】]\s*)+/,'');
/* chữ Kirin giống chữ Latin (vd La Rоche-Pоsay gõ bằng о Kirin) đổi về Latin trước khi lấy key */
const CYR={'а':'a','е':'e','о':'o','р':'p','с':'c','у':'y','х':'x','і':'i','ј':'j','ѕ':'s','к':'k','м':'m','т':'t','н':'h','в':'b'};
const bkey=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[а-яіјѕ]/g,c=>CYR[c]||c).replace(/[^a-z0-9]/g,'');
/* brand key: gộp tên brand giữa các kênh (bỏ dấu, bỏ "THE" đầu, bỏ đuôi như Laboratory / Viet Nam / Beauty / Professional) */
const BSTOP=/(laboratory|laboratories|officialstore|official|store|vietnam|vn|paris|professional|beauty|cosmetics|korea)$/;
/* tên brand khác nhau nhưng là một brand: BALIAS key → key chuẩn, BNAME key → tên hiển thị (v2/brand_alias.js, sinh từ tools/brand/brand_alias.csv) */
const bk=s=>{let k=bkey(s).replace(/^the(?=.{3})/,'');for(let i=0;i<2;i++){const k2=k.replace(BSTOP,'');if(k2.length>=3)k=k2}k=BALIAS[k]||k;return k||String(s||'')};
/* channel logos (inline SVG) */
const ICON={
  shopee:'<svg class="logo" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#ee4d2d"/><path d="M8.6 8.2V7.6a3.4 3.4 0 0 1 6.8 0v.6" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M5.3 8.2h13.4l-.9 11a1.4 1.4 0 0 1-1.4 1.3H7.6a1.4 1.4 0 0 1-1.4-1.3z" fill="#fff"/><text x="12" y="18.2" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="9" font-weight="700" fill="#ee4d2d">S</text></svg>',
  tiktok:'<svg class="logo" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#000"/><g transform="translate(4.2 3.6) scale(.68)"><path fill="#25f4ee" transform="translate(-.9 -.7)" d="M16.6 5.8a4.8 4.8 0 0 1-3.8-4.3V1h-3.4v13.7a2.9 2.9 0 1 1-2-2.8V8.4a6.3 6.3 0 1 0 5.4 6.3V7.8a8.2 8.2 0 0 0 4.8 1.5V5.9z"/><path fill="#fe2c55" transform="translate(.9 .7)" d="M16.6 5.8a4.8 4.8 0 0 1-3.8-4.3V1h-3.4v13.7a2.9 2.9 0 1 1-2-2.8V8.4a6.3 6.3 0 1 0 5.4 6.3V7.8a8.2 8.2 0 0 0 4.8 1.5V5.9z"/><path fill="#fff" d="M16.6 5.8a4.8 4.8 0 0 1-3.8-4.3V1h-3.4v13.7a2.9 2.9 0 1 1-2-2.8V8.4a6.3 6.3 0 1 0 5.4 6.3V7.8a8.2 8.2 0 0 0 4.8 1.5V5.9z"/></g></svg>',
  web:'<svg class="logo" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877f2"/><path fill="#fff" d="M13.4 24v-8.6h2.9l.4-3.4h-3.3V9.9c0-1 .3-1.6 1.7-1.6h1.8v-3a24 24 0 0 0-2.6-.1c-2.6 0-4.3 1.6-4.3 4.4V12H7.1v3.4H10V24z"/></svg>'};


/* ---------- data ---------- */
/* Shopee: acc trong data → ID kênh live (Creator Center). HO = hannahteam1, các ID khác tính là MCN */
const SHID={HO:'hannahteam1',HT:'olalamedia2'},shId=a=>SHID[a]||a||'hannahteam1';
/* tên kênh hiển thị (BOD report): hannahteam1 = Hannaholala, olalamedia2 = Olala Team */
const SHNM={hannahteam1:'Hannaholala',olalamedia2:'Olala Team'},shNm=i=>SHNM[i]||i;
const D={},ST={};
/* plan theo tháng (shopee|tiktok|website/data/plan.csv: month,line,plan) -> {month:{line:plan}} */
const planOf=r=>{const P={};for(const x of r){(P[x.month]=P[x.month]||{})[x.line]=+x.plan||0}return P};
const LOAD={
  sh:async()=>{const [sku,items,aff,afs,ovw,gal,brt,vov,lhs]=await Promise.all([csv('shopee/data/sku_daily.csv'),csv('shopee/data/items.csv'),csv('shopee/data/aff_brand_daily.csv'),csv('shopee/data/aff_src_daily.csv').catch(()=>[]),csv('shopee/data/live_overview_daily.csv').catch(()=>[]),csv('shopee/data/live_gap_alloc.csv').catch(()=>[]),csv('shopee/data/buyer_ratio.csv').catch(()=>[]),csv('shopee/data/video_overview_daily.csv').catch(()=>[]),csv('shopee/data/live_sessions.csv').catch(()=>[])]);
    /* GMV Buyer = "Thành tiền" buyer thực trả (sau voucher, xu, hỗ trợ vận chuyển) = GMV Seller (Creator Center) × tỷ lệ của SKU trong tháng
       (tiền trả / đơn trên Affiliate ÷ giá bán / đơn trên Creator Center, tools/shopee/buyer_ratio.py); SKU không có số Affiliate, video
       và phần live chưa có trong danh sách sản phẩm dùng tỷ lệ trung bình của kênh trong tháng; tháng chưa có tỷ lệ dùng tháng gần nhất */
    const BR={},BRA={};for(const r of brt){if(r.item_id)BR[r.month+'|'+r.acc+'|'+r.item_id]=+r.ratio;else BRA[r.month+'|'+r.acc]=+r.ratio}
    const brMon={};for(const k in BRA){const [m,a]=k.split('|');(brMon[a]=brMon[a]||[]).push(m)}for(const a in brMon)brMon[a].sort();
    const rAcc=(d,acc)=>{const m=d.slice(0,7);if(BRA[m+'|'+acc])return BRA[m+'|'+acc];const L=brMon[acc]||[];if(!L.length)return .72;const n=L.find(x=>x>=m)||L[L.length-1];return BRA[n+'|'+acc]},
      rItem=(d,acc,id)=>BR[d.slice(0,7)+'|'+acc+'|'+id]||rAcc(d,acc);
    const I={};items.forEach(r=>I[r.item_id]=r);const rows=[];let mx='';
    /* GMV chính = GMV Buyer (gl / gv, ước tính như trên); GMV Seller = đơn đã đặt trên Creator Center (lp / vp) giữ ở gls / gvs */
    for(const r of sku){const gls=+r.lp||0,gvs=+r.vp||0,o=+r.lo||0;if(!gls&&!gvs&&!o)continue;const it=I[r.item_id]||{};const q=rItem(r.date,r.acc,r.item_id),gl=gls*q,gv=gvs*(BR[r.date.slice(0,7)+'|'+r.acc+'|'+r.item_id]||rAcc(r.date,r.acc));
      const b=it.brand||'Chưa xác định';rows.push({pf:'sh',d:r.date,ch:r.acc==='HO'?'HO':'MCN',sid:shId(r.acc),gl,gv,gls,gvs,o,lp:gl,b,k:bk(b),id:r.item_id});if(r.date>mx)mx=r.date}
    /* Creator Center chỉ trả tối đa 1.000 sản phẩm / ngày: phần GMV live còn thiếu so với tổng chính thức (live_overview_daily)
       thành một dòng "Chưa phân bổ brand" để tổng GMV đủ; brand của phần này không biết được */
    const UNB='Chưa phân bổ brand',sumS={},sumO={};for(const r of rows){const k=r.d+'|'+r.sid;sumS[k]=(sumS[k]||0)+r.gls;sumO[k]=(sumO[k]||0)+r.o}const gaps=[];
    const GA={};for(const r of gal){(GA[r.date+'|'+r.acc]=GA[r.date+'|'+r.acc]||[]).push(r)}
    for(const r of ovw){const sid=shId(r.acc),ch=r.acc==='HO'?'HO':'MCN',gapS=(+r.placed||0)-(sumS[r.date+'|'+sid]||0);if(!(gapS>Math.max(5e6,.02*(+r.placed||0))))continue;
      /* phần thiếu tính theo GMV Seller (đơn đã đặt); GMV Buyer của phần này = × tỷ lệ trung bình của kênh trong tháng */
      const q=rAcc(r.date,r.acc),gapB=gapS*q,gap=gapS;
      /* phần thiếu đã chia ước tính theo brand (live_gap_alloc: tỷ trọng GMV Affiliate của các sản phẩm không có trong danh sách) */
      const n0=rows.length;let rest=gap;for(const a of GA[r.date+'|'+r.acc]||[]){const v=Math.min(+a.gmv||0,rest);if(v<=0)continue;rest-=v;rows.push({d:r.date,ch,sid,gl:v*q,gv:0,gls:v,gvs:0,o:0,lp:0,b:a.brand,k:bk(a.brand),id:'',cut:1,est:1})}
      if(rest>1e6)rows.push({d:r.date,ch,sid,gl:rest*q,gv:0,gls:rest,gvs:0,o:0,lp:0,b:UNB,k:bk(UNB),id:'',cut:1});
      /* số đơn còn thiếu so với tổng chính thức (overview orders) chia theo GMV của các dòng bù */
      const og=Math.max(0,(+r.orders||0)-(sumO[r.date+'|'+sid]||0)),add=rows.slice(n0),ag=add.reduce((x,y)=>x+y.gls,0);if(og&&ag)for(const y of add)y.o=og*y.gls/ag;
      gaps.push([r.date,sid,gapB,(gap-rest)*q])}
    /* Video: danh sách sản phẩm video thường chưa có số ngày gần nhất lúc job chạy; tổng chính thức (video_overview_daily) bù phần thiếu,
       chia về brand theo tỷ trọng GMV video của kênh 14 ngày trước đó (ước tính) */
    const vgaps=[];{const sv={},vb={};for(const r of rows){if(!r.gvs)continue;const k=r.d+'|'+r.sid;sv[k]=(sv[k]||0)+r.gvs}
     for(const r of vov){const sid=shId(r.acc),ch=r.acc==='HO'?'HO':'MCN',gapS=(+r.placed||0)-(sv[r.date+'|'+sid]||0);if(!(gapS>Math.max(1e6,.05*(+r.placed||0))))continue;
      const d0=new Date(r.date+'T00:00:00Z');d0.setUTCDate(d0.getUTCDate()-14);const lo=d0.toISOString().slice(0,10),W={};let tw=0;
      for(const x of rows)if(x.sid===sid&&x.gvs&&!x.est&&x.d>=lo&&x.d<r.date){W[x.b]=(W[x.b]||0)+x.gvs;tw+=x.gvs}
      const q=rAcc(r.date,r.acc);if(!tw)W[UNB]=tw=1;
      for(const b in W){const v=gapS*W[b]/tw;rows.push({d:r.date,ch,sid,gl:0,gv:v*q,gls:0,gvs:v,o:0,lp:0,b,k:bk(b),id:'',cut:1,est:1})}
      vgaps.push([r.date,sid,gapS*q])}}
    const affR=aff.map(r=>({d:r.date,ch:r.acc==='HO'?'HO':'MCN',sid:shId(r.acc),b:r.brand||'Khác',k:bk(r.brand||'Khác'),nmv:+r.aff_gmv||0,pl:r.aff_gmv_placed===''||r.aff_gmv_placed==null?null:+r.aff_gmv_placed,o:+r.aff_orders||0}));
    /* Affiliate tách Live / Video (aff_src_daily, có từ 10/2026); srcMin = ngày đầu có số tách theo ID kênh */
    const affS={live:[],video:[]},srcMin={};for(const r of afs){const sid=shId(r.acc);if(!srcMin[sid]||r.date<srcMin[sid])srcMin[sid]=r.date;if(!affS[r.src])continue;
      affS[r.src].push({d:r.date,ch:r.acc==='HO'?'HO':'MCN',sid,b:r.brand||'Khác',k:bk(r.brand||'Khác'),nmv:+r.aff_gmv||0,pl:+r.aff_gmv_placed||0,o:+r.aff_orders||0})}
    /* Phiên live kéo dài nhiều ngày (megalive): Creator Center ghi cả phiên vào ngày bắt đầu, các ngày sau = 0.
       Chia lại GMV live (và đơn) của ngày bắt đầu cho các ngày của phiên theo tỷ trọng GMV live Affiliate (GMV Buyer) từng ngày */
    const OV={},AL={},spread=[],nd=d=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+1);return x.toISOString().slice(0,10)};
    for(const r of ovw)OV[r.date+'|'+shId(r.acc)]=+r.placed||0;for(const r of affS.live)AL[r.d+'|'+r.sid]=(AL[r.d+'|'+r.sid]||0)+r.pl;
    for(const r of ovw){const sid=shId(r.acc);if(!((+r.placed||0)>0))continue;const days=[r.date];let d=nd(r.date);
      while(OV[d+'|'+sid]===0&&(AL[d+'|'+sid]||0)>0){days.push(d);d=nd(d)}if(days.length<2)continue;
      const w=days.map(x=>AL[x+'|'+sid]||0),W=w.reduce((a,b)=>a+b,0);if(!W)continue;const sh=w.map(x=>x/W);
      for(const x of rows.filter(y=>y.d===r.date&&y.sid===sid&&(y.gl>0||y.gls>0))){for(let i=1;i<days.length;i++)if(sh[i])rows.push({...x,d:days[i],gl:x.gl*sh[i],gv:0,gls:x.gls*sh[i],gvs:0,o:x.o*sh[i],lp:x.lp*sh[i],sp:1});x.gl*=sh[0];x.gls*=sh[0];x.o*=sh[0];x.lp*=sh[0]}
      spread.push([sid,days,+r.placed||0])}
    const plan=planOf(await csv('shopee/data/plan.csv').catch(()=>[]));
    return {rows,aff:affR,affS,srcMin,gaps,vgaps,spread,plan,items:I,lh:lhs.map(r=>({d:r.date,sid:shId(r.acc),du:+r.duration_min||0})),max:mx}},
  tt:async()=>{const [ls,vd,cd]=await Promise.all([csv('tiktok/data/live_sessions.csv'),csv('tiktok/data/video_daily.csv').catch(()=>[]),csv('tiktok/data/creator_daily.csv').catch(()=>[])]);
    const live=ls.map(r=>({d:r.date,ch:r.channel,cr:r.creator,ti:r.title,g:+r.gmv||0,o:+r.sku_orders||0,c:+r.customers||0,v:+r.viewers||0,du:+r.duration_min||0}));
    const vid=vd.map(r=>({d:r.date,ch:r.channel,cr:r.creator,g:+r.gmv||0}));
    /* GMV theo ngày đúng như Partner Center (Creator Analytics: LIVE-attributed, video-attributed, Creator-attributed GMV) có trong
       creator_daily.csv từ cdMin tới cdMax (Partner Center giữ ~1 năm); ngoài khoảng đó (cũ hơn, hoặc số creator chưa công bố)
       dùng tổng các phiên live và video_daily.
       live = phiên live (số phiên, đơn, viewers); gl / video / oth = GMV live, video và GMV khác (ngoài live / video) theo creator / ngày. */
    const cdMax=cd.reduce((a,r)=>r.date>a?r.date:a,''),cdMin=cd.reduce((a,r)=>!a||r.date<a?r.date:a,''),out=d=>!cdMax||d<cdMin||d>cdMax;
    const gl=[],video=[],oth=[];
    for(const r of cd){const g=+r.gmv||0,l=+r.live_gmv||0,v=+r.video_gmv||0,b={d:r.date,ch:r.channel,cr:r.creator};
      if(l)gl.push({...b,g:l});if(v)video.push({...b,g:v});if(g-l-v)oth.push({...b,g:g-l-v})}
    for(const r of live)if(out(r.d))gl.push({d:r.d,ch:r.ch,cr:r.cr,g:r.g});
    for(const r of vid)if(out(r.d))video.push(r);
    const plan=planOf(await csv('tiktok/data/plan.csv').catch(()=>[]));
    return {live,gl,video,oth,cdMin,cdMax,plan,max:[...live,...vid].reduce((a,r)=>r.d>a?r.d:a,'')}},
  web:async()=>{const [dl,sk,it,bc]=await Promise.all([csv('website/data/web_daily.csv'),csv('website/data/web_sku_daily.csv'),csv('website/data/web_items.csv').catch(()=>[]),csv('website/data/brand_cancel_avg.csv').catch(()=>[])]);
    /* cancel trung bình theo brand của Scom (sheet FB.JT, 1 − NMV / HRV GMV, T1–T9/2026); bỏ tiền tố "TOTAL " để khớp tên brand */
    const canc={};let cg=0,cn=0;bc.forEach(r=>{const g=+r.hrv_gmv||0,n=+r.nmv||0;cg+=g;cn+=n;if(g)canc[bk(String(r.brand).replace(/^TOTAL\s+/i,''))]=1-n/g});const cancAvg=cg?1-cn/cg:null;
    const rows=dl.map(r=>({d:r.date,ch:r.channel,o:+r.orders||0,q:+r.qty||0,g:+r.gmv||0,co:+r.cancel_orders||0,cg:+r.cancel_gmv||0}));
    const sku=sk.map(r=>{const b=r.brand||'Chưa xác định';return {pf:'wb',d:r.date,ch:r.channel,id:r.sku,b,k:bk(b),camp:r.camp||'–',o:+r.orders||0,q:+r.qty||0,g:+r.gmv||0,co:+r.cancel_orders||0,cg:+r.cancel_gmv||0}});
    const items={};it.forEach(r=>items[r.sku]=r.name);
    const plan=planOf(await csv('website/data/plan.csv').catch(()=>[]));
    return {rows,sku,items,canc,cancAvg,plan,min:rows.reduce((a,r)=>!a||r.d<a?r.d:a,''),max:rows.reduce((a,r)=>r.d>a?r.d:a,'')}},
  ttp:async()=>{const [pd,pr,nm]=await Promise.all([csv('tiktok/data/product_daily.csv'),csv('tiktok/data/products.csv'),csv('tiktok/data/shop_nmv_monthly.csv').catch(()=>[])]);
    const P={};pr.forEach(r=>P[r.product_id]=r);
    /* NMV TikTok: tỷ lệ NMV/GMV của shop trong tháng (sheet PFM, tools/tiktok/nmv.py); shop thiếu dùng tỷ lệ chung của tháng; tháng chưa có thì null */
    const RS={},RM={},AG={};nm.forEach(r=>{const g=+r.gmv||0,n=+r.nmv||0;if(g)RS[r.month+'|'+r.shop]=n/g;const a=AG[r.month]=AG[r.month]||[0,0];a[0]+=g;a[1]+=n});for(const m in AG)RM[m]=AG[m][0]?AG[m][1]/AG[m][0]:null;
    const nmL=Object.keys(RM).sort().pop()||'';return {nmMax:nmL,nmRate:nmL?RM[nmL]:null,rows:pd.map(r=>({pf:'tt',d:r.date,ch:r.channel,cr:r.creator,id:r.product_id,g:+r.gmv||0,gl:+r.live_direct_gmv||0,gv:+r.video_direct_gmv||0,o:+r.orders||0,b:(P[r.product_id]||{}).brand||'Chưa xác định'})).map(r=>{r.k=bk(r.b);const m=r.d.slice(0,7),sh=(P[r.id]||{}).shop,q=RS[m+'|'+sh]??RM[m];r.n=q==null?null:r.g*q;return r}),P,
      min:pd.reduce((a,r)=>!a||r.date<a?r.date:a,''),max:pd.reduce((a,r)=>r.date>a?r.date:a,'')}},
  md:async()=>{const [camps,daily,sts]=await Promise.all([csv('media/data/campaigns.csv'),csv('media/data/campaign_daily.csv'),csv('media/data/campaign_status.csv').catch(()=>[])]);
    const C={},STS={};camps.forEach(c=>C[c.key]=c);sts.forEach(r=>STS[r.key]=r);let mx='',smx='';
    const rows=daily.map(r=>{const c=C[r.key]||{};const ch=c.channel||'?';let f='video';
      if(c.type==='gmv_max_live'||ch==='Shopee'||(c.type==='ads'&&ch==='TikTok'&&/lsa|live|realtime|retarget/i.test(c.name||'')))f='live';
      if(+r.spend&&r.date>mx)mx=r.date;if(ch==='Shopee'&&+r.spend&&r.date>smx)smx=r.date;
      return {k:r.key,d:r.date,ch,f,sp:+r.spend||0,rv:+r.revenue||0,od:+r.orders||0,im:+r.impressions||0,cl:+r.clicks||0,camp:c.name||r.key,acc:c.account||'',ob:c.objective||'(trống)'}}).filter(r=>r.sp||r.rv);
    const shOn=new Set(rows.filter(r=>r.ch==='Shopee'&&r.d===smx&&r.sp).map(r=>r.k));
    const shFresh=smx&&smx>=addD(mx,-1);
    rows.forEach(r=>{r.st=r.ch==='Shopee'?(!shFresh?'na':shOn.has(r.k)?'on':'off'):STS[r.k]?(STS[r.k].status==='ACTIVE'?'on':'off'):'na'});
    return {rows,max:mx,stDay:sts.reduce((a,r)=>r.checked>a?r.checked:a,''),shDay:smx,shFresh}},
  /* category cấp 1/2/3 theo sản phẩm (tools/category/build.py): Shopee = category của Shopee; TikTok / Scom = ước tính theo sản phẩm Shopee cùng brand, tên gần nhất (est=1) */
  cat:async()=>{const r=await csv('category/data/item_cat.csv');const M={sh:{},tt:{},wb:{}};for(const x of r)if(M[x.pf]&&x.c1)M[x.pf][x.id]=[x.c1,x.c2||'',x.c3||'',x.est==='1'];return M},
  fin:async()=>{const r=await csv('finance/data/payments.csv');const rows=r.map(x=>({pf:x.platform,acc:x.account,d:x.date,amt:+x.amount||0,sub:x.subtotal===''||x.subtotal==null?null:+x.subtotal,tax:x.tax===''||x.tax==null?null:+x.tax,st:x.status,kind:x.kind||'',doc:x.doc||''}));
    const mx={},mn={};rows.forEach(x=>{if(!mx[x.pf]||x.d>mx[x.pf])mx[x.pf]=x.d;if(!mn[x.pf]||x.d<mn[x.pf])mn[x.pf]=x.d});return {rows,max:mx,min:mn}},
  /* PnL: % hoa hồng + danh mục chi phí (pnl_config.json), chi phí nhập tay theo tháng (pnl_costs.csv) */
  pnl:async()=>{const [cfg,rows]=await Promise.all([json('finance/data/pnl_config.json'),csv('finance/data/pnl_costs.csv').catch(()=>[])]);
    if(!cfg||!cfg.cms)throw new Error('thiếu pnl_config');
    const costs=rows.map(r=>({m:String(r.month||'').trim().slice(0,7),c:String(r.channel||'').trim().toLowerCase(),it:String(r.item||'').trim(),v:+r.amount||0})).filter(r=>/^\d{4}-\d{2}$/.test(r.m)&&r.it);
    return {cfg,costs}},
  pr:async()=>{const [C,Vd,F,S2]=await Promise.all([json('pr-mkt/data/channels.json'),json('pr-mkt/data/videos.json'),json('pr-mkt/data/followers.json'),json('pr-mkt/data/status.json')]);
    const names={};C.forEach(c=>names[c.h]=c.d||c.h);const vids=[];
    for(const id in Vd){const v=Vd[id];if(!v.ts)continue;vids.push({d:vnDay(v.ts),ch:v.h,vw:v.s?v.s[0]||0:0,tag:v.tag?1:0,ti:v.title||id})}
    const fdays=Object.keys(F).sort();return {C,names,vids,F,ST:S2,fdays,max:fdays[fdays.length-1]}},
};
function load(k){if(ST[k])return;ST[k]='loading';LOAD[k]().then(r=>{D[k]=r;ST[k]='ok'}).catch(e=>{ST[k]='err';console.error(k,e)}).finally(render)}
const ready=(...k)=>k.every(x=>ST[x]==='ok');
const waitBox=(...k)=>`<div class="loading">${k.some(x=>ST[x]==='err')?'Không tải được dữ liệu ('+k.filter(x=>ST[x]==='err').join(', ')+')':'Đang tải dữ liệu…'}</div>`;

/* ---------- state ---------- */
const S={view:'overview',p:'mtd',f:null,t:null,showDates:false,
  shAcc:'all',shIds:new Set(),shFmt:'all',ttAcc:'all',ttIds:new Set(),ttFmt:'all',c1:'',c2:'',c3:'',pop:'',mpQ:{},brPf:'all',brPfS:new Set(),brIds:new Set(),brSelS:new Set(),brMetS:new Set(),finAcc:'all',finSt:'all',finKind:'all',mdCh:'all',mdSt:'all',mdObj:new Set(),brPfs:new Set(['sh','tt','wb']),brAcc:'all',pdPf:'all',pdQ:'',wbCh:'web',brands:new Set(),brQ:'',brOpen:false,crmPf:new Set(),crmTier:'all',crmSt:'',crmSel:'',crmCL:'1',crmX:'hp',crmY:'rel',crmR:'gC',crmN:'60',sort:{}};
/* MTD / YTD / tháng trước theo ngày hôm nay (giờ VN), số tới hôm qua; ngày 1 của tháng: MTD = đúng ngày 1 */
const M0=today.slice(0,8)+'01',Y0=today.slice(0,4)+'-01-01',LME=addD(M0,-1);
function preset(p){const e=YD;if(p==='t')return [today,today];if(p==='d')return [e,e];if(p==='7')return [addD(e,-6),e];if(p==='30')return [addD(e,-29),e];
  if(p==='mtd')return [M0,e<M0?M0:e];if(p==='ytd')return [Y0,e<Y0?Y0:e];if(p==='lm')return [LME.slice(0,8)+'01',LME];return [S.f,S.t]}
const prevRange=(f,t)=>{const n=Math.round((dt(t)-dt(f))/864e5)+1;return [addD(f,-n),addD(f,-1)]};
const days=(f,t)=>{const a=[];for(let d=f;d<=t;d=addD(d,1))a.push(d);return a};
const chartDays=(f,t)=>{const n=days(f,t);return n.length>=7?n:days(addD(t,-13),t)};
const inR=(r,f,t)=>r.d>=f&&r.d<=t;
const accOk=(r,a)=>a==='all'||r.ch===a;
/* category filter: dòng sản phẩm (pf + id) khớp cate 1 / 2 / 3 đang chọn; dòng không có sản phẩm (Affiliate theo brand, phần GMV chưa phân bổ) bị loại khi lọc */
const catOn=()=>!!S.c1;
const catOf=r=>D.cat&&r.pf&&D.cat[r.pf]?D.cat[r.pf][r.id]:null;
const catOk=r=>{if(!S.c1)return true;const c=catOf(r);return !!c&&c[0]===S.c1&&(!S.c2||c[1]===S.c2)&&(!S.c3||c[2]===S.c3)};
const brOk=r=>(!S.brands.size||S.brands.has(r.k))&&catOk(r);
/* lọc theo sản phẩm (brand hoặc category) đang bật */
const pfOn=()=>S.brands.size>0||catOn();
const catLabel=()=>[S.c1,S.c2,S.c3].filter(Boolean).join(' › ');
const fLabel=()=>[S.brands.size?'brand '+brLabel():'',catOn()?'category '+catLabel():''].filter(Boolean).join(' · ');
/* ID kênh (chọn nhiều): Set rỗng = tất cả */
const sidOk=(r,ids)=>!ids||!ids.size||ids.has(r.sid);
const crOk=(r,ids)=>!ids||!ids.size||ids.has(r.cr);

/* ---------- aggregates ---------- */
const affRows=fmt=>D.sh.affS&&D.sh.affS[fmt]?D.sh.affS[fmt]:D.sh.aff;
function shTot(f,t,acc='all',fmt='all',brand=S.brands,ids=null){const s={gl:0,gv:0,gls:0,gvs:0,o:0,lp:0,nmv:0,apl:0,anm:0,ao:0};if(!D.sh)return s;
  for(const r of D.sh.rows)if(inR(r,f,t)&&accOk(r,acc)&&sidOk(r,ids)&&(!brand||!brand.size||brand.has(r.k))&&catOk(r)){s.gl+=r.gl;s.gv+=r.gv;s.gls+=r.gls||0;s.gvs+=r.gvs||0;s.o+=r.o;s.lp+=r.lp}
  /* Affiliate chỉ có theo brand, không lọc được theo category */
  if(!catOn())for(const r of affRows(fmt))if(inR(r,f,t)&&accOk(r,acc)&&sidOk(r,ids)&&(!brand||!brand.size||brand.has(r.k))){s.nmv+=r.nmv;s.ao+=r.o;if(r.pl!=null){s.apl+=r.pl;s.anm+=r.nmv}}
  if(catOn()){s.nmv=null;s.ao=null}
  s.g=fmt==='live'?s.gl:fmt==='video'?s.gv:s.gl+s.gv;s.gs=fmt==='live'?s.gls:fmt==='video'?s.gvs:s.gls+s.gvs;s.cancel=s.apl?1-s.anm/s.apl:null;s.aov=div(s.lp,s.o);return s}
function ttTot(f,t,acc='all',fmt='all',ids=null){const s={gl:0,gv:0,o:0,c:0,v:0,n:0,du:0};
  if(pfOn()){if(!D.ttp)return (s.g=0,s);let g=0;for(const r of D.ttp.rows)if(inR(r,f,t)&&accOk(r,acc)&&crOk(r,ids)&&brOk(r)){g+=r.g;s.gl+=r.gl;s.gv+=r.gv;s.o+=r.o}
    s.g=fmt==='live'?s.gl:fmt==='video'?s.gv:g;s.n=null;s.aov=div(g,s.o);s.br=1;return s}
  if(!D.tt)return s;
  s.gx=0;const ok=r=>inR(r,f,t)&&accOk(r,acc)&&crOk(r,ids);
  if(fmt!=='video'){for(const r of D.tt.live)if(ok(r)){s.o+=r.o;s.c+=r.c;s.v+=r.v;s.n++;s.du+=r.du}for(const r of D.tt.gl)if(ok(r))s.gl+=r.g}
  if(fmt!=='live')for(const r of D.tt.video)if(ok(r))s.gv+=r.g;
  if(fmt==='all')for(const r of D.tt.oth)if(ok(r))s.gx+=r.g;
  s.g=s.gl+s.gv+s.gx;s.aov=div(s.gl,s.o);s.gph=div(s.gl,s.du/60);return s}
const OBJ_N={OUTCOME_SALES:'Sales',OUTCOME_ENGAGEMENT:'Engagement',OUTCOME_AWARENESS:'Awareness',OUTCOME_TRAFFIC:'Traffic',OUTCOME_LEADS:'Leads',OUTCOME_APP_PROMOTION:'App promotion',GMV_MAX:'GMV Max',PRODUCT_SALES:'Product sales',LIVE_ADS:'Live Ads',VIDEO_VIEWS:'Video views',WEB_CONVERSIONS:'Web conversions',ENGAGEMENT:'Engagement',REACH:'Reach',TRAFFIC:'Traffic'};
const objN=o=>OBJ_N[o]||o;
const stOk=r=>S.mdSt==='all'||r.st===S.mdSt;
const roasL=ch=>ch==='TikTok'?'ROI':ch==='all'?'ROAS/ROI':'ROAS';
function mdTot(f,t,ch='all',ob=null,st=false){const s={sp:0,rv:0,od:0,im:0,cl:0};if(!D.md)return s;
  for(const r of D.md.rows)if(inR(r,f,t)&&(ch==='all'||r.ch===ch)&&(!ob||!ob.size||ob.has(r.ch+'|'+r.ob))&&(!st||stOk(r))){s.sp+=r.sp;s.rv+=r.rv;s.od+=r.od;s.im+=r.im;s.cl+=r.cl}
  s.roas=div(s.rv,s.sp);s.ctr=div(s.cl,s.im);s.cpc=div(s.sp,s.cl);s.aov=div(s.rv,s.od);return s}
function webTot(f,t,ch='web'){const s={g:0,o:0,q:0,co:0,cg:0};if(!D.web)return s;for(const r of (pfOn()?D.web.sku.filter(brOk):D.web.rows))if(inR(r,f,t)&&(ch==='all'||r.ch===ch)){s.g+=r.g;s.o+=r.o;s.q+=r.q;s.co+=r.co;s.cg+=r.cg}
  s.aov=div(s.g,s.o);s.cancel=div(s.co,s.o+s.co);return s}
function series(rows,f,t,val,filt){const m={};for(const r of rows)if(inR(r,f,t)&&(!filt||filt(r)))m[r.d]=(m[r.d]||0)+val(r);return m}
function groupSum(rows,key,fields,filt){const G=new Map();for(const r of rows){if(filt&&!filt(r))continue;const k=typeof key==='function'?key(r):r[key];let a=G.get(k);
  if(!a){a={k};fields.forEach(x=>a[x]=0);G.set(k,a)}fields.forEach(x=>a[x]+=r[x]||0)}return [...G.values()]}

/* brands across Shopee (Creator GMV) + TikTok (product GMV) */
function brandTable(f,t,pf,acc,web=false,ids=null){const M=new Map(),has=x=>pf==='all'||(pf instanceof Set?pf.has(x):pf===x),idOk=k=>!ids||!ids.size||ids.has(k);
  const add=(name,field,v)=>{if(!v)return;const k=bk(name);let o=M.get(k);if(!o){o={k,names:{},sh:0,sha:0,shn:0,tt:0,ttn:0,shl:0,shv:0,ttl:0,ttv:0,wb:0,wbg:0,sho:0,tto:0,wbo:0,shcp:0,shcn:0,ttcg:0};M.set(k,o)}o[field]+=v;o.names[name]=(o.names[name]||0)+v};
  if(has('sh')&&D.sh)for(const r of D.sh.rows)if(inR(r,f,t)&&accOk(r,acc)&&idOk('sh:'+r.sid)&&catOk(r)){add(r.b,'sh',r.gl+r.gv);add(r.b,'shl',r.gl);add(r.b,'shv',r.gv);const q=M.get(r.k);if(q){q.sho+=r.o;const m=r.d.slice(0,7);(q.shm=q.shm||{})[m]=(q.shm[m]||0)+r.gl+r.gv}}
  if(has('sh')&&D.sh&&!catOn())for(const src of ['live','video'])for(const r of (D.sh.affS[src]||[]))if(inR(r,f,t)&&accOk(r,acc)&&idOk('sh:'+r.sid)&&M.has(r.k))M.get(r.k).sha+=r.pl;
  /* NMV Shopee = Affiliate NMV (đã trừ huỷ, mọi nguồn) của brand */
  if(has('sh')&&D.sh&&!catOn())for(const r of D.sh.aff)if(inR(r,f,t)&&accOk(r,acc)&&idOk('sh:'+r.sid)&&M.has(r.k)){const q=M.get(r.k);q.shn+=r.nmv;/* cancel rate Shopee: Affiliate đã đặt vs NMV, chỉ ngày có số đã đặt (từ 09/2026) */if(r.pl!=null){q.shcp+=r.pl;q.shcn+=r.nmv;const m=r.d.slice(0,7),z=(q.shcm=q.shcm||{})[m]=q.shcm[m]||[0,0];z[0]+=r.pl;z[1]+=r.nmv}}
  if(has('tt')&&D.ttp)for(const r of D.ttp.rows)if(inR(r,f,t)&&accOk(r,acc)&&idOk('tt:'+r.cr)&&catOk(r)){add(r.b,'tt',r.g);add(r.b,'ttl',r.gl);add(r.b,'ttv',r.gv);const q=M.get(r.k);if(q){q.tto+=r.o;if(r.n!=null){q.ttn+=r.n;q.ttnc=1;q.ttcg+=r.g}}}
  if(web&&has('wb')&&acc!=='MCN'&&D.web&&idOk('wb:web'))for(const r of D.web.sku)if(r.ch==='web'&&inR(r,f,t)&&catOk(r)){add(r.b,'wb',r.g);add(r.b,'wbg',r.g+r.cg);const q=M.get(r.k);if(q)q.wbo+=r.o}
  return [...M.values()].map(o=>({...o,name:BNAME[o.k]||Object.entries(o.names).sort((a,b)=>b[1]-a[1])[0][0],g:o.sh+o.tt+(web?o.wb:0)}))}

/* Shopee live channel IDs present in the data: [[id, 'HO'|'MCN']], by GMV */
let SHI=null;function shIds(){if(SHI)return SHI;const M=new Map();for(const r of D.sh.rows){const o=M.get(r.sid)||{c:r.ch,g:0};o.g+=r.gl+r.gv;M.set(r.sid,o)}
  return SHI=[...M].sort((a,b)=>(a[1].c==='HO'?0:1)-(b[1].c==='HO'?0:1)||b[1].g-a[1].g).map(([i,o])=>[i,o.c])}
/* products across platforms (brand filter applied) */
function prodList(f,t,pf='all',xf=null){const R=[],ok=r=>!xf||xf(r);
  if((pf==='all'||pf==='sh')&&D.sh)groupSum(D.sh.rows.filter(r=>!r.cut&&inR(r,f,t)&&brOk(r)).map(r=>({id:r.id,g:r.gl+r.gv,gl:r.gl,gv:r.gv,o:r.o})),'id',['g','gl','gv','o']).forEach(o=>{if(!o.g)return;const it=D.sh.items[o.k]||{};R.push({...o,pf:'Shopee',name:cleanTitle(it.title||o.k),brand:it.brand||'–'})});
  if((pf==='all'||pf==='tt')&&D.ttp)groupSum(D.ttp.rows.filter(r=>inR(r,f,t)&&brOk(r)&&ok(r)),'id',['g','gl','gv','o']).forEach(o=>{if(!o.g)return;const p=D.ttp.P[o.k]||{};R.push({...o,pf:'TikTok',name:cleanTitle(p.name||o.k),brand:p.brand||'–'})});
  if((pf==='all'||pf==='wb')&&D.web)groupSum(D.web.sku.filter(r=>r.ch==='web'&&inR(r,f,t)&&brOk(r)),'id',['g','o']).forEach(o=>{if(!o.g)return;const b=(D.web.sku.find(r=>r.id===o.k)||{}).b;R.push({...o,gl:null,gv:null,pf:'Website',name:D.web.items[o.k]||o.k,brand:b||'–'})});
  const P={Shopee:'sh',TikTok:'tt',Website:'wb'};R.forEach(o=>{const c=catOf({pf:P[o.pf],id:o.k});o.cat=c?[c[1]||c[0],c[2]].filter(Boolean).join(' › ')+(c[3]?' *':''):'–'});
  return R}
/* brand list for the global filter: all loaded sources, by GMV */
let BR=null,BRsig='';
function brandOpts(){const sig=['sh','ttp','web'].map(k=>ST[k]).join();if(BR&&sig===BRsig)return BR;BRsig=sig;const M=new Map();
  const add=(k,n,v)=>{let o=M.get(k);if(!o){o={k,n:{},g:0};M.set(k,o)}o.g+=v;o.n[n]=(o.n[n]||0)+v+1};
  if(D.sh)D.sh.rows.forEach(r=>add(r.k,r.b,r.gl+r.gv));if(D.ttp)D.ttp.rows.forEach(r=>add(r.k,r.b,r.g));if(D.web)D.web.sku.forEach(r=>add(r.k,r.b,r.g));
  M.delete(bk('Chưa xác định'));M.delete(bk('Khác'));
  BR=[...M.values()].sort((a,b)=>b.g-a.g).map(o=>[o.k,BNAME[o.k]||Object.entries(o.n).sort((a,b)=>b[1]-a[1])[0][0]]);return BR}
const brandName=k=>(brandOpts().find(x=>x[0]===k)||[k,k])[1];
const brLabel=()=>{const n=[...S.brands].map(brandName);return n.length<=3?n.join(', '):n.slice(0,3).join(', ')+` +${n.length-3}`};
/* multi-brand picker in the topbar */
function brandPicker(){const n=S.brands.size,q=bkey(S.brQ),O=brandOpts();
  const list=[...O.filter(([k])=>S.brands.has(k)),...O.filter(([k,nm])=>!S.brands.has(k)&&(!q||bkey(nm).includes(q)))].slice(0,n+200);
  return `<div class="bp ${S.brOpen?'open':''}"><button type="button" class="brand-sel bp-btn" id="bpBtn" title="Lọc theo brand (chọn được nhiều)">${n?`Brand: ${esc(n===1?brLabel():n+' brand')}`:'Tất cả brand'} ▾</button>
   ${S.brOpen?`<div class="bp-pop"><div class="bp-top"><input id="bpQ" placeholder="Tìm brand…" value="${esc(S.brQ)}" autocomplete="off"><button type="button" class="bp-clear" id="bpClr" ${n?'':'disabled'}>Bỏ chọn (${n})</button></div>
   <div class="bp-list">${list.map(([k,nm])=>`<label class="bp-it"><input type="checkbox" data-bk="${esc(k)}" ${S.brands.has(k)?'checked':''}><span>${esc(nm)}</span></label>`).join('')||'<div class="bp-empty">Không có brand khớp</div>'}</div>
   <div class="bp-foot"><button type="button" class="bp-done" id="bpDone">Xong</button></div></div>`:''}</div>`}
function bindBrandPicker(){const b=$('#bpBtn');if(!b)return;
  b.onclick=e=>{e.stopPropagation();S.brOpen=!S.brOpen;render();if(S.brOpen){const q=$('#bpQ');q&&q.focus()}};
  const pop=b.parentElement.querySelector('.bp-pop');if(!pop)return;pop.onclick=e=>e.stopPropagation();
  pop.querySelectorAll('input[data-bk]').forEach(c=>c.onchange=()=>{const k=c.dataset.bk;c.checked?S.brands.add(k):S.brands.delete(k);const y=pop.querySelector('.bp-list').scrollTop;render();const l=document.querySelector('#bpBtn+.bp-pop .bp-list');if(l)l.scrollTop=y});
  const q=$('#bpQ');let tm;q.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{S.brQ=q.value;render();const n=$('#bpQ');n.focus();n.setSelectionRange(n.value.length,n.value.length)},200)};
  $('#bpClr').onclick=()=>{S.brands.clear();render()};$('#bpDone').onclick=()=>{S.brOpen=false;render()}}
document.addEventListener('click',()=>{if(S.brOpen||S.pop){S.brOpen=false;S.pop='';render()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(S.brOpen||S.pop)){S.brOpen=false;S.pop='';render()}});

/* TikTok: ID kênh = creator, theo GMV (live + video): [[handle,'HO'|'MCN']] */
let TTI=null;function ttIds(){if(TTI)return TTI;const M=new Map();for(const r of [...D.tt.gl,...D.tt.video]){const o=M.get(r.cr)||{c:r.ch,g:0};o.g+=r.g;M.set(r.cr,o)}
  return TTI=[...M].filter(([i])=>i).sort((a,b)=>(a[1].c==='HO'?0:1)-(b[1].c==='HO'?0:1)||b[1].g-a[1].g).map(([i,o])=>[i,o.c])}
/* dropdown chọn nhiều (ID kênh): key = tên state (Set) trong S; opts [[value,label]] */
function multiPick(key,label,opts,allLabel='Tất cả ID'){const set=S[key],n=[...set].filter(v=>opts.some(o=>o[0]===v)).length,open=S.pop===key,q=bkey(S.mpQ[key]||'');
  const names=opts.filter(o=>set.has(o[0])).map(o=>o[1]);
  const list=opts.filter(([v,l])=>set.has(v)||!q||bkey(l).includes(q));
  return `<div class="fg"><label>${label}</label><div class="bp ${open?'open':''}"><button type="button" class="brand-sel bp-btn mp-btn" data-mp="${key}">${n?esc(n<=2?names.join(', '):names.slice(0,2).join(', ')+` +${n-2}`):allLabel} ▾</button>
   ${open?`<div class="bp-pop" data-mpop="${key}">${opts.length>8?`<div class="bp-top"><input data-mpq="${key}" placeholder="Tìm…" value="${esc(S.mpQ[key]||'')}" autocomplete="off"><button type="button" class="bp-clear" data-mpclr="${key}" ${n?'':'disabled'}>Bỏ chọn (${n})</button></div>`:`<div class="bp-top"><button type="button" class="bp-clear" data-mpclr="${key}" ${n?'':'disabled'}>Bỏ chọn (${n})</button></div>`}
   <div class="bp-list">${list.map(([v,l])=>`<label class="bp-it"><input type="checkbox" data-mpk="${esc(v)}" ${set.has(v)?'checked':''}><span>${esc(l)}</span></label>`).join('')||'<div class="bp-empty">Không có ID khớp</div>'}</div>
   <div class="bp-foot"><button type="button" class="bp-done" data-mpdone="${key}">Xong</button></div></div>`:''}</div></div>`}
function bindMultiPick(){
  document.querySelectorAll('[data-mp]').forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.mp;S.brOpen=false;S.pop=S.pop===k?'':k;render();const q=document.querySelector(`[data-mpq="${k}"]`);q&&q.focus()});
  document.querySelectorAll('[data-mpop]').forEach(pop=>{const k=pop.dataset.mpop,set=S[k];pop.onclick=e=>e.stopPropagation();
    pop.querySelectorAll('input[data-mpk]').forEach(c=>c.onchange=()=>{c.checked?set.add(c.dataset.mpk):set.delete(c.dataset.mpk);const y=pop.querySelector('.bp-list').scrollTop;render();const l=document.querySelector(`[data-mpop="${k}"] .bp-list`);if(l)l.scrollTop=y});
    const q=pop.querySelector('[data-mpq]');if(q){let tm;q.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{S.mpQ[k]=q.value;render();const n=document.querySelector(`[data-mpq="${k}"]`);n.focus();n.setSelectionRange(n.value.length,n.value.length)},200)}}
    const c=pop.querySelector('[data-mpclr]');if(c)c.onclick=()=>{set.clear();render()};
    pop.querySelector('[data-mpdone]').onclick=()=>{S.pop='';render()}})}

/* category cấp 1 / 2 / 3: cây theo GMV của các nguồn đã tải */
let CT=null,CTsig='';
function catTree(){const sig=['cat','sh','ttp','web'].map(k=>ST[k]).join();if(CT&&sig===CTsig)return CT;CTsig=sig;const T=new Map();if(!D.cat)return CT=T;
  const add=(r,v)=>{const c=catOf(r);if(!c)return;let a=T.get(c[0]);if(!a){a={g:0,ch:new Map()};T.set(c[0],a)}a.g+=v;if(!c[1])return;let b=a.ch.get(c[1]);if(!b){b={g:0,ch:new Map()};a.ch.set(c[1],b)}b.g+=v;if(c[2])b.ch.set(c[2],(b.ch.get(c[2])||0)+v)};
  if(D.sh)D.sh.rows.forEach(r=>r.id&&add(r,r.gl+r.gv));if(D.ttp)D.ttp.rows.forEach(r=>add(r,r.g));if(D.web)D.web.sku.forEach(r=>add(r,r.g));return CT=T}
const byG=m=>[...m].sort((a,b)=>((b[1].g??b[1])-(a[1].g??a[1]))).map(x=>x[0]);
function catPicker(){if(!ready('cat'))return '';const T=catTree(),a=T.get(S.c1),b=a&&a.ch.get(S.c2);
  const s=(k,ph,opts,dis)=>`<select class="cat-sel" data-s="${k}" ${dis?'disabled':''} title="${ph}"><option value="">${ph}</option>${opts.map(o=>`<option value="${esc(o)}" ${S[k]===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
  return `<span class="cats">${s('c1','Cate 1: tất cả',byG(T))}${s('c2','Cate 2: tất cả',a?byG(a.ch):[],!a)}${s('c3','Cate 3: tất cả',b?byG(b.ch):[],!b)}</span>`}

/* ---------- UI pieces ---------- */
function delta(x,good=1){if(x==null)return '<div class="kpi-delta flat">– so với kỳ trước</div>';const cls=Math.abs(x)<.005?'flat':((x>0)===(good>0)?'pos':'neg');
  return `<div class="kpi-delta ${cls}">${x>0?'▲':x<0?'▼':''} ${Math.abs(x*100).toFixed(1).replace('.',',')}% <span style="color:var(--text-3);font-weight:400">vs kỳ trước</span></div>`}
const kpi=(label,val,cls,d,sub)=>`<div class="kpi-card ${cls||''}"><div class="kpi-label">${label}</div><div class="kpi-value">${val}</div>${d??''}${sub?`<div class="kpi-sub">${sub}</div>`:''}</div>`;
const sub=(l,v,s)=>`<div class="sub-kpi"><span class="sub-kpi-label">${l}</span><span class="sub-kpi-val">${v}${s?` <small>${s}</small>`:''}</span></div>`;
const secHead=(t,p,cls='pill-fresh')=>`<div class="sec-head"><h2>${t}</h2>${p?`<span class="pill ${cls}">${p}</span>`:''}</div>`;
/* 'số tới' không vượt ngày cuối kỳ đang xem */
const capT=m=>m&&m>S.t?S.t:m;
const fresh=max=>max?(max>=S.t?['Số tới '+fd(capT(max)),'pill-fresh']:['Số tới '+fd(max)+' · chưa có ngày sau','pill-cached']):['',''];
const rank=i=>`<span class="rank ${i<3?'rank-'+(i+1):'rank-n'}">${i+1}</span>`;
const sel=(id,label,val,opts)=>`<div class="fg"><label>${label}</label><select data-s="${id}">${opts.map(([k,l])=>`<option value="${k}" ${val===k?'selected':''}>${l}</option>`).join('')}</select></div>`;
const chTag=c=>c==='HO'?'<span class="tag tag-ho">HO</span>':c==='MCN'?'<span class="tag tag-mcn">MCN</span>':esc(c);
const ACC=[['all','Tất cả (HO + MCN)'],['HO','HO (Hannah Olala)'],['MCN','MCN (Hannah Team)']];
const FMT=[['all','Live + Video'],['live','Live'],['video','Video']];

/* sortable table: cols [{k,l,f(v,row),r:true}] */
function table(id,title,note,cols,rows,{limit=50,def,total,groups}={}){const st=S.sort[id]||def||{k:cols[1]?cols[1].k:cols[0].k,asc:false};
  const R=[...rows].sort((a,b)=>{const x=a[st.k],y=b[st.k];const c=typeof x==='string'||typeof y==='string'?String(x??'').localeCompare(String(y??''),'vi'):(x??-Infinity)-(y??-Infinity);return st.asc?c:-c});
  return `<div class="table-wrap"><h3><span>${title}</span><small>${note||''}${R.length>limit?` · top ${limit}/${R.length}`:''}</small></h3><div class="tscroll">${cols.every(c=>c.w)?`<table class="tfix" style="min-width:${36+cols.reduce((a,c)=>a+c.w,0)}px"><colgroup><col style="width:36px">${cols.map(c=>`<col style="width:${c.w}px">`).join('')}</colgroup>`:'<table>'}<thead>${groups?`<tr class="tr-grp"><th></th>${groups.map(g=>`<th colspan="${g.span}" class="${g.cls||''}">${g.l}</th>`).join('')}</tr>`:''}<tr><th style="width:36px;cursor:default">#</th>${cols.map(c=>`<th data-t="${id}" data-k="${c.k}" class="${c.r?'r ':''}${c.cls?c.cls+' ':''}${st.k===c.k?'on'+(st.asc?' asc':''):''}">${c.l}</th>`).join('')}</tr></thead><tbody>
  ${total?`<tr class="tr-total"><td></td>${cols.map((c,i)=>`<td class="${c.r?'r':''}${c.cls?' '+c.cls:''}">${i===0?'Tổng':total[c.k]!=null?(c.f?c.f(total[c.k],total):total[c.k]):''}</td>`).join('')}</tr>`:''}
  ${R.slice(0,limit).map((o,i)=>`<tr><td>${rank(i)}</td>${cols.map((c,j)=>`<td class="${c.r?'r':''}${c.cls?' '+c.cls:''}${j===0?' name':''}" ${j===0?`title="${esc(o[c.k])}"`:''}>${c.f?c.f(o[c.k],o):esc(o[c.k])}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length+1}" style="text-align:center;color:var(--text-3);padding:24px">Không có số trong kỳ này</td></tr>`}
  </tbody></table></div></div>`}
const shareCell=(v,o,tot)=>{const s=div(v,tot);return `<span class="share">${pct(s)}<i style="width:${Math.max(2,(s||0)*80)}px"></i></span>`};

/* ---------- charts ---------- */
const CH=[];const queue=[];
const chartCard=(id,title,subtitle,tall)=>`<div class="chart-card"><h3>${title}</h3><p class="sub">${subtitle||''}</p><div class="chart-box ${tall?'tall':''}"><canvas id="${id}"></canvas></div></div>`;
const plot=(id,cfg)=>queue.push([id,cfg]);
const C={shopee:'#ee4d2d',shopee2:'#f8a48f',tiktok:'#161823',tiktok2:'#8a8d99',web:'#4285f4',web2:'#a8c7fa',gold:'#f9ab00',green:'#34a853',pink:'#e94235',purple:'#8e44ad'};
const PAL=['#ee4d2d','#161823','#4285f4','#f9ab00','#34a853','#8e44ad','#e94235','#00897b','#5f6368','#c2185b','#7cb342','#9aa0a6'];
const moneyAxis={ticks:{callback:v=>money(v)},grid:{color:'#f1f3f4'},beginAtZero:true};
function barCfg(labels,datasets,{stacked=true,horizontal=false,line}={}){const ax=horizontal?'y':'x';
  return {type:'bar',data:{labels,datasets},options:{indexAxis:ax,maintainAspectRatio:false,responsive:true,interaction:{mode:'index',intersect:false},
    plugins:{legend:{position:'bottom',labels:{boxWidth:10,boxHeight:10,font:{size:11}}},tooltip:{callbacks:{label:c=>`${c.dataset.label}: ${c.dataset.yAxisID==='y1'?xx(c.raw):money(c.raw)}`}}},
    scales:{[ax]:{stacked,grid:{display:false},ticks:{font:{size:10},autoSkip:true,maxRotation:0}},[horizontal?'x':'y']:{...moneyAxis,stacked},...(line?{y1:{position:'right',grid:{display:false},beginAtZero:true,ticks:{callback:v=>xx(v)}}}:{})}}}}
function donutCfg(labels,data,colors){return {type:'doughnut',data:{labels,datasets:[{data,backgroundColor:colors||PAL,borderWidth:2,borderColor:'#fff'}]},
  options:{maintainAspectRatio:false,cutout:'62%',plugins:{legend:{position:'right',labels:{boxWidth:10,font:{size:11}}},tooltip:{callbacks:{label:c=>{const t=c.dataset.data.reduce((a,b)=>a+b,0);return `${c.label}: ${money(c.raw)} (${pct(c.raw/t)})`}}}}}}}
function flushCharts(){CH.splice(0).forEach(c=>c.destroy());if(!window.Chart){queue.length=0;return}
  Chart.defaults.font.family="-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif";Chart.defaults.color='#5f6368';
  for(const [id,cfg] of queue.splice(0)){const el=document.getElementById(id);if(el)CH.push(new Chart(el,cfg))}}

/* ---------- views ---------- */
const modHead=(t,cls,go,note)=>`<div class="module-head"><span class="mod-dot ${cls}"></span><h2>${t}</h2>${note?`<span class="mod-note">${note}</span>`:''}${go?`<a class="mod-link" href="#${go}">Xem chi tiết ›</a>`:''}</div>`;
function chCard(o){return `<div class="ch-card ${o.cls}" ${o.go?`data-go="${o.go}"`:''}><div class="ch-top"><b>${o.icon} ${o.name}</b>${o.max?`<span class="pill ${o.max>=S.t?'pill-fresh':'pill-cached'}">số tới ${fd(capT(o.max))}</span>`:''}</div>
  ${o.na?`<div class="ch-na">${o.na}</div>`:`<div class="ch-gmv">${o.val}</div>${o.delta}
  <div class="ch-share"><i style="width:${Math.min(100,(o.share||0)*100)}%"></i></div><div class="kpi-sub">${pct(o.share)} GMV tổng</div>
  <div class="ch-body">${o.lines.join('')}</div>`}</div>`}
/* ===== Report daily (BOD): 3 kênh Facebook (Hannaholala.com) · TikTok · Shopee, MTD so với plan, hôm qua, YTD, trend tháng, PFM theo ngày.
   Ngày báo cáo = ngày gần nhất cả Shopee và TikTok đã có số (không theo bộ lọc thời gian). Shopee = GMV Buyer (tiền khách thực trả, ước tính);
   Live Mega = live ngày đôi (DD: 1.1 … 12.12) và mọi ngày của phiên megalive nhiều ngày có chứa ngày đôi hoặc chiếm ≥ 50% GMV live tháng của ID; Live BAU = live còn lại.
   Nhóm Shopee: HO = hannahteam1, Olala = olalamedia2, MCN = các ID còn lại. Plan: shopee|tiktok|website/data/plan.csv (line "[HO] Live Mega"…). */
function vReport(){
  let h=secHead('📋 Report daily','BOD · 3 kênh');
  if(!ready('sh','tt','web'))return h+waitBox('sh','tt','web');
  const R=[D.sh.max,D.tt.max].sort()[0],M=R.slice(0,7),f=M+'-01',Y=R.slice(0,4),dn=+R.slice(8,10),dim=new Date(Date.UTC(+Y,+R.slice(5,7),0)).getUTCDate();
  if(pfOn())h+=`<div class="warnbox">Report daily luôn tính toàn bộ, không theo bộ lọc brand / sản phẩm đang chọn.</div>`;
  const DD=d=>d.slice(5,7)===d.slice(8,10),MG=new Set();
  /* phiên megalive lớn: phiên nhiều ngày chiếm ≥ 50% GMV live tháng của ID đó (vd HO 15/01/2026) cũng là Mega dù không rơi vào ngày đôi */
  {const LD={},LM={};for(const r of D.sh.rows){LD[r.sid+'|'+r.d]=(LD[r.sid+'|'+r.d]||0)+r.gl;const k=r.sid+'|'+r.d.slice(0,7);LM[k]=(LM[k]||0)+r.gl}
   for(const [sid,days] of D.sh.spread||[]){const g=days.reduce((a,d)=>a+(LD[sid+'|'+d]||0),0),mo=LM[sid+'|'+days[0].slice(0,7)]||0;
     if(days.some(DD)||(mo>0&&g>=0.5*mo))for(const d of days)MG.add(sid+'|'+d)}}
  const grp=sid=>sid==='hannahteam1'?'HO':sid==='olalamedia2'?'Olala':'MCN',isMega=(sid,d)=>DD(d)||MG.has(sid+'|'+d);
  const z=()=>({fb:0,tt:0,ttl:0,ttv:0,tth:0,ttm:0,tthl:0,tthv:0,ttml:0,ttmv:0,sp:0,mega:0,bau:0,vid:0,HO_m:0,HO_b:0,HO_v:0,Olala_m:0,Olala_b:0,Olala_v:0,MCN_m:0,MCN_b:0,MCN_v:0,sid:{},sl:{},sv:{}});
  /* S0 = đầu năm, hoặc đầu tháng trước nếu sớm hơn (tháng 1 thì lấy cả T12 năm trước cho filter "Tháng trước" của trang KPI) */
  const S0=[Y+'-01-01',addD(f,-1).slice(0,8)+'01'].sort()[0];
  const N={};const nb=k=>N[k]=N[k]||z();
  /* gom theo ngày một lần cho cả năm */
  for(const r of D.web.rows)if(r.ch==='web'&&r.d>=S0&&r.d<=R)nb(r.d).fb+=r.g;
  for(const [arr,key] of [[D.tt.gl,'ttl'],[D.tt.video,'ttv'],[D.tt.oth,null]])for(const r of arr)if(r.d>=S0&&r.d<=R){const o=nb(r.d),a=r.ch==='HO'?'tth':'ttm';o.tt+=r.g;if(key){o[key]+=r.g;o[a+(key==='ttl'?'l':'v')]+=r.g}o[a]+=r.g}
  for(const r of D.sh.rows)if(r.d>=S0&&r.d<=R){const o=nb(r.d),g=r.gl+r.gv,G=grp(r.sid),mg=isMega(r.sid,r.d);o.sp+=g;o.vid+=r.gv;o[G+'_v']+=r.gv;if(mg){o.mega+=r.gl;o[G+'_m']+=r.gl}else{o.bau+=r.gl;o[G+'_b']+=r.gl}o.sid[r.sid]=(o.sid[r.sid]||0)+g;o.sl[r.sid]=(o.sl[r.sid]||0)+r.gl;o.sv[r.sid]=(o.sv[r.sid]||0)+r.gv}
  const sum=(a,b)=>{const s=z();for(const d in N)if(d>=a&&d<=b){const o=N[d];for(const k in s)if(typeof s[k]==='number')s[k]+=o[k];for(const i in o.sid)s.sid[i]=(s.sid[i]||0)+o.sid[i]}s.tot=s.fb+s.tt+s.sp;return s};
  const m=sum(f,R),y=sum(R,R),ytd=sum(Y+'-01-01',R);
  const P=(D.sh.plan||{})[M]||{},PT=(D.tt.plan||{})[M]||{},pF=((D.web.plan||{})[M]||{})['Tổng'];
  const ps=(Q,re)=>{const v=Object.entries(Q).filter(([k])=>re.test(k));return v.length?v.reduce((a,[,x])=>a+x,0):null};
  const pS=ps(P,/./),pT=ps(PT,/./),pAll=[pF,pT,pS].every(x=>x!=null)?pF+pT+pS:null;
  const rr=(v,p)=>p?v/(p*dn/dim):null,ofp=(v,p)=>p?v/p:null,B=v=>money(v);
  const gauge=(v,p)=>p?`<div class="ch-share"><i style="width:${Math.min(100,v/p*100)}%"></i></div><div class="kpi-sub">${pct(ofp(v,p))} plan ${B(p)} · runrate ${pct(rr(v,p))}</div>`:'<div class="kpi-sub">Chưa có plan tháng này</div>';
  h+=`<div class="info" style="margin:0 0 10px">Tháng ${+M.slice(5)} · số tới <b>${fdy(R)}</b> (${dn}/${dim} ngày). Facebook = Hannaholala.com (Haravan); TikTok = Partner Center (Live + Video + khác); Shopee = GMV Buyer, tiền khách thực trả sau voucher, xu (ước tính từ Creator Center × tỷ lệ Affiliate). Runrate = MTD ÷ (plan × ${dn}/${dim}).</div>`;
  h+=`<div class="kpi-grid">${[
    kpi('Hôm qua · '+fd(R),B(y.tot),'pink',null,`FB ${B(y.fb)} · TT ${B(y.tt)} · SP ${B(y.sp)}`),
    kpi(`Tổng GMV tháng ${+M.slice(5)} (01–${String(dn).padStart(2,'0')}) · 3 kênh`,B(m.tot),'green',gauge(m.tot,pAll)),
    kpi('Shopee MTD',B(m.sp),'shopee',gauge(m.sp,pS),`Live ${B(m.mega+m.bau)} (${pct(div(m.mega+m.bau,m.sp))}) · Video ${B(m.vid)} (${pct(div(m.vid,m.sp))})`),
    kpi('TikTok MTD',B(m.tt),'tiktok',gauge(m.tt,pT),`Live ${B(m.ttl)} (${pct(div(m.ttl,m.tt))}) · Video ${B(m.ttv)} (${pct(div(m.ttv,m.tt))})${m.tt-m.ttl-m.ttv>1e6?' · Khác '+B(m.tt-m.ttl-m.ttv):''}`),
    kpi('Facebook MTD',B(m.fb),'web',gauge(m.fb,pF),'Hannaholala.com')].join('')}</div>`;
  /* bảng tóm tắt */
  const row=(name,mv,yv,p,cls)=>({name,mv,yv,p,pp:ofp(mv,p),rr:rr(mv,p),cls});
  const SR=[row('Facebook (Hannaholala.com)',m.fb,y.fb,pF),row('TikTok',m.tt,y.tt,pT),
    ...[['HO','Live','tthl'],['HO','Video','tthv'],['MCN','Live','ttml'],['MCN','Video','ttmv']].map(([g,l,k])=>row(`· [${g}] ${l}`,m[k],y[k],PT[`[${g}] ${l}`]??null,'sub')),
    row('Shopee',m.sp,y.sp,pS),row('· Live Mega',m.mega,y.mega,ps(P,/Live Mega/),'sub'),row('· Live BAU',m.bau,y.bau,ps(P,/Live BAU/),'sub'),row('· Video',m.vid,y.vid,ps(P,/Video/),'sub'),
    ...['HO','Olala','MCN'].flatMap(g=>[['Live Mega','_m'],['Live BAU','_b'],['Video','_v']].map(([l,k])=>row(`· [${g}] ${l}`,m[g+k],y[g+k],P[`[${g}] ${l}`]??null,'sub2')))];
  const pc=v=>v==null?'–':`<span style="color:${v>=1?'var(--green,#34a853)':v>=.85?'#f9ab00':'#e94235'}">${pct(v)}</span>`;
  h+=`<div class="table-wrap" id="rp-sum"><h3><span>Bảng tóm tắt</span><small>MTD ${fd(f)} – ${fd(R)} · Yesterday ${fd(R)}</small></h3><div class="tscroll"><table><thead><tr><th>Kênh</th><th class="r">MTD</th><th class="r">Yesterday</th><th class="r">Target</th><th class="r">% Target</th><th class="r">Runrate %</th></tr></thead><tbody>
    ${SR.map(o=>`<tr${o.cls?` style="color:var(--text-2)${o.cls==='sub2'?';font-size:12px':''}"`:''}><td class="name">${o.cls==='sub2'?'&nbsp;&nbsp;':''}${o.name}</td><td class="r">${B(o.mv)}</td><td class="r">${B(o.yv)}</td><td class="r">${o.p!=null?B(o.p):'–'}</td><td class="r">${o.p?pct(o.pp):'–'}</td><td class="r">${pc(o.rr)}</td></tr>`).join('')}
    <tr class="tr-total"><td>TOTAL</td><td class="r">${B(m.tot)}</td><td class="r">${B(y.tot)}</td><td class="r">${pAll!=null?B(pAll):'–'}</td><td class="r">${pAll?pct(ofp(m.tot,pAll)):'–'}</td><td class="r">${pc(rr(m.tot,pAll))}</td></tr></tbody></table></div></div>`;
  /* YTD + trend tháng */
  const MS=[];for(let i=1;i<=+R.slice(5,7);i++)MS.push(Y+'-'+String(i).padStart(2,'0'));
  const MV=MS.map(x=>sum(x+'-01',x+'-31'));
  h+=`<div class="chart-grid wide">${chartCard('rp-month','Trend GMV theo tháng',`${Y} · Facebook + TikTok + Shopee${'' } · T${+M.slice(5)} tới ${fd(R)}`,true)}<div class="chart-card"><h3>GMV YTD ${Y}</h3><p class="sub">01/01 – ${fd(R)}</p>
    ${[['Facebook',ytd.fb],['TikTok',ytd.tt],['Shopee',ytd.sp]].map(([l,v])=>sub(l,B(v),pct(div(v,ytd.tot)))).join('')}${sub('· Live Mega (Shopee)',B(ytd.mega),pct(div(ytd.mega,ytd.tot)))}${sub('<b>TOTAL</b>','<b>'+B(ytd.tot)+'</b>','100%')}</div></div>`;
  plot('rp-month',barCfg(MS.map(x=>'T'+(+x.slice(5))),[{label:'Facebook',data:MV.map(o=>o.fb),backgroundColor:C.web,borderRadius:3},{label:'TikTok',data:MV.map(o=>o.tt),backgroundColor:C.tiktok,borderRadius:3},{label:'Shopee',data:MV.map(o=>o.sp),backgroundColor:C.shopee,borderRadius:3}]));
  /* PFM theo ngày */
  const days=Object.keys(N).filter(d=>d>=f&&d<=R).sort(),daysAll=Object.keys(N).filter(d=>d>=S0&&d<=R).sort();
  h+=`<div class="chart-grid wide">${chartCard('rp-day','GMV theo ngày · 3 kênh',`${fd(f)} – ${fd(R)}`,true)}<div class="chart-card"><h3>Hôm qua ${fd(R)}</h3><p class="sub">so với trung bình ngày MTD</p>
    ${[['Facebook','fb'],['TikTok','tt'],['Shopee','sp'],['Tổng','tot']].map(([l,k])=>{const yv=k==='tot'?y.tot:y[k],av=(k==='tot'?m.tot:m[k])/dn;return sub(l,B(yv),'TB/ngày '+B(av))}).join('')}</div></div>`;
  plot('rp-day',barCfg(days.map(fd),[{label:'Facebook',data:days.map(d=>N[d].fb),backgroundColor:C.web,borderRadius:3},{label:'TikTok',data:days.map(d=>N[d].tt),backgroundColor:C.tiktok,borderRadius:3},{label:'Shopee',data:days.map(d=>N[d].sp),backgroundColor:C.shopee,borderRadius:3}]));
  const idl=shIds().map(([i])=>i);
  const SD=days.map(d=>{const o=N[d],x={d,live:o.mega+o.bau,vid:o.vid,tot:o.sp};for(const i of idl)x[i]=o.sid[i]||0;return x}),st={live:m.mega+m.bau,vid:m.vid,tot:m.sp};for(const i of idl)st[i]=m.sid[i]||0;
  h+=table('rp-sh','Shopee · PFM theo ngày từng kênh',`GMV Buyer (ước tính) · ${days.length} ngày`,[{k:'d',l:'Ngày',f:fd,w:90},...idl.map(i=>({k:i,l:esc(shNm(i)),f:money,r:1,w:120})),{k:'live',l:'Live',f:money,r:1,w:110},{k:'vid',l:'Video',f:money,r:1,w:110},{k:'tot',l:'Tổng',f:money,r:1,w:120}],SD,{limit:31,def:{k:'d',asc:false},total:st});
  const TD=days.map(d=>{const o=N[d];return {d,ho:o.tth,mcn:o.ttm,l:o.ttl,v:o.ttv,x:o.tt-o.ttl-o.ttv,tot:o.tt}});
  h+=table('rp-tt','TikTok · PFM theo ngày',`Live / Video · ${days.length} ngày`,[{k:'d',l:'Ngày',f:fd,w:90},{k:'ho',l:'HO',f:money,r:1,w:110},{k:'mcn',l:'MCN',f:money,r:1,w:110},{k:'l',l:'Live',f:money,r:1,w:110},{k:'v',l:'Video',f:money,r:1,w:110},{k:'x',l:'Khác',f:money,r:1,w:100},{k:'tot',l:'Tổng',f:money,r:1,w:120}],TD,{limit:31,def:{k:'d',asc:false},total:{ho:m.tth,mcn:m.ttm,l:m.ttl,v:m.ttv,x:m.tt-m.ttl-m.ttv,tot:m.tt}});
  /* số của tab này cho job Zalo (hannah-olala-kpi-report/scripts/ezs-shots.mjs --report → build_from_ezs.py dựng trang KPI layout cũ) */
  {const TC={};for(const [arr,k] of [[D.tt.gl,'l'],[D.tt.video,'v'],[D.tt.oth,'x']])for(const r of arr)if(r.d>=S0&&r.d<=R){const o=TC[r.d+'|'+r.cr]=TC[r.d+'|'+r.cr]||{d:r.d,cr:r.cr,ch:r.ch,l:0,v:0,x:0};o[k]+=r.g}
   const wt=D.web.max>R?D.web.rows.filter(r=>r.ch==='web'&&r.d===D.web.max).reduce((a,r)=>a+r.g,0):null;
   const strip=o=>{const x={...o};return x};
   window.__RP={R,dn,dim,month:M,plan:{sp:P,tt:PT,fb:pF},m:strip(m),y:strip(y),ytd:strip(ytd),months:MS.map((x,i)=>({month:x,fb:MV[i].fb,tt:MV[i].tt,sp:MV[i].sp})),
     days:daysAll.map(d=>({d,fb:N[d].fb,tt:N[d].tt,sp:N[d].sp,live:N[d].mega+N[d].bau,vid:N[d].vid,sid:N[d].sid,sl:N[d].sl,sv:N[d].sv})),ids:idl.map(i=>[i,shNm(i)]),tiktok:Object.values(TC),today:wt==null?null:{d:D.web.max,fb:wt}}}
  return h+`<div class="info">Plan tháng: Shopee ${pS!=null?B(pS):'chưa có'}, TikTok ${pT!=null?B(pT):'chưa có'}, Facebook ${pF!=null?B(pF):'chưa có'} (sửa ở shopee|tiktok|website/data/plan.csv). Live Mega = live ngày đôi (12.12, 11.11…) và mọi ngày của phiên megalive kéo dài nhiều ngày có chứa ngày đôi (Creator Center ghi cả phiên vào ngày bắt đầu, đã chia lại theo ngày). Shopee: HO = Hannaholala, Olala = Olala Team, MCN = hannahteam2 + hannahteam3.</div>`}
function vOverview(){const [f,t]=[S.f,S.t],[pf,pt]=prevRange(f,t);let h='';
  const sh=shTot(f,t),shp=shTot(pf,pt),tt=ttTot(f,t),ttp=ttTot(pf,pt),md=mdTot(f,t),mdp=mdTot(pf,pt);
  const wb=webTot(f,t),wbp=webTot(pf,pt),hasWeb=ready('web');
  const tot=sh.g+tt.g+wb.g,mkt=sh.g+tt.g,wbCov=hasWeb&&pf>=D.web.min,totp=shp.g+ttp.g+(wbCov?wbp.g:0),totD=wbCov?chg(tot,totp):chg(mkt,shp.g+ttp.g);
  const plan=null;/* chỉ dùng số trên nền tảng, không dùng sheet GMV target */
  const per=`${fd(f)}${f!==t?' – '+fd(t):''}`;

  /* ===== COMMERCIAL ===== */
  h+=`<section class="module">${modHead('Commercial','pink','',`GMV · ${per}${pfOn()?' · '+esc(fLabel()):''}`)}`;
  if(pfOn())h+=`<div class="warnbox">Đang lọc <b>${esc(fLabel())}</b>: Shopee = GMV Buyer (tiền khách thực trả, ước tính) theo SKU, TikTok = GMV sản phẩm (có từ ${D.ttp?fdy(D.ttp.min):'–'}), Website = GMV sản phẩm.${catOn()?' Category: Shopee theo category Shopee; TikTok và Website ước tính theo sản phẩm Shopee cùng brand, tên gần nhất; Affiliate NMV để trống.':''}</div>`;
  if(!ready('sh','tt'))h+=waitBox('sh','tt');
  else{const src=[['Shopee',sh.g,C.shopee,`Live ${money(sh.gl)} · Video ${money(sh.gv)}`],['TikTok',tt.g,C.tiktok,`Live ${money(tt.gl)} · Video ${money(tt.gv)}${tt.gx?' · Khác '+money(tt.gx):''}`],['Website',wb.g,C.web,hasWeb?`${int(wb.o)} đơn · AOV ${money(wb.aov)}`:'']];
    h+=`<div class="hero-gmv segc"><div><div class="hero-label">GMV tổng</div><div class="segc-top"><span class="hero-value">${money(tot)}</span>${delta(totD)}</div>${hasWeb&&!wbCov?`<div class="kpi-sub">So sánh kỳ trước chỉ tính Shopee + TikTok (website có số từ ${fd(D.web.min)})</div>`:''}
      <div class="segc-row">${src.map(([l,v,c,d])=>`<div class="segc-it" style="flex:${Math.max(v||0,tot*0.2)}"><i style="background:${c}" title="${l}: ${money(v)}"></i><div class="segc-l"><b>${l} ${money(v)}</b> · ${pct(div(v,tot))}</div>${d?`<div class="kpi-sub">${d}</div>`:''}</div>`).join('')}</div></div></div>`;
    h+=`<div class="ch-row">${[
      chCard({cls:'shopee',icon:ICON.shopee,name:'Shopee',go:'shopee',max:D.sh.max,val:money(sh.g),delta:delta(chg(sh.g,shp.g)),share:div(sh.g,tot),
        lines:[sub('Live',money(sh.gl)),sub('Video',money(sh.gv)),sub('HO / MCN',`${money(shTot(f,t,'HO').g)} / ${money(shTot(f,t,'MCN').g)}`),sub('GMV Seller (đã đặt)',money(sh.gs)),sub('Affiliate (mọi trạng thái)',sh.apl?money(sh.apl):'–'),sub('Affiliate NMV',money(sh.nmv),'huỷ '+pct(sh.cancel))]}),
      chCard({cls:'tiktok',icon:ICON.tiktok,name:'TikTok',go:'tiktok',max:D.tt.max,val:money(tt.g),delta:delta(chg(tt.g,ttp.g)),share:div(tt.g,tot),
        lines:[sub('Live',money(tt.gl)),sub('Video',money(tt.gv)),...(tt.gx?[sub('Khác (ngoài live / video)',money(tt.gx))]:[]),sub('HO / MCN',`${money(ttTot(f,t,'HO').g)} / ${money(ttTot(f,t,'MCN').g)}`),(tt.br?sub('Đơn',int(tt.o),'AOV '+money(tt.aov)):sub('Phiên live',int(tt.n),'AOV '+money(tt.aov)))]}),
      hasWeb?chCard({cls:'web',icon:ICON.web,name:'Hannaholala.com',go:'web',max:D.web.max,val:money(wb.g),delta:wbCov?delta(chg(wb.g,wbp.g)):`<div class="kpi-delta flat">Có số từ ${fd(D.web.min)}</div>`,share:div(wb.g,tot),
        lines:[sub('Đơn',int(wb.o),'AOV '+money(wb.aov)),sub('Nguồn','Báo cáo Haravan','mọi kênh, đã bỏ đơn huỷ')]})
        :chCard({cls:'web',icon:ICON.web,name:'Hannaholala.com',na:ST.web==='err'?'Không tải được dữ liệu website.':'Đang tải…'})].join('')}</div>`;
    const X=chartDays(f,t);const a=series(D.sh.rows,X[0],X[X.length-1],r=>r.gl+r.gv,brOk),b=pfOn()?(D.ttp?series(D.ttp.rows,X[0],X[X.length-1],r=>r.g,brOk):{}):series([...D.tt.gl,...D.tt.video,...D.tt.oth],X[0],X[X.length-1],r=>r.g),w=hasWeb?(pfOn()?series(D.web.sku,X[0],X[X.length-1],r=>r.g,r=>r.ch==='web'&&brOk(r)):series(D.web.rows,X[0],X[X.length-1],r=>r.g,r=>r.ch==='web')):{};
    h+=`<div class="chart-grid">${chartCard('ov-daily','GMV theo ngày',`Shopee + TikTok + Website · ${fd(X[0])} – ${fd(X[X.length-1])}`,true)}${ready('ttp')?pfOn()?chartCard('ov-brand','Top 10 sản phẩm',`${esc(fLabel())} · Shopee + TikTok + Website`,true):chartCard('ov-brand','Top 10 Brand',`Shopee + TikTok + Website${D.ttp.min>f?' · TikTok brand có từ '+fd(D.ttp.min):''}`,true):waitBox('ttp')}</div>`;
    plot('ov-daily',barCfg(X.map(fd),[{label:'Shopee',data:X.map(d=>a[d]||0),backgroundColor:C.shopee,borderRadius:3},{label:'TikTok',data:X.map(d=>b[d]||0),backgroundColor:C.tiktok,borderRadius:3},{label:'Website',data:X.map(d=>w[d]||0),backgroundColor:C.web,borderRadius:3}]));
    if(ready('ttp')&&pfOn()){const top=prodList(f,t).sort((x,y)=>y.g-x.g).slice(0,10);const cut=n=>n.length>38?n.slice(0,36)+'…':n;
      plot('ov-brand',barCfg(top.map(o=>cut(o.name)),['Shopee','TikTok','Website'].map((pf,i)=>({label:pf,data:top.map(o=>o.pf===pf?o.g:0),backgroundColor:[C.shopee,C.tiktok,C.web][i],borderRadius:3})),{horizontal:true}))}
    else if(ready('ttp')){const top=brandTable(f,t,'all','all',hasWeb).sort((x,y)=>y.g-x.g).slice(0,10);
      plot('ov-brand',barCfg(top.map(o=>o.name),[{label:'Shopee',data:top.map(o=>o.sh),backgroundColor:C.shopee,borderRadius:3},{label:'TikTok',data:top.map(o=>o.tt),backgroundColor:C.tiktok,borderRadius:3},{label:'Website',data:top.map(o=>o.wb),backgroundColor:C.web,borderRadius:3}],{horizontal:true}))}}
  h+=`</section>`;

  /* ===== MEDIA ===== */
  h+=`<section class="module">${modHead('Media','web','media',`Ads · ${per}`)}`;
  if(!ready('md'))h+=waitBox('md');
  else{h+=`<div class="kpi-grid">${[kpi('Ad Spend',money(md.sp),'web',delta(chg(md.sp,mdp.sp),0)),kpi('Ad GMV',money(md.rv),'pink',delta(chg(md.rv,mdp.rv))),kpi('ROAS/ROI',xx(md.roas),'green',delta(chg(md.roas,mdp.roas))),
      kpi('Đơn từ ads',int(md.od),'gold',delta(chg(md.od,mdp.od)),'AOV '+money(md.aov)),kpi('Spend / GMV tổng',pct(div(md.sp,tot)),'tiktok',null,'Chi phí ads trên GMV Commercial')].join('')}</div>`;
    const X=chartDays(f,t),SP=series(D.md.rows,X[0],X[X.length-1],r=>r.sp),RV=series(D.md.rows,X[0],X[X.length-1],r=>r.rv);
    h+=`<div class="chart-grid wide">${chartCard('ov-md','Spend & Ad GMV theo ngày',`ROAS/ROI trục phải · ${fd(X[0])} – ${fd(X[X.length-1])}`)}<div class="chart-card"><h3>Theo kênh ads</h3><p class="sub">Spend · ROAS (TikTok: ROI)</p>
      ${['Meta','TikTok','Shopee'].map(c=>{const x=mdTot(f,t,c),xp=mdTot(pf,pt,c);return sub(c,money(x.sp),roasL(c)+' '+xx(x.roas)+' · '+(chg(x.sp,xp.sp)==null?'–':(chg(x.sp,xp.sp)>=0?'+':'')+pct(chg(x.sp,xp.sp))))}).join('')}
      ${sub('Số tới',fd(capT(D.md.max)))}</div></div>`;
    plot('ov-md',barCfg(X.map(fd),[{label:'Spend',data:X.map(d=>SP[d]||0),backgroundColor:C.web2,borderRadius:3},{label:'Ad GMV',data:X.map(d=>RV[d]||0),backgroundColor:C.web,borderRadius:3},
      {label:'ROAS/ROI',data:X.map(d=>SP[d]?RV[d]/SP[d]:null),type:'line',yAxisID:'y1',borderColor:C.gold,backgroundColor:C.gold,pointRadius:2,tension:.3}],{stacked:false,line:true}))}
  h+=`</section>`;

  /* ===== MARKETING ===== */
  h+=`<section class="module">${modHead('Marketing (Pr_MKT)','purple','prmkt',`Kênh TikTok Hannah Team · ${per}`)}`;
  if(!ready('pr'))h+=waitBox('pr');
  else{const P=D.pr,hs=P.C.map(c=>c.h),base=addD(f,-1),v=P.vids.filter(r=>inR(r,f,t)),vp=P.vids.filter(r=>inR(r,pf,pt)),fl=prFollowers(t),flb=prFollowers(base),vw=v.reduce((a,r)=>a+r.vw,0),vwp=vp.reduce((a,r)=>a+r.vw,0);
    const bad=hs.filter(x=>prStatus(x)[1]!=='ok');
    h+=`<div class="kpi-grid">${[kpi('Followers',kf(fl),'purple',`<div class="kpi-delta ${fl>=flb?'pos':'neg'}">${fl-flb>=0?'+':''}${kf(fl-flb)} so với ${fd(base)}</div>`,`${hs.length} kênh`),kpi('Video đăng',int(v.length),'pink',delta(chg(v.length,vp.length))),
      kpi('Views',kf(vw),'web',delta(chg(vw,vwp))),kpi('Vi phạm đang mở',int(hs.reduce((a,x)=>a+prVio(x),0)),'tiktok'),kpi('Kênh cần xử lý',int(bad.length),'shopee',null,bad.slice(0,3).map(x=>esc(P.names[x])).join(', '))].join('')}</div>`}
  h+=`</section>`;
  return h}

const UNB='Chưa phân bổ brand';function vShopee(){const [f,t]=[S.f,S.t],[pf,pt]=prevRange(f,t);const [pp,pc]=fresh(D.sh&&D.sh.max);
  let h=secHead(ICON.shopee+' Shopee — Live, Video & Affiliate',pp,pc)+`<div class="filter-bar">${sel('shAcc','Account',S.shAcc,ACC)}${ready('sh')?multiPick('shIds','ID kênh (chọn nhiều)',shIds().filter(([i,c])=>S.shAcc==='all'||c===S.shAcc).map(([i,c])=>[i,`${i} (${c})`])):''}${sel('shFmt','Live / Video',S.shFmt,FMT)}</div>`;
  if(!ready('sh'))return h+waitBox('sh');
  const a=S.shAcc,ids=S.shIds,fm=S.shFmt,s=shTot(f,t,a,fm,S.brands,ids),p=shTot(pf,pt,a,fm,S.brands,ids),shOk=r=>accOk(r,a)&&sidOk(r,ids);
  {const no=[...ids].filter(i=>!D.sh.aff.some(r=>r.sid===i));if(no.length)h+=`<div class="warnbox">ID ${esc(no.join(', '))} chưa có số Affiliate: NMV và tỷ lệ huỷ không tính ID này.</div>`}
  if(catOn())h+=`<div class="warnbox">Đang lọc category <b>${esc(catLabel())}</b> (category Shopee của sản phẩm): Affiliate NMV và tỷ lệ huỷ chỉ có theo brand nên để trống; phần GMV live chưa phân bổ sản phẩm không tính.</div>`;
  {const g=(D.sh.gaps||[]).filter(([d,sd])=>inR({d},f,t)&&(!ids.size||ids.has(sd))&&(a==='all'||(sd==='hannahteam1'?'HO':'MCN')===a));
   if(g.length)h+=`<div class="warnbox">Creator Center chỉ trả tối đa 1.000 sản phẩm mỗi ngày: ${g.map(([d,sd,v,e])=>`${fd(d)} ${esc(sd)} thiếu ${money(v)}${e?` (đã chia ước tính ${money(e)} cho các brand)`:''}`).join(', ')} so với tổng chính thức. Phần thiếu được cộng vào GMV Seller Center và chia về brand theo tỷ trọng GMV Affiliate của các sản phẩm không có trong danh sách Creator Center (brand có dấu * là có phần ước tính); phần không chia được nằm ở dòng "${UNB}".</div>`}
  {const g=(D.sh.vgaps||[]).filter(([d,sd])=>inR({d},f,t)&&(!ids.size||ids.has(sd))&&(a==='all'||(sd==='hannahteam1'?'HO':'MCN')===a));
   if(g.length&&fm!=='live')h+=`<div class="warnbox">Video ${g.map(([d,sd,v])=>`${fd(d)} ${esc(sd)} ${money(v)}`).join(', ')}: danh sách sản phẩm video chưa có số, lấy theo tổng Video chính thức của Creator Center và chia về brand theo tỷ trọng video 14 ngày trước (ước tính, brand có dấu *).</div>`}
  if(fm!=='all'){const m=shIds().filter(([i,c])=>(a==='all'||c===a)&&(!ids.size||ids.has(i))).map(([i])=>D.sh.srcMin[i]).filter(Boolean).sort().pop();
    if(!m)h+=`<div class="warnbox">Chưa có số Affiliate tách ${fm==='live'?'Live':'Video'}.</div>`;
    else if(pf<m)h+=`<div class="warnbox">Affiliate tách ${fm==='live'?'Live':'Video'} có từ ${fd(m)}; ngày trước đó (kể cả kỳ so sánh) không có số tách nên không tính.</div>`}
  const affL='Affiliate NMV'+(fm==='live'?' (Live)':fm==='video'?' (Video)':'');
  h+=`<div class="kpi-grid">${[kpi('GMV Buyer / GMV Seller',`${money(s.g)} <span style="font-weight:500;opacity:.7">/ ${money(s.gs)}</span>`,'shopee',delta(chg(s.g,p.g)),`Buyer: tiền khách thực trả sau voucher, xu (ước tính) · Seller: giá bán, Creator Center · Affiliate ${s.apl?money(s.apl):'–'}`),kpi('GMV Live',money(s.gl),'pink',delta(chg(s.gl,p.gl))),kpi('GMV Video',money(s.gv),'gold',delta(chg(s.gv,p.gv))),
    kpi(affL,money(s.nmv),'web',delta(chg(s.nmv,p.nmv)),`${int(s.ao)} đơn`),kpi('Tỷ lệ huỷ (Aff'+(fm==='live'?' Live':fm==='video'?' Video':'')+')',pct(s.cancel),'tiktok',delta(chg(s.cancel,p.cancel),-1)),kpi('Đơn live',int(s.o),'green',delta(chg(s.o,p.o)),`AOV ${money(s.aov)}`)].join('')}</div>`;
  const X=chartDays(f,t),flt=r=>shOk(r)&&brOk(r);const L=series(D.sh.rows,X[0],X[X.length-1],r=>r.gl,flt),Vv=series(D.sh.rows,X[0],X[X.length-1],r=>r.gv,flt),N=series(affRows(fm),X[0],X[X.length-1],r=>r.nmv,flt);
  const ds=[];if(fm!=='video')ds.push({label:'Live',data:X.map(d=>L[d]||0),backgroundColor:C.shopee,borderRadius:3,stack:'g'});if(fm!=='live')ds.push({label:'Video',data:X.map(d=>Vv[d]||0),backgroundColor:C.shopee2,borderRadius:3,stack:'g'});
  if(fm==='all')ds.push({label:'Affiliate NMV',data:X.map(d=>N[d]||0),type:'line',borderColor:C.web,backgroundColor:C.web,pointRadius:2,tension:.3,stack:'n'});
  const idl=shIds().filter(([i,c])=>(a==='all'||c===a)&&(!ids.size||ids.has(i))),accs=idl.map(([i])=>shTot(f,t,a,fm,S.brands,new Set([i])).g);
  h+=`<div class="chart-grid wide">${chartCard('sh-daily','GMV theo ngày',`${fd(X[0])} – ${fd(X[X.length-1])}`)}${chartCard('sh-acc','Theo kênh','GMV Buyer theo kênh live')}</div>`;
  plot('sh-daily',barCfg(X.map(fd),ds));plot('sh-acc',donutCfg(idl.map(([i,c])=>`${shNm(i)} (${c})`),accs,['#e94235','#9aa0a6','#f9ab00','#8e44ad','#00897b','#4285f4']));
  {const sp=(D.sh.spread||[]).filter(([sd,days])=>days.some(d=>inR({d},f,t))&&(!ids.size||ids.has(sd))&&(a==='all'||(sd==='hannahteam1'?'HO':'MCN')===a));
   if(sp.length)h+=`<div class="warnbox">Phiên live nhiều ngày: Creator Center ghi cả phiên vào ngày bắt đầu (GMV Seller ${sp.map(([sd,days,v])=>`${esc(shNm(sd))} ${fd(days[0])}: ${money(v)}`).join(', ')}). Số theo ngày đã chia lại cho ${sp.map(([sd,days])=>`${fd(days[0])}–${fd(days[days.length-1])}`).join(', ')} theo tỷ trọng GMV live Affiliate từng ngày; tổng phiên giữ nguyên.</div>`}
  /* PFM by Creator: GMV Creator Center (đơn đã đặt, gồm phần bù tới tổng chính thức của phiên live) theo kênh; AOV = GMV Buyer live ÷ đơn live.
     Theo bộ lọc Account / ID / brand, không theo Live-Video */
  {const R=idl.map(([i,c])=>{const o=shTot(f,t,a,'all',S.brands,new Set([i]));return {name:shNm(i),ch:c,g:o.gl+o.gv,gl:o.gl,gv:o.gv,lp:o.lp,o:o.o,aov:o.aov}}).filter(o=>o.g);
   const tt=R.reduce((x,o)=>{x.g+=o.g;x.gl+=o.gl;x.gv+=o.gv;x.lp+=o.lp;x.o+=o.o;return x},{g:0,gl:0,gv:0,lp:0,o:0});tt.aov=div(tt.lp,tt.o);
   h+=table('sh-id','PFM by Creator',`GMV Buyer (Creator Center) · ${R.length} kênh`,[{k:'name',l:'Kênh',w:220},{k:'ch',l:'Acc',f:chTag,w:70},{k:'g',l:'GMV',f:money,r:1,w:130},{k:'gl',l:'Live',f:money,r:1,w:130},{k:'gv',l:'Video',f:money,r:1,w:130},{k:'aov',l:'AOV live',f:money,r:1,w:130}],
     R,{limit:30,def:{k:'g',asc:false},total:tt})
  /* PFM theo ngày từng kênh (GMV Creator Center, theo bộ lọc Live / Video) */
   const val0=r=>fm==='live'?r.gl:fm==='video'?r.gv:r.gl+r.gv,DY={};for(const r of D.sh.rows)if(inR(r,f,t)&&shOk(r)&&brOk(r)&&(!catOn()||catOk(r))){const o=DY[r.d]=DY[r.d]||{d:r.d,tot:0};o[r.sid]=(o[r.sid]||0)+val0(r);o.tot+=val0(r)}
   const DR=Object.values(DY),dt=DR.reduce((x,o)=>{for(const [i] of idl)x[i]=(x[i]||0)+(o[i]||0);x.tot+=o.tot;return x},{tot:0});
   h+=table('sh-day','PFM theo ngày',`GMV Buyer${fm==='live'?' · Live':fm==='video'?' · Video':' · Live + Video'} · ${DR.length} ngày`,[{k:'d',l:'Ngày',f:fd,w:110},...idl.map(([i])=>({k:i,l:esc(shNm(i)),f:money,r:1,w:130})),{k:'tot',l:'Tổng',f:money,r:1,w:130}],
     DR,{limit:93,def:{k:'d',asc:false},total:dt})}
  const val=r=>fm==='live'?r.gl:fm==='video'?r.gv:r.gl+r.gv;
  const prevB={};for(const r of D.sh.rows)if(inR(r,pf,pt)&&shOk(r)&&brOk(r))prevB[r.b]=(prevB[r.b]||0)+val(r);
  const affB={};for(const r of affRows(fm))if(inR(r,f,t)&&shOk(r)&&brOk(r))affB[r.k]=(affB[r.k]||0)+r.nmv;
  const aplB={};for(const r of affRows(fm))if(inR(r,f,t)&&shOk(r)&&brOk(r)&&r.pl!=null)aplB[r.k]=(aplB[r.k]||0)+r.pl;
  const estB=new Set(D.sh.rows.filter(r=>r.est&&inR(r,f,t)&&shOk(r)&&brOk(r)&&val(r)).map(r=>r.b));
  const B=groupSum(D.sh.rows.filter(r=>inR(r,f,t)&&shOk(r)&&brOk(r)).map(r=>({b:r.b,g:val(r),gl:r.gl,gv:r.gv,o:r.o})),'b',['g','gl','gv','o']).filter(o=>o.g).map(o=>({...o,name:o.k+(estB.has(o.k)?' *':''),nmv:affB[bk(o.k)]||0,apl:o.k===UNB?null:aplB[bk(o.k)]||0,dl:o.k===UNB?null:chg(o.g,prevB[o.k])}));
  const T=B.reduce((x,o)=>x+o.g,0);
  h+=table('sh-brand','GMV theo Brand',`${B.length} brand`,[{k:'name',l:'Brand'},{k:'g',l:'GMV Buyer',f:money,r:1},{k:'share',l:'Share',f:(v,o)=>shareCell(o.g,o,T),r:1},{k:'gl',l:'Live',f:money,r:1},{k:'gv',l:'Video',f:money,r:1},{k:'apl',l:'Affiliate',f:v=>v==null?'–':money(v),r:1},{k:'nmv',l:'NMV',f:money,r:1},{k:'o',l:'Đơn live',f:int,r:1},{k:'dl',l:'Δ kỳ trước',f:v=>v==null?'–':`<span class="${v>=0?'pos':'neg'}">${v>=0?'+':''}${pct(v)}</span>`,r:1}],
    B.map(o=>({...o,share:o.g})),{limit:30,def:{k:'g',asc:false},total:{g:T,gl:s.gl,gv:s.gv,apl:B.reduce((a,o)=>a+(o.apl||0),0),nmv:s.nmv,o:s.o}});
  const K=groupSum(D.sh.rows.filter(r=>!r.cut&&inR(r,f,t)&&shOk(r)&&brOk(r)).map(r=>({id:r.id+'|'+r.ch+'|'+r.sid,g:val(r),gl:r.gl,gv:r.gv,o:r.o})),'id',['g','gl','gv','o']).filter(o=>o.g)
    .map(o=>{const [id,ch,sd]=o.k.split('|');const it=D.sh.items[id]||{};return {...o,name:cleanTitle(it.title||id),brand:it.brand||'–',ch,sd}});
  h+=table('sh-sku','Top SKU',`${K.length} SKU`,[{k:'name',l:'Sản phẩm'},{k:'brand',l:'Brand'},{k:'sd',l:'ID kênh',f:(v,o)=>`${chTag(o.ch)} ${esc(v)}`},{k:'g',l:'GMV Buyer',f:money,r:1},{k:'gl',l:'Live',f:money,r:1},{k:'gv',l:'Video',f:money,r:1},{k:'o',l:'Đơn live',f:int,r:1}],K,{limit:30,def:{k:'g',asc:false}});
  return h+`<div class="info">GMV Seller = GMV đơn đã đặt trên Creator Center (giá bán sau giảm giá của shop, Live + Video, theo SKU, chưa trừ huỷ). GMV Buyer = "Thành tiền" khách thực trả sau voucher, xu, hỗ trợ vận chuyển: ước tính = GMV Seller × (tiền trả mỗi đơn trên Affiliate ÷ giá bán mỗi đơn trên Creator Center) của từng SKU trong tháng; SKU không có trên Affiliate, video và phần live chưa phân bổ dùng tỷ lệ trung bình của kênh (khoảng 0,67–0,80 từ 01/2026). Trước 01/2026 Creator Center (dashboard cũ) đã ghi Doanh thu theo tiền khách trả, nên tỷ lệ ≈ 1: GMV Buyer các tháng đó đúng, còn GMV Seller (giá bán trước voucher) không có, đang hiện bằng GMV Buyer. Phiên live nhiều ngày được chia lại theo ngày (xem ghi chú ở trên), và mỗi ngày Shopee chỉ trả tối đa 1.000 sản phẩm (phần thiếu so với tổng chính thức nằm ở dòng "Chưa phân bổ brand"). Affiliate = Purchase Value của báo cáo Affiliate, mọi trạng thái đơn (kể cả huỷ), theo ngày đặt; link Affiliate rớt khoảng 45% đơn live nên chỉ dùng để chia brand và tính tỷ lệ huỷ. NMV = Purchase Value Affiliate, bỏ đơn trạng thái Cancelled, tính mọi đơn mua qua link của kênh theo ngày đặt, kể cả sản phẩm không gắn giỏ trong live và đơn đặt sau khi live kết thúc, nên một brand có thể có NMV cao hơn GMV Buyer. Tỷ lệ huỷ = 1 − NMV ÷ Affiliate. Khi chọn Live / Video, Affiliate chỉ tính đơn đến từ live / video của kênh (nguồn trong báo cáo Affiliate, có từ 10/2026). So với ${fd(pf)} – ${fd(pt)}.</div>`}

function vTiktok(){const [f,t]=[S.f,S.t],[pf,pt]=prevRange(f,t);const [pp,pc]=fresh(D.tt&&D.tt.max);
  let h=secHead(ICON.tiktok+' TikTok — Live & Video (Partner Center, Olala MCN)',pp,pc)+`<div class="filter-bar">${sel('ttAcc','Account',S.ttAcc,ACC)}${ready('tt')?multiPick('ttIds','ID kênh (chọn nhiều)',ttIds().filter(([i,c])=>S.ttAcc==='all'||c===S.ttAcc).map(([i,c])=>[i,`@${i} (${c})`])):''}${sel('ttFmt','Live / Video',S.ttFmt,FMT)}</div>`;
  if(pfOn())return h+vTiktokBrand(f,t,pf,pt);
  if(!ready('tt'))return h+waitBox('tt');
  const a=S.ttAcc,fm=S.ttFmt,ids=S.ttIds,s=ttTot(f,t,a,fm,ids),p=ttTot(pf,pt,a,fm,ids),aOk=r=>accOk(r,a)&&crOk(r,ids);
  h+=`<div class="kpi-grid">${[kpi('GMV',money(s.g),'tiktok',delta(chg(s.g,p.g)),'GMV creator mang lại'),kpi('GMV Live',money(s.gl),'pink',delta(chg(s.gl,p.gl))),kpi('GMV Video',money(s.gv),'gold',delta(chg(s.gv,p.gv))),
    kpi('Phiên live',int(s.n),'web',delta(chg(s.n,p.n)),`GMV/giờ live ${money(s.gph)}`),kpi('Đơn SKU',int(s.o),'green',delta(chg(s.o,p.o)),`AOV ${money(s.aov)}`),kpi('Viewers',kf(s.v),'purple',delta(chg(s.v,p.v)),`${int(s.c)} khách mua`)].join('')}</div>`;
  const X=chartDays(f,t),flt=aOk;const L=series(D.tt.gl,X[0],X[X.length-1],r=>r.g,flt),Vv=series(D.tt.video,X[0],X[X.length-1],r=>r.g,flt),Ox=series(D.tt.oth,X[0],X[X.length-1],r=>r.g,flt);
  const ds=[];if(fm!=='video')ds.push({label:'Live',data:X.map(d=>L[d]||0),backgroundColor:C.tiktok,borderRadius:3});if(fm!=='live')ds.push({label:'Video',data:X.map(d=>Vv[d]||0),backgroundColor:C.tiktok2,borderRadius:3});if(fm==='all'&&X.some(d=>Ox[d]))ds.push({label:'Khác',data:X.map(d=>Ox[d]||0),backgroundColor:'#9CA3AF',borderRadius:3});
  const gsrc=[...(fm!=='video'?D.tt.gl.map(r=>({...r,k:'gl'})):[]),...(fm!=='live'?D.tt.video.map(r=>({...r,k:'gv'})):[]),...(fm==='all'?D.tt.oth.map(r=>({...r,k:'gx'})):[])];
  const rows=gsrc.filter(r=>inR(r,f,t)&&aOk(r));
  const prevC={};gsrc.forEach(r=>{if(inR(r,pf,pt)&&aOk(r))prevC[r.cr]=(prevC[r.cr]||0)+r.g});
  const ses=fm!=='video'?D.tt.live.filter(r=>inR(r,f,t)&&aOk(r)):[];
  const CR=groupSum([...rows.map(r=>({cr:r.cr,ch:r.ch,g:r.g,gl:r.k==='gl'?r.g:0,gv:r.k==='gv'?r.g:0,o:0,n:0,v:0})),...ses.map(r=>({cr:r.cr,ch:r.ch,g:0,gl:0,gv:0,o:r.o||0,n:1,v:r.v||0}))],'cr',['g','gl','gv','o','n','v']).filter(o=>o.g)
    .map(o=>({...o,name:'@'+o.k,ch:(rows.find(r=>r.cr===o.k)||{}).ch,aov:div(o.gl,o.o),dl:chg(o.g,prevC[o.k])}));
  const top=[...CR].sort((x,y)=>y.g-x.g).slice(0,10);
  h+=`<div class="chart-grid wide">${chartCard('tt-daily','GMV theo ngày',`${fd(X[0])} – ${fd(X[X.length-1])}`)}${chartCard('tt-cr','Top 10 creator','GMV trong kỳ')}</div>`;
  plot('tt-daily',barCfg(X.map(fd),ds));plot('tt-cr',barCfg(top.map(o=>o.name),[{label:'Live',data:top.map(o=>o.gl),backgroundColor:C.tiktok,borderRadius:3},{label:'Video',data:top.map(o=>o.gv),backgroundColor:C.tiktok2,borderRadius:3}],{horizontal:true}));
  const T=CR.reduce((x,o)=>x+o.g,0);
  h+=table('tt-cr','PFM by Creator',`${CR.length} creator`,[{k:'name',l:'Creator',w:220},{k:'ch',l:'Acc',f:chTag,w:70},{k:'g',l:'GMV',f:money,r:1,w:130},{k:'gl',l:'Live',f:money,r:1,w:130},{k:'gv',l:'Video',f:money,r:1,w:130},{k:'aov',l:'AOV',f:money,r:1,w:130}],
    CR.map(o=>({...o,share:o.g})),{limit:30,def:{k:'g',asc:false},total:{g:s.g,gl:s.gl,gv:s.gv,n:s.n,o:s.o,aov:s.aov}});
  if(fm!=='video'){const SS=D.tt.live.filter(r=>inR(r,f,t)&&aOk(r)).map(r=>({...r,name:r.ti||'(không tên)',crn:'@'+r.cr,aov:div(r.g,r.o),gph:div(r.g,r.du/60)}));
    h+=table('tt-ses','Top phiên live',`${SS.length} phiên`,[{k:'name',l:'Phiên'},{k:'d',l:'Ngày',f:fd},{k:'crn',l:'Creator'},{k:'g',l:'GMV',f:money,r:1},{k:'o',l:'Đơn',f:int,r:1},{k:'aov',l:'AOV',f:money,r:1},{k:'v',l:'Viewers',f:kf,r:1},{k:'du',l:'Phút',f:int,r:1},{k:'gph',l:'GMV/giờ',f:money,r:1}],SS,{limit:20,def:{k:'g',asc:false}})}
  return h+`<div class="info">GMV = Creator-attributed GMV (đơn đã đặt), Partner Center Olala MCN, gồm Live, Video và Khác (thẻ sản phẩm, showcase…)${D.tt.cdMax?', theo Creator Analytics '+fdy(D.tt.cdMin)+' – '+fd(D.tt.cdMax)+', ngoài khoảng đó tính từ các phiên live và video':''}. Bảng phiên live: GMV từng phiên theo ngày bắt đầu phiên; Video theo ngày (có từ ${D.tt.video.length?fdy(D.tt.video.reduce((a,r)=>!a||r.d<a?r.d:a,'')):'–'}). So với ${fd(pf)} – ${fd(pt)}.</div>`}

function vTiktokBrand(f,t,pf,pt){if(!ready('ttp'))return waitBox('ttp');const a=S.ttAcc,fm=S.ttFmt,ids=S.ttIds,s=ttTot(f,t,a,fm,ids),p=ttTot(pf,pt,a,fm,ids),bn=esc(fLabel());
  let h=`<div class="warnbox">Lọc <b>${bn}</b>: số lấy từ GMV theo sản phẩm (có từ ${fdy(D.ttp.min)}). Live / Video = GMV trực tiếp trong live / video; phiên live và viewers không chia được theo brand.</div>`;
  h+=`<div class="kpi-grid">${[kpi('GMV sản phẩm',money(s.g),'tiktok',delta(chg(s.g,p.g))),kpi('Live trực tiếp',money(s.gl),'pink',delta(chg(s.gl,p.gl))),kpi('Video trực tiếp',money(s.gv),'gold',delta(chg(s.gv,p.gv))),kpi('Đơn',int(s.o),'green',delta(chg(s.o,p.o)),`AOV ${money(s.aov)}`)].join('')}</div>`;
  const R=D.ttp.rows.filter(r=>inR(r,f,t)&&accOk(r,a)&&crOk(r,ids)&&brOk(r)),X=chartDays(f,t),G=series(D.ttp.rows,X[0],X[X.length-1],r=>r.g,r=>accOk(r,a)&&crOk(r,ids)&&brOk(r));
  const CR=groupSum(R,'cr',['g','gl','gv','o']).filter(o=>o.g).map(o=>({...o,name:'@'+o.k,ch:(R.find(r=>r.cr===o.k)||{}).ch}));
  h+=`<div class="chart-grid wide">${chartCard('tt-daily','GMV theo ngày',`${bn} · ${fd(X[0])} – ${fd(X[X.length-1])}`)}${chartCard('tt-cr','Top 10 creator',bn)}</div>`;
  plot('tt-daily',barCfg(X.map(fd),[{label:'GMV',data:X.map(d=>G[d]||0),backgroundColor:C.tiktok,borderRadius:3}]));
  const top=[...CR].sort((x,y)=>y.g-x.g).slice(0,10);plot('tt-cr',barCfg(top.map(o=>o.name),[{label:'GMV',data:top.map(o=>o.g),backgroundColor:C.tiktok,borderRadius:3}],{horizontal:true}));
  h+=table('tt-crb','Creator',`${CR.length} creator`,[{k:'name',l:'Creator'},{k:'ch',l:'Acc',f:chTag},{k:'g',l:'GMV',f:money,r:1},{k:'gl',l:'Live trực tiếp',f:money,r:1},{k:'gv',l:'Video trực tiếp',f:money,r:1},{k:'o',l:'Đơn',f:int,r:1}],CR,{limit:30,def:{k:'g',asc:false}});
  const PR=prodList(f,t,'tt',r=>accOk(r,a)&&crOk(r,ids));h+=table('tt-prb','Sản phẩm',`${PR.length} sản phẩm`,[{k:'name',l:'Sản phẩm'},{k:'g',l:'GMV',f:money,r:1},{k:'gl',l:'Live',f:money,r:1},{k:'gv',l:'Video',f:money,r:1},{k:'o',l:'Đơn',f:int,r:1}],PR,{limit:30,def:{k:'g',asc:false}});
  return h}

/* Hannaholala.com (Haravan web) */
function vWeb(){const [f,t]=[S.f,S.t],[pf,pt]=prevRange(f,t);const [pp,pc]=fresh(D.web&&D.web.max);
  let h=secHead(ICON.web+' Hannaholala.com — báo cáo Haravan',pp,pc);S.wbCh='web';
  if(!ready('web'))return h+waitBox('web');
  const c=S.wbCh,s=webTot(f,t,c),p=webTot(pf,pt,c),cov=pf>=D.web.min,dd=(x,y,g)=>cov?delta(chg(x,y),g):'<div class="kpi-delta flat">– kỳ trước chưa có số</div>';
  if(f<D.web.min)h+=`<div class="warnbox">Website có số từ ${fd(D.web.min)} (lưu từ sheet getlast); trước ngày đó chưa có.</div>`;
  if(pfOn())h+=`<div class="warnbox">Lọc <b>${esc(fLabel())}</b>: số đơn là số đơn có sản phẩm của brand.</div>`;
  h+=`<div class="kpi-grid">${[kpi('GMV',money(s.g),'web',dd(s.g,p.g),'Đã trừ đơn huỷ'),kpi('Đơn',int(s.o),'pink',dd(s.o,p.o)),kpi('AOV',money(s.aov),'gold',dd(s.aov,p.aov)),
    kpi('Sản phẩm có đơn',int(new Set(D.web.sku.filter(r=>inR(r,f,t)&&brOk(r)&&r.g).map(r=>r.id)).size),'green'),kpi('Brand có đơn',int(new Set(D.web.sku.filter(r=>inR(r,f,t)&&(c==='all'||r.ch===c)&&brOk(r)&&r.g).map(r=>r.k)).size),'purple')].join('')}</div>`;
  const okC=r=>(c==='all'||r.ch===c)&&brOk(r),R=D.web.sku.filter(r=>inR(r,f,t)&&okC(r)),X=chartDays(f,t);
  const chs=c==='all'?['web','harasocial','livestream']:[c],col={web:C.web,harasocial:C.purple,livestream:C.pink};
  const ds=chs.map(ch=>{const m=pfOn()?series(D.web.sku,X[0],X[X.length-1],r=>r.g,r=>r.ch===ch&&brOk(r)):series(D.web.rows,X[0],X[X.length-1],r=>r.g,r=>r.ch===ch);return {label:ch==='web'?'Web':ch==='harasocial'?'Harasocial':'Livestream',data:X.map(d=>m[d]||0),backgroundColor:col[ch],borderRadius:3}});
  const CP=groupSum(R,'camp',['g','o','q','co']).filter(o=>o.g||o.co).map(o=>({...o,name:o.k}));
  h+=`<div class="chart-grid wide">${chartCard('wb-daily','GMV theo ngày',`${fd(X[0])} – ${fd(X[X.length-1])}`)}${chartCard('wb-camp','GMV theo camp','Top 8 + khác')}</div>`;
  plot('wb-daily',barCfg(X.map(fd),ds));const c8=[...CP].sort((a,b)=>b.g-a.g),t8=c8.slice(0,8),TC=c8.reduce((a,o)=>a+o.g,0);
  plot('wb-camp',donutCfg([...t8.map(o=>o.name),'Khác'],[...t8.map(o=>o.g),TC-t8.reduce((a,o)=>a+o.g,0)]));
  const prevB={};D.web.sku.forEach(r=>{if(inR(r,pf,pt)&&okC(r))prevB[r.k]=(prevB[r.k]||0)+r.g});
  const B=groupSum(R,'k',['g','o','q','co','cg']).filter(o=>o.g).map(o=>({...o,name:(R.find(r=>r.k===o.k)||{}).b||o.k,aov:div(o.g,o.o),dl:cov?chg(o.g,prevB[o.k]):null,share:o.g}));const T=B.reduce((a,o)=>a+o.g,0);
  h+=table('wb-brand','GMV theo Brand',`${B.length} brand`,[{k:'name',l:'Brand'},{k:'g',l:'GMV',f:money,r:1},{k:'share',l:'Share',f:(v,o)=>shareCell(o.g,o,T),r:1},{k:'o',l:'Đơn',f:int,r:1},{k:'q',l:'SP',f:int,r:1},{k:'aov',l:'GMV/đơn',f:money,r:1},{k:'co',l:'Đơn huỷ',f:int,r:1},{k:'dl',l:'Δ kỳ trước',f:v=>v==null?'–':`<span class="${v>=0?'pos':'neg'}">${v>=0?'+':''}${pct(v)}</span>`,r:1}],
    B,{limit:40,def:{k:'g',asc:false},total:{g:T,o:null,q:B.reduce((a,o)=>a+o.q,0),co:null}});
  const K=groupSum(R,'id',['g','o','q','co']).filter(o=>o.g).map(o=>{const r0=R.find(r=>r.id===o.k)||{};return {...o,name:D.web.items[o.k]||o.k,sku:o.k,brand:r0.b||'–'}});
  h+=table('wb-sku','Top sản phẩm',`${K.length} SKU`,[{k:'name',l:'Sản phẩm'},{k:'sku',l:'Mã SP'},{k:'brand',l:'Brand'},{k:'g',l:'GMV',f:money,r:1},{k:'q',l:'SP',f:int,r:1},{k:'o',l:'Đơn',f:int,r:1},{k:'co',l:'Đơn huỷ',f:int,r:1}],K,{limit:30,def:{k:'g',asc:false}});
  h+=table('wb-camp','Camp',`${CP.length} camp`,[{k:'name',l:'Camp'},{k:'g',l:'GMV',f:money,r:1},{k:'share',l:'Share',f:(v,o)=>shareCell(o.g,o,TC),r:1},{k:'o',l:'Đơn',f:int,r:1},{k:'q',l:'SP',f:int,r:1},{k:'co',l:'Đơn huỷ',f:int,r:1}],CP.map(o=>({...o,share:o.g})),{limit:30,def:{k:'g',asc:false}});
  return h+`<div class="info">Nguồn: báo cáo Haravan (Báo cáo bán hàng, xuất file). Tổng theo ngày (đơn, GMV) = báo cáo "Tháng hiện tại": mọi kênh Haravan, đã bỏ đơn huỷ, GMV = Doanh thu (trước giảm giá đơn). Theo brand / camp / sản phẩm = báo cáo "EZS Dashboard – Scom theo ngày" (Loại sản phẩm = camp); ngày chưa có file theo sản phẩm thì lấy từ sheet Get Last cũ nên tổng theo brand có thể lệch nhẹ so với tổng ngày. Đơn theo brand / sản phẩm đếm đơn có sản phẩm đó nên cộng lại lớn hơn tổng đơn. So với ${fd(pf)} – ${fd(pt)}.</div>`}

function vMedia(){const [f,t]=[S.f,S.t],[pf,pt]=prevRange(f,t);const [pp,pc]=fresh(D.md&&D.md.max);
  let h=secHead('📣 Media — Ads (Meta, TikTok, Shopee)',pp,pc)+`<div class="filter-bar">${sel('mdCh','Kênh ads',S.mdCh,[['all','Tất cả'],['Meta','Meta'],['TikTok','TikTok'],['Shopee','Shopee']])}${sel('mdSt','Trạng thái camp',S.mdSt,[['all','Tất cả'],['on','Active'],['off','Inactive']])}</div>`;
  if(!ready('md'))return h+waitBox('md');
  const c=S.mdCh,OA={};D.md.rows.forEach(r=>{if(c==='all'||r.ch===c){const k=r.ch+'|'+r.ob;OA[k]=(OA[k]||0)+(inR(r,f,t)?r.sp:0)}});
  const OK=Object.keys(OA).sort((a,b)=>OA[b]-OA[a]||a.localeCompare(b)),OB=new Set(OK.filter(k=>S.mdObj.has(k)));
  h=h.replace(/<\/div>$/,`<div class="fg"><label>Objective (chọn nhiều)</label><div class="pf-chips"><button type="button" class="pf-chip ${OB.size?'':'on pf-wb'}" data-mo="*">${OB.size?'':'✓ '}Tất cả</button>${OK.map(k=>{const [ch,o]=k.split('|'),on=OB.has(k);return `<button type="button" class="pf-chip ${on?'on '+(ch==='Meta'?'pf-wb':ch==='Shopee'?'pf-sh':'pf-tt'):''}" data-mo="${esc(k)}" title="${esc(o)}">${on?'✓ ':''}${c==='all'?ch+' · ':''}${esc(objN(o))}${OA[k]?'':' <span style="opacity:.5">(0)</span>'}</button>`}).join('')}</div></div></div>`);
  const s=mdTot(f,t,c,OB,1),p=mdTot(pf,pt,c,OB,1);
  h+=`<div class="kpi-grid">${[kpi('Ad Spend',money(s.sp),'web',delta(chg(s.sp,p.sp),0)),kpi('Ad GMV',money(s.rv),'pink',delta(chg(s.rv,p.rv))),kpi(roasL(c),xx(s.roas),'green',delta(chg(s.roas,p.roas))),
    kpi('Đơn',int(s.od),'gold',delta(chg(s.od,p.od)),`AOV ${money(s.aov)}`),kpi('CTR',pct(s.ctr),'purple',delta(chg(s.ctr,p.ctr))),kpi('CPC',money(s.cpc),'tiktok',delta(chg(s.cpc,p.cpc),-1))].join('')}</div>`;
  const X=chartDays(f,t),flt=r=>(c==='all'||r.ch===c)&&(!OB.size||OB.has(r.ch+'|'+r.ob))&&stOk(r);const SP=series(D.md.rows,X[0],X[X.length-1],r=>r.sp,flt),RV=series(D.md.rows,X[0],X[X.length-1],r=>r.rv,flt);
  h+=`<div class="chart-grid wide">${chartCard('md-daily','Spend & Ad GMV theo ngày',`${roasL(c)} trục phải · ${fd(X[0])} – ${fd(X[X.length-1])}`)}${chartCard('md-ch','Spend theo kênh','Tỷ trọng trong kỳ')}</div>`;
  plot('md-daily',barCfg(X.map(fd),[{label:'Spend',data:X.map(d=>SP[d]||0),backgroundColor:C.web2,borderRadius:3},{label:'Ad GMV',data:X.map(d=>RV[d]||0),backgroundColor:C.web,borderRadius:3},
    {label:roasL(c),data:X.map(d=>SP[d]?RV[d]/SP[d]:null),type:'line',yAxisID:'y1',borderColor:C.gold,backgroundColor:C.gold,pointRadius:2,tension:.3}],{stacked:false,line:true}));
  const chs=['Meta','TikTok','Shopee'];plot('md-ch',donutCfg(chs,chs.map(x=>mdTot(f,t,x,OB,1).sp),[C.web,C.tiktok,C.shopee]));
  const G=groupSum(D.md.rows.filter(r=>inR(r,f,t)&&flt(r)).map(r=>({k:r.camp+'|'+r.ch+'|'+r.acc+'|'+r.ob+'|'+r.st,sp:r.sp,rv:r.rv,od:r.od,im:r.im,cl:r.cl})),'k',['sp','rv','od','im','cl'])
    .map(o=>{const [name,ch,acc,ob,st]=o.k.split('|');return {...o,name,ch,acc,ob:objN(ob),st,roas:div(o.rv,o.sp),ctr:div(o.cl,o.im),cpc:div(o.sp,o.cl)}}).filter(o=>o.sp||o.rv);
  h+=table('md-camp','Campaign',`${G.length} campaign · ${G.filter(o=>o.st==='on').length} active${D.md.stDay?` · trạng thái Meta/TikTok lấy lúc ${fd(D.md.stDay)}, Shopee ${D.md.shFresh?'= có chi tiêu ngày '+fd(D.md.shDay):'chưa có (số Shopee Ads mới tới '+fd(D.md.shDay)+')'}`:''}`,[{k:'name',l:'Campaign'},{k:'ch',l:'Kênh',f:v=>`<span class="tag ${v==='Meta'?'tag-web':v==='Shopee'?'tag-shopee':'tag-tiktok'}">${esc(v)}</span>`},{k:'st',l:'Trạng thái',f:v=>v==='on'?'<span class="st-on">● Active</span>':v==='off'?'<span class="st-off">○ Inactive</span>':'–'},{k:'acc',l:'Account'},{k:'ob',l:'Objective'},{k:'sp',l:'Spend',f:money,r:1},{k:'rv',l:'Ad GMV',f:money,r:1},{k:'roas',l:roasL(c),f:xx,r:1},{k:'od',l:'Đơn',f:int,r:1},{k:'ctr',l:'CTR',f:pct,r:1},{k:'cpc',l:'CPC',f:money,r:1}],
    G,{limit:40,def:{k:'sp',asc:false},total:{sp:s.sp,rv:s.rv,roas:s.roas,od:s.od,ctr:s.ctr,cpc:s.cpc}});
  return h}

/* Pr_MKT */
const prFAt=(h,d)=>{let v=null;for(const x of D.pr.fdays){if(x>d)break;const y=D.pr.F[x][h];if(y!=null)v=y}return v};
const prFollowers=d=>D.pr.C.reduce((a,c)=>a+(prFAt(c.h,d)||0),0);
const prVio=h=>((D.pr.ST.vio||{})[h]||[]).length;
function prStatus(h){const al=(D.pr.ST.alerts||[]).filter(a=>a.ch===h);if(prVio(h))return ['Vi phạm','bad'];if(al.some(a=>a.sev==='bad'))return ['Cần xử lý','bad'];if(al.some(a=>a.sev==='warn'))return ['Lưu ý','warn'];return ['Ổn','ok']}
function vPrmkt(){const [f,t]=[S.f,S.t],[pf,pt]=prevRange(f,t);const [pp,pc]=fresh(D.pr&&D.pr.max);
  let h=secHead('📱 Pr_MKT — kênh TikTok Hannah Team',pp,pc);if(!ready('pr'))return h+waitBox('pr');
  const P=D.pr,base=addD(f,-1),v=P.vids.filter(r=>inR(r,f,t)),vp=P.vids.filter(r=>inR(r,pf,pt));const hs=P.C.map(c=>c.h);
  const fl=prFollowers(t),flb=prFollowers(base),vw=v.reduce((a,r)=>a+r.vw,0),vwp=vp.reduce((a,r)=>a+r.vw,0);
  h+=`<div class="kpi-grid">${[kpi('Followers',kf(fl),'purple',`<div class="kpi-delta ${fl>=flb?'pos':'neg'}">${fl-flb>=0?'+':''}${kf(fl-flb)} so với ${fd(base)}</div>`,`${hs.length} kênh`),kpi('Video đăng',int(v.length),'pink',delta(chg(v.length,vp.length))),
    kpi('Views',kf(vw),'web',delta(chg(vw,vwp))),kpi('Views / video',kf(div(vw,v.length)),'gold',delta(chg(div(vw,v.length),div(vwp,vp.length)))),kpi('Vi phạm đang mở',int(hs.reduce((a,x)=>a+prVio(x),0)),'tiktok'),kpi('Kênh cần xử lý',int(hs.filter(x=>prStatus(x)[1]!=='ok').length),'shopee')].join('')}</div>`;
  const X=chartDays(f,t);const N=series(P.vids,X[0],X[X.length-1],()=>1),W=series(P.vids,X[0],X[X.length-1],r=>r.vw);
  h+=`<div class="chart-grid">${chartCard('pr-daily','Video đăng theo ngày',`${fd(X[0])} – ${fd(X[X.length-1])} · views trục phải`)}${chartCard('pr-fl','Followers theo kênh',`tại ${fd(t)}`)}</div>`;
  const cfg=barCfg(X.map(fd),[{label:'Video',data:X.map(d=>N[d]||0),backgroundColor:C.purple,borderRadius:3},{label:'Views',data:X.map(d=>W[d]||0),type:'line',yAxisID:'y1',borderColor:C.gold,backgroundColor:C.gold,pointRadius:2,tension:.3}],{stacked:false,line:true});
  cfg.options.scales.y.ticks={callback:v=>int(v)};cfg.options.scales.y1.ticks={callback:v=>kf(v)};cfg.options.plugins.tooltip.callbacks.label=c=>`${c.dataset.label}: ${c.dataset.label==='Views'?kf(c.raw):int(c.raw)}`;plot('pr-daily',cfg);
  const FL=hs.map(x=>({n:P.names[x],v:prFAt(x,t)||0})).sort((a,b)=>b.v-a.v);const fc=barCfg(FL.map(o=>o.n),[{label:'Followers',data:FL.map(o=>o.v),backgroundColor:C.purple,borderRadius:3}],{horizontal:true});
  fc.options.scales.x.ticks={callback:v=>kf(v)};fc.options.plugins.tooltip.callbacks.label=c=>'Followers: '+int(c.raw);fc.options.plugins.legend.display=false;plot('pr-fl',fc);
  const by={};v.forEach(r=>{const o=by[r.ch]=by[r.ch]||{n:0,vw:0,tag:0};o.n++;o.vw+=r.vw;o.tag+=r.tag});
  const R=hs.map(x=>{const [st,k]=prStatus(x),a=prFAt(x,t),b=prFAt(x,base),o=by[x]||{n:0,vw:0,tag:0};return {name:P.names[x],st,k,stage:(P.ST.stage||{})[x]||'',tier:(P.ST.tier||{})[x]||'',fl:a,dfl:a!=null&&b!=null?a-b:null,n:o.n,vw:o.vw,vpv:div(o.vw,o.n),cart:div(o.tag,o.n),vio:prVio(x)}});
  h+=table('pr-ch','Kênh','trạng thái · stage · tier',[{k:'name',l:'Kênh'},{k:'st',l:'Trạng thái',f:(v,o)=>`<span class="st ${o.k}">${v}</span>`},{k:'stage',l:'Stage'},{k:'tier',l:'Tier'},{k:'fl',l:'Followers',f:kf,r:1},{k:'dfl',l:'Δ Followers',f:v=>v==null?'–':`<span class="${v>=0?'pos':'neg'}">${v>0?'+':''}${kf(v)}</span>`,r:1},
    {k:'n',l:'Video',f:int,r:1},{k:'vw',l:'Views',f:kf,r:1},{k:'vpv',l:'Views/video',f:kf,r:1},{k:'cart',l:'Gắn giỏ',f:pct,r:1},{k:'vio',l:'Vi phạm',f:int,r:1}],R,{limit:50,def:{k:'fl',asc:false}});
  const al=(P.ST.alerts||[]).filter(a=>a.ch).sort((a,b)=>(a.sev==='bad'?0:1)-(b.sev==='bad'?0:1));
  if(al.length)h+=`<div class="table-wrap"><h3><span>Cần xử lý</span><small>${al.length} cảnh báo</small></h3><ul class="alerts">${al.map(a=>`<li><span class="st ${a.sev==='bad'?'bad':'warn'}">${a.sev==='bad'?'Xử lý':'Lưu ý'}</span><div><b>${esc(a.short||a.title)}</b><br><span>${esc(P.names[a.ch]||a.ch)}</span></div></li>`).join('')}</ul></div>`;
  return h}

/* chỉ số chọn được ở bảng By Brand */
const BMET=[['gmv','GMV'],['nmv','NMV'],['live','GMV Live'],['video','GMV Video'],['aff','Aff đã đặt (Shopee)'],['ord','Đơn'],['aov','AOV'],['dl','Δ kỳ trước'],['cr','Cancel %']];
/* chi tiết 1 brand: GMV / NMV từng kênh, so sánh, xu hướng theo ngày, top sản phẩm mỗi kênh */
function brandDetail(K,B,f,t,pf,pt,PF,ids){const inK=x=>!K.size||K.has(x.k),nm=K.size?B.filter(x=>K.has(x.k)).map(x=>x.name):[],title=!K.size?'Tất cả brand':nm.length<=3?nm.join(', '):nm.slice(0,3).join(', ')+` +${nm.length-3} brand`;
  const idOk=x=>!ids||!ids.size||ids.has(x),acc=S.brAcc;
  const calc=(a,b)=>{const r={sh:0,shn:0,tt:0,wb:0,wbg:0};
    if(PF.has('sh')){for(const x of D.sh.rows)if(inK(x)&&inR(x,a,b)&&accOk(x,acc)&&idOk('sh:'+x.sid)&&catOk(x))r.sh+=x.gl+x.gv;
      if(!catOn())for(const x of D.sh.aff)if(inK(x)&&inR(x,a,b)&&accOk(x,acc)&&idOk('sh:'+x.sid))r.shn+=x.nmv}
    if(PF.has('tt'))for(const x of D.ttp.rows)if(inK(x)&&inR(x,a,b)&&accOk(x,acc)&&idOk('tt:'+x.cr)&&catOk(x))r.tt+=x.g;
    if(PF.has('wb')&&acc!=='MCN'&&idOk('wb:web'))for(const x of D.web.sku)if(inK(x)&&x.ch==='web'&&inR(x,a,b)&&catOk(x)){r.wb+=x.g;r.wbg+=x.g+x.cg}
    return r};
  const c=calc(f,t),p=calc(pf,pt),G=c.sh+c.tt+c.wbg,N=(c.shn||0)+(c.wb||0);
  const CH=[['sh','Shopee',C.shopee,'pc-sh',c.sh,catOn()?null:c.shn,p.sh,p.shn],['tt','TikTok','#5f6368','pc-tt',c.tt,null,p.tt,null],['wb','Scom','#1877f2','pc-wb',c.wbg,c.wb,p.wbg,p.wb]].filter(x=>PF.has(x[0]));
  const card=([key,l,col,cls,g,n,pg,pn])=>`<div class="bd-card ${cls}"><div class="bd-top"><b>${l}</b><span>${pct(div(g,G))} GMV</span></div>
    <div class="bd-row"><span>GMV</span><b>${money(g)}</b>${delta(chg(g,pg))}</div>
    <div class="bd-row"><span>NMV</span><b>${n==null?'–':money(n)}</b>${n==null?`<div class="kpi-delta flat">${key==='tt'?'chưa có số huỷ':'không lọc được'}</div>`:delta(chg(n,pn))}</div>
    <div class="bd-bar"><i style="width:${Math.min(100,div(g,G)*100||0)}%;background:${col}"></i></div></div>`;
  let h=`<section class="bd"><div class="bd-head"><h3>🔎 ${esc(title)}</h3>${multiPick('brSelS','Brand (chọn nhiều)',B.slice().sort((a,b)=>b.g-a.g).slice(0,400).map(x=>[x.k,x.name]),'Tất cả brand')}
    <div class="bd-sum"><div><span>GMV tổng</span><b>${money(G)}</b></div><div><span>NMV (Shopee + Scom)</span><b>${money(N)}</b></div></div></div>
    <div class="bd-cards">${CH.map(card).join('')}</div>`;
  /* xu hướng theo ngày, mỗi kênh một màu */
  const X=chartDays(f,t),ser={sh:{},tt:{},wb:{}};
  if(PF.has('sh'))for(const x of D.sh.rows)if(inK(x)&&inR(x,X[0],X[X.length-1])&&accOk(x,acc)&&idOk('sh:'+x.sid)&&catOk(x))ser.sh[x.d]=(ser.sh[x.d]||0)+x.gl+x.gv;
  if(PF.has('tt'))for(const x of D.ttp.rows)if(inK(x)&&inR(x,X[0],X[X.length-1])&&accOk(x,acc)&&idOk('tt:'+x.cr)&&catOk(x))ser.tt[x.d]=(ser.tt[x.d]||0)+x.g;
  if(PF.has('wb')&&acc!=='MCN'&&idOk('wb:web'))for(const x of D.web.sku)if(inK(x)&&x.ch==='web'&&inR(x,X[0],X[X.length-1])&&catOk(x))ser.wb[x.d]=(ser.wb[x.d]||0)+x.g+x.cg;
  h+=`<div class="chart-grid wide">${chartCard('bd-day','GMV theo ngày theo kênh',`${esc(title)} · ${fd(X[0])} – ${fd(X[X.length-1])}`)}${chartCard('bd-gn','GMV vs NMV theo kênh',esc(title))}</div>`;
  plot('bd-day',barCfg(X.map(fd),CH.map(x=>({label:x[1],data:X.map(d=>ser[x[0]][d]||0),backgroundColor:x[2],borderRadius:3}))));
  plot('bd-gn',barCfg(CH.map(x=>x[1]),[{label:'GMV',data:CH.map(x=>x[4]),backgroundColor:CH.map(x=>x[2]),borderRadius:4},{label:'NMV',data:CH.map(x=>x[5]||0),backgroundColor:CH.map(x=>x[2]+'66'),borderRadius:4}],{stacked:false}));
  h+=`</section>`;
  return h}
function vBrand(){const [f,t]=[S.f,S.t],[pf,pt]=prevRange(f,t),PF=new Set(S.brPfS.size?['sh','tt','wb'].filter(k=>S.brPfS.has(k)):['sh','tt','wb']),PN={sh:'Shopee',tt:'TikTok',wb:'Scom'};
  /* ID kênh: Shopee ID live + TikTok creator + Scom, theo nền tảng và account đang chọn */
  const accF=c=>S.brAcc==='all'||c===S.brAcc,IDO=ready('sh','tt')?[...(PF.has('sh')?shIds().filter(([i,c])=>accF(c)).map(([i,c])=>['sh:'+i,`Shopee · ${i} (${c})`]):[]),...(PF.has('tt')?ttIds().filter(([i,c])=>accF(c)).map(([i,c])=>['tt:'+i,`TikTok · @${i} (${c})`]):[]),...(PF.has('wb')&&S.brAcc!=='MCN'?[['wb:web','Scom · Hannaholala.com (HO)']]:[])]:[];
  [...S.brIds].forEach(k=>{if(!IDO.some(o=>o[0]===k))S.brIds.delete(k)});
  let h=secHead('🏷️ By Brand — '+['sh','tt','wb'].filter(k=>PF.has(k)).map(k=>PN[k]).join(' + '))+`<div class="filter-bar">${multiPick('brPfS','Kênh (chọn nhiều để so sánh)',[['sh','Shopee'],['tt','TikTok'],['wb','Scom (Hannaholala.com)']],'Shopee + TikTok + Scom')}${sel('brAcc','Account',S.brAcc,ACC)}${IDO.length?multiPick('brIds','ID kênh (chọn nhiều)',IDO):''}${multiPick('brMetS','Chỉ số (thêm cột)',BMET.map(([k,l])=>[k,l]),PF.size>1?'GMV, NMV, Cancel %':'Tất cả chỉ số')}</div>`;
  if(!ready('sh','ttp','web','tt'))return h+waitBox('sh','ttp','web','tt');
  const ids=S.brIds;
  if(D.web.min>f&&PF.has('wb'))h+=`<div class="warnbox">Scom theo brand có từ ${fdy(D.web.min)}.</div>`;
  if(S.brAcc==='MCN'&&PF.has('wb'))h+=`<div class="warnbox">Scom là kênh của HO, không tính khi chọn MCN.</div>`;
  if(D.ttp.min>f&&PF.has('tt'))h+=`<div class="warnbox">TikTok theo brand có từ ${fdy(D.ttp.min)}; trước ngày đó chỉ có Shopee.</div>`;
  if(pfOn())h+=`<div class="warnbox">Đang lọc <b>${esc(fLabel())}</b>.${catOn()?' Category: Shopee theo category Shopee; TikTok và Scom ước tính theo sản phẩm Shopee cùng brand, tên gần nhất; cột SP Aff đã đặt để trống.':''}</div>`;
  const bf=o=>!S.brands.size||S.brands.has(o.k);
  const B=brandTable(f,t,PF,S.brAcc,true,ids).filter(o=>o.g&&bf(o)),P=Object.fromEntries(brandTable(pf,pt,PF,S.brAcc,pf>=D.web.min,ids).filter(bf).map(o=>[o.k,o.g]));
  const T=B.reduce((a,o)=>a+o.g,0),wcov=pf>=D.web.min||!PF.has('wb');B.forEach(o=>{o.dl=chg(wcov?o.g:o.g-o.wb,P[o.k]);o.share=o.g});
  /* so sánh kênh: >= 2 ID kênh -> mỗi ID một cột; chưa chọn ID mà >= 2 nền tảng -> cột Shopee / TikTok / Scom.
     Ô tô màu theo GMV so với kênh mạnh nhất của chính brand đó; kênh mạnh nhất in đậm. */
  const pcol=k=>k.startsWith('sh')?C.shopee:k.startsWith('tt')?'#5f6368':'#1877f2';
  const CMP=ids.size>=2?IDO.filter(([k])=>ids.has(k)).map(([k,l],i)=>({k:'c'+i,id:k,l:k==='wb:web'?'Scom':k.startsWith('sh:')?'SP '+k.slice(3):'TT @'+k.slice(3),full:l,col:ids.size>3?PAL[i%PAL.length]:pcol(k)}))
    :PF.size>=2?[['sh','Shopee'],['tt','TikTok'],['wbg','Scom']].filter(([k])=>PF.has(k.slice(0,2))).map(([k,l])=>({k,l,full:l,col:pcol(k)})):[];
  if(ids.size>=2)CMP.forEach(c=>{const M=Object.fromEntries(brandTable(f,t,PF,S.brAcc,true,new Set([c.id])).map(o=>[o.k,o.g]));B.forEach(o=>o[c.k]=M[o.k]||0)});
  B.forEach(o=>{let bk_=null,bv=0;CMP.forEach(c=>{if((o[c.k]||0)>bv){bv=o[c.k];bk_=c}});o.best=bk_?bk_.l:'–';o.bestS=bk_?div(bv,o.g):null;o.bestC=bk_?bk_.col:''});
  const a2h=x=>Math.round(Math.max(0,Math.min(1,x))*255).toString(16).padStart(2,'0');
  const heat=(c)=>(v,o)=>{const mx=Math.max(...CMP.map(x=>o[x.k]||0));if(!v)return '<span class="heat-0">–</span>';const r=mx?v/mx:0;return `<span class="heat${v===mx&&CMP.length>1?' heat-top':''}" style="background:${c.col}${a2h(.08+.42*r)}">${money(v)}</span>`};
  const top=[...B].sort((a,b)=>b.g-a.g).slice(0,10);

  h+=`<div class="chart-grid" style="grid-template-columns:1fr">${chartCard('br-top','Top 10 Brand','GMV theo kênh (cột chồng)',true)}</div>`;
  {const bc=barCfg(top.map(o=>o.name.length>16?o.name.slice(0,15)+'…':o.name),(CMP.length>=2&&ids.size>=2?CMP.map(c=>[c.k,c.l,c.col]):[['sh','Shopee',C.shopee],['tt','TikTok','#5f6368'],['wbg','Scom','#1877f2']].filter(([k])=>PF.has(k.slice(0,2)))).map(([k,l,c])=>({label:l,data:top.map(o=>o[k]||0),backgroundColor:c,borderRadius:3})),{stacked:true});bc.options.scales.x.ticks.autoSkip=false;plot('br-top',bc)}
  const dlCol={k:'dl',l:'Δ kỳ trước',f:v=>v==null?'–':`<span class="${v>=0?'pos':'neg'}">${v>=0?'+':''}${pct(v)}</span>`,r:1};
  if(ids.size>=2){const tot={g:T};CMP.forEach(c=>tot[c.k]=B.reduce((a,o)=>a+(o[c.k]||0),0));
    h+=`<div class="cmp-legend">So sánh ${CMP.length} kênh: ${CMP.map(c=>`<span><i style="background:${c.col}"></i>${esc(c.full)}</span>`).join('')}<span class="cmp-note">ô càng đậm = càng gần kênh cao nhất của brand; <b>in đậm</b> = kênh cao nhất</span></div>`;
    h+=table('br-cmp','So sánh brand theo kênh',`${B.length} brand`,[{k:'name',l:'Brand'},{k:'g',l:'GMV',f:money,r:1},{k:'share',l:'Share',f:(v,o)=>shareCell(o.g,o,T),r:1},
      ...CMP.map(c=>({k:c.k,l:esc(c.l),f:heat(c),r:1})),dlCol],
      B,{limit:100,def:{k:'g',asc:false},total:tot})}
  else{if(CMP.length>=2)h+=`<div class="cmp-legend">${CMP.map(c=>`<span><i style="background:${c.col}"></i>${esc(c.full)}</span>`).join('')}<span class="cmp-note"><b>in đậm</b> = GMV cao nhất của brand</span></div>`;
    /* NMV Shopee (ước tính) = GMV seller từng tháng × (NMV ÷ đã đặt) Affiliate của brand trong tháng đó. Affiliate chỉ là một phần đơn
       (45–65 % GMV seller) và tính giá khác nên chỉ lấy tỷ lệ huỷ. Brand có < 5 tr Affiliate đã đặt trong tháng: tỷ lệ chung của tháng;
       tháng không có số đã đặt (trước 09/2026): tỷ lệ chung mọi tháng có số. */
    {const MR={};let ap=0,an=0;for(const x of D.sh.aff)if(x.pl!=null&&accOk(x,S.brAcc)){const m=x.d.slice(0,7),z=MR[m]=MR[m]||[0,0];z[0]+=x.pl;z[1]+=x.nmv;ap+=x.pl;an+=x.nmv}
      const r0=ap?an/ap:null;
      B.forEach(o=>{o.shnA=o.shn;if(catOn()||r0==null){o.shn=null;return}let n=0;for(const [m,g] of Object.entries(o.shm||{})){const z=(o.shcm||{})[m],y=MR[m];n+=g*Math.min(1,z&&z[0]>=5e6?z[1]/z[0]:y&&y[0]?y[1]/y[0]:r0)}o.shn=n})}
    /* NMV Scom = GMV × (1 − cancel trung bình của brand, sheet FB.JT); brand không có trong sheet: cancel trung bình mọi brand */
    if(D.web&&D.web.cancAvg!=null)B.forEach(o=>{if(!o.wbg)return;const r=D.web.canc[o.k];o.wbce=r==null;o.wb=o.wbg*(1-(r==null?D.web.cancAvg:r))});
    B.forEach(o=>{o.g=(PF.has('sh')?o.sh:0)+(PF.has('tt')?o.tt:0)+(PF.has('wb')?o.wbg:0);o.nt=(PF.has('sh')&&!catOn()?o.shn:0)+(PF.has('tt')?o.ttn:0)+(PF.has('wb')?o.wb:0)});
    /* cancel rate = 1 − NMV / GMV đã đặt (Shopee: Affiliate; TikTok: ước tính theo tỷ lệ huỷ của shop trong tháng; Scom: đơn huỷ) */
    const crt=(n,g)=>g?Math.max(0,1-n/g):null;
    const cAll=o=>{let n=0,g=0;if(PF.has('sh')&&o.shn!=null){n+=o.shn;g+=o.sh}if(PF.has('tt')){n+=o.ttn||0;g+=o.ttcg||0}if(PF.has('wb')){n+=o.wb||0;g+=o.wbg||0}return crt(n,g)};
    /* kỳ trước theo kênh cho cột Δ */
    const PV=Object.fromEntries(brandTable(pf,pt,PF,S.brAcc,pf>=D.web.min,ids).map(o=>[o.k,o]));
    B.forEach(o=>{const q=PV[o.k]||{};o.dsh=chg(o.sh,q.sh);o.dtt=chg(o.tt,q.tt);o.dwb=wcov?chg(o.wbg,(q.wbg||0)):null;o.ash=div(o.sh,o.sho);o.att=div(o.tt,o.tto);o.awb=div(o.wb,o.wbo);o.csh=o.shn==null?null:crt(o.shn,o.sh);o.ctt=crt(o.ttn,o.ttcg);o.cwb=crt(o.wb,o.wbg);o.cal=cAll(o)});
    /* chỉ số: mặc định 3 kênh = GMV, NMV; 1 kênh = tất cả */
    const mets=S.brMetS.size?BMET.map(x=>x[0]).filter(k=>S.brMetS.has(k)):PF.size>1?['gmv','nmv','cr']:BMET.map(x=>x[0]);
    const gk=['sh','tt','wbg'].filter(k=>PF.has(k.slice(0,2)));
    const dlf=v=>v==null?'–':`<span class="${v>=0?'pos':'neg'}">${v>=0?'+':''}${pct(v)}</span>`;
    const F={gmv:(v,o)=>!v?'–':(gk.length>1&&v===Math.max(...gk.map(k=>o[k]||0))?`<b>${money(v)}</b>`:money(v)),m:v=>v?money(v):'–',ord:v=>v?int(v):'–',dl:dlf,cr:(v,o)=>v==null?'–':`<span class="${v>=.2?'neg':''}"${o&&o.wbce&&o.cwb===v?' title="brand chưa có trong sheet cancel Scom: dùng trung bình mọi brand"':''}>${pct(v)}${o&&o.wbce&&o.cwb===v?'*':''}</span>`,na:()=>'<span class="heat-0">–</span>'};
    const FLD={sh:{gmv:'sh',nmv:catOn()?null:'shn',live:'shl',video:'shv',aff:catOn()?null:'sha',ord:'sho',aov:'ash',dl:'dsh',cr:catOn()?null:'csh'},tt:{gmv:'tt',nmv:'ttn',live:'ttl',video:'ttv',ord:'tto',aov:'att',dl:'dtt',cr:'ctt'},wb:{gmv:'wbg',nmv:'wb',ord:'wbo',aov:'awb',dl:'dwb',cr:'cwb'}};
    const BL=Object.fromEntries(BMET);
    const chCols=ch=>mets.filter(m=>m in FLD[ch]).map((m,i)=>{const fk=FLD[ch][m];return {k:fk||('x'+ch+m),l:BL[m],w:m==='gmv'?86:m==='nmv'?80:m==='cr'?84:m==='aff'?92:m==='ord'?70:76,r:1,cls:'pc-'+ch+(m==='gmv'?'':'n'),f:fk===''||fk===null?F.na:m==='gmv'?F.gmv:m==='ord'?F.ord:m==='dl'?F.dl:m==='cr'?F.cr:F.m}});
    const totCols=PF.size>1?[...(mets.includes('gmv')?[{k:'g',l:'GMV',w:84,f:v=>`<b>${money(v)}</b>`,r:1,cls:'pc-all tot'}]:[]),...(mets.includes('nmv')?[{k:'nt',l:'NMV',w:76,f:F.m,r:1,cls:'pc-alln tot'}]:[]),{k:'cal',l:'Cancel %',w:76,f:F.cr,r:1,cls:'pc-alln tot'},...(mets.includes('dl')?[{k:'dl',l:'Δ',w:60,f:dlf,r:1,cls:'pc-alln tot'}]:[])]:[];
    const CHS=['sh','tt','wb'].filter(k=>PF.has(k)),cc=Object.fromEntries(CHS.map(k=>[k,chCols(k)])),pl={sh:'Shopee',tt:'TikTok',wb:'Scom'};
    const tot={g:B.reduce((a,o)=>a+o.g,0),nt:B.reduce((a,o)=>a+o.nt,0)};['sh','shn','shl','shv','sha','sho','tt','ttn','ttl','ttv','tto','wb','wbg','wbo','shcp','shcn','ttcg'].forEach(k=>tot[k]=B.reduce((a,o)=>a+(o[k]||0),0));tot.csh=crt(tot.shn,tot.sh);tot.ctt=crt(tot.ttn,tot.ttcg);tot.cwb=crt(tot.wb,tot.wbg);tot.cal=cAll(tot);tot.ash=div(tot.sh,tot.sho);tot.att=div(tot.tt,tot.tto);tot.awb=div(tot.wb,tot.wbo);
    h+=table('br-all',PF.size>1?'So sánh brand theo kênh':'Brand · '+pl[CHS[0]],`${B.length} brand`,[{k:'name',l:'Brand',cls:'bn',w:148},...totCols,...CHS.flatMap(k=>cc[k])],
      B,{limit:100,def:{k:PF.size>1?'g':FLD[CHS[0]].gmv,asc:false},groups:[{l:'',span:1},...(totCols.length?[{l:'Tổng brand',span:totCols.length,cls:'pc-all tot'}]:[]),...CHS.filter(k=>cc[k].length).map(k=>({l:pl[k],span:cc[k].length,cls:'pc-'+k}))],total:tot});}
  return h+`<div class="info">Shopee = GMV Buyer (tiền khách thực trả, ước tính = GMV Seller Creator Center × tỷ lệ tiền trả Affiliate của SKU) theo SKU (Live + Video); cột SP Aff đã đặt = GMV đơn Affiliate từ live + video theo ngày đặt (có từ 10/2026, không cộng vào GMV). TikTok = GMV sản phẩm do creator mang lại (Partner Center, Live/Video trực tiếp là phần GMV ghi nhận ngay trong live / video). Scom = GMV sản phẩm đơn Haravan kênh web (Hannaholala.com), đã trừ đơn huỷ, có từ ${fdy(D.web.min)}. NMV Shopee = Affiliate NMV của brand (đã trừ huỷ, mọi đơn qua link của kênh, có thể cao hơn GMV Creator Center). NMV TikTok = GMV sản phẩm × tỷ lệ NMV/GMV của shop bán trong tháng (báo cáo PFM TikTok theo shop, có tới ${D.ttp.nmMax?D.ttp.nmMax.slice(5)+'/'+D.ttp.nmMax.slice(0,4):'–'}; shop không có trong báo cáo dùng tỷ lệ chung của tháng; tháng sau đó chưa có NMV). Scom: báo cáo Haravan đã bỏ đơn huỷ nên NMV = Doanh thu; GMV Scom = NMV + giá trị đơn huỷ (chỉ có ở các ngày lấy từ sheet cũ). Chỉ số (thêm cột): mặc định 3 kênh hiện GMV, NMV; chọn 1 kênh hiện tất cả. Đơn Shopee = đơn live (Creator Center), Đơn TikTok = đơn sản phẩm, Đơn Scom = số đơn có sản phẩm của brand (một đơn nhiều brand được đếm ở mỗi brand); AOV = GMV ÷ Đơn (Scom: NMV ÷ Đơn). Tên brand được gộp giữa các kênh theo chữ cái (bỏ dấu, bỏ "THE"). So với ${fd(pf)} – ${fd(pt)}.</div>`}

/* ---------- CRM Brand (mini): mỗi brand là một khách hàng ----------
   Mốc = ngày mới nhất mà cả Shopee, TikTok và Scom đều có số. GMV = Shopee GMV seller (đơn đã đặt) + TikTok GMV + Scom GMV (gồm đơn huỷ).
   Kỳ chọn = bộ chọn thời gian trên cùng (cắt tới mốc), so với kỳ trước cùng độ dài: GMV, hạng, sản phẩm, category, tỷ trọng kênh, tỷ lệ huỷ.
   Trạng thái luôn tính tại mốc: Mới = đơn đầu tiên trong 60 ngày; Đã rời = không bán 90 ngày; Ngủ đông = không bán 30 ngày;
   Đang giảm = 30 ngày gần nhất hoặc kỳ chọn kém mặt bằng chung (toàn bộ brand) trên 30 %; còn lại Đang chạy.
   Hạng A / B / C theo GMV kỳ chọn (Pareto: A = nhóm brand tạo 80 % GMV, B = 15 % tiếp theo, C = phần còn lại).
   Sức khoẻ 0–100: gần đây (30) + đều đặn trong kỳ (25) + tăng trưởng so với mặt bằng chung (25) + số kênh (10) + tỷ lệ huỷ (10). */
const CRM_ST=[['new','Mới','#34a853'],['active','Đang chạy','#1a73e8'],['risk','Đang giảm','#f29900'],['dormant','Ngủ đông','#80868b'],['churn','Đã rời','#d93025']];
const CRM_STN=Object.fromEntries(CRM_ST.map(([k,l,c])=>[k,{l,c}]));
const CRM_PF={sh:['Shopee',C.shopee],tt:['TikTok','#5f6368'],wb:['Scom','#1877f2']};
const NOCAT='Chưa có category';
let CRM=null,CRMsig='';
function crmData(){
  const PF=S.crmPf.size?S.crmPf:new Set(['sh','tt','wb']);
  const ref=[D.sh.max,D.ttp.max,D.web.max].filter(Boolean).sort()[0];
  const T_=S.t<ref?S.t:ref,F_=S.f>T_?T_:S.f,[pF,pT]=prevRange(F_,T_),nDays=Math.round((dt(T_)-dt(F_))/864e5)+1;
  const sig=[ST.sh,ST.ttp,ST.web,ST.cat,[...PF].join(),[...S.brands].join(),S.c1,S.c2,S.c3,F_,T_].join('|');if(CRM&&sig===CRMsig)return CRM;CRMsig=sig;
  const months=[];{let m=ref.slice(0,7);for(let i=0;i<12;i++){months.unshift(m);m=addD(m+'-01',-1).slice(0,7)}}
  const from=months[0]+'-01',d30=addD(ref,-29),p30=addD(ref,-59),d60=addD(ref,-59),lo=pF<p30?pF:p30;
  const X=new Set(['Chưa xác định','Khác','Chưa phân bổ brand'].map(bk));
  const M=new Map(),PFIRST={};
  const add=(r,pf,g)=>{if(!g||r.d>ref||X.has(r.k)||!brOk(r))return;if(r.id){const key=pf+'|'+r.id;if(!PFIRST[key]||r.d<PFIRST[key])PFIRST[key]=r.d}
    let o=M.get(r.k);if(!o){o={k:r.k,nm:{},m:{},cc:{sh:0,tt:0,wb:0},g30:0,gp30:0,gC:0,gP:0,g12:0,first:r.d,last:r.d,days:new Set(),cp:0,cn:0,tg:0,tn:0,sp:{}};M.set(r.k,o)}
    o.nm[r.b]=(o.nm[r.b]||0)+g;if(r.d<o.first)o.first=r.d;if(r.d>o.last)o.last=r.d;
    if(r.d>=from){const z=o.m[r.d.slice(0,7)]=o.m[r.d.slice(0,7)]||{sh:0,tt:0,wb:0};z[pf]+=g;o.g12+=g}
    if(r.d>=d30)o.g30+=g;else if(r.d>=p30)o.gp30+=g;
    const cur=r.d>=F_&&r.d<=T_,prv=r.d>=pF&&r.d<=pT;
    if(cur){o.gC+=g;o.cc[pf]+=g;o.days.add(r.d);if(pf==='tt'&&r.n!=null){o.tg+=g;o.tn+=r.n}}else if(prv)o.gP+=g;
    if(r.id&&r.d>=lo){const key=pf+'|'+r.id,q=o.sp[key]=o.sp[key]||{pf,id:r.id,g30:0,gp30:0,gC:0,gP:0,last:r.d};if(r.d>q.last)q.last=r.d;
      if(r.d>=d30)q.g30+=g;else if(r.d>=p30)q.gp30+=g;if(cur)q.gC+=g;else if(prv)q.gP+=g}};
  if(PF.has('sh'))for(const r of D.sh.rows)add(r,'sh',r.gl+r.gv);
  if(PF.has('tt'))for(const r of D.ttp.rows)add(r,'tt',r.g);
  if(PF.has('wb'))for(const r of D.web.sku)if(r.ch==='web')add(r,'wb',r.g+r.cg);
  /* tỷ lệ huỷ kỳ chọn: Shopee Affiliate (đã đặt vs NMV), TikTok NMV ước tính theo shop, Scom cancel trung bình brand (sheet FB.JT) */
  let ap=0,an=0;if(PF.has('sh'))for(const x of D.sh.aff)if(x.pl!=null&&x.d>=F_&&x.d<=T_){ap+=x.pl;an+=x.nmv;const o=M.get(x.k);if(o){o.cp+=x.pl;o.cn+=x.nmv}}
  const shR=ap?1-an/ap:null,B=[...M.values()].filter(o=>o.g12>0||o.gC>0);
  const k30=(B.reduce((a,o)=>a+o.gp30,0)?B.reduce((a,o)=>a+o.g30,0)/B.reduce((a,o)=>a+o.gp30,0):1),kP=(B.reduce((a,o)=>a+o.gP,0)?B.reduce((a,o)=>a+o.gC,0)/B.reduce((a,o)=>a+o.gP,0):1);
  const pName=(pf,id)=>pf==='sh'?cleanTitle((D.sh.items[id]||{}).title||id):pf==='tt'?((D.ttp.P[id]||{}).name||id):(D.web.items[id]||id);
  const cl=x=>Math.max(0,Math.min(1,x));
  B.forEach(o=>{o.name=BNAME[o.k]||Object.entries(o.nm).sort((a,b)=>b[1]-a[1])[0][0];
    /* sản phẩm + category (3 cấp) */
    const L=Object.values(o.sp).filter(q=>q.gC||q.gP||q.g30||q.gp30);o.cat={1:{},2:{},3:{}};let ce=0;
    L.forEach(q=>{q.first=PFIRST[q.pf+'|'+q.id];q.since=Math.round((dt(ref)-dt(q.last))/864e5);
      q.pst=q.since>=30?'stop':q.first>=d60?'new':(q.gp30>0&&q.g30<.7*k30*q.gp30)?'risk':'active';q.dC=chg(q.gC,q.gP);q.d30=chg(q.g30,q.gp30);
      const c=D.cat?catOf({pf:q.pf,id:q.id}):null;q.c=[c&&c[0]||NOCAT,c&&c[1]||'–',c&&c[2]||'–'];q.est=!!(c&&c[3]);if(q.est)ce+=q.gC;
      [1,2,3].forEach(l=>{const key=q.c.slice(0,l).join(' › '),z=o.cat[l][key]=o.cat[l][key]||{key,c:q.c.slice(0,l),gC:0,gP:0,n:0,est:0};z.gC+=q.gC;z.gP+=q.gP;if(q.gC)z.n++;if(q.est)z.est+=q.gC})});
    o.L=L;o.np=L.filter(q=>q.gC>0).length;o.np30=L.filter(q=>q.g30>0).length;o.catEst=div(ce,o.gC);
    const top=L.filter(q=>q.gC>0).sort((a,b)=>b.gC-a.gC);o.hero=top[0]?{name:pName(top[0].pf,top[0].id),s:div(top[0].gC,o.gC)}:null;o.heroN=o.hero?o.hero.name:'';
    o.top3=o.gC?top.slice(0,3).reduce((a,q)=>a+q.gC,0)/o.gC:null;
    const rs=o.cp>=5e6?1-o.cn/o.cp:shR,rt=o.tg?1-o.tn/o.tg:null,rw=D.web.canc&&o.k in D.web.canc?D.web.canc[o.k]:D.web.cancAvg;let w=0,s=0;
    [['sh',rs],['tt',rt],['wb',rw]].forEach(([p,r])=>{if(r!=null&&o.cc[p]){w+=o.cc[p];s+=o.cc[p]*Math.max(0,r)}});o.canc=w?s/w:null;
    o.since=Math.round((dt(ref)-dt(o.last))/864e5);o.nch=['sh','tt','wb'].filter(p=>o.cc[p]>0).length;o.nd=o.days.size;
    o.r30=o.gp30?o.g30/o.gp30/k30-1:null;o.rel=o.gP?o.gC/o.gP/kP-1:null;o.dP=chg(o.gC,o.gP);o.d30=chg(o.g30,o.gp30);
    o.st=o.since>90?'churn':o.since>=30?'dormant':o.first>=d60?'new':((o.r30!=null&&o.r30<-.3)||(o.rel!=null&&o.rel<-.3))?'risk':'active';
    o.hp=Math.round(30*cl(1-o.since/90)+25*cl(o.nd/Math.max(1,nDays/3))+25*(o.gP?cl((o.gC/o.gP/kP-.5)/.7):o.gC?.6:0)+10*o.nch/3+10*(o.canc==null?.5:cl((.4-o.canc)/.3)))});
  const act=B.filter(o=>o.gC>0).sort((a,b)=>b.gC-a.gC),TC=act.reduce((a,o)=>a+o.gC,0);let cum=0;
  act.forEach(o=>{cum+=o.gC;o.tier=cum-o.gC<.8*TC?'A':cum-o.gC<.95*TC?'B':'C'});B.forEach(o=>{if(!o.tier)o.tier='–'});
  const g12rank=new Map(B.filter(o=>o.g12>0).sort((a,b)=>b.g12-a.g12).map((o,i)=>[o.k,i]));
  B.forEach(o=>{const big=g12rank.get(o.k)<50;
    o.todo=o.st==='risk'?(o.tier==='A'?'Gọi brand ngay: GMV giảm mạnh, đề xuất deal / phiên bù':'Hỏi lý do giảm, đề xuất deal')
      :o.st==='dormant'?(big?'Lên lịch live / deal lại trong tháng':'Nhắc lịch, gửi đề xuất slot')
      :o.st==='churn'?(big?'Win-back: brand lớn đã ngừng, cần gặp lại':'Lưu trữ / chăm sóc định kỳ')
      :o.st==='new'?'Onboard: đẩy 2–3 phiên đầu, chốt deal dài hạn'
      :o.canc!=null&&o.canc>=.25?'Tỷ lệ huỷ cao: rà giá / tồn kho với brand'
      :o.nch===1&&o.tier!=='C'?'Mở thêm kênh (đang chỉ bán 1 kênh)'
      :o.top3!=null&&o.top3>=.8&&o.np>=5&&o.tier!=='C'?'Phụ thuộc vài SP chủ lực: đề xuất brand mở thêm SKU / combo'
      :o.tier==='A'?'Giữ nhịp, đề xuất mega / độc quyền':'Duy trì'});
  CRM={ref,months,B,TC,F_,T_,pF,pT,d30,nDays,k30,kP,pName};return CRM}
const crmSpark=(o,months)=>{const v=months.map(m=>{const z=o.m[m];return z?z.sh+z.tt+z.wb:0}),mx=Math.max(...v)||1,w=6,gap=1;
  return `<svg class="spark" viewBox="0 0 ${months.length*(w+gap)} 22" width="${months.length*(w+gap)}" height="22" aria-hidden="true">${v.map((x,i)=>`<rect x="${i*(w+gap)}" y="${22-Math.max(x?1.5:0,20*x/mx)}" width="${w}" height="${Math.max(x?1.5:0,20*x/mx)}" rx="1"/>`).join('')}</svg>`};
const crmBadge=k=>`<span class="crm-st" style="--c:${CRM_STN[k].c}">${CRM_STN[k].l}</span>`;
const crmTier=t=>`<span class="crm-tier crm-t${t==='–'?'0':t}">${t}</span>`;
const crmHp=v=>`<span class="crm-hp" title="${v}/100"><i style="width:${Math.round(v*.48)}px;background:${v>=70?'#34a853':v>=45?'#f29900':'#d93025'}"></i><b>${v}</b></span>`;
const crmD=v=>v==null?'–':v>9.99?'<span class="pos">>+999%</span>':`<span class="${v>=0?'pos':'neg'}">${v>=0?'+':''}${pct(v)}</span>`;
const crmBar=v=>`<span class="crm-bar"><i style="width:${Math.round(60*Math.min(1,v||0))}px"></i>${pct(v)}</span>`;
/* chỉ số cho bubble chart: [nhãn, định dạng, kiểu trục] */
const CRM_MET={gC:['GMV kỳ chọn',money,'log'],gP:['GMV kỳ trước',money,'log'],dP:['Δ GMV vs kỳ trước',pct,'pct'],rel:['Δ vs mặt bằng chung',pct,'pct'],g30:['GMV 30 ngày',money,'log'],r30:['Δ 30 ngày vs mặt bằng chung',pct,'pct'],
  g12:['GMV 12 tháng',money,'log'],hp:['Sức khoẻ (0–100)',v=>int(v),'lin'],canc:['Tỷ lệ huỷ',pct,'lin'],np:['SP có đơn (kỳ chọn)',int,'lin'],nd:['Ngày có đơn (kỳ chọn)',int,'lin'],top3:['Top 3 SP chiếm',pct,'lin'],nch:['Số kênh',int,'lin'],since:['Số ngày từ lần bán cuối',int,'lin']};
function vCrm(){
  let h=secHead('🤝 CRM Brand — mỗi brand là một khách hàng');
  h+=`<div class="filter-bar">${multiPick('crmPf','Kênh',[['sh','Shopee'],['tt','TikTok'],['wb','Scom (Hannaholala.com)']],'Shopee + TikTok + Scom')}${sel('crmTier','Hạng',S.crmTier,[['all','Tất cả hạng'],['A','A (80 % GMV)'],['B','B'],['C','C'],['–','Không bán trong kỳ']])}${sel('crmCL','Cấp category',S.crmCL,[['1','Cate 1'],['2','Cate 2'],['3','Cate 3']])}</div>`;
  if(!ready('sh','ttp','web'))return h+waitBox('sh','ttp','web');
  const {ref,months,B:ALL,TC,F_,T_,pF,pT,d30,k30,kP,pName}=crmData(),CL=+S.crmCL||1;
  const B=S.crmTier==='all'?ALL:ALL.filter(o=>o.tier===S.crmTier),PL=`kỳ chọn ${fd(F_)}–${fd(T_)}`;
  h+=`<div class="info-note">Kỳ chọn <b>${fdy(F_)} – ${fdy(T_)}</b> (theo bộ chọn thời gian, cắt tới <b>${fdy(ref)}</b> là ngày mới nhất cả 3 kênh có số), so với kỳ trước ${fd(pF)}–${fd(pT)}. GMV, hạng, sản phẩm, category, kênh, tỷ lệ huỷ tính theo kỳ chọn.
    Trạng thái luôn tính tại ${fd(ref)}: Mới = đơn đầu trong 60 ngày, Ngủ đông = 30–90 ngày không bán, Đã rời = trên 90 ngày; Đang giảm = 30 ngày gần nhất (${fd(d30)}–${fd(ref)}) hoặc kỳ chọn kém mặt bằng chung trên 30 % (mặt bằng chung: 30 ngày ${crmD(k30-1)}, kỳ chọn ${crmD(kP-1)}).${S.crmTier!=='all'?` Đang lọc hạng <b>${esc(S.crmTier)}</b>.`:''}</div>`;
  const cnt=k=>B.filter(o=>o.st===k).length,sumG=f=>B.filter(f).reduce((a,o)=>a+o.gC,0),A=ALL.filter(o=>o.tier==='A');
  h+=`<div class="kpi-grid">${kpi('Brand có doanh số',int(B.filter(o=>o.gC>0).length),'',null,`${PL} · ${int(B.filter(o=>o.g30>0).length)} brand trong 30 ngày`)}
    ${kpi('GMV kỳ chọn',money(sumG(()=>true)),'',delta(chg(sumG(()=>true),B.reduce((a,o)=>a+o.gP,0))))}
    ${kpi('Hạng A',int(A.length)+' brand','',null,`${pct(div(A.reduce((a,o)=>a+o.gC,0),TC))} GMV kỳ chọn`)}
    ${CRM_ST.map(([k,l])=>kpi(l,int(cnt(k)),'',null,k==='risk'?`GMV kỳ trước ${money(B.filter(o=>o.st===k).reduce((a,o)=>a+o.gP,0))}`:k==='dormant'?'30–90 ngày không bán':k==='churn'?'có bán trong 12 tháng, không bán 90 ngày':k==='new'?'đơn đầu tiên trong 60 ngày':`${money(sumG(o=>o.st===k))} GMV kỳ chọn`)).join('')}</div>`;
  /* việc cần làm */
  const lst=(title,sub,arr,val)=>`<div class="crm-list"><h3>${title}</h3><p class="sub">${sub}</p>${arr.length?arr.map(o=>`<a href="#crm" class="crm-li" data-crm="${esc(o.k)}"><span>${crmTier(o.tier)}${esc(o.name)}</span><span>${val(o)}</span></a>`).join(''):'<p class="sub">Không có brand nào.</p>'}</div>`;
  h+=`<div class="crm-lists">${lst('⚠️ Cần chăm sóc ngay','Kém mặt bằng chung, xếp theo GMV kỳ trước',B.filter(o=>o.st==='risk').sort((a,b)=>b.gP-a.gP).slice(0,8),o=>`<span class="neg">${pct(Math.min(o.r30??0,o.rel??0))}</span> <small class="muted">vs chung</small>`)}
    ${lst('💤 Win-back','Ngủ đông / đã rời, xếp theo GMV 12 tháng',B.filter(o=>o.st==='dormant'||o.st==='churn').sort((a,b)=>b.g12-a.g12).slice(0,8),o=>`${money(o.g12)} · ${o.since} ngày`)}
    ${lst('🌱 Brand mới','Đơn đầu tiên trong 60 ngày, xếp theo GMV 30 ngày',B.filter(o=>o.st==='new').sort((a,b)=>b.g30-a.g30).slice(0,8),o=>money(o.g30))}</div>`;
  /* bubble chart: chọn chỉ số trục X, Y, kích thước */
  {const MO=Object.entries(CRM_MET).map(([k,[l]])=>[k,l]),xk=S.crmX,yk=S.crmY,rk=S.crmR,N=+S.crmN||60;
    const pool=B.filter(o=>o.gC>0||o.g12>0).sort((a,b)=>(b.gC-a.gC)||(b.g12-a.g12)).slice(0,N).filter(o=>[xk,yk,rk].every(k=>o[k]!=null&&isFinite(o[k])));
    h+=`<div class="chart-card crm-bub"><div class="crm-bh"><div><h3>Bản đồ brand</h3><p class="sub">${pool.length} brand (top ${N} theo GMV ${PL}) · màu = trạng thái · bấm vào bóng để mở chi tiết brand</p></div>
      <div class="crm-bsel">${sel('crmX','Trục X',xk,MO)}${sel('crmY','Trục Y',yk,MO)}${sel('crmR','Kích thước bóng',rk,MO)}${sel('crmN','Số brand',String(N),[['30','Top 30'],['60','Top 60'],['100','Top 100'],['200','Top 200']])}</div></div>
      <div class="chart-box crm-bbox"><canvas id="crm-bub"></canvas></div></div>`;
    const ax=k=>{const [l,f,t]=CRM_MET[k],vals=pool.map(o=>o[k]),pos=vals.filter(v=>v>0);
      return t==='log'&&pos.length?{type:'logarithmic',title:{display:true,text:l},ticks:{callback:v=>{const p=Math.log10(v);return Math.abs(p-Math.round(p))<1e-6?money(v):''}},grid:{color:'#f1f3f4'}}
        :{type:'linear',title:{display:true,text:l},ticks:{callback:v=>t==='pct'||CRM_MET[k][1]===pct?pct(v):f(v)},grid:{color:'#f1f3f4'}}};
    const cv=(k,v)=>CRM_MET[k][2]==='log'?Math.max(v,1e5):CRM_MET[k][2]==='pct'?Math.max(-1,Math.min(3,v)):v;
    const rv=pool.map(o=>o[rk]),rmin=Math.min(...rv),rmax=Math.max(...rv),rad=v=>rmax>rmin?5+23*Math.sqrt((v-rmin)/(rmax-rmin)):10;
    const ds=CRM_ST.map(([s,l,c])=>({label:l,data:pool.filter(o=>o.st===s).map(o=>({x:cv(xk,o[xk]),y:cv(yk,o[yk]),r:rad(o[rk]),o})),backgroundColor:c+'99',borderColor:c,borderWidth:1})).filter(d=>d.data.length);
    plot('crm-bub',{type:'bubble',data:{datasets:ds},options:{responsive:true,maintainAspectRatio:false,animation:false,
      scales:{x:ax(xk),y:ax(yk)},plugins:{legend:{position:'bottom'},tooltip:{callbacks:{label:c=>{const o=c.raw.o;return [`${o.name} · hạng ${o.tier} · ${CRM_STN[o.st].l}`,`${CRM_MET[xk][0]}: ${CRM_MET[xk][1](o[xk])}`,`${CRM_MET[yk][0]}: ${CRM_MET[yk][1](o[yk])}`,`${CRM_MET[rk][0]}: ${CRM_MET[rk][1](o[rk])}`]}}}},
      onClick:(e,els,ch)=>{if(!els.length)return;const p=ch.data.datasets[els[0].datasetIndex].data[els[0].index];S.crmSel=p.o.k;render();const d=document.getElementById('crmDetail');if(d)d.scrollIntoView({behavior:'smooth',block:'start'})},
      onHover:(e,els)=>{e.native&&(e.native.target.style.cursor=els.length?'pointer':'default')}}})}
  /* chi tiết brand */
  const sel_=S.crmSel&&ALL.find(o=>o.k===S.crmSel);
  if(sel_){const o=sel_,ch=['sh','tt','wb'].filter(p=>o.cc[p]);
    h+=`<div class="crm-detail" id="crmDetail"><div class="crm-dh"><h2>${esc(o.name)} ${crmTier(o.tier)} ${crmBadge(o.st)}</h2><button class="tbtn" data-crm="">✕ Đóng</button></div>
      <div class="kpi-grid">${kpi('GMV kỳ chọn',money(o.gC),'',delta(o.dP),PL)}${kpi('GMV 30 ngày',money(o.g30),'',delta(o.d30))}${kpi('GMV 12 tháng',money(o.g12))}${kpi('Sức khoẻ',o.hp+'/100','',null,`${o.nd} ngày có đơn trong kỳ · ${o.nch} kênh`)}${kpi('Tỷ lệ huỷ kỳ chọn',pct(o.canc))}${kpi('Lần bán gần nhất',fdy(o.last),'',null,`${o.since?o.since+' ngày trước mốc':'có đơn tới mốc'} · đơn đầu ${fdy(o.first)}`)}</div>
      <div class="crm-todo">👉 ${esc(o.todo)}</div>
      <div class="chart-grid wide">${chartCard('crm-m','GMV 12 tháng','theo kênh (cột chồng)',true)}<div class="chart-card"><h3>Kênh</h3><p class="sub">tỷ trọng GMV ${PL}</p>${ch.map(p=>`<div class="crm-mix"><span>${CRM_PF[p][0]}</span><i style="width:${Math.round(100*o.cc[p]/o.gC)}%;background:${CRM_PF[p][1]}"></i><b>${pct(o.cc[p]/o.gC)}</b><small>${money(o.cc[p])}</small></div>`).join('')||'<p class="sub">Không bán trong kỳ chọn.</p>'}</div></div>`;
    plot('crm-m',barCfg(months.map(m=>'T'+(+m.slice(5))+'/'+m.slice(2,4)),['sh','tt','wb'].filter(p=>months.some(m=>o.m[m]&&o.m[m][p])).map(p=>({label:CRM_PF[p][0],data:months.map(m=>o.m[m]?o.m[m][p]:0),backgroundColor:CRM_PF[p][1],borderRadius:2}))));
    const PST={new:['SP mới','#34a853'],active:['Đang bán','#1a73e8'],risk:['Đang giảm','#f29900'],stop:['Ngừng 30 ngày','#80868b']};
    const SP=o.L.filter(q=>q.gC||q.gP).map(q=>({...q,name:pName(q.pf,q.id),c1:q.c[0],c2:q.c[1],c3:q.c[2]+(q.est?' *':''),so:{risk:4,new:3,active:2,stop:1}[q.pst],s:div(q.gC,o.gC)}));
    const ps=k=>SP.filter(q=>q.pst===k).length;
    h+=`<div class="kpi-grid">${kpi('SP có đơn',int(o.np),'',null,`${PL} · ${int(o.np30)} SP trong 30 ngày`)}${kpi('SP mới',int(ps('new')),'',null,'đơn đầu tiên trong 60 ngày')}${kpi('SP đang giảm',int(ps('risk')),'',null,'30 ngày kém mặt bằng chung >30 %')}${kpi('SP ngừng bán',int(ps('stop')),'',null,'30 ngày nay không bán')}${kpi('Top 3 SP chiếm',pct(o.top3),'',null,o.hero?'SP chủ lực: '+esc(o.hero.name.slice(0,40)):'')}</div>`;
    const CT=Object.values(o.cat[CL]).filter(z=>z.gC||z.gP).map(z=>({...z,c1:z.c[0],c2:z.c[1]||'',c3:z.c[2]||'',s:div(z.gC,o.gC),dC:chg(z.gC,z.gP),es:div(z.est,z.gC)}));
    h+=table('crm-cat','Category của brand',`GMV ${PL} theo cate ${CL}${o.catEst?' · '+pct(o.catEst)+' GMV có category ước tính (TikTok / Scom, *)':''}`,[{k:'c1',l:'Cate 1'},...(CL>=2?[{k:'c2',l:'Cate 2'}]:[]),...(CL>=3?[{k:'c3',l:'Cate 3'}]:[]),{k:'n',l:'SP có đơn',f:int,r:1},{k:'gC',l:'GMV kỳ chọn',f:v=>v?money(v):'–',r:1},{k:'dC',l:'Δ vs kỳ trước',f:crmD,r:1},{k:'s',l:'Tỷ trọng',f:crmBar,r:1},{k:'es',l:'Ước tính',f:v=>v?pct(v):'–',r:1}],CT,{limit:30,def:{k:'gC',asc:false}});
    h+=table('crm-sp','Sản phẩm của brand',`${SP.length} SP có bán trong kỳ chọn hoặc kỳ trước`,[{k:'name',l:'Sản phẩm'},{k:'pf',l:'Kênh',f:v=>`<span class="crm-pf" style="--c:${CRM_PF[v][1]}">${CRM_PF[v][0]}</span>`},{k:'c1',l:'Cate 1'},{k:'c2',l:'Cate 2'},{k:'c3',l:'Cate 3'},
      {k:'so',l:'Trạng thái',f:(v,x)=>`<span class="crm-st" style="--c:${PST[x.pst][1]}">${PST[x.pst][0]}</span>`},{k:'gC',l:'GMV kỳ chọn',f:v=>v?money(v):'–',r:1},{k:'dC',l:'Δ vs kỳ trước',f:crmD,r:1},
      {k:'g30',l:'GMV 30 ngày',f:v=>v?money(v):'–',r:1},{k:'d30',l:'Δ 30',f:crmD,r:1},{k:'s',l:'Tỷ trọng',f:v=>pct(v),r:1},{k:'since',l:'Lần bán cuối',f:(v,x)=>v?`${fd(x.last)} <small class="muted">${v} ngày</small>`:fd(x.last),r:1}],SP,{limit:50,def:{k:'gC',asc:false}})+'</div>'}
  /* category theo cấp đã chọn */
  {const CA={};B.forEach(o=>Object.values(o.cat[CL]).forEach(z=>{if(z.c[0]===NOCAT)return;const a=CA[z.key]=CA[z.key]||{key:z.key,c:z.c,gC:0,gP:0,br:new Set(),risk:new Set(),lost:new Set()};a.gC+=z.gC;a.gP+=z.gP;if(z.gC)a.br.add(o.k);if(o.st==='risk'&&z.gC)a.risk.add(o.k);if((o.st==='dormant'||o.st==='churn')&&z.gP)a.lost.add(o.k)}));
   const TB=B.reduce((a,o)=>a+o.gC,0),CR=Object.values(CA).filter(a=>a.gC||a.gP).map(a=>({...a,c1:a.c[0],c2:a.c[1]||'',c3:a.c[2]||'',nb:a.br.size,nr:a.risk.size,nl:a.lost.size,s:div(a.gC,TB),dC:chg(a.gC,a.gP)}));
   h+=table('crm-c1',`Category (cate ${CL})`,`GMV ${PL} · ${ST.cat==='ok'?'TikTok / Scom ước tính theo SP Shopee cùng brand':'đang tải category…'}`,[{k:'c1',l:'Cate 1'},...(CL>=2?[{k:'c2',l:'Cate 2'}]:[]),...(CL>=3?[{k:'c3',l:'Cate 3'}]:[]),{k:'nb',l:'Brand có đơn',f:int,r:1},{k:'gC',l:'GMV kỳ chọn',f:v=>v?money(v):'–',r:1},{k:'dC',l:'Δ vs kỳ trước',f:crmD,r:1},{k:'s',l:'Tỷ trọng',f:crmBar,r:1},{k:'nr',l:'Brand đang giảm',f:v=>v?`<span class="neg">${v}</span>`:'–',r:1},{k:'nl',l:'Brand ngủ đông / rời (có bán kỳ trước)',f:v=>v?int(v):'–',r:1}],CR,{limit:CL===1?20:40,def:{k:'gC',asc:false}})}
  /* bảng khách hàng */
  const ST_=S.crmSt;
  h+=`<div class="crm-chips">${[['','Tất cả',B.length],...CRM_ST.map(([k,l])=>[k,l,cnt(k)])].map(([k,l,n])=>`<button class="crm-chip ${ST_===k?'on':''}" data-crst="${k}"${k?` style="--c:${CRM_STN[k].c}"`:''}>${l} <b>${int(n)}</b></button>`).join('')}</div>`;
  const R=B.filter(o=>!ST_||o.st===ST_);
  const tOrd={A:3,B:2,C:1,'–':0},sOrd={risk:5,new:4,active:3,dormant:2,churn:1};
  R.forEach(o=>{o.to=tOrd[o.tier];o.so=sOrd[o.st];o.chs=o.nch;const tc=Object.values(o.cat[CL]).filter(z=>z.gC>0&&z.c[0]!==NOCAT).sort((a,b)=>b.gC-a.gC)[0];o.catTop=tc?{l:tc.c[tc.c.length-1],full:tc.key,s:div(tc.gC,o.gC)}:null;o.catK=o.catTop?o.catTop.l:''});
  h+=table('crm-all','Danh sách brand',`${R.length} brand`,[
    {k:'name',l:'Brand',cls:'bn',f:(v,o)=>`<a href="#crm" class="crm-a" data-crm="${esc(o.k)}">${esc(v)}</a>`},
    {k:'to',l:'Hạng',f:(v,o)=>crmTier(o.tier)},{k:'so',l:'Trạng thái',f:(v,o)=>crmBadge(o.st)},{k:'hp',l:'Sức khoẻ',f:crmHp},
    {k:'gC',l:'GMV kỳ chọn',f:v=>v?money(v):'–',r:1},{k:'dP',l:'Δ vs kỳ trước',f:crmD,r:1},
    {k:'g30',l:'GMV 30 ngày',f:v=>v?money(v):'–',r:1},{k:'d30',l:'Δ 30',f:crmD,r:1},
    {k:'since',l:'Lần bán cuối',f:(v,o)=>v?`${fd(o.last)} <small class="muted">${v} ngày</small>`:fd(o.last),r:1},{k:'nd',l:'Ngày có đơn',f:int,r:1},{k:'np',l:'SP có đơn',f:int,r:1},
    {k:'catK',l:`Category chính (cate ${CL})`,cls:'crm-hero',f:(v,o)=>o.catTop?`<span title="${esc(o.catTop.full)}">${esc(o.catTop.l)}</span> <small class="muted">${pct(o.catTop.s)}</small>`:'–'},
    {k:'heroN',l:'SP chủ lực',cls:'crm-hero',f:(v,o)=>o.hero?`<span title="${esc(o.hero.name)}">${esc(o.hero.name)}</span> <small class="muted">${pct(o.hero.s)}</small>`:'–'},
    {k:'chs',l:'Kênh',cls:'crm-ch',f:(v,o)=>['sh','tt','wb'].filter(p=>o.cc[p]).map(p=>`<span class="crm-pf" style="--c:${CRM_PF[p][1]}" title="${CRM_PF[p][0]}">${{sh:'SP',tt:'TT',wb:'SC'}[p]}</span>`).join('')||'–'},
    {k:'canc',l:'Huỷ %',f:v=>v==null?'–':`<span class="${v>=.25?'neg':''}">${pct(v)}</span>`,r:1},
    {k:'g12',l:'12 tháng',f:(v,o)=>crmSpark(o,months),r:1},{k:'todo',l:'Gợi ý',cls:'crm-tc'}],R,{limit:150,def:{k:'gC',asc:false}});
  return h}
function vProduct(){const [f,t]=[S.f,S.t];
  let h=secHead('📦 By Product — top sản phẩm')+`<div class="filter-bar">${sel('pdPf','Nền tảng',S.pdPf,[['all','Shopee + TikTok + Website'],['sh','Shopee'],['tt','TikTok'],['wb','Website']])}<div class="fg" style="flex:1"><label>Tìm sản phẩm / brand</label><input data-s="pdQ" value="${esc(S.pdQ)}" placeholder="vd: whoo, cnp, kem chống nắng"></div></div>`;
  if(!ready('sh','ttp','web'))return h+waitBox('sh','ttp','web');
  const R=prodList(f,t,S.pdPf);
  const q=bkey(S.pdQ);const F=q?R.filter(o=>bkey(o.name+' '+o.brand).includes(q)):R;const T=F.reduce((a,o)=>a+o.g,0);
  h+=`<div class="kpi-grid">${[kpi('GMV sản phẩm',money(T),'pink'),kpi('Số sản phẩm',int(F.length),'gold'),kpi('Shopee',money(F.filter(o=>o.pf==='Shopee').reduce((a,o)=>a+o.g,0)),'shopee'),kpi('TikTok',money(F.filter(o=>o.pf==='TikTok').reduce((a,o)=>a+o.g,0)),'tiktok'),kpi('Website',money(F.filter(o=>o.pf==='Website').reduce((a,o)=>a+o.g,0)),'web')].join('')}</div>`;
  h+=table('pd-all','Top sản phẩm',q?`lọc "${esc(S.pdQ)}"`:'',[{k:'name',l:'Sản phẩm'},{k:'pf',l:'Sàn',f:v=>`<span class="tag ${v==='Shopee'?'tag-shopee':v==='Website'?'tag-web':'tag-tiktok'}">${v}</span>`},{k:'brand',l:'Brand'},{k:'cat',l:'Category'},{k:'g',l:'GMV',f:money,r:1},{k:'share',l:'Share',f:(v,o)=>shareCell(o.g,o,T),r:1},{k:'gl',l:'Live',f:v=>v==null?'–':money(v),r:1},{k:'gv',l:'Video',f:v=>v==null?'–':money(v),r:1},{k:'o',l:'Đơn',f:int,r:1}],
    F.map(o=>({...o,share:o.g})),{limit:100,def:{k:'g',asc:false}});
  return h+`<div class="info">Shopee: GMV Buyer (tiền khách thực trả, ước tính) theo SKU (đơn live = đơn đã đặt trong live). TikTok: GMV theo sản phẩm (có từ ${fdy(D.ttp.min)}); cột Live / Video của TikTok là GMV trực tiếp trong live / video. Website: GMV đơn Haravan kênh web, không chia Live / Video. Category (cấp 2 › cấp 3): Shopee theo category Shopee; TikTok và Website không có category nên ước tính theo sản phẩm Shopee cùng brand, tên gần nhất (dấu *).</div>`}

/* Deal Compare 3 kênh: trang riêng (deal/index.html), nhúng bằng iframe */
function vDeal(){return `<div class="info" style="margin:0 0 10px">So sánh % saving cùng SKU (barcode) giữa Scom, Shopee, TikTok, kèm PFM, forecast và điểm ưu tiên deal. Bản chỉ xem, dữ liệu baseline Mega 11.11 (import 18/11), không theo bộ lọc ngày. <a href="#" id="dealFull">Mở toàn màn hình ↗</a></div>
  <div class="deal-layout"><iframe class="deal-frame" id="dealFrame" title="Deal Compare 3 kênh" loading="lazy"></iframe>
  <aside class="dw" id="dw" aria-live="polite"><div class="dw-card dw-muted">Đang tải Office…</div></aside></div>`}

/* Brand Deal Watch (tools/deal-watch): văn phòng chibi 2 agent (Scanner quét, QC kiểm) + số deal vi phạm QC đã xác nhận.
   Agent đang làm ở Văn phòng; agent nghỉ đi biển / cafe / đi chơi ở Góc nghỉ. */
const DW_SVG=inner=>`<svg class="dw-bg" viewBox="0 0 280 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inner}</svg>`;
const DW_SCENE={
  office:{name:'làm việc',svg:DW_SVG(`<rect width="280" height="108" fill="#FDE7F0"/><rect y="108" width="280" height="42" fill="#F3D9C4"/>
    <rect x="20" y="16" width="62" height="46" rx="8" fill="#DDF1FF" stroke="#F9A8D4" stroke-width="3"/><circle cx="38" cy="34" r="6" fill="#fff"/><circle cx="47" cy="32" r="8" fill="#fff"/><circle cx="58" cy="35" r="6" fill="#fff"/>
    <rect x="196" y="22" width="64" height="5" rx="2" fill="#E9B8CB"/><rect x="202" y="10" width="10" height="12" rx="2" fill="#F48FB1"/><rect x="215" y="6" width="8" height="16" rx="2" fill="#B39DDB"/><rect x="226" y="12" width="12" height="10" rx="2" fill="#FFCC80"/>
    <circle cx="250" cy="14" r="7" fill="#A5D6A7"/><rect x="246" y="16" width="8" height="6" rx="1" fill="#F8BBD0"/>
    <path d="M8 150 q4-40 14-52 q6 20 4 52z M18 150 q10-34 22-40 q-6 18-10 40z" fill="#81C784"/><rect x="6" y="128" width="30" height="22" rx="6" fill="#F48FB1"/>`)},
  beach:{name:'đi biển',svg:DW_SVG(`<rect width="280" height="80" fill="#CDEBFF"/><circle cx="230" cy="28" r="14" fill="#FFE082"/>
    <path d="M0 80 q35-8 70 0 t70 0 t70 0 t70 0v22H0z" fill="#7FC8F0"/><rect y="98" width="280" height="52" fill="#FBE3C2"/>
    <path d="M44 150 q-2-46 8-70" stroke="#A1887F" stroke-width="5" fill="none"/><path d="M52 80 q-24-6-34 6 M52 80 q-18-18-36-12 M52 80 q14-20 34-14 M52 80 q22-4 30 10" stroke="#66BB6A" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M206 132 l0-44" stroke="#8D6E63" stroke-width="3"/><path d="M176 92 q30-30 60 0z" fill="#F48FB1"/><path d="M196 92 q10-30 20 0z" fill="#fff" opacity=".7"/>
    <rect x="232" y="118" width="26" height="20" rx="4" fill="#CE93D8"/><rect x="240" y="112" width="10" height="6" rx="2" fill="none" stroke="#AB47BC" stroke-width="2"/>`)},
  cafe:{name:'đi cafe',svg:DW_SVG(`<rect width="280" height="150" fill="#FFF1E6"/><path d="M0 0h280v26H0z" fill="#F8BBD0"/><path d="M0 26 q17 14 35 0 q17 14 35 0 q17 14 35 0 q17 14 35 0 q17 14 35 0 q17 14 35 0 q17 14 35 0 q17 14 35 0z" fill="#F48FB1"/>
    <rect x="20" y="44" width="56" height="40" rx="6" fill="#5D4037"/><text x="48" y="60" text-anchor="middle" font-size="8" fill="#FFF8E1" font-family="Inter,sans-serif">MENU</text><text x="48" y="74" text-anchor="middle" font-size="7" fill="#FFCDD2" font-family="Inter,sans-serif">trà sữa · bánh</text>
    <rect x="176" y="112" width="92" height="8" rx="4" fill="#BCAAA4"/><rect x="218" y="120" width="8" height="30" fill="#A1887F"/>
    <path d="M192 112 l3-22 h14 l3 22z" fill="#FFE0B2"/><rect x="194" y="96" width="16" height="4" fill="#F48FB1"/><path d="M204 90 l6-14" stroke="#EC4899" stroke-width="2.5"/><circle cx="198" cy="108" r="2" fill="#5D4037"/><circle cx="205" cy="106" r="2" fill="#5D4037"/>
    <path d="M232 112 l12-14 l12 14z" fill="#FFF59D" stroke="#F8BBD0" stroke-width="3"/><circle cx="244" cy="96" r="3" fill="#E53935"/>`)},
  play:{name:'đi chơi',svg:DW_SVG(`<rect width="280" height="112" fill="#EDE7F6"/><rect y="112" width="280" height="38" fill="#E1D5E7"/>
    <rect x="16" y="30" width="100" height="82" fill="#fff"/><path d="M12 30 h108 l-6 16 h-96z" fill="#F48FB1"/><path d="M30 30 v16 M48 30 v16 M66 30 v16 M84 30 v16 M102 30 v16" stroke="#fff" stroke-width="7"/>
    <rect x="34" y="58" width="64" height="40" rx="4" fill="#FCE4EC"/><text x="66" y="82" text-anchor="middle" font-size="9" font-weight="700" fill="#DB2777" font-family="Inter,sans-serif">SALE</text>
    <path d="M226 64 q-14-2-14-18 q0-14 14-14 q14 0 14 14 q0 16-14 18z" fill="#F06292"/><path d="M226 64 q4 30-6 56" stroke="#9E9E9E" fill="none"/>
    <path d="M248 72 q-12-2-12-15 q0-12 12-12 q12 0 12 12 q0 13-12 15z" fill="#BA68C8"/><path d="M248 72 q-2 26 6 48" stroke="#9E9E9E" fill="none"/>
    <rect x="186" y="118" width="22" height="24" rx="3" fill="#F8BBD0"/><path d="M191 118 q6-10 12 0" stroke="#EC4899" stroke-width="2" fill="none"/><rect x="210" y="124" width="18" height="18" rx="3" fill="#FFE082"/>`)}};
const DW_DESK=`<svg class="dw-desk" viewBox="0 0 280 44" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="8" width="280" height="12" rx="6" fill="#E8A9C2"/><rect x="10" y="20" width="260" height="24" fill="#F4C6D7"/></svg>`;
const DW_LAPTOP=`<svg class="dw-laptop" viewBox="0 0 44 30" aria-hidden="true"><rect class="dw-screen" x="6" y="0" width="32" height="22" rx="3"/><rect x="0" y="22" width="44" height="6" rx="3" fill="#B0BEC5"/><circle cx="22" cy="11" r="3" fill="#fff" opacity=".8"/></svg>`;
async function loadWatch(){
  const get=f=>EZ.text('deal/watch/'+f).then(JSON.parse).catch(()=>null);
  const [st,W]=await Promise.all([get('status.json'),get('warnings.json')]);const box=$('#dw');if(!box)return;
  if(!st?.agents){box.innerHTML='<div class="dw-card dw-muted">Agent chưa chạy lượt nào.</div>';return}
  const now=new Date(),hm=s=>s?new Date(s).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}):'–';
  // hoạt động nghỉ đổi theo ngày + giờ, mỗi agent một kiểu
  const day=Math.floor((now-new Date(now.getFullYear(),0,1))/864e5),FUN=['beach','cafe','play'];
  const A=[['scanner','Scanner','Đang quét Shopee, TikTok, Web','Quét giá'],['qc','QC','Đang kiểm ảnh, giá, quà','Kiểm QC']].map(([k,name,doing,short],i)=>{const a=st.agents[k]||{};
    // quá 2 giờ vẫn "working" là lượt bị ngắt giữa chừng, coi như nghỉ
    const on=a.state==='working'&&now-new Date(a.started_at)<2*3600e3,sch=a.schedule||[],cur=sch.filter(h=>h<=now.getHours()).pop();
    return {k,name,on,doing,short,img:`../deal/watch/img/${k}.webp`,next:hm(a.next_run),pending:a.pending,
      line:on?`${doing} từ ${hm(a.started_at)}`:`Xong ${hm(a.finished_at)} · lượt tới ${hm(a.next_run)}`,
      slots:sch.map(h=>`<span class="${h===cur&&on?'run':h<=now.getHours()?'done':'todo'}" title="${name} lượt ${h}h">${h}h</span>`).join('')}});
  const work=A.filter(a=>a.on),rest=A.filter(a=>!a.on);
  // 1 ô duy nhất: nửa trái = văn phòng (agent đang làm), nửa phải = góc nghỉ (cả team đi chung 1 hoạt động, đổi theo giờ)
  const fun=DW_SCENE[FUN[(day+now.getHours())%FUN.length]];
  const girl=(a,cls)=>`<figure class="dw-mini"><img class="dw-girl ${cls}" src="${a.img}" alt="" width="47" height="92" loading="lazy"><figcaption>${a.name}</figcaption></figure>`;
  const room=`<section class="dw-room dw-one" aria-label="${work.length?work.map(a=>a.name).join(', ')+' đang làm việc':'Văn phòng trống'}; ${rest.length?rest.map(a=>a.name).join(', ')+' đang '+fun.name:'không ai nghỉ'}">
    <div class="dw-half work">${DW_SCENE.office.svg}<span class="dw-lbl"><i class="dot ${work.length?'on':''}"></i>Văn phòng</span>
      ${work.length?`<div class="dw-crew">${work.map(a=>girl(a,'bob')).join('')}</div>${DW_DESK}<div class="dw-laptops">${DW_LAPTOP}</div>`:`${DW_DESK}<p class="dw-empty">Trống</p>`}</div>
    <div class="dw-half rest">${fun.svg}<span class="dw-lbl"><i class="dot"></i>${rest.length?'Đang '+fun.name:'Góc nghỉ'}</span>
      ${rest.length?`<div class="dw-crew">${rest.map(a=>girl(a,'sway')).join('')}</div>`:'<p class="dw-empty">Cả team đang làm</p>'}</div></section>`;
  // feedback KA: Đúng = bỏ qua (nhớ trên máy KA), Sai + lý do = mở GitHub issue; QC đọc issue, ghi vào sheet Deal Watch Memory để học
  const fb=dwFb(),WT=(W||[]).slice(0,5);
  const top=WT.map((w,i)=>{const st=fb[dwKey(w)];return `<li class="${w.level==='TỐT HƠN'?'bad':'near'}"><b>${esc(w.brand)}</b> · ${esc(w.product.replace(/^DEAL \d+:\s*/i,'').slice(0,48))}<br><span>${esc(w.channel)} ${int(w.price)} + quà ${int(w.gift_total)} · saving ${w.brand_saving}% vs Hannah ${w.hannah_saving_pct}%</span>${(w.gifts||[]).length?`<br><span>Quà brand: ${esc(w.gifts.map(g=>(g.qty>1?g.qty+'x ':'')+g.name).join(', ').slice(0,70))}</span>`:''}
    <div class="dw-fb" data-i="${i}">${st==='ok'?'<span class="dw-done">KA đã duyệt: đúng</span>':st==='sent'?'<span class="dw-done">Đã gửi feedback sai, QC sẽ học lại</span>':
      `<button type="button" class="dw-btn ok" data-act="ok">Đúng</button><button type="button" class="dw-btn no" data-act="no" aria-expanded="false">Sai</button>
      <div class="dw-why" hidden><label for="dw-why-${i}">Lý do sai</label><textarea id="dw-why-${i}" rows="2" placeholder="VD: quà là 2 món 10ml chứ không phải 55ml"></textarea><button type="button" class="dw-btn send" data-act="send">Gửi feedback</button></div>`}</div></li>`}).join('');
  box.innerHTML=`<div class="dw-card dw-office">
    <div class="dw-head"><b>Văn phòng Deal Watch</b><span class="dw-pill ${work.length?'on':''}">${work.length?`${work.length} đang làm`:'Cả team nghỉ'}</span></div>
    ${room}
    <ul class="dw-status">${A.map(a=>`<li><b>${a.name}</b> ${a.on?`<span class="on">${a.short}</span> từ ${a.line.split(' từ ')[1]}`:`nghỉ · lượt tới ${a.next}`}${a.k==='qc'&&a.pending?` · ${a.pending} chờ QC`:''}</li>`).join('')}</ul>
    <details class="dw-more"><summary>Lịch hôm nay</summary>${A.map(a=>`<div class="dw-line"><b>${a.name}:</b> ${a.line}</div><div class="dw-slots" aria-label="Lịch ${a.name} hôm nay">${a.slots}</div>`).join('')}
    ${st.agents.scanner?.brands?.length?`<div class="dw-line">Scanner lượt gần nhất: ${esc(st.agents.scanner.brands.join(', '))}</div>`:''}</details></div>
  <div class="dw-card">
    <div class="dw-big">${st.violations??0}</div><div class="dw-line">deal violate: deal sàn tốt hơn Hannah, QC đã kiểm lại đủ checklist</div>
    <div class="dw-split"><span class="bad">Violate ${st.violations??0}</span><span class="near">Ngang · chỉ theo dõi ${st.near??0}</span></div>
    ${top?`<ol class="dw-top">${top}</ol>`:''}
    <div class="dw-line">Đã so ${st.scanned??0} SP brand / ${st.deals??0} deal Hannah. % saving = 1 - giá bán / (giá gốc + quà), giá đã trừ voucher shop, không trừ voucher sàn. Deal hiện tối đa 48h sau lần QC.</div></div>`;
  box.onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;const row=b.closest('.dw-fb'),w=WT[+row.dataset.i];
    if(b.dataset.act==='no'){const f=row.querySelector('.dw-why');f.hidden=!f.hidden;b.setAttribute('aria-expanded',String(!f.hidden));if(!f.hidden)f.querySelector('textarea').focus();return}
    if(b.dataset.act==='send'){const t=row.querySelector('textarea'),why=t.value.trim();if(!why){t.focus();t.setAttribute('aria-invalid','true');return}window.open(dwIssue(w,why),'_blank','noopener')}
    dwFbSet(dwKey(w),b.dataset.act==='ok'?'ok':'sent');loadWatch()}}
const DW_ISSUE='https://github.com/vynguyen-HO/ezs-dashboard/issues/new';
const dwKey=w=>[w.stt,w.channel,w.checked_at].join('|');
function dwFb(){try{return JSON.parse(localStorage.getItem('dw-fb')||'{}')}catch{return {}}}
function dwFbSet(k,v){try{localStorage.setItem('dw-fb',JSON.stringify({...dwFb(),[k]:v}))}catch{}}
function dwIssue(w,why){
  const meta={stt:w.stt,channel:w.channel,url:w.url,checked_at:w.checked_at,brand:w.brand};
  const body=`Deal: ${w.brand} · ${w.product}
STT Hannah: ${w.stt} · Kênh: ${w.channel}
Link: ${w.url||''}
Agent báo: ${w.channel} ${int(w.price)} + quà ${int(w.gift_total)} · saving ${w.brand_saving}% vs Hannah ${w.hannah_saving_pct}% (${w.why||''})
QC kiểm lúc: ${w.checked_at}

Lý do KA đánh giá SAI:
${why}

<!-- deal-watch ${JSON.stringify(meta)} -->`;
  return `${DW_ISSUE}?labels=deal-watch-feedback&title=${encodeURIComponent(`[deal-watch-feedback] ${w.brand} · STT ${w.stt} · ${w.channel}`)}&body=${encodeURIComponent(body)}`}

/* ---------- shell ---------- */

/* Finance */
const FIN={finmeta:['Meta','Invoice Meta Ads','Billing Hub · Payment activity','Số hoá đơn VAT'],fintt:['TikTok','Invoice TikTok Ads','TikTok Ads · Billing','Số hoá đơn'],finsp:['Shopee','Transaction Shopee','Seller Center · Dịch vụ Hiển thị · Lịch sử giao dịch (chỉ nạp tiền)','']};
const stTag=v=>/^paid|thành công|success|completed/i.test(v)?`<span class="st-on">${esc(v)}</span>`:/fail|thất bại|declin/i.test(v)?`<span class="st-bad">${esc(v)}</span>`:esc(v||'–');
const vnd=v=>v==null||!isFinite(v)?'–':Math.round(v).toLocaleString('vi-VN')+' ₫';
function vFin(){const [pf,title,src,docL]=FIN[S.view];const [f,t]=[S.f,S.t];
  let h=secHead('💳 Finance — '+title,D.fin&&D.fin.max[pf]?'Số tới '+fd(capT(D.fin.max[pf])):'');
  if(!ready('fin'))return h+waitBox('fin');
  const all=D.fin.rows.filter(r=>r.pf===pf);
  if(!all.length)return h+`<div class="info">Chưa có dữ liệu ${esc(title)}. Nguồn: ${esc(src)}.</div>`;
  const uq=k=>[...new Set(all.map(r=>r[k]))].filter(Boolean).sort(),accs=uq('acc'),sts=uq('st'),kinds=uq('kind');
  [['finAcc',accs],['finSt',sts],['finKind',kinds]].forEach(([k,l])=>{if(S[k]!=='all'&&!l.includes(S[k]))S[k]='all'});
  const SP=pf==='Shopee',TX=!SP;
  h+=`<div class="filter-bar">${sel('finAcc',SP?'Shop':'Tài khoản',S.finAcc,[['all','Tất cả'],...accs.map(a=>[a,a])])}${SP?'':sel('finSt','Trạng thái',S.finSt,[['all','Tất cả'],...sts.map(a=>[a,a])])}${sel('finKind','Loại',S.finKind,[['all','Tất cả'],...kinds.map(a=>[a,a])])}
    <div class="fg" style="margin-left:auto;flex:none"><label>&nbsp;</label><button type="button" class="btn-dl" id="finExport">⬇ Tải bảng tổng hợp (.csv)</button></div></div>`;
  const ok=r=>(S.finAcc==='all'||r.acc===S.finAcc)&&(SP||S.finSt==='all'||r.st===S.finSt)&&(S.finKind==='all'||r.kind===S.finKind);
  const R=all.filter(r=>inR(r,f,t)&&ok(r)),paid=r=>/^paid|thành công|success|completed/i.test(r.st),bad=r=>/fail|thất bại|declin/i.test(r.st);
  const P=R.filter(paid),B=R.filter(bad),sum=(a,k='amt')=>a.reduce((x,r)=>x+(r[k]||0),0),cntK=k=>R.filter(r=>r.kind===k);
  window.__finExp={pf,f,t,R,docL,SP};
  h+=`<div class="kpi-grid">${(SP?[kpi('Tổng nạp',vnd(sum(R)),'green',null,`${int(R.length)} giao dịch · ${fd(f)} – ${fd(t)}`),kpi('Nạp tiền',vnd(sum(cntK('Nạp tiền'))),'web',null,`${int(cntK('Nạp tiền').length)} lần`),
      kpi('Credit tặng',vnd(sum(cntK('Credit tặng'))),'gold',null,`${int(cntK('Credit tặng').length)} lần`)]
    :pf==='TikTok'?[kpi('Tổng hoá đơn',vnd(sum(R)),'web',null,`${int(R.length)} hoá đơn`),kpi('Subtotal',vnd(sum(R,'sub')),'purple',null,'trước thuế'),kpi('Tax',vnd(sum(R,'tax')),'tiktok'),
      kpi('Paid',vnd(sum(P)),'green',null,`${int(P.length)} hoá đơn`),kpi('No need to pay',vnd(sum(R.filter(r=>/no need/i.test(r.st)))),'gold',null,`${int(R.filter(r=>/no need/i.test(r.st)).length)} hoá đơn`)]
    :[kpi('Đã thanh toán',vnd(sum(P)),'green',null,`${int(P.length)} giao dịch`),kpi('Subtotal',vnd(sum(P,'sub')),'purple',null,'trước thuế · đã thanh toán'),kpi('Tax',vnd(sum(P,'tax')),'tiktok',null,'đã thanh toán'),
      kpi('Thất bại',vnd(sum(B)),'shopee',null,`${int(B.length)} giao dịch`),kpi(docL,int(R.filter(r=>r.doc).length),'web',null,'có số hoá đơn')]).join('')}</div>`;
  const M={},ms=new Set(),gk=r=>SP?r.kind:r.acc;all.filter(r=>ok(r)&&(SP||pf==='TikTok'||paid(r))).forEach(r=>{const m=r.d.slice(0,7);ms.add(m);M[gk(r)+'|'+m]=(M[gk(r)+'|'+m]||0)+Math.abs(r.amt)});
  const ML=[...ms].sort().slice(-12),AC=SP?kinds:[...new Set(all.filter(ok).map(r=>r.acc))].sort();
  h+=`<div class="chart-grid wide">${chartCard('fin-m',(SP?'Nạp tiền':pf==='TikTok'?'Tổng hoá đơn':'Đã thanh toán')+' theo tháng',SP?'12 tháng gần nhất · theo loại':'12 tháng gần nhất · theo tài khoản')}<div class="chart-card"><h3>Nguồn</h3><p class="sub">${esc(src)}</p>${sub('Có số từ',fd(D.fin.min[pf]))}${sub('Tới',fd(D.fin.max[pf]))}${sub('Tổng dòng',int(all.length))}</div></div>`;
  plot('fin-m',barCfg(ML.map(m=>m.slice(5)+'/'+m.slice(2,4)),AC.map((a,i)=>({label:a,data:ML.map(m=>M[a+'|'+m]||0),backgroundColor:PAL[(SP?i+4:i)%PAL.length],borderRadius:3}))));
  h+=table('fin-tx','Giao dịch',`${R.length} dòng trong kỳ`,[{k:'d',l:'Ngày',f:fd},{k:'acc',l:SP?'Shop':'Tài khoản'},{k:'amt',l:'Số tiền',f:vnd,r:1},...(TX?[{k:'sub',l:'Subtotal',f:vnd,r:1},{k:'tax',l:'Tax',f:vnd,r:1}]:[]),{k:'st',l:'Trạng thái',f:stTag},{k:'kind',l:'Loại'},...(docL?[{k:'doc',l:docL}]:[])],
    R,{limit:100,def:{k:'d',asc:false},total:TX?{amt:sum(R),sub:sum(R,'sub'),tax:sum(R,'tax')}:{amt:sum(R)}});
  return h}
function finExport(){const E=window.__finExp;if(!E)return;const q=v=>{v=String(v==null?'':v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const H=['Nền tảng',E.SP?'Shop':'Tài khoản','Ngày','Số tiền (VND)',...(E.SP?[]:['Subtotal (VND)','Tax (VND)']),'Trạng thái','Loại',...(E.docL?[E.docL]:[])];
  const rows=[...E.R].sort((a,b)=>a.d<b.d?1:-1).map(r=>[E.pf,r.acc,r.d,r.amt,...(E.SP?[]:[r.sub??'',r.tax??'']),r.st,r.kind,...(E.docL?[r.doc]:[])]);
  const s=(k)=>E.R.reduce((x,r)=>x+(r[k]||0),0);
  const tot=['Tổng','','',s('amt'),...(E.SP?[]:[s('sub'),s('tax')]),'','',...(E.docL?['']:[])];
  const flt=`# Bộ lọc: ${fd(E.f)}–${fd(E.t)} · ${E.SP?'Shop':'Tài khoản'}: ${S.finAcc==='all'?'Tất cả':S.finAcc}${E.SP?'':' · Trạng thái: '+(S.finSt==='all'?'Tất cả':S.finSt)} · Loại: ${S.finKind==='all'?'Tất cả':S.finKind}`;
  const csvTxt='﻿'+[[flt],H,...rows,tot].map(r=>r.map(q).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csvTxt],{type:'text/csv;charset=utf-8'}));a.download=`finance_${E.pf.toLowerCase()}_${E.f}_${E.t}.csv`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
/* ===== PnL team Biz: FB (= Hannaholala.com), TikTok, Shopee. MCN: doanh thu = NMV × % hoa hồng (finance/data/pnl_config.json), không chia cho creator.
   Chi phí: Ads lấy tự động từ Media (Meta → FB, TikTok → TikTok, Shopee → Shopee); còn lại các team nhập ở 2 Google Sheet (tools/finance/pnl_from_sheet.py → finance/data/pnl_costs.csv)
   (month,channel,item,amount,note; channel = fb | tiktok | shopee | chung | fb_tiktok (Facebook + TikTok, chia theo NMV 2 kênh); item gio_live = số giờ live của kênh trong tháng).
   Dòng 'chung' (người dùng chốt 31/12/2026): Facebook chịu theo tỷ trọng NMV, phần còn lại chia cho TikTok và Shopee theo giờ live
   (tự động: tiktok/data/live_sessions.csv, shopee/data/live_sessions.csv, mọi kênh HO + MCN; gio_live nhập tay trên sheet chỉ thay số tự động của Shopee; TikTok luôn dùng số tự động, người dùng chốt 31/12/2026).
   Tháng thiếu giờ live TikTok hoặc Shopee thì cả 3 kênh chia theo NMV.
   Kỳ không trọn tháng: chi phí nhập tay tính theo tỷ lệ số ngày (doanh thu và ads theo đúng ngày). */
const PCH=[['fb','Facebook','#1877f2'],['tiktok','TikTok',C.tiktok],['shopee','Shopee',C.shopee]];
const mDays=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate();
const mEnd=m=>m+'-'+String(mDays(m)).padStart(2,'0');
const monthsIn=(f,t)=>{const a=[];for(let m=f.slice(0,7);m<=t.slice(0,7);m=addD(mEnd(m),1).slice(0,7))a.push(m);return a};
const z3=()=>({fb:0,tiktok:0,shopee:0});
function pnlCalc(f,t){const P=D.pnl,cfg=P.cfg,DI=cfg.direct.map(x=>x[0]),OP=cfg.ops.map(x=>x[0]),R={},A={},est=new Set(),unk=new Set(),warn=[];
  const add=(o,m,c,v)=>{(o[m]=o[m]||z3())[c]+=v};
  if(D.web)for(const r of D.web.rows)if(r.ch==='web'&&inR(r,f,t))add(R,r.d.slice(0,7),'fb',r.g);
  if(D.sh)for(const r of D.sh.aff)if(inR(r,f,t))add(R,r.d.slice(0,7),'shopee',r.nmv);
  if(D.ttp)for(const r of D.ttp.rows)if(inR(r,f,t)){let n=r.n;if(n==null){n=D.ttp.nmRate==null?0:r.g*D.ttp.nmRate;est.add(r.d.slice(0,7))}add(R,r.d.slice(0,7),'tiktok',n)}
  const MC={Meta:'fb',TikTok:'tiktok',Shopee:'shopee'};if(D.md)for(const r of D.md.rows)if(MC[r.ch]&&inR(r,f,t))add(A,r.d.slice(0,7),MC[r.ch],r.sp);
  const LH={};if(D.tt)for(const r of D.tt.live)if(inR(r,f,t))add(LH,r.d.slice(0,7),'tiktok',r.du/60);if(D.sh)for(const r of D.sh.lh)if(inR(r,f,t))add(LH,r.d.slice(0,7),'shopee',r.du/60);
  const O={};for(const [c] of PCH){const o=O[c]={nmv:0,rev:0,ads_md:0,hours:0};[...DI,...OP].forEach(k=>o[k]=0)}
  const months=[];
  for(const m of monthsIn(f,t)){const a=m+'-01'>f?m+'-01':f,b=mEnd(m)<t?mEnd(m):t,frac=(Math.round((dt(b)-dt(a))/864e5)+1)/mDays(m);
    const rv=R[m]||z3(),ad=A[m]||z3(),rows=P.costs.filter(x=>x.m===m),MH={},H={...z3(),...LH[m]};rows.filter(x=>x.it==='gio_live').forEach(x=>MH[x.c]=(MH[x.c]||0)+x.v*frac);if(H.tiktok>0)delete MH.tiktok;Object.assign(H,MH);
    const sN=rv.fb+rv.tiktok+rv.shopee,hOk=sN>0&&H.tiktok>0&&H.shopee>0,wF=sN?rv.fb/sN:0,sH=H.tiktok+H.shopee;
    const w=Object.fromEntries(PCH.map(([c])=>[c,hOk?(c==='fb'?wF:(1-wF)*H[c]/sH):sN?rv[c]/sN:1/3]));
    const hasChung=rows.some(x=>x.c==='chung'&&x.it!=='gio_live');if(hasChung&&!hOk)warn.push(m);
    let man=0;
    for(const [c] of PCH){const o=O[c];o.nmv+=rv[c];o.rev+=rv[c]*(cfg.cms[c]||0);o.ads_md+=ad[c];o.hours+=H[c]||0}
    for(const x of rows){if(x.it==='gio_live')continue;let k=x.it;if(!DI.includes(k)&&!OP.includes(k)){unk.add(k);k=x.c==='chung'?'van_hanh_khac':'truc_tiep_khac'}
      const v=x.v*frac;man+=v;if(x.c==='chung')for(const [c] of PCH)O[c][k]+=v*w[c];else if(x.c==='fb_tiktok'){const s=rv.fb+rv.tiktok,q=s?rv.fb/s:.5;O.fb[k]+=v*q;O.tiktok[k]+=v*(1-q)}else if(O[x.c])O[x.c][k]+=v;else unk.add(x.c+'/'+x.it)}
    months.push({m,frac,by:hOk?'NMV + giờ live':'NMV',w,H,hasCost:rows.some(x=>x.it!=='gio_live'),man,hSrc:`TikTok ${MH.tiktok!=null?'nhập tay':'tự động'}, Shopee ${MH.shopee!=null?'nhập tay':'tự động'}`,
      rev:PCH.reduce((s,[c])=>s+rv[c]*(cfg.cms[c]||0),0),nmv:sN,ads:ad.fb+ad.tiktok+ad.shopee})}
  const T={nmv:0,rev:0,ads_md:0,hours:0};[...DI,...OP].forEach(k=>T[k]=0);
  for(const [c] of PCH){const o=O[c];for(const k in T)T[k]+=o[k]}
  for(const o of [...Object.values(O),T]){o.dir=o.ads_md+DI.reduce((s,k)=>s+o[k],0);o.gross=o.rev-o.dir;o.ops=OP.reduce((s,k)=>s+o[k],0);o.cost=o.dir+o.ops;o.ebt=o.gross-o.ops}
  T.tax=Math.max(0,T.ebt)*(cfg.tndn||0);T.net=T.ebt-T.tax;
  return {O,T,months,est,unk,warn,DI,OP}}
function vPnl(){const [f,t]=[S.f,S.t];let h=secHead('💰 PnL team Biz','Theo tháng · '+fd(f)+' – '+fd(t));
  if(!ready('pnl'))return h+waitBox('pnl');
  const cfg=D.pnl.cfg,L=Object.fromEntries([...cfg.direct,...cfg.ops]),X=pnlCalc(f,t),{O,T}=X;
  const noKey=[['website','Facebook (Hannaholala.com)'],['tiktok','TikTok'],['shopee','Shopee'],['media','Media (ads)']].filter(([k])=>!EZ.has(k)).map(x=>x[1]);
  if(noKey.length)h+=`<div class="warnbox">Tài khoản chưa có quyền xem ${noKey.join(', ')}: NMV / ads của kênh đó tính bằng 0.</div>`;
  const noCost=X.months.filter(m=>!m.hasCost).map(m=>'T'+(+m.m.slice(5))+'/'+m.m.slice(2,4));
  if(noCost.length)h+=`<div class="warnbox">Chưa nhập chi phí vận hành cho ${noCost.join(', ')}: lợi nhuận đang chỉ trừ Ads (Media). Nhập vào Google Sheet ở cuối trang.</div>`;
  if(X.warn.length)h+=`<div class="warnbox">${X.warn.map(m=>'T'+(+m.slice(5))).join(', ')}: chưa có giờ live TikTok hoặc Shopee, chi phí chung đang chia theo NMV cho cả 3 kênh.</div>`;
  if(X.est.size)h+=`<div class="info-note">TikTok ${[...X.est].sort().map(m=>'T'+(+m.slice(5))).join(', ')}: chưa có NMV tháng, ước tính bằng GMV × tỷ lệ NMV/GMV tháng gần nhất (${pct(D.ttp&&D.ttp.nmRate)}).</div>`;
  if(X.unk.size)h+=`<div class="warnbox">Khoản mục lạ trong file chi phí (đã gộp vào "khác"): ${esc([...X.unk].join(', '))}</div>`;
  const mg=(a,b)=>b?pct(a/b):'–';
  h+=`<div class="kpi-grid">${[kpi('NMV',money(T.nmv),'web',null,'FB + TikTok + Shopee'),kpi('Doanh thu hoa hồng',money(T.rev),'purple',null,'cms TB '+mg(T.rev,T.nmv)),
    kpi('Tổng chi phí',money(T.cost),'shopee',null,mg(T.cost,T.rev)+' doanh thu hoa hồng'),kpi('LN trước thuế',money(T.ebt),T.ebt>=0?'green':'shopee',null,'biên '+mg(T.ebt,T.rev)),
    kpi('LN sau thuế',money(T.net),T.net>=0?'green':'shopee',null,'TNDN '+pct(cfg.tndn)+' · '+mg(T.net,T.nmv)+' NMV')].join('')}</div>`;
  const cols=[...PCH.map(([c,l])=>[c,l]),['T','Tổng']],get=(c)=>c==='T'?T:O[c];
  const row=(lab,fn,{cls='',fmt=vnd,pctOf=true}={})=>`<tr class="${cls}"><td class="name">${lab}</td>${cols.map(([c])=>`<td class="r">${fmt(fn(get(c)),get(c))}</td>`).join('')}<td class="r">${pctOf?mg(fn(T),T.rev):''}</td></tr>`;
  const grp=l=>`<tr class="tr-grp"><th colspan="${cols.length+2}" style="text-align:left">${l}</th></tr>`;
  const nz=k=>cols.some(([c])=>get(c)[k]);
  h+=`<div class="table-wrap"><h3><span>Báo cáo PnL</span><small>% cột cuối = trên doanh thu hoa hồng tổng · chi phí chung: ${[...new Set(X.months.map(m=>m.by))].map(b=>b==='NMV'?'chia theo NMV':'Facebook theo NMV, TikTok và Shopee theo giờ live').join(' / ')}</small></h3><div class="tscroll"><table><thead><tr><th>Khoản mục</th>${cols.map(([,l])=>`<th class="r">${l}</th>`).join('')}<th class="r">% DT</th></tr></thead><tbody>
    ${row('NMV',o=>o.nmv,{pctOf:false})}
    ${row('% hoa hồng',o=>o.nmv?o.rev/o.nmv:null,{fmt:pct,pctOf:false})}
    ${row('<b>Doanh thu hoa hồng</b>',o=>o.rev,{cls:'tr-total'})}
    ${grp('Chi phí trực tiếp')}
    ${row('Ads (Media, tự động)',o=>o.ads_md)}
    ${cfg.direct.filter(([k])=>nz(k)||['host_live','pr_mkt'].includes(k)).map(([k,l])=>row(esc(l),o=>o[k])).join('')}
    ${row('<b>Lãi gộp</b>',o=>o.gross,{cls:'tr-total'})}
    ${grp('Chi phí vận hành')}
    ${cfg.ops.filter(([k])=>nz(k)||['phong_live','luong','ot','dien','nuoc'].includes(k)).map(([k,l])=>row(esc(l),o=>o[k])).join('')}
    ${row('Tổng chi phí vận hành',o=>o.ops)}
    ${row('<b>LN trước thuế</b>',o=>o.ebt,{cls:'tr-total'})}
    ${row('Biên LN / DT hoa hồng',o=>o.rev?o.ebt/o.rev:null,{fmt:pct,pctOf:false})}
    ${row('Thuế TNDN '+pct(cfg.tndn)+' (tính trên tổng)',o=>o===T?T.tax:null,{fmt:v=>v==null?'':vnd(v)})}
    ${row('<b>LN sau thuế</b>',o=>o===T?T.net:null,{cls:'tr-total',fmt:v=>v==null?'':vnd(v)})}
    ${row('Giờ live ('+[...new Set(X.months.map(m=>m.hSrc))].sort().join(' / ')+')',o=>o.hours||null,{fmt:v=>v==null?'–':int(v)+' h',pctOf:false})}
  </tbody></table></div></div>`;
  /* theo tháng: 12 tháng gần nhất tới ngày cuối kỳ */
  const ms=monthsIn(addD(t.slice(0,8)+'01',-334),t).filter(m=>m>='2026-01'),MR=ms.map(m=>{const a=m+'-01',b=mEnd(m)<t?mEnd(m):t,x=pnlCalc(a,b);return {m,a,b,...x.T,by:x.months[0].by,has:x.months[0].hasCost}});
  h+=`<div class="chart-grid wide">${chartCard('pnl-m','Doanh thu hoa hồng, chi phí, LN theo tháng','12 tháng gần nhất · tháng hiện tại tính tới '+fd(t))}<div class="chart-card"><h3>Hoa hồng</h3><p class="sub">finance/data/pnl_config.json</p>${PCH.map(([c,l])=>sub(l,pct(cfg.cms[c]))).join('')}${sub('Thuế TNDN',pct(cfg.tndn))}</div></div>`;
  plot('pnl-m',barCfg(MR.map(r=>r.m.slice(5)+'/'+r.m.slice(2,4)),[{label:'Doanh thu hoa hồng',data:MR.map(r=>r.rev),backgroundColor:C.web,borderRadius:3},{label:'Tổng chi phí',data:MR.map(r=>r.cost),backgroundColor:'#f29900',borderRadius:3},{type:'line',label:'LN trước thuế',data:MR.map(r=>r.ebt),borderColor:'#34a853',backgroundColor:'#34a853',tension:.3,pointRadius:3}],{stacked:false}));
  h+=table('pnl-mt','Theo tháng','chi phí nhập tay tính theo số ngày nếu tháng chưa hết',[{k:'m',l:'Tháng',f:m=>'T'+(+m.slice(5))+'/'+m.slice(0,4)},{k:'nmv',l:'NMV',f:money,r:1},{k:'rev',l:'DT hoa hồng',f:money,r:1},{k:'ads_md',l:'Ads (Media)',f:money,r:1},{k:'cost',l:'Tổng chi phí',f:money,r:1},{k:'ebt',l:'LN trước thuế',f:money,r:1},{k:'mg',l:'Biên',f:pct,r:1},{k:'by',l:'Chia chi phí chung theo',f:(v,o)=>o.has?v:'chưa nhập chi phí'}],
    MR.map(r=>({...r,mg:div(r.ebt,r.rev)})),{limit:12,def:{k:'m',asc:false}});
  const SH=cfg.sheets||{},shLink=(k,l)=>SH[k]?`<a class="btn-dl" style="text-decoration:none;margin-right:8px" target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(SH[k])}/edit">${l}</a>`:'';
  h+=`<div class="info-note"><b>Nhập chi phí:</b> điền vào Google Sheet, dashboard tự cập nhật nhiều lần trong ngày. Tiền ads Meta, TikTok, Shopee đã tự lấy từ Media, không nhập lại.
    Giờ live TikTok và Shopee tự lấy từ dữ liệu phiên live, không cần nhập; TikTok luôn dùng số tự động (HO + MCN), Shopee nếu có nhập trên sheet thì dùng số nhập tay.
    <div style="margin-top:8px">${shLink('team','Sheet chi phí các team')}${shLink('vanhanh','Sheet nhân sự và vận hành')}</div></div>`;
  return h}
const NAV=[['Tổng quan',[['overview','📊','Tổng quan'],['report','📋','Report daily','BOD']]],['By Channel',[['shopee',ICON.shopee,'Shopee','Live + Video'],['tiktok',ICON.tiktok,'TikTok','HO + MCN'],['web',ICON.web,'Hannaholala.com','Web'],['media','📣','Media','Ads'],['prmkt','📱','Pr_MKT']]],['Analytics',[['brand','🏷️','By Brand'],['product','📦','By Product'],['deal','⚖️','Deal Compare','3 kênh'],['crm','🤝','CRM Brand','mini']]],['Finance',[['pnl','💰','PnL team Biz','FB · TT · SP'],['finmeta','🧾','Invoice Meta Ads'],['fintt','🧾','Invoice TikTok'],['finsp','💱','Transaction Shopee']]],['Quản trị',[['users','👥','Users']]]];
const VIEWS={report:vReport,pnl:vPnl,users:()=>'<div id="usersBox" class="loading">Đang tải danh sách…</div>',finmeta:vFin,fintt:vFin,finsp:vFin,deal:vDeal,overview:vOverview,shopee:vShopee,tiktok:vTiktok,web:vWeb,media:vMedia,prmkt:vPrmkt,brand:vBrand,product:vProduct,crm:vCrm};
const TITLES={report:'Report daily',pnl:'PnL team Biz',users:'Users · phân quyền',finmeta:'Invoice Meta Ads',fintt:'Invoice TikTok',finsp:'Transaction Shopee',deal:'Deal Compare 3 kênh',overview:'Tổng quan',shopee:'Shopee',tiktok:'TikTok',web:'Hannaholala.com',media:'Media',prmkt:'Pr_MKT',brand:'By Brand',product:'By Product',crm:'CRM Brand'};
const NEED={report:['sh','tt','web'],pnl:['pnl','sh','ttp','web','md','tt'],users:[],finmeta:['fin'],fintt:['fin'],finsp:['fin'],deal:[],overview:['sh','tt','web','md','pr','ttp'],shopee:['sh','ttp','web'],tiktok:['tt','ttp','web'],web:['web','sh','ttp'],media:['md'],prmkt:['pr'],brand:['sh','ttp','web','tt'],product:['sh','ttp','web'],crm:['sh','ttp','web']};
for(const v of ['overview','shopee','tiktok','web','product','brand','crm'])NEED[v].push('cat');
const BRAND_VIEWS=['overview','shopee','tiktok','web','product','brand','crm'];
/* quyền xem theo kênh (crypt.js) */
const VCH={report:['shopee','tiktok','website'],pnl:['finance'],overview:['shopee','tiktok','website','media','prmkt'],shopee:['shopee'],tiktok:['tiktok'],web:['website'],media:['media'],prmkt:['prmkt'],finmeta:['finance'],fintt:['finance'],finsp:['finance'],deal:['deal'],
  brand:['shopee','tiktok','website'],product:['shopee','tiktok','website'],crm:['shopee','tiktok','website']};
/* By Brand / By Product / CRM: cần thêm quyền 'analytics' (chỉ là quyền xem, số vẫn giới hạn theo kênh có khoá) */
const VPERM={brand:'analytics',product:'analytics',crm:'analytics'};
const canSee=v=>v==='users'?EZ.isAdmin():v==='report'?VCH.report.every(EZ.has):(!VPERM[v]||EZ.perm(VPERM[v]))&&(VCH[v]||[]).some(EZ.has);
let dealHTML=null;
async function loadDeal(){const f=$('#dealFrame');if(!f)return;
  try{if(!dealHTML)dealHTML=(await EZ.text('deal/index.html')).replace(/<head>/i,'<head><base href="'+new URL('../deal/',location.href).href+'">');
    f.srcdoc=dealHTML;const a=$('#dealFull');if(a)a.onclick=e=>{e.preventDefault();const w=window.open(URL.createObjectURL(new Blob([dealHTML],{type:'text/html'})),'_blank')}}
  catch(e){f.replaceWith(Object.assign(document.createElement('div'),{className:'loading',textContent:'Không tải được Deal Compare'}))}}
/* tab Users (chỉ admin): users/{email} = {channels, admin} trên Firestore; khoá kênh nạp 1 lần từ ~/.config/ezs-crypt/channel_keys.json */
async function loadUsers(){const B=$('#usersBox');if(!B)return;const db=EZ.db,M=await EZ.meta();
  const CH=Object.keys(M.labels).filter(c=>c!=='common');{const i=CH.indexOf('deal');CH.splice(i<0?CH.length:i,0,'analytics')}
  const lab=c=>c==='analytics'?'Analytics':M.labels[c];
  let us,ks;try{[us,ks]=await Promise.all([db.collection('users').get(),db.collection('keys').get()])}catch(e){B.textContent='Không tải được: '+(e.code||e.message);return}
  const have=new Set(ks.docs.filter(d=>d.data().k).map(d=>d.id)),miss=Object.keys(M.labels).filter(c=>!have.has(c));
  const rows=us.docs.map(d=>({e:d.id,...d.data()})).sort((a,b)=>(b.admin?1:0)-(a.admin?1:0)||a.e.localeCompare(b.e));
  const cb=(e,c,on)=>`<td style="text-align:center"><input type="checkbox" data-u="${esc(e)}" data-c="${c}" ${on?'checked':''}></td>`;
  B.className='';B.innerHTML=`${miss.length?`<div class="table-wrap" style="padding:14px 16px;margin-bottom:14px;border-color:#F59E0B"><b>Chưa nạp khoá cho: ${miss.map(lab).join(', ')}</b><br><span style="font-size:13px;color:var(--text-2)">Chọn file <code>channel_keys.json</code> (thư mục <code>~/.config/ezs-crypt</code> trên máy chạy cập nhật). Khoá chỉ lưu trên Firebase, người dùng chỉ đọc được khoá kênh của mình.</span><br><input type="file" id="ukf" accept=".json" style="margin-top:8px"></div>`:''}
  <div class="table-wrap" style="padding:14px 16px;margin-bottom:14px"><b>Thêm người dùng</b><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px">
   <input type="email" id="uNew" placeholder="ten@hannaholala.com" style="padding:8px 10px;border:1px solid var(--border);border-radius:8px;min-width:240px">
   ${CH.map(c=>`<label style="font-size:13px"><input type="checkbox" data-n="${c}"> ${lab(c)}</label>`).join('')}
   <label style="font-size:13px"><input type="checkbox" data-n="admin"> Admin</label><button class="tbtn active" id="uAdd">Thêm</button><span id="uMsg" style="font-size:13px"></span></div>
   <div style="font-size:12px;color:var(--text-3);margin-top:8px">Mail phải là tài khoản Google (Google Workspace hoặc Gmail). Admin xem được mọi kênh và vào được tab này. Danh mục sản phẩm dùng chung cho mọi người. Analytics = tab By Brand, By Product, CRM Brand, chỉ có số của các kênh được tick.</div></div>
  <div class="table-wrap" style="padding:0;overflow:auto"><div class="tscroll"><table><thead><tr><th>Mail</th>${CH.map(c=>`<th style="text-align:center">${lab(c)}</th>`).join('')}<th style="text-align:center">Admin</th><th></th></tr></thead>
   <tbody>${rows.map(r=>`<tr><td>${esc(r.e)}${r.e===EZ.name()?' <span class="tag">bạn</span>':''}</td>${CH.map(c=>cb(r.e,c,r.admin||(r.channels||[]).includes(c))).join('')}${cb(r.e,'admin',r.admin)}
     <td style="white-space:nowrap">${r.e===EZ.name()?'':`<a href="#" data-del="${esc(r.e)}" style="color:#B91C1C">Xoá</a>`}</td></tr>`).join('')||'<tr><td colspan="99">Chưa có ai</td></tr>'}</tbody></table></div></div>
  <div style="font-size:12px;color:var(--text-3);margin-top:8px">Tick / bỏ tick lưu ngay; người dùng thấy thay đổi khi tải lại trang. Muốn chặn hẳn người đã nghỉ, sau khi xoá nên đổi khoá các kênh họ từng xem (ezcrypt.py rotate) và nạp lại khoá.</div>`;
  const msg=(t,ok)=>{const m=$('#uMsg');if(m){m.textContent=t;m.style.color=ok?'#047857':'#B91C1C'}};
  const fail=e=>{alert('Không lưu được: '+(e.code||e.message));loadUsers()};
  B.querySelectorAll('input[data-u]').forEach(x=>x.onchange=()=>{const e=x.dataset.u,ref=db.collection('users').doc(e);
    if(x.dataset.c==='admin'){if(e===EZ.name()&&!x.checked&&!confirm('Bỏ quyền admin của chính bạn?')){x.checked=true;return}ref.update({admin:x.checked}).then(loadUsers,fail);return}
    const r=rows.find(r=>r.e===e);if(r.admin){x.checked=true;return}
    ref.update({channels:x.checked?firebase.firestore.FieldValue.arrayUnion(x.dataset.c):firebase.firestore.FieldValue.arrayRemove(x.dataset.c)}).catch(fail)});
  B.querySelectorAll('[data-del]').forEach(a=>a.onclick=ev=>{ev.preventDefault();const e=a.dataset.del;if(confirm('Xoá quyền của '+e+'?'))db.collection('users').doc(e).delete().then(loadUsers,fail)});
  const add=$('#uAdd');if(add)add.onclick=async()=>{const e=$('#uNew').value.trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))return msg('Mail không hợp lệ');
    const ch=CH.filter(c=>B.querySelector(`[data-n="${c}"]`).checked),ad=B.querySelector('[data-n="admin"]').checked;
    if(!ch.length&&!ad)return msg('Chọn ít nhất 1 kênh');
    try{await db.collection('users').doc(e).set({channels:ch,admin:ad,by:EZ.name(),at:firebase.firestore.FieldValue.serverTimestamp()});loadUsers()}catch(x){msg('Không lưu được: '+(x.code||x.message))}};
  const kf=$('#ukf');if(kf)kf.onchange=async()=>{try{const K=JSON.parse(await kf.files[0].text()),b=db.batch();let n=0;
      for(const c of Object.keys(M.labels))if(typeof K[c]==='string'&&ub64ok(K[c])){b.set(db.collection('keys').doc(c),{k:K[c]});n++}
      if(!n)throw new Error('file không đúng');await b.commit();alert('Đã nạp khoá '+n+' kênh. Tải lại trang để xem dữ liệu.');loadUsers()}catch(x){alert('Không nạp được: '+(x.code||x.message))}};
}
const ub64ok=s=>{try{return atob(s).length===32}catch(e){return false}};
function render(){NEED[S.view].forEach(load);
  const lm=LME;
  $('#nav').innerHTML=NAV.map(([lab,it])=>[lab,it.filter(x=>canSee(x[0]))]).filter(x=>x[1].length).map(([lab,items])=>`<div class="nav-section"><div class="nav-label">${lab}</div>${items.map(([k,ic,l,b])=>`<a class="nav-item ${S.view===k?'active':''}" href="#${k}"><span class="icon">${ic}</span>${l}${b?`<span class="badge">${b}</span>`:''}</a>`).join('')}</div>`).join('');
  const upd=[['Shopee',D.sh],['TikTok',D.tt],['Website',D.web],['Media',D.md]].filter(x=>x[1]).map(([n,d])=>`${n} ${fd(capT(d.max))}`).join(' · ');
  {const m=$('#mTitle');if(m)m.textContent=TITLES[S.view]}
  $('#topbar').innerHTML=`<div style="display:flex;align-items:baseline;gap:6px;flex-wrap:wrap"><span class="topbar-title">${TITLES[S.view]}</span><span class="topbar-sub">${S.f===S.t?fd(S.f):fd(S.f)+' – '+fd(S.t)}${upd?' · số tới: '+upd:''}</span></div>
   <div class="time-btns">${[...(S.view==='media'?[['t','Hôm nay '+fd(today)]]:[]),['d','Hôm qua '+fd(YD)],['mtd','MTD T'+(+today.slice(5,7))],['ytd','YTD '+today.slice(0,4)],['7','7 ngày'],['30','30 ngày'],['lm','Tháng '+(+lm.slice(5,7))],['c','📅 Tuỳ chọn']].map(([k,l])=>`<button class="tbtn ${S.p===k||(k==='c'&&S.p==='')?'active':''}" data-p="${k}">${l}</button>`).join('')}
   ${BRAND_VIEWS.includes(S.view)?brandPicker()+catPicker():''}
   ${S.p===''||S.showDates?`<span class="dates"><input type="date" id="from" value="${S.f}"> – <input type="date" id="to" value="${S.t}"></span>`:''}</div>`;
  $('#content').innerHTML=VIEWS[S.view]();if(S.view==='deal'){loadWatch();loadDeal()}if(S.view==='users')loadUsers();
  flushCharts();
  document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{if(b.dataset.p==='c'){S.showDates=!S.showDates;render();return}S.showDates=false;S.p=b.dataset.p;[S.f,S.t]=preset(S.p);render()});
  ['from','to'].forEach(id=>{const e=document.getElementById(id);if(e)e.onchange=()=>{const a=$('#from').value,b=$('#to').value;if(!a||!b)return;S.p='';[S.f,S.t]=a>b?[b,a]:[a,b];render()}});
  document.querySelectorAll('select[data-s]').forEach(e=>e.onchange=()=>{S[e.dataset.s]=e.value;if(e.dataset.s==='shAcc')S.shIds.clear();if(e.dataset.s==='ttAcc')S.ttIds.clear();if(/^c[12]$/.test(e.dataset.s)){S.c3='';if(e.dataset.s==='c1')S.c2=''}render()});
  bindBrandPicker();bindMultiPick();
  document.querySelectorAll('[data-bsel]').forEach(b=>b.onclick=e=>{e.preventDefault();S.brSelS=new Set([b.dataset.bsel]);render();const d=document.querySelector('.bd');d&&d.scrollIntoView({behavior:'smooth',block:'start'})});
  {const x=document.getElementById('finExport');if(x)x.onclick=finExport}
  document.querySelectorAll('[data-mo]').forEach(b=>b.onclick=()=>{const k=b.dataset.mo,O=S.mdObj;if(k==='*')O.clear();else if(O.has(k))O.delete(k);else O.add(k);render()});
  const q=document.querySelector('input[data-s="pdQ"]');if(q){let tm;q.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{S.pdQ=q.value;render();const n=document.querySelector('input[data-s="pdQ"]');n.focus();n.setSelectionRange(n.value.length,n.value.length)},300)}}
  document.querySelectorAll('th[data-k]').forEach(th=>th.onclick=()=>{const id=th.dataset.t,k=th.dataset.k,c=S.sort[id];S.sort[id]={k,asc:c&&c.k===k?!c.asc:false};render()});
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{location.hash=b.dataset.go});
  document.querySelectorAll('[data-crm]').forEach(b=>b.onclick=e=>{e.preventDefault();S.crmSel=b.dataset.crm;render();const d=document.getElementById('crmDetail');if(d)d.scrollIntoView({behavior:'smooth',block:'start'})});
  document.querySelectorAll('[data-crst]').forEach(b=>b.onclick=()=>{S.crmSt=b.dataset.crst;render()});
}
function menu(open){document.body.classList.toggle('menu-open',open);const b=$('#menuBtn');if(b)b.setAttribute('aria-expanded',open?'true':'false')}
document.addEventListener('click',e=>{if(e.target.closest('#menuBtn'))menu(!document.body.classList.contains('menu-open'));else if(e.target.closest('#scrim')||e.target.closest('.sidebar .nav-item'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
function route(){const v=location.hash.slice(1);S.view=VIEWS[v]&&canSee(v)?v:(Object.keys(VCH).find(canSee)||(EZ.isAdmin()?'users':'overview'));if(S.p==='t'&&S.view!=='media'){S.p='d';[S.f,S.t]=preset(S.p)}render();window.scrollTo({top:0})}
[S.f,S.t]=preset(S.p);
EZ.ready.then(()=>{
  {const f=$('.sidebar-foot');if(f){f.innerHTML='';f.append('Đăng nhập: ',Object.assign(document.createElement('b'),{textContent:EZ.name()||''}),' · ',Object.assign(document.createElement('a'),{href:'#',textContent:'Đăng xuất',onclick:e=>{e.preventDefault();EZ.logout()}}))}}
  if(!Object.keys(VCH).some(canSee)&&!EZ.isAdmin()){$('#content').innerHTML='<div class="loading">Tài khoản chưa được cấp kênh nào.</div>';return}
  window.addEventListener('hashchange',route);route()});
})();
