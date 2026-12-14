;(()=>{
 const {articles,days}=window.matenProgress
 const key='maten.wiki.progress.v1'
 function read(){
   try{return localStorage.getItem(key)||'all'}catch{return 'all'}
 }
 const saved=read()
 const limit=saved==='all'?Infinity:Math.max(0,days.indexOf(saved))
 const hashId=hash=>hash.replace(/^#(recap-|text-)?/,'')
 const allowed=id=>(articles[id]||0)<=limit
 const visible=url=>url.includes('#session-')?days.indexOf(url.split('#')[1])<=limit:allowed(url.slice(12,-1))
 function picker(){
   const label=document.createElement('label')
   label.className='progress-choice'
   label.append('Показывать события')
   const select=document.createElement('select')
   select.name='progress'
   select.add(new Option('Все события','all'))
   days.forEach((id,i)=>select.add(new Option(i?'До конца '+i+'-го дня':'До начала игры',id)))
   select.value=saved
   label.append(select)
   select.onchange=()=>{
     try{localStorage.setItem(key,select.value)}
     catch{select.value=saved;label.append(' Не удалось сохранить выбор. Разрешите хранение данных в браузере.');return}
     location.reload()
   }
   return label
 }
 window.matenGuard={allowed,visible,picker}
 window.addEventListener('pageshow',()=>{if(read()!==saved)location.reload()})
 window.addEventListener('storage',e=>{if(e.key===key&&read()!==saved)location.reload()})
 const all=s=>[...document.querySelectorAll(s)]
 const one=s=>document.querySelector(s)
 const actions=one('.session-actions')
 if(actions)actions.before(picker())
 if(limit>=days.length-1)return
 const article=one('[data-article-id]')
 const locked=article&&!allowed(article.dataset.articleId)
 const notice=(text,control=false)=>{
   const box=document.createElement('div')
   box.className='progress-note'
   box.textContent=text
   if(control)box.append(picker())
   return box
 }
 if(locked){
   const day=articles[article.dataset.articleId]
   const heading=one('.page-heading')
   heading.querySelectorAll('p').forEach(p=>p.remove())
   const timeline=article.querySelector('.relations section:has(a[href*="letopis/#session-"])')
   article.replaceChildren(notice('В статье есть события дня '+day+'. Полный текст и справка скрыты.',true))
   if(timeline){timeline.className='relations';article.append(timeline)}
 }
 for(const [i,id] of days.entries()){
   if(i<=limit)continue
   const section=document.getElementById(id)
   if(!section)continue
   const header=section.querySelector('header')
   header.querySelector('.session-summary')?.remove()
   section.replaceChildren(header,notice('События этого дня скрыты.',true))
   section.classList.add('sealed')
 }
 if(actions){
   const last=days[Math.min(limit,days.length-1)]
   const catchUp=actions.querySelector('.catch-up')
   if(catchUp){
     if(limit===0)catchUp.remove()
     else {catchUp.href='#recap-'+last;catchUp.textContent='Вспомнить день '+limit}
   }
   const end=actions.querySelector('a:last-child')
   if(limit===0)end?.remove()
   else if(end){end.href='#'+last;end.textContent='К последней доступной записи'}
   function locate(){
     const id=hashId(location.hash)
     if(days.indexOf(id)>limit)document.getElementById(id)?.scrollIntoView({behavior:'instant'})
   }
   addEventListener('load',locate)
   addEventListener('hashchange',locate)
 }
 for(const a of all('a[href]')){
   const path=decodeURI(a.pathname).replace(/index\.html$/,'').split('/').slice(-3,-1).join('/')
   if(a.closest('.threads')&&days.indexOf(hashId(a.hash))>limit){a.remove();continue}
   if(allowed(path))continue
   if(a.matches('.atlas-card,[data-filter]')||a.closest('.threads'))a.remove()
   else if(a.closest('.article-copy,.article-facts,.mentioned,.cast,.trail')){
     a.replaceWith(document.createTextNode(a.textContent))
   }
 }
 for(const s of all('.relations section,.relations,.mentioned')){
   if(!s.querySelector('a'))s.remove()
   else if(s.matches('.mentioned'))s.querySelector('summary').textContent='В этой записи'
 }
 for(const d of all('.relations details')){
   const count=d.querySelectorAll('a').length
   if(count)d.querySelector('summary').textContent='Ещё '+count
   else d.remove()
 }
 for(const box of all('.card-grid,.directory')){
   if(!box.querySelector('a'))box.append(notice('Материалы этого раздела пока скрыты.'))
 }
 if(!actions&&!locked&&one('.wiki-page'))one('.wiki-page').append(picker())
})()

