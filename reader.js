;(()=>{
 const key='maten.wiki.reader.v1'
 const defaults={theme:'paper',size:18,spacing:172,width:1080}
 const root=document.documentElement
 let prefs={...defaults}
 try{Object.assign(prefs,JSON.parse(localStorage.getItem(key)))}catch{}
 function apply(){
   root.dataset.reader=prefs.theme
   root.style.setProperty('--read-size',prefs.size+'px')
   root.style.setProperty('--read-line',prefs.spacing/100)
   root.style.setProperty('--read-width',prefs.width+'px')
 }
 apply()
 document.addEventListener('DOMContentLoaded',()=>{
   const panel=document.createElement('details')
   panel.className='reader'
   panel.innerHTML=`<summary aria-label="Настройки чтения" title="Настройки чтения">Аа</summary>
   <div class="controls"><fieldset><legend>Оформление</legend>
   <label><input type="radio" name="theme" value="paper">Пергамент</label>
   <label><input type="radio" name="theme" value="night">Ночная библиотека</label>
   <label><input type="radio" name="theme" value="clean">Чистая страница</label></fieldset>
   <label>Размер текста <output></output><input type="range" name="size" min="15" max="26"></label>
   <label>Межстрочный интервал <output></output><input type="range" name="spacing" min="135" max="210"></label>
   <label>Ширина страницы <output></output><input type="range" name="width" min="820" max="1320" step="20"></label>
   <button type="button">Сбросить</button><span role="status"></span></div>`
   const meta=document.querySelector('.page-meta')
   if(meta)meta.append(panel)
   else document.querySelector('.wiki-page').prepend(panel)
   function sync(){
     apply()
     for(const input of panel.querySelectorAll('input')){
       const v=prefs[input.name]
       if(input.type==='radio'){input.checked=input.value===v;continue}
       input.value=v
       input.previousElementSibling.value=input.name==='spacing'?String(v/100).replace('.',','):v+' пикс.'
     }
   }
   function update(){
     sync()
     try{localStorage.setItem(key,JSON.stringify(prefs))}catch{panel.querySelector('[role=status]').textContent='Настройки действуют до перезагрузки'}
   }
   panel.oninput=({target:t})=>{prefs[t.name]=t.type==='range'?t.valueAsNumber:t.value;update()}
   panel.querySelector('button').onclick=()=>{prefs={...defaults};update()}
   document.addEventListener('click',e=>{if(!panel.contains(e.target))panel.open=false})
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.open){panel.open=false;panel.querySelector('summary').focus()}})
   window.addEventListener('pageshow',()=>{try{prefs={...defaults,...JSON.parse(localStorage.getItem(key))}}catch{}sync()})
   sync()
 })
})()

