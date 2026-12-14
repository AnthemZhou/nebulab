'use strict'
const $ = s => document.querySelector(s)
const root = document.documentElement
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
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
function updateCounter(label, value, visible) {
  if (label.textContent === value) return
  const previous = label.textContent
  const tag = label.parentElement
  tag.querySelector('.outgoing')?.remove()
  label.textContent = value
  if (!visible || !previous || reduced.matches) return
  const sheet = document.createElement('i')
  sheet.className = 'outgoing'
  sheet.setAttribute('aria-hidden','true')
  sheet.dataset.page = previous
  sheet.onanimationend = sheet.onanimationcancel = () => sheet.remove()
  tag.append(sheet)
}
function show(i) {
  slide = (i + gallery.length) % gallery.length
  const [name, en, zh, desc, descZh] = gallery[slide]
  frame.dataset.index = slide
  picture.src = 'assets/' + name + '-wide.svg'
  picture.alt = tr(desc,descZh)
  $('#caption').textContent = tr(en,zh)
  const count = '0' + (slide+1) + ' / ' + String(gallery.length).padStart(2,'0')
  updateCounter($('#counter'), count, !viewer.open)
  updateCounter($('#largeCounter'), count, viewer.open)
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
  document.title=tr('Sabzeruz Festival — Blender Files & Tutorials | _Anthem_','花神诞祭 — Blender 教程与工程下载 | _Anthem_')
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
  const atContact = atPageEnd()
  // Keep the heading, gallery or demo currently being read at the same height.
  const mark = $('header').offsetHeight + Math.min(100, innerHeight*.12)
  const anchors = document.querySelectorAll('.content > section,#preview,.classroom,.practice,.sandbox,.terms')
  const anchor = [...anchors].filter(el => {
    const box = el.getBoundingClientRect()
    return box.top <= mark && box.bottom > mark
  }).pop()
  const before = anchor?.getBoundingClientRect().top
  setLanguage(chinese()?'en':'zh')
  if (/^https?:$/.test(location.protocol)) {
    const url=new URL(location.href)
    if (chinese()) url.searchParams.set('lang','zh')
    else url.searchParams.delete('lang')
    history.replaceState(null,'',url)
  }
  // Wait for the translated demo and text to finish laying out before restoring the anchor.
  requestAnimationFrame(() => {
    if (atContact) window.scrollTo({top:root.scrollHeight,behavior:'instant'})
    else if (anchor) window.scrollBy({top:anchor.getBoundingClientRect().top-before,behavior:'instant'})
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
  $('meta[name=theme-color]').content=light?'#ffffff':'#000000'
}
switchTheme(root.dataset.theme==='light')
theme.onclick=()=>{
  switchTheme(root.dataset.theme!=='light')
  try {localStorage.setItem('anthem-theme',root.dataset.theme)} catch {}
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

// 127 distinct shader and geometry node names from Blender 5.1.2 in Node Console 1.6.2.
// English, Chinese, Japanese, Korean, Russian, Spanish, pinyin, initials.
const nodeNames = [
  ["Noise Texture","噪波纹理","ノイズテクスチャ","노이즈 텍스처","Текстура шума","Ruido","zaobowenli","zbwl"],
  ["White Noise Texture","白噪波纹理","ホワイトノイズテクスチャ","화이트 노이즈 텍스처","Текстура белого шума","Ruido blanco","baizaobowenli","bzbwl"],
  ["AOV Output","AOV 输出","AOV出力","AOV 출력","Вывод AOV","Salida a AOV","aovshuchu","asc"],
  ["Add Shader","相加着色器","シェーダー加算","추가 셰이더","Сложить шейдеры","Sumar sombreadores","xiangjiazhuoseqi","xjzsq"],
  ["Ambient Occlusion","环境光遮蔽 (AO)","アンビエントオクルージョン","주변 폐색 (AO)","Окружающая окклюзия","Oclusión ambiental","huanjingguangzhebiao","hjgzba"],
  ["Attribute","属性","属性","속성","Атрибут","Atributo","shuxing","sx"],
  ["Background","背景","背景","배경","Фон","Fondo","beijing","bj"],
  ["Bevel","倒角","ベベル","베벨","Фаска","Biselar","daojiao","dj"],
  ["Blackbody","黑体","黒体","블렉보디","Тепловое излучение","Cuerpo negro","heiti","ht"],
  ["Brick Texture","砖墙纹理","レンガテクスチャ","벽돌 텍스처","Текстура кирпича","Ladrillos","zhuanqiangwenli","zqwl"],
  ["Brightness/Contrast","亮度/对比度","輝度/コントラスト","밝기/대비","Яркость/контраст","Brillo / Contraste","liangduduibidu","lddbd"],
  ["Bump","凹凸","バンプ","범프","Карта неровностей","Relieve","aotu","at"],
  ["Camera Data","摄像机数据","カメラデータ","카메라 데이터","Данные камеры","Datos de cámara","shexiangjishuju","sxjsj"],
  ["Checker Texture","棋盘格纹理","チェッカーテクスチャ","체커 텍스처","Клетчатая текстура","Damero","qipangewenli","qpgwl"],
  ["Clamp","钳制","範囲制限","클램프","Ограничение","Limitar","qianzhi","qz"],
  ["Closure Input","闭包输入","クロージャ入力","클로저 입력","Ввод замыкания","Entrada de clausura","bibaoshuru","bbsr"],
  ["Closure Output","闭包输出","クロージャ出力","클로저 출력","Вывод замыкания","Salida de clausura","bibaoshuchu","bbsc"],
  ["Color","颜色","カラー","색상","Цвет","Color","yanse","ys"],
  ["Color Attribute","颜色属性","カラー属性","색상 속성","Атрибут цвета","Atributo de color","yanseshuxing","yssx"],
  ["Color Ramp","颜色渐变","カラーランプ","색상 램프","Градиентная карта","Rampa de color","yansejianbian","ysjb"],
  ["Combine Bundle","合并捆包","バンドル合成","번들 결합","Объединить в связку","Combinar paquete","hebingkunbao","hbkb"],
  ["Combine Color","合并颜色","カラー合成","색상 결합","Комбинировать цвет","Combinar color","hebingyanse","hbys"],
  ["Combine XYZ","合并 XYZ","XYZ合成","결합 XYZ","Комбинировать XYZ","Combinar XYZ","hebingxyz","hbx"],
  ["Curves Info","曲线信息","カーブ情報","커브 정보","Информация о кривых","Información de curvas","quxianxinxi","qxxx"],
  ["Diffuse BSDF","漫射 BSDF","ディフューズBSDF","확산 BSDF","Диффузный BSDF","BSDF Difuso","manshebsdf","msb"],
  ["Displacement","置换","ディスプレイスメント","변위","Смещение","Desplazamiento","zhihuan","zh"],
  ["Emission","自发光","放射","방출","Излучение","Emisión","zifaguang","zfg"],
  ["Environment Texture","环境纹理","環境テクスチャ","환경 텍스처","Текстура окр. среды","Imagen de entorno","huanjingwenli","hjwl"],
  ["Evaluate Closure","解算闭包","クロージャ評価","클로저 평가","Вычислить замыкание","Evaluar clausura","jiesuanbibao","jsbb"],
  ["Float Curve","浮点曲线","Floatカーブ","실수 곡선","Плавающая кривая","Curvar valor","fudianquxian","fdqx"],
  ["Frame","框","フレーム","프레임","Рамка","Marco","kuang","k"],
  ["Fresnel","菲涅尔","フレネル","프레넬","Френель","Fresnel","feinieer","fne"],
  ["Gabor Texture","Gabor 纹理","Gaborテクスチャ","가버 텍스처","Текстура Габора","Gabor","gaborwenli","gwl"],
  ["Gamma","伽玛","ガンマ","감마","Гамма","Gama","jiama","jm"],
  ["Geometry","几何数据","ジオメトリ","지오메트리","Геометрия","Geometría","jiheshuju","jhsj"],
  ["Glass BSDF","玻璃 BSDF","グラスBSDF","유리 BSDF","BSDF Стекла","BSDF Vidrio","bolibsdf","blb"],
  ["Glossy BSDF","光泽 BSDF","光沢BSDF","광택 BSDF","Глянцевый BSDF","BSDF Reflectivo","guangzebsdf","gzb"],
  ["Gradient Texture","渐变纹理","グラデーションテクスチャ","그라디언트 텍스처","Текстура градиента","Gradiente","jianbianwenli","jbwl"],
  ["Group","群组","グループ","그룹","Группа","Grupo","qunzu","qz"],
  ["Group Input","组输入","グループ入力","그룹 입력","Входы группы","Entradas de grupo","zushuru","zsr"],
  ["Group Output","组输出","グループ出力","그룹 출력","Выходы группы","Salidas de grupo","zushuchu","zsc"],
  ["Hair BSDF","毛发 BSDF","ヘアーBSDF","헤어 BSDF","BSDF волос","BSDF Pelo","maofabsdf","mfb"],
  ["Holdout","阻隔","ホールドアウト","홀드아웃","Удержание","Hueco","zuge","zg"],
  ["Hue/Saturation/Value","色相/饱和度/明度","HSV(色相/彩度/明度)","색조/채도/값","Тон/насыщенность/яркость","Tono Saturación Valor","sexiangbaohedumingdu","sxbhdmd"],
  ["IES Texture","IES 纹理","IESテクスチャ","IES 텍스처","IES-текстура","IES","ieswenli","iwl"],
  ["Image Texture","图像纹理","画像テクスチャ","이미지 텍스처","Текстура изображения","Imagen","tuxiangwenli","txwl"],
  ["Invert Color","反色","カラー反転","색상 반전","Инвертировать цвет","Invertir color","fanse","fs"],
  ["Join Bundle","加入捆包","バンドル統合","가입 번들","Соединить связки","Unir paquetes","jiarukunbao","jrkb"],
  ["Layer Weight","层权重","レイヤーウェイト","레이어 웨이트","Вес слоя","Influencia de capa","cengquanzhong","cqz"],
  ["Light Falloff","光线衰减","光の減衰","라이트 감소","Спад света","Decaimiento de luz","guangxianshuaijian","gxsj"],
  ["Light Output","灯光输出","ライト出力","라이트 출력","Вывод источника света","Luz","dengguangshuchu","dgsc"],
  ["Light Path","光程","ライトパス","라이트 경로","Путь света","Trayectoria de rayo","guangcheng","gc"],
  ["Line Style Output","线条样式输出","ラインスタイル出力","라인 스타일 출력","Вывод стиля линий","Estilo de línea","xiantiaoyangshishuchu","xtyssc"],
  ["Magic Texture","迷幻纹理","マジックテクスチャ","매직 텍스처","Магическая текстура","Mágica","mihuanwenli","mhwl"],
  ["Map Range","映射范围","範囲マッピング","맵 범위","Отобразить диапазон","Mapear rango","yingshefanwei","ysfw"],
  ["Mapping","映射","マッピング","맵핑","Отображение","Mapeo","yingshe","ys"],
  ["Material Output","材质输出","マテリアル出力","머티리얼 출력","Вывод материала","Material","caizhishuchu","czsc"],
  ["Math","运算","数式","수학","Математика","Operar","yunsuan","ys"],
  ["Menu Switch","菜单切换","メニュースイッチ","메뉴 전환","Переключатель меню","Intercambiar (menú)","caidanqiehuan","cdqh"],
  ["Metallic BSDF","金属 BSDF","メタリックBSDF","메탈릭 BSDF","Металлик BSDF","BSDF Metálico","jinshubsdf","jsb"],
  ["Mix","混合","ミックス","조합","Смешать","Mezclar","hunhe","hh"],
  ["Mix (Legacy)","混合 (旧版)","ミックス (旧)","믹스 (레거시)","Смешать (устарело)","Mezclar (antiguo)","hunhejiuban","hhjb"],
  ["Mix Shader","混合着色器","シェーダーミックス","조합 셰이더","Смешивающий шейдер","Mezclar sombreadores","hunhezhuoseqi","hhzsq"],
  ["Normal","法向","ノーマル","노멀","Нормаль","Normal","faxiang","fx"],
  ["Normal Map","法线贴图","ノーマルマップ","노멀 맵","Карта нормалей","Mapa de normales","faxiantietu","fxtt"],
  ["Object Info","物体信息","オブジェクト情報","오브젝트 정보","Информация об объекте","Información de objeto","wutixinxi","wtxx"],
  ["Particle Info","粒子信息","パーティクル情報","파티클 정보","Информация о частице","Información de partículas","lizixinxi","lzxx"],
  ["Point Info","点信息","ポイント情報","포인트 정보","Информация о точке","Información de puntos","dianxinxi","dxx"],
  ["Principled BSDF","原理化 BSDF","プリンシプルBSDF","프린시플드 BSDF","Принципиальный BSDF","BSDF Principista","yuanlihuabsdf","ylhb"],
  ["Principled Hair BSDF","原理化毛发 BSDF","プリンシプルヘアーBSDF","프린시플드 헤어 BSDF","Принципиальный BSDF волос","BSDF Pelo Principista","yuanlihuamaofabsdf","ylhmfb"],
  ["Principled Volume","原理化体积","プリンシプルボリューム","프린시플 볼륨","Принципиальный объём","Volumen Principista","yuanlihuatiji","ylhtj"],
  ["RGB Curves","RGB 曲线","RGBカーブ","RGB 커브","RGB-кривые","Curvas RVA","rgbquxian","rqx"],
  ["RGB to BW","去色","RGBのBW化","RGB를 BW로 변환","RGB в оттенки серого","RVA a grises","quse","qs"],
  ["Radial Tiling","径向平铺","放射タイリング","방사형 타일링","Радиальный тайлинг","Repetición radial","jingxiangpingpu","jxpp"],
  ["Ray Portal BSDF","光线传送 BSDF","レイポータルBSDF","레이 포털 BSDF","Лучевой портал BSDF","BSDF Portal de rayos","guangxianchuansongbsdf","gxcsb"],
  ["Raycast","光线投射","レイキャスト","레이캐스트","Пуск лучей","Proyectar rayos","guangxiantoushe","gxts"],
  ["Refraction BSDF","折射 BSDF","屈折BSDF","굴절 BSDF","Преломляющий BSDF","BSDF Refractivo","zheshebsdf","zsb"],
  ["Repeat Input","重复输入","リピート入力","입력 반복","Вход повторения","Entrada de repetición","chongfushuru","cfsr"],
  ["Repeat Output","重复输出","リピート出力","반복 출력","Выход повторения","Salida de repetición","chongfushuchu","cfsc"],
  ["Reroute","转接点","リルート","경로 변경","Перенаправление","Redirigir","zhuanjiedian","zjd"],
  ["Script","脚本","スクリプト","스크립트","Скрипт","Script","jiaoben","jb"],
  ["Separate Bundle","分离捆包","バンドル分離","별도 번들","Разделить связку","Separar paquete","fenlikunbao","flkb"],
  ["Separate Color","分离颜色","カラー分離","별도의 색상","Разделить цвет","Separar en colores","fenliyanse","flys"],
  ["Separate XYZ","分离 XYZ","XYZ分離","분리 XYZ","Разделить XYZ","Separar en XYZ","fenlixyz","flx"],
  ["Shader to RGB","着色器 转 RGB","シェーダーのRGB化","셰이더를 RGB로 변환","Шейдер в RGB","Sombreador a RVA","zhuoseqizhuanrgb","zsqzr"],
  ["Sheen BSDF","边缘光泽 BSDF","シーンBSDF","쉰 BSDF","Лоск BSDF","BSDF Brillo tangencial","bianyuanguangzebsdf","bygzb"],
  ["Sky Texture","天空纹理","大気テクスチャ","하늘 텍스처","Текстура неба","Cielo","tiankongwenli","tkwl"],
  ["Specular BSDF","高光 BSDF","スペキュラーBSDF","스펙큘러 BSF","Отражающий BSDF","BSDF Especular","gaoguangbsdf","ggb"],
  ["Squeeze Value (Legacy)","挤压值 (旧版)","値の絞り込み (旧)","스퀴즈 값 (레거시)","Сжать значение (устарело)","Comprimir valor (antiguo)","jiyazhijiuban","jyzjb"],
  ["Subsurface Scattering","次表面散射 (SSS)","SSS","서브 표면 산란 (SSS)","Подповерхностное рассеивание","Transluminiscencia","cibiaomiansanshesss","cbmsss"],
  ["Tangent","切向(正切)","タンジェント","탄젠트","Тангенс","Tangente","qiexiangzhengqie","qxzq"],
  ["Texture Coordinate","纹理坐标","テクスチャ座標","텍스처 좌표","Текстурные координаты","Coordenadas de texturizado","wenlizuobiao","wlzb"],
  ["Toon BSDF","卡通 BSDF","トーンBSDF","툰 BSDF","Мультяшный BSDF","BSDF Dibujo animado","katongbsdf","ktb"],
  ["Translucent BSDF","半透 BSDF","半透明BSDF","반투명 BSDF","Просвечивающий BSDF","BSDF Translúcido","bantoubsdf","btb"],
  ["Transparent BSDF","透明 BSDF","透過BSDF","투명 BSDF","Прозрачный BSDF","BSDF Transparente","toumingbsdf","tmb"],
  ["UV Along Stroke","沿笔画的UV","UVストローク追従","스트로크를 따라 UV","UV вдоль штриха","UV a lo largo del trazo","yanbihuadeuv","ybhdu"],
  ["UV Map","UV 贴图","UVマップ","UV 맵","UV-Карта","Mapa UV","uvtietu","utt"],
  ["Value","值","値","값","Значение","Valor","zhi","z"],
  ["Vector Curves","矢量曲线","ベクトルカーブ","벡터 커브","Векторные кривые","Curvas vector","shiliangquxian","slqx"],
  ["Vector Displacement","矢量置换","ベクトルディスプレイスメント","벡터 변위","Векторное смещение","Desplazamiento vectorial","shiliangzhihuan","slzh"],
  ["Vector Math","矢量运算","ベクトル演算","벡터 수학","Векторная математика","Operar (vectores)","shiliangyunsuan","slys"],
  ["Vector Rotate","矢量旋转","ベクトル回転","벡터 회전","Вращать вектор","Rotar vector","shiliangxuanzhuan","slxz"],
  ["Vector Transform","矢量变换","ベクトル変換","벡터 변환","Преобразовать вектор","Transformación vectorial","shiliangbianhuan","slbh"],
  ["Volume Absorption","体积吸收","ボリューム吸収","볼륨 흡수","Поглощение объёма","Absorción volumétrica","tijixishou","tjxs"],
  ["Volume Coefficients","体积系数","ボリューム係数","볼륨 계수","Коэффициенты объёма","Coeficientes volumétricos","tijixishu","tjxs"],
  ["Volume Info","体积信息","ボリューム情報","볼륨 정보","Информация об объёме","Información de volumen","tijixinxi","tjxx"],
  ["Volume Scatter","体积散射","ボリューム散乱","볼륨 산란","Рассеивание объёма","Dispersión volumétrica","tijisanshe","tjss"],
  ["Voronoi Texture","沃罗诺伊纹理","ボロノイテクスチャ","보로노이 텍스처","Текстура Вороного","Voronoi","woluonuoyiwenli","wlnywl"],
  ["Wave Texture","波浪纹理","波テクスチャ","웨이브 텍스처","Текстура волны","Ondas","bolangwenli","blwl"],
  ["Wavelength","波长","波長","파장","Длина волны","Longitud de onda","bozhang","bz"],
  ["Wireframe","线框","ワイヤーフレーム","와이어프레임","Каркас","Estructura","xiankuang","xk"],
  ["World Output","世界输出","ワールド出力","월드 출력","Вывод окружающей среды","Entorno","shijieshuchu","sjsc"],
  ["Geometry to Instance","几何到实例","ジオメトリのインスタンス化","지오메트리에서 인스턴스로","Геометрию в экземпляр","Geometría a instancia","jihedaoshili","jhdsl"],
  ["Split to Instances","拆分为实例","インスタンスに分離","인스턴스로 분할","Разделить на экземпляры","Dividir a instancias","chaifenweishili","cfwsl"],
  ["Instance on Points","实例化于点上","ポイントにインスタンス作成","인스턴스 온 포인트","Экземпляр на точки","Instanciar en puntos","shilihuayudianshang","slhyds"],
  ["Instances to Points","实例到点","インスタンスのポイント化","인스턴스에서 포인트로","Точки из экземпляров","Instancias a puntos","shilidaodian","sldd"],
  ["Realize Instances","实现实例","インスタンス実体化","인스턴스 실현","Реализовать экземпляры","Convertir instancias en reales","shixianshili","sxsl"],
  ["Rotate Instances","旋转实例","インスタンス回転","회전 인스턴스","Вращать экземпляры","Rotar instancias","xuanzhuanshili","xzsl"],
  ["Scale Instances","缩放实例","インスタンス拡大縮小","스케일 인스턴스","Масштабировать экземпляры","Escalar instancias","suofangshili","sfsl"],
  ["Set Instance Transform","设置实例变换","インスタンストランスフォーム設定","인스턴스 트랜스폼 설정","Установить трансформацию экземпляра","Definir transformación de instancias","shezhishilibianhuan","szslbh"],
  ["Translate Instances","平移实例","インスタンス移動","인스턴스 번역","Переместить экземпляры","Trasladar instancias","pingyishili","pysl"],
  ["Instance Bounds","实例边界","インスタンス境界","인스턴스 바운드","Границы экземпляра","Limites de instancia","shilibianjie","slbj"],
  ["Instance Transform","实例的变换","インスタンストランスフォーム","인스턴스 트랜스폼","Трансформация экземпляра","Transformación de instancia","shilidebianhuan","sldbh"],
  ["Instance Rotation","实例的旋转","インスタンスの回転","인스턴스 로테이션이나 회전","Вращение экземпляра","Rotación de instancia","shilidexuanzhuan","sldxz"],
  ["Instance Scale","实例的缩放","インスタンスのスケール","인스턴스 스케일","Масштаб экземпляра","Escala de instancia","shilidesuofang","sldsf"],
  ["Ico Sphere","棱角球","ICO球","아이코 스피어","Икосфера","Esfera geodésica","lengjiaoqiu","ljq"],
  ["Mesh Line","网格直线","メッシュライン","메시지 선","Линия-меш","Línea (malla)","wanggezhixian","wgzx"]
]
// Classification and search samples from the same release, limited to these names.
// Each node has a translated menu path and its own Blender type color.
const nodePaths = [
  ["Texture","纹理","テクスチャ","텍스처","Текстура","Textura"],
  ["Output","输出","出力","출력","Вывод","Salida"],
  ["Shader","着色器","シェーダー","셰이더","Шейдер","Sombreador"],
  ["Input","输入","入力","입력","Ввод","Entrada"],
  ["Color","颜色","カラー","색상","Цвет","Color"],
  ["Displacement","置换","ディスプレイスメント","변위","Смещение","Desplazamiento"],
  ["Utilities > Math","实用工具 > 运算","ユーティリティ > 数式","유틸리티 > 수학","Утилиты > Математика","Utilitarios > Operar"],
  ["Node","节点","ノード","노드","Нода","Nodo"],
  ["Utilities","实用工具","ユーティリティ","유틸리티","Утилиты","Utilitarios"],
  ["Utilities > Vector","实用工具 > 矢量","ユーティリティ > ベクトル","유틸리티 > 벡터","Утилиты > Вектор","Utilitarios > Vector"],
  ["Layout","布局","レイアウト","레이아웃","Разметка","Organizar"],
  ["Converter","转换器","コンバーター","컨버터","Преобразователь","Convertir"],
  ["Geometry","几何数据","ジオメトリ","지오메트리","Геометрия","Geometría"],
  ["Geometry > Operations","几何数据 > 操作","ジオメトリ > 処理","지오메트리 > 작업","Геометрия > Операции","Geometría > Operaciones"],
  ["Instance","实例","インスタンス","인스턴스","Экземпляр","Instancia"],
  ["Mesh > Primitives","网格 > 基本体","メッシュ > プリミティブ","메시 > 프리미티브","Меш > Примитивы","Malla > Primitivas"]
]
const nodeStyles = [
  [0,"texture"],
  [0,"texture"],
  [1,"special_output"],
  [2,"shader"],
  [3,"input"],
  [3,"input"],
  [2,"shader"],
  [3,"input"],
  [4,"converter"],
  [0,"texture"],
  [4,"color"],
  [5,"vector"],
  [3,"input"],
  [0,"texture"],
  [6,"converter"],
  [7,"closure"],
  [7,"closure"],
  [3,"input"],
  [3,"input"],
  [4,"converter"],
  [8,"converter"],
  [4,"converter"],
  [9,"converter"],
  [3,"input"],
  [2,"shader"],
  [5,"vector"],
  [2,"shader"],
  [0,"texture"],
  [8,"converter"],
  [6,"converter"],
  [10,"none"],
  [3,"input"],
  [0,"texture"],
  [4,"color"],
  [3,"input"],
  [2,"shader"],
  [2,"shader"],
  [0,"texture"],
  [7,"none"],
  [7,"output"],
  [7,"output"],
  [2,"shader"],
  [2,"shader"],
  [4,"color"],
  [0,"texture"],
  [0,"texture"],
  [4,"color"],
  [8,"converter"],
  [3,"input"],
  [4,"color"],
  [1,"special_output"],
  [3,"input"],
  [1,"special_output"],
  [0,"texture"],
  [9,"converter"],
  [9,"vector"],
  [1,"special_output"],
  [6,"converter"],
  [8,"converter"],
  [2,"shader"],
  [6,"converter"],
  [4,"color"],
  [2,"shader"],
  [9,"vector"],
  [5,"vector"],
  [3,"input"],
  [3,"input"],
  [3,"input"],
  [2,"shader"],
  [2,"shader"],
  [2,"shader"],
  [4,"color"],
  [4,"converter"],
  [9,"vector"],
  [2,"shader"],
  [3,"input"],
  [2,"shader"],
  [7,"none"],
  [7,"none"],
  [10,"none"],
  [8,"script"],
  [8,"converter"],
  [4,"converter"],
  [9,"converter"],
  [4,"converter"],
  [2,"shader"],
  [0,"texture"],
  [2,"shader"],
  [11,"converter"],
  [2,"shader"],
  [3,"input"],
  [3,"input"],
  [2,"shader"],
  [2,"shader"],
  [2,"shader"],
  [3,"input"],
  [3,"input"],
  [3,"input"],
  [9,"vector"],
  [5,"vector"],
  [9,"vector"],
  [9,"vector"],
  [9,"vector"],
  [2,"shader"],
  [2,"shader"],
  [3,"input"],
  [2,"shader"],
  [0,"texture"],
  [0,"texture"],
  [4,"converter"],
  [3,"input"],
  [1,"special_output"],
  [12,"geometry"],
  [13,"geometry"],
  [14,"geometry"],
  [14,"geometry"],
  [14,"geometry"],
  [14,"geometry"],
  [14,"geometry"],
  [14,"geometry"],
  [14,"geometry"],
  [14,"input"],
  [14,"input"],
  [14,"input"],
  [14,"input"],
  [15,"geometry"],
  [15,"geometry"]
]
// Captured order and IDs that qualify for a favorite boost, by input language.
// Other terms use the local name matcher below.
const searchSamples = [
  {
    "ins":[[114,116,124,121,118,117,123,113,122,115,112,120,119,125,126],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "instance":[[114,116,124,121,118,117,123,113,122,115,112,120,119],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "mesh line":[[126],[126]],
    "ico sphere":[[125],[125]],
    "realize":[[116],[116]],
    "instance on points":[[114],[114]],
    "sphere":[[125],[125]],
    "line":[[126],[126]],
    "m":[[60,57,96,55,54,62,64,58,100,59,53,56,14,29,19,21,33,11,25,99,4,12,34,105,110,30,26,70,103,104,106,27,45,20,22,63,102,61],[60,57,96,55,54,62,64,58,100,59,53,56,14,29,61]],
    "mi":[[60,62,26,21,4,33,11,25,64,99,12,34,96,56,59,104,27,45,53,20,28,47,14,29,54,57,58,81,22,55,63,73,83,98,100,101,102,61],[60,62,61]],
    "mix":[[60,62,21,4,26,20,22,61],[60,62,61]],
    "ma":[[57,96,55,54,64,100,53,56,14,29,60,33,45,63,19,21,82,11,25,99,4,12,34,110,30,26,59,62,27,20,58,81,22,83,61],[57,96,55,54,64,100,53,56,14,29,60]],
    "mat":[[57,100,56,14,29,54,60,53,96,82,11,25,64,99,34,59,27,45,81,55,83],[57,100,56,14,29,54,60,53]],
    "math":[[57,100,14,29,54,60,56],[57,100,14,29,54,60]],
    "r":[[75,79,72,54,19,71,84,73,101,76,8,10,21,33,43,46,49,82,109,64,99,39,40,5,12,17,18,23,31,34,48,66,91,110,30,56,3,24,26,35,36,42,59,62,68,70,87,89,93,94,103,104,106,9,13,27,32,37,44,45,53,0,86,107,108,1,28,29,81,22,55,63,83,98,100,102,77,78,61,88,15,16,38],[75,79,72,54,19,71,84,73,101,76,77,78]],
    "ra":[[75,54,19,73,43,82,12,110,30,76,93,94,37,81,83,102,64,56,89,63,10,71,72,84,39,40,5,18,23,31,66,91,79,68,70,103,9,27,107,29,98,101,38,77,78,88],[75,54,19,73]],
    "ram":[[19,110,30,10,43,82,64,75,56,76,89,93,94,27,37,54,81,63,73,83,102],[19]],
    "ramp":[[19,94],[19]],
    "n":[[63,64,0,1,10,21,43,46,109,11,25,99,39,4,5,7,12,17,18,23,31,34,48,51,65,66,67,75,90,91,96,97,105,110,26,68,70,76,89,93,94,103,104,27,37,107,20,47,54,58,81,22,55,73,102,38,77,15,78,16,88],[63,64,0,1,38,77,15,78,16]],
    "no":[[63,64,0,1,107,8,10,19,21,33,43,46,49,71,72,82,84,109,39,4,5,7,12,17,18,23,31,34,48,51,65,66,67,75,90,91,96,97,105,110,68,70,93,94,104,27,20,47,54,81,102,38,77,15,78,16,61,88],[63,64,0,1,38,77,15,78,16]],
    "noi":[[0,1,107,64,68,70,27,63,77,15,16,38,78],[0,1]],
    "nois":[[0,1],[0,1]],
    "noise":[[0,1],[0,1]],
    "c":[[17,14,19,71,12,23,29,22,46,21,98,82,20,18,13,28,91,10,104,8,33,43,49,72,84,109,11,25,64,99,4,65,66,75,59,68,70,76,87,89,93,106,9,53,58,54,55,63,73,83,100,101,102,15,16,61,88],[17,14,19,71,12,23,29,22,46,21,98,82,20,18,13,28,91,10,104,8,33,43,49,72,84,109,15,16,61,88]],
    "co":[[17,19,22,46,21,82,20,18,91,10,104,8,33,43,49,71,72,84,109,28,54,55,63,73,83,98,100,101,102,11,25,64,99,4,12,23,66,75,68,70,76,87,89,93,106,13,107,14,29,61,88,16,15],[17,19,22,46,21,82,20,18,91,10,104,8,33,43,49,71,72,84,109,61,88,16]],
    "col":[[17,19,46,21,82,18,8,10,33,43,49,71,72,84,109,99,4,91,68,70,87,104,20,28,22,54,55,63,73,83,98,100,101,102,61,88,15,16],[17,19,46,21,82,18,8,10,33,43,49,71,72,84,109,61]],
    "colo":[[17,19,46,21,82,18,8,10,33,43,49,71,72,84,109,61],[17,19,46,21,82,18,8,10,33,43,49,71,72,84,109,61]],
    "color":[[17,19,46,21,82,18,8,10,33,43,49,71,72,84,109,61],[17,19,46,21,82,18,8,10,33,43,49,71,72,84,109,61]],
    "map":[[96,55,54,64,56,45,53,14,29,57,60,100],[96,55,54,64]],
    "l":[[51,48,49,30,79,8,10,19,21,33,43,46,71,72,82,84,109,11,25,64,99,4,7,17,18,31,66,97,105,56,35,36,42,59,68,70,87,93,103,104,106,20,28,47,14,29,54,57,60,58,81,22,55,63,73,83,98,100,101,102,61,15,16,88],[51,48,49,30,79]],
    "li":[[51,49,59,20,28,47,14,29,54,57,60,58,81,22,55,63,73,83,98,100,101,102,8,10,19,21,33,43,46,71,72,82,84,109,11,25,64,99,4,17,18,48,97,105,30,79,35,36,42,68,70,87,93,103,104,106,61,15,16,88],[51,49]],
    "lig":[[51,49,109,59,20,28,47,14,29,54,57,60,58,81,22,55,63,73,83,98,100,101,102,61,88],[51,49]],
    "ligh":[[51,49],[51,49]],
    "light":[[51,49],[51,49]],
    "v":[[97,105,100,98,101,106,107,102,70,103,43,104,99,22,54,55,63,73,83,46,71,109,7,23,96,2,27,108,28,29,88],[97,105,100,98,101,106,107,102,70,103,43,104,99,22,54,55,63,73,83,88]],
    "ve":[[100,98,101,102,99,22,54,55,63,73,83,46,71,109,7,23,108,29,43,11,25,64,97,105,70,103,104,106,27,107,28,88,77,78],[100,98,101,102,99,22,54,55,63,73,83]],
    "vec":[[100,98,101,102,99,22,54,55,63,73,83,46,109,7,88],[100,98,101,102,99,22,54,55,63,73,83]],
    "vect":[[100,98,101,102,99,22,54,55,63,73,83,88],[100,98,101,102,99,22,54,55,63,73,83]],
    "vecto":[[100,98,101,102,99,22,54,55,63,73,83],[100,98,101,102,99,22,54,55,63,73,83]],
    "vector":[[100,98,101,102,99,22,54,55,63,73,83],[100,98,101,102,99,22,54,55,63,73,83]],
    "t":[[90,72,44,86,84,108,9,32,45,53,0,73,13,107,93,94,37,102,91,1,27,10,43,46,49,82,109,11,25,64,99,39,40,4,5,7,12,17,18,23,31,34,48,51,65,66,67,75,96,97,105,110,30,79,2,56,42,59,76,89,103,104,106,20,28,47,14,29,54,57,60,58,81,22,55,63,83,98,100,101,77,15,78,16,88],[90,72,44,86,84,108,9,32,45,53,0,73,13,107,93,94,37,102,91,1,27]],
    "te":[[44,86,108,9,32,45,53,0,13,107,37,91,1,27,82,5,18,79,89,106,10,72,84,43,109,11,25,64,99,40,7,34,66,90,2,56,59,76,93,94,103,20,28,47,14,29,54,57,60,58,81,22,55,63,73,83,98,100,101,102,88,16,77,78],[44,86,108,9,32,45,53,0,13,107,37,91,1,27]],
    "tex":[[44,86,108,9,32,45,53,0,13,107,37,91,1,27,10,56,89,106,20,28,47,14,29,54,57,60,58,81,22,55,63,73,83,98,100,101,102],[44,86,108,9,32,45,53,0,13,107,37,91,1,27]],
    "text":[[44,86,108,9,32,45,53,0,13,107,37,91,1,27],[44,86,108,9,32,45,53,0,13,107,37,91,1,27]],
    "textu":[[44,86,108,9,32,45,53,0,13,107,37,91,1,27],[44,86,108,9,32,45,53,0,13,107,37,91,1,27]],
    "textur":[[44,86,108,9,32,45,53,0,13,107,37,91,1,27],[44,86,108,9,32,45,53,0,13,107,37,91,1,27]],
    "texture":[[44,86,108,9,32,45,53,0,13,107,37,91,1,27],[44,86,108,9,32,45,53,0,13,107,37,91,1,27]],
    "rg":[[72,71,84,10,19,43,82,64,39,40,5,18,23,31,66,75,91,110,30,79,56,68,70,76,89,93,94,103,9,27,37,107,29,54,81,63,73,83,98,101,102,38,77,78,88],[72,71,84]],
    "rgb":[[72,71,84,10,5,18],[72,71,84]],
    "nor":[[63,64,8,10,19,21,33,43,46,49,71,72,82,84,109,17,18,91,27,0,107,1,77,78,61,88,15,16,38],[63,64]],
    "norm":[[63,64],[63,64]],
    "norma":[[63,64],[63,64]],
    "normal":[[63,64],[63,64]],
    "cu":[[71,23,29,98,87,8,10,19,21,33,43,46,49,72,82,84,109,11,25,64,99,4,12,17,18,66,75,91,68,70,76,89,93,104,106,13,20,28,14,22,54,55,63,73,83,100,101,102,61,15,16,88],[71,23,29,98]],
    "cur":[[71,23,29,98,99,4,91,87,13,22,54,55,63,73,83,100,101,102],[71,23,29,98]],
    "curv":[[71,23,29,98],[71,23,29,98]],
    "curve":[[71,23,29,98],[71,23,29,98]],
    "s":[[3,62,86,58,84,83,87,82,106,81,43,89,24,26,35,36,42,59,68,70,76,93,94,103,104,10,71,11,25,64,99,4,23,31,75,44,0,1,20,28,47,14,29,54,57,60,22,55,63,73,98,100,101,102,88,15,16],[3,62,86,58,84,83,87,82,106,81,43,89,24,26,35,36,42,59,68,70,76,93,94,103,104,88]],
    "sh":[[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106,43,82,11,25,64,99,4,31,86,28,58,81,83,102,15,16,88],[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106]],
    "sha":[[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106,82,11,25,64,99,81,83],[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106]],
    "shad":[[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106],[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106]],
    "shade":[[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106],[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106]],
    "shader":[[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106],[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106]],
    "a":[[5,2,3,18,4,103,8,10,19,33,43,49,82,84,109,11,25,64,99,12,48,51,66,75,90,91,96,97,110,30,79,56,24,26,35,36,42,59,62,68,70,76,87,89,93,94,104,106,32,37,45,53,108,28,14,29,54,57,60,81,55,63,73,83,100,101,102,77,61,78,88],[5,2,3,18,4,103]],
    "ad":[[3,84,24,26,35,36,42,59,62,68,70,76,87,89,93,94,103,104,106,37,73,8,10,19,33,43,49,82,109,11,25,64,99,4,5,12,18,48,51,66,75,90,91,97,110,30,79,2,56,32,45,53,108,28,14,29,54,57,60,81,55,83,100,101,102,61,88],[3]],
    "add":[[3,84,24,26,35,36,42,59,62,68,70,76,87,89,93,94,103,104,106,37,73],[3]]
  },
  {
    "ins":[[114,116,124,121,118,117,123,113,122,115,112,120,119,125,126],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "instance":[[114,116,124,121,118,117,123,113,122,115,112,120,119],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "mesh line":[[126],[126]],
    "ico sphere":[[125],[125]],
    "realize":[[116],[116]],
    "instance on points":[[114],[114]],
    "sphere":[[125],[125]],
    "line":[[126],[126]],
    "z":[[97,22,83,88],[97]],
    "za":[[12,83,82,81],[]],
    "zao":[[0],[0]],
    "zaob":[[0],[0]],
    "zaobo":[[0,1],[0]],
    "噪":[[0,1],[0]],
    "噪波":[[0,1],[0]],
    "y":[[75,79,34,8,36,86,22,48,83,30,61,88],[]],
    "ys":[[17,55,57,75,79,26,36,48,30],[17,55,57]],
    "ysj":[[19],[]],
    "ysjb":[[19],[19]]
  },
  {
    "ins":[[114,116,124,121,118,117,123,113,122,115,112,120,119,125,126],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "instance":[[114,116,124,121,118,117,123,113,122,115,112,120,119],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "mesh line":[[126],[126]],
    "ico sphere":[[125],[125]],
    "realize":[[116],[116]],
    "instance on points":[[114],[114]],
    "sphere":[[125],[125]],
    "line":[[126],[126]],
    "の":[[63,64,0,72,84,49,1,107,88],[63,64,0]],
    "のい":[[0,1,107,72,84,49,64,63,88],[0]],
    "のいず":[[0,1,107],[0]],
    "ノ":[[63,64,0,72,84,49,1,107,88],[63,64,0]],
    "ノイ":[[0,1,107,72,84,49,64,63,88],[0]],
    "ノイズ":[[0,1,107],[0]],
    "ミ":[[60,62,61,88],[60,61]],
    "ミッ":[[60,61,62],[60,61]],
    "ミック":[[60,61,62],[60,61]],
    "ミックス":[[60,61,62],[60,61]]
  },
  {
    "ins":[[114,116,124,121,118,117,123,113,122,115,112,120,119,125,126],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "instance":[[114,116,124,121,118,117,123,113,122,115,112,120,119],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "mesh line":[[126],[126]],
    "ico sphere":[[125],[125]],
    "realize":[[116],[116]],
    "instance on points":[[114],[114]],
    "sphere":[[125],[125]],
    "line":[[126],[126]],
    "ㄴ":[[],[]],
    "ㄴㅇ":[[0,1],[0,1]],
    "ㄴㅇㅈ":[[0,1],[0,1]],
    "노":[[63,64,0,1,107],[63,64,0,1]],
    "노이":[[0,1,107,64,63],[0,1]],
    "노이즈":[[0,1],[0,1]],
    "노ㅇ":[[0,1,63,64],[0,1]]
  },
  {
    "ins":[[114,116,124,121,118,117,123,113,122,115,112,120,119,125,126],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "instance":[[114,116,124,121,118,117,123,113,122,115,112,120,119],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "mesh line":[[126],[126]],
    "ico sphere":[[125],[125]],
    "realize":[[116],[116]],
    "instance on points":[[114],[114]],
    "sphere":[[125],[125]],
    "line":[[126],[126]],
    "ш":[[84,0,3,62,1,35,36,24,26,104,59,87,103,89,76,68,70,94,93,106,42,60,61],[84,0,3,62,1,35,36,24,26,104,59,87,103,89,76,68,70,94,93,106,42]],
    "шу":[[0,1,42,60,84,35,36,24,26,104,59,87,103,89,76,68,70,94,93,106,3,62,61],[0,1]],
    "шум":[[0,1],[0,1]],
    "ц":[[17,18,82,46,21,72,71,33,19,109,49,8,43,84,10,23,67,66,65,105,36,104,68,70],[17,18,82,46,21,72,71,33,19,109,49,8,43,84,10]],
    "цв":[[17,18,82,46,21,72,71,33,19,109,49,8,43,84,10,20,36,96,5,48,34,12,97,23,67,66,65,105,110,4,75,51,90,91,7,31,2,56,104,68,70,15,16],[17,18,82,46,21,72,71,33,19,109,49,8,43,84,10]],
    "цве":[[17,18,82,46,21,72,71,33,19,109,49,8,43,84,10,36,104],[17,18,82,46,21,72,71,33,19,109,49,8,43,84,10]],
    "цвет":[[17,18,82,46,21,72,71,33,19,109,49,8,43,84,10,104],[17,18,82,46,21,72,71,33,19,109,49,8,43,84,10]],
    "о":[[55,14,87,72,67,103,27,23,106,20,4,66,105,104,54,65,70,96,5,18,48,34,12,97,110,75,51,90,91,7,31,17,2,56,39,40,99,11,64,107,32,1,108,45,100,98,101,22,63,102,73,83,47,109,46,21,8,43,10,89,76,94,93,3,15,77,16,78,61,88],[55,14,87,72,67,103,27,23,106,20,4,66,105,104,54,65,70]],
    "об":[[103,106,20,105,104,65,70,45,55,54,102,22,21,34,23,67,66,4,91,39,40,99,11,64,107,32,1,108,27,100,98,63,14,47,72,109,46,8,43,10,87,89,76,94,93,3,77,78],[103,106,20,105,104,65,70]],
    "объ":[[103,106,20,105,104,65,70,45,22,55,54,102,21],[103,106,20,105,104,65,70]],
    "объе":[[103,106,20,105,104,65,70],[103,106,20,105,104,65,70]],
    "объем":[[103,106,105,104,70,65,20],[103,106,105,104,70]]
  },
  {
    "ins":[[114,116,124,121,118,117,123,113,122,115,112,120,119,125,126],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "instance":[[114,116,124,121,118,117,123,113,122,115,112,120,119],[114,116,124,121,118,117,123,113,122,115,112,120,119]],
    "mesh line":[[126],[126]],
    "ico sphere":[[125],[125]],
    "realize":[[116],[116]],
    "instance on points":[[114],[114]],
    "sphere":[[125],[125]],
    "line":[[126],[126]],
    "r":[[75,79,72,54,19,71,84,73,101,76,8,10,21,33,43,46,49,82,109,64,99,39,40,5,12,17,18,23,31,34,48,66,91,110,30,56,3,24,26,35,36,42,59,62,68,70,87,89,93,94,103,104,106,9,13,27,32,37,44,45,53,0,86,107,108,1,28,29,81,22,55,63,83,98,100,102,77,78,61,88,15,16,38,11,51,7,65,67,105,96,4,90,97,20,58,14,60,57,47],[75,79,72,54,19,71,84,73,101,76,36,0,1,77,78,11,51]],
    "ru":[[0,1,39,40,10,8,71,46,72,19,82,84,43,99,64,11,5,18,7,17,91,12,110,31,34,48,23,65,66,67,105,96,4,75,90,51,97,30,79,56,103,24,87,59,68,36,76,93,94,35,104,106,26,42,62,3,89,70,86,13,32,37,44,45,27,9,53,108,107,20,28,58,29,14,54,60,57,81,47,22,98,55,63,100,73,101,83,102,38,88,15,77,16,78],[0,1]],
    "rui":[[0,1,46,43,11,91,110,66,39,40,79,103,106,37,73,38,88],[0,1]],
    "ruid":[[0,1],[0,1]],
    "ruido":[[0,1],[0,1]],
    "m":[[60,57,96,55,54,62,64,58,100,59,53,56,14,29,19,21,33,11,25,99,4,12,34,105,110,30,26,70,103,104,106,27,45,20,22,63,102,61,49,84,23,65,66,67,24,87,68,36,76,93,94,35,42,3,89,13,88],[60,57,96,55,54,62,64,58,100,59,53,56,14,29,30,61]],
    "me":[[58,59,11,25,64,99,12,34,105,110,30,70,103,104,106,27,21,33,109,4,7,96,56,26,62,45,53,20,14,29,54,57,60,22,55,63,100,77,61,78,88,13,49,19,84,23,65,66,67,24,87,68,36,76,93,94,35,42,3,89,81,47,73,102],[58,59,62,60,61]],
    "mez":[[60,62,49,25,99,64,11,34,103,59,104,106,13,58,61,12,27,88],[60,62,61]],
    "mezc":[[60,62,61],[60,62,61]],
    "mezcl":[[60,62,61],[60,62,61]],
    "mezcla":[[60,62,61],[60,62,61]],
    "mezclar":[[60,62,61],[60,62,61]],
    "c":[[17,14,19,71,12,23,29,22,46,21,98,82,20,18,13,28,91,10,104,8,33,43,49,72,84,109,11,25,64,99,4,65,66,75,59,68,70,76,87,89,93,106,9,53,58,54,55,63,73,83,100,101,102,15,16,61,88,86,48,110,67,105,51,30,103,36,42,62,1,60,77,78],[17,14,19,71,12,23,29,22,46,21,98,82,20,18,13,28,91,10,104,8,33,43,49,72,84,109,15,16,61,88,86,48]],
    "co":[[17,19,22,46,21,82,20,18,91,10,104,8,33,43,49,71,72,84,109,28,54,55,63,73,83,98,100,101,102,11,25,64,99,4,12,23,66,75,68,70,76,87,89,93,106,13,107,14,29,61,88,16,15,30,59,42,1,65,67,105,51,103,110,48,36,62,86,58,60,77,78],[17,19,22,46,21,82,20,18,91,10,104,8,33,43,49,71,72,84,109,61,88,16]],
    "col":[[17,19,46,21,82,18,8,10,33,43,49,71,72,84,109,99,4,91,68,70,87,104,20,28,22,54,55,63,73,83,98,100,101,102,61,88,15,16,23,65,66,67,105,51,103,86,77,78],[17,19,46,21,82,18,8,10,33,43,49,71,72,84,109,61]],
    "colo":[[17,19,46,21,82,18,8,10,33,43,49,71,72,84,109,61,86],[17,19,46,21,82,18,8,10,33,43,49,71,72,84,109,61]],
    "n":[[63,64,0,1,10,21,43,46,109,11,25,99,39,4,5,7,12,17,18,23,31,34,48,51,65,66,67,75,90,91,96,97,105,110,26,68,70,76,89,93,94,103,104,27,37,107,20,47,54,58,81,22,55,73,102,38,77,15,78,16,88,8,49,82,30,79,106,45,108,83,61],[63,64,0,1,38,77,15,78,16,8]],
    "no":[[63,64,0,1,107,8,10,19,21,33,43,46,49,71,72,82,84,109,39,4,5,7,12,17,18,23,31,34,48,51,65,66,67,75,90,91,96,97,105,110,68,70,93,94,104,27,20,47,54,81,102,38,77,15,78,16,61,88,25,99,11,30,79,89,37,108,58,22],[63,64,0,1,38,77,15,78,16]],
    "noi":[[0,1,107,64,68,70,27,63,77,15,16,38,78,109,48,23,65,66,67,105,89,61,88],[0,1]],
    "ma":[[57,96,55,54,64,100,53,56,14,29,60,33,45,63,19,21,82,11,25,99,4,12,34,110,30,26,59,62,27,20,58,81,22,83,61,102,72,2,49,84,5,18,7,17,91,31,48,23,65,66,67,105,75,90,51,97,39,103,24,87,68,36,76,93,94,35,104,106,42,3,89,70,13,15,77,88],[57,96,55,54,64,100,53,56,14,29,60,30]],
    "map":[[96,55,54,64,56,45,53,14,29,57,60,100,19,12,23,65,66,67,105,30,27,102],[96,55,54,64]],
    "mi":[[60,62,26,21,4,33,11,25,64,99,12,34,96,56,59,104,27,45,53,20,28,47,14,29,54,57,58,81,22,55,63,73,83,98,100,101,102,61,49,19,84,23,65,66,67,105,30,79,103,24,87,68,36,76,93,94,35,106,42,3,89,70,13,88,77,78],[60,62,61]],
    "mix":[[60,62,21,4,26,20,22,61,11,14,25,64,49,89,58,99,88],[60,62,61]],
    "mat":[[57,100,56,14,29,54,60,53,96,82,11,25,64,99,34,59,27,45,81,55,83,12,23,65,66,67,105,30,103,104,106,102],[57,100,56,14,29,54,60,53]],
    "l":[[51,48,49,30,79,8,10,19,21,33,43,46,71,72,82,84,109,11,25,64,99,4,7,17,18,31,66,97,105,56,35,36,42,59,68,70,87,93,103,104,106,20,28,47,14,29,54,57,60,58,81,22,55,63,73,83,98,100,101,102,61,15,16,88,9,40,2,62,89,86,1,78],[51,48,49,30,79,109,14,9]],
    "li":[[51,49,59,20,28,47,14,29,54,57,60,58,81,22,55,63,73,83,98,100,101,102,8,10,19,21,33,43,46,71,72,82,84,109,11,25,64,99,4,17,18,48,97,105,30,79,35,36,42,68,70,87,93,103,104,106,61,15,16,88,40,56,2,7,66,26,62,89,9,1,78,77],[51,49,14]],
    "lig":[[51,49,109,59,20,28,47,14,29,54,57,60,58,81,22,55,63,73,83,98,100,101,102,61,88,11,56,79,2,40,16,78],[51,49]],
    "v":[[97,105,100,98,101,106,107,102,70,103,43,104,99,22,54,55,63,73,83,46,71,109,7,23,96,2,27,108,28,29,88,35,72,84,11,36,76],[97,105,100,98,101,106,107,102,70,103,43,104,99,22,54,55,63,73,83,29,88,35]],
    "ve":[[100,98,101,102,99,22,54,55,63,73,83,46,71,109,7,23,108,29,43,11,25,64,97,105,70,103,104,106,27,107,28,88,77,78,35,20,81,47],[100,98,101,102,99,22,54,55,63,73,83]],
    "vect":[[100,98,101,102,99,22,54,55,63,73,83,88,46],[100,98,101,102,99,22,54,55,63,73,83]],
    "t":[[90,72,44,86,84,108,9,32,45,53,0,73,13,107,93,94,37,102,91,1,27,10,43,46,49,82,109,11,25,64,99,39,40,4,5,7,12,17,18,23,31,34,48,51,65,66,67,75,96,97,105,110,30,79,2,56,42,59,76,89,103,104,106,20,28,47,14,29,54,57,60,58,81,22,55,63,83,98,100,101,77,15,78,16,88,68,36,70,61],[90,72,44,86,84,108,9,32,45,53,0,73,13,107,93,94,37,102,91,1,27,43,51,89]],
    "te":[[44,86,108,9,32,45,53,0,13,107,37,91,1,27,82,5,18,79,89,106,10,72,84,43,109,11,25,64,99,40,7,34,66,90,2,56,59,76,93,94,103,20,28,47,14,29,54,57,60,58,81,22,55,63,73,83,98,100,101,102,88,16,77,78,104,46,17,12,110,31,48,23,65,67,105,96,4,75,51,97,39,36,61,15],[44,86,108,9,32,45,53,0,13,107,37,91,1,27]],
    "rg":[[72,71,84,10,19,43,82,64,39,40,5,18,23,31,66,75,91,110,30,79,56,68,70,76,89,93,94,103,9,27,37,107,29,54,81,63,73,83,98,101,102,38,77,78,88,8,46,99,11,7,17,12,34,48,65,67,105,96,4,90,51,97,24,87,59,36,35,104,106,26,42,62,3,0,1,20,28,58,14,60,57,47,22,55,100,15],[72,71,84]],
    "rgb":[[72,71,84,10,5,18,79,30],[72,71,84]],
    "nor":[[63,64,8,10,19,21,33,43,46,49,71,72,82,84,109,17,18,91,27,0,107,1,77,78,61,88,15,16,38,5,7,12,110,31,34,48,23,65,66,67,105,96,4,75,90,51,97,39,58],[63,64]],
    "norm":[[63,64,23,65,66,67,105,27],[63,64]],
    "norma":[[63,64,23,65,66,67,105],[63,64]],
    "normal":[[63,64,23,65,66,67,105],[63,64]],
    "cu":[[71,23,29,98,87,8,10,19,21,33,43,46,49,72,82,84,109,11,25,64,99,4,12,17,18,66,75,91,68,70,76,89,93,104,106,13,20,28,14,22,54,55,63,73,83,100,101,102,61,15,16,88,110,48,65,67,105,51,103,36,62,86,58,60,78,77],[71,23,29,98,8]],
    "cur":[[71,23,29,98,99,4,91,87,13,22,54,55,63,73,83,100,101,102,8,110,66,75,51,62,28,60,61,16,15],[71,23,29,98]],
    "curv":[[71,23,29,98,8,110],[71,23,29,98]],
    "ra":[[75,54,19,73,43,82,12,110,30,76,93,94,37,81,83,102,64,56,89,63,10,71,72,84,39,40,5,18,23,31,66,91,79,68,70,103,9,27,107,29,98,101,38,77,78,88,51,7,17,34,48,65,67,105,96,4,90,97,86,13,32,44,45,53,108,0,1,2,24,87,59,36,35,104,106,26,42,62,3,8,33,46,25,99,11,20,28,58,14,60,57,47,22,55,100,16,15],[75,54,19,73,72,51]],
    "ram":[[19,110,30,10,43,82,64,75,56,76,89,93,94,27,37,54,81,63,73,83,102,58,71,84,25,99,11,5,18,7,17,91,12,31,34,48,23,65,66,67,105,96,4,90,51,97,39,79,103,24,87,59,68,36,35,104,106,26,42,62,3,70,29,98,15,77,88],[19]],
    "ramp":[[19,94,58],[19]],
    "s":[[3,62,86,58,84,83,87,82,106,81,43,89,24,26,35,36,42,59,68,70,76,93,94,103,104,10,71,11,25,64,99,4,23,31,75,44,0,1,20,28,47,14,29,54,57,60,22,55,63,73,98,100,101,102,88,15,16,2,40,56,72,7,91,12,110,66,67,39,9,108,78],[3,62,86,58,84,83,87,82,106,81,43,89,24,26,35,36,42,59,68,70,76,93,94,103,104,88,16,2,40,56,78]],
    "sh":[[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106,43,82,11,25,64,99,4,31,86,28,58,81,83,102,15,16,88,10,72,7,110,40,56,2,78],[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106]],
    "sha":[[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106,82,11,25,64,99,81,83,7,28,16,15],[3,62,84,24,26,35,36,42,59,68,70,76,87,89,93,94,103,104,106]],
    "a":[[5,2,3,18,4,103,8,10,19,33,43,49,82,84,109,11,25,64,99,12,48,51,66,75,90,91,96,97,110,30,79,56,24,26,35,36,42,59,62,68,70,76,87,89,93,94,104,106,32,37,45,53,108,28,14,29,54,57,60,81,55,63,73,83,100,101,102,77,61,78,88,72,21,71,7,17,31,34,23,65,67,105,39,40,86,13,44,27,9,0,1,107,20,58,47,22,98,16,15],[5,2,3,18,4,103,84,72]],
    "ad":[[3,84,24,26,35,36,42,59,62,68,70,76,87,89,93,94,103,104,106,37,73,8,10,19,33,43,49,82,109,11,25,64,99,4,5,12,18,48,51,66,75,90,91,97,110,30,79,2,56,32,45,53,108,28,14,29,54,57,60,81,55,83,100,101,102,61,88,7,17,31,34,23,65,67,105,96,39,9,72,40,13,27,1,20,58,47,22,98,63,15,77,16,78],[3,18]],
    "add":[[3,84,24,26,35,36,42,59,62,68,70,76,87,89,93,94,103,104,106,37,73,56,9,2,40,39,91,16,78],[3]]
  },
]

// The demo uses local labels only. English is always available. A second
// locale adds its own names and input forms without changing the site language.
const modes = [
  {id:'en', terms:['ins','noise','color','mix','math']},
  {id:'zh', terms:['zaobo','噪波','ysjb','noise','ins']},
  {id:'ja', terms:['のいず','ノイズ','ミックス','noise']},
  {id:'ko', terms:['ㄴㅇㅈ','노이즈','노ㅇ','noise']},
  {id:'ru', terms:['шум','цвет','объем','noise']},
  {id:'es', terms:['ruido','mezclar','color','noise']}
]
const sample = $('.sandbox')
const demoInput = $('#example-search')
const demoList = $('#demo-list')
const clearSearch = $('#clear-search')
const demoToggle = $('#demo-toggle')
const choices = [...sample.querySelectorAll('[data-locale]')]
const examples = $('.examples')
const trace = document.createElement('span')
trace.className = 'typing'
trace.setAttribute('aria-hidden','true')
demoInput.after(trace)

function normalizeTerm(value,language) {
  let key = value.normalize('NFKC').toLowerCase().replace(/[\s()/.-]/g,'')
  if (language==='ja') key=key.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
  if (language==='es') key=key.replace(/[áéíóúü]/g,c=>c.normalize('NFD')[0])
  if (language==='ru') key=key.replace(/ё/g,'е')
  return key
}
function searchForms(names,mode) {
  const local=normalizeTerm(names[mode],modes[mode].id)
  const forms=[normalizeTerm(names[0],'en'),local]
  if (mode===1) forms.push(names[6],names[7])
  if (mode===3) {
    forms.push(local.normalize('NFD'),local.replace(/[가-힣]/g,c=>
      String.fromCharCode(0x1100 + Math.floor((c.charCodeAt(0)-0xac00)/588))))
  }
  return forms
}
const indexByMode = modes.map((_,i)=>nodeNames.map(row=>searchForms(row,i)))
const popup=$('.finder')
const demoMenu=$('.result-menu')
const demoNote=$('#demo-status')
const moreRows=$('.more-rows')
const nodeId=name=>nodeNames.findIndex(n=>n[0]===name)
const demoFavorites=new Set()
const quickNodes=['Mapping','Principled BSDF'].map(nodeId)
let mode=chinese()?1:0
let playing=!reduced.matches && !navigator.connection?.saveData
let visible=false, timer=0, cue=0, restart=false
let menuRow=null, selectedRow=null, demoFavorite=null, dragging=null
const inFavorites=id=>id===demoFavorite || demoFavorites.has(id)
const isQuickList=()=>!demoInput.value.trim()

function matchingNodes(value,languageIndex,isFavorite) {
  const language=modes[languageIndex].id
  const key=value.trim().toLowerCase()
  const query=normalizeTerm(key,language)
  const sampleFor=id=>Object.hasOwn(searchSamples[id],key) && searchSamples[id][key]
  const reference=sampleFor(languageIndex) || sampleFor(0)
  if (reference) {
    const [order,strong]=reference
    const boost=id=>isFavorite(id) && strong.includes(id)
    return order.slice().sort((a,b)=>Number(boost(b))-Number(boost(a)))
  }
  if (!query) return []
  const needles=language==='ko' ? [query,query.normalize('NFD')] : [query]
  const matches=[]
  indexByMode[languageIndex].forEach((forms,id)=>{
    let rank=Infinity
    for (const term of forms) for (const q of needles) {
      if (term===q) rank=0
      else if (term.startsWith(q)) rank=Math.min(rank,1)
      else if (term.includes(q)) rank=Math.min(rank,2)
    }
    if (rank===Infinity) return
    const words=[nodeNames[id][0],nodeNames[id][languageIndex]].join(' ').split(/\s+/)
    const strong=rank<2 || words.some(word=>normalizeTerm(word,language).startsWith(query))
    matches.push({id,rank,boost:strong && isFavorite(id)})
  })
  matches.sort((a,b)=>Number(b.boost)-Number(a.boost) || a.rank-b.rank)
  return matches.map(item=>item.id)
}

function note(text) {
  if (!text && isQuickList()) text=quickNodes.length ?
    tr('Shortcuts appear before you type. Drag the handles to reorder.','还没输入时就能看到快捷节点。拖动右侧的横线可以排序。') :
    tr('Search for a node, then choose Add Shortcut.','搜到节点后，点一下它，选「添加快捷节点」。')
  if (!text) text=tr('Click or tap a result to try favorites.','点一下搜索结果，试试收藏。')
  if (demoNote.textContent!==text) demoNote.textContent=text
}
function demoLabels() {
  sample.classList.toggle('playing',playing)
  demoToggle.querySelector('span').textContent=playing ? tr('Pause demo','暂停演示') : tr('Play demo','播放演示')
  demoNote.setAttribute('aria-live',playing?'off':'polite')
  $('.sn-caption').setAttribute('aria-live',playing?'off':'polite')
}
function takeOver() {
  stopClock()
  tour=false
  restart=true
  if (playing) {
    playing=false
    demoLabels()
  }
  demoMenu.querySelector('.suggested')?.classList.remove('suggested')
}
function chooseLanguage(i) {
  mode=i
  choices.forEach((item,n)=>item.setAttribute('aria-pressed',String(n===mode)))
  examples.replaceChildren(...modes[mode].terms.map(word=>{
    const button=document.createElement('button')
    button.type='button'
    button.textContent=word
    button.onclick=()=>{takeOver();searchFor(word)}
    return button
  }))
  demoInput.placeholder=tr('Search nodes...','搜索节点...')
}
function selectRow(row) {
  selectedRow?.classList.remove('active')
  selectedRow=row
  row?.classList.add('active')
}
function closeActions(restore=false) {
  if (!menuRow) return
  const row=menuRow
  menuRow=null
  row.setAttribute('aria-expanded','false')
  popup.classList.remove('choosing')
  demoMenu.hidden=true
  if (restore) {row.focus({preventScroll:true});note()}
}
function openActions(row,automatic=false) {
  const id=Number(row.dataset.id)
  const quick=isQuickList()
  closeActions()
  selectRow(row)
  menuRow=row
  row.setAttribute('aria-expanded','true')
  popup.classList.add('choosing')
  for (const button of demoMenu.children) {
    const action=button.dataset.action
    button.hidden=quick ? action!=='remove' : action==='remove'
    button.disabled=(action==='favorite' && inFavorites(id)) ||
      (action==='unfavorite' && !inFavorites(id)) ||
      (action==='shortcut' && quickNodes.includes(id))
    button.classList.toggle('suggested',automatic && action==='favorite')
  }
  demoMenu.hidden=false
  const box=$('.demo-stage').getBoundingClientRect()
  const y=row.getBoundingClientRect().top-box.top
  demoMenu.style.top=Math.max(0,Math.min(y,box.height-demoMenu.offsetHeight))+'px'
  if (!automatic) {
    note(row.title)
    demoMenu.querySelector('button:not([hidden]):enabled')?.focus({preventScroll:true})
  }
}
function rowFor(id,quick) {
  const item=document.createElement('li')
  const row=document.createElement('button')
  row.type='button'
  row.className='node-row'
  row.dataset.id=id
  row.setAttribute('aria-expanded','false')
  const [path,type]=nodeStyles[id]
  row.dataset.type=type
  const names=nodeNames[id]
  const pathLang=mode===1 && !chinese()?0:mode
  const category=nodePaths[path][pathLang]
  const pathTag=document.createElement('span')
  pathTag.className='node-path'
  pathTag.lang=choices[pathLang].lang
  const label=document.createElement('span')
  label.textContent=category.replaceAll(' > ',' \u25b8 ')
  pathTag.append(label)
  const result=document.createElement('span')
  result.className='node-result'
  const title=document.createElement('span')
  title.className='node-title'
  const english=document.createElement('span')
  english.lang='en-US'
  english.textContent=names[0]
  title.append(english)
  if (mode && names[mode]!==names[0]) {
    const local=document.createElement('span')
    local.lang=choices[mode].lang
    const divider=document.createElement('i')
    divider.textContent=' / '
    local.append(divider,names[mode])
    title.append(local)
  }
  result.append(title)
  row.append(pathTag,result)
  if (quick) {
    const grip=document.createElement('span')
    grip.className='grip'
    grip.title=tr('Drag to reorder or use Alt + ↑ / ↓','拖动排序，或按 Alt + ↑ / ↓')
    result.append(grip)
  }
  const favorite=inFavorites(id)
  row.classList.toggle('favorite',favorite)
  row.title=category+' \u25b8 '+title.textContent+(favorite?tr(' · Favorite',' · 已收藏'):'')
  row.setAttribute('aria-label',row.title)
  item.append(row)
  return item
}
function markMore() {
  moreRows.hidden=demoList.scrollHeight<=demoList.clientHeight+1
  moreRows.classList.toggle('last',demoList.scrollTop+demoList.clientHeight>=demoList.scrollHeight-1)
}
function drawMatches({animate=false,focused=null}={}) {
  closeActions()
  const previous=new Map()
  if (animate && !reduced.matches) {
    for (const row of demoList.querySelectorAll('.node-row')) previous.set(row.dataset.id,row.getBoundingClientRect().top)
  }
  const value=demoInput.value
  const quick=isQuickList()
  const ids=quick ? quickNodes : matchingNodes(value,mode,inFavorites)
  demoList.replaceChildren(...ids.map(id=>rowFor(id,quick)))
  if (!ids.length && !quick) {
    const empty=document.createElement('li')
    empty.className='empty'
    empty.textContent=tr('No results. Try “noise”.','没搜到，试试「noise」。')
    demoList.append(empty)
  }
  demoList.scrollTop=0
  const target=demoList.querySelector('[data-id="'+focused+'"]')
  selectRow(target || (quick?null:demoList.querySelector('.node-row')))
  if (target) {
    const bottom=target.getBoundingClientRect().bottom-demoList.getBoundingClientRect().bottom
    if (bottom>0) demoList.scrollTop=bottom+3
    target.focus({preventScroll:true})
  }
  if (previous.size) {
    const height=demoList.clientHeight
    for (const row of demoList.querySelectorAll('.node-row')) {
      const delta=previous.get(row.dataset.id)-row.getBoundingClientRect().top
      if (delta && row.animate && row.offsetTop<=demoList.scrollTop+height+demoList.offsetTop) {
        row.animate([{transform:'translateY('+Math.min(height,Math.max(-height,delta))+'px)'},{transform:'none'}],
          {duration:360,easing:'cubic-bezier(.22,.72,.26,1)'})
      }
    }
  }
  trace.textContent=value
  clearSearch.hidden=!value
  for (const key of examples.children) key.setAttribute('aria-pressed',String(key.textContent===value))
  markMore()
  note()
}
function searchFor(word) {
  demoFavorite=null
  demoInput.value=word
  drawMatches()
}
function applyAction(action,automatic=false) {
  if (!menuRow) return
  const id=Number(menuRow.dataset.id)
  const name=nodeNames[id][chinese()?1:0]
  const oldRank=Array.from(demoList.children).indexOf(menuRow.parentElement)
  let status
  if (action==='favorite') {
    if (automatic) demoFavorite=id
    else demoFavorites.add(id)
  } else if (action==='unfavorite') {
    if (demoFavorite===id) demoFavorite=null
    demoFavorites.delete(id)
    status=tr(name+' removed from favorites.','已取消收藏「'+name+'」。')
  } else if (action==='shortcut') {
    if (!quickNodes.includes(id)) quickNodes.push(id)
    status=tr('Shortcut added. Clear the search to see it.','已添加快捷节点。清空搜索框就能看到它。')
  } else if (action==='remove') {
    quickNodes.splice(quickNodes.indexOf(id),1)
    status=tr(name+' removed from shortcuts.','已从快捷节点中移除「'+name+'」。')
  }
  drawMatches({animate:true,focused:automatic?null:id})
  if (action==='favorite') {
    const rank=Array.from(demoList.querySelectorAll('.node-row')).findIndex(row=>Number(row.dataset.id)===id)
    if (rank<oldRank) {
      status=tr('Favorited '+name+'. It moved up to #'+(rank+1)+'.','收藏后，「'+name+'」排到了第 '+(rank+1)+' 位。')
    } else {
      status=tr('Saved. Favorites move up on close matches.','已收藏。和搜索词匹配度高时，它会优先显示。')
    }
  }
  if (!automatic && action==='remove') demoInput.focus({preventScroll:true})
  note(status)
}

// A scripted favorite is discarded at the next search. Visitor actions stay
// in this page only, and are never reset or changed by the animation.
const demoCues=[]
function typeExample(locale,word) {
  for (let i=1;i<=word.length;i++) {
    demoCues.push(()=>{
      if (i===1) chooseLanguage(locale)
      searchFor(word.slice(0,i))
      return i===word.length ? 1950 : 165
    })
  }
}
demoCues.push(()=>{
  chooseLanguage(0)
  searchFor('ins')
  note(tr('The colored bars show node types.','左侧竖条的颜色代表节点类型。'))
  return 3100
})
demoCues.push(()=>{
  chooseLanguage(chinese()?1:0)
  searchFor('color')
  note(tr('The colors show each node’s type.','节点前面的颜色代表它的类型。'))
  return 2100
})
demoCues.push(()=>{
  const second=demoList.querySelector('li:nth-child(2) .node-row')
  if (second && !inFavorites(Number(second.dataset.id))) {
    selectRow(second)
    note(tr('Choose Add Favorite on the second result.','点第二项，选「添加收藏」。'))
    return 700
  }
  return 0
})
demoCues.push(()=>{
  if (selectedRow && !inFavorites(Number(selectedRow.dataset.id))) {
    openActions(selectedRow,true)
    return 1550
  }
  return 0
})
demoCues.push(()=>{applyAction('favorite',true);return 2700})
const snippetCue=demoCues.length
typeExample(0,'noise')
typeExample(1,'zaobo')
typeExample(2,'のいず')
typeExample(3,'ㄴㅇㅈ')
typeExample(4,'шум')
typeExample(5,'ruido')
// Two explicit views share one clock. The guided tour visits both until a
// visitor chooses a view. Manual actions stay in that view.
const nodeView=$('#demo-search')
const snippetView=$('#demo-snippet')
const searchButton=$('#show-search')
const snippetButton=$('#show-snippet')
const snippetScene=$('.sn-scene')
const stepButtons=[...snippetView.querySelectorAll('[data-step]')]
const macKeys=/Mac|iPhone|iPad/.test(navigator.platform)
let tour=true, sceneIndex=0, nextAt=0, left=0
const steps=[
  ['select',0,2350,[], 'Select the nodes and any reroute points.', '框选整组节点，包括转接点。'],
  ['save',1,3150,[macKeys?'Cmd':'Ctrl','Shift','G'], 'Name the snippet Beads and choose Geometry.', '把组合点命名为 Beads，类目选「几何」。'],
  ['saved',1,2050,[], 'Beads is saved with its frame and internal links.', '保存好了。外框和里面的连线都在。'],
  ['open',2,1850,['Shift','A'], 'Open search in the new project.', '换到另一个工程，打开节点搜索。'],
  ['find',2,3450,['`'], 'Switch to Snippet Nodes and search for Beads.', '按 Tab 上方的反引号键，切到组合点，搜 Beads。'],
  ['insert',3,3450,['Enter'], 'Press Enter to insert the nodes with their links intact.', '按回车，整组节点和连线一起插入。']
]
function renderStep(index) {
  sceneIndex=index
  const [name,step,,keys,en,zh]=steps[index]
  snippetScene.dataset.scene=name
  $('#sn-file').textContent=step<2?'Garden.blend':'Jewelry.blend'
  $('#sn-guide').textContent=tr(en,zh)
  const keyBox=$('#sn-keys')
  keyBox.replaceChildren()
  const shown=name==='find' ? ['Shift','A',...keys] : keys
  shown.forEach((key,i)=>{
    if (i) keyBox.append(i===2 && name==='find'?'→':'+')
    const cap=document.createElement('kbd')
    cap.textContent=key
    keyBox.append(cap)
  })
  keyBox.hidden=!keys.length
  stepButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(step===i)))
}
function setView(snippet) {
  closeActions()
  nodeView.toggleAttribute('inert',snippet)
  snippetView.hidden=!snippet
  searchButton.setAttribute('aria-pressed',String(!snippet))
  snippetButton.setAttribute('aria-pressed',String(snippet))
  if (snippet) renderStep(0)
  else markMore()
}
function stopClock() {
  if (timer) left=Math.max(10,nextAt-performance.now())
  clearTimeout(timer)
  timer=0
}
function syncDemo() {
  stopClock()
  sample.classList.toggle('offscreen',!visible || document.hidden)
  if (!playing || !visible || document.hidden) return
  nextAt=performance.now()+left
  timer=setTimeout(advanceDemo,left)
}
function advanceDemo() {
  timer=0
  if (!playing || !visible || document.hidden) return
  if (!snippetView.hidden) {
    if (sceneIndex===steps.length-1 && tour) {
      setView(false)
      left=demoCues[cue++]()
    } else {
      renderStep((sceneIndex+1)%steps.length)
      left=steps[sceneIndex][2]
    }
  } else if (tour && cue===snippetCue) {
    setView(true)
    left=steps[0][2]
  } else {
    left=demoCues[cue]()
    cue=(cue+1)%demoCues.length
  }
  syncDemo()
}
function startView(snippet) {
  stopClock()
  tour=restart=false
  playing=!reduced.matches && !navigator.connection?.saveData
  sample.classList.toggle('still',!playing)
  setView(snippet)
  cue=1
  left=snippet?steps[0][2]:demoCues[0]()
  demoLabels()
  syncDemo()
}
searchButton.onclick=()=>startView(false)
snippetButton.onclick=()=>startView(true)
stepButtons.forEach(button=>button.onclick=()=>{
  stopClock()
  playing=tour=restart=false
  sample.classList.add('still')
  const index=[0,1,4,5][Number(button.dataset.step)]
  renderStep(index)
  left=steps[index][2]
  demoLabels()
})
demoToggle.onclick=()=>{
  stopClock()
  playing=!playing
  if (playing && restart) {
    closeActions()
    cue=0
    left=0
    restart=false
  }
  if (playing) sample.classList.remove('still')
  demoLabels()
  syncDemo()
}
choices.forEach((item,i)=>item.onclick=()=>{
  takeOver()
  chooseLanguage(i)
  searchFor(modes[i].terms[0])
})
const paints=[...sample.querySelectorAll('[data-paint]')]
paints.forEach(button=>button.onclick=()=>{
  takeOver()
  popup.classList.toggle('line-mode',button.dataset.paint==='line')
  for (const item of paints) item.setAttribute('aria-pressed',String(item===button))
  note(tr('Colors indicate node types.','节点前面的颜色代表它的类型。'))
})
demoInput.addEventListener('focus',()=>{takeOver();closeActions();demoInput.select()})
demoInput.addEventListener('input',event=>{
  takeOver()
  demoFavorite=null
  if (!event.isComposing) drawMatches()
})
demoInput.addEventListener('compositionend',()=>drawMatches())
demoInput.addEventListener('keydown',event=>{
  if (event.isComposing) return
  if (event.key==='Escape') clearSearch.click()
  if (event.key==='ArrowDown' || event.key==='ArrowUp') {
    const rows=demoList.querySelectorAll('.node-row')
    if (!rows.length) return
    event.preventDefault()
    rows[event.key==='ArrowDown'?0:rows.length-1].focus()
  }
  if (event.key==='Enter' && selectedRow) {
    event.preventDefault()
    openActions(selectedRow)
  }
})
clearSearch.onclick=()=>{
  takeOver()
  searchFor('')
  demoInput.focus({preventScroll:true})
}
demoList.addEventListener('scroll',markMore,{passive:true})
demoList.addEventListener('wheel',()=>{takeOver();closeActions()},{passive:true})
demoList.addEventListener('pointermove',event=>{
  const row=event.target.closest('.node-row')
  if (row && row!==selectedRow && !menuRow && !dragging && !playing && event.pointerType==='mouse') selectRow(row)
})
demoList.addEventListener('focusin',event=>{
  if (event.target.matches('.node-row')) selectRow(event.target)
})
function inspectNode(event) {
  const row=event.target.closest('.node-row')
  if (!row) return
  event.preventDefault()
  takeOver()
  if (dragging || (event.target.closest('.grip') && event.type==='click')) return
  if (row===menuRow && event.type==='click') closeActions(true)
  else openActions(row)
}
demoList.addEventListener('contextmenu',inspectNode)
demoList.addEventListener('click',inspectNode)
// Keep focus inside the menu until the click, including in Safari.
demoMenu.addEventListener('mousedown',event=>event.preventDefault())
demoMenu.addEventListener('click',event=>{
  const action=event.target.closest('button')
  if (!action || action.disabled) return
  takeOver()
  applyAction(action.dataset.action)
})
document.addEventListener('pointerdown',event=>{
  if (menuRow && !demoMenu.contains(event.target) && !menuRow.contains(event.target) && !demoToggle.contains(event.target)) {
    takeOver()
    closeActions()
    note()
  }
})
demoMenu.addEventListener('focusout',event=>{
  if (menuRow && event.relatedTarget && !demoMenu.contains(event.relatedTarget)) {closeActions();note()}
})
demoMenu.addEventListener('keydown',event=>{
  if (event.key==='Escape') {event.preventDefault();closeActions(true);return}
  if (!['ArrowDown','ArrowUp'].includes(event.key)) return
  event.preventDefault()
  const items=[...demoMenu.querySelectorAll('button:enabled:not([hidden])')]
  items[(items.indexOf(event.target)+(event.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
})
function moveShortcut(from,to) {
  const id=quickNodes.splice(from,1)[0]
  quickNodes.splice(to,0,id)
  drawMatches({animate:true,focused:id})
}
demoList.addEventListener('keydown',event=>{
  const row=event.target.closest('.node-row')
  if (!row) return
  if (event.key==='Escape') {
    if (dragging) cancelDrag()
    else demoInput.focus({preventScroll:true})
    return
  }
  if (event.key==='ContextMenu' || (event.shiftKey && event.key==='F10')) return inspectNode(event)
  if (!['ArrowDown','ArrowUp'].includes(event.key)) return
  event.preventDefault()
  const rows=[...demoList.querySelectorAll('.node-row')]
  const from=rows.indexOf(row)
  const to=from+(event.key==='ArrowDown'?1:-1)
  if (!rows[to]) return
  if (event.altKey && isQuickList()) moveShortcut(from,to)
  else rows[to].focus()
})
function cancelDrag() {
  if (!dragging) return
  const {row,pointer}=dragging
  dragging=null
  row.classList.remove('dragging')
  row.style.transform=''
  if (row.hasPointerCapture(pointer)) row.releasePointerCapture(pointer)
}
demoList.addEventListener('pointerdown',event=>{
  if (event.button===2 && dragging) cancelDrag()
  takeOver()
  const row=event.target.closest('.node-row')
  if (event.button!==0 || !row || !event.target.closest('.grip')) return
  event.preventDefault()
  closeActions()
  selectRow(row)
  dragging={row,pointer:event.pointerId,from:quickNodes.indexOf(Number(row.dataset.id)),y:event.clientY}
  row.setPointerCapture(event.pointerId)
  row.classList.add('dragging')
})
demoList.addEventListener('pointermove',event=>{
  if (!dragging || event.pointerId!==dragging.pointer) return
  const box=demoList.getBoundingClientRect()
  if (event.clientY<box.top+12) demoList.scrollTop-=8
  if (event.clientY>box.bottom-12) demoList.scrollTop+=8
  const dy=event.clientY-dragging.y
  dragging.row.style.transform='translateY('+dy+'px)'
})
demoList.addEventListener('pointerup',event=>{
  if (!dragging) return
  const {from}=dragging
  const box=demoList.getBoundingClientRect()
  const to=Math.floor((event.clientY-box.top+demoList.scrollTop)/demoList.firstElementChild.offsetHeight)
  cancelDrag()
  if (event.clientX>=box.left && event.clientX<=box.right && event.clientY>=box.top && event.clientY<=box.bottom &&
      from!==to && to>=0 && to<quickNodes.length) moveShortcut(from,to)
})
demoList.addEventListener('pointercancel',cancelDrag)
demoList.addEventListener('lostpointercapture',cancelDrag)
nodeView.addEventListener('focusin',takeOver)
examples.addEventListener('pointerdown',takeOver)
$('#lang').addEventListener('click',()=>{
  demoLabels()
  if (!snippetView.hidden) renderStep(sceneIndex)
  chooseLanguage(mode)
  drawMatches()
  if (playing && snippetView.hidden) {stopClock();cue=0;left=0;syncDemo()}
})
reduced.addEventListener('change',()=>{if(reduced.matches){stopClock();playing=false;demoLabels()}})
document.addEventListener('visibilitychange',syncDemo)
demoLabels()
left=demoCues[0]()
cue=1
sample.hidden=false
markMore()
function loadSnippetLink() {
  if (location.hash==='#snippet-nodes') startView(true)
}
loadSnippetLink()
window.addEventListener('hashchange',loadSnippetLink)
if ('ResizeObserver' in window) new ResizeObserver(markMore).observe(demoList)
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting && entry.intersectionRatio>=.2
    syncDemo()
  },{threshold:.2}).observe(sample)
} else {visible=true;syncDemo()}
