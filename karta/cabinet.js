;(()=>{
const $=id=>document.getElementById(id),one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const main=one('body>main'),side=one('body>main>aside'),header=one('body>header'),stage=$('stage'),ui=window.atlasView
const art=['Классическая','Живописная','Пергамент'],styles=['classic','dai','paper']
const icons={
 land:'M20 20l-5-5M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 travel:'M7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10M7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 measure:'M12 2v3M9 8a3 3 0 1 1 6 0 3 3 0 1 1-6 0M10 10L4 22M14 10l6 12M4 14q8 7 16 0',
 gallery:'M2 4h20v16H2zM2 17l6-7 5 6 3-3 6 6M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 wide:'M2 4h20v16H2zM15 4v16',
 path:'M4 19c3-4 4-9 3-12S4 4 3 7s1 8 1 12M19 22c-2-5-2-8 0-11s3-1 3 1-1 6-3 10M12 5l1-2M15 6l2-2M17 8l2-1',
 compass:'M12 1v4m0 14v4M1 12h4m14 0h4M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18M7 17l3-7 7-3-3 7z'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const tool=(k,t)=>'<button data-tool="'+k+'" aria-label="'+t+'" title="'+t+'">'+icon(k)+'<span>'+t+'</span></button>'
const rail=document.createElement('div');rail.className='rail'
rail.innerHTML=tool('land','Поиск')+tool('layers','Слои')+tool('travel','Путь')+tool('measure','Линейка')+tool('gallery','Регионы')+tool('path','Летопись')
main.prepend(rail)
const crumb=document.createElement('div');crumb.className='crumb'
crumb.innerHTML='<button id="overview">'+icon('compass')+'Карта Матена</button><span id="current"></span>'
header.prepend(crumb)
const theme=document.createElement('button');theme.id='theme';header.append(theme)
$('style19').parentNode.hidden=true
header.append($('wide'),$('full'))
for(const id of ['wide','full']){
 const btn=$(id);btn.title=btn.textContent;btn.setAttribute('aria-label',btn.title);btn.innerHTML=icon(id)
}
const chooser=document.createElement('dialog');chooser.id='styles'
chooser.innerHTML='<form method="dialog"><button aria-label="Закрыть">×</button></form><h2>Стиль карты</h2><div>'+art.map((name,i)=>'<button data-style="'+styles[i]+'"><img src="art/style'+i+'.webp" alt="">'+name+'</button>').join('')+'</div>'
document.body.append(chooser)
function refreshStyle(){
 const current=$('style19').value
 theme.textContent=art[styles.indexOf(current)]+'  ▾'
 all('[data-style]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.style===current))
}
refreshStyle()
theme.onclick=()=>chooser.showModal()
all('[data-style]').forEach(b=>b.onclick=()=>{
 $('style19').value=b.dataset.style;$('style19').dispatchEvent(new Event('change'));refreshStyle();chooser.close()
})
const nav=one('#land nav')
side.insertAdjacentHTML('afterbegin','<div class="panel-title"><span id="kicker">Атлас мира</span><button id="fold" aria-label="Свернуть панель">×</button></div><section id="layers"><h2>Слои карты</h2></section><section id="meter"><h2>Измерить путь</h2><p>Отмечайте точки на карте. Расстояние считается по прямой между каждой парой точек.</p></section>')
$('layers').append(nav,$('legend'),$('key'))
$('meter').append($('total'),$('undo'),$('clearAll'))
$('measure').hidden=true;$('tabs').hidden=true;$('hint').hidden=true
$('land').prepend($('pick'))
$('pick').options[0].text='Найти поселение…'
$('travel').insertAdjacentHTML('afterbegin','<h2>Путевой лист</h2>')
$('gallery').insertAdjacentHTML('afterbegin','<h2>Регионы Матена</h2>')
$('swap').setAttribute('aria-label','Поменять местами')
for(const [id,name] of [['plus','Приблизить'],['minus','Отдалить'],['home','Вся карта']])$(id).setAttribute('aria-label',name)
const labels={land:'Указатель',layers:'Обозначения',travel:'Путешествия',measure:'Расстояние',gallery:'Галерея'}
const narrow=matchMedia('(max-width:820px)')
let current='land'
function collapse(value){
 document.body.classList.toggle('wide',value)
 $('wide').setAttribute('aria-expanded',String(!value))
}
function panel(id){
 current=id
 const measuring=id==='measure'
 if(active('measure')!==measuring)$('measure').click()
 ui.tab(['land','gallery','travel'].includes(id)?id:'none')
 $('layers').hidden=id!=='layers';$('meter').hidden=!measuring
 $('kicker').textContent=labels[id]
 all('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===id))
 collapse(false);side.scrollTop=0
}
$('wide').onclick=()=>collapse(!document.body.classList.contains('wide'))
$('fold').onclick=()=>collapse(true)
function initial(){
 place='world';$('pick').value='';$('kicker').textContent='Указатель';$('current').textContent=''
 $('info').innerHTML='<h2>Расколотое кольцо</h2><p>Выберите поселение на карте или откройте город, чтобы исследовать его улицы и здания.</p><div class="featured"><button data-city="21"><img src="'+pics[8]+'" alt=""><span>Сил’Форд<small>Эльмария</small></span></button><button data-city="18"><img src="'+arkArt+'" alt=""><span>Арканор<small>Селиндар</small></span></button></div><h3>Державы</h3><div id="kingdoms"></div>'
 all('[data-city]').forEach(b=>b.onclick=()=>town(b.dataset.city))
 for(let i=0;i<7;i++){
   const btn=document.createElement('button');btn.textContent=places[i][2];btn.onclick=()=>display(i);$('kingdoms').append(btn)
 }
}
function markList(){
 let ids=[]
 try{ids=JSON.parse(localStorage.getItem('maten.map.favorites')||'[]')}catch{}
 for(const opt of $('pick').options)if(towns[opt.value]){
   const t=towns[opt.value];opt.textContent=(ids.includes(t.id)?'★ ':'')+t.name
 }
}
markList()
const arkArt=window.arkPreview
$('overview').onclick=()=>{panel('land');ui.zoom(1);initial();draw();parent.postMessage('#world','*')}
all('[data-tool]').forEach(b=>b.onclick=()=>{
 const k=b.dataset.tool
 if(k==='path'){one('#regionSheet button[data-local]').click();return}
 if(k===current&&!document.body.classList.contains('wide')&&k!=='land'){panel('land');return}
 panel(k)
 if(k==='land'){initial();draw();$('pick').focus();parent.postMessage('#world','*')}
})
let opening=false;let place='world';const oldTown=town,oldDisplay=display
display=function(i){
 oldDisplay(i)
 if(i===undefined){if(!opening){initial();syncAddress()}return}
 panel('land');$('pick').value='';draw();$('current').textContent=places[i][2];place='region-'+i;syncAddress()
 if(+i===2){const region=$('open11').cloneNode(true);region.removeAttribute('id');region.textContent='Карта Эльмарии →';$('info').append(region)}
 const link={0:'podgornoe-tsarstvo-kragmar',2:'korolevstvo-elmariya',5:'lunnaya-konfederatsiya-selindar'}[i]
 if(link)addLink('Читать о державе','mir/'+link)
}
function addLink(title,id){
 const a=document.createElement('a');a.href='../'+id+'/index.html';a.target='_top';a.textContent=title+' →';$('info').append(a)
}
town=function(i){
 if(!towns[i]){initial();draw();return}
 panel('land')
 opening=true;try{oldTown(i)}finally{opening=false}
 const t=towns[i],info=$('info')
 $('current').textContent=t.name;$('kicker').textContent=t.role
 const banner=info.querySelector('.banner')
 if(+i===18&&banner){
   banner.querySelector('img').src=arkArt
   banner.querySelector('span').textContent='Панорама Арканора ↗'
   banner.onclick=()=>info.querySelector('[data-ark]').click()
   info.prepend(banner)
 }
 const go=[...info.querySelectorAll('button')].find(b=>b.textContent.includes('Начать путь'))
 if(go){const run=go.onclick;go.onclick=()=>{panel('travel');run()}}
 if(window.atlasArticles){
   const article=window.atlasArticles[t.id]
   const description=document.createElement('p')
   description.textContent=article ? article.summary : 'Статья пока не привязана.'
   info.append(description)
   if(article){
     addLink('Читать: '+article.title,article.id)
     addLink('Связи статьи','sozvezdie')
     info.lastChild.href+='#'+encodeURIComponent(article.id)
   }
 }else if(+i===21){addLink('Статья о Сил’Форде','mir/sil-ford');addLink('Связи города','sozvezdie');info.lastChild.href+='#mir%2Fsil-ford'}
 if(+i===18)addLink('Лунная Конфедерация','mir/lunnaya-konfederatsiya-selindar')
 
 const title=info.querySelector('strong')
 if(title?.nextSibling?.nodeType===3)title.nextSibling.textContent=t.country
 const fav=document.createElement('button')
 fav.className='favorite'
 function favorites(){try{return JSON.parse(localStorage.getItem('maten.map.favorites')||'[]')}catch{return []}}
 function mark(){
   const on=favorites().includes(t.id)
   fav.textContent=on?'★':'☆';fav.setAttribute('aria-label','Избранное · '+t.name);fav.setAttribute('aria-pressed',on)
 }
 fav.onclick=()=>{
   const ids=favorites()
   try{localStorage.setItem('maten.map.favorites',JSON.stringify(ids.includes(t.id)?ids.filter(id=>id!==t.id):[...ids,t.id]));mark();markList()}catch{fav.title='Браузер запретил сохранение'}
 }
 mark();title.prepend(fav)
 if(+i===21||+i===18){
   const day=+i===18?3:2
   if(window.atlasDay>=day){
     addLink('В летописи · День '+day,'letopis')
     info.lastChild.href+='#'+window.dayIds[day]
   }
 }
 const enter=info.querySelector('[data-sf],[data-ark]')
 if(enter&&banner)banner.after(enter)
 place=t.id;syncAddress()
}
const oldDraw=draw
const updateTrip=()=>{
 if(current!=='travel')return
 const route=[$('start').value,$('end').value].map(id=>towns[id]?.name).filter(Boolean)
 $('current').textContent=route.join(' → ')||'Путевой лист'
}
$('travel').addEventListener('change',updateTrip)
$('travel').addEventListener('click',updateTrip)
draw=function(){
 oldDraw()
 all('#towns [data-town]').forEach(g=>{
   const n=towns[g.dataset.town];g.setAttribute('role','button');g.setAttribute('tabindex',active('measure')?-1:0);g.setAttribute('aria-label',n.name)
   g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();town(g.dataset.town);$('pick').focus()}}
 })
}
all('[data-stair],#elm11 [data-local]').forEach(g=>{g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',g.hasAttribute('data-stair')?'Перейти по лестнице':'Окрестности Сил’Форда');g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();g.dispatchEvent(new MouseEvent('click',{bubbles:true}))}}})
document.addEventListener('keydown',e=>{
 if(one('dialog[open]')||e.target.matches('input,select,textarea'))return
 if(e.key==='/'){e.preventDefault();parent.postMessage('library','*')}
 if(e.key==='Escape'){if(active('measure'))panel('land');else $('wide').click()}
 if(e.key==='+'||e.key==='=')$('plus').click()
 if(e.key==='-')$('minus').click()
})
const touch=new Map()
let dist=0
const gap=()=>{const [a,b]=[...touch.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
map.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return
 touch.set(e.pointerId,e)
 if(touch.size===2){window.pinching=true;dist=gap()}
})
map.addEventListener('pointermove',e=>{
 if(!touch.has(e.pointerId))return
 touch.set(e.pointerId,e)
 if(touch.size===2&&dist>0){const d=gap();ui.zoom(ui.scale*d/dist);dist=d}
})
for(const type of ['pointerup','pointercancel'])map.addEventListener(type,e=>{
 touch.delete(e.pointerId);if(!touch.size)setTimeout(()=>window.pinching=false,120)
})
map.addEventListener('click',e=>{if(window.pinching)e.stopImmediatePropagation()},true)
const updateNav=()=>{if(current==='travel')updateTrip()}
all('[data-tool]').forEach(b=>b.addEventListener('click',updateNav))
const ark=one('#ark15 nav')
new MutationObserver(()=>{const activeTab=ark.querySelector('[aria-pressed=true]');if(activeTab)ark.scrollLeft=Math.max(0,activeTab.offsetLeft-ark.clientWidth/2)}).observe(ark,{subtree:true,attributes:true,attributeFilter:['aria-pressed']})
panel('land');initial();draw()
const stops=window.trailDays
const jump=document.createElement('nav')
jump.className='days';jump.setAttribute('aria-label','Дни пути')
$('story').before(jump)
function goDay(day){
 const index=stops.indexOf(day)
 if(index>=0)all('#scenery button')[index].click()
}
for(const n of new Set(stops)){
 const btn=document.createElement('button');btn.textContent='День '+n;btn.dataset.day=n
 btn.onclick=()=>goDay(n);jump.append(btn)
}
if(!stops.length)for(const id of ['prevStop','nextStop','toggleTrail'])$(id).hidden=true
function syncAddress(){
 let name=place
 if($('localMap').open){
   const stop=Number($('story').dataset.stop)||0
   name='trail/'+(stops[stop]||0)+'/'+stop
   for(const b of jump.children)b.setAttribute('aria-pressed',Number(b.dataset.day)===stops[stop])
 }
 if($('sf13').open)name='settlement-22/plan/'+$('sfList').value
 if($('inn14').open)name='settlement-22/inn/'+all('#inn14 [data-view]').findIndex(b=>b.getAttribute('aria-pressed')==='true')
 if($('ark15').open)name='settlement-19/ark/'+all('#ark15 nav button').findIndex(b=>b.getAttribute('aria-pressed')==='true')
 parent.postMessage('#'+name,'*')
}
const observe=new MutationObserver(syncAddress)
for(const node of all('dialog'))observe.observe(node,{attributes:true,attributeFilter:['open']})
for(const node of all('#ark15 nav,#inn14 .bar14,#sfArt,#story'))observe.observe(node,{attributes:true,subtree:true,attributeFilter:['aria-pressed','data-stop']})
const storyLink=document.createElement('button')
storyLink.textContent='Продолжить в Арканоре →'
$('story').after(storyLink)
function storyChange(){
 storyLink.hidden=stops[Number($('story').dataset.stop)]!==3
}
storyLink.onclick=()=>{$('localMap').close();town(18);one('#info [data-ark]').click()}
new MutationObserver(storyChange).observe($('story'),{attributes:true});storyChange()
function restore(){
 const [target,level,part]=location.hash.slice(1).split('/')
 const index=towns.findIndex(a=>a.id===target)
 if(index!==-1)town(index)
 else if(/^region-[0-7]$/.test(target))display(+target.slice(-1))
 else if(target==='trail'){
   one('#regionSheet button[data-local]').click()
   if(stops[+part]===+level)all('#scenery button')[+part]?.click()
   else goDay(+level)
 }
 if(index===18&&level==='ark'){
   one('#info [data-ark]').click();all('#ark15 nav button')[+part]?.click()
 }
 if(index===21&&['plan','inn'].includes(level)){
   one('#info [data-sf]').click()
   const pins=all('#sfArt button')
   if(level==='plan')pins[+part]?.click()
   else{pins[3].click();$('visit14').click();all('#inn14 [data-view]')[+part]?.click()}
 }
}
restore()
})()
