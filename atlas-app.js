(()=>{
  'use strict';
  const norm=s=>String(s).toLocaleLowerCase('ru').replace(/ё/g,'е');
  const dialog=document.querySelector('#library'),input=document.querySelector('#wiki-search'),results=document.querySelector('#search-results'),status=document.querySelector('#search-status');
  const catalog=window.matenCatalog;
;(()=>{
 const root=new URL('.',document.currentScript.src)
 const entries=catalog.filter(a=>window.matenGuard.visible(a.url)).map(a=>{
   const names=[a.title,...a.aliases].map(norm)
   return {...a,names,body:norm(a.text),tokens:names.join(' ').split(/[^а-яa-z0-9]+/),href:a.url}
 })
 const current=()=>entries.find(a=>new URL(a.href,location.href).href===location.href.replace(/index\.html/,'').replace(/#(?:recap|text)-session-/,'#session-'))
   ||entries.find(a=>!a.url.includes('#')&&new URL(a.href,location.href).pathname===location.pathname.replace(/index\.html$/,''))
 let memory={},persistent=true
 function read(key){
   try {const value=JSON.parse(localStorage.getItem('maten.wiki.'+key));if(Array.isArray(value))memory[key]=value}
   catch {persistent=false}
   return memory[key]||[]
 }
 function save(key,list){
   memory[key]=list
   try {localStorage.setItem('maten.wiki.'+key,JSON.stringify(list))}catch{persistent=false}
 }
 function visit(){
   const a=current()
   if(a)save('recent',[a.url,...read('recent').filter(id=>id!==a.url)].slice(0,20))
 }
 visit()
 addEventListener('hashchange',visit)
 dialog.innerHTML=`<header><h2>Библиотека Матена</h2><button aria-label="Закрыть" class="close">×</button></header>
 <nav aria-label="Разделы библиотеки"><button>Поиск</button><button>Избранное</button><button>История</button></nav>
 <input type="search" id="wiki-search" name="query" aria-label="Найти статью" placeholder="Имя, место или фраза…" autocomplete="off">
 <div class="notice" role="status"></div><div class="shelf"></div><footer></footer>`
 const find=s=>dialog.querySelector(s)
 find('nav').after(window.matenGuard.picker())
 const field=find('input'),shelf=find('.shelf'),tabs=[...dialog.querySelectorAll('nav button')]
 let mode=0
 const el=(tag,s)=>{const n=document.createElement(tag);n.textContent=s;return n}
 const star=el('button','')
 star.className='bookmark'
 const meta=document.querySelector('.article-surface .page-meta')
 if(meta&&current())meta.append(star)
 function paint(btn,a){
   const on=read('favorites').includes(a.url)
   btn.type='button'
   btn.setAttribute('aria-pressed',on)
   btn.setAttribute('aria-label','В избранном — '+a.title)
   btn.title=on?'Убрать из избранного':'Добавить в избранное'
   btn.textContent=(on?'★':'☆')+(btn===star?(on?' В избранном':' В избранное'):'')
   btn.onclick=()=>{
     const old=read('favorites')
     save('favorites',old.includes(a.url)?old.filter(id=>id!==a.url):[a.url,...old])
     refresh()
     if(mode===1){
       const pos=[...shelf.querySelectorAll('button')].indexOf(btn)
       render()
       const buttons=shelf.querySelectorAll('button')
       ;(buttons[Math.min(pos,buttons.length-1)]||tabs[1]).focus()
     }else paint(btn,a)
   }
 }
 function refresh(){if(meta&&current())paint(star,current())}
 refresh()
 addEventListener('pageshow',()=>{refresh();if(dialog.open)render()})
 addEventListener('storage',()=>{refresh();if(dialog.open)render()})
 function near(w,t){
   if(w.length<4||Math.abs(w.length-t.length)>1)return false
   if(w.length>t.length)return nearShort(t,w)
   return nearShort(w,t)
 }
 function nearShort(a,b){
   let i=0
   while(i<a.length&&a[i]===b[i])i++
   if(a.length!==b.length)return a.slice(i)===b.slice(i+1)
   return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
 }
 function score(a,q,words){
   if(a.names[0]===q)return 100
   if(a.names.includes(q))return 95
   if(a.names[0].startsWith(q))return 94
   if(a.tokens.some(t=>t.startsWith(q)))return 92
   if(a.names.some(n=>n.includes(q)))return 90
   let rank=80
   for(const w of words){
     if(a.tokens.some(t=>t.includes(w)))continue
     if(a.tokens.some(t=>near(w,t)))rank=Math.min(rank,65)
     else if(a.body.includes(w))rank=30
     else return 0
   }
   return rank
 }
 function highlight(node,text,words){
   const lower=norm(text)
   let start=0
   while(start<text.length){
     let at=-1,word=''
     for(const w of words){
       const i=lower.indexOf(w,start)
       if(i>=0&&(at<0||i<at)){at=i;word=w}
     }
     if(at<0)break
     node.append(text.slice(start,at),el('mark',text.slice(at,at+word.length)))
     start=at+word.length
   }
   node.append(text.slice(start))
 }
 function render(){
   const q=mode?'':norm(field.value.trim()),words=q?q.split(/\s+/):[]
   const saved=read(mode===1?'favorites':'recent').map(id=>entries.find(x=>x.url===id)).filter(Boolean)
   const list=q?entries.map(a=>[a,score(a,q,words)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]):mode?saved:saved.slice(0,4)
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
   field.hidden=mode!==0
   shelf.replaceChildren()
   shelf.scrollTop=0
   find('.notice').textContent=q?(list.length?'Найдено статей · '+list.length:'Совпадений нет. Попробуйте часть имени.') :
     mode===1?(list.length?'Сохранено · '+list.length:'Нажмите ☆ у статьи, чтобы сохранить её здесь.') :
     list.length?'Недавно открытые':'Здесь появятся прочитанные статьи.'
   for(const a of list){
     const row=el('div',''),link=el('a',''),copy=el('div',''),title=el('strong',''),button=el('button','')
     link.href=a.href
     if(a.picture){
       const img=el('img','');img.src=new URL('/maten-wiki/'+a.picture,root);img.alt='';img.width=52;img.height=64;img.loading='lazy';link.append(img)
     }else link.append(el('i','✧'))
     highlight(title,a.title,words)
     copy.append(el('small',a.section),title)
     if(q){
       const phrase=a.body.indexOf(q)
       const match=phrase>=0?phrase:words.map(w=>a.body.indexOf(w)).find(i=>i>=0)
       const start=Math.max(0,(match||0)-36),snippet=el('p','')
       highlight(snippet,(start?'…':'')+a.text.slice(start,start+124)+(a.text.length>start+124?'…':''),words)
       copy.append(snippet)
     }
     link.append(copy);paint(button,a);row.append(link,button);shelf.append(row)
   }
   const foot=find('footer')
   foot.textContent=persistent?'Сохраняется в этом браузере':'Браузер ограничил сохранение'
   if(mode===2&&list.length){
     const clear=el('button','Очистить историю')
     clear.onclick=()=>{if(confirm('Удалить историю просмотра на этом устройстве?')){save('recent',[]);render();tabs[2].focus()}}
     foot.append(clear)
   }
 }
 function choose(i){mode=i;render();if(!mode)field.focus()}
 tabs.forEach((b,i)=>b.onclick=()=>choose(i))
 function open(){if(!dialog.open){field.value='';dialog.showModal();choose(0)}}
 document.querySelectorAll('[data-open-search]').forEach(b=>b.onclick=open)
 find('.close').onclick=()=>dialog.close()
 field.oninput=render
 document.addEventListener('keydown',e=>{
   if(e.key==='/'&&!dialog.open&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!e.target.isContentEditable){e.preventDefault();open()}
 })
 dialog.onkeydown=e=>{
   if(e.isComposing)return
   const links=[...shelf.querySelectorAll('a')],i=links.indexOf(e.target)
   if(e.key==='Enter'&&e.target===field){e.preventDefault();links[0]?.click()}
   if(!['ArrowDown','ArrowUp'].includes(e.key)||(!tabs.includes(e.target)&&e.target!==field&&i<0))return
   e.preventDefault()
   const next=i+(e.key==='ArrowDown'?1:-1)
   ;(next<0?(mode?tabs[mode]:field):links[next])?.focus()
 }
})()


  const sectionMenu = document.querySelector('.section-menu');
  if (sectionMenu) {
    const toggle = sectionMenu.querySelector('summary');
    document.addEventListener('click', event => {
      if (sectionMenu.open && !sectionMenu.contains(event.target)) sectionMenu.open = false;
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && sectionMenu.open && !dialog.open) {
        sectionMenu.open = false;
        if (sectionMenu.contains(document.activeElement) || document.activeElement === document.body) toggle.focus();
      }
    });
  }
  const directory=document.querySelector('#directory-search');
  if(directory)directory.oninput=()=>{let count=0;document.querySelectorAll('[data-filter]').forEach(a=>{a.hidden=!norm(a.dataset.filter).includes(norm(directory.value));if(!a.hidden)count++;});document.querySelector('#directory-status').textContent=`Статей: ${count}`;};
  const headings=[...document.querySelectorAll('.standalone-article .article-copy h2,.standalone-article .article-copy h3')];
  const toc=document.querySelector('.article-toc');
  if(toc&&headings.length>1){toc.hidden=false;const label=document.createElement('strong');label.textContent='На этой странице';toc.append(label);headings.forEach((h,i)=>{if(!h.id)h.id='section-'+(i+1);const a=document.createElement('a');a.href='#'+h.id;a.textContent=h.textContent;toc.append(a);});}
  const facts=document.querySelector('.article-facts');if(facts){facts.open=true;}
})();

(()=>{
  "use strict";
  const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const book=$(".chronicle-content"), gallery=$(".character-gallery");
  if(!document.body.matches(".atlas"))return;
  const ns='http://www.w3.org/2000/svg'
  function svg(tag,attrs,parent){let e=document.createElementNS(ns,tag);for(let k in attrs)e.setAttribute(k,attrs[k]);parent.append(e);return e}
  const layer=svg('svg',{id:'filaments','aria-hidden':true},document.body), lines=svg('g',{},layer)
  function spark(x,y,n=8){
   if(motion.matches)return
   for(let i=0;i<n;i++){
   let a=Math.random()*6.28,d=12+Math.random()*28
   let p=svg('circle',{cx:x,cy:y,r:.7+Math.random()*1.4,fill:'#ffe29b'},layer)
   p.animate([{opacity:1},{opacity:0,transform:'translate('+Math.cos(a)*d+'px,'+(Math.sin(a)*d+8)+'px)'}],{duration:350+Math.random()*400,fill:'forwards'}).onfinish=()=>p.remove()
   }}
  function draw(d,ms=480,parent=lines){
   const p=svg('path',{d,stroke:'#ffda81','stroke-width':1.65,fill:'none','stroke-linecap':'round'},parent)
   let len=p.getTotalLength()
   p.style.strokeDasharray=len
   const tip=svg('path',{d:'M0 -7 Q1 -1 6 0 Q1 1 0 7 Q-1 1 -6 0 Q-1 -1 0 -7',fill:'#fff5cd'},parent)
   const start=performance.now()
   function step(t){
   if(!p.isConnected)return
   let f=1-(1-Math.min(1,(t-start)/ms))**2,pt=p.getPointAtLength(len*f)
   p.style.strokeDashoffset=len*(1-f)
   tip.setAttribute('transform','translate('+pt.x+' '+pt.y+')')
   if(f<1)requestAnimationFrame(step);else spark(pt.x,pt.y)
   }
   step(start)
  }
  let pending, active;
  function clear() {
    active = null;
    lines.replaceChildren();
    $('#vision')?.remove();
    all('.character-gallery .muted').forEach(c => c.classList.remove('muted'));
  }
  function articles() {
    return pending ??= fetch('/maten-wiki/content.json')
      .then(r => r.json()).then(d => d.articles)
      .catch(() => { pending = null; return []; });
  }

  // Treat links in either direction as a connection.
  const neighbors = new Map();
  if (gallery) articles().then(items => {
    const cards = new Map(all('.character-gallery a.atlas-card').map(card =>
      [card.pathname.slice('/maten-wiki/'.length, -1), card]));
    function connect(a, b) {
      if (!neighbors.has(a)) neighbors.set(a, new Set());
      neighbors.get(a).add(b);
    }
    for (const item of items) {
      const from = cards.get(item.id);
      if (!from) continue;
      const ids = new Set(item.related || []);
      for (const m of (item.bodyHtml || '').matchAll(/href=["']\/maten-wiki\/(personazhi\/[^/"'?#]+)\/?/g)) ids.add(m[1]);
      for (const id of ids) {
        const to = cards.get(id);
        if (to && to !== from) { connect(from, to); connect(to, from); }
      }
    }
    if (!active && !scrollY && !gallery.contains(document.activeElement)) gallery.prepend(...neighbors.keys());
    if (active && neighbors.has(active)) constellation(active);
  });

  function constellation(card) {
    const linked = neighbors.get(card);
    if (!linked) return;
    const rect = el => (el.querySelector('img') || el).getBoundingClientRect();
    const a = rect(card), x = a.left + a.width/2, y = a.top + a.height*.68;
    all('.character-gallery .atlas-card').forEach(c =>
      c.classList.toggle('muted', c !== card && !linked.has(c)));
    svg('circle', {cx:x, cy:y, r:3, fill:'#fff2b8'}, lines);
    for (const other of linked) {
      const b = rect(other), u = b.left + b.width/2, v = b.top + b.height*.68;
      draw('M'+x+' '+y+' Q'+((x+u)/2+30)+' '+((y+v)/2-55)+' '+u+' '+v, 700);
    }
  }

  async function highlight(link) {
    if (motion.matches) return;
    clear();
    active = link;
    const title = link.querySelector('strong') || link;
    const r = title.getBoundingClientRect(), w = r.width, y = r.bottom + 3;
    draw('M'+r.left+' '+y+' q'+w*.25+' -3 '+w*.5+' 0 t'+w*.5+' -1', 370);
    constellation(link);
    if (!link.closest('.article-copy') || link.origin !== location.origin) return;
    const article = (await articles()).find(a => link.pathname === '/maten-wiki/'+a.id+'/');
    if (!article || active !== link) return;
    const x = r.left + w/2, left = Math.max(6, Math.min(innerWidth-210, x+50));
    const box = document.createElement('div');
    box.id = 'vision';
    box.setAttribute('aria-hidden','true');
    box.style.left = left+'px';
    if (article.images?.length) {
      const pic = new Image();
      pic.src = article.images[0].src;
      box.append(pic);
    }
    box.append(article.title);
    document.body.append(box);
    const above = y + box.offsetHeight + 54 > innerHeight;
    box.style.top = Math.max(4, above ? r.top-48-box.offsetHeight : y+48)+'px';
    const b = box.getBoundingClientRect();
    draw('M'+x+' '+y+' Q'+x+' '+(y+35)+' '+(left+65)+' '+(above?b.bottom:b.top), 320);
    box.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1}], {duration:220,delay:135,fill:'backwards'});
  }
  for (const link of all('.article-copy a[href],.session h2 a,a.atlas-card')) {
    link.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') highlight(link); });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) highlight(link); });
    for (const event of ['pointerleave','blur']) link.addEventListener(event, () => { if (active === link) clear(); });
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') clear(); });

  // Transfer the click origin to the destination without delaying navigation.
  document.addEventListener('click', e => {
    const card = e.target.closest('a.atlas-card');
    if (!card || motion.matches || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const r = card.getBoundingClientRect();
    try {
      sessionStorage.matenFlight = JSON.stringify([card.pathname,e.clientX || r.left+r.width/2,e.clientY || r.top,Date.now()]);
    } catch { /* Storage may be disabled. */ }
  });
  let flight;
  try {
    flight = JSON.parse(sessionStorage.getItem('matenFlight'));
    sessionStorage.removeItem('matenFlight');
  } catch { /* Ordinary navigation still works. */ }
  if (flight?.[0] === location.pathname && !motion.matches && Date.now()-flight[3]<5000 && $('h1')) {
    requestAnimationFrame(() => {
      const r = $('h1').getBoundingClientRect(), g = svg('g',{},layer);
      draw('M'+flight[1]+' '+flight[2]+' Q'+(innerWidth*.65)+' '+r.top+' '+(r.left+12)+' '+r.bottom,660,g);
      g.animate([{opacity:1},{opacity:0}],{delay:720,duration:380,fill:'forwards'}).onfinish = () => g.remove();
      $('h1').animate([{opacity:.25,transform:'translateY(6px)'},{opacity:1}],{duration:520});
    });
  }

  const entries = all('.session[id]'), links = all('.session-index a');
  const dot = book && svg('circle',{r:4,fill:'#fff6ba'},layer);
  let last = -1;
  function timeline() {
    if (!book) return;
    book.classList.toggle('live', !motion.matches);
    const r = book.getBoundingClientRect(), x = r.left+7, y = Math.max(r.top,Math.min(r.bottom,innerHeight*.43));
    dot.setAttribute('cx',x);
    dot.setAttribute('cy',y);
    const idx = entries.filter(s => s.getBoundingClientRect().top <= y+2).length;
    if (idx === last) return;
    if (last >= 0) spark(x,y,16);
    last = idx;
    links.forEach((a,i) => i === idx-1 ? a.setAttribute('aria-current','step') : a.removeAttribute('aria-current'));
  }
  function refresh() {
    if (active) clear();
    timeline();
  }
  motion.addEventListener('change', refresh);
  for (const type of ['scroll','resize','pageshow','load']) addEventListener(type, refresh, {passive:true});
  if (book) {
    new ResizeObserver(timeline).observe(book);
    timeline();
  }
})();
