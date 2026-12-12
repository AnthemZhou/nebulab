'use strict'
const $ = s => document.querySelector(s)
const root = document.documentElement
const canonical = $('link[rel=canonical]').href
const chinese = () => root.lang === 'zh'
const tr = (en,zh) => chinese() ? zh : en
const frame = $('#frame')
const picture = $('#frame img')
const gallery = [
  ['scene','Blender viewport','Blender 视窗','Sabzeruz Festival in the Blender viewport','Blender 视窗里的花神诞祭'],
  ['sabzeruz','Original · Frame 100','原版 · 第 100 帧','White and lilac flowers with golden stems','金色花茎与白紫色花瓣'],
  ['study','Study version · Frame 116','优化版 · 第 116 帧','The flowers in the reorganized scene','重新整理节点后的花丛'],
  ['petals','Flower pattern','花纹','A symmetrical orange and green flower motif','橙色与绿色的对称花纹'],
  ['flowers','Procedural flowers','程序化材质','Shader nodes and a collection of generated flower patterns','材质节点和不同样式的程序化花纹'],
  ['nodes','Hatching nodes','排线节点','Hatching node setup in the Blender editor','Blender 中的排线节点示例']
]
const viewer = $('#viewer')
const large = $('#large')
let slide = 0
function show(i) {
  slide = (i + gallery.length) % gallery.length
  const [name, en, zh, desc, descZh] = gallery[slide]
  frame.dataset.index = slide
  picture.src = 'assets/' + name + '.webp'
  picture.alt = tr(desc,descZh)
  $('#caption').textContent = tr(en,zh)
  $('#counter').textContent = '0' + (slide+1) + ' / ' + String(gallery.length).padStart(2,'0')
  if (viewer.open) {
    large.src = picture.src
    large.alt = picture.alt
    $('#largeCaption').textContent = tr(en, zh)
  }
}
// Match the preview to the download on wide screens.
for (const link of document.querySelectorAll('a[data-preview]')) {
  const index=gallery.findIndex(entry=>entry[0]===link.dataset.preview)
  if(index<0) continue
  const preview = () => {
    if (matchMedia('(min-width: 931px)').matches && !viewer.open) show(index)
  }
  link.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse') preview()})
  link.addEventListener('focus',preview)
}
$('#prev').onclick = () => show(slide-1)
$('#next').onclick = () => show(slide+1)
function browse(step) { show(slide+step) }
$('.back').onclick = () => browse(-1)
$('.forward').onclick = () => browse(1)
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog) dialog.close()}
}
viewer.onkeydown = e => {
  if (e.key==='ArrowLeft') browse(-1)
  if (e.key==='ArrowRight') browse(1)
}
let swipedAt = -1000
frame.onclick = e => {
  if (e.detail && performance.now()-swipedAt < 400) return
  if (!viewer.showModal) {
    window.open(picture.src,'_blank','noopener')
    return
  }
  viewer.showModal()
  show(slide)
}
for (const image of [frame,large]) {
  let start
  image.addEventListener('touchstart',e=>{
    start=e.touches.length===1 ? e.touches[0] : null
  }, {passive:true})
  image.addEventListener('touchend',e=>{
    if (!start) return
    const dx=e.changedTouches[0].clientX-start.clientX
    const dy=e.changedTouches[0].clientY-start.clientY
    start=null
    if (Math.abs(dx)>44 && Math.abs(dx)>Math.abs(dy)) {
      swipedAt=performance.now()
      browse(dx<0?1:-1)
    }
  }, {passive:true})
}
const episodes = [...document.querySelectorAll('.episode')]
const player = $('#player')
let lesson = 0
const lessonTitle = () => episodes[lesson].querySelector('.episodeTitle [lang="'+root.lang+'"]').textContent
function play(index) {
  lesson=index
  const selected=episodes[index]
  episodes.forEach(el=>el.setAttribute('aria-current', String(el===selected)))
  const iframe=document.createElement('iframe')
  iframe.title=lessonTitle()
  iframe.allow='autoplay; fullscreen; picture-in-picture'
  iframe.allowFullscreen=true
  iframe.referrerPolicy='strict-origin-when-cross-origin'
  const {aid,bvid,cid}=selected.dataset
  const params=new URLSearchParams({isOutside:'true',aid,bvid,cid,p:1,autoplay:1,danmaku:0})
  iframe.src='https://player.bilibili.com/player.html?'+params
  $('#source a').href=selected.href
  $('#source span').textContent=lessonTitle()
  $('#source').hidden=false
  player.replaceChildren(iframe)
  if(player.getBoundingClientRect().top<$('header').offsetHeight)player.scrollIntoView({block:'start'})
}
;[$('#play'),...episodes].forEach((el,i)=>{
  el.addEventListener('click',e=>{
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    play(Math.max(0,i-1))
  })
})
function setLanguage(lang) {
  root.lang=lang
  document.title=tr('Sabzeruz Festival — Blender Files & Tutorials | NEBULAB','花神诞祭 — Blender 教程与工程下载 | NEBULAB')
  show(slide)
  if (player.querySelector('iframe')) {
    player.querySelector('iframe').title=lessonTitle()
    $('#source span').textContent=lessonTitle()
  }
  $('.copyalt').hidden=true
}
const initial = new URL(location.href).searchParams.get('lang')
setLanguage(initial==='zh' ? 'zh' : 'en')
$('#lang').onclick = ()=>{
  setLanguage(chinese()?'en':'zh')
  if (/^https?:$/.test(location.protocol)) {
    const url=new URL(location.href)
    if (chinese()) url.searchParams.set('lang','zh')
    else url.searchParams.delete('lang')
    history.replaceState(null,'',url)
  }
}
const copy=$('#copy')
copy.onclick = async ()=>{
  const url=canonical+(chinese()?'?lang=zh':'')
  const label=copy.querySelector('[lang="'+root.lang+'"]')
  const normal=label.textContent
  try {
    await navigator.clipboard.writeText(url)
    copy.disabled=true
    $('#announce').textContent=label.textContent=tr('Link copied','已复制')
    setTimeout(()=>{label.textContent=normal;copy.disabled=false;$('#announce').textContent=''},2000)
  } catch {
    const input=$('.copyalt input')
    input.value=url
    $('.copyalt').hidden=false
    input.focus()
    input.select()
    input.setSelectionRange(0,url.length)
  }
}

// Keep the page navigation usable on a small screen and with the keyboard.
const nav = $('#nav')
const menu = $('#menu')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded',String(open))
  nav.classList.toggle('visible',open)
}
menu.onclick = () => {
  const open=menu.getAttribute('aria-expanded')!=='true'
  toggleMenu(open)
  if (open) nav.querySelector('a').focus({preventScroll:true})
}
document.addEventListener('click',e=>{
  if(!menu.contains(e.target)) toggleMenu(false)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('visible')){
    toggleMenu(false)
    menu.focus()
  }
})
const theme=$('#theme')
function switchTheme(light) {
  root.dataset.theme=light?'light':'dark'
  theme.setAttribute('aria-pressed',String(light))
  $('meta[name=theme-color]').content=light?'#f5f5f2':'#191919'
}
switchTheme(root.dataset.theme==='light')
theme.onclick=()=>{
  switchTheme(root.dataset.theme!=='light')
  try {localStorage.setItem('nebulab-theme',root.dataset.theme)} catch {}
}
const sections=[...nav.querySelectorAll('a[href^="#"]')]
function currentSection(){
  const cur=sections.filter(el=>$(el.hash).getBoundingClientRect().top<innerHeight*.35).pop()
  sections.forEach(el=>{
    el.classList.toggle('active',el===cur)
    if (el===cur) el.setAttribute('aria-current','location')
    else el.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll',currentSection,{passive:true})
currentSection()

// The single film and the downloadable stills have independent viewers.
const reel=$('.reel')
const film=$('#film')
const motion=$('#motion')
const screening=$('#screening')
const cinema=$('#cinema')
const still=$('#still')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let inFrame=false
let autoplay=!reduced.matches && !navigator.connection?.saveData
function syncFilm(){
  if (!inFrame || !autoplay || document.hidden || viewer.open || screening.open || film.hidden) {
    film.pause()
    return
  }
  if (!film.src) film.src=film.dataset.src
  film.muted=true
  film.play().catch(err=>{if(err.name!=='AbortError') autoplay=false})
}
function playback(){
  motion.classList.toggle('playing',!film.paused)
  motion.setAttribute('aria-label',film.paused?'Play / 播放':'Pause / 暂停')
}
motion.onclick=()=>{autoplay=film.paused;syncFilm()}
film.onplay=film.onpause=playback
film.onerror=()=>{film.hidden=true;motion.hidden=true}
document.addEventListener('visibilitychange',syncFilm)
viewer.addEventListener('close',syncFilm)
frame.addEventListener('click',syncFilm)
reduced.addEventListener('change',()=>{
  autoplay=!reduced.matches && !navigator.connection?.saveData
  if(reduced.matches) cinema.pause()
  syncFilm()
})
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry])=>{
    inFrame=entry.isIntersecting
    syncFilm()
  }).observe(reel)
} else {inFrame=true;syncFilm()}

$('#enlarge').onclick=()=>{
  if(!screening.showModal) {
    window.open(film.hidden?film.poster:film.dataset.src,'_blank','noopener')
    return
  }
  screening.showModal()
  syncFilm()
  cinema.hidden=film.hidden || !!cinema.error
  still.hidden=!cinema.hidden
  if(cinema.hidden) return
  if(!cinema.src) cinema.src=film.dataset.src
  if(film.readyState>=1) cinema.currentTime=film.currentTime
  if(autoplay) cinema.play().catch(()=>{})
}
cinema.onerror=()=>{cinema.hidden=true;still.hidden=false}
screening.addEventListener('close',()=>{
  if (!cinema.hidden && cinema.readyState>=2){
    autoplay=!cinema.paused
    if (film.readyState>=1) film.currentTime=cinema.currentTime
  }
  cinema.pause()
  syncFilm()
})

// Roll short labels in place. Their original text remains the accessible name.
const buttons = 'nav .pill, #lang, .actions a, .smallLink, .networks a'
for (const pill of document.querySelectorAll(buttons)) {
  for (const label of pill.querySelectorAll(':scope > span')) {
    const original=label.textContent
    const letters=document.createElement('span')
    letters.className='letters'
    letters.setAttribute('aria-hidden','true')
    let n=0
    for (const char of original) {
      const glyph=document.createElement('span')
      glyph.dataset.glyph=char
      glyph.style.setProperty('--order',String(n++))
      letters.append(glyph)
    }
    const text=document.createElement('span')
    text.className='plain'
    text.textContent=original
    label.classList.add('roll')
    label.replaceChildren(text,letters)
  }
}

// Position each reveal at the point of entry, without a global mousemove loop.
for (const item of document.querySelectorAll(buttons+', .file, .all-files, .episode, .practice summary')) {
  item.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse' || reduced.matches) return
    const box=item.getBoundingClientRect()
    item.style.setProperty('--entry-x', (e.clientX-box.left)+'px')
    item.style.setProperty('--entry-y', (e.clientY-box.top)+'px')
  })
  item.addEventListener('focus',()=>{
    if(!item.matches(':focus-visible')) return
    item.style.removeProperty('--entry-x')
    item.style.removeProperty('--entry-y')
  })
}
