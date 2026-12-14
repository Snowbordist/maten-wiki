(()=>{
  'use strict';
  const norm=s=>String(s).toLocaleLowerCase('ru').replace(/ё/g,'е');
  const dialog=document.querySelector('#search-dialog'),input=document.querySelector('#wiki-search'),results=document.querySelector('#search-results'),status=document.querySelector('#search-status');
  let index,loading;
  const load=()=>loading||(loading=fetch('/maten-wiki/search-index.json').then(r=>{if(!r.ok)throw Error('load');return r.json();}).then(x=>index=x).catch(e=>{loading=null;throw e;}));
  async function search(){
    const query=input.value.trim();
    results.replaceChildren();
    status.textContent='Загружаем указатель…';
    try{await load();}catch{status.textContent='Не удалось загрузить поиск. Проверьте соединение и попробуйте ещё раз.';return;}
    if(input.value.trim()!==query)return;
    if(!query){status.textContent='Поиск по именам, прозвищам и тексту статей.';return;}
    const words=norm(query).split(/\s+/);
    const found=index.filter(a=>words.every(w=>norm([a.title,...a.aliases,a.text].join(' ')).includes(w))).sort((a,b)=>Number(norm(b.title).includes(norm(query)))-Number(norm(a.title).includes(norm(query))));
    status.textContent=found.length?`Найдено: ${found.length}`:'Ничего не найдено. Попробуйте часть имени или другое слово.';
    for(const a of found.slice(0,50)){
      const link=document.createElement('a'),title=document.createElement('strong'),meta=document.createElement('small'),snippet=document.createElement('p');
      link.href=a.url;title.textContent=a.title;meta.textContent=a.section;
      const pos=Math.max(0,norm(a.text).indexOf(words[0])-65);snippet.textContent=(pos?'…':'')+a.text.slice(pos,pos+200)+(a.text.length>pos+200?'…':'');
      link.append(meta,title,snippet);results.append(link);
    }
  }
  document.querySelectorAll('[data-open-search]').forEach(b=>b.onclick=()=>{dialog.showModal();input.focus();search();});
  document.querySelector('[data-close-search]').onclick=()=>dialog.close();
  input.addEventListener('input',search);
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!e.target.isContentEditable){e.preventDefault();dialog.showModal();input.focus();search();}});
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
