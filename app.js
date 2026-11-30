'use strict';
const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const sections=all('main section'), links=all('nav a'), dialog=one('dialog'), stage=one('#stage'), slides=one('#slides');
let current=0, activeMedia=0, presenting=false, scale=1, dx=0, dy=0, frame=0, timer;
const pointers=new Map();
function notice(msg){one('#status').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>one('#status').textContent='',2200)}
function mark(i){
 current=i;
 sections.forEach((s,k)=>s.classList.toggle('current',i===k));
 links.forEach(a=>{if(a.hash==='#'+sections[i].id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
 const nav=one('nav'),link=links.find(a=>a.hash==='#'+sections[i].id);
 if(link&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft+=link.getBoundingClientRect().left-nav.getBoundingClientRect().left-12;
 slides.querySelector('output').textContent=(i+1)+' / '+sections.length;
}
function sync(){frame=0;if(presenting)return;const top=118;
 let i=sections.findLastIndex(s=>s.getBoundingClientRect().top<=top);
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-3){
   const linked=sections.findIndex(s=>location.hash==='#'+s.id&&s.getBoundingClientRect().top>=top-2&&s.getBoundingClientRect().top<innerHeight);
   i=linked>=0?linked:sections.length-1;
 }
 mark(Math.max(0,i))}
addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(sync)},{passive:true});
addEventListener('resize',sync);
function jump(i){i=(i+sections.length)%sections.length;all("article video").forEach(v=>v.pause());mark(i);history.replaceState(null,'','#'+sections[i].id);window.scrollTo({top:0,behavior:'instant'})}
let detailStates=[];
async function presentation(on){
 if(on===presenting)return;presenting=on;document.body.classList.toggle('present',on);slides.hidden=!on;
 if(on){detailStates=all("main details").map(el=>[el,el.open]);detailStates.forEach(([el])=>el.open=!el.classList.contains("visual-cues"));jump(current);try{await document.documentElement.requestFullscreen?.()}catch{}}
 else{detailStates.forEach(([el,open])=>el.open=open);detailStates=[];if(document.fullscreenElement===document.documentElement)await document.exitFullscreen().catch(()=>{});sections[current].scrollIntoView({behavior:'instant'})}
}
document.addEventListener('play',ev=>{if(ev.target.tagName==='VIDEO')all('video').forEach(v=>{if(v!==ev.target&&v.readyState){v.pause();v.dataset.resume=String(v.currentTime);v.load()}})},true);
document.addEventListener('loadedmetadata',ev=>{const v=ev.target;if(v.tagName==='VIDEO'&&v.dataset.resume){v.currentTime=Number(v.dataset.resume);delete v.dataset.resume}},true);
function clean(){const v=stage.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load()}stage.replaceChildren();pointers.clear()}
function paint(){const img=stage.querySelector('img');if(!img)return;
 const rect=stage.getBoundingClientRect(),fit=Math.min(rect.width/(img.naturalWidth||rect.width),rect.height/(img.naturalHeight||rect.height));
 if(!img.naturalWidth||!img.naturalHeight)return;
 img.style.width=(img.naturalWidth*fit)+'px';img.style.height=(img.naturalHeight*fit)+'px';
 const cap=(n,max)=>Math.max(-Math.max(max,0),Math.min(Math.max(max,0),n));
 dx=cap(dx,((img.naturalWidth||0)*fit*scale-rect.width)/2);dy=cap(dy,((img.naturalHeight||0)*fit*scale-rect.height)/2);
 img.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';img.style.cursor=scale>1?'grab':'zoom-in'}
new ResizeObserver(paint).observe(stage);
function zoom(n){scale=Math.min(8,Math.max(1,n));paint()}
function show(i){
 clean();activeMedia=i;const a=media[i];one('#caption').textContent=a.title;
 const dl=one('#media-download');dl.hidden=!a.canDownload;dl.href=a.original||a.src;dl.download=a.file.split('/').pop();
 for(const id of ['plus','minus','reset'])one('[data-action="'+id+'"]').hidden=a.video;
 if(!dialog.open)dialog.showModal();
 const el=document.createElement(a.video?'video':'img');if(a.video){el.controls=true;el.playsInline=true;el.preload='metadata';el.poster=a.thumb}else{el.alt=a.description||a.title;el.draggable=false;el.addEventListener('load',paint,{once:true})}
 stage.append(el);el.src=a.src;dx=dy=0;zoom(1);
}
function cycle(n){const same=media.map((a,i)=>a.video===media[activeMedia].video?i:-1).filter(i=>i>=0);show(same[(same.indexOf(activeMedia)+n+same.length)%same.length])}
dialog.addEventListener('close',clean);
stage.addEventListener('wheel',ev=>{if(!stage.querySelector('img'))return;ev.preventDefault();zoom(scale*Math.exp(-ev.deltaY*.002))},{passive:false});
const distance=pts=>Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
stage.addEventListener('pointerdown',ev=>{if(!stage.querySelector('img'))return;stage.setPointerCapture(ev.pointerId);pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})});
stage.addEventListener('pointermove',ev=>{if(!pointers.has(ev.pointerId))return;const old=[...pointers.values()],prev=pointers.get(ev.pointerId);pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});if(pointers.size===2){const before=distance(old);if(before)zoom(scale*distance([...pointers.values()])/before)}else if(pointers.size===1&&scale>1){dx+=ev.clientX-prev.x;dy+=ev.clientY-prev.y;paint()}});
for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,e=>pointers.delete(e.pointerId));
async function copy(url){try{await navigator.clipboard.writeText(url)}catch{const input=document.createElement('textarea');input.value=url;document.body.append(input);input.select();const ok=document.execCommand('copy');input.remove();if(!ok){prompt('Salin tautan',url);return}}notice('Tautan disalin')}
const base=()=>location.href.split('#')[0];
let opened=[];
addEventListener('beforeprint',()=>{opened=all('details:not([open])');opened.forEach(d=>d.open=true);all('img[loading]').forEach(im=>im.loading='eager')});
addEventListener('afterprint',()=>opened.forEach(d=>d.open=false));
function theme(dark){document.body.classList.toggle('dark',dark);one('[data-action=theme]').setAttribute('aria-pressed',String(dark))}
try{theme((localStorage.getItem('theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'))==='dark')}catch{theme(false)}
document.addEventListener('click',async ev=>{
 const summary=ev.target.closest('.visual-cues > summary');
 if(summary){
   ev.preventDefault();
   const card=summary.closest('article');
   const rowTop=card.getBoundingClientRect().top;
   const peers=Array.from(card.parentElement.children).filter(item=>Math.abs(item.getBoundingClientRect().top-rowTop)<2);
   const open=!summary.parentElement.open;
   for(const peer of peers)peer.querySelector('.visual-cues').open=open;
   return;
 }
 const full=ev.target.closest('.clip-full');
 if(full){const video=full.parentElement.querySelector('video');try{if(video.requestFullscreen)await video.requestFullscreen();else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();else notice('Layar penuh tidak tersedia di browser ini')}catch{notice('Gunakan kontrol layar penuh pemutar')}return}
 const anchor=ev.target.closest('a[href^="#"]');if(presenting&&anchor){const i=sections.findIndex(s=>'#'+s.id===anchor.hash);if(i>=0){ev.preventDefault();jump(i);return}}
 const ref=ev.target.closest('[data-media]');if(ref){show(Number(ref.dataset.media));return}
 const btn=ev.target.closest('[data-action]');if(!btn)return;const action=btn.dataset.action;
 switch(action){
 case 'theme':theme(!document.body.classList.contains('dark'));try{localStorage.setItem('theme',document.body.classList.contains('dark')?'dark':'light')}catch{}break;
 case 'share':if(navigator.share){try{await navigator.share({title:document.title,url:base()})}catch(err){if(err.name!=='AbortError')await copy(base())}}else await copy(base());break;
 case 'section':await copy(base()+'#'+btn.closest('section').id);break;
 case 'copy':await copy(base());break;
 case 'print':all('img[loading]').forEach(im=>im.loading='eager');await Promise.all(all('img').map(im=>im.decode().catch(()=>{})));window.print();break;
 case 'present':await presentation(!presenting);break;
 case 'exit':await presentation(false);break;
 case 'next':case 'prev':jump(current+(action==='next'?1:-1));break;
 case 'back':case 'forward':cycle(action==='back'?-1:1);break;
 case 'close':dialog.close();break;
 case 'plus':zoom(scale*1.5);break;
 case 'minus':zoom(scale/1.5);break;
 case 'reset':zoom(1);break;
 case 'full':try{if(document.fullscreenElement===stage)await document.exitFullscreen();else await stage.requestFullscreen()}catch{notice('Gunakan kontrol layar penuh pada pemutar')}break;
 }});
document.addEventListener('keydown',ev=>{if(dialog.open){if(ev.target.tagName==='VIDEO')return;if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();cycle(ev.key==='ArrowLeft'?-1:1)}return}
 if(!presenting||ev.target.tagName==='VIDEO')return;if(ev.key==='Escape')presentation(false);
 if(['ArrowLeft','ArrowRight','PageUp','PageDown'].includes(ev.key)){ev.preventDefault();jump(current+(['ArrowLeft','PageUp'].includes(ev.key)?-1:1))}});
document.addEventListener('fullscreenchange',()=>{if(presenting&&!document.fullscreenElement&&!dialog.open)presentation(false)});
let swipe=null;
document.addEventListener('touchstart',e=>{swipe=presenting&&!dialog.open&&e.touches.length===1&&!e.target.closest('a,button,summary,video')?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
function clearSwipe(){sections[current].style.transform='';swipe=null}
document.addEventListener('touchmove',e=>{if(!swipe)return;if(e.touches.length!==1){clearSwipe();return}const x=e.touches[0].clientX-swipe.x,y=e.touches[0].clientY-swipe.y;if(Math.abs(y)>15&&Math.abs(y)>Math.abs(x)){clearSwipe();return}if(Math.abs(x)>12){e.preventDefault();sections[current].style.transform='translateX('+x*.14+'px)'}},{passive:false});
document.addEventListener('touchend',e=>{if(!swipe)return;const x=e.changedTouches[0].clientX-swipe.x,y=e.changedTouches[0].clientY-swipe.y;clearSwipe();if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.4){document.body.style.setProperty('--shift',x<0?'32px':'-32px');jump(current+(x<0?1:-1))}},{passive:true});
document.addEventListener('touchcancel',clearSwipe);
sync();