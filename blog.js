(()=>{
"use strict"
// The wallpaper is 1920 × 1080. Keep the canvas aligned to background-size: cover.
function paintSky(home,signal,night='/night.png'){
  const layer=document.querySelector('#stars'), ctx=layer.getContext('2d')
  const glow=document.querySelector('#glow')
  let w,h,scale,offsetX,offsetY
  function fit(){
    const ratio=Math.min(2,window.devicePixelRatio)
    w=layer.clientWidth; h=layer.clientHeight
    layer.width=Math.round(w*ratio);layer.height=Math.round(h*ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    scale=Math.max(w/1920,h/1080)
    offsetX=(w-scale*1920)*(innerWidth<=780?.62:.5)
    offsetY=(h-scale*1080)*.5
    if(!home)field.resize(w,h)
  }
  const field=home?null:twilight(ctx,signal)
  fit()
  window.addEventListener('resize',fit,{signal})
  if(!home)return
  if(motionReduced())return
  cacheBloom(glow,night,signal)
  const angle=24*Math.PI/180
  // Use real seconds for the fall and size the streak independently of speed.
  const count=160, lifetime=2/3+.1, distance=1500
  const speed=distance/lifetime, streak=31
  const drops=Array.from({length:count},(_,index)=>spawn(index*lifetime/count))
  function spawn(age){
    // Project an ellipsoidal emitter into the scene with nearer, brighter streaks.
    const z=Math.random()*2-1,r=1024*Math.sqrt(1-z*z)*Math.sqrt(Math.random())
    const a=Math.random()*Math.PI*2
    const depth=1/(1+z*.46)
    return {age,depth,alpha:.13+.24*Math.random(),x:r*Math.cos(a),y:r*Math.sin(a)*.25-768}
  }
  const sprite=document.createElement('canvas')
  sprite.width=16;sprite.height=64
  const pen=sprite.getContext('2d')
  const fade=pen.createLinearGradient(0,0,0,64)
  fade.addColorStop(0,'#a7ceff00')
  fade.addColorStop(.6,'#d3e8ffd6')
  fade.addColorStop(1,'#edf9ff')
  pen.fillStyle=fade
  pen.beginPath();pen.moveTo(8,0);pen.lineTo(11,60);pen.quadraticCurveTo(8,68,5,60);pen.fill()
  const start=performance.now()
  let last=start, next=start
  function tick(t){
    if(signal?.aborted)return
    requestAnimationFrame(tick)
    const elapsed=t-last
    if(t+.5<next)return
    const dt=Math.min(elapsed,80)*.001
    last=t
    next=Math.max(next+1000/30,t+1)
    const strength=3.5*(1+Math.sin((t-start)*Math.PI/5000))
    glow.style.opacity=String(strength/7)
    ctx.clearRect(0,0,w,h)
    ctx.save()
    ctx.translate(offsetX+960*scale,offsetY+540*scale)
    ctx.scale(scale,scale)
    ctx.rotate(angle)
    ctx.globalCompositeOperation='lighter'
    for(let j=0;j<drops.length;j++){
      let drop=drops[j]
      drop.age+=dt
      if(drop.age>=lifetime)drop=drops[j]=spawn(drop.age-lifetime)
      const {age,depth,alpha,x,y}=drop
      const len=streak*depth, width=4*Math.min(depth,1.3)
      ctx.globalAlpha=Math.min(.39,alpha*depth)
      ctx.drawImage(sprite,x*depth-width/2,(y+speed*age)*depth-len,width,len)
    }
    ctx.restore()
  }
  requestAnimationFrame(tick)
}

// Filter the original image once. Only opacity changes during the ten-second cycle.
let bloomImage
function cacheBloom(layer,night,signal){
  if(bloomImage){layer.getContext("2d").drawImage(bloomImage,0,0);return}
  const base=new Image()
  base.onload=()=>{
    if(signal?.aborted)return
    const buffer=document.createElement('canvas')
    buffer.width=base.naturalWidth;buffer.height=base.naturalHeight
    const c=buffer.getContext('2d',{willReadFrequently:true})
    c.drawImage(base,0,0)
    const pixels=c.getImageData(0,0,buffer.width,buffer.height)
    const d=pixels.data
    for(let i=0;i<d.length;i+=4){
      const y=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255
      d[i+3]=255*Math.min(1,Math.max(0,y-.46)*4.5)
    }
    c.putImageData(pixels,0,0)
    const out=layer.getContext('2d')
    out.globalCompositeOperation='lighter'
    for(const blur of [1.5,5,15,28]){
      out.filter='blur('+blur+'px)'
      out.drawImage(buffer,0,0,layer.width,layer.height)
      out.drawImage(buffer,0,0,layer.width,layer.height)
    }
    bloomImage=layer
  }
  base.src=night
}

// Prepaint a small set of stars. Brightness changes independently, positions stay fixed.
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
// The site uses the same motion settings as the reviewed offline build.
const followOS=document.documentElement.getAttribute('data-motion')==='system'
const motionReduced=()=>followOS&&reduceMotion.matches
if(!followOS)document.documentElement.classList.add('site-motion')
function twilight(ctx,signal){
  const tau=2*Math.PI
  const sprites=['166,204,255','222,238,255','255,226,189'].map(rgb=>[0,1,2].map(type=>{
    const sprite=document.createElement('canvas')
    sprite.width=sprite.height=64
    const p=sprite.getContext('2d')
    p.translate(32,32)
    const haze=p.createRadialGradient(0,0,0,0,0,32)
    for(const [r,a] of [[0,1],[.10,.96],[.16,.44],[.25,.2],[.5,.064],[1,0]]){
      haze.addColorStop(r,'rgba('+rgb+','+a+')')
    }
    p.fillStyle=haze
    p.fillRect(-32,-32,64,64)
    if(type===2){
      p.fillStyle='rgba('+rgb+',.52)'
      p.beginPath()
      for(let i=0;i<4;i++){
        p.moveTo(0,0);p.lineTo(-2.75,0);p.quadraticCurveTo(-.8,-3,0,-27)
        p.quadraticCurveTo(.8,-3,2.75,0);p.lineTo(0,0)
        p.rotate(tau/4)
      }
      p.fill()
    }
    p.fillStyle=type?'#f3f9ff':'rgb('+rgb+')'
    p.beginPath();p.arc(0,0,type===0?5:3.4,0,tau);p.fill()
    return sprite
  }))
  let w,h,points=[],timer=0,frame=0
  function draw(t){
    ctx.clearRect(0,0,w,h)
    for(const star of points){
      const phase=t*star.rate+star.phase
      const pulse=motionReduced()?.55:.5+.37*Math.sin(phase)+.13*Math.sin(phase*1.79+star.phase)
      const light=star.floor+star.amplitude*pulse
      const size=star.size*(star.bright?.86+.28*pulse:1)
      ctx.globalAlpha=light
      ctx.drawImage(star.sprite,star.x-size/2,star.y-size/2,size,size)
    }
    ctx.globalAlpha=1
  }
  function stop(){clearTimeout(timer);cancelAnimationFrame(frame)}
  function run(){
    stop()
    if(signal.aborted||document.hidden)return
    draw(performance.now())
    if(!motionReduced())timer=setTimeout(()=>{frame=requestAnimationFrame(run)},40)
  }
  function resize(width,height){
    w=width;h=height
    let seed=313
    const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
    const count=Math.max(115,Math.round(w*h/3050))
    points=Array.from({length:count},()=>{
      const x=rand()*w,y=rand()*h,weight=rand()
      const kind=weight>.978?2:weight>.78?1:0
      const tone=rand()
      return {x,y,sprite:sprites[tone<.53?0:tone<.945?1:2][kind],
        phase:rand()*tau,rate:tau/(2900+rand()*5500),bright:kind>0,
        size:kind===2?25+rand()*8:kind===1?13+rand()*8:4+rand()*6,
        floor:kind?.08:.115,amplitude:kind?.91:.26+.41*rand()}
    })
    run()
  }
  signal.addEventListener('abort',stop,{once:true})
  document.addEventListener('visibilitychange',run,{signal})
  return {resize}
}

function bindUI(getDocuments,signal){
const $=s=>document.querySelector(s)
const home=document.body.classList.contains('home')
const nav=$('#nav'), menu=$('#menu')
function toggleNav(show){
  nav.classList.toggle('expanded',show)
  menu.setAttribute('aria-expanded',show)
  menu.setAttribute('aria-label',show?'关闭导航':'展开导航')
}
menu.onclick=()=>toggleNav(!nav.classList.contains('expanded'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))toggleNav(false)},{signal})
const search=$('#search'), input=$('#search input'), hits=$('#hits')
let docs
function results(){
  const q=input.value.trim().toLowerCase()
  hits.replaceChildren()
  if(!q)return
  try{docs??=getDocuments()}
  catch{hits.textContent='搜索索引暂时无法加载';return}
  const filtered=docs.filter(d=>[d.title,d.plain,d.author,...d.tags].join(' ').toLowerCase().includes(q))
  if(!filtered.length)hits.textContent='没有找到相关内容'
  for(const d of filtered){
    const a=document.createElement('a'),tag=document.createElement('small'),excerpt=document.createElement('p')
    tag.textContent=({planets:'行星',fragments:'碎星',comets:'彗星'})[d.kind]+(d.sample?' · 示例':'')
    a.href=d.url
    const pos=Math.max(0,d.plain.toLowerCase().indexOf(q)-19)
    excerpt.textContent=(pos?'…':'')+d.plain.slice(pos,pos+85)
    a.append(tag,document.createTextNode(d.title),excerpt)
    a.onclick=()=>search.close()
    hits.append(a)
  }
}
function resetSearch(){
  input.value=''
  hits.replaceChildren()
}
$('#open').onclick=()=>{
  resetSearch()
  search.showModal()
  input.focus({preventScroll:true})
}
search.addEventListener('close',()=>{if(!search.open)resetSearch()})
input.oninput=results
$('[data-close]').onclick=()=>search.close()
search.onclick=e=>{if(e.target===search)search.close()}
addEventListener('keydown',e=>{
  if(e.key==='Escape')toggleNav(false)
  if(e.key==='/'&&!$('#welcome')&&!$('dialog[open]')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('#open').click()}
},{signal})
const photo=$('#photo'),view=$('.photo-view'),large=$('#photo img'),actual=$('#actual')
function zoom(full){
  view.classList.toggle('actual',full)
  actual.setAttribute('aria-pressed',String(full))
  actual.textContent=full?'适应窗口':'原始大小'
  view.scrollTo(0,0)
}
actual.onclick=()=>{zoom(!view.classList.contains('actual'));view.focus({preventScroll:true})}
$('#dismiss').onclick=view.onclick=()=>photo.close()
function wireProse(root){
root.querySelectorAll('.prose img').forEach(img=>{
  img.tabIndex=0
  img.onclick=()=>{
    large.src=img.src
    large.alt=img.alt||'放大预览'
    photo.showModal()
    zoom(false)
  }
  img.onkeydown=e=>{if(e.key==='Enter')img.click()}
})
root.querySelectorAll('pre').forEach(p=>{
  const b=document.createElement('button')
  b.textContent='复制'
  b.onclick=async()=>{
    try{await navigator.clipboard.writeText(p.querySelector('code').textContent);b.textContent='已复制'}catch{b.textContent='请手动复制'}
    setTimeout(()=>b.textContent='复制',1600)
  }
  p.append(b)
})
}
wireProse(document)
if($('.wall'))bindNoteReader(wireProse,signal)
if(!home){
  const up=$('#up'),progress=$('#reading')
  up.onclick=()=>window.scrollTo(0,0)
  const list=$('.toc>div'),compact=$('.compact-toc')
  const smallLinks=compact?.querySelectorAll('a')
  const items=Array.from(document.querySelectorAll('.toc a'),(link,i)=>({
    link, small:smallLinks?.[i],
    heading:document.getElementById(link.hash.split('#').at(-1))
  })).filter(item=>item.heading)
  let selected
  if(compact){
    compact.addEventListener('click',e=>{
      if(e.target.closest('a'))compact.open=false
    })
    compact.addEventListener('toggle',()=>{
      if(compact.open&&selected?.small)keepVisible(compact,selected.small,compact.querySelector('summary').offsetHeight)
    })
  }
  function keepVisible(panel,link,padding=0){
    if(panel.clientHeight===0)return
    const box=panel.getBoundingClientRect(),row=link.getBoundingClientRect()
    if(row.top<box.top+padding)panel.scrollTop+=row.top-box.top-padding
    else if(row.bottom>box.bottom)panel.scrollTop+=row.bottom-box.bottom
  }
  function onscroll(event){
    up.hidden=scrollY<350
    if(!progress)return
    const range=document.documentElement.scrollHeight-innerHeight
    progress.value=scrollY/Math.max(1,range)
    if(!items.length)return
    const line=$('#topbar').getBoundingClientRect().bottom+Math.max(68,innerHeight*.1)
    let low=0,high=items.length
    while(low<high){
      const mid=(low+high)>>1
      if(items[mid].heading.getBoundingClientRect().top<=line)low=mid+1
      else high=mid
    }
    const active=range>0&&scrollY>=range-2?items.at(-1):items[Math.max(0,low-1)]
    if(active!==selected){
      for(const link of [selected?.link,selected?.small])link?.removeAttribute('aria-current')
      for(const link of [active.link,active.small])link?.setAttribute('aria-current','location')
      selected=active
    }else if(event?.type!=='resize')return
    keepVisible(list,active.link)
  }
  addEventListener('resize',onscroll,{signal})
  addEventListener('scroll',onscroll,{passive:true,signal});onscroll()
}
}

function bindWall(signal,anchor=()=>decodeURIComponent(location.hash.slice(1))){
const wall=document.querySelector('.wall')
const notes=[...wall.children]
function arrange(){
 const cols=innerWidth>735?2:1,gap=20,width=(wall.clientWidth-gap*(cols-1))/cols
 const heights=Array(cols).fill(0)
 notes.forEach(n=>{n.style.width=width+'px'})
 notes.forEach(n=>{
   let j=heights.indexOf(Math.min(...heights))
   n.style.left=(width+gap)*j+'px';n.style.top=heights[j]+'px'
   heights[j]+=n.offsetHeight+gap
 })
 wall.classList.add('ready')
 wall.style.height=Math.max(...heights)+'px'
}
arrange()
const observer=new ResizeObserver(arrange)
notes.forEach(n=>observer.observe(n))
signal?.addEventListener('abort',()=>observer.disconnect())
addEventListener('resize',arrange,{signal})
bindNoteClicks(wall,signal)
function track(){
 const key=notes.filter(n=>n.getBoundingClientRect().top<=innerHeight*.44).at(-1)?.dataset.month||notes[0]?.dataset.month
 const target=document.getElementById(anchor())
 const showing=target&&target.getBoundingClientRect().top>=0&&target.getBoundingClientRect().bottom<=innerHeight
 const active=showing?target.dataset.month:key
 document.querySelectorAll('.timeline a').forEach(a=>a.classList.toggle('on',document.getElementById(decodeURIComponent(a.hash.split('#').at(-1)))?.dataset.month===active))
}
addEventListener('hashchange',track,{signal})
addEventListener('scroll',track,{passive:true,signal});track()
}
// 单文件版。所有页面均在当前文档里，用地址栏的 # 切换。
for(const style of document.querySelectorAll('body > style'))document.head.append(style)
const media={"/night.png":"/blog-assets/dfbc7c99441844d29c637161.webp","/starhorest.jpg":"/blog-assets/8df0f00ae09830f48938a4ad.jpg"}
const decode=s=>{try{return decodeURIComponent(s)}catch{return s}}
const pages=new Map(Array.from(document.querySelectorAll('template[data-page]'),
  item=>[item.dataset.page,item]))
const shell=document.querySelector('#shell')
const siteName=document.title
document.documentElement.style.setProperty('--night-image','url("'+media['/night.png']+'")')
const online=location.protocol!=='file:'
const anchor=()=>decode(online?location.hash.slice(1):location.hash.split('#')[2]||'')
function route(){
  if(!online)return decode(location.hash.split('#')[1]||'/')
  if(location.hash.startsWith('#/')){
    const [old,id]=location.hash.slice(1).split('#')
    if(pages.has(decode(old)))history.replaceState(null,'',location.origin+old+location.search+(id?'#'+id:''))
  }else if(location.href.endsWith('#')&&!location.hash){
    history.replaceState(null,'',location.pathname+location.search)
  }
  return decode(location.pathname.replace(/index[.]html$/,''))
}
const toText=el=>(el?.textContent||'').replace(/\s+/g,' ').trim()
let cachedSearch
function searchDocuments(){
  if(cachedSearch)return cachedSearch
  const entries=[]
  for(const [path,page] of pages){
    const kind=path.split('/')[1], root=page.content
    for(const article of root.querySelectorAll('.reader article,article.note')){
      const note=kind==='fragments'
      const title=toText(article.querySelector(note?'time':'h1'))
      const summary=article.querySelector('.prose').cloneNode(true)
      summary.querySelectorAll('p,br,tr,li,h1,h2,h3,h4,blockquote').forEach(el=>el.after(' '))
      summary.querySelectorAll('.katex-html').forEach(el=>el.remove())
      entries.push({kind,title,plain:toText(summary),sample:!!article.querySelector('.meta em'),
        tags:[toText(article.querySelector('.meta'))],author:'',
        url:(online?'':'#')+path+(note?'#'+encodeURIComponent(article.id):'')})
    }
  }
  return cachedSearch=entries
}
// The wall has its own copy of the text. The stored Markdown output is never reordered.
const fullNotes=new WeakMap()
function prepareNoteCards(main){
  for(const card of main.querySelectorAll('.wall .note')){
    const text=card.querySelector('.prose'),time=card.querySelector('time')
    fullNotes.set(card,text.cloneNode(true))
    const open=document.createElement('button')
    open.type='button'
    open.className='note-open'
    open.title='查看完整随想'
    open.setAttribute('aria-label','打开随想 '+time.textContent)
    open.setAttribute('aria-haspopup','dialog')
    time.parentNode.insertBefore(open,time)
    open.append(time)
    const photos=Array.from(text.querySelectorAll('img'))
    if(!photos.length)continue
    for(const img of photos){
      const link=img.closest('a')
      const node=link&&!link.textContent.trim()&&!link.querySelector('img:nth-of-type(2)')?link:img
      if(node.nextElementSibling?.localName==='br'&&!node.nextSibling?.textContent?.trim())node.nextElementSibling.remove()
      else if(node.previousElementSibling?.localName==='br'&&!node.previousSibling?.textContent?.trim())node.previousElementSibling.remove()
      node.remove()
      img.remove()
    }
    for(const p of text.querySelectorAll('p'))if(!p.textContent.trim()&&!p.querySelector('svg,video,audio,math,code'))p.remove()
    const layout=document.createElement('div'),preview=document.createElement('div')
    layout.className='note-layout'
    if(!text.textContent.trim()&&!text.children.length)layout.classList.add('only-photo')
    preview.className='note-thumb'
    const first=photos[0]
    first.removeAttribute('loading')
    first.alt=first.alt||'随想配图'
    function size(w,h){
      if(!w||!h)return
      layout.classList.toggle('beside',w<=h)
      preview.style.setProperty('--thumb-ratio',w+' / '+h)
      preview.classList.add('sized')
    }
    size(Number(first.getAttribute('width')),Number(first.getAttribute('height')))
    first.onload=()=>size(first.naturalWidth,first.naturalHeight)
    first.onerror=()=>{
      layout.classList.remove('beside')
      preview.classList.add('unavailable')
      first.hidden=true
      const label=document.createElement('span')
      label.textContent='首图未能加载'
      preview.append(label)
    }
    preview.append(first)
    if(photos.length>1){
      const total=document.createElement('span')
      total.className='note-count'
      total.textContent='共 '+photos.length+' 张'
      preview.append(total)
    }
    layout.append(text,preview)
    card.append(layout)
    if(first.hasAttribute('data-missing'))first.onerror()
    else if(first.complete&&first.naturalWidth)first.onload()
  }
}
function bindNoteReader(wireProse,signal){
  const wall=document.querySelector('main .wall')
  const reader=document.createElement('dialog')
  reader.id='note-reader'
  reader.setAttribute('aria-labelledby','note-reader-date')
  const bar=document.createElement('div'),date=document.createElement('time'),close=document.createElement('button')
  bar.className='note-reader-bar'
  date.id='note-reader-date'
  close.type='button'
  close.textContent='×'
  close.setAttribute('aria-label','关闭随想')
  close.autofocus=true
  bar.append(date,close)
  reader.append(bar)
  document.body.append(reader)
  let lastCard
  function open(card){
    if(!card||reader.open||!fullNotes.has(card))return
    stopNoteScroll()
    finishNow()
    lastCard=card
    date.textContent=card.querySelector('time').textContent
    const prose=fullNotes.get(card).cloneNode(true)
    // Don't duplicate markup IDs from the wall when showing the original.
    for(const node of prose.querySelectorAll('[id]'))node.removeAttribute('id')
    for(const img of prose.querySelectorAll('img')){
      img.removeAttribute('loading')
      img.onerror=()=>{
        const label=document.createElement('span')
        label.className='note-failed'
        label.textContent='图片未能加载'+(img.alt?' · '+img.alt:'')
        img.parentNode.insertBefore(label,img)
        img.remove()
      }
      if(img.hasAttribute('data-missing'))img.onerror()
      else if(img.dataset.file)img.src=media[img.dataset.file]
    }
    reader.replaceChildren(bar,prose)
    wireProse(reader)
    reader.showModal()
    reader.scrollTop=0
  }
  function dismiss(){if(reader.open)reader.close()}
  close.onclick=dismiss
  reader.addEventListener('close',()=>{
    if(reader.open)return
    reader.replaceChildren(bar)
    lastCard?.querySelector('.note-open')?.focus({preventScroll:true})
  })
  reader.onclick=e=>{
    if(e.target===reader||e.target.closest('a[href]'))dismiss()
  }
  wall.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
    if(!e.target.closest('.note-open')&&(e.target.closest('a,button,summary,input,select,textarea,pre,code,video,audio')||window.getSelection()?.toString()))return
    open(e.target.closest('.note'))
  },{signal})
  signal.addEventListener('abort',()=>reader.remove(),{once:true})
}
// Keep the real anchor, focus and content for each surviving result.
function filterResults(root,items,matches,updateControls,animate){
  if(animate)finishNow()
  const play=animate&&!motionReduced()&&Element.prototype.animate&&!document.hidden
  const empty=root.querySelector('.empty')
  const next=items.filter(matches)
  const keep=new Set(next)
  const prev=new Map()
  if(play){
    for(const el of items)if(!el.hidden)prev.set(el,el.getBoundingClientRect())
  }
  updateControls()
  for(const el of items)el.hidden=!keep.has(el)
  empty.hidden=!!next.length
  if(!play)return
  const end=new Map(next.map(el=>[el,el.getBoundingClientRect()]))
  const jobs=[],ghosts=[]
  const rest={opacity:1,transform:'none'}
  function clean(){
    if(finishTransition!==clean)return
    finishTransition=null
    for(const node of ghosts)node.remove()
    for(const job of jobs)job.cancel()
  }
  finishTransition=clean
  function move(el,keys,duration,delay,easing=smooth,out=false){
    jobs.push(el.animate(keys,{duration,delay,easing,fill:out?'both':'backwards'}))
  }
  try{
    for(const [el,r] of prev){
      if(keep.has(el)||!inView(r))continue
      const layer=document.createElement('div')
      layer.className='filter-echo'
      layer.setAttribute('aria-hidden','true')
      layer.inert=true
      if(el.matches('.book'))layer.classList.add(el.closest('.list')?'list':'shelf')
      const copy=el.cloneNode(true)
      copy.hidden=false
      copy.removeAttribute('id')
      for(const child of members(copy,'[id]'))child.removeAttribute('id')
      Object.assign(layer.style,{top:r.top+'px',left:r.left+'px',width:r.width+'px',margin:'0',display:'block'})
      layer.append(copy)
      document.body.append(layer)
      ghosts.push(layer)
      move(layer,[rest,{opacity:0,transform:shift(0,44)}],225,0,'cubic-bezier(.38,0,.65,.72)',true)
    }
    let moving=0,appearing=0
    const wait=ghosts.length?145:0
    for(const [el,r] of end){
      const old=prev.get(el)
      if(!inView(r)&&(!old||!inView(old)))continue
      if(!old){
        move(el,[{opacity:0,transform:shift(0,30)},rest],380,wait+95+Math.min(appearing++,8)*43)
        continue
      }
      const x=old.left-r.left,y=old.top-r.top
      if(Math.abs(x)+Math.abs(y)<.5)continue
      const duration=Math.min(570,345+Math.sqrt(Math.hypot(x,y))*6)
      move(el,[{transform:shift(x,y)},{transform:'none'}],duration,wait+Math.min(moving++,8)*30,'cubic-bezier(.27,.08,.2,1)')
    }
    if(!next.length)move(empty,[{opacity:0,transform:shift(0,18)},rest],310,wait)
    if(!jobs.length)clean()
    else Promise.allSettled(jobs.map(a=>a.finished)).then(clean)
  }catch(err){
    clean()
    console.warn('已直接显示筛选结果',err)
  }
}
function bindPlanets(){
  const root=document.querySelector('main .posts')
  const selects=members(root,'select'),reset=root.querySelector('#reset')
  const entries=members(root,'.entry')
  const values=new Map(entries.map(el=>[el,JSON.parse(el.dataset.values)]))
  function filter(animate){
    const q=selects.map(s=>s.value)
    filterResults(root,entries,el=>q.every((s,i)=>{
      const v=values.get(el)[i]
      return !s||(i===2?v.includes(s):v===s)
    }),()=>{reset.hidden=!q.some(Boolean)},animate)
  }
  selects.forEach(s=>s.onchange=()=>filter(true))
  reset.onclick=()=>{selects.forEach(s=>s.value='');filter(true)}
  filter(false)
}
function bindComets(){
  const root=document.querySelector('main .library')
  const books=root.querySelector('#books'),grid=root.querySelector('#grid'),list=root.querySelector('#list')
  function mode(isList){
    books.classList.toggle('list',isList)
    list.setAttribute('aria-pressed',String(isList))
    grid.setAttribute('aria-pressed',String(!isList))
    try{sessionStorage.bookStyle=isList?'list':'grid'}catch{}
  }
  grid.onclick=()=>switchBooks(books,false,mode)
  list.onclick=()=>switchBooks(books,true,mode)
  try{mode(sessionStorage.bookStyle==='list')}catch{mode(false)}
  const tabs=members(root,'.tabs button'),items=members(books,'.book')
  function apply(btn,animate){
    const status=btn.textContent.trim()
    filterResults(root,items,el=>btn===tabs[0]||el.dataset.status===status,
      ()=>tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===btn))),animate)
  }
  tabs.forEach(btn=>btn.onclick=()=>{if(btn.getAttribute('aria-pressed')!=='true')apply(btn,true)})
  apply(tabs[0],false)
}
// The same location can be visited repeatedly, including after scrolling by hand.
let noteFrame=0
function stopNoteScroll(){
  if(noteFrame)cancelAnimationFrame(noteFrame)
  noteFrame=0
}
function noteDuration(distance){
  return Math.min(1100,170+16*Math.sqrt(distance))
}
function locateNote(target,animate){
  stopNoteScroll()
  if(animate)finishNow()
  target.classList.add('selected')
  // Several notes can share the last scroll position. Highlight the exact destination on arrival.
  function arrive(){
    if(!animate||motionReduced())return
    target.classList.remove('arrived')
    void target.offsetWidth
    target.classList.add('arrived')
  }
  const start=scrollY
  const offset=parseFloat(getComputedStyle(target).scrollMarginTop)||document.querySelector('#topbar').getBoundingClientRect().height+24
  const wanted=start+target.getBoundingClientRect().top-offset
  const end=Math.max(0,Math.min(wanted,document.documentElement.scrollHeight-innerHeight))
  const delta=end-start
  const duration=noteDuration(Math.abs(delta))
  if(!animate||document.hidden||motionReduced()||Math.abs(delta)<2){
    window.scrollTo(0,end)
    arrive()
    return
  }
  const begin=performance.now()
  function scrollFrame(now){
    const t=Math.min(1,Math.max(0,(now-begin)/duration))
    window.scrollTo(0,start+delta*t*t*(3-2*t))
    noteFrame=t<1?requestAnimationFrame(scrollFrame):0
    if(t===1)arrive()
  }
  noteFrame=requestAnimationFrame(scrollFrame)
}
function bindNoteClicks(wall,signal){
  for(const event of ['wheel','touchstart','pointerdown','resize','pagehide'])
    addEventListener(event,stopNoteScroll,{passive:true,signal})
  addEventListener('keydown',e=>{
    if(['Escape','PageDown','PageUp','Home','End','ArrowDown','ArrowUp',' '].includes(e.key))stopNoteScroll()
  },{signal})
  signal.addEventListener('abort',stopNoteScroll,{once:true})
  const up=document.querySelector('#up')
  if(up)up.addEventListener('click',stopNoteScroll,{capture:true,signal})
}
const openingKey='stargaze.entered:'+ (online?'web':location.pathname)
function seenOpening(){
  try{return sessionStorage.getItem(openingKey)==='1'}catch{return false}
}
function openIntro(){
  if(current!=='/'||document.querySelector('#welcome'))return
  finishNow()
  window.scrollTo(0,0)
  const top=document.querySelector('#topbar'),main=document.querySelector('body>main')
  const brand=top.querySelector('.brand')
  const curtain=document.createElement('button')
  curtain.type='button'
  curtain.id='welcome'
  curtain.setAttribute('aria-label','进入 '+brand.textContent.trim())
  curtain.className='moonlit'
  const skyLayer=document.createElement('span')
  skyLayer.className='moon-shade'
  skyLayer.setAttribute('aria-hidden','true')
  const lockup=document.createElement('span')
  lockup.className='opening-lockup'
  const title=document.createElement('span'),prompt=document.createElement('span')
  title.className='welcome-title brand'
  title.textContent=brand.textContent
  prompt.className='welcome-prompt'
  prompt.setAttribute('aria-hidden','true')
  for(const name of ['ray left','point','ray right']){
    const mark=document.createElement('span')
    mark.className=name
    prompt.append(mark)
  }
  lockup.append(title,prompt)
  curtain.append(skyLayer,lockup)
  const ctl=new AbortController(),signal=ctl.signal
  const jobs=[]
  let opened=false,closed=false
  function complete(){
    if(closed)return
    closed=true
    ctl.abort()
    if(finishTransition===complete)finishTransition=null
    for(const job of jobs)job.cancel()
    curtain.remove()
    document.documentElement.classList.remove('at-opening')
    top.inert=main.inert=false
    if(opened)try{sessionStorage.setItem(openingKey,'1')}catch{}
  }
  function play(el,keys,duration,delay=0,easing=smooth,exit=false){
    if(el)jobs.push(el.animate(keys,{duration,delay,easing,fill:exit?'both':'backwards'}))
  }
  function rise(el,delay,dy=14,duration=460){
    play(el,[{opacity:0,transform:shift(0,dy)},{opacity:1,transform:'none'}],duration,delay)
  }
  function enter(skip){
    if(opened)return
    opened=true
    if(skip||motionReduced()||!Element.prototype.animate){complete();return}
    finishTransition=complete
    try{
      const start=title.getBoundingClientRect(),dest=brand.getBoundingClientRect()
      const dx=start.left-dest.left+(start.width-dest.width)/2
      const dy=start.top-dest.top+(start.height-dest.height)/2
      const scale=start.width/Math.max(1,dest.width)
      const opacity=Number(getComputedStyle(title).opacity)
      // Hand off to the real brand at the same size and position. No second wordmark.
      curtain.classList.add('unveiling')
      document.documentElement.classList.remove('at-opening')
      curtain.inert=true
      top.inert=main.inert=false
      play(brand,[
        {opacity,transform:shift(dx,dy)+' scale('+scale+')',textShadow:'0 0 28px #abd4fd55'},
        {opacity:1,transform:shift(dx*.49,dy*.42)+' scale('+(1+(scale-1)*.53)+')',offset:.5},
        {transform:'none',textShadow:'0 0 0 transparent'}
      ],810,0,'cubic-bezier(.48,0,.18,1)')
      play(prompt,[{opacity:1,transform:'none'},{opacity:0,transform:'scaleX(.55)'}],205,0,'ease-out',true)
      play(skyLayer,[{opacity:1},{opacity:0}],690,110,'ease-in-out',true)
      play(curtain,[{opacity:1},{opacity:0}],660,435,'ease-in-out',true)
      rise(top.querySelector('nav'),770,0,470)
      rise(top.querySelector('.tools'),810,0,470)
      rise(main.querySelector('.portrait'),830,16,540)
      rise(main.querySelector('.name .sub'),1010,10)
      rise(main.querySelector('.name h1'),1100,12)
      rise(main.querySelector('.sign'),1240,11)
      rise(main.querySelector('.contacts'),1370,10)
      rise(main.querySelector('.gates'),1490,22,460)
      Promise.allSettled(jobs.map(a=>a.finished)).then(complete)
    }catch(error){
      complete()
      console.warn('已直接进入首页',error)
    }
  }
  controller.signal.addEventListener('abort',complete,{once:true,signal})
  curtain.onclick=()=>enter(false)
  addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(opened)complete();else enter(true)}
  },{signal})
  document.body.append(curtain)
  document.documentElement.classList.add('at-opening')
  top.inert=main.inert=true
  curtain.focus({preventScroll:true})
  {
    // Match the moon in the 1920 x 1080 illustration to the wallpaper's cover crop.
    function positionMoon(){
      const scale=Math.max(innerWidth/1920,innerHeight/1080)
      const x=(innerWidth-1920*scale)*(innerWidth<=780?.62:.5)+1270*scale
      const y=(innerHeight-1080*scale)*.5+152*scale
      skyLayer.style.setProperty('--moon-x',x+'px')
      skyLayer.style.setProperty('--moon-y',y+'px')
      skyLayer.style.setProperty('--moon-radius',(245*scale)+'px')
    }
    positionMoon()
    addEventListener('resize',positionMoon,{signal})
    return
  }
}
// Leave the previous layout in a fixed, non-interactive layer while the live books reflow.
function switchBooks(books,toList,applyMode){
  if(books.classList.contains('list')===toList)return
  finishNow()
  if(motionReduced()||!Element.prototype.animate||document.hidden){applyMode(toList);return}
  const box=books.getBoundingClientRect()
  const old=books.cloneNode(true)
  old.removeAttribute('id')
  old.classList.add('shelf','book-exit')
  old.inert=true
  old.setAttribute('aria-hidden','true')
  for(const n of members(old,'[id]'))n.removeAttribute('id')
  Object.assign(old.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',margin:'0'})
  document.body.append(old)
  const jobs=[]
  function clean(){
    if(finishTransition!==clean)return
    finishTransition=null
    old.remove()
    for(const a of jobs)a.cancel()
  }
  finishTransition=clean
  function cells(root){
    return members(root,'.book:not([hidden])').map(el=>({el,r:el.getBoundingClientRect()}))
      .filter(c=>inView(c.r)).sort((a,b)=>a.r.top-b.r.top||a.r.left-b.r.left)
  }
  function move(el,start,end,duration,delay,exit){
    jobs.push(el.animate([start,end],{duration,delay,easing:exit?depart:smooth,fill:exit?'both':'backwards'}))
  }
  try{
    applyMode(toList)
    const leaving=cells(old),entering=cells(books)
    if(!leaving.length&&!entering.length){clean();return}
    // The first (leftmost) column leaves first. Reversing the switch plays it back in reverse.
    const grid=toList?leaving:entering
    const columns=[...new Set(grid.map(c=>Math.round(c.r.left)))].sort((a,b)=>a-b)
    const column=r=>columns.indexOf(Math.round(r.left))
    const columnGap=88
    const stride=Math.min(132,box.width*.22)
    const parked={opacity:1,transform:'none'}
    const side=toList?1:-1
    const exitEnd={opacity:0,transform:shift(-side*stride,0)}
    const entryStart={opacity:0,transform:shift(side*stride,0)}
    let lastExit=0
    for(const {el,r} of leaving){
      const delay=toList?column(r)*columnGap:0
      lastExit=Math.max(lastExit,delay+250)
      move(el,parked,exitEnd,250,delay,true)
    }
    const listGap=Math.min(71,480/Math.max(1,entering.length-1))
    entering.forEach(({el,r},i)=>{
      const delay=toList?i*listGap:(columns.length-1-column(r))*columnGap
      move(el,entryStart,parked,400,Math.max(0,lastExit-56)+delay,false)
    })
    Promise.allSettled(jobs.map(a=>a.finished)).then(clean)
  }catch(error){
    clean()
    console.warn('书架切换已回退到直接显示',error)
  }
}
// Durations are in ms. The reading view never needs an animation to finish to be usable.
const timing={flight:650,partGap:32,night:585,heading:420,row:405,step:62}
const order=['/','/planets/','/comets/','/fragments/','/friends/','/about/']
const primary=order.slice(1,4)
const smooth='cubic-bezier(.22,.74,.2,1)'
const depart='cubic-bezier(.38,0,.72,.42)'
const travel='cubic-bezier(.37,.02,.17,1)'
const inView=r=>r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight
const members=(root,selector)=>Array.from(root.querySelectorAll(selector))
const flightKey=p=>p==='/'?'/':'/'+p.split('/')[1]+'/'
const shift=(x,y)=>'translate3d('+x+'px,'+y+'px,0)'
function compareRoutes(from,to){
  const a=order.indexOf(flightKey(from)),b=order.indexOf(flightKey(to))
  return a===b?(to===flightKey(to)?-1:1):Math.sign(b-a)
}
function prepareMain(main,home){
  main.classList.toggle('landing',home)
  const detail=main.querySelector('.named>span')
  if(!detail)return
  const [label,...tail]=detail.textContent.trim().split(' · ')
  const caption=document.createElement('b'),amount=document.createElement('i')
  caption.className='caption';caption.textContent=label
  amount.className='amount';amount.textContent=tail.length?' · '+tail.join(' · '):''
  detail.replaceChildren(caption,amount)
}
function measureParts(main,section){
  const parts=main.classList.contains('landing')
    ? members(members(main,'.gates a')[primary.indexOf(section)],'svg,strong,small')
    : members(main,'.named>svg,.named>h1,.named .caption')
  return parts.map(el=>{
    const s=getComputedStyle(el),r=el.getBoundingClientRect()
    return {el,r,x:r.left+r.width/2,y:r.top+r.height/2,color:s.color,font:parseFloat(s.fontSize)}
  })
}
// Record geometry while the old page is still laid out, including its scroll offset.
function capture(from,to){
  if(!from||motionReduced()||!Element.prototype.animate||document.hidden)return null
  const main=document.querySelector('body>main')
  const active=document.querySelector('nav [aria-current]')
  const section=from==='/'?to:to==='/'?from:null
  const parts=primary.includes(section)?measureParts(main,section):[]
  return {from,to,section,main,parts,box:main.getBoundingClientRect(),
    nav:active?.getBoundingClientRect(),direction:compareRoutes(from,to)}
}
function visibleRows(root){
  const selector=[
    '.filters','.tabs','.modes','.entry','.book','.note','.timeline','.wrap>.empty',
    '.reader article>.meta','.reader .prose>*','.toc','.compact-toc',
    '.simple>.mini','.simple>.prose>*','.friends>a','.simple>.credit'
  ].join(',')
  const cells=members(root,selector).map(el=>({el,r:el.getBoundingClientRect()}))
    .filter(c=>inView(c.r)).sort((a,b)=>a.r.top-b.r.top||a.r.left-b.r.left)
  // Grid cells on the same baseline lift together. Masonry uses the actual top edge.
  let row=-1,top=-Infinity
  for(const c of cells){
    if(c.r.top>top+12){row++;top=c.r.top}
    c.row=Math.min(row,5)
  }
  return cells
}
let finishTransition=null
function finishNow(){finishTransition?.()}
function transition(snapshot,main,sky,previousSky){
  const {from,to,box,section,parts,direction:d,main:old}=snapshot
  const entering=from==='/',leaving=to==='/'
  const outgoing=document.createElement('div')
  outgoing.className='outgoing'
  outgoing.inert=true
  outgoing.setAttribute('aria-hidden','true')
  old.querySelector('#reading')?.remove()
  old.querySelector('#books')?.classList.add('shelf')
  for(const node of members(old,'[id]'))node.removeAttribute('id')
  Object.assign(old.style,{top:box.top+'px',left:box.left+'px',width:box.width+'px',height:box.height+'px'})
  outgoing.append(old)
  document.body.append(outgoing)
  const animations=[]
  let finished=false
  const cleanup=()=>{
    if(finished)return
    finished=true
    outgoing.remove()
    if(previousSky){previousSky.controller.abort();previousSky.el.remove()}
    for(const animation of animations)animation.cancel()
    if(finishTransition===cleanup)finishTransition=null
  }
  finishTransition=cleanup
  function play(el,frames,duration,delay=0,easing=smooth,exit=false){
    if(!el)return
    const animation=el.animate(frames,{duration,delay,easing,fill:exit?'both':'backwards'})
    animations.push(animation)
  }
  function show(el,delay=0,duration=320,x=0,y=0){
    play(el,[{opacity:0,transform:shift(x,y)},{opacity:1,transform:'none'}],duration,delay)
  }
  function hide(el,delay=0,duration=210,x=0,y=0){
    play(el,[{opacity:1,transform:'none'},{opacity:0,transform:shift(x,y)}],duration,delay,depart,true)
  }
  function fly(before,after,i){
    before.el.style.visibility='hidden'
    const dx=before.x-after.x,dy=before.y-after.y
    const scale=i===0?before.r.width/after.r.width:before.font/after.font
    const sx=i===0?scale:before.r.width/after.r.width
    const position=(v,arc)=>shift(dx*v,dy*v-arc)+' scale('+(1+(sx-1)*v)+','+(1+(scale-1)*v)+')'
    // The first item leads; the text unfurls behind it, then aligns with the destination baseline.
    const arc=Math.min(34,Math.hypot(dx,dy)*.055)*(1-i*.26)
    play(after.el,[
      {transform:position(1,0),color:before.color},
      {transform:position(.48,arc),offset:.52},
      {transform:position(0,0),color:after.color}
    ],timing.flight,timing.partGap*(leaving?2-i:i),travel)
  }
  try{
    const targets=parts.length?measureParts(main,section):[]
    const shared=parts.length===3&&targets.length===3&&[...parts,...targets].every(p=>inView(p.r))
    const rows=visibleRows(main),oldRows=visibleRows(old)
    const active=document.querySelector('nav [aria-current]')
    const next=active?.getBoundingClientRect()
    if(next?.width&&snapshot.nav?.width&&innerWidth>780){
      active.style.setProperty('--distance',(snapshot.nav.left-next.left)+'px')
      active.classList.add('move-line')
    }
    if(entering||leaving){
      const wash=document.querySelector('#topbar .nav-wash')
      const deepen=[{opacity:0},{opacity:.32,offset:.42},{opacity:1}]
      play(wash,entering?deepen:[{opacity:1},{opacity:.32,offset:.58},{opacity:0}],timing.night+100,0,'ease-in-out')
      if(entering){
        play(previousSky.el,[{opacity:1},{opacity:.2,offset:.65},{opacity:0}],timing.night,0,'ease-in-out',true)
        hide(old.querySelector('.identity'),0,300,0,-12)
      }else{
        play(sky,[{opacity:0},{opacity:1}],timing.night,0,'ease-in-out')
        const gate=shared?targets[0].el.closest('a'):null
        for(const node of members(main,'.identity>.portrait,.identity>.name,.identity>.sign,.contacts,.gates>a')){
          if(node!==gate)show(node,shared?190:100,460,0,13)
        }
        if(gate)play(gate.querySelector('.ring'),[{borderColor:'transparent'},{borderColor:'#bbd9ff33'}],255,485)
      }
    }
    if(shared){
      parts.forEach((part,i)=>fly(part,targets[i],i))
      if(entering){
        show(main.querySelector('.amount'),560,240,6,0)
        play(main.querySelector('.named>span'),[{borderColor:'transparent'},{borderColor:'rgba(187,217,255,.15)'}],250,495)
      }else{
        hide(old.querySelector('.named'),0,190)
      }
    }else{
      const headings='.named,.simple>h1,.reader .back,.reader article>h1'
      const distance=Math.min(innerWidth*.28,186)
      // The two headings can start at different left margins. Avoid stacked text in their overlap.
      for(const heading of members(old,headings)){
        play(heading,[{opacity:1,transform:'none'},
          {opacity:0,transform:shift(-d*distance,0)}],205,0,'cubic-bezier(.34,0,.54,.91)',true)
      }
      for(const heading of members(main,headings)){
        show(heading,entering?225:158,timing.heading,d*distance,0)
      }
    }
    // Only the headings reverse. Entries always sink on exit and rise on arrival.
    const travelY=Math.min(48,innerHeight*.057)
    for(const {el,row} of oldRows)hide(el,Math.min(row,3)*13,186,0,travelY)
    for(const {el,row} of rows){
      const delay=entering?(shared?440:295):160
      show(el,delay+row*timing.step,timing.row,0,travelY)
    }
    if(old.querySelector('.reader'))play(old.querySelector('.reader'),[{opacity:1},{opacity:0}],230,0,'ease-in',true)
    if(main.querySelector('.reader'))play(main.querySelector('.reader'),[{opacity:0},{opacity:1}],315,115)
    if(!entering)play(outgoing,[{opacity:1},{opacity:0}],170,115,'ease-in',true)
    const footer=document.querySelector('body>footer')
    if(footer&&!footer.hidden)show(footer,320,265)
    Promise.allSettled(animations.map(a=>a.finished)).then(cleanup)
  }catch(error){
    cleanup()
    console.warn('转场已回退到直接显示',error)
  }
}
// Cancel the transient layer on a second navigation, viewport changes or a manual scroll.
for(const event of ['resize','wheel','touchmove','pagehide'])addEventListener(event,finishNow,{passive:true})
addEventListener('keydown',e=>{
  if(['Escape','PageDown','PageUp','Home','End','ArrowDown','ArrowUp'].includes(e.key))finishNow()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishNow()})

let current,controller,background
function alignSections(signal){
  const brand=document.querySelector('#topbar .brand')
  function align(){
    const r=brand.getBoundingClientRect()
    const end=r.left+r.width-(parseFloat(getComputedStyle(brand).letterSpacing)||0)
    document.body.style.setProperty('--field-end',end+'px')
  }
  align()
  const observer=new ResizeObserver(align)
  observer.observe(brand)
  addEventListener('resize',align,{signal})
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
}
function activateSky(el,home){
  const ctl=new AbortController()
  background={el,controller:ctl}
  paintSky(home,ctl.signal,media['/night.png'])
}
reduceMotion.addEventListener('change',()=>{
  if(!followOS)return
  finishNow()
  background.controller.abort()
  const el=background.el
  if(el.querySelector('#glow'))el.querySelector('#glow').style.opacity='0'
  activateSky(el,current==='/')
})
function go(){
  const firstLoad=current===undefined
  const raw=route()
  const path=pages.has(raw)?raw:'/'
  const samePage=path===current
  stopNoteScroll()
  let snapshot,previousSky
  if(path!==current){
    finishNow()
    snapshot=capture(current,path)
    controller?.abort()
    controller=new AbortController()
    const signal=controller.signal,home=path==='/'
    const reuse=background&&!home&&current!=='/'
    previousSky=reuse?null:background
    current=path
    const frame=shell.content.cloneNode(true)
    const main=frame.querySelector('main')
    main.append(pages.get(path).content.cloneNode(true))
    prepareMain(main,home)
    for(const img of main.querySelectorAll('.friend-avatar img')){
      img.onerror=()=>img.remove()
    }
    const sky=frame.querySelector('.sky')
    if(home){
      sky.classList.add('night')
      frame.querySelector('footer').remove()
      frame.querySelector('#up').remove()
    }else frame.querySelector('#glow').remove()
    if(reuse)sky.replaceWith(background.el)
    if(path==='/fragments/')prepareNoteCards(main)
    for(const img of frame.querySelectorAll('[data-file]'))img.src=media[img.dataset.file]
    for(const a of frame.querySelectorAll('nav a')){
      const url=a.getAttribute('href').slice(online?0:1)
      if(url==='/'?home:path.startsWith(url))a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    }
    document.body.classList.toggle('home',home)
    const wash=document.createElement('div')
    wash.className='nav-wash'
    wash.setAttribute('aria-hidden','true')
    frame.querySelector('#topbar').append(wash)
    document.body.replaceChildren(frame)
    alignSections(signal)
    document.title=home?siteName:toText(main.querySelector('h1'))+' · '+siteName
    if(!reuse)activateSky(sky,home)
    if(previousSky){
      if(snapshot){
        const old=previousSky.el
        old.querySelector('#glow')?.classList.add('bloom')
        for(const canvas of old.querySelectorAll('canvas'))canvas.removeAttribute('id')
        if(home)sky.before(old)
        else sky.after(old)
      }else previousSky.controller.abort()
    }
    bindUI(searchDocuments,signal)
    if(path==='/planets/')bindPlanets()
    if(path==='/comets/')bindComets()
    if(path==='/fragments/')bindWall(signal,anchor)
  }
  document.querySelector('body>main .note.selected')?.classList.remove('selected','arrived')
  const id=anchor(),target=id&&document.getElementById(id)
  if(target){
    if(target.classList.contains('note'))locateNote(target,samePage)
    else target.scrollIntoView({block:'start'})
  }else window.scrollTo(0,0)
  if(firstLoad&&path==='/'&&!seenOpening())openIntro()
  if(snapshot)transition(snapshot,document.querySelector('body>main'),background.el,previousSky)
}

history.scrollRestoration='manual'
addEventListener('hashchange',go)
if(online)addEventListener('popstate',go)
addEventListener('click',e=>{
  if(online){
    const link=e.target.closest('a[href]')
    if(!link||link.target||link.hasAttribute('download')||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    if(link.origin!==location.origin||!pages.has(decode(link.pathname)))return
    e.preventDefault()
    if(link.href!==location.href)history.pushState(null,'',link.href)
    go()
    return
  }
  const a=e.target.closest('a[href^="#/"]')
  if(a&&a.hash===location.hash&&!e.ctrlKey&&!e.metaKey)go()
})
go()

})()

