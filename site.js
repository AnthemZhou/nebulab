'use strict'
const $ = s => document.querySelector(s)
const root = document.documentElement
const canonical = $('link[rel=canonical]').href
const chinese = () => root.lang === 'zh'
const tr = (en,zh) => chinese() ? zh : en
const frame = $('#frame')
const picture = $('#frame img')
const gallery = [
  ['sabzeruz','Original render','原始版渲染','White and lilac flowers with golden stems','金色花茎与白紫色花瓣'],
  ['study','Study version','优化版渲染','The flowers in the reorganized scene','重新整理节点后的花丛'],
  ['petals','Petal detail','花瓣图案','A symmetrical orange and green flower motif','橙色与绿色的对称花纹'],
  ['flowers','Procedural flowers','程序化小花','Shader nodes and a collection of generated flower patterns','材质节点和不同样式的程序化花纹'],
  ['nodes','Inside Blender','节点示例','Hatching node setup in the Blender editor','Blender 中的排线节点示例']
]
let slide = 0
function show(i) {
  slide = (i + gallery.length) % gallery.length
  const [name, en, zh, desc, descZh] = gallery[slide]
  frame.dataset.index = slide
  picture.src = 'assets/' + name + '.webp'
  picture.alt = tr(desc,descZh)
  $('#caption').textContent = tr(en,zh)
  $('#counter').textContent = '0' + (slide+1) + ' / 05'
}
$('#prev').onclick = () => show(slide-1)
$('#next').onclick = () => show(slide+1)
let start
frame.addEventListener('touchstart',e=>{start=e.touches[0]}, {passive:true})
frame.addEventListener('touchend',e=>{
  if (!start) return
  const {clientX,clientY}=e.changedTouches[0]
  const dx=clientX-start.clientX
  if (Math.abs(dx)>44 && Math.abs(dx)>Math.abs(clientY-start.clientY)) show(slide+(dx<0?1:-1))
  start=null
},{passive:true})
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
  player.replaceChildren(iframe)
  if(player.getBoundingClientRect().top<0)player.scrollIntoView({block:'start'})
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
  document.title=tr('NEBULAB — Free Blender Files & Tutorials · Sabzeruz Festival','NEBULAB · 花神诞祭 Blender 免费工程与视频教程')
  show(slide)
  if (player.querySelector('iframe')) player.querySelector('iframe').title=lessonTitle()
  $('.copyalt').hidden=true
}
const initial = new URL(location.href).searchParams.get('lang')
setLanguage(initial==='zh' ? 'zh' : 'en')
$('#lang').onclick = ()=>{
  setLanguage(chinese()?'en':'zh')
  if (location.protocol==='https:') {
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
    $('#announce').textContent=label.textContent=tr('Link copied','已复制链接')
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
