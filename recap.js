(()=>{
 function reveal(){
   const panel=document.getElementById(location.hash.slice(1))
   if(!panel?.matches('details.recap'))return
   panel.open=true
   panel.querySelector('summary').focus({preventScroll:true})
   window.scrollTo({top:window.scrollY+panel.getBoundingClientRect().top-18,behavior:'instant'})
 }
 document.querySelector('.catch-up')?.addEventListener('click',e=>{
   if(location.hash===e.currentTarget.hash)reveal()
 })
 window.addEventListener('hashchange',reveal)
 window.addEventListener('load',reveal)
})()

