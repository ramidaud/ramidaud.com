/* Eclipse Across America. Plain JavaScript, no libraries. Data comes from data.js (window.ECL). */
{
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
const deck=$('#deck'),B=document.body,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,wide=matchMedia('(orientation:landscape)'),small=()=>Math.min(innerWidth,innerHeight)<700;
const A='../../assets/eclipse/',E=window.ECL||{frames:{},wx:[],ha:[]};
const S=$$('.s'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ez=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
let cur=-1;

/* ---------- the clock and the light. Contact times for Jefferson City, in seconds after midnight ---------- */
const JC={c1:42367,c2:47590,c3:47738,c4:52867},KT={c1:50370,c2:54871,c3:55038,c4:59350};
const lit=(t,c=JC)=>{const TM=(c.c2+c.c3)/2,ak=(TM-c.c2)/(TM-c.c1),K=c===JC?1.03:(1+ak)/(1-ak),d=Math.abs((t-TM)/(t<TM?TM-c.c1:c.c4-TM)*(1+K));if(t>=c.c2&&t<=c.c3)return 0;if(d>=1+K)return 1;if(d<=K-1)return 0;
  const a=Math.acos((d*d+1-K*K)/(2*d)),b=Math.acos((d*d+K*K-1)/(2*d*K));return Math.max(0,1-(a+K*K*b-.5*Math.sqrt(Math.max(0,(-d+1+K)*(d+1-K)*(d-1+K)*(d+1+K))))/Math.PI)};
const clock=(t,sec)=>{t=Math.floor(t);const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return (h%12||12)+':'+String(m).padStart(2,'0')+(sec?':'+String(s).padStart(2,'0'):'')+(h<12?' a.m.':' p.m.')};
const shut=x=>x>=.3?(Math.round(x*10)/10)+' s':'1/'+Math.round(1/x).toLocaleString('en-US')+' s';
const pct=l=>l>0&&l<.01?'<1%':Math.round(l*100)+'%';
const mix=(a,b,k)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*k)).join(',')+')';
/* the sky eases down with the light, the way it did that day: slowly for an hour, then all at once */
const sky=t=>{const TM=(JC.c2+JC.c3)/2;if(t>=JC.c2&&t<=JC.c3)return 0;const c=1-Math.abs(t-TM)/(t<TM?TM-JC.c1:JC.c4-TM);return c<=0?1:1-Math.pow(c,2.6)*.97};

/* ---------- sidenotes become numbered buttons that open a small sheet ---------- */
$$('.sn').forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.className='n';b.textContent=i+1;b.setAttribute('aria-label','Note '+(i+1));b.addEventListener('click',()=>sheet('Note '+(i+1),'<p>'+n.innerHTML+'</p>',b,true));n.after(b)});

/* ---------- overlays: one focus trap for all three ---------- */
let back=null,open=null;
const show_=(el,from)=>{open=el;back=from||document.activeElement;el.classList.add('open');deck.inert=true;const f=$('.x.cl,.x',el);f&&f.focus({preventScroll:true})};
const hide=()=>{if(!open)return;const el=open;open=null;el.classList.remove('open');deck.inert=false;if(el.id==='sheet'){$$('video,iframe',el).forEach(v=>v.remove());$('.sc',el).innerHTML=''}ambient();back&&back.focus&&back.focus({preventScroll:true})};
addEventListener('keydown',e=>{if(!open)return;if(e.key==='Escape'){e.preventDefault();hide()}else if(e.key==='Tab'){const f=$$('button,a[href],input,iframe',open).filter(x=>x.offsetParent);if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey?i<=0:i===f.length-1){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}else if(open.id==='lb'&&/^Arrow(Left|Right)$/.test(e.key)){e.preventDefault();lbGo(e.key==='ArrowRight'?1:-1)}},true);
const SH=$('#sheet'),bx=$('.bx',SH);
function sheet(title,html,from,note){$('#shH').textContent=title;$('.sc',SH).innerHTML=html;SH.classList.toggle('note',!!note);bx.style.transform='';show_(SH,from);bx.scrollTop=0;$$('[data-strip]',SH).forEach(strip);
  const f=$('iframe[data-id]',SH);if(f){const go=t=>f.src='https://www.youtube-nocookie.com/embed/'+f.dataset.id+'?autoplay=1&rel=0&playsinline=1&start='+t;go(0);hushAudio();$$('[data-yt]',SH).forEach(b=>b.addEventListener('click',()=>{$$('[data-yt]',SH).forEach(o=>o.setAttribute('aria-pressed',o===b));go(+b.dataset.yt);bx.scrollTo({top:0,behavior:'smooth'})}))}}
SH.addEventListener('click',e=>{if(e.target===SH||e.target.closest('.hd .x'))hide()});
{let y0=0,dy=0,on=false;const hd=$('.hd',SH);hd.addEventListener('pointerdown',e=>{if(e.target.closest('.x')||wide.matches)return;on=true;y0=e.clientY;dy=0;hd.setPointerCapture(e.pointerId);bx.style.animation='none'});hd.addEventListener('pointermove',e=>{if(!on)return;dy=Math.max(0,e.clientY-y0);bx.style.transform='translateY('+dy+'px)'});const up=()=>{if(!on)return;on=false;if(dy>90)hide();bx.style.transform='';setTimeout(()=>bx.style.animation='',50)};hd.addEventListener('pointerup',up);hd.addEventListener('pointercancel',up)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sheet]');if(!b)return;const t=$('#sh-'+b.dataset.sheet);t&&sheet(t.dataset.title,t.innerHTML,b)});

/* ---------- photo viewer: photographs on one screen travel together ---------- */
const LB=$('#lb'),lim=$('img',LB),lbox=$('.im',LB);let LS=[],li=0;
function lbShow(i){li=(i+LS.length)%LS.length;const z=LS[li],im=$('img',z),c=(z.dataset.cap||'').split('|');lbox.classList.remove('big');lim.src=im.currentSrc||im.src;lim.alt=im.alt;$('p',LB).innerHTML='<b>'+(LS.length>1?(li+1)+' of '+LS.length+' · ':'')+(c[0]||'')+'</b>'+(c[1]||'')+(c[2]?'<span class="id">'+c[2]+'</span>':'');const one=LS.length<2;$('.pv',LB).hidden=one;$('.nx',LB).hidden=one}
const lbGo=d=>LS.length>1&&lbShow(li+d);
document.addEventListener('click',e=>{const z=e.target.closest('.zoom');if(!z)return;const host=z.closest('.st')||z.closest('.s')||document;LS=$$('.zoom',host);lbShow(LS.indexOf(z));show_(LB,z);if(z.hasAttribute('data-big')&&small())lbox.classList.add('big')});
$('.cl',LB).addEventListener('click',hide);$('.pv',LB).addEventListener('click',()=>lbGo(-1));$('.nx',LB).addEventListener('click',()=>lbGo(1));lim.addEventListener('click',()=>lbox.classList.toggle('big'));
{let x=0,y=0,n=0;lbox.addEventListener('touchstart',e=>{n=e.touches.length;x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});lbox.addEventListener('touchend',e=>{if(n>1||lbox.classList.contains('big')||(window.visualViewport&&visualViewport.scale>1.05))return;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.4)lbGo(dx<0?1:-1);else if(dy>90)hide()},{passive:true})}

/* ---------- moving around: swipe, scroll, arrow keys, page keys ---------- */
const go=(i,jump)=>{i=clamp(i,0,S.length-1);if(inX(i)){deck.scrollTo({top:XG.offsetTop+(cur>=X0+XS.length&&!jump?Xp.max():0),behavior:calm||jump?'instant':'smooth'});return}S[i].scrollIntoView({behavior:calm||jump?'instant':'smooth',block:'start'})};
addEventListener('keydown',e=>{if(open||e.altKey||e.metaKey||e.ctrlKey)return;const t=e.target,tag=t.tagName;if(tag==='INPUT'||tag==='VIDEO'||t.getAttribute('role')==='slider')return;
  const k=e.key,rail=$('.rail',S[cur]);if((k==='ArrowRight'||k==='ArrowLeft')&&rail){e.preventDefault();railGo(k==='ArrowRight'?1:-1);return}
  if(k===' '&&(tag==='BUTTON'||tag==='A'))return;
  const d=k==='ArrowDown'||k==='PageDown'||k==='ArrowRight'||(k===' '&&!e.shiftKey)?1:k==='ArrowUp'||k==='PageUp'||k==='ArrowLeft'||(k===' '&&e.shiftKey)?-1:0;
  if(d){e.preventDefault();if(!(inX(cur)&&Xp.step(d)))go(cur+d)}else if(k==='Home'){e.preventDefault();go(0,1)}else if(k==='End'){e.preventDefault();go(S.length-1,1)}});
/* wheel and trackpad: one gesture, one screen. A coasting flick counts once; a wheel that keeps turning keeps going */
{let acc=0,last=0,lt=0,lock=0,hold=false;deck.addEventListener('wheel',e=>{if(e.ctrlKey||open)return;const side=Math.abs(e.deltaX)>Math.abs(e.deltaY);if(side)return;const m=e.deltaMode===1?18:1,d=e.deltaY*m,ad=Math.abs(d),dir=d>0?1:-1,now=performance.now(),s=S[cur];
  if(s.classList.contains('long')&&(dir>0?s.scrollTop+s.clientHeight<s.scrollHeight-2:s.scrollTop>1)){return}
  e.preventDefault();const quiet=now-lt>140,fresh=quiet||ad>last*1.35+6||(ad>=60&&ad>=last-1);lt=now;last=ad;if(quiet)acc=0;if(now<lock){hold=true;return}if(fresh)hold=false;
  /* inside the explainer the wheel scrubs. A flick that runs into either end stops there; the next one moves on */
  if(inX(cur)){if(hold)return;const y=Xp.at(),mx=Xp.max();if(dir>0?y<mx-2:y>2){deck.scrollTop=XG.offsetTop+clamp(y+d*1.5,0,mx);if(dir>0?y+d*1.5>=mx:y+d*1.5<=0){hold=true;lock=now+320}return}}if(!fresh&&!acc)return;acc+=d;if(Math.abs(acc)<(ad>=60?1:26))return;acc=0;lock=now+(calm?250:760);go(cur+dir)},{passive:false})}
/* a sideways swipe on a screen that has steps moves through the steps */
{let x=0,y=0,ok=false;deck.addEventListener('touchstart',e=>{ok=e.touches.length===1&&!e.target.closest('.rail,.chips,.cmp,input,.plot,.vfh,#spots,.cvw,.tw');x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
deck.addEventListener('touchend',e=>{if(!ok||!S[cur].closest('.g'))return;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.6){const n=cur+(dx<0?1:-1);if(inX(cur)){Xp.step(dx<0?1:-1);return}if(S[n]&&S[n].closest('.g')===S[cur].closest('.g'))go(n)}},{passive:true})}
{const n=$('#site'),t=$('#mtog'),set=o=>{n.classList.toggle('open',o);t.setAttribute('aria-expanded',o)};t.addEventListener('click',()=>set(!n.classList.contains('open')));addEventListener('keydown',e=>{if(e.key==='Escape'&&n.classList.contains('open')){set(false);t.focus()}});addEventListener('pointerdown',e=>{if(!n.contains(e.target))set(false)});deck.addEventListener('scroll',()=>{if(n.classList.contains('open'))set(false)},{passive:true})}
$('#again').addEventListener('click',()=>go(0,1));

/* ---------- chapters ---------- */
const ACT=[['I','The job','crowd/05692.jpg'],['II','The plan','phone/whiteboard.jpg'],['III','The setup','more/window-camera.jpg'],['IV','The day','crowd/05670.jpg'],['V','Totality','diamond-ring.jpg'],['VI','After','more/team.jpg'],['VII','2024','kent2024/00980.jpg']];
const AI=ACT.map((a,n)=>S.map((s,i)=>+s.dataset.act===n+1?i:-1).filter(i=>i>=0)),CH=[];S.forEach((s,i)=>{if(!CH.length||CH[CH.length-1].c!==s.dataset.ch)CH.push({c:s.dataset.ch,i,a:+s.dataset.act-1})});
const when=s=>s.dataset.clock?clock(+s.dataset.clock,s.hasAttribute('data-sec')):s.dataset.d||'';
const MP=$('#map');$('.mA').innerHTML=ACT.map((a,n)=>`<li><button type="button" data-i="${AI[n][0]}" aria-label="${a[0]}, ${a[1]}"><span class="im"><img src="${A+a[2]}" alt="" loading="lazy"></span><span class="nu">${a[0]}<span>${a[1]}</span></span></button><div><span class="nu mob" aria-hidden="true">${a[0]}<span>${a[1]}</span></span><ol>${CH.filter(c=>c.a===n).map(c=>`<li><button type="button" data-i="${c.i}">${c.c}</button></li>`).join('')}</ol></div></li>`).join('');
$('#dial').addEventListener('click',e=>{let c=null;CH.forEach(x=>{if(x.i<=cur)c=x});$$('.mA ol button').forEach(b=>+b.dataset.i===c.i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));show_(MP,e.currentTarget);const q=$('[aria-current]',MP);q&&q.scrollIntoView({block:'center'})});
MP.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b){back=null;hide();go(+b.dataset.i,1)}else if(e.target.closest('.x'))hide()});

/* ---------- the opening card: what the story is, how to move, the sound choice, and the chapters. Once per visit, only when the story opens at its top ---------- */
const IN=$('#intro'),INC=[['My role','The mount slips'],['Planned on a phone','23 stops, five weeks','Getting ready','The forecast said storms'],['Where each camera was'],['Everyone looked up','The air dropped three degrees','Seven black frames'],['Totality','Inside totality','The diamond ring','Live from our stage'],['The next morning','The team','What I’d do differently','Every frame, one dot','The same Sun, two ways','Day to night'],['Seven years later','How an eclipse works','From the balcony','Day to night, 2024','If it’s your first','The next total eclipses','Where it ran']];
$('ol',IN).innerHTML=ACT.map((a,n)=>`<li><button type="button" data-i="${AI[n][0]}"><b>${a[0]}</b><span>${a[1]}</span></button><ul>${INC[n].map(t=>CH.find(c=>c.a===n&&c.c===t)).filter(Boolean).map(c=>`<li><button type="button" data-i="${c.i}">${c.c}</button></li>`).join('')}</ul></li>`).join('');
const inDone=(snd,i)=>{if(open!==IN)return;hide();if(snd&&!son)setS(true);if(i)go(i,1)};
IN.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('sw'))b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');else if(b.dataset.snd)inDone(b.dataset.snd==='1');else inDone($('.sw',IN).getAttribute('aria-pressed')==='true',+b.dataset.i)});
IN.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target===$('.icard',IN)){e.preventDefault();inDone(true)}});
$('#prog').innerHTML=AI.map(a=>`<span style="flex-grow:${a.length}"><i></i></span>`).join('');const PG=$$('#prog i');

/* ---------- the Sun, in real frames. Times were measured from how much of the disc each frame shows ---------- */
const ST=[40020,42367,42767,42900,43428,43533,43700,43788,44173,44315,44461,44890,45022,45153,45276,45395,45499,45623,45747,45854,45956,46023,46374,46436,46500,46560,46620,46680,46739,46798,46857,46915,46976,47035,47112,47172,47231,47295,47332,47386,47469],SN=46,SI=[];
const sun=i=>{if(!SI[i]){const m=new Image();m.decoding='async';m.src=A+'sun/'+String(i).padStart(2,'0')+'.webp';SI[i]=m;m.onload=()=>{sunDirty=1}}return SI[i]};let sunDirty=0;
const ready=i=>SI[i]&&SI[i].complete&&SI[i].naturalWidth;
const near=i=>{for(let d=0;d<SN;d++){if(ready(i-d))return i-d;if(ready(i+d))return i+d}return -1};
const fAt=t=>{let k=0;while(k<ST.length-1&&ST[k+1]<=t)k++;return k>=ST.length-1?ST.length-1:k+(t-ST[k])/(ST[k+1]-ST[k])};
function drawSun(cv,f){const x=cv.getContext('2d'),W=cv.width,i=near(Math.floor(f)),j=near(Math.min(ST.length-1,Math.floor(f)+1)),u=f-Math.floor(f);if(i<0)return;x.globalAlpha=1;x.drawImage(SI[i],0,0,W,W);if(u>.02&&j>=0&&j!==i){x.globalAlpha=u;x.drawImage(SI[j],0,0,W,W);x.globalAlpha=1}}
sun(0);const sunAll=()=>{for(let i=0;i<SN;i++)sun(i)};
/* the picture runs from one time to the next, so the Moon is always seen moving */
const runner=(cv,t0)=>{let f=fAt(t0),raf=0;const o={f:()=>f,to(t,ms){cancelAnimationFrame(raf);const a=f,b=fAt(t),T=performance.now(),D=calm?0:ms||clamp(500+Math.abs(b-a)*70,600,1900);const st=now=>{const u=D?clamp((now-T)/D,0,1):1;f=a+(b-a)*ez(u);drawSun(cv,f);if(u<1||sunDirty){if(u>=1)sunDirty=0;raf=requestAnimationFrame(st)}};raf=requestAnimationFrame(st)}};return o};
const G={};
{const cv=$('#sun'),R=runner(cv,40020),vf=$('#vf'),h=$('.vfh',vf),say=$('p',vf);let on=false,x=0,y=0,vx=0,vy=0,raf=0,last=0,drag=null,n=0;
  sun(0).addEventListener('load',()=>drawSun(cv,R.f()));
  const put=()=>{cv.style.translate=x.toFixed(1)+'px '+y.toFixed(1)+'px'};
  const loop=now=>{if(!on)return;const dt=Math.min(.05,(now-last)/1000||0);last=now;const w=vf.clientWidth,lim=w*.42;
    if(!drag&&!open){const s=w*.05;x+=vx*s*dt;y+=vy*s*dt;const r=Math.hypot(x,y);if(r>lim){x*=lim/r;y*=lim/r}}
    put();vf.classList.toggle('out',Math.hypot(x,y)>w*.2);raf=requestAnimationFrame(loop)};
  const slip=()=>{const a=.35+Math.random()*.7;vx=Math.cos(a)*1.1;vy=Math.sin(a)*1.1};
  const caught=()=>{if(Math.hypot(x,y)<vf.clientWidth*.14){n++;say.textContent=n===1?'Got it. It’s already drifting again':n+' times. It keeps drifting'}slip()};
  h.addEventListener('pointerdown',e=>{drag={x:e.clientX-x,y:e.clientY-y,m:0};h.setPointerCapture(e.pointerId)});
  h.addEventListener('pointermove',e=>{if(!drag)return;const w=vf.clientWidth*.6;x=clamp(e.clientX-drag.x,-w,w);y=clamp(e.clientY-drag.y,-w,w);drag.m=1});
  const up=()=>{if(!drag)return;const m=drag.m;drag=null;if(m)caught()};h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);
  h.addEventListener('click',e=>{if(e.detail===0){x=y=0;put();caught()}});
  G.sun={step(k){R.to(+S[cur].dataset.clock);const w=k===4&&!calm;if(w!==on){on=w;vf.classList.toggle('on',on);h.tabIndex=on?0:-1;cancelAnimationFrame(raf);cv.style.transition=on?'none':'';if(on){last=performance.now();slip();raf=requestAnimationFrame(loop)}else{x=y=0;put();cv.style.translate=''}}},leave(){on&&this.step(0)}}}
{const cv=$('#sun2'),R=runner(cv,46980);G.dark={step(k){sunAll();cv.style.opacity=k?0:1;if(k)return;cancelAnimationFrame(0);R.to(46980,1);setTimeout(()=>{if(S[cur].id==='contact')R.to(47469,5200)},700)},leave(){}}}

/* ---------- the camera map ---------- */
{const w=$('#mapw');w.innerHTML=E.map||'';const svg=$('svg',w),pins=$$('.rig-pin',w),rays=$$('.rig-ray path',w),KS=['','A','B','C','D','E','F'];
  if(svg){svg.setAttribute('preserveAspectRatio','xMidYMid meet');pins.forEach(p=>{const i=KS.indexOf(p.dataset.k);p.setAttribute('role','button');p.setAttribute('tabindex','0');p.setAttribute('aria-label','Camera '+p.dataset.k);const f=()=>go(S.indexOf($('#cameras'))+i);p.addEventListener('click',f);p.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();f()}})})}
  /* keep the lit camera in the open part of the map, clear of the card */
  const place=k=>{if(!svg)return;const W=w.clientWidth,H=w.clientHeight,land=wide.matches,vb=[425,300,360,330],base=Math.min(W/vb[2],H/vb[3]),ox=(W-vb[2]*base)/2,oy=(H-vb[3]*base)/2;
    let px=605,py=452,z=land?1.12*H/(vb[3]*base):Math.max(W/(vb[2]*base),H/(vb[3]*base))*.98;if(k){const c=$('circle',pins.find(p=>p.dataset.k===KS[k]));px=+c.getAttribute('cx');py=+c.getAttribute('cy');z*=land?1.28:1.65}
    const cx=land?W*.27:W/2,cy=land?H*.5:(H+20)/2,sx=ox+(px-vb[0])*base,sy=oy+(py-vb[1])*base;svg.style.transform=`translate(${(cx-sx*z).toFixed(1)}px,${(cy-sy*z).toFixed(1)}px) scale(${z.toFixed(3)})`};
  $$('.roll button').forEach(b=>b.addEventListener('click',()=>go(S.indexOf($('#cameras'))+ +b.dataset.go)));
  let kk=0;svg&&(svg.style.overflow='visible');addEventListener('resize',()=>place(kk));place(0);
  G.cam={step(k){kk=k;pins.forEach(p=>p.classList.toggle('on',p.dataset.k===KS[k]));rays.forEach(p=>p.classList.toggle('on',p.dataset.k===KS[k]));place(k)},leave(){}}}
function strip(cv){const f=E.frames[cv.dataset.strip]||[],d=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,H=cv.clientHeight,x=cv.getContext('2d');cv.width=W*d;cv.height=H*d;x.scale(d,d);x.fillStyle='#101114';x.fillRect(0,0,W,H);const X=t=>(t+60)/259*W;x.fillStyle='#26282d';x.fillRect(X(0),0,X(139)-X(0),H);f.forEach(p=>{if(p[0]<-60||p[0]>199)return;x.fillStyle=p[0]>=0&&p[0]<=139?'#fff':'#a3a7ae';x.beginPath();x.arc(X(p[0]),H-8-(p[1]+400)/400*(H-16),1.7,0,7);x.fill()})}

G.face={step(k){$$('#facepin .fc').forEach(f=>{const i=+f.dataset.s;f.classList.toggle('on',i===k);f.classList.toggle('past',i>0&&i<k)})},leave(){}};

/* ---------- the lawn, in order: every photograph on one screen, lit in the order it was made ---------- */
const EN={};
{const sec=$('#wall'),gr=$('.grid',sec),bs=$$('button',gr),ar=bs.map(b=>+b.dataset.ar),ck=$('.clk',sec);
  const lay=()=>{const W=gr.clientWidth,H=gr.clientHeight,g=6;if(!W)return;let best=null;for(let r=2;r<=9;r++){const tot=ar.reduce((a,b)=>a+b),rows=[[]];let acc=0;ar.forEach((a,i)=>{if(rows.length<r&&acc>=tot*rows.length/r-a*.4&&rows[rows.length-1].length)rows.push([]);rows[rows.length-1].push(i);acc+=a});
      const hs=rows.map(w=>(W-g*(w.length-1))/w.reduce((s,i)=>s+ar[i],0)),h=hs.reduce((a,b)=>a+b)+g*(rows.length-1),k=Math.min(1,H/h),use=k*h;if(h>H*1.25)continue;if(!best||Math.abs(use-H)*1+(1-k)*H<best.s)best={s:Math.abs(use-H)+(1-k)*H,rows,hs,k}}
    if(!best)return;let y=0;const TH=best.hs.reduce((a,b)=>a+b)+6*(best.rows.length-1),fit=H/TH;best.rows.forEach((w,r)=>{let x=0;const h=best.hs[r]*Math.min(1.18,fit);w.forEach(i=>{const bw=best.hs[r]*ar[i],s=bs[i].style;s.left=x+'px';s.top=y+'px';s.width=bw+'px';s.height=h+'px';x+=bw+6});y+=h+6})};
  new ResizeObserver(lay).observe(gr);let tm=0;
  const light=(e)=>{const b=e.target.closest('button');if(b)say(b)};const say=b=>{const t=b.dataset.cap.split('|')[0];if(/^\d/.test(t))ck.textContent=t};gr.addEventListener('pointerover',light);gr.addEventListener('focusin',light);
  EN.wall=on=>{clearInterval(tm);if(!on)return;let i=0;bs.forEach(b=>b.classList.toggle('lit',calm));if(calm)return;tm=setInterval(()=>{if(i>=bs.length){clearInterval(tm);return}bs[i].classList.add('lit');say(bs[i]);i++},95)}}

/* ---------- light and air ---------- */
{const box=$('#wxp'),rd=$('.rd',$('#air')),T=[];for(let i=0;i<E.wx.length;i+=2)T.push([E.wx[i]*60,E.wx[i+1]]);const X0=39600,X1=55500;let L=null,seen=false,raf=0;
  const at=t=>T.reduce((b,p)=>Math.abs(p[0]-t)<Math.abs(b[0]-t)?p:b,T[0]);
  const draw=()=>{const W=box.clientWidth,H=box.clientHeight;if(!W||!T.length)return;const l=34,r=4,h1=(H-78)*.44,y1=22,y2=y1+h1+36,h2=H-y2-24,X=t=>l+(t-X0)/(X1-X0)*(W-l-r),Y1=v=>y1+h1-v*h1,Y2=v=>y2+h2-(v-84)/8*h2;L={W,H,l,r,X,Y1,Y2,y1,y2,h1,h2};let a='';for(let t=X0;t<=X1;t+=60)a+=(a?'L':'M')+X(t).toFixed(1)+' '+Y1(lit(t)).toFixed(1);let b='';T.forEach((p,i)=>{b+=i?`H${X(p[0]).toFixed(1)}V${Y2(p[1]).toFixed(1)}`:`M${X(p[0]).toFixed(1)} ${Y2(p[1]).toFixed(1)}`});
    const g=(y,s)=>`<line x1="${l}" x2="${W-r}" y1="${y}" y2="${y}" stroke="var(--rule)"/><text x="${l-6}" y="${y+4}" text-anchor="end">${s}</text>`;
    box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><clipPath id="wc"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs><rect x="${X(JC.c2)}" y="${y1}" width="${Math.max(2,X(JC.c3)-X(JC.c2))}" height="${y2+h2-y1}" fill="var(--rule)"/>${g(Y1(0),'0%')}${g(Y1(1),'100%')}${g(Y2(85),'85°')}${g(Y2(88),'88°')}${g(Y2(91),'91°')}<text x="${l}" y="${y1-9}" style="fill:var(--fg)">Sunlight left</text><text x="${l}" y="${y2-9}" style="fill:var(--fg)">Air temperature</text>${[[43200,'Noon'],[46800,'1 p.m.'],[50400,'2'],[54000,'3']].map(k=>`<text x="${X(k[0])}" y="${H-5}" text-anchor="${'middle'}">${k[1]}</text>`).join('')}<g clip-path="url(#wc)"><path d="${a}L${X(X1)} ${Y1(0)}L${X(X0)} ${Y1(0)}Z" fill="var(--fg)" opacity=".1"/><path d="${a}" fill="none" stroke="var(--fg)" stroke-width="2"/><path d="${b}" fill="none" stroke="#b3341a" stroke-width="2.500" stroke-linejoin="round"/></g><g class="cr"><line y1="${y1}" y2="${y2+h2}" stroke="var(--fg)"/><circle r="5" class="q1" fill="var(--fg)" stroke="var(--paper)" stroke-width="2"/><circle r="5" class="q2" fill="#b3341a" stroke="var(--paper)" stroke-width="2"/></g></svg>`;mark(47520)};
  const mark=t=>{if(!L)return;t=clamp(t,X0,X1);const p=at(t),x=L.X(t);$('.cr line',box).setAttribute('x1',x);$('.cr line',box).setAttribute('x2',x);const a=$('.q1',box),b=$('.q2',box);a.setAttribute('cx',x);a.setAttribute('cy',L.Y1(lit(t)));b.setAttribute('cx',x);b.setAttribute('cy',L.Y2(p[1]));rd.textContent=clock(t)+' · '+(t>=JC.c2&&t<=JC.c3?'totality':pct(lit(t))+' of the Sun showing')+' · '+p[1]+'°F'};
  const pt=e=>{if(e.type==='pointermove'&&e.pointerType!=='mouse'&&!e.buttons)return;cancelAnimationFrame(raf);const r=box.getBoundingClientRect();$('#wc rect',box).setAttribute('width',r.width);mark(X0+(e.clientX-r.left-L.l)/(L.W-L.l-L.r)*(X1-X0))};box.addEventListener('pointerdown',pt);box.addEventListener('pointermove',pt);
  new ResizeObserver(draw).observe(box);
  EN.air=on=>{cancelAnimationFrame(raf);if(!on||!L||calm)return;const t0=performance.now()+400,rc=()=>$('#wc rect',box);const f=now=>{const u=clamp((now-t0)/2600,0,1),e=ez(u),t=X0+(X1-X0)*e;rc().setAttribute('width',L.X(t));mark(Math.min(t,u<1?t:47520));if(u<1)raf=requestAnimationFrame(f);else{rc().setAttribute('width',L.W);mark(47520)}};raf=requestAnimationFrame(f)}}

/* ---------- pictures whose subject is the Moon: set the disc where the title sits ---------- */
const moons=()=>$$('.moon').forEach(s=>{const im=$('.bg',s),[mx,my,mr]=s.dataset.moon.split(',').map(Number);if(!im.naturalWidth){im.addEventListener('load',moons,{once:true});return}const W=s.clientWidth,H=s.clientHeight,land=W>H,R=land?H*.235:Math.min(W*.31,H*.17),k=R/(mr*im.naturalWidth),cover=Math.max(W/im.naturalWidth,H/im.naturalHeight),z=Math.max(k,cover*1.02),w=im.naturalWidth*z,h=im.naturalHeight*z,cx=clamp(W/2,W-w+mx*w,mx*w),cy=clamp(H*(land?.5:.43),H-h+my*h,my*h);
  Object.assign(im.style,{inset:'auto',width:w+'px',height:h+'px',left:(cx-mx*w)+'px',top:(cy-my*h)+'px',maxWidth:'none',transformOrigin:(mx*100)+'% '+(my*100)+'%'});s.style.setProperty('--mx',cx+'px');s.style.setProperty('--my',cy+'px');s.style.setProperty('--mr',(mr*w)+'px')});
addEventListener('resize',moons);moons();

/* ---------- the diamond ring: the real frames, overexposing as the light floods back, then the photograph ---------- */
{const s=$('#ring'),v=$('video',s),fl=$('.fl',s);let done=()=>{};const fit=()=>{const mr=parseFloat(s.style.getPropertyValue('--mr'))||100,d=mr/.2148;const w=v.src.includes('wide')?d*16/9:d;Object.assign(v.style,{inset:'auto',width:w+'px',height:d+'px',maxWidth:'none',left:`calc(${s.style.getPropertyValue('--mx')} - ${w/2}px)`,top:`calc(${s.style.getPropertyValue('--my')} - ${d/2}px)`})};
  EN.ring=on=>{clearTimeout(s._t);if(!on){v.pause();s.classList.remove('play','done');fl.style.cssText='';return}if(calm){s.classList.add('done');return}
    moons();fit();s.classList.remove('done');s.classList.add('play');try{v.currentTime=0}catch(e){}const end=()=>{if(S[cur]!==s||s.classList.contains('done'))return;fl.style.transition='opacity .25s linear';fl.style.opacity=1;s._t=setTimeout(()=>{s.classList.add('done');s.classList.remove('play');fl.style.transition='opacity 2.6s ease';fl.style.opacity=0},320)};
    const p=v.play();p&&p.catch(()=>{s.classList.add('done');s.classList.remove('play')});v.ontimeupdate=()=>{if(v.currentTime>v.duration-.55)end()};s._t=setTimeout(end,7000)}}

/* ---------- a second corona, drawn from the 229 frames made during totality ---------- */
{const s=$('#inside'),cv=$('canvas',s),x=cv.getContext('2d'),a=$('.tick .a',s),b=$('.tick .b',s),bt=$('#live');
  const col={A:'255,255,255',B:'255,122,92',C:'143,182,230',D:'143,182,230',E:'143,182,230'},F=[];
  Object.keys(E.frames).forEach(k=>{let pt=-99,n=0;E.frames[k].forEach(([t,sp])=>{if(t<({B:-2}[k]||0)||t>({A:140}[k]||139))return;if(t-pt>1)n=0;else n++;pt=t;F.push({k,t:clamp(t,0,139)+n*.24,l:sp,n:n})})});F.sort((p,q)=>p.t-q.t);
  let raf=0,T=0,run=null,W=0,H=0,wasOn=false;
  const size=()=>{const d=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0)};
  const draw=(t,now)=>{x.clearRect(0,0,W,H);const m=Math.min(W,H-34)/2,cx=W/2,cy=(H-30)/2,r0=m*.40,r1=m*.56,ln=m*.43;
    const f=41+clamp(t/130,0,1)*3.99,i=Math.floor(f),u=f-i,D=r0/.2148;[[i,1],[Math.min(44,i+1),u]].forEach(([k,al])=>{if(ready(k)&&al>.01){x.globalAlpha=al*.92;x.drawImage(SI[k],cx-D/2,cy-D/2,D,D)}});x.globalAlpha=1;
    x.fillStyle='#000';x.globalCompositeOperation='destination-in';const g=x.createRadialGradient(cx,cy,r0,cx,cy,m*.98);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,H);x.globalCompositeOperation='lighter';
    let n=0;F.forEach(p=>{if(p.t>t+.01)return;n++;const th=p.t/140*Math.PI*2-Math.PI/2,len=(p.l+385)/365*ln+3,age=t-p.t,hot=run&&run.live?Math.max(0,1-age/1.6):Math.max(0,1-age/9);x.strokeStyle='rgba('+col[p.k]+','+(.62+.38*hot)+')';x.lineWidth=(m>230?2:1.35)+hot*2.2;x.beginPath();x.moveTo(cx+Math.cos(th)*r1,cy+Math.sin(th)*r1);x.lineTo(cx+Math.cos(th)*(r1+len),cy+Math.sin(th)*(r1+len));x.stroke()});
    if(t<139.5){const th=t/140*Math.PI*2-Math.PI/2;x.fillStyle='#fff';x.beginPath();x.arc(cx+Math.cos(th)*(r1-7),cy+Math.sin(th)*(r1-7),3,0,7);x.fill()}x.globalCompositeOperation='source-over';
    a.textContent=clock(47599+Math.min(139,t),1);b.textContent=n>=F.length?'229 frames':run&&run.live?n+' frames · '+Math.floor((139-t)/60)+':'+String(Math.max(0,Math.ceil(139-t)%60)).padStart(2,'0')+' left':n+' frames'};
  const stop=()=>{cancelAnimationFrame(raf);if(run&&run.live){B.classList.remove('live','hush');bt.textContent='All of it, in real time, with sound';if(!wasOn)setS(false);lock&&lock.release&&lock.release().catch(()=>{});lock=null}run=null};let lock=null;
  const start=live=>{stop();size();const D=live?139e3:9000,t0=performance.now()+(live?0:350);run={live};const f=now=>{if(!run)return;T=clamp((now-t0)/D,0,1)*140;draw(T,now);if(T<140)raf=requestAnimationFrame(f);else{const l=run.live;stop();T=140;draw(140,now);if(l){ambient()}}};
    if(live){B.classList.add('live','hush');bt.textContent='Leave totality';wasOn=son;liveSound(1);navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>lock=l).catch(()=>{})}raf=requestAnimationFrame(f)};
  bt.addEventListener('click',()=>{if(run&&run.live){stop();size();draw(140);ambient()}else start(true)});
  new ResizeObserver(()=>{size();draw(T)}).observe(cv);
  EN.inside=on=>{sunAll();if(!on){stop();return}if(calm){size();T=140;draw(140)}else start(false)}}

/* ---------- drag a line across two pictures ---------- */
$$('.cmp').forEach(c=>{const h=$('[role=slider]',c),set=v=>{v=clamp(v,0,100);c.style.setProperty('--x',v+'%');h.setAttribute('aria-valuenow',Math.round(v))};let on=false,touched=false;const at=e=>{const r=c.getBoundingClientRect();set((e.clientX-r.left)/r.width*100)};
  c.addEventListener('pointerdown',e=>{on=true;touched=true;c.setPointerCapture(e.pointerId);if(e.pointerType==='mouse'||e.target.closest('.hd'))at(e)});c.addEventListener('pointermove',e=>{if(on)at(e)});['pointerup','pointercancel'].forEach(n=>c.addEventListener(n,e=>{if(on&&n==='pointerup')at(e);on=false}));
  h.addEventListener('keydown',e=>{const v=+h.getAttribute('aria-valuenow'),d={ArrowLeft:-5,ArrowRight:5,Home:-100,End:100}[e.key];if(d){e.preventDefault();touched=true;set(v+d)}});
  /* on arrival the line sweeps once, so it's plain that it moves */
  c._in=()=>{if(calm||touched)return;const t0=performance.now()+500,f=now=>{if(touched)return;const u=clamp((now-t0)/2600,0,1);set(50+Math.sin(u*Math.PI*2)*34*(1-u*.3));if(u<1)requestAnimationFrame(f);else set(50)};requestAnimationFrame(f)};set(50)});

/* ---------- two filters, 159 moments ---------- */
{const s=$('#filters'),ia=$('.aa',s),ib=$('.bb',s),rg=$('.ha-r',s),pb=$('.ha-play',s),D=E.ha,sec=t=>t.split(':').reduce((a,b)=>a*60+ +b,0),src=(k,i)=>A+'ha/'+k+(i==='tot'?'-tot':String(i).padStart(3,'0'))+'.webp',C={},ld=u=>C[u]||(C[u]=new Promise(r=>{const m=new Image();m.onload=m.onerror=()=>r(u);m.src=u}));let now=-1,tm=0,warm=0;
  if(D.length){rg.max=D.length-1;const show=i=>{const d=D[i];now=i;const t=sec(d.t);$('.ha-t',s).textContent=clock(t);$('.ha-p',s).textContent=t<JC.c2?'Partial, before':t<=JC.c3?'Totality':'Partial, after';$('.ha-b',s).textContent=shut(d.be)+', ISO '+d.bi;$('.ha-a',s).textContent=d.k==='tot'?'Merged corona':d.ae?shut(d.ae):'No frame';rg.setAttribute('aria-valuetext',clock(t));
      const wk=d.w!=null?d.w:d.wh,wu=wk!=null?src('w',d.k==='tot'?'tot':wk):null,hu=src('h',i);Promise.all([ld(hu),wu?ld(wu):0]).then(()=>{if(now!==i)return;ib.src=hu;ib.style.filter=d.hg&&d.hg!==1?`brightness(${d.hg})`:'';if(wu){ia.src=wu;ia.style.opacity=d.w==null?.45:1;ia.style.filter=d.wg&&d.wg!==1?`brightness(${d.wg})`:''}else ia.style.opacity=0})};
    const stop=()=>{clearInterval(tm);tm=0;pb.textContent='Play'};const play=()=>{if(+rg.value>=D.length-1)rg.value=0;pb.textContent='Pause';tm=setInterval(()=>{const v=+rg.value+1;if(v>=D.length){stop();return}rg.value=v;show(v)},130)};
    pb.addEventListener('click',()=>tm?stop():play());rg.addEventListener('input',()=>{stop();show(+rg.value)});$$('[data-at]',s).forEach(b=>b.addEventListener('click',()=>{stop();const q=sec(b.dataset.at);let i=0;while(i<D.length-1&&sec(D[i].t)<q)i++;rg.value=i;show(i)}));show(0);
    EN.filters=on=>{if(!on){stop();return}if(!warm){warm=1;let k=0;const nx=()=>{if(k>=D.length)return;const d=D[k],w=d.w!=null?d.w:d.wh;Promise.all([ld(src('h',k)),w!=null?ld(src('w',d.k==='tot'?'tot':w)):0]).then(()=>setTimeout(nx,20));k++};nx();nx()}if(!calm&&+rg.value===0)setTimeout(()=>{if(S[cur]===s&&!tm&&+rg.value===0)play()},2600)}}}

/* ---------- the day's sunspots, with the Moon you can move ---------- */
{const s=$('#disk'),c=$('#spots'),x=c.getContext('2d'),rd=$('.rd',s);let raf=0,held=false;
  const draw=t=>{const W=1000,m=W/2,R=W*.33,TM=(JC.c2+JC.c3)/2,K=1.03,d=(t-TM)/(t<TM?TM-JC.c1:JC.c4-TM)*(1+K),th=295*Math.PI/180,cov=1-lit(t);x.fillStyle='#000';x.fillRect(0,0,W,W);
    if(cov>.985){const q=(cov-.985)/.015,g=x.createRadialGradient(m,m,R*.95,m,m,R*1.5);g.addColorStop(0,`rgba(240,244,255,${.95*q})`);g.addColorStop(.3,`rgba(200,210,235,${.35*q})`);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,W)}
    const g=x.createRadialGradient(m-R*.08,m-R*.08,R*.1,m,m,R);g.addColorStop(0,'#fbf1d8');g.addColorStop(.7,'#efd29a');g.addColorStop(1,'#c98f3c');x.fillStyle=g;x.beginPath();x.arc(m,m,R,0,7);x.fill();
    const spot=(la,lo,n,rr,a)=>{la*=Math.PI/180;lo*=Math.PI/180;const px=m+Math.sin(lo)*Math.cos(la)*R,py=m-Math.sin(la)*R,fs=Math.cos(lo),rnd=()=>(a=(a*9301+49297)%233280)/233280;for(let k=0;k<n;k++){const ox=(rnd()-.5)*rr*3.2*fs,oy=(rnd()-.5)*rr*1.3,q=rr*(.18+.5*rnd())*(k<2?1.9:1)*.62,e=Math.max(.25,fs);x.fillStyle='rgba(70,45,20,.5)';x.beginPath();x.ellipse(px+ox,py+oy,q*1.7*e,q*1.7,0,0,7);x.fill();x.fillStyle='#2a1a0c';x.beginPath();x.ellipse(px+ox,py+oy,q*e,q,0,0,7);x.fill()}return[px,py]};
    const a=spot(11,5,20,R*.07,7),b=spot(6,-76,4,R*.07,3);x.fillStyle='#000';x.beginPath();x.arc(m+Math.sin(th)*d*R,m+Math.cos(th)*d*R,R*K,0,7);x.fill();
    x.font='500 '+(c.clientWidth<460?34:24)+'px "Geist Mono",monospace';x.textBaseline='middle';x.fillStyle=x.strokeStyle='#c9ccd1';x.lineWidth=2;x.beginPath();x.moveTo(a[0]+R*.12,a[1]-R*.06);x.lineTo(m+R*.62,m-R*1.2);x.stroke();x.textAlign='center';x.fillText('Region 2671',m+R*.74,m-R*1.3);x.beginPath();x.moveTo(b[0]-R*.02,b[1]+R*.06);x.lineTo(m-R*.9,m+R*1.14);x.stroke();x.fillText('Region 2672',m-R*.82,m+R*1.26);x.fillText('N',m,42);
    rd.textContent=clock(t)+' · '+(t>=JC.c2&&t<=JC.c3?'totality':Math.round(cov*100)+'% covered')};
  let on=false;const at=e=>{held=true;const r=c.getBoundingClientRect();draw(JC.c4+300-clamp((e.clientX-r.left)/r.width,0,1)*(JC.c4-JC.c1+600))};c.addEventListener('pointerdown',e=>{on=true;c.setPointerCapture(e.pointerId);at(e)});c.addEventListener('pointermove',e=>on&&at(e));['pointerup','pointercancel'].forEach(n=>c.addEventListener(n,()=>on=false));
  draw(45600);EN.disk=v=>{cancelAnimationFrame(raf);if(!v||calm||held)return;const t0=performance.now()+300;const f=now=>{if(held)return;const u=clamp((now-t0)/7000,0,1);draw(JC.c1+(JC.c4-JC.c1)*ez(u));if(u<1)raf=requestAnimationFrame(f);else draw(45600)};raf=requestAnimationFrame(f)}}

/* ---------- every frame, one dot ---------- */
{const s=$('#chart'),cv=$('canvas',s),x=cv.getContext('2d'),rd=$('.rd',s),RW=[['A','600mm'],['B','Red filter'],['C','Sky and crowd'],['D','Day to night'],['E','Handheld']],V=[[-13800,5400],[-60,200]];let p=0,W=0,H=0,raf=0,hot=null;
  const size=()=>{const d=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0)};
  const rng=()=>{const e=ez(p),w=Math.exp(Math.log(19200)*(1-e)+Math.log(260)*e),c0=-4200+(70+4200)*Math.min(1,e*1.15);return[c0-w/2,c0+w/2]};
  const geo=()=>{const[a,b]=rng(),rh=(H-22)/5;return{X:t=>(t-a)/(b-a)*W,Y:(r,l)=>rh*r+rh-7-(l+400)/400*(rh-27),rh,a,b}};
  const draw=(u=1)=>{if(!W)return;const g=geo();x.clearRect(0,0,W,H);x.fillStyle='#e6e6ea';x.fillRect(g.X(0),0,Math.max(2,g.X(139)-g.X(0)),H-20);x.font='500 13px Manrope,sans-serif';x.textBaseline='alphabetic';
    RW.forEach(([k,n],r)=>{const y=g.rh*r;x.strokeStyle='#d6d6d9';x.beginPath();x.moveTo(0,y+g.rh-.5);x.lineTo(W,y+g.rh-.5);x.stroke();const rs=p>.5?2.3:1.05;E.frames[k]&&E.frames[k].forEach(f=>{if(f[0]<g.a||f[0]>g.a+(g.b-g.a)*u)return;const inn=f[0]>=0&&f[0]<=140;x.fillStyle=inn?'#1d1d1f':'rgba(29,29,31,.36)';x.beginPath();x.arc(g.X(f[0]),g.Y(r,f[1]),inn?rs*1.25:rs,0,7);x.fill()});x.fillStyle='#1d1d1f';x.fillText(n,0,y+15);const m=x.measureText(n).width;x.fillStyle='#5d5d63';x.fillText((E.frames[k]||[]).length.toLocaleString('en-US'),m+8,y+15)});
    x.fillStyle='#5d5d63';const tk=p>.5?[[0,'1:13:19'],[60,'1:14:19'],[139,'1:15:38']]:[[-11599,'10 a.m.'],[-4399,'Noon'],[2801,'2 p.m.']];tk.forEach(q=>{const X=g.X(q[0]);x.textAlign=X<30?'left':X>W-30?'right':'center';x.fillText(q[1],clamp(X,0,W),H-4)});x.textAlign='left';
    if(hot){x.strokeStyle='#c43a1c';x.lineWidth=2;x.beginPath();x.arc(g.X(hot.f[0]),g.Y(hot.r,hot.f[1]),6,0,7);x.stroke();x.lineWidth=1}};
  const to=v=>{cancelAnimationFrame(raf);hot=null;const a=p,t0=performance.now(),f=now=>{const u=calm?1:clamp((now-t0)/1100,0,1);p=a+(v-a)*u;draw();if(u<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
  $$('.seg button',s).forEach(b=>b.addEventListener('click',()=>{$$('.seg button',s).forEach(o=>o.setAttribute('aria-pressed',o===b));to(+b.dataset.v)}));
  const pick=e=>{if(e.type==='pointermove'&&e.pointerType!=='mouse'&&!e.buttons)return;const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,g=geo(),row=clamp(Math.floor(my/g.rh),0,4);let b=null,bd=900;(E.frames[RW[row][0]]||[]).forEach(f=>{const d=(g.X(f[0])-mx)**2+(g.Y(row,f[1])-my)**2;if(d<bd){bd=d;b=f}});if(!b)return;hot={r:row,f:b};draw();rd.textContent=RW[row][1]+' · '+clock(47599+b[0],1)+' · '+shut(Math.pow(10,b[1]/100))+' · ISO '+b[2]};cv.addEventListener('pointerdown',pick);cv.addEventListener('pointermove',pick);
  new ResizeObserver(()=>{size();draw()}).observe(cv);
  EN.chart=on=>{cancelAnimationFrame(raf);if(!on||calm)return;const t0=performance.now()+200,f=now=>{const u=clamp((now-t0)/1600,0,1);draw(ez(u));if(u<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}}

/* ---------- films with a readout: each frame carries its camera, time and exposure ---------- */
const src_=v=>{if(v.dataset.src&&!v.getAttribute('src')){v.src=small()&&v.dataset.m?v.dataset.m:v.dataset.src}};
$$('.film').forEach(s=>{const v=$('video',s),kind=s.dataset.film,hud=$('.hud',s),ck=$('.clk',s),D=kind==='balcony'?null:E[kind],C=kind==='dtn'?JC:KT;
  const CAMS=D&&D.cams||[['A','600mm','Nikon D750 and 600mm f/4 on a tracking mount, solar filter'],['B','Red filter','Nikon D810, 400mm, DayStar Quark hydrogen-alpha'],['C','Sky and crowd','Nikon D750, 15mm, from a Capitol office window'],['D','Day to night','Nikon D800, 17mm, north side of the Supreme Court']];
  const cells=D?[['Shutter','sh'],['ISO','iso'],['Aperture','f'],['Sun showing','sun']].concat(kind==='dtn'?[['Air, airport','tmp']]:[]):[['Sun showing','sun'],['Totality','tot']];
  hud.innerHTML=`<p class="cam"><i aria-hidden="true">${D?'':'i'}</i><span><em style="font-style:normal">${D?'':'iPhone'}</em><small>${D?'':'A balcony over Risman Plaza, sound on'}</small></span></p><dl class="rds">${cells.map(c=>`<div><dt>${c[0]}</dt><dd data-k="${c[1]}"></dd></div>`).join('')}</dl><canvas aria-hidden="true"></canvas><div class="acts" style="margin-top:12px"><button type="button" class="btn" data-pp>${D?'Pause':'Play'}</button><button type="button" class="btn" data-sheet="${kind}">How it was made</button></div>`;
  const q=k=>$('[data-k='+k+']',hud),ci=$('.cam i',hud),cb=$('.cam em',hud),cs=$('.cam small',hud),cv=$('canvas',hud),x=cv.getContext('2d'),pp=$('[data-pp]',hud);
  let X0,X1,YM,shots=[];if(D){const ts=D.frames.map(f=>f[1]);X0=Math.min(...ts)-120;X1=Math.max(...ts)+120;YM=Math.max(lit(X0,C),lit(X1,C))*1.05;let a=null;D.frames.forEach(f=>{if(!a||f[0]!==a.c||f[5]!==a.m){a={c:f[0],m:f[5],t:f[1]};shots.push(a.t)}})}else{X0=54830;X1=55100;YM=.02}
  const curve=t=>{const d=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,H=cv.clientHeight;if(!W)return;if(cv.width!==Math.round(W*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);const X=u=>(u-X0)/(X1-X0)*W,bot=H-18,Y=l=>bot-Math.min(1,l/YM)*(bot-6);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(X(C.c2),4,X(C.c3)-X(C.c2),bot-4);x.beginPath();x.moveTo(0,bot);for(let i=0;i<=W;i+=2)x.lineTo(i,Y(lit(X0+i/W*(X1-X0),C)));x.lineTo(W,bot);x.fillStyle='rgba(242,241,236,.16)';x.fill();x.strokeStyle='rgba(242,241,236,.6)';x.beginPath();for(let i=0;i<=W;i+=2){const y=Y(lit(X0+i/W*(X1-X0),C));i?x.lineTo(i,y):x.moveTo(i,y)}x.stroke();
    x.font='500 11.5px "Geist Mono",monospace';x.fillStyle='#a3a7ae';const st=D?(X1-X0>4000?1200:600):60;for(let u=Math.ceil(X0/st)*st;u<=X1;u+=st){const px=X(u);if(px<18||px>W-18)continue;x.textAlign='center';x.fillText((Math.floor(u/3600)%12||12)+':'+String(Math.floor(u%3600/60)).padStart(2,'0'),px,H-3)}
    x.fillStyle='#fff';x.fillRect(X(t)-1,2,2,bot-2);x.beginPath();x.arc(X(t),Y(lit(t,C)),4.500,0,7);x.fill()};
  let last=-1;const mmss=n=>{n=Math.round(n);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
  const show=mt=>{if(D){const i=clamp(Math.floor(mt*D.fps+1e-3),0,D.frames.length-1);if(i===last)return;last=i;const f=D.frames[i],c=CAMS[f[0]],t=f[1];ci.textContent=c[0];cb.textContent=c[1];cs.textContent=c[2];q('sh').textContent=shut(f[2]);q('iso').textContent=f[3].toLocaleString('en-US');q('f').textContent=f[4]?'f/'+Math.round(f[4]*10)/10:'Not recorded';q('sun').textContent=pct(lit(t,C));if(q('tmp')){let b=[0,0];for(let k=0;k<E.wx.length;k+=2)if(!k||Math.abs(E.wx[k]*60-t)<Math.abs(b[0]-t))b=[E.wx[k]*60,E.wx[k+1]];q('tmp').textContent=b[1]+'°F'}ck.textContent=clock(t,1);curve(t)}
    else{const t=mt<68.450?54841+mt:54911+(mt-68.2),k=Math.floor(t);if(k===last)return;last=k;q('sun').textContent=pct(lit(t,C));q('tot').textContent=t<C.c2?'in '+mmss(C.c2-t):t<=C.c3?mmss(C.c3-t)+' left':'ended '+mmss(t-C.c3)+' ago';ck.textContent=clock(t,1);curve(t)}};
  if('requestVideoFrameCallback'in HTMLVideoElement.prototype){const f=(n,m)=>{show(m.mediaTime);v.requestVideoFrameCallback(f)};v.requestVideoFrameCallback(f)}else v.addEventListener('timeupdate',()=>show(v.currentTime));
  new ResizeObserver(()=>{last=-1;show(v.currentTime||0)}).observe(cv);
  pp.addEventListener('click',()=>{src_(v);if(v.paused){v._user=0;v.play().catch(()=>{})}else{v._user=1;v.pause()}});const sy=()=>pp.textContent=v.paused?'Play':'Pause';v.addEventListener('play',sy);v.addEventListener('pause',sy)});
/* films with sound wait for a press, and quiet the background while they run */
$$('.vid:has(.big-play)').forEach(f=>{const v=$('video',f),b=$('.big-play',f);b.addEventListener('click',()=>{src_(v);v.controls=true;v.play().catch(()=>{});v.focus({preventScroll:true})});v.addEventListener('play',()=>{b.hidden=true;b.style.display='none';hushAudio()});v.addEventListener('pause',ambient);v.addEventListener('ended',()=>{b.style.display='';b.hidden=false;v.controls=false})});

/* ---------- the explainer: the scroll plays it, forward and back. The shown frame eases toward the scroll and blends its two neighbours ---------- */
const XG=$('#g-exp'),XS=$$('.stop',XG),X0=S.indexOf(XS[0]),inX=i=>i>=X0&&i<X0+XS.length;let Xp=null;
{const cv=$('.xst canvas'),x=cv.getContext('2d'),labs=$$('.xl span'),hint=$('.xh'),M=[84,268,399,514,665,782],IM={sd:[],sp:[]};
  let kind='',map=null,pos=0,goal=0,raf=0,last=0,drawn='',seen=false,intro=false,q=[],busy=0,py=0;
  const url=(k,i)=>A+'explainer/'+k+'/'+String(i).padStart(3,'0')+'.webp';
  const ok=i=>IM[kind][i]&&IM[kind][i]._ok,near=i=>{for(let d=0;d<map.length;d++){if(i>=d&&ok(map[i-d]))return map[i-d];if(i+d<map.length&&ok(map[i+d]))return map[i+d]}return -1};
  const pump=()=>{while(busy<8&&q.length){const i=q.shift(),k=kind;if(IM[k][i])continue;const m=IM[k][i]=new Image();busy++;m.src=url(k,i);const end=y=>{busy--;m._ok=y;if(y&&k===kind){drawn='';wake()}pump()};m.decode().then(()=>end(true),()=>end(!!m.naturalWidth))}};
  const load=()=>{const k=wide.matches?'sd':'sp';if(k===kind)return;kind=k;map=EXPMAP[k];cv.width=k==='sd'?1600:960;cv.height=k==='sd'?900:1200;drawn='';const u=new Set();for(let s=32;s>=1;s/=2)for(let i=0;i<map.length;i+=s)u.add(map[i]);q=[...u];pump()};
  const max=()=>Math.max(1,XG.offsetHeight-deck.clientHeight),edges=()=>{let y=0;const e=[0];XS.forEach((s,i)=>{y+=s.offsetHeight;e.push(i===XS.length-1?max()-deck.clientHeight*.18:y)});return e};
  const at=()=>deck.scrollTop-XG.offsetTop;
  const paint=()=>{const n=map.length,i=clamp(Math.floor(pos),0,n-1),a=ok(map[i])?map[i]:near(i);if(a<0)return;const b=i+1<n&&ok(map[i+1])&&ok(map[i])?map[i+1]:a;let f=a===b?0:Math.round((pos-i)*12)/12;const key=a+':'+b+':'+f;if(key!==drawn){drawn=key;x.globalAlpha=1;x.drawImage(IM[kind][a],0,0,cv.width,cv.height);if(f>0){x.globalAlpha=f;x.drawImage(IM[kind][b],0,0,cv.width,cv.height);x.globalAlpha=1}}
    labs.forEach(l=>{const r=l.dataset.f.split(',');l.classList.toggle('on',pos>=+r[0]&&pos<=+r[1])});hint.classList.toggle('off',at()>deck.clientHeight*.12)};
  /* where the film holds still, the scroll passes through quickly */
  const warp=(k,u)=>{const a=M[k],b=M[k+1]-1,w=i=>map[i]===map[i-1]?.15:1;let s=0,i;for(i=a+1;i<=b;i++)s+=w(i);let t=u*s;for(i=a+1;i<=b;i++){const v=w(i);if(t<=v)return i-1+t/v;t-=v}return b};
  const tick=t=>{raf=0;const dt=Math.min(60,t-last||16);last=t;const g=goal-pos;if(calm||Math.abs(g)<.04)pos=goal;else{const st=g*(1-Math.exp(-dt/95));pos+=intro?Math.min(st,dt*.055):st;if(intro&&Math.abs(goal-pos)<1)intro=false}paint();if(pos!==goal)raf=requestAnimationFrame(tick)};
  const wake=()=>{if(!raf&&map){last=performance.now();raf=requestAnimationFrame(tick)}};
  const track=()=>{const y=at(),h=deck.clientHeight,mx=max();if(y<-h*.45||y>mx+h*.45)return;load();const e=edges();let k=0;while(k<XS.length-1&&y>=e[k+1]-1)k++;const u=clamp((y-e[k])/(e[k+1]-e[k]),0,1);goal=calm?M[k+1]-2:warp(k,u);if(!seen){seen=intro=!calm&&y<h;pos=intro?0:goal;seen=true}if(y>h*.05)intro=false;wake();show(X0+k);py=clamp(y/mx,0,1)};
  deck.addEventListener('scroll',track,{passive:true});wide.addEventListener('change',()=>{if(kind){kind='';load();wake()}});
  /* keys and sideways swipes play to the end of a part, then rest */
  let an=0;const stop=()=>{cancelAnimationFrame(an);an=0},glide=(to,ms)=>{stop();const y0=at(),t0=performance.now(),f=t=>{const u=clamp((t-t0)/ms,0,1);deck.scrollTop=XG.offsetTop+y0+(to-y0)*(u<.5?2*u*u:1-2*(1-u)*(1-u));an=u<1?requestAnimationFrame(f):0};an=requestAnimationFrame(f)};let to=0;
  ['wheel','touchstart'].forEach(n=>deck.addEventListener(n,stop,{passive:true}));
  Xp={load,at,max,stop,place(p){deck.scrollTo({top:XG.offsetTop+p*max(),behavior:'instant'})},frac:()=>py,
    step(d){const y=an?to:at(),mx=max(),e=edges(),r=[0,...e.slice(1,-1).map(v=>v-4),mx],n=d>0?r.find(v=>v>y+6):r.filter(v=>v<y-6).pop();if(n===undefined)return false;to=n;if(calm)deck.scrollTop=XG.offsetTop+n;else glide(n,clamp(Math.abs(n-at())/deck.clientHeight*1500,700,2800));return true}};
  G.exp={near:load,leave(){stop()}}}

/* ---------- the timeline rail ---------- */
const rl=$('.rail'),rc=$$('li',rl);const railAt=()=>{const c=rl.scrollLeft+rl.clientWidth/2;let b=0,d=1e9;rc.forEach((l,i)=>{const q=Math.abs(l.offsetLeft+l.offsetWidth/2-c);if(q<d){d=q;b=i}});if(rl.scrollLeft<8)b=0;if(rl.scrollLeft>rl.scrollWidth-rl.clientWidth-8)b=rc.length-1;return b};
function railGo(d){const mx=rl.scrollWidth-rl.clientWidth,x=rl.scrollLeft,q=rc.map(l=>clamp(l.offsetLeft+l.offsetWidth/2-rl.clientWidth/2,0,mx)),t=d>0?q.find(v=>v>x+10):q.filter(v=>v<x-10).pop();if(t!==undefined)rl.scrollTo({left:t,behavior:calm?'instant':'smooth'})}
const railN=()=>{const i=railAt();$('.rbar span').textContent=(i+1)+' of '+rc.length;$('.rbar').style.setProperty('--rp',Math.max(.04,rl.scrollLeft/Math.max(1,rl.scrollWidth-rl.clientWidth)))};rl.addEventListener('scroll',railN,{passive:true});railN();$$('[data-rail]').forEach(b=>b.addEventListener('click',()=>railGo(+b.dataset.rail)));
{let x=0,s0=0,dn=false,mv=false;rl.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;dn=true;mv=false;x=e.clientX;s0=rl.scrollLeft});addEventListener('pointermove',e=>{if(!dn)return;if(Math.abs(e.clientX-x)>5){mv=true;rl.style.scrollSnapType='none'}rl.scrollLeft=s0-(e.clientX-x)});addEventListener('pointerup',()=>{if(dn){dn=false;rl.style.scrollSnapType=''}});rl.addEventListener('click',e=>{if(mv){e.preventDefault();e.stopPropagation();mv=false}},true);$$('img',rl).forEach(i=>i.draggable=false)}

/* ---------- on a phone, a wide photograph travels from one subject to the next ---------- */
const pan=(i,on)=>{const im=S[i]&&$('img[data-pan]',S[i]);if(!im)return;if(im._a){im._a.cancel();im._a=null}if(wide.matches){im.style.width='';im.style.transform='';im.classList.remove('pn');return}
  const f=()=>{const h=im.clientHeight,w=Math.max(innerWidth,h*im.naturalWidth/im.naturalHeight),[a,b]=im.dataset.pan.split(',').map(Number),m=w-innerWidth,T=k=>`translate3d(${(-k*m).toFixed(1)}px,0,0)`;im.classList.add('pn');im.style.width=w+'px';if(calm||!on){im.style.transform=T(calm?b:a);return}im.style.transform=T(a);im._a=im.animate([{transform:T(a)},{transform:T(b)}],{duration:S[i].id==='arc'?9000:7500,delay:700,easing:'cubic-bezier(.45,0,.15,1)',fill:'both'})};if(im.complete&&im.naturalWidth)f();else im.addEventListener('load',()=>{if(!on||cur===i)f()},{once:true})};

/* ---------- sound: always the reader's choice. Real audio from the lawn and the broadcast ---------- */
const snd=$('#snd'),sT=$('span',snd);let AX=null,son=false,held_=false;const TR={},vol={intro:.4,before:.4,crowd:.55,lawn:.9,after:.45,crickets:1,horn:1},file={intro:'nasa-intro',before:'bed-before',crowd:'bed-crowd',lawn:'lawn-sound',after:'bed-after',crickets:'nasa-crickets',horn:'nasa-airhorn'};
const tr=k=>{if(TR[k])return TR[k];const a=new Audio(A+file[k]+'.m4a');a.preload='auto';a.loop=/before|crowd|after/.test(k);const o={a,g:null};if(AX&&location.protocol!=='file:'){try{const n=AX.createMediaElementSource(a);o.g=AX.createGain();o.g.gain.value=0;n.connect(o.g);o.g.connect(AX.destination)}catch(e){o.g=null}}if(!o.g)a.volume=0;return TR[k]=o};
const fade=(k,v)=>{if(!TR[k]&&!v)return;const o=tr(k);if(v&&o.a.paused)o.a.play().catch(()=>{});if(o.g)o.g.gain.setTargetAtTime(v,AX.currentTime,.55);else o.a.volume=clamp(v,0,1);clearTimeout(o.t);if(!v)o.t=setTimeout(()=>o.a.pause(),2200)};
const bed=()=>{const s=S[cur];if(!s)return'';const a=+s.dataset.act;return a===1?'intro':a===2||a===3?'before':a===4?(s.id==='contact'||s.hasAttribute('data-hush')?'lawn':'crowd'):a===5?(s.id==='stage'?'after':'lawn'):a===6?(['iotd','laptop','team','lessons'].includes(s.id)?'after':''):''};
let bedNow='';function ambient(){if(held_&&$$('video').some(v=>!v.paused&&!v.muted))return;held_=false;const b=son&&!document.hidden?bed():'';Object.keys(vol).forEach(k=>{if(k==='crickets'||k==='horn')return;if(k===b){if(k!==bedNow&&/intro|lawn/.test(k)){try{tr(k).a.currentTime=0}catch(e){}}fade(k,vol[k])}else fade(k,0)});bedNow=b}
function hushAudio(){held_=true;Object.keys(TR).forEach(k=>fade(k,0));bedNow=''}
const cue=k=>{if(!son)return;const o=tr(k);try{o.a.currentTime=0}catch(e){}fade(k,vol[k])};
const setS=on=>{son=on;if(on){if(!AX)try{AX=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}AX&&AX.resume&&AX.resume()}snd.setAttribute('aria-pressed',on);sT.textContent=on?'Sound on':'Sound off';$('#go').textContent=on?'Sound is on. Swipe up':'Start with sound';ambient()};
snd.addEventListener('click',()=>setS(!son));$('#go').addEventListener('click',()=>{const w=son;setS(!son);if(!w)setTimeout(()=>{if(cur===0)go(1)},900)});document.addEventListener('visibilitychange',ambient);
/* real-time totality: the lawn as the light goes, the crickets, and the horn at third contact. Placed by hand, not synced to the second */
let lt=[];function liveSound(){lt.forEach(clearTimeout);lt=[];if(!son)setS(true);bedNow='lawn';fade('crowd',0);const l=tr('lawn');try{l.a.currentTime=30}catch(e){}fade('lawn',.9);const live=()=>B.classList.contains('live');lt.push(setTimeout(()=>live()&&(fade('lawn',0),fade('crowd',.4)),53e3),setTimeout(()=>live()&&cue('crickets'),76e3),setTimeout(()=>live()&&cue('horn'),1385e2))}

/* ---------- arriving on a screen ---------- */
const mt=$('meta[name=theme-color]'),dT=$('#dial .t'),mn=$('#mn'),co=$('#co'),chn=$('#chn');
const show=i=>{if(i===cur)return;const p=cur,s=S[i],o=S[p];cur=i;const g=s.closest('.g'),og=o&&o.closest('.g');
  if(o){o.classList.remove('on');EN[o.id]&&EN[o.id](false);if(og&&og!==g){const q=G[og.dataset.name];q&&q.leave(i-p)}$$('video',og&&og!==g?og:o).forEach(v=>{v.pause()});if(o.id==='inside')lt.forEach(clearTimeout)}
  s.classList.add('on');
  if(g){const st=$$('.stop',g),k=st.indexOf(s);g.dataset.step=k;g.classList.add('on');$$('.st',g).forEach(e=>{const j=+e.dataset.s;e.classList.toggle('on',j===k);e.classList.toggle('was',j<k);e.inert=j!==k});const q=G[g.dataset.name];q&&q.step&&q.step(k)}
  if(og&&og!==g)og.classList.remove('on');
  $$('video[data-loop]',s).forEach(v=>{src_(v);if(!calm&&!v._user)v.play().catch(()=>{});else if(calm)v.controls=true});
  $$('.cmp',s).forEach(c=>c._in());EN[s.id]&&EN[s.id](true);pan(p);pan(i,1);if(s.id==='ring')cue('horn');if(s.id==='felt')setTimeout(()=>S[cur]===s&&cue('crickets'),900);
  /* get the next few screens ready */
  for(let j=i-1;j<=i+3;j++){const n=S[j];if(!n)continue;$$('img[loading=lazy]',n.closest('.g')||n).forEach(m=>m.loading='eager');const gg=n.closest('.g');gg&&G[gg.dataset.name]&&G[gg.dataset.name].near&&G[gg.dataset.name].near();const rv=n.id==='ring'&&$('video',n);if(rv&&!rv.src){rv.src=wide.matches?rv.dataset.src.replace('burst','burst-wide'):rv.dataset.src;rv.preload='auto'}}if(i>=1)sunAll();
  /* light */
  const t=s.dataset.clock?+s.dataset.clock:null,L=t?sky(t):s.dataset.tone==='black'?0:1,s1=mix([3,5,12],[29,86,140],L),s2=mix([9,13,25],[84,136,184],L);B.style.setProperty('--s1',s1);B.style.setProperty('--s2',s2);const lt_=s.dataset.tone==='paper';B.classList.toggle('lt',lt_);B.classList.toggle('hush',s.hasAttribute('data-hush'));mt.content=lt_?'#f5f5f7':s.dataset.tone==='black'?'#000000':s1;
  /* the small Sun at the foot of the page tells the time */
  dT.textContent=when(s);chn.textContent=s.dataset.ch;const TT=t||(+s.dataset.act<4?40020:52900),TM=(JC.c2+JC.c3)/2,d=clamp((TT-TM)/(TT<TM?TM-JC.c1:JC.c4-TM)*2.03,-2.4,2.4);mn.setAttribute('cx',12-d*9);const tot=t>=JC.c2&&t<=JC.c3;co.setAttribute('opacity',tot?1:0);$('#dial').setAttribute('aria-label','Chapters. Now: '+s.dataset.ch+(when(s)?', '+when(s):''));
  AI.forEach((a,n)=>{PG[n].style.transform='scaleX('+(i<a[0]?0:i>a[a.length-1]?1:(i-a[0]+1)/a.length)+')'});
  let c=s;for(let j=i;j>=0&&S[j].dataset.act===s.dataset.act;j--)if(S[j].id){c=S[j];break}try{history.replaceState(null,'',i?'#'+c.id:location.pathname+location.search)}catch(e){}
  ambient()};
new Set(S.map(s=>s.closest('.g')).filter(Boolean)).forEach(g=>$$('.st',g).forEach(e=>{if(+e.dataset.s)e.inert=true}));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)show(S.indexOf(e.target))}),{root:deck,threshold:.55});
const h0=location.hash.slice(1),at0=h0&&S.findIndex(s=>s.id===h0);if(at0>0)S[at0].scrollIntoView({behavior:'instant'});else{B.classList.add('met');show_(IN);$('.icard',IN).focus({preventScroll:true})}
S.forEach((s,i)=>inX(i)||io.observe(s));addEventListener('hashchange',()=>{const i=S.findIndex(s=>s.id===location.hash.slice(1));if(i>=0&&i!==cur)go(i,1)});
addEventListener('resize',()=>{const i=cur;if(!show._p)show._p={v:Xp.frac()};S.forEach((s,j)=>pan(j,j===cur));clearTimeout(show._r);show._r=setTimeout(()=>{const p=show._p;show._p=null;inX(i)?Xp.place(p.v):go(i,1)},120)});S.forEach((s,i)=>i&&pan(i));
/* a screen whose words don't fit is allowed to scroll inside itself */
const fitS=()=>S.forEach(s=>{if(s.closest('.g')||s.matches('.moon,.photo,#wall,#plaza,#chart,#inside'))return;s.classList.remove('long');const cs=getComputedStyle(s),hi=s.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom),k=[...s.children].filter(c=>c.offsetHeight&&getComputedStyle(c).position!=='absolute');if(!k.length)return;const r=k.map(c=>[c.offsetTop,c.offsetTop+c.offsetHeight]);if(Math.max(...r.map(x=>x[1]))-Math.min(...r.map(x=>x[0]))>hi+3)s.classList.add('long')});
fitS();addEventListener('load',fitS);addEventListener('resize',fitS);document.fonts&&document.fonts.ready.then(fitS);
/* Low Power Mode on iPhones holds back films: the first touch starts them */
['touchend','keydown'].forEach(n=>addEventListener(n,()=>{const v=S[cur]&&$('video[data-loop]',S[cur]);if(v&&!calm&&!v._user&&v.paused)v.play().catch(()=>{})},{passive:true}));
}
