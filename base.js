// Piezas compartidas por la portada, la galería y las páginas de proyecto.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const {marca,colab,proyectos}=CN,RAIZ=document.body.dataset.raiz||'';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HOVER=matchMedia('(hover:hover)').matches,CALMA=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lim=v=>Math.min(1,Math.max(0,v)),mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const WA=`https://wa.me/${marca.wa}?text=${encodeURIComponent('Hola, vi su portafolio y quiero cotizar un proyecto.')}`;

$('#nav').innerHTML=`<a class="lg" href="${RAIZ}index.html" aria-label="Cuadro Negro, inicio"><img src="${RAIZ}icono.svg" alt=""></a><a href="${RAIZ}index.html#proyectos">Proyectos</a><a class="srv" href="${RAIZ}index.html#servicios">Servicios</a><a href="${RAIZ}galeria.html">Galería</a><a class="cta" href="${WA}" target="_blank" rel="noopener">Cotizar</a>`;
$('footer').innerHTML=`<span>© ${new Date().getFullYear()} Cuadro Negro · Productora audiovisual · ${esc(marca.lugar)}</span><span><a href="https://instagram.com/${esc(marca.ig)}" target="_blank" rel="noopener">@${esc(marca.ig)}</a> &nbsp; <a href="mailto:${esc(marca.mail)}">${esc(marca.mail)}</a></span>`;

// crédito de una productora aliada: nombre solo, o enlace si está autorizado
function aliado(id){const c=colab[id];if(!c)return'';const u=c.contacto||c.redes;
  return u?`<a href="${esc(u)}" target="_blank" rel="noopener" style="text-decoration:underline;text-underline-offset:4px">${esc(c.nombre)}</a>`:esc(c.nombre)}

const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.1});
const ver=(r=document)=>$$('.rv,.lines',r).forEach(e=>io.observe(e));

// reproducción: al pasar el cursor en computadora, al estar en pantalla en celular
function vivo(el){const v=$('video',el);if(!v||CALMA)return;
  const on=()=>v.play().then(()=>el.classList.add('play')).catch(()=>{}),off=()=>{v.pause();el.classList.remove('play')};
  if(HOVER){el.addEventListener('mouseenter',on);el.addEventListener('mouseleave',off)}
  else new IntersectionObserver(([e])=>e.isIntersecting?on():off(),{threshold:.6}).observe(el)}

function mosaico(caja,items,conCap){
  const n=innerWidth<620?2:innerWidth<1100?3:4,cols=Array.from({length:Math.min(n,Math.max(items.length,1))},()=>({h:0,el:document.createElement('div')}));
  caja.className='mos';caja.replaceChildren(...cols.map(c=>c.el));
  items.forEach((m,i)=>{const c=cols.reduce((a,b)=>b.h<a.h-.01?b:a);c.h+=m.h/m.w;
    const b=document.createElement('button');b.className='pz rv';b.style.setProperty('--r',m.w+'/'+m.h);b.style.setProperty('--i',i%n);
    b.setAttribute('aria-label',`Abrir ${m.t} ${i+1}${m.p?' de '+m.p.titulo:''}`);
    b.innerHTML=`<img src="${RAIZ+m.mini}" alt="" loading="lazy">${m.loop?`<video src="${RAIZ+m.loop}" muted loop playsinline preload="none"></video><span class="d">▶ ${mmss(m.dur)}</span>`:''}${conCap&&m.p?`<span class="cap">${esc(m.p.titulo)}</span>`:''}`;
    b.onclick=()=>visor(items,i);vivo(b);c.el.append(b)});
  ver(caja)}

// visor a pantalla completa: flechas, deslizar, miniaturas y presentación automática
const lb=document.createElement('dialog');lb.id='lb';
lb.innerHTML='<div class="lb-t"><div><b></b><span></span></div><div><a class="ib ir" style="line-height:42px">Ver proyecto</a><button class="ib auto" aria-pressed="false">Presentación</button><button class="ib x" aria-label="Cerrar">✕</button></div></div><div class="lb-m"></div><div class="lb-b"><button class="ib a" aria-label="Anterior">←</button><div class="thumbs"></div><button class="ib s" aria-label="Siguiente">→</button></div>';
document.body.append(lb);
let L=[],I=0,reloj=0;
function visor(items,i){L=items;$('.thumbs',lb).innerHTML=L.map((m,j)=>`<button data-j="${j}" aria-label="Ir a ${j+1}"><img src="${RAIZ+m.mini}" alt="" loading="lazy"></button>`).join('');lb.showModal();document.documentElement.style.overflow='hidden';ir(i)}
function ir(i,atras){I=(i+L.length)%L.length;const m=L[I],c=$('.lb-m',lb);c.classList.toggle('prev',!!atras);
  c.innerHTML=m.t==='video'?`<video src="${RAIZ+m.src}" poster="${RAIZ+m.mini}" controls autoplay playsinline></video>`:`<img src="${RAIZ+m.src}" alt="${esc(m.p?.titulo||'')}">`;
  $('b',lb).textContent=m.p?.titulo||'';$('.lb-t span',lb).textContent=`${I+1} / ${L.length}`;
  const a=$('.ir',lb);a.hidden=!m.p||document.body.dataset.slug===m.p.slug;if(m.p)a.href=RAIZ+'p/'+m.p.slug+'.html';
  $$('.thumbs button',lb).forEach((b,j)=>b.classList.toggle('on',j===I));
  const t=$('.thumbs',lb),o=t.children[I];t.scrollLeft=o.offsetLeft-t.offsetLeft-t.clientWidth/2+31;
  const s=L[(I+1)%L.length];if(s.t==='foto')new Image().src=RAIZ+s.src;
  clearTimeout(reloj);if(auto())m.t==='video'?$('video',c).onended=()=>ir(I+1):reloj=setTimeout(()=>ir(I+1),4500)}
const auto=()=>$('.auto',lb).getAttribute('aria-pressed')==='true';
$('.auto',lb).onclick=e=>{e.target.setAttribute('aria-pressed',!auto());ir(I)};
$('.x',lb).onclick=()=>lb.close();$('.a',lb).onclick=()=>ir(I-1,1);$('.s',lb).onclick=()=>ir(I+1);
$('.thumbs',lb).onclick=e=>{const b=e.target.closest('button');if(b)ir(+b.dataset.j,+b.dataset.j<I)};
lb.onclose=()=>{clearTimeout(reloj);$('.auto',lb).setAttribute('aria-pressed','false');$('.lb-m',lb).innerHTML='';document.documentElement.style.overflow=''};
lb.onkeydown=e=>{if(e.target.tagName==='VIDEO')return;if(e.key==='ArrowRight')ir(I+1);if(e.key==='ArrowLeft')ir(I-1,1)};
let x0=null;$('.lb-m',lb).addEventListener('pointerdown',e=>x0=e.target.tagName==='VIDEO'?null:e.clientX);
$('.lb-m',lb).addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>50)ir(I+(d<0?1:-1),d>0)});
$('.lb-m',lb).addEventListener('dragstart',e=>e.preventDefault());

// filtros
function tabs(caja,ops,fn){caja.className='tabs';caja.innerHTML='<span class="pill"></span>'+ops.map(([v,t],i)=>`<button data-v="${esc(v)}" aria-pressed="${!i}">${esc(t)}</button>`).join('');
  const mover=()=>{const b=$('[aria-pressed=true]',caja),p=$('.pill',caja);p.style.width=b.offsetWidth+'px';p.style.transform=`translateX(${b.offsetLeft}px)`};
  caja.onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('button',caja).forEach(x=>x.setAttribute('aria-pressed',x===b));mover();fn(b.dataset.v)};
  mover();document.fonts.ready.then(mover);addEventListener('resize',mover)}

// barra de avance y menú que se esconde al bajar
let ya=0;const alBajar=[];
function pinta(){const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;$('#prog').style.setProperty('--s',lim(y/(h||1)));
  $('nav').classList.toggle('up',y>ya&&y>500);ya=y;alBajar.forEach(f=>f());pend=false}
let pend=false;const pide=()=>{if(!pend){pend=true;requestAnimationFrame(pinta)}};
addEventListener('scroll',pide,{passive:true});addEventListener('resize',pide);
