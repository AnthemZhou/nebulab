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

// 112 distinct Shader Editor names from Blender 5.1.2 in Node Console 1.6.2.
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
  ["World Output","世界输出","ワールド出力","월드 출력","Вывод окружающей среды","Entorno","shijieshuchu","sjsc"]
]

// The demo uses local labels only. English is always available. A second
// locale adds its own names and input forms without changing the site language.
const modes = [
  {id:'en', terms:['noise','mix','math','ramp']},
  {id:'zh', terms:['zaobo','噪波','ysjb','noise']},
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
const shortcuts = $('.examples')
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
let mode=1
let playing=!reduced.matches && !navigator.connection?.saveData
let visible=false, timer=0, step=0
function drawMatches() {
  const value=demoInput.value
  const language=modes[mode].id
  const query=normalizeTerm(value,language)
  const needles=language==='ko' ? [query,query.normalize('NFD')] : [query]
  const matches=[]
  indexByMode[mode].forEach((forms,index)=>{
    let rank=Infinity
    for (const term of forms) for (const q of needles) {
      if (!q) rank=0
      else if (term===q) rank=0
      else if (term.startsWith(q)) rank=Math.min(rank,1)
      else if (term.includes(q)) rank=Math.min(rank,2)
    }
    if (rank!==Infinity) matches.push({index,rank})
  })
  matches.sort((a,b)=>a.rank-b.rank)
  const rows=matches.map(({index})=>{
    const row=document.createElement('li')
    const names=nodeNames[index]
    const english=document.createElement('span')
    english.lang='en-US'
    english.textContent=names[0]
    row.append(english)
    if (mode && names[mode]!==names[0]) {
      const local=document.createElement('span')
      local.lang=choices[mode].lang
      local.textContent=names[mode]
      row.append(local)
    }
    return row
  })
  if (!rows.length) {
    const empty=document.createElement('li')
    empty.className='empty'
    empty.textContent=tr('No match in this sample. Try “noise”.','这组示例里没找到，试试「noise」。')
    rows.push(empty)
  }
  demoList.replaceChildren(...rows)
  demoList.scrollTop=0
  trace.textContent=value
  clearSearch.hidden=!value
  for (const key of shortcuts.children) key.setAttribute('aria-pressed',String(key.textContent===value))
}
function toggleLabels() {
  sample.classList.toggle('playing',playing)
  demoToggle.querySelector('span').textContent=playing ? tr('Pause demo','暂停演示') : tr('Play demo','播放演示')
  demoList.setAttribute('aria-live',playing?'off':'polite')
}
function takeOver() {
  clearTimeout(timer)
  if (!playing) return
  playing=false
  toggleLabels()
}
function chooseLanguage(i) {
  mode=i
  choices.forEach((item,n)=>item.setAttribute('aria-pressed',String(n===mode)))
  shortcuts.replaceChildren(...modes[mode].terms.map(word=>{
    const button=document.createElement('button')
    button.type='button'
    button.textContent=word
    button.onclick=()=>{
      takeOver()
      demoInput.value=word
      drawMatches()
    }
    return button
  }))
  demoInput.placeholder=mode===1 ? tr('Node name or pinyin','输入节点名称或拼音') : tr('Type a node name','输入节点名称')
}
function tick() {
  if (!playing || !visible || document.hidden) return
  let word=modes[mode].terms[0]
  if (step===word.length) {
    chooseLanguage((mode+1)%modes.length)
    word=modes[mode].terms[0]
    step=0
  }
  demoInput.value=word.slice(0,++step)
  drawMatches()
  timer=setTimeout(tick,step===word.length?2850:185)
}
function syncDemo() {
  clearTimeout(timer)
  if (playing && visible && !document.hidden) timer=setTimeout(tick,step?900:350)
}
demoToggle.onclick=()=>{
  if (playing) return takeOver()
  playing=true
  step=0
  toggleLabels()
  syncDemo()
}
choices.forEach((item,i)=>item.onclick=()=>{
  takeOver()
  chooseLanguage(i)
  demoInput.value=modes[i].terms[0]
  drawMatches()
})
demoInput.addEventListener('focus',()=>{ takeOver();demoInput.select() })
demoInput.addEventListener('input',event=>{takeOver();if(!event.isComposing)drawMatches()})
demoInput.addEventListener('compositionend',drawMatches)
demoInput.addEventListener('keydown',event=>{
  if (event.key==='Escape' && !event.isComposing) clearSearch.click()
})
clearSearch.onclick=()=>{
  takeOver()
  demoInput.value=''
  drawMatches()
  demoInput.focus({preventScroll:true})
}
shortcuts.addEventListener('pointerdown',takeOver)
demoList.addEventListener('pointerdown',takeOver)
demoList.addEventListener('wheel',takeOver,{passive:true})
sample.addEventListener('focusin',event=>{
  if (event.target!==demoToggle) takeOver()
})
$('#lang').addEventListener('click',()=>{
  toggleLabels()
  chooseLanguage(mode)
  drawMatches()
})
reduced.addEventListener('change',()=>{if(reduced.matches)takeOver()})
document.addEventListener('visibilitychange',syncDemo)
chooseLanguage(mode)
demoInput.value=modes[mode].terms[0]
step=demoInput.value.length
toggleLabels()
drawMatches()
sample.hidden=false
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting && entry.intersectionRatio>=.2
    syncDemo()
  },{threshold:.2}).observe(sample)
} else {visible=true;syncDemo()}
