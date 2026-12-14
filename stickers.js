// A single, short-lived layer for the paper sticker interactions. All links
// and the film work independently of the animation, even without this script.
(() => {
  'use strict'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const stars = document.querySelector('#pixel-stars')
  const core = stars.querySelector('.star-core')
  const download = document.querySelector('.hero .download')
  const hero = document.querySelector('.hero')
  const colors = ['#00e781', '#fffbee', '#a593ff', '#111016', '#ffe58c']
  const [green, cream, lilac] = colors
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:7;width:100%;height:100%'
  const ctx = canvas.getContext('2d')
  const effects = new Set()
  const animations = new Set()
  let frameId, bounds

  // Animate within the SVG so the hit area stays still as the pixels scatter.
  const constellation = [
    [core, 'translateY(-5px) rotate(13deg) scale(1.08)', 'translateY(2px) rotate(-5deg) scale(1.02)', 920],
    [stars.querySelector('.twinkle'), 'rotate(28deg) scale(1.18)', 'rotate(-13deg) scale(.88)', 730],
    [stars.querySelector('.star-left'), 'translate(-9px, 4px)', 'translate(-4px, -5px)', 1050],
    [stars.querySelector('.star-right'), 'translate(5px, -7px)', 'translate(2px, 5px)', 820],
    [stars.querySelector('.star-bottom'), 'translateY(5px) scale(1.16)', 'translateY(-4px) scale(.95)', 770],
    [stars.querySelector('.dust'), 'translate(-3px, -5px)', 'translate(4px, 3px)', 1170]
  ]
  let hovering = false, focused = false
  function moveStars(active) {
    if (reduced.matches || !core.animate) return
    // Reverse from the current pose, even when the pointer crosses the edge rapidly.
    const poses = constellation.map(([part]) => getComputedStyle(part).transform)
    constellation.forEach(([part, peak, low, halfCycle], i) => {
      for (const motion of part.getAnimations()) motion.cancel()
      const duration = active ? 360 + i*24 : 290
      part.animate({transform:[poses[i], active ? peak : 'none']}, {
        duration,
        easing:active ? 'cubic-bezier(.2,.86,.32,1.22)' : 'cubic-bezier(.2,.68,.22,1)'
      })
      if (active) part.animate({transform:[peak, low]}, {
        delay:duration, iterations:Infinity, direction:'alternate', duration:halfCycle, easing:'ease-in-out'
      })
    })
  }
  function scatter() {
    if (reduced.matches || !core.animate || hovering || focused || core.getAnimations().length) return
    for (const [part, peak] of constellation) {
      part.animate({transform:['none', peak, 'none']}, {duration:620, easing:'ease-out'})
    }
  }

  function stop() {
    if (!canvas.isConnected) return
    cancelAnimationFrame(frameId)
    effects.clear()
    animations.forEach(animation => animation.cancel())
    animations.clear()
    bounds = null
    canvas.remove()
    canvas.width = canvas.height = 0
  }

  function bounce(element, angle, delay) {
    if (!element?.animate) return
    const animation = element.animate([
      {scale:'1', rotate:'0deg'},
      {scale:'.92', rotate:angle+'deg', offset:.24},
      {scale:'1.06', rotate:(-.45 * angle)+'deg', offset:.56},
      {scale:'1', rotate:'0deg'}
    ], {duration:370, delay, easing:'ease-out'})
    animations.add(animation)
    animation.onfinish = animation.oncancel = () => animations.delete(animation)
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

  // The first Bézier handle sets the launch velocity, the second steers the landing.
  let vertical = false
  function flightPath(start, x, y) {
    const film = document.querySelector('.reel').getBoundingClientRect()
    const fromX = start.left + start.width/2
    const fromY = start.top + start.height/2
    const stacked = film.top > start.bottom
    const down = vertical
    vertical = !vertical
    const reach = stacked ? film.width : fromX-x
    const drop = stacked ? y-fromY : film.height
    const cx = down ? fromX : fromX - reach*between(.33,.68)
    const cy = down ? fromY + drop*between(.52,.88) : fromY
    const dx = stacked
      ? film.left + film.width*(down ? between(.79,1) : between(.06,.28))
      : x + reach*(down ? between(.35,.68) : between(.04,.26))
    const dy = stacked
      ? film.top + film.height*between(.68,1.12)
      : down ? y + drop*between(.03,.25) : fromY + drop*between(-.04,.25)
    return {fromX,fromY,cx,cy,dx,dy}
  }

  // Keep small, local bursts cheap. Promote to a shared viewport layer only
  // when a star flies or overlapping effects need more than one small region.
  function prepareLayer(x, y, full) {
    if (bounds?.full || (bounds && !full && bounds.x===x && bounds.y===y)) return
    bounds = full || bounds
      ? {full:true, left:0, top:0, width:document.documentElement.clientWidth, height:innerHeight}
      : {x,y,left:x-96, top:y-96, width:192, height:192}
    const {left,top,width,height} = bounds
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(6000000/(width*height)))
    canvas.width = Math.round(width*dpr)
    canvas.height = Math.round(height*dpr)
    Object.assign(canvas.style, {left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
    ctx.setTransform(dpr,0,0,dpr,-left*dpr,-top*dpr)
    if (!canvas.isConnected) document.body.append(canvas)
  }

  const launchDelay = 55, flightTime = 440
  function draw(now) {
    const {left,top,width,height} = bounds
    ctx.clearRect(left,top,width,height)
    for (const effect of effects) {
      const {start,x,y,unit,flight,impact,full,sparks,head} = effect
      const elapsed = now-start
      if (elapsed > impact+590) {
        effects.delete(effect)
        continue
      }
      if (flight && elapsed < impact+flightTime*.32) {
        const {fromX,fromY,cx,cy,dx,dy} = flight
        for (let i=8; i>=0; i--) {
          const t = (elapsed-launchDelay)/flightTime - i*.04
          if (t<0 || t>1) continue
          const b = 1-t, k = 3*b*t
          const px = fromX*b**3 + cx*b*k + dx*t*k + x*t**3
          const py = fromY*b**3 + cy*b*k + dy*t*k + y*t**3
          const size = unit*(1.55-.114*i)
          stamp(px,py,size,i ? (i%3 ? green : lilac) : head,i ? 2 : 0)
        }
      }
      if (elapsed >= impact) burst(x,y,unit,elapsed-impact,full,sparks)
    }
    if (effects.size) frameId = requestAnimationFrame(draw)
    else stop()
  }

  function play(target, full=false) {
    if (!ctx || reduced.matches || document.hidden) return
    const box = target.getBoundingClientRect()
    if (!box.width) return
    const x = box.left + box.width*(full ? .88 : .5)
    const y = box.top + box.height*(full ? .18 : .5)
    const unit = full ? Math.max(2.3, Math.min(8, hero.clientWidth/210)) : 2.45
    prepareLayer(x,y,full)
    const origin = full && core.getBoundingClientRect()
    const flight = full && origin.bottom > 0 && y < innerHeight && flightPath(origin,x,y)
    const impact = flight ? launchDelay+flightTime : 0
    const head = document.documentElement.dataset.theme==='light' ? lilac : cream
    effects.add({start:performance.now(),x,y,unit,flight,impact,full,sparks:spray(full),head})
    if (effects.size===1) frameId = requestAnimationFrame(draw)
    if (full) {
      scatter()
      bounce(download, 0, Math.max(0,impact-55))
      bounce(hero.querySelector('h1 [lang="'+document.documentElement.lang+'"] .tape'), 3, impact+95)
    }
  }

  stars.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return
    hovering = true
    if (!focused) moveStars(true)
  })
  stars.addEventListener('pointerleave', () => {
    if (!hovering) return
    hovering = false
    if (!focused) moveStars(false)
  })
  stars.addEventListener('focus', () => {
    focused = stars.matches(':focus-visible')
    if (focused && !hovering) moveStars(true)
  })
  stars.addEventListener('blur', () => {
    if (!focused) return
    focused = false
    if (!hovering) moveStars(false)
  })
  for (const button of [stars, download]) {
    button.addEventListener('click', () => play(download,true))
  }
  const smiley = document.querySelector('.smiley')
  let winkTimer
  smiley.addEventListener('click', () => {
    smiley.classList.add('winking')
    clearTimeout(winkTimer)
    winkTimer = setTimeout(() => smiley.classList.remove('winking'), 430)
    if (reduced.matches) return
    play(smiley)
    bounce(smiley.querySelector('svg'), -18, 0)
  })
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
    else if (hovering || focused) moveStars(true)
  }
  reduced.addEventListener('change',syncMotion)
  syncMotion()
})()
