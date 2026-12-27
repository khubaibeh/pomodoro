
const order=['wave','idle','focus','paused','break','complete']
const kinds={pip:'Curious tabby',moss:'Calm tree frog',luma:'Shy rabbit'}
document.querySelector('thead').innerHTML='<tr><th>Character</th>'+order.map(k=>'<th>'+poses[k]+'</th>').join('')+'</tr>'
document.querySelector('tbody').innerHTML=Object.keys(roster).map(n=>'<tr><th>'+roster[n]+'<small>'+kinds[n]+'</small></th>'+order.map(k=>'<td><button data-pet="'+n+'" data-pose="'+k+'">'+smooth(n,k)+'</button></td>').join('')+'</tr>').join('')
const modal=document.querySelector('dialog')

const models=[...document.querySelectorAll('table .smooth')].map(rig)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const scrub=modal.querySelector('input')
const playback=modal.querySelector('[data-playback]')
const slow=modal.querySelector('[data-slow]')
const stage=modal.querySelector('.stage')
const choices=modal.querySelector('.pose-list')
choices.innerHTML=order.map(p=>'<button data-next="'+p+'">'+poses[p]+'</button>').join('')
let current,previous=0,clock=0,paused=false,rate=1
const stopped=()=>document.documentElement.classList.contains('motion-off')
function drawAll(){
  for(const model of models)model.draw((clock/model.length+model.delay)%1,1,(clock/(model.kind==='moss'?5.2:4.3)+model.delay)%1)
}
function preview(){
  scrub.value=String(Math.round(current.phase*1000))
  playback.textContent=paused?'Play':'Pause'
}
function selectPose(next){
  current.to(next,reduced.matches)
  modal.querySelector('h2').textContent=roster[current.kind]+' \u00b7 '+poses[next]
  for(const choice of choices.children)choice.setAttribute('aria-pressed',String(choice.dataset.next===next))
  preview()
}
function animate(ms){
  if(!modal.open&&ms-previous<32)return requestAnimationFrame(animate)
  const dt=previous?Math.min(ms-previous,60)/1000:0
  previous=ms
  if(!document.hidden){
    if(modal.open&&current&&!paused){
      current.advance(dt*rate)
      preview()
    }else if(!modal.open&&!stopped()){
      clock+=dt
      drawAll()
    }
  }
  requestAnimationFrame(animate)
}
function pauseAll(value){
  document.documentElement.dataset.paused=String(value)
  document.querySelector('#motionToggle').textContent=value?'Play all':'Pause all'
  motion()
}
function respectMotion(){
  pauseAll(reduced.matches)
  paused=reduced.matches
  if(current&&modal.open)selectPose(choices.querySelector('[aria-pressed=true]').dataset.next)
}
reduced.addEventListener('change',respectMotion)
respectMotion()
drawAll()
document.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.id==='theme')b.textContent=document.body.classList.toggle('dark')?'Light mode':'Dark mode'
  else if(b.id==='motionToggle')pauseAll(!stopped())
  else if(b.dataset.pet){
    const model=models.find(m=>b.contains(m.svg))
    current=companionPlayer(model.kind,model.pose,(clock/model.length+model.delay)%1,(clock/(model.kind==='moss'?5.2:4.3)+model.delay)%1)
    current.bind([stage])
    paused=stopped()
    selectPose(model.pose)
    modal.showModal()
  }else if(b.dataset.next){
    if(!reduced.matches)paused=false
    selectPose(b.dataset.next)
  }else if(b===playback){
    paused=!paused
    preview()
  }else if(b===slow){
    rate=rate===1?.35:1
    slow.textContent=rate===1?'Slow motion':'Normal speed'
  }else modal.close()
}
scrub.oninput=()=>{
  paused=true
  current.seek(Number(scrub.value)/1000)
  preview()
}
requestAnimationFrame(animate)
