
(() => {
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const states=new WeakMap(),pending=new Set();
 const finish=(el,s)=>{if(s.frame)cancelAnimationFrame(s.frame);s.frame=0;el.textContent=s.format(s.value);s.done=true;pending.delete(el);numberObserver?.unobserve(el)};
 const numberObserver='IntersectionObserver'in window?new IntersectionObserver(entries=>{
   for(const e of entries){if(!e.isIntersecting)continue;const el=e.target,s=states.get(el);if(!s||s.done)continue;
     numberObserver.unobserve(el);if(reduced.matches||s.value===0){finish(el,s);continue}
     let start;const tick=now=>{if(states.get(el)!==s)return;if(start===undefined)start=now;
       const t=Math.min(1,(now-start)/850),v=Math.round(s.value*(1-Math.pow(1-t,3)));
       el.textContent=s.format(v);if(t<1&&!reduced.matches)s.frame=requestAnimationFrame(tick);else finish(el,s)};
     s.frame=requestAnimationFrame(tick);
   }
 },{threshold:.25}):null;
 function count(el,value,format){
   if(!el)return;const old=states.get(el);if(old?.frame)cancelAnimationFrame(old.frame);
   if(!Number.isSafeInteger(value)||value<0){numberObserver?.unobserve(el);pending.delete(el);states.delete(el);el.textContent='';return}
   const s={value,format,frame:0,done:!!old?.done};states.set(el,s);el.textContent=format(value);
   if(s.done||reduced.matches||!numberObserver){finish(el,s);return}
   pending.add(el);numberObserver.observe(el);
 }
 const chartSeen=new WeakSet(),chartWaiting=new WeakSet(),chartAnimations=new Set();
 const chartObserver='IntersectionObserver'in window?new IntersectionObserver(entries=>{
   for(const e of entries){if(!e.isIntersecting)continue;const card=e.target;chartObserver.unobserve(card);chartWaiting.delete(card);chartSeen.add(card);
     if(reduced.matches)continue;
     const animate=(node,frames,opts)=>{if(!node.animate)return;const a=node.animate(frames,opts);chartAnimations.add(a);a.finished.catch(()=>{}).finally(()=>chartAnimations.delete(a))};
     card.querySelectorAll('.audience-bar-fill').forEach((el,i)=>animate(el,[{transform:'scaleX(0)',transformOrigin:'left'},{transform:'scaleX(1)',transformOrigin:'left'}],{duration:700,delay:i*45,easing:'cubic-bezier(.2,.65,.3,1)',fill:'backwards'}));
     const svg=card.querySelector('.audience-donut svg');
     if(svg)animate(svg,[{opacity:.25,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:700,easing:'cubic-bezier(.2,.65,.3,1)'});
   }
 },{threshold:.2}):null;
 function charts(section){if(!chartObserver||reduced.matches)return;section.querySelectorAll('.audience-card:not([hidden])').forEach(card=>{if(!chartSeen.has(card)&&!chartWaiting.has(card)){chartWaiting.add(card);chartObserver.observe(card)}})}
 reduced.addEventListener?.('change',()=>{if(reduced.matches){for(const el of [...pending]){const s=states.get(el);if(s)finish(el,s)}for(const a of chartAnimations)a.cancel()}});
 window.AJDRefinements={count,charts};
 function navigation(){
   const header=document.querySelector('.site-header,.collab-header'),nav=header?.querySelector('nav');if(!nav)return;
   const mobile=matchMedia('(max-width: 700px)');
   let menu=header.querySelector('.menu-toggle');
   const newMenu=!menu;
   if(newMenu){menu=document.createElement('button');menu.type='button';menu.className='menu-toggle';menu.setAttribute('aria-label','Toggle navigation');menu.setAttribute('aria-expanded','false');header.insertBefore(menu,nav)}
   nav.id=nav.id||'ajd-primary-navigation';menu.setAttribute('aria-controls',nav.id);
   menu.classList.add('ajd-menu-toggle');nav.classList.add('ajd-mobile-menu');
   menu.replaceChildren(Object.assign(document.createElement('span'),{className:'ajd-menu-icon'}));
   menu.firstElementChild.setAttribute('aria-hidden','true');
   const setMenu=open=>{nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close navigation':'Open navigation')};
   setMenu(false);
   menu.addEventListener('click',()=>setMenu(!nav.classList.contains('open')));
   nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
   document.addEventListener('pointerdown',e=>{if(mobile.matches&&nav.classList.contains('open')&&!header.contains(e.target))setMenu(false)});
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobile.matches&&nav.classList.contains('open')){setMenu(false);menu.focus({preventScroll:true})}});
   mobile.addEventListener?.('change',()=>setMenu(false));
   const track=document.createElement('span'),fill=document.createElement('span');track.className='ajd-scroll-track';fill.className='ajd-scroll-fill';track.setAttribute('aria-hidden','true');track.append(fill);header.append(track);
   const topButton=document.createElement('button');topButton.type='button';topButton.className='ajd-back-top';topButton.setAttribute('aria-label','Back to top');topButton.tabIndex=-1;
   topButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>';
   document.body.append(topButton);
   topButton.addEventListener('click',()=>{setMenu(false);const brand=header.querySelector('.wordmark,.collab-brand');brand?.focus({preventScroll:true});window.scrollTo({top:0,behavior:reduced.matches?'auto':'smooth'})});
   const links=[...nav.querySelectorAll('a')],sections=links.map(a=>({a,el:a.getAttribute('href')?.startsWith('#')?document.getElementById(a.getAttribute('href').slice(1)):null})).filter(x=>x.el);
   const indicator=document.createElement('span');indicator.className='nav-indicator';indicator.setAttribute('aria-hidden','true');nav.append(indicator);nav.classList.add('nav-motion-ready');
   let active=null,over=null,frame=0,compact=false;
   let indicatorKey='';
   function draw(a){if(mobile.matches||!a||!a.getClientRects().length){if(indicatorKey!=='hidden'){indicator.style.opacity='0';indicatorKey='hidden'}return}const r=a.getBoundingClientRect(),n=nav.getBoundingClientRect();const width=Math.round(r.width*10)/10,x=Math.round((r.left-n.left)*10)/10,key=width+':'+x;if(key===indicatorKey)return;indicatorKey=key;indicator.style.width=width+'px';indicator.style.transform='translateX('+x+'px)';indicator.style.opacity='1'}
   function refresh(){frame=0;const y=window.scrollY,viewport=window.innerHeight,docHeight=document.documentElement.scrollHeight;
     const scrollRange=Math.max(0,docHeight-viewport);
     const editing=document.activeElement?.matches('input,textarea,select,[contenteditable=true]');
     const showTop=y>Math.max(480,viewport*.8)&&!editing;
     let next=null;const threshold=header.getBoundingClientRect().bottom+Math.min(140,viewport*.2);
     for(const {a,el} of sections)if(el.getBoundingClientRect().top<=threshold)next=a;
     if(sections.length&&viewport+y>=docHeight-8)next=sections[sections.length-1].a;
     if(!sections.length&&document.body.classList.contains('product-archive'))next=links[0];
     if(!compact&&y>120){compact=true;header.classList.add('is-compact')}else if(compact&&y<50){compact=false;header.classList.remove('is-compact')}
     fill.style.transform='scaleX('+(scrollRange?Math.max(0,Math.min(1,y/scrollRange)):0)+')';
     topButton.classList.toggle('is-visible',showTop);topButton.tabIndex=showTop?0:-1;
     if(next!==active){active=next;links.forEach(a=>{a.classList.toggle('is-current',a===active);if(a===active&&sections.some(x=>x.a===a))a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}
     draw(over||active);
   }
   const schedule=()=>{if(!frame)frame=requestAnimationFrame(refresh)};
   links.forEach(a=>{a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){over=a;draw(a)}});a.addEventListener('focus',()=>{over=a;draw(a)});a.addEventListener('blur',()=>{over=null;draw(active)})});
   nav.addEventListener('pointerleave',()=>{over=null;draw(active)});
   window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);header.addEventListener('transitionend',schedule);
   if('ResizeObserver'in window){const observer=new ResizeObserver(schedule);observer.observe(nav);observer.observe(document.body)}
   document.addEventListener('focusin',schedule);document.addEventListener('focusout',schedule);
   window.visualViewport?.addEventListener('resize',schedule);
   window.addEventListener('pageshow',schedule);
   document.fonts?.ready.then(schedule);refresh();
 }
 function gallery(){
   const dialog=document.querySelector('.image-lightbox');if(!dialog)return;
   const stage=dialog.querySelector('.lightbox-stage'),main=stage.querySelector('.lightbox-image:not(.lightbox-previous-image)'),old=stage.querySelector('.lightbox-previous-image'),strip=dialog.querySelector('.lightbox-thumbnails'),counter=dialog.querySelector('.lightbox-counter'),prev=dialog.querySelector('.lightbox-previous'),next=dialog.querySelector('.lightbox-next'),close=dialog.querySelector('.lightbox-close');
   const photos=[...document.querySelectorAll('.visual-food img,.product-set-grid img,.hero-photo-front img,.archive-grid img')];
   let items=[],index=0,serial=0,opener=null,start=null,animation=null,upgradeTimer=0;
   const originalLink=document.createElement('a');originalLink.className='lightbox-original';originalLink.textContent='Original ↗';originalLink.target='_blank';originalLink.rel='noopener noreferrer';originalLink.setAttribute('aria-label','Open original full-resolution photograph in a new tab');originalLink.hidden=true;dialog.append(originalLink);
   const quality=document.createElement('span');quality.className='lightbox-quality';quality.setAttribute('role','status');quality.hidden=true;dialog.append(quality);
   const stopAnimation=()=>{animation?.cancel();animation=null;old.style.opacity='0'};
   const loadImage=url=>new Promise((resolve,reject)=>{const img=new Image();img.decoding='async';img.onload=()=>resolve(url);img.onerror=()=>reject(Error('Image unavailable'));img.src=url;if(img.complete){if(img.naturalWidth)resolve(url);else reject(Error('Image unavailable'))}});
   function select(n,initial=false){
     if(!items.length)return;index=(n+items.length)%items.length;const id=++serial,item=items[index];stopAnimation();
     if(!initial&&main.complete&&main.naturalWidth&&main.getAttribute('src')){old.src=main.currentSrc||main.src;old.style.opacity='1'}
     main.src=item.thumb;main.alt=item.alt;quality.hidden=false;quality.textContent='Loading HD…';
     if(!initial&&!reduced.matches&&old.animate&&old.style.opacity==='1'){animation=old.animate([{opacity:1},{opacity:0}],{duration:340,easing:'cubic-bezier(.2,.65,.3,1)',fill:'forwards'});animation.finished.then(()=>{if(id===serial){old.style.opacity='0';animation?.cancel();animation=null;old.removeAttribute('src')}}).catch(()=>{})}else old.style.opacity='0';
     clearTimeout(upgradeTimer);originalLink.href=item.full;originalLink.hidden=false;
     // Let the immediate thumbnail paint first; avoid heavy requests during rapid swipes.
     upgradeTimer=setTimeout(async()=>{
       if(id!==serial||!dialog.open)return;
       try{
         const url=await loadImage(item.screen);
         if(id===serial&&dialog.open){main.src=url;quality.textContent='HD'}
       }catch{if(id===serial&&dialog.open){quality.textContent='Preview · Original available'}}
       // The full-resolution original is deliberately loaded only by the visitor's explicit action.
     },160);
     counter.textContent=(index+1)+' / '+items.length;
     [...strip.children].forEach((button,i)=>{if(i===index)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current')});
     const selected=strip.children[index];if(selected&&!strip.hidden){const left=selected.offsetLeft-strip.clientWidth/2+selected.offsetWidth/2;strip.scrollTo({left:Math.max(0,left),behavior:reduced.matches?'auto':'smooth'})}
   }
   function open(photo){
     if(dialog.open)return;
     const group=photo.closest('.product-set-grid,.visual-food,.archive-grid');
     const groupPhotos=group?[...group.querySelectorAll('img')]:[photo];
     const featured=photo.ajdFeaturedPhotos;
     items=featured||groupPhotos.map(p=>{const full=p.dataset.full||p.currentSrc||p.src;return {thumb:p.classList.contains('hero-highlight-front')?p.src:(p.currentSrc||p.src),full,screen:p.dataset.screen||full.replace(/\.jpe?g$/i,'-screen.webp'),alt:p.alt}});opener=photo;
     strip.replaceChildren();const single=items.length<2;strip.hidden=single;prev.hidden=single;next.hidden=single;dialog.classList.toggle('is-single',single);
     if(!single)items.forEach((item,i)=>{const b=document.createElement('button'),img=new Image();b.type='button';b.setAttribute('aria-label','View photograph '+(i+1));img.src=item.thumb;img.alt='';img.decoding='async';img.loading='lazy';b.append(img);b.onclick=()=>select(i);strip.append(b)});
     dialog.showModal();document.body.classList.add('ajd-gallery-open');select(featured?Math.max(0,featured.findIndex(item=>item.thumb===photo.getAttribute('src'))):groupPhotos.indexOf(photo),true);close.focus({preventScroll:true});
   }
   photos.forEach(photo=>{photo.classList.add('zoomable-photo');photo.tabIndex=0;photo.setAttribute('role','button');photo.setAttribute('aria-label','View larger: '+photo.alt);photo.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();open(photo)});photo.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();open(photo)}})});
   prev.onclick=()=>select(index-1);next.onclick=()=>select(index+1);close.onclick=()=>dialog.close();
   dialog.addEventListener('keydown',e=>{if(items.length>1&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();select(index+(e.key==='ArrowRight'?1:-1))}});
   stage.addEventListener('touchstart',e=>{start=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
   stage.addEventListener('touchend',e=>{if(start&&e.changedTouches.length){const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(items.length>1&&Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy)*1.25)select(index+(dx<0?1:-1))}start=null},{passive:true});
   stage.addEventListener('touchcancel',()=>{start=null},{passive:true});
   dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
   dialog.addEventListener('close',()=>{document.body.classList.remove('ajd-gallery-open');quality.hidden=true;++serial;clearTimeout(upgradeTimer);originalLink.hidden=true;originalLink.removeAttribute('href');stopAnimation();main.removeAttribute('src');old.removeAttribute('src');strip.replaceChildren();items=[];if(opener?.isConnected)opener.focus({preventScroll:true});opener=null});
   reduced.addEventListener?.('change',()=>{if(reduced.matches)stopAnimation()});
 }
 const init=()=>{navigation();gallery()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
