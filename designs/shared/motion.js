const tempos={idle:6.8,wave:4.6,focus:5.4,paused:5.9,break:6.1,complete:3.6}
const personalities={pip:[1,.04],moss:[.91,.18],luma:[1.06,.29]}
const tau=Math.PI*2
const sin=Math.sin
const limit=n=>Math.max(0,Math.min(1,n))
function ease(t,a,b){
  const u=limit((t-a)/(b-a))
  return u*u*(3-2*u)
}
const hold=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d)
const pulse=(t,center,radius)=>1-ease(Math.abs(t-center),0,radius)
const move=(el,x,y,angle=0,cx=0,cy=0)=>el?.setAttribute('transform',`translate(${x} ${y}) rotate(${angle} ${cx} ${cy})`)
const scaleAt=(x,y,w,h)=>`translate(${x} ${y}) scale(${w} ${h}) translate(${-x} ${-y})`
function contact(x,y,angle,dx,dy){
  const a=angle*Math.PI/180
  return [x+dx*Math.cos(a)-dy*sin(a),y+dx*sin(a)+dy*Math.cos(a)]
}
const blend=(a,b,w)=>a+(b-a)*w
function limb(x,y,px,py,side,span,bend){
  const dx=px-x,dy=py-y
  const flat=Math.hypot(dx,dy)
  const reach=Math.min(span-.02,Math.hypot(flat,span*.52))
  const dz=Math.sqrt(Math.max(0,reach*reach-flat*flat))
  const ox=side*Math.cos(bend),oy=sin(bend)
  const dot=(dx*ox+dy*oy)/(reach*reach)
  const nx=ox-dx*dot,ny=oy-dy*dot,nz=-dz*dot
  const radius=Math.sqrt(span*span-reach*reach)*.5
  const ratio=radius/Math.max(.001,Math.hypot(nx,ny,nz))
  const ex=x+dx*.5+nx*ratio,ey=y+dy*.5+ny*ratio
  return `M${x} ${y} L${blend(x,ex,.64)} ${blend(y,ey,.64)} Q${ex} ${ey} ${blend(px,ex,.64)} ${blend(py,ey,.64)} L${px} ${py}`
}
function rig(svg){
  const parts={}
  for(const node of svg.querySelectorAll('g[class]'))(parts[node.getAttribute('class')]??=[]).push(node)
  const one=k=>parts[k]?.[0]
  const arms=parts.arm.map((arm,i)=>{
    const hand=arm.querySelector('.hand')
    const strokes=arm.querySelectorAll('.sleeve path')
    if(one('cup')||one('book')||one('pencil'))one('figure').append(hand)
    return {hand,strokes,side:i?1:-1}
  })
  const tail=one('tail')?.querySelector('path')
  const ink=one('ink')?.querySelector('path')
  if(ink)ink.setAttribute('pathLength','2')
  const pose=svg.dataset.state
  const kind=svg.dataset.kind
  const cat=kind==='pip',frog=kind==='moss',rabbit=kind==='luma'
  const [rate,delay]=personalities[kind]
  const length=tempos[pose]/rate
  const clap=frog&&pose==='complete'
  const hop=!frog&&pose==='complete',tea=pose==='break',sleep=pose==='paused',work=pose==='focus',wave=pose==='wave'
  const presses=[[.06,.128,.208,.36,.424,.71,.785,.898],[.035,.099,.178,.31,.39,.488,.665,.746,.854]]
  return {length,delay,pose,kind,svg,draw(u,weight=1,breathing=u,bridge=pose){
    const between=1-ease(weight,0,.77)
    const lowering=bridge==='paused'||bridge==='focus'
    const ready=bridge==='complete'||bridge==='wave'
    const settleY=lowering?3:ready?-1.7:1.1
    const settleRoll=bridge==='paused'?(rabbit?5:-5):bridge==='focus'?3:bridge==='break'?-3:0
    const chest=ease(weight,0,.84)
    const neck=ease(weight,.04,.9)
    const hands=ease(weight,.07,.95)
    const carry=ease(weight,.46,.98)
    const propDrop=work&&cat?17:work&&rabbit?7:8
    const drop=propDrop*(1-carry)
    if(one('prop')){
      move(one('prop'),0,drop)
      one('prop').style.opacity=ease(weight,.44,.68)
    }
    const t=u*tau
    const beat=clap?[.21,.48,.75].reduce((v,p)=>v+hold(u,p-.105,p-.008,p+.012,p+.138),0):0
    const inhale=breathing*tau
    const breath=sin(inhale-.26*sin(inhale))
    const follow=sin(inhale-.39-.26*sin(inhale-.39))
    const sip=carry*(!tea?0:frog?hold(u,.08,.32,.65,.89):rabbit?hold(u,.24,.41,.57,.77):hold(u,.17,.355,.59,.79))
    const swallow=tea?(cat?pulse(u,.41,.045)+pulse(u,.54,.045):pulse(u,.49,.06)):0
    const greet=!wave?0:rabbit?hold(u,.27,.44,.7,.84):hold(u,.045,.24,.7,.91)
    const sway=v=>frog?0:rabbit?.75*sin((v-.4)*tau*5):sin((v-.22)*tau*4.3)
    const swing=greet*sway(u)
    const bow=wave&&frog?hold(u,.07,.32,.49,.86):0
    const shy=wave&&rabbit?hold(u,.04,.17,.25,.43):0
    const glance=work?hold(u,.46,.53,.58,.65):0
    const listen=pose!=='idle'?0:cat?hold(u,.15,.23,.41,.54)-.73*hold(u,.56,.64,.72,.84):
      frog?.36*hold(u,.24,.47,.6,.82):hold(u,.34,.44,.61,.73)
    const crouch=hop?hold(u,.04,.134,.14,.2):0
    const flight=limit((u-.2)/.128)
    const arc=hop?4*flight*(1-flight)*chest:0
    const land=hop?hold(u,.328,.369,.377,.465):0
    const rebound=hop?pulse(u,.484,.062):0
    const push=hop?hold(u,.141,.211,.305,.393):0
    const sink=(4.8*crouch+5.2*land-1.1*rebound-2.4*push)*chest
    const bounce=-(rabbit?11:14)*arc
    const tension=wave&&cat?greet:clap?beat*.5:tea?sip*.7:work&&rabbit?hold(u,.03,.12,.88,.97):0
    const lift=sink-(1.05+(sleep?.65:0)*chest)*breath+(2.8*bow+1.2*shy-1.5*beat-.9*tension)*chest+settleY*between*.55
    const shift=(cat?3.2:1.4)*greet+(cat?3:1.3)*listen+.9*glance+1.1*arc-2*shy
    const tilt=shift*chest
    const twist=chest*(wave&&cat?4*greet:work&&rabbit?2.3*tension:hop?2*arc:0)
    const spread=1+sink*.007+.009*breath
    const height=1-lift/34
    move(one('figure'),0,bounce)
    const first=hold(u,.04,.09,.41,.46),second=hold(u,.53,.58,.89,.94)
    const writing=first+second
    const stroke=-sin(Math.PI*7*(ease(u,.09,.41)+ease(u,.58,.89)))*(1-2*second)*writing
    const advance=ease(u,.09,.41)+ease(u,.58,.89)-ease(u,.45,.54)-ease(u,.94,1)
    const tip=84+14*advance
    const tipY=130+5*hold(u,.45,.53,.92,.99)+1.4*stroke-4*(1-writing)
    if(ink){
      const drawn=ease(u,.09,.41)+ease(u,.58,.89)
      ink.setAttribute('stroke-dasharray',drawn+' 3')
      ink.style.opacity=ease(u,.08,.12)-ease(u,.94,1)
    }
    const pencilAngle=13-8*advance+2*stroke
    move(one('pencil'),tip,tipY,pencilAngle)
    const read=ease(u,.03,.41)+ease(u,.52,.9)-ease(u,.41,.49)-ease(u,.9,.98)
    const bookAngle=-1.8+3.6*read
    move(one('book'),0,-breath,bookAngle,81,121)
    one('shadow').setAttribute('transform',scaleAt(78,141,1-.25*arc,1-.26*arc))
    one('shadow').style.opacity=1-.55*arc
    one('torso').setAttribute('transform',`translate(${tilt*.28} 0) rotate(${twist+tilt*1.2} 80 137) `+scaleAt(80,137,spread,height))
    const headLag=hop?1.9*pulse(u,.212,.04)-1.6*pulse(u,.332,.04)+1.6*pulse(u,.399,.04):0
    const tuck=sleep?4+sin(t-.55):work?2.3-2*glance+.45*sin(3*t):tea?2.6*sip+swallow:0
    const roll=sleep?(frog?-2:rabbit?8:-6)+1.6*sin(t-.72):work?1.5*sin(t)-2*glance:
      (frog?1:4.1)*greet+1.1*swing-5*listen+2.3*arc-2*sip-7*shy
    const lean=tea?0:frog?(sleep?-10:work?-4:wave?4:3):cat?(sleep?-16:work?6:wave?9:hop?8:-9):rabbit?(sleep?12:work?8:wave?-7:5):0
    const headX=tilt+(lean*.27+(work&&frog?2.5*read:0)+twist*.3)*neck
    const headY=lift*.68+(tuck+headLag+6*bow+3*shy+(sleep?6:0))*neck+.62*(breath-follow)+settleY*between
    const headAngle=(roll+lean*.8+(work&&rabbit?2*advance:0))*neck+settleRoll*between
    move(one('head'),headX,headY,headAngle,80,104)
    const onFace=(x,y)=>contact(80+headX,104+headY,headAngle,x-80,y-104)
    const close=p=>hold(u,p-.07/length,p-.012/length,p+.015/length,p+.108/length)
    const blink=Math.max(frog?hold(u,.73,.751,.764,.798):close(.137),cat?close(.837):0,
      rabbit?close(.189):0,bow,ease(sip,.93,1))
    const gaze=work&&frog?4.6*read-2.3:work&&rabbit?3*advance-1:2*listen+glance*1.5-1.5*shy
    const cheerful=pose==='complete'&&!cat
    const expression=ease(weight,.045,.39)
    for(const [i,eye] of parts.gaze.entries()){
      const shut=sleep||cheerful
      const wink=cat&&wave&&!i?hold(u,.16,.195,.36,.406):0
      const lid=1-expression*(1-(shut?1:Math.max(blink,wink)))
      move(eye,gaze*expression,(work?(frog?1.8:4.4)-1.8*glance:1.8*sip+2*shy)*expression)
      parts.blink[i].setAttribute('transform','scale(1 '+(1-.94*lid)+')')
      parts.blink[i].style.opacity=1-ease(lid,.6,.97)
      parts.lid[i].style.opacity=ease(lid,.58,.95)
      parts.lid[i].setAttribute('transform','scale(1 '+(1-(cheerful?3:0)*expression)+')')
    }
    if(one('grin')){
      one('grin').style.opacity=expression
      one('grin').setAttribute('transform',scaleAt(84,87,1,.3+.7*expression))
      one('smile').style.opacity=1-expression
    }
    for(const [i,ear] of (parts.ear||[]).entries()){
      const lag=u-i*.018
      const flex=hop?12*pulse(lag,.215,.065)-9*pulse(lag,.323,.049)+16*pulse(lag,.395,.052)-6*pulse(lag,.486,.056):0
      const flick=6*pulse(lag,.665,.03)-3*pulse(lag,.704,.026)
      const droop=sleep?(i?44:12):hop&&!i?-16:0
      const drag=1.6*sin(inhale-.48-i*.17)
      const turn=flex+flick+greet*4+(i?10:15)*shy+(i?-7:10)*listen+droop
      move(ear,0,0,(i?1:-1)*(drag+turn*ease(weight,.18,1)))
    }
    if(tail){
      const base=tilt*.35
      const curl=((sleep?1.2:4)*sin(t-.72)+1.4*sin(2*t-1)+3*listen)*hands
      const rise=((sleep?1.1:3)*sin(t-.36)-5*arc+3*land)*hands
      const mid=curl*.46
      tail.setAttribute('d',`M${59+base} 122Q${32+mid} 140 ${32+curl} ${108+rise}C${32+curl} ${96+rise} ${16+curl} ${96+rise} ${16+curl} ${110+rise}Q${17+mid} 150 ${62+base} 137Z`)
      move(one('tip'),curl,rise)
      move(one('bands'),mid,rise*.24,-curl*1.6,27,127)
    }
    for(const [i,foot] of parts.foot.entries()){
      const side=i?1:-1
      const pressure=(.06*crouch+.09*land)*chest*(1+side*.12)
      const pivot=i?100:61
      const tuckFoot=arc*(rabbit?5:3)*(i?1:.65)
      foot.setAttribute('transform',`translate(${side*(rabbit?-4:2)*arc} ${-tuckFoot}) rotate(${side*(11*arc+4*arc*sin(flight*Math.PI*2))} ${pivot} 136) `+scaleAt(pivot,142,1+pressure*.65,1-pressure))
    }
    const [lipX,lipY]=onFace(frog?82:84,frog?85:90)
    const cupY=(1+.4*breath)*(1-sip)+(lipY+2-109)*sip
    const cupX=(lipX-84)*sip
    const cupAngle=-3*sip-2*swallow
    move(one('cup'),cupX,cupY,cupAngle,84,109)
    const puff=(u*3)%1
    if(one('steam')){
      move(one('steam'),sin(puff*5),-8*puff)
      one('steam').style.opacity=sin(puff*Math.PI)*(1-sip)
    }
    for(const [i,{side,hand,strokes}] of arms.entries()){
      const tapAt=v=>presses[i].reduce((amount,p)=>Math.max(amount,hold(v,p-.023,p,p+.006,p+.032)),0)
      const typing=work&&cat
      const tap=typing?tapAt(u):0
      const prepare=typing?tapAt(u+.011):0
      const raise=wave&&cat&&!i?greet:hop?push:rabbit&&wave?1-greet:0
      const shoulder=contact(80+tilt*.28,137,twist+tilt*1.2,side*(frog?20:24)*spread,-29*height)
      const x=shoulder[0]+side*1.4*raise*chest
      const jaw=onFace(80+side*23,frog?102:106)
      const y=Math.max(shoulder[1]+(.9*prepare-2.6*raise)*chest,jaw[1]+2)
      let px=x-side*4,py=122+lift*.48,rot=side*7
      let bend=.33
      if(frog&&!tea){
        px=clap?80+side*(25-17.4*beat):wave?80+side*8:80+side*15
        py=clap?107-4*beat:wave?116+5*bow:122+lift*.6
        if(work)[px,py]=contact(81,121-breath,bookAngle,side*33,0)
        bend=work?1.6:clap?1.22:.6
        rot=side*(clap?36+28*beat:24)+bookAngle*(work?1:0)
      }else if(rabbit&&work){
        if(i)[px,py]=contact(tip,tipY,pencilAngle,9,-16)
        else [px,py]=[64,128]
        bend=.55
        rot=i?22+pencilAngle:-10
      }else if(rabbit&&!tea){
        const hide=wave?1-greet:0
        px=80+side*(hop?25+10*arc:sleep?10:8)
        py=hop?94-9*arc:sleep?116:108+breath*1.8
        if(wave)[px,py]=onFace(83+side*(18+9*greet),94-14*hide+side*2*swing)
        bend=wave||hop?.24:1.23
        rot=side*(wave?12:38)
      }else if(cat&&sleep){
        px=75+side*10
        py=128
        bend=.52
      }else if(cat&&pose==='idle'&&side>0){
        ;[px,py]=onFace(105,94)
        bend=.32
        rot=-35
      }else if(tea){
        ;[px,py]=contact(84+cupX,109+cupY,cupAngle,side*(frog?19:17),10)
        rot=cupAngle+side*10
        bend=.64-.51*sip
      }else if(work){
        px=(i?103:71)+2*sin(3*t+i)+.7*glance
        py=111.5+5.3*tap+sin(2*t+i)*.55
        bend=.58-.13*prepare
        rot=side*(14-13*tapAt(u-.005))
      }else if(wave&&side<0){
        const wrist=greet*sway(u-.014)
        const sweep=.44*swing
        px=x-15-3*greet+14*sin(sweep)
        py=y-6-16*greet+14*(1-Math.cos(sweep))
        bend=1.28-.68*greet
        rot=-26+23*greet+23*wrist
      }else if(hop){
        const reach=hold(u-(cat&&i?.04:0),.12,.22,.29,.47)
        px=x+side*(7+13*reach)
        py=y+3-20*reach+2*land
        bend=1.34-.65*reach
        rot=side*(18+14*reach-12*land)
      }
      const grip=one('prop')&&!(work&&cat)
      const reach=grip?ease(weight,0,.44):hands
      px=blend(80+side*(frog?15:17)-side*(bridge==='paused'?5:bridge==='break'?2:0),px,reach)
      py=blend(122-.6*breath+settleY,py+(grip?drop:0),reach)+2.4*sin(reach*Math.PI)
      rot=blend(side*7,rot,reach)
      bend=blend(.4,bend,reach)
      if(parts.pads){
        const open=hand.querySelector('.pads')
        if(open){
          const turn=ease(weight,.31,.67)
          open.style.opacity=turn
          hand.querySelector('.knuckles').style.opacity=1-turn
          rot+=side*12*sin(turn*Math.PI)
        }
      }
      const span=frog?27:34
      const extension=Math.hypot(px-x,py-y)
      const reachLimit=Math.max(0,1-(span-1)/extension)
      const d=limb(x+(px-x)*reachLimit,y+(py-y)*reachLimit,px,py,side,span,bend)
      const flex=1-limit(extension/span)
      const thickness=(frog?8:11)+1.15*flex
      strokes[0].setAttribute('stroke-width',thickness+4.5)
      strokes[1].setAttribute('stroke-width',thickness)
      for(const stroke of strokes)stroke.setAttribute('d',d)
      const press=chest*(.09*beat+.075*tap+.04*sip)
      hand.setAttribute('transform',`translate(${px} ${py}) rotate(${rot}) scale(${side*(1+press*.5)} ${1-press})`)
    }
    if(one('spark')){
      const glint=clap?beat:hold(u,.14,.24,.32,.48)
      one('spark').setAttribute('transform',scaleAt(80,65,.87+.15*glint,.87+.15*glint))
      one('spark').style.opacity=(.12+.88*glint)*expression
    }
    if(one('dream')){
      move(one('dream'),2*sin(t),-10*u)
      one('dream').style.opacity=sin(u*Math.PI)*expression
    }
  }}
}

function companionPlayer(kind,pose,phase=personalities[kind][1],breathPhase=phase){
  let target=pose,weight=1,breathing=breathPhase,bridge=pose
  let models=[]
  let hosts=[]
  const duration=()=>tempos[pose]/personalities[kind][0]
  function draw(){
    for(const model of models)model.draw(phase,weight,breathing,bridge)
  }
  function mount(){
    models=hosts.map(host=>{
      host.innerHTML=smooth(kind,pose)
      return rig(host.querySelector('svg'))
    })
    draw()
  }
  function settle(){
    if(target!==pose){
      pose=target
      phase=pose==='complete'?.26:personalities[kind][1]
      weight=1
      mount()
    }else{
      weight=1
      draw()
    }
  }
  return {
    kind,
    get pose(){return pose},
    get phase(){return phase},
    get changing(){return target!==pose||weight<1},
    bind(nodes){
      hosts=nodes
      mount()
    },
    to(next,instant=false){
      if(weight===1)bridge=next
      target=next
      if(instant)settle()
    },
    seek(value){
      settle()
      phase=value
      breathing=value
      draw()
    },
    advance(dt){
      const leaving=pose!==target
      const airborne=pose==='complete'&&kind!=='moss'&&phase>.16&&phase<.39
      const change=leaving&&!airborne
      const speed=pose==='paused'?.82:1
      breathing=(breathing+dt*speed/(kind==='moss'?5.2:4.3))%1
      phase=(phase+dt/duration()*(change?weight:1))%1
      const release=pose==='focus'||pose==='break'?.43:.34
      weight=limit(weight+dt*(change?-1/release:1/.46))
      if(!weight&&leaving){
        pose=target
        phase=0
        mount()
      }else draw()
    }
  }
}
