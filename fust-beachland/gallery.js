(function(){
  var D=window.FUST||[], N=D.length;
  function id(n){return ('00'+n).slice(-3);}
  function big(n){return 'photos/fust-'+id(n)+'.jpg';}
  function thumb(n){return 'thumbs/fust-'+id(n)+'.jpg';}
  function dlname(n){return 'Fust-Beachland-2026-03-17-'+id(n)+'.jpg';}
  function alt(n){return 'Fust performing at Beachland, March 17, 2026. Photograph '+n+' of '+N+'.';}
  var best=D.filter(function(d){return d.r>=4;}), set=D.filter(function(d){return d.r===3;}), more=D.filter(function(d){return d.r<=2;});
  var order=best.concat(set,more);
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Carousel (same motion as the ramidaud.com photography viewer): the photo on stage is full size and level;
  // its neighbours sit smaller, lower, tilted and faded at the sides, and roll onto the stage as you move.
  function Carousel(track,list,size,onShow){
    var n=list.length, cur=0, last={}, els=[];
    list.forEach(function(d,i){
      var s=document.createElement('div'); s.className='car-slide';
      var im=new Image(); im.alt=alt(d.n); im.decoding='async'; s.appendChild(im);
      s.addEventListener('click',function(){var o=+s.getAttribute('data-o'); if(o)go(cur+o); else if(api.onCentre)api.onCentre(cur);});
      track.appendChild(s); els.push(s);
    });
    function off(i){var o=i-cur; if(o>n/2)o-=n; if(o<-n/2)o+=n; return o;}
    function place(){
      var z=size(), W=z.w, H=W/1.5, vw=z.vw, S=[1,.7,.5,.4], X=[0], g=vw*.025, q;
      for(q=1;q<4;q++)X[q]=X[q-1]+W*S[q-1]/2+W*S[q]/2+g;
      track.style.setProperty('--w',W+'px'); track.style.setProperty('--h',H+'px');
      els.forEach(function(s,i){
        var o=off(i), a=Math.abs(o), sg=o<0?-1:1, vis=a<=2, aa=Math.min(a,3);
        var jump=(last[i]===undefined)||Math.abs(last[i]-o)>1;
        s.style.transition=jump||reduce?'none':'';
        s.style.transform='translate(-50%,-50%) translate3d('+(sg*X[aa]).toFixed(1)+'px,'+(aa*H*.06).toFixed(1)+'px,0) rotate('+(Math.max(-3,Math.min(3,o))*2.2)+'deg) scale('+S[aa]+')';
        s.style.opacity=a===0?1:(a===1?.42:(a===2?.16:0));
        s.style.zIndex=10-aa; s.setAttribute('data-o',vis?o:0);
        s.classList.toggle('on',a===0); s.classList.toggle('side',a>0&&vis);
        s.style.visibility=vis?'visible':'hidden';
        if(vis){var im=s.firstChild; if(!im.src)im.src=big(list[i].n);}
        last[i]=o;
      });
    }
    function go(p){cur=(p+n)%n; place(); if(onShow)onShow(cur,list[cur]);}
    var api={go:go,place:function(){last={};place();},cur:function(){return cur;},reset:function(){last={};},onCentre:null};
    return api;
  }

  // Every photo is shown whole: same 3:2 shape as the print, white border included, never cropped.
  function tile(d,src,cls,eager){
    var f=document.createElement('figure'); f.className='tile rv '+(cls||'');
    var b=document.createElement('button'); b.type='button'; b.setAttribute('data-pos',order.indexOf(d));
    b.setAttribute('aria-label','Enlarge photograph '+d.n+' of '+N);
    var im=new Image(); im.src=src; im.alt=alt(d.n); im.decoding='async'; im.loading=eager?'eager':'lazy'; im.width=1500; im.height=1000;
    b.appendChild(im); f.appendChild(b);
    var a=document.createElement('a'); a.className='dlp'; a.href=big(d.n); a.setAttribute('download',dlname(d.n));
    a.innerHTML='Download<span class="sr"> photograph '+d.n+'</span>'; f.appendChild(a);
    return f;
  }

  // hero: the same rolling carousel as the viewer, as the page's header
  var heroList=best.concat(set.slice(0,8)), hs=document.getElementById('hero-stage');
  var hero=Carousel(document.getElementById('hero-track'),heroList,function(){var vw=innerWidth; return {vw:vw,w:Math.min(vw*(vw<700?.84:.6),hs.clientHeight*1.42)};});
  hero.onCentre=function(i){open(order.indexOf(heroList[i]),hs.querySelector('.car-slide.on'));};
  hero.go(0);
  var auto=null; function play(){stop(); if(!reduce)auto=setInterval(function(){if(lb.hidden&&!document.hidden)hero.go(hero.cur()+1);},5200);} function stop(){clearInterval(auto);}
  hs.addEventListener('mouseenter',stop); hs.addEventListener('mouseleave',play); hs.addEventListener('focusin',stop);
  document.getElementById('hero-prev').onclick=function(){hero.go(hero.cur()-1);};
  document.getElementById('hero-next').onclick=function(){hero.go(hero.cur()+1);};
  var hx=null; hs.addEventListener('touchstart',function(e){hx=e.touches[0].clientX; stop();},{passive:true});
  hs.addEventListener('touchend',function(e){if(hx===null)return; var dx=e.changedTouches[0].clientX-hx; if(Math.abs(dx)>40)hero.go(hero.cur()+(dx<0?1:-1)); hx=null; play();});
  addEventListener('resize',function(){hero.place();});
  play();

  // best: one at a time, as large as the screen allows
  var bx=document.getElementById('best'), bf=document.createDocumentFragment();
  best.forEach(function(d,i){bf.appendChild(tile(d,big(d.n),'',i<1));}); bx.appendChild(bf);

  // set: editorial rhythm of full, pairs, threes and offset singles (all 3:2, so rows line up)
  var pat=[['full'],['h','h'],['t','t','t'],['off'],['h','h'],['t','t','t']];
  var sx=document.getElementById('set'), sf=document.createDocumentFragment(), k=0, p=0;
  while(k<set.length){
    var row=pat[p%pat.length]; p++;
    row.forEach(function(c){ if(k>=set.length)return; var d=set[k++]; sf.appendChild(tile(d,c==='t'?thumb(d.n):big(d.n),c)); });
  }
  sx.appendChild(sf);

  // more: compact grid
  var mx=document.getElementById('more'), mf=document.createDocumentFragment();
  more.forEach(function(d){mf.appendChild(tile(d,thumb(d.n),''));}); mx.appendChild(mf);

  // reveal on scroll
  var rv=document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in'); io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px',threshold:.05});
    rv.forEach(function(el){io.observe(el);});
  } else rv.forEach(function(el){el.classList.add('in');});

  // viewer: white backdrop to match the print borders, using the same carousel
  var lb=document.getElementById('lb'), cap=document.getElementById('lb-cap'), dl=document.getElementById('lb-dl'), opener=null;
  var view=Carousel(document.getElementById('lb-track'),order,function(){var vw=innerWidth, vh=innerHeight; return {vw:vw,w:Math.min(vw*(vw<700?.9:.74),(vh-150)*1.5)};},function(i,d){cap.textContent='Fust / Beachland / '+(i+1)+' of '+N; dl.href=big(d.n); dl.setAttribute('download',dlname(d.n));});
  function show(p){view.go(p);}
  function open(pos,el){opener=el; view.reset(); lb.hidden=false; document.body.style.overflow='hidden'; show(pos); document.getElementById('lb-close').focus();}
  function close(){lb.hidden=true; document.body.style.overflow=''; if(location.hash.indexOf('#photo-')===0)history.replaceState(null,'',location.pathname); if(opener)opener.focus();}
  document.addEventListener('click',function(e){var b=e.target.closest('button[data-pos]'); if(b)open(+b.getAttribute('data-pos'),b);});
  document.getElementById('lb-close').onclick=close;
  document.getElementById('lb-prev').onclick=function(){show(view.cur()-1);};
  document.getElementById('lb-next').onclick=function(){show(view.cur()+1);};
  lb.addEventListener('click',function(e){if(e.target===lb||e.target.id==='lb-track')close();});
  addEventListener('resize',function(){if(!lb.hidden)view.place();});
  document.addEventListener('keydown',function(e){if(lb.hidden)return; if(e.key==='Escape')close(); else if(e.key==='ArrowLeft')show(view.cur()-1); else if(e.key==='ArrowRight')show(view.cur()+1);});
  var tx=null; lb.addEventListener('touchstart',function(e){tx=e.touches[0].clientX;},{passive:true});
  lb.addEventListener('touchend',function(e){if(tx===null)return; var dx=e.changedTouches[0].clientX-tx; if(Math.abs(dx)>50)show(view.cur()+(dx<0?1:-1)); tx=null;});

  // share: the phone's share sheet where there is one, otherwise copy the link
  var toast=document.getElementById('toast'), tt;
  function note(t){toast.textContent=t; toast.classList.add('on'); clearTimeout(tt); tt=setTimeout(function(){toast.classList.remove('on');},2400);}
  function share(url,title){
    if(navigator.share){navigator.share({title:title,text:'Live photographs of Fust at Beachland by Rami Daud',url:url}).catch(function(){}); return;}
    var done=function(){note('Link copied');}, fail=function(){prompt('Copy this link',url);};
    if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(url).then(done,fail); else fail();
  }
  var PAGE='https://ramidaud.com/fust-beachland/';
  document.getElementById('share').onclick=function(){share(PAGE,'Fust at Beachland, March 17, 2026');};
  document.getElementById('lb-share').onclick=function(){var i=view.cur(); share(PAGE+'#photo-'+(i+1),'Fust at Beachland, photo '+(i+1)+' of '+N);};
  // a #photo-N link opens that photo in the viewer
  var m=/^#photo-(\d+)$/.exec(location.hash); if(m){var pn=+m[1]-1; if(pn>=0&&pn<N)setTimeout(function(){open(pn,null);},50);}

  // theme
  var tb=document.getElementById('theme'), root=document.documentElement;
  function lab(){var d=root.getAttribute('data-theme')==='dark'; tb.textContent=d?'Light':'Dark'; tb.setAttribute('aria-label','Switch to '+(d?'light':'dark')+' theme');}
  tb.onclick=function(){var n=root.getAttribute('data-theme')==='dark'?'light':'dark'; root.setAttribute('data-theme',n); try{localStorage.setItem('fust-theme',n);}catch(e){} lab();}; lab();

  var zs=document.getElementById('zipsize'); if(zs) zs.textContent='(44 MB)';
})();
