const $=s=>document.querySelector(s)
function node(tag,text,cls){
 const el=document.createElement(tag)
 el.textContent=text
 if(cls)el.className=cls
 return el
}
function menu(open){
 $('#links').classList.toggle('show',open)
 $('#menu').setAttribute('aria-expanded',open)
 $('#menu').setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기')
 $('#menu').textContent=open?'×':'☰'
}
$('#menu').onclick=()=>menu(!$('#links').classList.contains('show'))
$('#links').onclick=()=>menu(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
const api='/api/cms/v1/'
const first=JSON.parse($('#first-load')?.textContent||'{}')
async function read(path){
 if(Object.hasOwn(first,path))return first[path]
 const res=await fetch(api+path)
 if(!res.ok)throw Error(path)
 return (await res.json()).data
}
const load=key=>read(key==='consultation'?'forms/consultation':'boards/'+key+'/posts?pageSize=24')
function unavailable(target){$(target).textContent='지금은 정보를 불러올 수 없습니다. 잠시 후 다시 확인해 주세요.'}
function track(list,items){
 const arrows=list.parentElement.querySelector('.arrows'),filter=list.dataset.filter&&$('#'+list.dataset.filter)
 const fit=()=>{if(arrows)arrows.hidden=list.scrollWidth<=list.clientWidth+1}
 if(arrows){
  addEventListener('resize',fit)
  ;[...arrows.children].forEach((b,i)=>b.onclick=()=>list.scrollBy({left:(i?1:-1)*list.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}))
 }
 const kinds=[...new Set(items.map(i=>i.category).filter(Boolean))]
 if(filter&&kinds.length>1){
  filter.replaceChildren(...['전체',...kinds].map((kind,k)=>{
   const b=node('button',kind)
   b.type='button'
   b.setAttribute('aria-pressed',!k)
   b.onclick=()=>{
    for(const other of filter.children)other.setAttribute('aria-pressed',other===b)
    ;[...list.children].forEach((box,i)=>box.hidden=k&&items[i].category!==kind)
    list.scrollLeft=0;fit()
   }
   return b
  }))
  filter.hidden=false
 }
 fit()
}
for(const list of document.querySelectorAll('[data-board]')){
 const key=list.dataset.board
 load(key).then(items=>{
  const photos=[...list.querySelectorAll('img')]
  list.replaceChildren()
  list.parentElement.hidden=!items.length
  items.forEach((item,index)=>{
   const box=node('article','')
   if(item.imageKey){
    const image=node('img','')
    image.src='/media/'+item.imageKey.split('/').map(encodeURIComponent).join('/')
    image.alt=item.imageAlt||item.title
    box.append(image)
   }else if(photos[index])box.append(photos[index])
   box.append(node('small',item.category))
   const fold=['cases','news'].includes(key)
   const contents=fold?node('details',''):box
   contents.append(node(fold?'summary':'h3',item.title),node('p',item.excerpt))
   if(fold)box.append(contents)
   list.append(box)
  })
  track(list,items)
 }).catch(()=>{list.parentElement.hidden=true})
}

const demo=false
const money=n=>n.toLocaleString('ko-KR')+'원'
const endpoint=api+'bookings'
async function calendar(){
 const {products,settings,today}=await read('bookings')
 const room=products.find(p=>p.slug==='sodam')||products[0]
 if(!room)throw Error()
 $('#room').append(node('h3',room.title),node('p',room.summary),node('strong','1박 '+money(room.price)))
 $('#price').textContent='예약금 '+money(room.deposit)+' · 1박 '+money(room.price)
 $('#agreement').textContent=settings.consentText
 let month=today.slice(0,7),selected='',requestId=0
 const change=n=>new Date(Date.UTC(+month.slice(0,4),+month.slice(5)-1+n,1)).toISOString().slice(0,7)
 async function draw(){
  const n=++requestId
  $('#days').replaceChildren()
  $('#booking').hidden=true
  $('#month strong').textContent=month.replace('-','년 ')+'월'
  $('#prev').disabled=month<=today.slice(0,7)
  $('#next').disabled=change(1)>new Date(Date.parse(today)+room.bookAheadDays*86400000).toISOString().slice(0,7)
  const r=await fetch(endpoint+'/products/'+room.slug+'/availability?month='+month)
  if(!r.ok)throw Error()
  const {days}=(await r.json()).data
  if(n!==requestId)return
  for(const d of '일월화수목금토')$('#days').append(node('span',d))
  for(let j=0;j<new Date(month+'-01').getUTCDay();j++)$('#days').append(node('span',''))
  for(const d of days){
   const b=node('button',Number(d.date.slice(-2)))
   b.disabled=d.state!=='open'||!settings.open
   b.ariaLabel=d.date+(b.disabled?' 예약 불가':' 입실')
   b.onclick=()=>{
    selected=d.date
    for(const other of $('#days').querySelectorAll('button'))other.setAttribute('aria-pressed',b===other)
    $('#booking').reset();$('#booking').hidden=false
    $('#chosen').textContent=selected+' 입실 · 1박'
    $('#feedback').textContent=''
   }
   $('#days').append(b)
  }
  if(!settings.open)$('#feedback').textContent='현재 예약 접수가 닫혀 있습니다.'
 }
 for(const [id,step] of [['prev',-1],['next',1]])$('#'+id).onclick=()=>{month=change(step);$('#feedback').textContent='';draw().catch(()=>unavailable('#feedback'))}
 $('#booking').onsubmit=async e=>{
  e.preventDefault()
  const btn=$('#booking button')
  btn.disabled=true
  try{
   const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},body:JSON.stringify({product:room.slug,version:room.version,date:selected,quantity:1,consent:true,customer:Object.fromEntries(new FormData(e.target))})})
   const result=await r.json()
   await draw()
   $('#feedback').textContent=r.ok&&result.ok?(demo?'예약 신청이 접수되었습니다.':'예약번호 '+result.number+' · 예약금 '+money(result.amount)+' · '+settings.bank.name+' '+settings.bank.account+' '+settings.bank.holder):'예약이 접수되지 않았습니다. 날짜와 입력 내용을 확인해 주세요.'
  }catch{unavailable('#feedback')}finally{btn.disabled=false}
 }
 await draw()
}
calendar().catch(()=>unavailable('#feedback'))
