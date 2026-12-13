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
  ['pattern','Flower pattern','花纹','A yellow and green flower motif surrounded by arcs of light','光点环绕的黄绿色花纹'],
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
  picture.src = 'assets/' + name + '-wide.svg'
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
  transition?.finish()
  const atContact = location.hash==='#contact' && atPageEnd()
  const atPlugin = location.hash==='#node-console' &&
    Math.abs($('#node-console').getBoundingClientRect().top-$('header').offsetHeight-18)<3
  setLanguage(chinese()?'en':'zh')
  if (/^https?:$/.test(location.protocol)) {
    const url=new URL(location.href)
    if (chinese()) url.searchParams.set('lang','zh')
    else url.searchParams.delete('lang')
    history.replaceState(null,'',url)
  }
  // Wait for the translated demo and text to finish laying out before restoring the anchor.
  if (atContact || atPlugin) requestAnimationFrame(() => {
    if (atContact) window.scrollTo({top:root.scrollHeight,behavior:'instant'})
    else $('#node-console').scrollIntoView({behavior:'instant'})
    currentSection()
  })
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
function atPageEnd(){
  return window.scrollY+innerHeight>=root.scrollHeight-2
}
function currentSection(){
  const mark=innerHeight*.35
  let cur=sections.filter(el=>$(el.hash).getBoundingClientRect().top<mark).pop()
  if (atPageEnd()) cur=nav.querySelector('[href="#contact"]')
  else if (cur?.hash==='#node-console' && $('#usage').getBoundingClientRect().top<mark) cur=null
  sections.forEach(el=>{
    el.classList.toggle('active',el===cur)
    if (el===cur) el.setAttribute('aria-current','location')
    else el.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll',currentSection,{passive:true})
window.addEventListener('resize',currentSection)
currentSection()

// Use the same muted loop in the page and its enlarged view.
const reel=$('.reel')
const film=$('#film')
const motion=$('#motion')
const resume=$('.resume')
const screening=$('#screening')
const still=$('#still')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let inFrame=false
let autoplay=!reduced.matches && !navigator.connection?.saveData
function filmVisible(){
  return (inFrame || screening.open) && !document.hidden && !viewer.open
}
function playback(){
  const paused=film.paused
  resume.hidden=!paused || !filmVisible()
  motion.setAttribute('aria-label',paused?'Play / 播放':'Pause / 暂停')
}
function syncFilm(){
  if (motion.hidden) return
  if (!autoplay || !filmVisible()) {
    film.pause()
    playback()
    return
  }
  if (!film.src) film.src=matchMedia('(max-width:700px)').matches ? film.dataset.mobile : film.dataset.src
  film.muted=true
  film.play().catch(err=>{
    if (err.name==='AbortError') return
    autoplay=false
    playback()
  })
}
motion.onclick=()=>{autoplay=film.paused;syncFilm()}
film.onplay=film.onpause=playback
film.onerror=()=>{
  if (film.dataset.mobile && !film.src.endsWith(film.dataset.mobile)) {
    film.src=film.dataset.mobile
    syncFilm()
    return
  }
  motion.hidden=true
  still.hidden=false
}
document.addEventListener('visibilitychange',syncFilm)
viewer.addEventListener('close',syncFilm)
frame.addEventListener('click',syncFilm)
reduced.addEventListener('change',()=>{
  autoplay=!reduced.matches && !navigator.connection?.saveData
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
    window.open(motion.hidden?film.poster:film.dataset.src,'_blank','noopener')
    return
  }
  screening.append(motion)
  screening.showModal()
  syncFilm()
}
screening.addEventListener('close',()=>{
  reel.append(motion)
  syncFilm()
})

// Roll short labels in place. Their original text remains the accessible name.
const buttons = 'nav .pill, #lang, .actions a, .smallLink, .networks a, .get-console'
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

// Keep the native disclosure for keyboard users and for visitors without JS.
// The full panel stays in the document until the closing animation finishes.
const guide = $('.practice')
const summary = guide.querySelector('summary')
const guidePanel = $('#node-guide')
let transition = null
let desired = guide.open
function revealGuide(open) {
  desired = open
  const before = guide.open ? guidePanel.getBoundingClientRect().height : 0
  transition?.cancel()
  transition = null
  guide.classList.toggle('closing', !open)
  summary.setAttribute('aria-expanded', String(open))
  if (open) guide.open = true
  const finish = () => {
    guide.open = open
    guide.classList.remove('closing')
    summary.removeAttribute('aria-expanded')
    transition = null
  }
  if (reduced.matches || !guidePanel.animate) return finish()
  const after = open ? guidePanel.scrollHeight : 0
  const tween = guidePanel.animate([
    {height:before+'px', opacity:before ? 1 : 0},
    {height:after+'px', opacity:open ? 1 : 0}
  ], {duration:open ? 440 : 300, easing:'cubic-bezier(.24,.75,.22,1)'})
  transition = tween
  tween.onfinish = () => { if (transition === tween) finish() }
}
summary.addEventListener('click', event => {
  event.preventDefault()
  revealGuide(transition ? !desired : !guide.open)
})
reduced.addEventListener('change', () => transition?.finish())

// A small bilingual search exercise, separate from the Blender implementation.
const examples = [
  ['Noise Texture','噪波纹理','zao bo wen li','texture'],
  ['White Noise Texture','白噪波纹理','bai zao bo wen li','texture'],
  ['Color Ramp','颜色渐变','yan se jian bian','color'],
  ['Mix','混合','hun he','math'],
  ['Mix Color','混合颜色','hun he yan se','color'],
  ['Wave Texture','波浪纹理','bo lang wen li','texture'],
  ['Gradient Texture','渐变纹理','jian bian wen li','texture'],
  ['Image Texture','图像纹理','tu xiang wen li','texture'],
  ['Texture Coordinate','纹理坐标','wen li zuo biao','input'],
  ['Mapping','映射','ying she','vector'],
  ['Map Range','映射范围','ying she fan wei','vector'],
  ['Math','运算','yun suan','math'],
  ['Vector Math','矢量运算','shi liang yun suan','vector'],
  ['Separate XYZ','分离 XYZ','fen li xyz','vector'],
  ['Combine XYZ','合并 XYZ','he bing xyz','vector'],
  ['Object Info','物体信息','wu ti xin xi','input'],
  ['Layer Weight','层权重','ceng quan zhong','input'],
  ['Principled BSDF','原理化 BSDF','yuan li hua bsdf','shader'],
  ['Bump','凹凸','ao tu','vector'],
  ['Normal Map','法线贴图','fa xian tie tu','vector']
]
const demoInput = $('#example-search')
const demoList = $('#demo-list')
const clearSearch = $('#clear-search')
const shortcuts = document.querySelectorAll('.examples button')
function drawMatches() {
  const query = demoInput.value.toLowerCase().replace(/\s+/g,'')
  const matches = examples.filter(([en, zh, py]) =>
    [en, zh, py, py.split(' ').map(word => word[0]).join('')].some(term =>
      term.toLowerCase().replace(/\s+/g,'').includes(query)))
  const rows = []
  for (const [english, chineseName, , group] of matches) {
    const row = document.createElement('li')
    const translation = document.createElement('span')
    row.dataset.group = group
    row.textContent = english
    translation.textContent = chineseName
    row.append(translation)
    rows.push(row)
  }
  if (!matches.length) {
    const empty = document.createElement('li')
    empty.className = 'empty'
    empty.textContent = tr('No match in this sample. Try “noise” or “mix”.','这 20 个示例里没找到，试试「噪波」或「混合」。')
    rows.push(empty)
  }
  demoList.replaceChildren(...rows)
  demoList.scrollTop = 0
  clearSearch.hidden = !demoInput.value
  for (const key of shortcuts) key.setAttribute('aria-pressed',String(query === key.textContent))
}
for (const key of shortcuts) {
  key.addEventListener('click', () => {
    demoInput.value = key.textContent
    drawMatches()
  })
}
clearSearch.onclick = () => {
  demoInput.value = ''
  drawMatches()
  demoInput.focus({preventScroll:true})
}
demoInput.addEventListener('focus', () => demoInput.select())
demoInput.addEventListener('input', event => { if (!event.isComposing) drawMatches() })
demoInput.addEventListener('compositionend', drawMatches)
demoInput.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.isComposing) clearSearch.click()
})
function localizeDemo() {
  demoInput.placeholder = tr('Search by name or pinyin', '输入节点名称或拼音')
  drawMatches()
}
$('#lang').addEventListener('click', localizeDemo)
localizeDemo()
$('.sandbox').hidden = false
