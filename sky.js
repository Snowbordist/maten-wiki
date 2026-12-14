(()=>{'use strict';
const root=document.querySelector('.constellation');if(!root)return;
const NS='http://www.w3.org/2000/svg',base='/maten-wiki/';
const sections={mir:'Мир',personazhi:'Персонажи',fraktsii:'Фракции',bogi:'Боги',sushchestva:'Существа',artefakty:'Артефакты'},symbols={mir:'◇',personazhi:'♙',fraktsii:'⚑',bogi:'✦',sushchestva:'♞',artefakty:'◈'};
const svg=root.querySelector('svg'),scene=svg.querySelector('g'),detail=root.querySelector('.star-detail'),status=root.querySelector('.star-status'),toolbar=root.querySelector('.star-toolbar'),search=root.querySelector('input');
// Decorative fireflies live outside the graph, so panning never moves them or intercepts clicks.
const fireflies=document.createElement('div');fireflies.className='star-fireflies';fireflies.setAttribute('aria-hidden','true');
for(let i=0;i<22;i++){const dot=document.createElement('i');const size=2+i%3;dot.style.cssText=`left:${4+(i*37.7)%92}%;top:${6+(i*23.3)%86}%;--fly-size:${size}px;--fly-time:${13+i%9}s;--fly-delay:-${i*2.37}s;--fly-x:${i%2?22:-27}px;--fly-y:${-25-i%5*9}px;--glow-time:${4.5+i%5}s`;fireflies.append(dot);}
root.querySelector('.star-canvas').prepend(fireflies);
const hint=document.createElement('p');hint.className='star-hint';hint.textContent='Большие узлы — открытые истории. Маленькие звёзды тоже можно выбрать: статья развернётся в центре.';root.querySelector('.star-canvas').after(hint);
let articles=[],edges=[],selected='',filter='',query='',zoom=1,pan={x:0,y:0};
// One clock moves nodes and their line endpoints together. No layout reads per frame.
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let motionItems=[],motionFrame=0,motionTime=0,lastFrame=0,motionPaused=false,pointerOverNode=false;
const motionButton=document.createElement('button');motionButton.type='button';motionButton.textContent='Оживление';motionButton.setAttribute('aria-label','Анимация созвездия');
root.querySelector('.star-controls').append(motionButton);
function motionEnabled(){return !motionPaused&&!motionPreference.matches;}
function drift(x,y){const phase=x*.013+y*.021;return [x+Math.sin(motionTime*.38+phase)*3.5,y+Math.cos(motionTime*.29+phase)*4.5];}

let previous=new Map(),flightStart=0,flight=false
function paintMotion(still=false,now=performance.now()){
 const progress=still||!flight?1:Math.min(1,Math.max(0,(now-flightStart)/440))
 const mix=1-(1-progress)**3
 for(const item of motionItems){
   let [x,y]=still?[item.x,item.y]:drift(item.x,item.y)
   if(item.from&&progress<1){
     x=item.from[0]+(x-item.from[0])*mix
     y=item.from[1]+(y-item.from[1])*mix
   }
   item.el.setAttribute('transform','translate('+x+' '+y+')')
   previous.set(item.id,[x,y])
   for(const [line,end] of item.lines){
     line.setAttribute('x'+end,x);line.setAttribute('y'+end,y)
   }
 }
 if(progress===1){flight=false;scene.classList.remove('travelling')}
}
function tickMotion(now){
 motionFrame=0
 if(!motionEnabled()||document.hidden)return
 const resting=!pointerOverNode&&!svg.contains(document.activeElement)&&!drag
 if(resting)motionTime+=Math.min((now-lastFrame)/1000,.05)
 if(flight||resting)paintMotion(false,now)
 lastFrame=now;motionFrame=requestAnimationFrame(tickMotion)
}
function syncMotion(){cancelAnimationFrame(motionFrame);motionFrame=0;lastFrame=performance.now();root.classList.toggle('motion-off',!motionEnabled()||document.hidden);motionButton.setAttribute('aria-pressed',String(motionEnabled()));motionButton.disabled=motionPreference.matches;if(!motionEnabled())paintMotion(true);if(motionEnabled()&&!document.hidden)motionFrame=requestAnimationFrame(tickMotion);}

function bindMotion(points){
 const nodes=new Map()
 for(const el of scene.querySelectorAll('.star-node')){
   const id=el.dataset.id,{x,y}=points.get(id)
   nodes.set(id,{id,el,x,y,from:previous.get(id),lines:[]})
 }
 for(const line of scene.querySelectorAll('.star-edge')){
   nodes.get(line.dataset.a).lines.push([line,1])
   nodes.get(line.dataset.b).lines.push([line,2])
 }
 motionItems=[...nodes.values()]
 previous=new Map()
 flight=motionEnabled()&&motionItems.some(n=>n.from&&Math.hypot(n.x-n.from[0],n.y-n.from[1])>9)
 flightStart=performance.now()
 scene.classList.toggle('travelling',flight)
 scene.querySelectorAll('.sky-dust').forEach((el,i)=>el.style.cssText='--spark-duration:'+(5+i%7)+'s;--spark-delay:-'+i*.71+'s')
 paintMotion(!motionEnabled());syncMotion()
}
motionButton.onclick=()=>{motionPaused=!motionPaused;syncMotion();};motionPreference.addEventListener('change',syncMotion);document.addEventListener('visibilitychange',syncMotion);
svg.addEventListener('pointerover',e=>{pointerOverNode=!!e.target.closest('.star-node');});svg.addEventListener('pointerleave',()=>pointerOverNode=false);
function el(tag,attrs={},parent=scene){const n=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n;}
function html(tag,text,parent=detail){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;}
const norm=s=>s.toLocaleLowerCase('ru').replace(/ё/g,'е');
function transform(){scene.setAttribute('transform',`translate(${pan.x} ${pan.y}) translate(450 330) scale(${zoom}) translate(-450 -330)`);}
function reset(){zoom=1;pan={x:0,y:0};transform();}
const {data,graph}=window.skyCatalog
articles=data.filter(a=>window.matenGuard.allowed(a.id))
const byId=new Map(articles.map(a=>[a.id,a]))
const picture=s=>s.replace(base,'/maten-wiki/')
const controls=document.createElement('div')
controls.className='sky-tools'
controls.innerHTML=`<label>В центре<select id="origin"></select></label><label>Показать<select id="scope"><option value="all">Все статьи</option><option value="1">Ближайшие связи</option><option value="2">Два шага</option></select></label>
<label>Связи<select id="kind"><option value="">Все типы</option><option value="link">Прямые ссылки</option><option value="mention">Упоминания</option><option value="manual">Связи из Студии</option></select></label>
<label>Найти путь к<select id="goal"></select></label><button type="button">Сбросить</button>`
toolbar.after(controls)
const [origin,scope,kind,goal]=controls.querySelectorAll('select')
const trail=document.createElement('div')
trail.className='sky-trail'
trail.setAttribute('role','status')
status.after(trail)
root.querySelector('.intro').textContent='Выберите статью, чтобы увидеть её связи. Найдите кратчайший путь от неё к другой истории.'
root.querySelector('.star-note').textContent='Золотая линия — ссылка в статье. Пунктир — упоминание в тексте или справке. Голубая линия — связь из Студии. Поиск пути работает в обе стороны.'
const types={link:'Ссылка',manual:'Связь из Студии',mention:'Упоминание'}
const sorted=[...articles].sort((a,b)=>a.title.localeCompare(b.title,'ru'))
let adj,route=[],destination=''
for(const a of sorted)origin.add(new Option(a.title,a.id))
origin.onchange=()=>select(origin.value)
function options(){
 origin.value=selected
 goal.replaceChildren(new Option('Выберите статью…',''))
 for(const a of sorted)if(a.id!==selected)goal.add(new Option(a.title,a.id))
 goal.value=destination
}
function network(){
 adj=new Map(articles.map(a=>[a.id,new Map()]))
 edges=graph.map(e=>kind.value==='manual'&&e[4]?[e[0],e[1],'manual',e[3]]:e).filter(([a,b,t])=>adj.has(a)&&adj.has(b)&&(!kind.value||t===kind.value))
 for(const edge of edges){
   const [a,b]=edge
   adj.get(a).set(b,edge);adj.get(b).set(a,edge)
 }
}
function reason(edge,from){
 const [a,b,t,[out,back]]=edge
 if(t==='manual')return types[t]
 if(out&&back)return t==='link'?'Взаимные ссылки':'Взаимные упоминания'
 const forward=from===a?out:back
 return t==='link'?(forward?'Ссылка из статьи':'Ссылка на статью'):(forward?'Упоминается в тексте':'Упоминает эту статью')
}
function paths(start){
 const found=new Map([[start,[start]]])
 for(const [id,path] of found){
   for(const next of adj.get(id).keys())if(!found.has(next))found.set(next,[...path,next])
 }
 return found
}
function matches(a){
 return (!filter||a.section===filter)&&(!query||norm([a.title,...a.aliases||[]].join(' ')).includes(query))
}
function clearSearch(){query=filter=search.value='';sync()}
function sync(){toolbar.querySelectorAll('[data-section]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.section===filter)))}
function select(id){
 const keyboard=svg.contains(document.activeElement)
 selected=id;destination='';clearSearch();reset();render()
 if(keyboard)scene.querySelector('.selected')?.focus({preventScroll:true})
}
function dossier(){
 detail.replaceChildren()
 const a=byId.get(selected)
 if(!a)return
 const img=a.images?.find(i=>i.role==='card')||a.images?.[0]
 if(img?.src){const n=html('img','');n.src=picture(img.src);n.alt='';n.style.objectPosition='50% '+(img.position??50)+'%'}
 detail.dataset.section=a.section;html('small',sections[a.section]);html('h2',a.title)
 if(a.summary)html('p',a.summary)
 const link=html('a','Читать статью →');link.href='../'+a.id+'/index.html'
 const list=adj.get(selected)
 html('small','Связи · '+list.size)
 const box=html('div','');box.className='sky-list'
 for(const [id,edge] of list){
   const btn=html('button',byId.get(id).title,box)
   btn.type='button';html('span',reason(edge,selected),btn)
   btn.onclick=()=>{select(id);goal.focus({preventScroll:true})}
 }
 if(!list.size)html('p','Связей этого типа пока нет.')
}
function render(){
 network()
 const reach=paths(selected)
 options();dossier()
 route=destination?reach.get(destination)||[]:[]
 trail.replaceChildren()
 if(destination){
   if(!route.length)trail.textContent='Путь не найден. Попробуйте другой тип связи или другую статью.'
   else for(const [i,id] of route.entries()){
     if(i)html('span',reason(adj.get(route[i-1]).get(id),route[i-1]),trail)
     const link=html('a',byId.get(id).title,trail);link.href='../'+id+'/index.html'
   }
 }
 const visible=destination?(route.length?route:[selected,destination]).map(id=>byId.get(id)):
 articles.filter(a=>matches(a)&&(scope.value==='all'||reach.get(a.id)?.length<=Number(scope.value)+1))
 status.textContent=destination?'Откуда: '+byId.get(selected).title+(route.length?' · Шагов: '+(route.length-1):''):
 visible.length?'Статей на схеме: '+visible.length+' из '+articles.length+' · В центре: '+byId.get(selected).title:'Совпадений нет. Измените запрос или раздел.'
 if(!visible.length)detail.replaceChildren()
 const state=new URLSearchParams()
 if(kind.value)state.set('type',kind.value)
 if(destination)state.set('to',destination)
 if(scope.value!=='all')state.set('depth',scope.value)
 if(filter)state.set('section',filter)
 if(query)state.set('q',search.value)
 history.replaceState(null,'','#'+encodeURIComponent(selected)+(state.size?'?'+state:''))
 scene.replaceChildren()
 const neighbors=new Set(adj.get(selected).keys()),points=new Map(),defs=el('defs')
 const featured=destination?visible:[...visible].sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)||Number(neighbors.has(b.id))-Number(neighbors.has(a.id))||Number(!!b.images?.length)-Number(!!a.images?.length))
 const slots=[[450,290,65],[225,120,43],[675,120,43],[148,300,42],[752,300,42],[235,474,40],[665,474,40],[450,96,34],[450,510,34]]
 const perimeter=[]
 if(!destination&&featured.length>slots.length){
   // Reserve both portrait and caption space, including the idle drift.
   for(let step=0;step<720;step++){
     const angle=step*Math.PI/360
     const x=450+415*Math.cos(angle),y=319+294*Math.sin(angle)
     if(slots.every(([cx,cy,r],i)=>{
       const n=featured[i].title.length
       return Math.hypot(cx-x,cy-y)>r+32 &&
         (Math.abs(cx-x)>Math.min(130,n*4+32)||y<cy+r-9||y>cy+r+60+(n>24?20:0))
     }))perimeter.push([x,y])
   }
 }
 featured.forEach((a,i)=>{
   let x,y,r,minor=false
   if(destination){
     const n=featured.length
     if(n<=4){x=450+(i-(n-1)/2)*Math.min(255,660/(n-1));y=i%2?365:225}
     else{const col=i%3,row=Math.floor(i/3);x=190+(row%2?2-col:col)*260;y=95+row*185}
     r=n>4?42:56
   }else if(i<slots.length)[x,y,r]=slots[i]
   else{
     const offset=(i-slots.length+.5)/(featured.length-slots.length)
     ;[x,y]=perimeter[Math.floor(offset*perimeter.length)]
     r=neighbors.has(a.id)?9:6;minor=true
   }
   points.set(a.id,{a,x,y,r,minor})
 })
 hint.textContent=destination?'Выберите имя в цепочке, чтобы прочитать статью. Нажатие на узел начнёт новое исследование.':'Нажмите на звезду, чтобы перенести её в центр. Потяните за фон, чтобы переместить схему.'
 for(let i=0;i<16;i++){
 const x=30+(i*193.1)%840,y=34+(i*73.7)%568
 el('path',{class:'sky-cross',d:'M0 -7L1 -1 5 0 1 1 0 7 -1 1 -5 0 -1 -1Z',transform:'translate('+x+' '+y+') scale('+(0.45+(i%5)*.16)+')','aria-hidden':'true'})
}
for(let i=0;i<155;i++)el('circle',{cx:35+(i*137.51)%830,cy:25+(i*89.37)%610,r:i%7===0?1.6:.7,class:'sky-dust','aria-hidden':'true'})
 for(const [a,b,t] of edges){
   const p=points.get(a),q=points.get(b)
   if(!p||!q)continue
   const direct=a===selected||b===selected
   if(destination&&(!route.length||Math.abs(route.indexOf(a)-route.indexOf(b))!==1))continue
   if(!destination&&!direct&&scope.value!=='2')continue
   const line=el('line',{'data-a':a,'data-b':b,x1:p.x,y1:p.y,x2:q.x,y2:q.y,class:'star-edge '+t+(destination||direct?' active':'')})
   el('title',{},line).textContent=types[t]
 }
let count=0;for(const[id,{x,y,r,a,minor}]of points){const g=el('g',{'data-id':id,'data-section':a.section,class:'star-node'+(id===selected?' selected':neighbors.has(id)?' neighbor':'')+(minor?' minor':''),transform:'translate('+x+' '+y+')',tabindex:0,role:'button','aria-label':a.title,'aria-pressed':String(id===selected)});el('title',{},g).textContent=a.title;
if(!minor){
 const ring=el('g',{class:'sky-ring','aria-hidden':'true'},g)
 el('circle',{r:r+10,fill:'none','stroke-dasharray':id===selected?'1 5':'1 9'},ring)
 for(const sign of [-1,1]){
   el('path',{d:'M '+(sign*(r+6))+' 0 l '+(sign*6)+' -3  '+(sign*6)+' 3 '+(-sign*6)+' 3 Z'},ring)
 }
}
el('circle',{r:r+5,class:'node-orbit'},g);el('circle',{r,class:'node-rim'},g);const img=a.images?.find(i=>i.role==='card')||a.images?.[0];
if(!minor&&img?.src&&/^(\/maten-wiki\/|https?:\/\/)/.test(img.src)){const clipId='portrait-'+count++,clip=el('clipPath',{id:clipId},defs);el('circle',{r:r-3},clip);el('image',{href:picture(img.src),x:3-r,y:3-r,width:(r-3)*2,height:(r-3)*2,preserveAspectRatio:'xMidYMid slice','clip-path':'url(#'+clipId+')'},g);}else if(!minor)el('text',{y:9,class:'star-symbol'},g).textContent=symbols[a.section]||'✦';
const label=el('g',{class:'node-label',transform:minor?'translate('+Math.max(-100,Math.min(100,450-x))+' '+(y>540?-62:0)+')':''},g),words=a.title.split(' '),lines=[];let line='';for(const word of words){if((line+' '+word).length>24&&line){lines.push(line);line=word;}else line+=(line?' ':'')+word;}lines.push(line);const width=Math.min(210,Math.max(...lines.map(l=>l.length))*7.1+22);el('rect',{x:-width/2,y:r+10,width,height:lines.length*17+12,rx:4},label);lines.forEach((line,i)=>el('text',{y:r+28+i*17},label).textContent=line);
g.onclick=()=>select(id);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(id);}};}
transform();bindMotion(points);}
root.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>{if(b.dataset.zoom==='reset')reset();else{zoom=Math.min(2.8,Math.max(.6,zoom*Number(b.dataset.zoom)));transform();}});
let drag;svg.addEventListener('pointerdown',e=>{if(e.target.closest('.star-node'))return;drag={x:e.clientX,y:e.clientY,px:pan.x,py:pan.y};svg.setPointerCapture(e.pointerId);});svg.addEventListener('pointermove',e=>{if(!drag)return;const scale=900/svg.getBoundingClientRect().width;pan={x:drag.px+(e.clientX-drag.x)*scale,y:drag.py+(e.clientY-drag.y)*scale};transform();});for(const type of ['pointerup','pointercancel'])svg.addEventListener(type,()=>drag=null);
function narrow(){
 destination=''
 const matchesList=articles.filter(matches)
 if(matchesList.length&&!matchesList.some(a=>a.id===selected))selected=matchesList[0].id
 sync();reset();render()
}
for(const [key,label] of [['','Все'],...Object.entries(sections)]){
 const b=document.createElement('button');b.type='button';b.dataset.section=key;b.textContent=label
 b.onclick=()=>{filter=key;narrow()};toolbar.insertBefore(b,search)
}
search.oninput=()=>{query=norm(search.value.trim());narrow()}
goal.onchange=()=>{destination=goal.value;clearSearch();scope.value='all';reset();render()}
scope.onchange=()=>{destination='';clearSearch();reset();render()}
kind.onchange=()=>{reset();render()}
controls.querySelector('button').onclick=()=>{kind.value='';scope.value='all';select(selected)}
const [initial,params]=location.hash.slice(1).split('?')
const state=new URLSearchParams(params)
let requested=''
try{requested=decodeURIComponent(initial)}catch{}
selected=byId.has(requested)?requested:byId.has('mir/sil-ford')?'mir/sil-ford':articles[0].id
if(byId.has(state.get('to'))&&state.get('to')!==selected)destination=state.get('to')
if(['1','2'].includes(state.get('depth')))scope.value=state.get('depth')
if(Object.hasOwn(types,state.get('type')))kind.value=state.get('type')
if(Object.hasOwn(sections,state.get('section')))filter=state.get('section')
search.value=state.get('q')||'';query=norm(search.value.trim())
sync();render()
})()
