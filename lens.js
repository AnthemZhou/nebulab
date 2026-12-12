// One small drawing surface for both action buttons. The source is the same
// local render or video frame displayed behind them, never a page screenshot.
;(() => {
  const canvas=document.querySelector('#lens')
  const actions=canvas.parentElement
  const strip=document.querySelector('.reel')
  const film=strip.querySelector('video')
  const limited=matchMedia('(prefers-reduced-motion: reduce)')
  if(limited.matches || navigator.connection?.saveData || location.protocol==='file:') return
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,powerPreference:'low-power'})
  if(!gl) return
  const program=gl.createProgram()
  function attach(type,src){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER,`#version 300 es
    out vec2 uv;
    void main(){
      vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2));
      uv = vec2(p.x, 1.-p.y);
      gl_Position=vec4(p*2.-1.,0.,1.);
    }`)
  attach(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    uniform sampler2D source;
    uniform vec2 size, origin, media;
    uniform float first, last;
    in vec2 uv;
    out vec4 color;
    void main(){
      vec2 p = uv*size;
      float r = size.y*.5;
      float x = p.x<.5*(first+last) ? clamp(p.x,r,first-r) : clamp(p.x,last+r,size.x-r);
      vec2 radial = p-vec2(x,r);
      float t = length(radial)/r;
      if(t>=1.) discard;
      vec2 n = radial/max(.001,length(radial));
      float arc = 1.-sqrt(max(.0,1.-t*t));
      vec2 refractUV = (origin+p - n*(arc*r*.84 + t*2.))/media;
      vec2 feather = vec2(1.7)/media;
      vec3 rgb = texture(source,refractUV).rgb*.28;
      rgb+=.18*(texture(source,refractUV+feather).rgb+texture(source,refractUV-feather).rgb);
      feather.x*=-1.;
      rgb+=.18*(texture(source,refractUV+feather).rgb+texture(source,refractUV-feather).rgb);
      float edge = pow(t,6.) * (0.19 + 0.35*abs(dot(n,vec2(.48,.88))));
      float sheen = .03+.12*pow(max(.0,-n.y)*t,2.);
      color = vec4(rgb*.56+vec3(sheen+edge),1.);
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return
  gl.useProgram(program)
  const u={}
  for(const name of ['size','origin','media','first','last'])u[name]=gl.getUniformLocation(program,name)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  let visible=false, raf=0, videoFrame=0, timer=0, suspended=false
  function fallback(){actions.classList.remove('refracting')}
  function draw(){
    raf=0
    if(!visible || suspended || limited.matches || document.hidden || gl.isContextLost()) return fallback()
    const shot=strip.querySelector('[aria-pressed="true"].shot')
    const movie=shot.contains(film) && !film.hidden && film.readyState>=2
    const src=movie?film:shot.querySelector('img')
    if (!movie && !src.naturalWidth) return fallback()
    const rect=actions.getBoundingClientRect()
    const box=src.getBoundingClientRect()
    const scale=Math.max(box.width/(movie?film.videoWidth:src.naturalWidth),box.height/(movie?film.videoHeight:src.naturalHeight))
    const w=scale*(movie?film.videoWidth:src.naturalWidth)
    const h=scale*(movie?film.videoHeight:src.naturalHeight)
    const ratio=Math.min(devicePixelRatio,2)
    const width=Math.round(rect.width*ratio),height=Math.round(rect.height*ratio)
    if(canvas.width!==width || canvas.height!==height){
      canvas.width=width;canvas.height=height
      gl.viewport(0,0,width,height)
    }
    gl.uniform2f(u.size,rect.width,rect.height)
    gl.uniform2f(u.origin,rect.left-box.left+(w-box.width)/2,rect.top-box.top+(h-box.height)/2)
    gl.uniform2f(u.media,w,h)
    gl.uniform1f(u.first,actions.querySelector('.download').offsetWidth)
    gl.uniform1f(u.last,actions.querySelector('.watch').offsetLeft)
    try {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES,0,3)
    } catch {suspended=true;return fallback()}
    actions.classList.add('refracting')
    if(movie && !film.paused){
      if(film.requestVideoFrameCallback){
        if(!videoFrame) videoFrame=film.requestVideoFrameCallback(()=>{videoFrame=0;requestDraw()})
      } else requestDraw()
    }
  }
  function requestDraw(){if(!raf)raf=requestAnimationFrame(draw)}
  strip.addEventListener('viewchange',()=>{
    fallback()
    suspended=true
    clearTimeout(timer)
    timer=setTimeout(()=>{suspended=false;requestDraw()},620)
  })
  canvas.addEventListener('webglcontextlost',fallback)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;requestDraw()}).observe(actions)
  const resize=new ResizeObserver(requestDraw)
  resize.observe(actions)
  resize.observe(strip)
  for(const img of strip.querySelectorAll('img')) img.addEventListener('load',requestDraw)
  for(const name of ['playing','pause','loadeddata'])film.addEventListener(name,requestDraw)
  limited.addEventListener('change',requestDraw)
  document.addEventListener('visibilitychange',requestDraw)
})()
