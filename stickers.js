// A single, short-lived layer for the paper sticker interactions. All links
// and the film work independently of the animation, even without this script.
(() => {
  'use strict'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const stars = document.querySelector('#pixel-stars')
  const core = stars.querySelector('.star-core')
  const download = document.querySelector('.hero .download')
  const hero = document.querySelector('.hero')
  const colors = ['#00e781', '#fffbee', '#bbb1fc', '#111016', '#ffe58c']
  const [green, cream, lilac, ink] = colors
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:7;width:100%;height:100%'
  const ctx = canvas.getContext('2d')
  let frameId
  const animations = []

  // Animate within the SVG so the hit area stays still as the pixels scatter.
  const constellation = [
    [core, 'rotate(26deg) scale(1.14)'],
    [stars.querySelector('.twinkle'), 'rotate(27deg)'],
    [stars.querySelector('.star-left'), 'translate(-15px, 4px)'],
    [stars.querySelector('.star-right'), 'translate(6px, -9px)'],
    [stars.querySelector('.star-bottom'), 'translateY(6px)'],
    [stars.querySelector('.dust'), 'translate(-4px, -7px)']
  ]
  function scatter() {
    if (reduced.matches || !core.animate || core.getAnimations().length) return
    for (const [part, pose] of constellation) {
      part.animate({transform:['none', pose, 'none']}, {duration:800, easing:'ease-in-out'})
    }
  }

  function stop() {
    if (!canvas.isConnected) return
    cancelAnimationFrame(frameId)
    animations.forEach(animation => animation.cancel())
    animations.length = 0
    canvas.remove()
    canvas.width = canvas.height = 0
  }

  function bounce(element, angle, delay) {
    if (!element?.animate) return
    animations.push(element.animate([
      {scale:'1', rotate:'0deg'},
      {scale:'.92', rotate:angle+'deg', offset:.24},
      {scale:'1.06', rotate:(-.45 * angle)+'deg', offset:.56},
      {scale:'1', rotate:'0deg'}
    ], {duration:370, delay, easing:'ease-out'}))
  }

  // A pixel star, a checker, a cross or a square.
  function stamp(x, y, size, color, kind) {
    ctx.fillStyle = color
    if (kind === 0 || kind === 3) {
      ctx.fillRect(x-size/2, y-2.5*size, size, 5*size)
      ctx.fillRect(x-2.5*size, y-size/2, 5*size, size)
      if (!kind) ctx.fillRect(x-1.5*size, y-1.5*size, 3*size, 3*size)
    } else if (kind === 1) {
      for (let row=0; row<4; row++) {
        for (let col=row%2; col<4; col+=2) {
          ctx.fillRect(x+(col-2)*size, y+(row-2)*size, size, size)
        }
      }
    } else {
      ctx.fillRect(x-size, y-size, 2*size, 2*size)
    }
  }

  // Sample once per click. Each particle keeps its own direction for its lifetime.
  const between = (low, high) => low + (high-low)*Math.random()
  function spray(full) {
    const count = full ? 20 : 10
    const heading = between(-.46, .46)
    const particles = Array.from({length:count}, (_,i) => {
      const angle = heading - 3.03 + (i+Math.random()) / count * 3.48
      const radius = between(9,30)
      return {dx:Math.cos(angle)*radius, dy:Math.sin(angle)*radius,
        delay:between(0,75), color:colors[i*3%5], kind:i%5}
    })
    return {heading, particles}
  }

  function burst(x, y, unit, elapsed, full, sparks) {
    const hit = elapsed/225
    if (full && hit > 0 && hit < 1) {
      ctx.save()
      ctx.translate(x,y)
      ctx.globalAlpha = 1-hit
      ctx.rotate(sparks.heading-Math.PI)
      for (let i=0; i<8; i++) {
        const radius = unit*14*hit**.44*(i%2 ? .73 : 1)
        ctx.fillStyle = i%3 ? green : cream
        ctx.beginPath()
        ctx.moveTo(radius*.3, -unit)
        ctx.lineTo(radius, 0)
        ctx.lineTo(radius*.28, 2*unit)
        ctx.fill()
        ctx.rotate(Math.PI/7)
      }
      ctx.restore()
    }
    for (const particle of sparks.particles) {
      const t = (elapsed-particle.delay)/500
      if (t < 0 || t >= 1) continue
      const travel = unit*(1-(1-t)**3)
      stamp(x+particle.dx*travel, y+particle.dy*travel+unit*4*t*t,
        unit*(1-t*t), particle.color, particle.kind)
    }
  }

  // Alternate between tighter and wider arcs so consecutive trails stay distinct.
  let wider = false
  function flightPath(start, width) {
    const film = document.querySelector('.reel').getBoundingClientRect()
    const bend = wider ? between(0,.38) : between(.62,1)
    wider = !wider
    if (film.top > start.bottom) {
      return {
        cx:width*(.61+.38*bend), cy:film.top+film.height*between(.05,.52),
        dx:width*between(.82,1.04), dy:film.top+film.height*between(.74,1.23)
      }
    }
    const top = film.top - parseFloat(getComputedStyle(hero).paddingTop)*.8
    return {
      cx:start.left-film.width*between(.19,.58), cy:top+film.height*.42*bend,
      dx:film.left-film.width*between(.03,.19), dy:top+film.height*between(.02,.27)
    }
  }

  function play(target, full=false) {
    stop()
    if (!ctx || reduced.matches || document.hidden) return
    const box = target.getBoundingClientRect()
    if (!box.width) return
    const x = box.left + box.width*(full ? .88 : .5)
    const y = box.top + box.height*(full ? .18 : .5)
    const unit = full ? Math.max(2.3, Math.min(8, hero.clientWidth/210)) : 2.45
    // Avoid a full-screen high-DPI backing store for small local feedback.
    const bounds = full
      ? {left:0, top:0, width:document.documentElement.clientWidth, height:innerHeight}
      : {left:x-96, top:y-96, width:192, height:192}
    const {left,top,width,height} = bounds
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(6000000/(width*height)))
    canvas.width = Math.round(width*dpr)
    canvas.height = Math.round(height*dpr)
    Object.assign(canvas.style, {left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
    ctx.setTransform(dpr,0,0,dpr,-left*dpr,-top*dpr)
    document.body.append(canvas)

    const sparks = spray(full)
    const origin = full && core.getBoundingClientRect()
    const fromX = full && origin.left + origin.width/2
    const fromY = full && origin.top + origin.height/2
    const flight = full && fromY > 0 && y < height && flightPath(origin, width)
    const impact = flight ? 410 : 0
    if (full) {
      scatter()
      bounce(download, 0, Math.max(0,impact-55))
      bounce(hero.querySelector('h1 [lang="'+document.documentElement.lang+'"] .tape'), 3, impact+95)
    }

    const start = performance.now()
    function draw(now) {
      const elapsed = now-start
      if (elapsed > impact+590) return stop()
      ctx.clearRect(left,top,width,height)
      if (flight && elapsed < impact+130) {
        const {cx,cy,dx,dy} = flight
        for (let i=8; i>=0; i--) {
          const t = (elapsed-55)/355 - i*.04
          if (t<0 || t>1) continue
          const b = 1-t, k = 3*b*t
          const px = fromX*b**3 + cx*b*k + dx*t*k + x*t**3
          const py = fromY*b**3 + cy*b*k + dy*t*k + y*t**3
          const size = unit*(1.55-.114*i)
          stamp(px,py,size*1.18,ink,i ? 2 : 0)
          stamp(px,py,size,i ? (i%3 ? green : lilac) : cream,i ? 2 : 0)
        }
      }
      if (elapsed >= impact) burst(x,y,unit,elapsed-impact,full,sparks)
      frameId = requestAnimationFrame(draw)
    }
    frameId = requestAnimationFrame(draw)
  }

  stars.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') scatter()
  })
  for (const button of [stars, download]) {
    button.addEventListener('click', () => play(download,true))
  }
  for (const control of document.querySelectorAll('.file,.all-files,.get-console,.arrows button,.episode,.practice summary,#show-search,#show-snippet')) {
    const target = control.querySelector('.index,.disclosure,svg') || control
    control.addEventListener('click', () => play(target))
  }
  for (const event of ['resize','scroll','pagehide']) window.addEventListener(event,stop,{passive:true})
  document.addEventListener('visibilitychange',stop)
  function syncMotion() {
    stop()
    stars.disabled = !ctx || reduced.matches
    if (reduced.matches) stars.getAnimations?.({subtree:true}).forEach(animation => animation.cancel())
  }
  reduced.addEventListener('change',syncMotion)
  syncMotion()
})()
