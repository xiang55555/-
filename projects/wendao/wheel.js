const Wheel = (host, tick, onStop) => {
  const motifs=[
    'M2 34 14 9l5 8 6-14 14 31ZM10 20l5-2 3 4 4-2 5 3 3-7M6 34l9-7 7 7',
    'M20 37Q3 34 2 16q12 0 18 21Q26 16 38 16 37 34 20 37ZM10 19Q9 9 12 7l5 6m6 0 5-6q3 3 2 12M20 34Q9 18 20 2q11 16 0 32Z',
    'M20 37V14M20 30Q4 29 3 14q15 0 17 16ZM20 23Q21 7 38 5q-2 16-18 18ZM20 17Q10 12 16 2l6 9',
    'M7 6q0-4 5-4h20v28H11a4 4 0 1 0 4 4V12q0-10-8-6Zm0 0v6h8M27 34a4 4 0 0 0 8 0v-4M15 38h16M21 10h6m-6 6h6m-6 6h4',
    'M24 2 7 23h11l-3 15 18-23H22ZM6 10l4 2M31 28l4 2',
    'M4 26q16 5 32 0l-6 8H11ZM20 27V3Q35 13 32 22L20 24ZM16 9 6 22h10ZM2 38q6-3 12 0t12 0 12 0',
    'M4 17 10 6h20l6 11-16 19ZM4 17h32M14 17l6 19 6-19-6-11-6 11-4-11m16 11 4-11',
    'M20 3Q21 19 37 20 21 21 20 37 19 21 3 20 19 19 20 3ZM32 1v10M27 6h10M8 28v9m-4-4h8'
  ]
  const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const circle=(r,f='none',c='#e1be75',w=1)=>`<circle r="${r}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`
  const group=(angle,body)=>`<g transform="rotate(${angle})">${body}</g>`
  host.innerHTML=`<svg viewBox="-270 -270 540 540" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="jade"><stop stop-color="#488074"/><stop offset="1" stop-color="#0c393b"/></radialGradient>
    <radialGradient id="silk"><stop stop-color="#e4bd7d"/><stop offset=".6" stop-color="#fff2ce"/><stop offset="1" stop-color="#efd7a8"/></radialGradient>
    <linearGradient id="metal" x2=".6" y2="1"><stop stop-color="#9e682c"/><stop offset=".42" stop-color="#fff1a5"/><stop offset=".75" stop-color="#d39449"/><stop offset="1" stop-color="#ffdfa0"/></linearGradient>
  </defs>
  ${circle(261,'#112e30','url(#metal)',5)}${circle(255)}${circle(236)}
  ${range(128,i=>group(i*360/128,`<path d="M0 -251v${i%4?6:12}" stroke="#f4d393" stroke-width="${i%4?1:2}"/>`))}
  <g id="disc">
    <g id="slices"></g>
    ${circle(87,'#113334','#c5a063',3)}
    ${range(32,i=>group(i*11.25,'<path d="M0 -84 4 -77 0 -72 -4 -77Z" fill="#c39b50"/>'))}
  </g>
  <g id="needle" style="filter:drop-shadow(0 2px 3px #37150580)">
    <path d="M0 -267 17 -243 0 -206 -17 -243Z" fill="#ac311f" stroke="#ffde91" stroke-width="3"/>
    <path d="M0 -254 6 -242 0 -224 -6 -242Z" fill="#ffdf91"/>
    <path d="M0 -109 15 -68 0 -36 -15 -68Z" fill="#ac311f" stroke="#ffe192" stroke-width="3"/>
  </g>
  ${circle(71,'url(#jade)','url(#metal)',4)}${circle(64)}
  <g text-anchor="middle" fill="#ffe4a3" style="font:38px var(--brush)"><text id="hub" y="12">起转</text>
  <path d="M-25 -34H25M-25 31H25" stroke="#c5a263"/><path d="M0 -39l5 5-5 5-5-5ZM0 26l5 5-5 5-5-5Z"/></g>
  </svg>`
  const disc=host.querySelector('#disc'), needle=host.querySelector('#needle')
  let glyphs=[]
  let parts
  const radians=a=>a*Math.PI/180
  const xy=(r,a)=>[r*Math.sin(radians(a)),-r*Math.cos(radians(a))].join(' ')
  function sectors(s){
    parts=Game.odds(s)
    host.querySelector('#slices').innerHTML=parts.map(({width,center},i)=>{
      const a=width/2
      return group(center,`<path d="M0 0 L${xy(234,-a)}A234 234 0 0 1 ${xy(234,a)}Z" fill="url(#${i%2?'jade':'silk'})" stroke="#c08b46" stroke-width="2"/>
      <path d="M${xy(225,-a+1)}A225 225 0 0 1 ${xy(225,a-1)}L${xy(88,a-2)}A88 88 0 0 0 ${xy(88,-a+2)}Z" fill="none" stroke="#b79053" opacity=".8"/>
      <g transform="translate(0 -156)"><g class="glyph" fill="${i%2?'#ffebba':'#1a4743'}"><g transform="scale(${Math.min(1,width/40)})"><path transform="translate(-20 -46)" d="${motifs[i]}" stroke="${i%2?'#ecca83':'#a44a2a'}" stroke-width="2.2" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
      <text text-anchor="middle" style="font:34px var(--brush)" y="33">${Game.sectors[i]}</text></g></g></g>
      ${group(-a,'<path d="M0 -237l7 13-7 13-7-13Z" fill="#af4629" stroke="#ffdb84" stroke-width="2"/>')}`)
    }).join('')
    glyphs=host.querySelectorAll('.glyph')
  }

  let angle=0, face=0, speed=0, dragging=null, active=false, frame=0
  function draw(){
    disc.setAttribute('transform',`rotate(${face})`)
    needle.setAttribute('transform',`rotate(${angle})`)
    glyphs.forEach((g,i)=>g.setAttribute('transform',`rotate(${-face-parts[i].center})`))
  }
  function bearing(e) {
    const r=host.getBoundingClientRect()
    return Math.atan2(e.clientY-r.y-r.height/2,e.clientX-r.x-r.width/2)*180/Math.PI
  }
  host.onpointerdown=e=>{
    if(!active)return
    host.setPointerCapture(e.pointerId)
    dragging=bearing(e)
  }
  host.onpointermove=e=>{
    if(!active||dragging===null)return
    const a=bearing(e)
    face+=((a-dragging+540)%360-180)*speed
    dragging=a
    draw()
  }
  host.onlostpointercapture=()=>dragging=null
  const index=()=>Game.landing(parts,angle-face)
  draw()
  return {
    reset(s){
      cancelAnimationFrame(frame);active=false;dragging=null
      sectors(s)
      angle=parts[s.roll??0].center
      face=0
      draw()
    },
    spin(){
      if(active)return
      active=true
      const start=performance.now(), from=angle, distance=1080+Math.random()*360
      let last=index()
      function animate(now){
        const t=Math.max(0,Math.min(1,(now-start)/4650))
        speed=(1-t)**1.6
        angle=from+distance*(1-(1-t)**2.6)
        draw()
        if(index()!==last){tick();last=index()}
        if(t<1){frame=requestAnimationFrame(animate);return}
        active=false
        dragging=null
        onStop(index())
      }
      frame=requestAnimationFrame(animate)
    }
  }
}
