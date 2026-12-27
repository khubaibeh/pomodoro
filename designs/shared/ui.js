const paths = {
  timer:'M10 2h4M12 14l3-3M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z',
  tasks:'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  history:'M3 12a9 9 0 1 0 2.6-6.4L3 8.2M3 3v5.2h5.2M12 7.5V12l3 2',
  reports:'M5 20v-7M10 20V5M15 20v-10M20 20v-4M3 20h18',
  room:'M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1Z',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  sound:'M3 10v4M7 6v12M11 3v18M15 8v8M19 10v4',
  habits:'M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4',
  presets:'M5 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM15 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM5 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1ZM17 14v6M14 17h6',
  mini:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM13 12h5v4h-5Z',
  panel:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM15 4v16',
  expand:'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  back:'M19 12H5M11 18l-6-6 6-6',
  down:'M6 9l6 6 6-6',next:'M9 18l6-6-6-6',prev:'M15 18l-6-6 6-6',
  add:'M12 5v14M5 12h14',close:'M18 6 6 18M6 6l12 12',check:'M20 6 9 17l-5-5',
  play:'M8 5.1v13.8c0 .8.9 1.3 1.6.8l10.4-6.9c.6-.4.6-1.2 0-1.6L9.6 4.3C8.9 3.9 8 4.3 8 5.1Z',
  pause:'M7 4.5h2.5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1ZM14.5 4.5H17a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-2.5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z',
  stop:'M7 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z',
  skip:'M5 5l10 7-10 7ZM19 5v14',
  more:'M6 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM20 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  shield:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4',
  scan:'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10',
  phone:'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM11 18h2',
  desktop:'M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM8 20h8M12 16v4',
  pencil:'M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z',
  trash:'M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
  info:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 16v-4M12 8h.01',
  alert:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 8v4M12 16h.01',
  lock:'M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1ZM8 11V7a4 4 0 0 1 8 0v4',
  sparkle:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z',
  clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2',
  calendar:'M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM16 3v4M8 3v4M4 10h16',
  search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3',
  coffee:'M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4ZM6 2v2M10 2v2M14 2v2',
  moon:'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z',
  download:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  rain:'M7 17a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 9a4 4 0 0 1-1 7.9M8 21l1-2M12 22l1-2M16 21l1-2',
  wave:'M2 12h2l2-6 3 12 3-15 3 15 3-9 2 3h2',
  bell:'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0',
  link:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  gift:'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7ZM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7Z',
  flame:'M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5S12.5 5.5 12 3c-2.2 2-3.1 3.9-2 6 .5 1 1 1.6 1 3a2.5 2.5 0 0 1-5 0c-.6.8-1 1.9-1 3.1a7 7 0 0 0 7 6.9Z',
  apps:'M5 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM15 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM5 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1ZM15 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Z',
  video:'M15 10l5-3v10l-5-3M4 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z',
  message:'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z',
  note:'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9ZM14 3v6h6M8 13h8M8 17h5',
  target:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  lamp:'M9 2h6l3 8H6ZM12 10v8M8 22h8M10 18h4',
  book:'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5ZM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
  leaf:'M11 20A7 7 0 0 1 4 13c0-6 6-10 16-10 0 10-4 16-10 16ZM2 22c4-6 8-9 13-12'
}
const filled = new Set(['play','pause','stop'])
const svg = (id,cls='i') => filled.has(id)
  ? `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="${paths[id]}"/></svg>`
  : `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`
const esc = s => String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const attrs = o => Object.entries(o).filter(([,v])=>v!=null&&v!==false&&v!=='').map(([k,v])=>v===true?k:`${k}="${esc(v)}"`).join(' ')
const press = (id,html,cls='',extra={}) => `<button type="button" ${attrs({class:cls,'data-id':id,...extra})}>${html}</button>`
function button(id,label,o={}) {
  const cls = ['btn',o.variant,o.size,o.block&&'block',!label&&'icon',o.cls].filter(Boolean).join(' ')
  return press(id,(o.icon?svg(o.icon):'')+(label?`<span>${label}</span>`:'')+(o.trail?svg(o.trail):''),cls,{disabled:o.disabled,title:o.title,'aria-label':label?null:o.title})
}
const iconBtn = (id,icon,title,variant='ghost',size='') => button(id,'',{icon,title,variant,size})
function item(id,o) {
  const body = `<span class="item-body"><span class="item-title">${o.title}</span>${o.meta?`<span class="item-meta">${o.meta}</span>`:''}</span>`
  const html = (o.lead?`<span class="item-lead">${o.lead}</span>`:'')+body+(o.trail?`<span class="item-trail">${o.trail}</span>`:'')
  const cls = 'item'+(o.cls?' '+o.cls:'')
  return id?press(id,html,cls,o.extra||{}):`<div class="${cls}">${html}</div>`
}
const leadIcon = icon => `<span class="item-icon">${svg(icon)}</span>`
const linkRow = (id,title,o={}) => item(id,{title,meta:o.meta,lead:o.icon?leadIcon(o.icon):'',trail:(o.value?`<span>${o.value}</span>`:'')+svg('next')})
const switchRow = (id,title,on,o={}) => item(id,{title,meta:o.meta,lead:o.icon?leadIcon(o.icon):'',trail:`<span class="switch ${on?'on':''}" role="switch" aria-checked="${on}" aria-label="${esc(title)}"></span>`})
const kv = (label,value) => `<div class="kv"><span>${label}</span><b>${value}</b></div>`
const checkMark = on => `<span class="check ${on?'on':''}">${svg('check')}</span>`
const checkBtn = (id,on,label) => press(id,checkMark(on),'check-btn',{'aria-label':label,'aria-pressed':String(on)})
const badge = (text,tone='') => `<span class="badge ${tone}">${text}</span>`
const tones = {Completed:'success','Ended early':'warning',Manual:'info',Skipped:''}
const statusBadge = s => badge(s,tones[s])
const tagColor = p => ['podcast','studio','personal'].includes(String(p).toLowerCase())?`var(--tag-${p.toLowerCase()})`:'var(--tag-other)'
const tag = p => `<span class="tag" style="--tag:${tagColor(p)}">${esc(p)}</span>`
const stat = (value,label,cls='') => `<div class="stat ${cls}"><div class="stat-value">${value}</div><div class="stat-label">${label}</div></div>`
const overline = t => `<div class="overline">${t}</div>`
const notice = (text,icon='info',tone='') => `<div class="notice ${tone}">${svg(icon)}<span>${text}</span></div>`
const meter = (pct,tone='') => `<div class="meter ${tone}"><i style="width:${Math.max(0,Math.min(100,pct))}%"></i></div>`
const liveMeter = tone => `<div class="meter ${tone}" data-progress><i></i></div>`
const emptyState = o => `<div class="empty">${o.art||`<div class="empty-icon">${svg(o.icon||'info')}</div>`}<h3>${o.title}</h3><p>${o.text}</p>${o.action?`<div class="btn-row">${o.action}</div>`:''}</div>`
const sectionHead = (title,action='') => `<div class="section-head"><h3>${title}</h3>${action}</div>`
const metaLine = (...parts) => `<div class="timer-meta">${parts.filter(Boolean).join('<span class="sep"></span>')}</div>`
const preview = text => notice(text||'Preview only. Device access is off in this prototype.','lock')

const starSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.9l2.8 5.7 6.3.9-4.55 4.45 1.07 6.25L12 17.25 6.38 20.2l1.07-6.25L2.9 9.5l6.3-.9Z"/></svg>'
const ratingWords = ['Not rated','Rough','Okay','Good','Great','Excellent']
const rating = (name,value=0,size='') => `<div class="rating ${size}" role="radiogroup" aria-label="Rating" data-rating="${name}"><div class="stars">${[1,2,3,4,5].map(n=>press(name+':'+n,starSvg,'star'+(n<=value?' on':''),{role:'radio','aria-checked':String(n===value),'aria-label':n+' of 5'})).join('')}</div><span class="rating-label">${ratingWords[value||0]}</span></div>`
const starsRead = v => v?`<span class="stars read" role="img" aria-label="${v} of 5 stars">${[1,2,3,4,5].map(n=>`<span class="star ${n<=v?'on':''}">${starSvg}</span>`).join('')}</span>`:'<span class="text-3">Not rated</span>'
const average = items => {
  const rated = items.filter(i=>i.stars)
  return rated.length ? (rated.reduce((a,i)=>a+i.stars,0)/rated.length).toFixed(1) : ''
}

function field(label,name,value='',o={}) {
  const err = formError?.field===name
  const v = formValues[name] ?? value
  const input = o.area
    ? `<textarea class="input" name="${name}" rows="${o.rows||3}" placeholder="${esc(o.placeholder||'')}">${esc(v)}</textarea>`
    : `<input class="input" name="${name}" type="${o.type||'text'}" value="${esc(v)}" placeholder="${esc(o.placeholder||'')}" ${o.attrs||''}>`
  const wrapped = o.suffix?`<span class="input-wrap">${input}<span class="input-suffix">${o.suffix}</span></span>`:input
  const foot = err?`<span class="field-error">${svg('alert')}${formError.text}</span>`:o.hint?`<span class="field-hint">${o.hint}</span>`:''
  return `<label class="field ${err?'invalid':''}" data-field="${name}"><span class="field-label">${label}${o.optional?'<i>Optional</i>':''}</span>${wrapped}${foot}</label>`
}
const formWrap = (id,fields,actions) => `<form data-form="${id}" class="form" novalidate>${fields}<div class="form-actions">${actions}</div></form>`
const submitBtn = (label,variant='primary') => `<button class="btn ${variant}" type="submit"><span>${label}</span></button>`
const taskName = t => esc(t?.name||'')

const petName = () => state.pet || 'pip'
const petPose = () => screen==='review'||view==='all-done'||menu==='unlocked'?'complete':timed()&&!running()?'paused':isBreak()?'break':running()?'focus':screen==='room'||state.notice==='break-over'||view==='first-run'||view==='today-empty'?'wave':'idle'
const buddy = () => sprite(petName(),petPose())
const buddyLine = () => {
  const n = roster[petName()]
  return timed()&&!running()?n+' is waiting for you':isBreak()?n+' is taking a tea break':running()?n+' is working beside you':state.notice==='break-over'?n+' is ready for the next round':n+' is ready when you are'
}
const modes = ['Pomodoro','Flow','Countdown','Stopwatch']
const modeInfo = ['Focus and break in rounds','Count up, then take a fitting break','One timed session, no rounds','Count up until you stop']
const action = () => !timed()?'Start':running()?'Pause':'Resume'
const phaseName = () => timed()&&!running()?'Paused':isBreak()?(isLong()?'Long break':'Short break'):timed()?(up()?'Flow':'Focusing'):'Ready'
const titles = {timer:'Timer',today:'Tasks',task:'Task','new-task':'New task',habits:'Habits',presets:'Presets',custom:'New preset',review:'Session review',details:'Session','add-time':'Add time',log:'Time log',week:'Reports',projects:'Projects',room:'Room',sound:'Sound mix',protection:'Focus protection',pair:'Link a phone',settings:'Settings',unlock:'Full access',blocked:'Blocked',alarm:'Timer alerts',sync:'Link a PC'}
const parents = {review:'timer',custom:'presets',protection:'settings',pair:'settings',sync:'settings',unlock:'settings',alarm:'settings',task:'today','new-task':'today',details:'log','add-time':'log',projects:'week'}

function setupPill() {
  if(timed()) return `<div class="timer-setup"><span>${isBreak()?'Break':state.mode}</span><span class="sep"></span><span>${isBreak()?Math.round(state.target/60000)+' min':up()?'Count up':esc(preset().name)+' · '+preset().work+' min'}</span></div>`
  return `<div class="timer-setup">${press('modes',state.mode+svg('down'))}${up()?'':'<span class="sep"></span>'+press('presets',esc(preset().name)+' · '+preset().work+'/'+preset().rest+svg('down'))}</div>`
}
function timerHead() {
  const t = task()
  if(isBreak()) {
    const long = isLong()
    return `<div class="timer-head">${overline(long?'Long break':'Short break')}<h1 class="task-title">${long?'Take a proper rest':'Time to stretch'}</h1><p class="stage-note">${long?`You finished ${preset().every} rounds. Step away from the screen for a while.`:'Stand up, drink some water and rest your eyes.'}</p></div>`
  }
  if(state.notice==='break-over') return `<div class="timer-head">${overline('Break over')}<h1 class="task-title">Ready for round ${roundNo()}?</h1>${metaLine(t?'Next up: '+taskName(t):'')}</div>`
  if(!t) return `<div class="timer-head">${overline('No task yet')}${press('new-task','<span>What will you work on?</span>'+svg('add'),'task-title placeholder')}${metaLine('Add a task so each session counts toward it.')}</div>`
  const label = timed()?(running()?(up()?'In flow on':'Focusing on'):'Paused on'):'Up next'
  const heading = timed()?`<h1 class="task-title">${taskName(t)}</h1>`:press('choose',`<span>${taskName(t)}</span>`+svg('down'),'task-title',{title:'Change task'})
  const steps = t.steps.length?t.steps.filter(s=>s.done).length+' of '+t.steps.length+' steps':''
  return `<div class="timer-head">${overline(label)}${heading}${metaLine(tag(t.project),'Due '+t.due,steps)}</div>`
}
function dial() {
  const cls = ['dial',isBreak()?'rest':'',timed()&&!running()?'paused':''].filter(Boolean).join(' ')
  const label = timed()?phaseName():up()?'Count up':preset().work+' min focus'
  return `<div class="${cls}"><div class="dial-ring"></div><div><time class="dial-time" data-clock></time><span class="dial-label">${label}</span></div></div>`
}
function rounds() {
  if(state.mode!=='Pomodoro') return ''
  const every = preset().every
  const done = isBreak()?(state.round%every||(state.round?every:0)):state.round%every
  const dots = Array.from({length:Math.min(8,every)},(_,i)=>`<i class="${i<done?'past':i===done&&!isBreak()?'now':''}"></i>`).join('')
  return `<div class="rounds">${dots}<span>${isBreak()||state.notice?done+' of '+every+' rounds done':'Round '+(done+1)+' of '+every}</span></div>`
}
function controls(big='xl') {
  if(!timed()) {
    const label = state.notice==='break-over'?'Start round '+roundNo():'Start focus'
    return `<div class="controls">${state.notice==='break-over'?button('rest','+5 min break',{size:'lg'}):''}${button('play',label,{variant:'primary',size:big,icon:'play'})}</div>`
  }
  const run = running()
  const main = button('play',run?'Pause':'Resume',{variant:'primary',size:big,icon:run?'pause':'play'})
  const left = isBreak()?button('skip','Skip',{size:'lg',icon:'skip'}):button('more','More',{size:'lg',trail:'down'})
  const right = up()?button('end','Finish',{size:'lg',icon:'stop'}):button('extend','+5 min',{size:'lg'})
  return `<div class="controls">${left}${main}${right}</div>`
}

function phoneTimer() {
  return setupPill()+timerHead()+dial()+`<div class="phone-buddy">${buddy()}<span>${state.mode==='Pomodoro'&&!isBreak()&&timed()?'Round '+roundNo()+' of '+preset().every:buddyLine()}</span></div>`+controls()
}
function taskRow(t,i,o={}) {
  const meta = [tag(t.project),'Due '+t.due,t.steps.length?t.steps.filter(s=>s.done).length+'/'+t.steps.length+' steps':''].filter(Boolean).join('<span class="text-3">·</span>')
  return `<div class="item ${t.done?'done':''}"><span class="item-lead">${checkBtn('check:'+i,t.done,t.done?'Reopen task':'Complete task')}</span>${press((o.cmd||'task')+':'+i,`<span class="item-title">${taskName(t)}</span><span class="item-meta">${meta}</span>`,'grow')}${o.play===false||t.done?'':`<span class="item-trail">${iconBtn('start:'+i,'play','Focus on this task')}</span>`}</div>`
}
function emptyTasks() {
  return emptyState({art:buddy(),title:'Nothing planned yet',text:'Add what you want to get done today. Break big tasks into small steps.',action:button('new-task','Add a task',{variant:'primary',icon:'add'})})
}
function allDone() {
  return `<div class="card rest done-banner">${buddy()}<div><h3>Everything is done</h3><p>You finished every task for today. Take the rest of the day off, or plan tomorrow.</p></div>${button('new-task','Add another task',{variant:'outline',size:'sm',icon:'add'})}</div>`
}
function todayPhone() {
  const list = state.tasks, done = list.filter(t=>t.done).length
  if(!list.length) return emptyTasks()
  return `<div class="page-head"><div><div class="overline">${longDate(today())}</div><h1>${done} of ${list.length} done</h1></div>${button('new-task','Add',{variant:'primary',size:'sm',icon:'add'})}</div>${meter(done/list.length*100,'rest')}`+(done===list.length?'<div style="height:16px"></div>'+allDone():'')+`<div class="list" style="margin-top:var(--space-2)">${list.map((t,i)=>taskRow(t,i)).join('')}</div>`+`<div class="section">${linkRow('habits','Habits',{icon:'habits',value:state.habits.filter(h=>h.days[6]).length+' of '+state.habits.length})}</div>`
}
function taskDetails() {
  const t = state.tasks[editTask]
  if(!t) return emptyState({icon:'tasks',title:'No task selected',text:'Choose a task from the list to see its steps and focus time.'})
  const logs = state.log.filter(l=>l.id===t.id)
  const steps = t.steps.map((s,i)=>press('step:'+i,checkMark(s.done)+`<span>${esc(s.text)}</span>`,'step'+(s.done?' done':''))).join('')
  const primary = timed()&&state.task===t.id?button('timer','Back to timer',{variant:'primary',block:true,icon:'timer'}):t.done?'':button('start:'+t.id,'Focus on this task',{variant:'primary',block:true,icon:'play',disabled:timed()})
  return `${overline(t.done?'Done':'Task')}<h2 style="margin-top:4px">${taskName(t)}</h2>${metaLine(tag(t.project),'Due today at '+t.due)}
  <div class="stats" style="margin:var(--space-5) 0">${stat(sum(logs)?duration(sum(logs)):'0m','Focus time')}${stat(logs.length,'Sessions')}${stat(average(logs)||'–','Avg rating')}</div>
  ${sectionHead('Steps',`<span class="caption">${t.steps.filter(s=>s.done).length} of ${t.steps.length}</span>`)}<div class="steps">${steps||'<p class="caption">No steps yet.</p>'}</div>${button('add-step','Add step',{variant:'ghost',size:'sm',icon:'add',cls:'add-step'})}
  <div class="form-actions stack" style="margin-top:var(--space-6)">${primary}${button('check:'+t.id,t.done?'Reopen task':'Mark as done',{variant:'outline',block:true,icon:t.done?'':'check'})}</div>`
}
function newTaskForm() {
  return formWrap('task',field('Task','name','',{placeholder:'e.g. Draft the intro'})+field('Project','project',task()?.project||'Personal')+field('Due today','due','17:00',{placeholder:'HH:MM',hint:'24-hour time'})+field('First step','step','',{optional:true,placeholder:'The smallest next action'}),submitBtn('Add task'))
}
function habitsBody() {
  const names = ['M','T','W','T','F','S','S']
  return `<p class="page-sub" style="margin:-16px 0 var(--space-5)">Small daily routines. Check them off as you go. They never break a streak.</p>`+state.habits.map((h,i)=>{
    const on = h.days[6]
    const streak = h.days.slice().reverse().findIndex(d=>!d)
    return press('habit:'+i,checkMark(on)+`<span class="item-body"><span class="item-title">${esc(h.name)}</span><span class="item-meta">${streak<0?7:streak} day streak</span></span><span class="week-dots" aria-hidden="true">${h.days.map((d,k)=>`<i class="${d?'on':''} ${k===6?'today':''}" title="${names[k]}"></i>`).join('')}</span>`,'habit')
  }).join('')+button('add-habit','Add habit',{variant:'ghost',icon:'add',cls:'add-step'})
}

function reviewPage() {
  const it = state.log[state.review]
  if(!it) return ''
  const t = state.tasks[it.id]
  const early = it.status==='Ended early'
  const what = early?duration(it.ms)+' of '+duration(it.planned)+' planned':duration(it.ms)+' of focus'
  const actions = state.mode==='Pomodoro'?submitBtn('Save and start break')+button('close-review','Skip break',{variant:'outline'}):submitBtn('Save to log')
  return `<div class="review">${buddy()}${overline(early?'Ended early':'Session complete')}<h1>${taskName(t)}</h1>${metaLine(what,stamp(it.start)+' – '+stamp(it.end))}${rating('stars',it.stars,'lg')}${formWrap('note',field(early?'What got in the way?':'What did you get done?','note',it.note,{area:true,rows:3,optional:true,placeholder:early?'A quick note helps you plan the next one':'One line for your log'}),actions)}${it.fast?notice('Demo speed was on, so this session ran 60× faster.'):''}</div>`
}
function detailsBody() {
  const it = entry()
  if(!it) return emptyState({icon:'history',title:'No session selected',text:'Pick a session from the log.'})
  const t = state.tasks[it.id]
  return `${overline(longDate(it.start))}<h2 style="margin-top:4px">${taskName(t)}</h2><div class="timer-meta" style="margin-top:8px">${tag(t.project)}${statusBadge(it.status)}</div>
  <div style="margin-top:var(--space-5)">${kv('Start',stamp(it.start))}${kv('End',stamp(it.end))}${kv('Focus time',duration(it.ms))}${it.planned?kv('Planned',duration(it.planned)):''}</div>
  <div class="section">${sectionHead('Rating')}${rating('stars',it.stars,'md')}</div>
  <div class="section">${formWrap('note',field('Note','note',it.note,{area:true,rows:3,placeholder:'Add a note'}),submitBtn('Save note','outline'))}</div>
  <div class="btn-row" style="margin-top:var(--space-4)">${button('edit','Edit time',{variant:'ghost',size:'sm',icon:'pencil'})}<span class="spacer"></span>${button('delete','Delete',{variant:'danger-ghost',size:'sm',icon:'trash'})}</div>`
}
function timeForm() {
  const l = editing?entry():null
  const end = l?.end??(day?today(day,17):now())
  const iso = t => [new Date(t).getFullYear(),pad(new Date(t).getMonth()+1),pad(new Date(t).getDate())].join('-')
  const mins = l?Math.round(l.ms/minute):30
  return formWrap('manual',
    field('Task','name',l?state.tasks[l.id].name:'',{placeholder:'What did you work on?'})+
    field('Date','date',iso(end),{placeholder:'YYYY-MM-DD'})+
    `<div class="form-row">${field('Start','start',stamp(l?.start??end-30*minute),{placeholder:'HH:MM'})}${field('End','end',stamp(end),{placeholder:'HH:MM'})}</div>`+
    `<div class="notice">${svg('clock')}<span data-length>${duration(mins*minute)} will be added to ${l?'this entry':'the log'}. Manual time counts toward totals, not completed sessions.</span></div>`+
    field('Note','note',l?.note||'',{area:true,rows:2,optional:true}),
    submitBtn(l?'Save changes':'Add to log')+button('log','Cancel',{variant:'outline'}))
}
function dayTitle(d) {
  return d===0?'Today':d===-1?'Yesterday':new Date(today(d)).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'})
}
function logRow(l) {
  const t = state.tasks[l.id]
  return item('entry:'+state.log.indexOf(l),{title:taskName(t),meta:stamp(l.start)+' – '+stamp(l.end)+' '+statusBadge(l.status),trail:`<span style="display:flex;flex-direction:column;align-items:flex-end;gap:4px"><b>${duration(l.ms)}</b>${l.stars?starsRead(l.stars):''}</span>`})
}
function logPhone() {
  const items = byDay(day)
  const inProgress = running()&&!isBreak()&&day===0
  return `<div class="page-head"><div class="btn-row">${iconBtn('prev','prev','Previous day','outline','sm')}<h1 style="min-width:110px;text-align:center;font-size:var(--text-lg)">${dayTitle(day)}</h1>${button('next','',{icon:'next',title:'Next day',variant:'outline',size:'sm',disabled:day===0})}</div>${button('add-time','Add',{variant:'primary',size:'sm',icon:'add'})}</div>
  <div class="card sunken"><div class="stats">${stat(duration(sum(items))||'0m','Tracked')}${stat(items.filter(i=>i.status==='Completed').length,'Completed')}</div><div class="divider"></div>${rating('daily',state.ratings[today(day)],'md')}</div>
  <div class="list" style="margin-top:var(--space-3)">${inProgress?item('timer',{title:taskName(task()),meta:badge('In progress','accent')+' since '+stamp(state.started),trail:'<time class="num" data-clock></time>'}):''}${items.map(logRow).join('')}</div>${items.length||inProgress?'':emptyState({icon:'history',title:'No time on this day',text:'Sessions you finish show up here. You can also add time by hand.'})}`
}
const periods = ['Day','Week','Month']
const days = () => [1,7,30][periods.indexOf(filter)]
const totals = () => Array.from({length:days()},(_,i)=>byDay(i-days()+1))
function chart() {
  const all = totals(), amounts = all.map(sum), n = days()
  const peak = Math.max(60*minute,...amounts)
  const step = Math.ceil(peak/3/(30*minute))*30*minute
  const top = step*3
  const bars = amounts.map((ms,i)=>{
    const d = new Date(today(i-n+1))
    const label = n>7?(i%5===4||i===n-1?d.getDate():''):d.toLocaleDateString('en',{weekday:'short'})
    return `<div class="chart-bar ${i===n-1?'today':''}">${ms&&n<=7?`<b>${duration(ms)}</b>`:''}<i style="height:${ms?Math.max(3,ms/top*100):0}%"></i><em>${label}</em></div>`
  }).join('')
  const axis = [3,2,1,0].map(k=>`<span>${k?duration(step*k).replace(' 0m',''):'0'}</span>`).join('')
  return `<div class="chart"><div class="chart-axis">${axis}</div><div class="chart-plot" style="--gap:${n>7?'4px':'14px'}">${bars}</div></div>`
}
function reportStats() {
  const flat = totals().flat()
  const done = flat.filter(l=>l.status==='Completed').length
  const best = totals().map(sum).reduce((a,b)=>Math.max(a,b),0)
  return `<div class="stats">${stat(duration(sum(flat))||'0m','Focus time','hero')}${stat(done,'Sessions done')}${stat(average(flat)?average(flat)+'<small>/ 5</small>':'–','Avg rating')}${stat(days()>1?duration(best)||'0m':duration(sum(flat)/Math.max(1,flat.length))||'0m',days()>1?'Best day':'Avg session')}</div>`
}
function projectBars() {
  const all = totals().flat(), whole = Math.max(1,sum(all))
  const names = [...new Set(state.tasks.map(t=>t.project))]
  return names.map(p=>{
    const ms = sum(all.filter(i=>state.tasks[i.id].project===p))
    return `<div class="project" style="--tag:${tagColor(p)}">${tag(p)}<b>${duration(ms)||'0m'}</b>${meter(ms*100/whole)}</div>`
  }).join('')
}
const segmented = (values,active,prefix) => `<div class="segmented" role="group">${values.map((v,i)=>press(prefix+':'+i,v,'',{'aria-pressed':String(v===active)})).join('')}</div>`
function reportPhone() {
  return `${segmented(periods,filter,'period')}<div style="margin-top:var(--space-5)">${reportStats()}</div>${days()>1?chart():''}<div class="section">${sectionHead('By project')}${projectBars()}</div>${button('export','Export CSV',{variant:'outline',block:true,icon:'download'})}`
}
const unlocks = [[2,'leaf','Window plant'],[4,'book','Bookshelf'],[6,'lamp','Desk lamp'],[7,'clock','Wall clock'],[8,'sound','Record player'],[10,'sparkle','String lights']]
const roomStage = () => 1+Math.floor(Math.floor(earned())/120)
const nextUnlock = () => unlocks.find(u=>u[0]>roomStage())
const lastUnlock = () => unlocks.filter(u=>u[0]<=roomStage()).at(-1)
function nextItems() {
  const stage = roomStage(), pts = Math.floor(earned())%120
  const shown = unlocks.filter(u=>u[0]>=(lastUnlock()?.[0]??0)).slice(0,3)
  return `<div class="list unlock-list">${shown.map(([at,icon,name])=>{
    const got = at<=stage
    const meta = got?'Placed in your room':at===stage+1?`Stage ${at} · ${120-pts} points to go`:`Stage ${at}`
    return item(null,{title:name,meta,lead:leadIcon(got?icon:'lock'),cls:got?'':'locked',trail:got?badge('Owned','success'):''})
  }).join('')}</div>`
}
function roomBody(withPicker=true) {
  const n = Math.floor(earned()), stage = roomStage(), pts = n%120, next = nextUnlock()
  return `<div class="room-stage"><span class="window"></span><span class="shelf"></span><span class="plant"></span><span class="lamp ${stage>=6?'':'locked'}"></span>${buddy()}</div>
  <div class="room-progress"><div>${overline('Stage '+stage)}<h3 style="margin-top:2px">${pts} of 120 points</h3></div><span class="caption">${next?`${120-pts} to stage ${stage+1}${next[0]===stage+1?' · '+next[2]:''}`:'Room complete'}</span>${meter(pts/1.2)}</div>
  <p class="caption" style="margin-top:var(--space-3)">One point per focus minute and five per finished task. Missed days never take anything away.</p>`+
  (withPicker?`<div class="section">${sectionHead('Companion')}${petPicker()}</div><div class="section">${sectionHead('Next items')}${nextItems()}</div>`:'')
}
const petPicker = () => `<div class="pets">${Object.entries(roster).map(([id,name])=>`<button type="button" class="pet" data-id="pet:${id}" aria-pressed="${petName()===id}">${sprite(id,'idle')}${name}</button>`).join('')}</div>`
function soundBody() {
  const icons = ['rain','coffee','wave']
  return ['Rain','Café','Brown noise'].map((v,i)=>`<div class="mix">${leadIcon(icons[i])}<span class="mix-name">${v}</span><input aria-label="${v}" type="range" data-volume="${i}" value="${state.mix[i]}"><output>${state.mix[i]}%</output></div>`).join('')+`<div class="section">${switchRow('auto-sound','Play during focus only',true,{meta:'Fades out for breaks'})}</div><div style="margin-top:var(--space-4)">${preview('Audio is off in this prototype.')}</div>`
}
function protectionBody() {
  const apps = [['Social apps','apps','Instagram, TikTok, X'],['Short videos','video','YouTube Shorts, Reels'],['Messages','message','WhatsApp, Telegram']]
  return `<div class="list">${switchRow('quiet','Do Not Disturb',state.quiet,{icon:'moon',meta:'Silence notifications while you focus'})}</div><div class="section">${sectionHead('Block during focus')}<div class="list">${apps.map(([name,icon,meta],i)=>switchRow('block:'+i,name,state.blocked[i],{icon,meta})).join('')}</div></div><div class="section btn-row">${button('blocked','Preview blocked screen',{variant:'outline',icon:'shield'})}</div><div style="margin-top:var(--space-4)">${preview()}</div>`
}
function qrCode() {
  const n = 21, cells = []
  const finder = (x,y) => {
    for(const [ox,oy] of [[0,0],[14,0],[0,14]]) {
      const dx = x-ox, dy = y-oy
      if(dx>=0&&dx<7&&dy>=0&&dy<7) return dx===0||dx===6||dy===0||dy===6||(dx>=2&&dx<=4&&dy>=2&&dy<=4)?1:0
      if(dx>=-1&&dx<8&&dy>=-1&&dy<8) return 0
    }
    return null
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const f = finder(x,y)
    const on = f===null?((x*7+y*13+x*y*3)%5<2):f
    cells.push(`<i class="${on?'':'o'}"></i>`)
  }
  return `<div class="qr" aria-label="Pairing code">${cells.join('')}</div>`
}
function pairBody() {
  const other = phone?'PC':'phone'
  if(state.paired) return `<div class="card"><div class="device"><span class="device-icon">${svg(phone?'desktop':'phone')}</span><div class="item-body"><b>${phone?'Studio PC':'Pixel 8'}</b><span class="caption">Linked 2 days ago</span></div>${badge('Synced','success')}</div><div class="divider"></div>${kv('Last sync','Just now')}${kv('Sessions synced','42')}${kv('Encryption','End to end')}</div><div class="section">${notice('Sessions, tasks and your room sync over your local network. Nothing goes to a server.','shield','success')}</div><div class="section btn-row">${button('unlink','Unlink '+other,{variant:'danger-ghost',icon:'close'})}</div>`
  return `<div class="pair-grid">${qrCode()}<ol class="pair-steps"><li><span><b>Open Companion on your ${other}</b>Go to Settings, then Link a ${phone?'PC':'device'}.</span></li><li><span><b>Scan this code</b>Both devices need the same Wi-Fi network.</span></li><li><span><b>Confirm the six digits</b>They appear on both screens.</span></li></ol></div><div class="waiting"><span class="spinner"></span>Waiting for your ${other}…</div><div class="section">${preview()}</div>`
}
function unlockBody() {
  const features = ['Unlimited projects and tasks','Full history and reports','Every room stage and item','Phone and PC sync','App blocking and mini window','All future updates']
  if(state.owned) return `<div class="card rest" style="text-align:center">${`<div class="symbol success">${svg('check')}</div>`}<h2>You own Full access</h2><p style="margin-top:6px">Thank you. Everything below is yours on both devices, forever.</p></div><div class="list feature-list" style="margin-top:var(--space-5)">${features.map(f=>item(null,{title:f,lead:svg('check')})).join('')}</div><div class="section btn-row">${button('restore','Restore on another device',{variant:'outline'})}</div>`
  return `<p class="page-sub" style="margin:-16px 0 var(--space-5)">The timer, tasks and CSV export stay free. One payment unlocks the rest.</p><div class="card"><div class="price"><b>$3.99</b><span class="caption">once · no subscription</span></div><div class="list feature-list" style="margin-top:var(--space-3)">${features.map(f=>item(null,{title:f,lead:svg('check')})).join('')}</div><div style="margin-top:var(--space-5)">${button('buy','Unlock for $3.99',{variant:'primary',size:'lg',block:true})}</div></div><div style="margin-top:var(--space-4)">${preview('Purchases are off in this prototype.')}</div>`
}
function presetsBody() {
  const bar = p => `<div class="preset-bar">${Array.from({length:Math.min(4,p.every)},(_,i)=>`<i style="flex:${p.work}"></i><i class="${i===Math.min(4,p.every)-1?'l':'r'}" style="flex:${i===Math.min(4,p.every)-1?p.long:p.rest}"></i>`).join('')}</div>`
  return `<div class="preset-grid">${state.presets.map((p,i)=>press('preset:'+i,`<h4>${esc(p.name)}</h4>${bar(p)}<span class="caption">${p.work} min focus · ${p.rest} min break · long ${p.long} min every ${p.every}</span>`,'preset',{'aria-pressed':String(state.preset===i)})).join('')}${press('custom',svg('add')+'New preset','preset new')}</div>`
}
function customForm() {
  return formWrap('preset',field('Name','name','Study',{placeholder:'e.g. Study'})+`<div class="form-row">${field('Focus','work',40,{type:'number',suffix:'min'})}${field('Break','rest',10,{type:'number',suffix:'min'})}</div><div class="form-row">${field('Long break','long',20,{type:'number',suffix:'min'})}${field('Long break every','every',4,{type:'number',suffix:'rounds'})}</div>`+`<div class="list">${switchRow('auto','Start the next phase automatically',false,{meta:'Breaks and focus rounds follow each other'})}</div>`,submitBtn('Save and use')+button('presets','Cancel',{variant:'outline'}))
}
function settingsBody() {
  const group = (title,rows) => `<div class="settings-group">${overline(title)}<div class="list card">${rows}</div></div>`
  return group('General',switchRow('dark','Dark mode',state.dark,{icon:'moon'})+switchRow('fast','Demo speed 60×',state.fast,{icon:'clock',meta:'One minute takes one second'}))+
    group('Focus',linkRow('presets','Presets',{icon:'presets',value:esc(preset().name)})+linkRow('sound','Sound mix',{icon:'sound'})+linkRow('protection','Focus protection',{icon:'shield',value:state.quiet?'On':'Off'})+(phone?linkRow('alarm','Timer alerts',{icon:'bell'}):''))+
    group('Devices',linkRow(phone?'sync':'pair',phone?'Link a PC':'Link a phone',{icon:phone?'desktop':'phone',value:state.paired?'Linked':'Not linked'}))+
    group('Data',item('export',{title:'Export CSV',meta:'All sessions with start, end, rating and note',lead:leadIcon('download')})+linkRow('unlock','Full access',{icon:'sparkle',value:state.owned?'Owned':'$3.99'}))
}
function blockedBody() {
  return `<div class="symbol" style="background:#ffffff14;color:var(--on-ink)">${svg('shield')}</div><h1 style="font-size:var(--text-2xl)">Instagram is blocked</h1><p>You chose to block social apps until this session ends.</p><div class="card" style="background:#ffffff10;box-shadow:none;width:100%;margin:var(--space-4) 0;text-align:left"><div class="overline" style="color:#ffffff80">Focusing on</div><b style="font-size:var(--text-lg)">${taskName(task())}</b><div class="caption" style="color:#ffffffa0;margin-top:2px"><time data-clock></time> left</div></div>${button('timer','Back to focus',{variant:'accent',size:'lg',block:true})}<div style="height:8px"></div>${preview()}`
}
function alarmBody() {
  return `<div class="symbol">${svg('bell')}</div><h1 style="font-size:var(--text-2xl)">Get alerts on time</h1><p>Android needs permission to ring when a session ends, even with the screen locked.</p><ol class="pair-steps" style="text-align:left;margin:var(--space-5) 0;width:100%"><li><span><b>Tap Allow</b>Android opens Alarms and reminders.</span></li><li><span><b>Turn on Companion</b>Then come back here.</span></li></ol>${button('allow','Allow alarms',{variant:'primary',size:'lg',block:true})}${button('timer','Not now',{variant:'ghost',block:true})}<div style="height:8px"></div>${preview()}`
}
function syncBody() {
  return `<div class="scanner"><i></i></div><h1 style="font-size:var(--text-xl)">Scan the code on your PC</h1><p>On your PC, open Settings, then Link a phone. Both devices need the same Wi-Fi.</p>${preview()}`
}

function sheet() {
  const desktop = document.body.classList.contains('desktop')
  let head = '', body = '', foot = '', cls = 'dialog'
  if(menu==='choose') {
    head = 'Choose a task'
    const q = search.trim().toLowerCase()
    const list = state.tasks.map((t,i)=>[t,i]).filter(([t])=>!t.done&&(!q||t.name.toLowerCase().includes(q)))
    body = `<label class="input-wrap lead" style="margin-bottom:var(--space-3)">${svg('search')}<input class="input" data-search placeholder="Search tasks" value="${esc(search)}"></label><div class="list inset">${list.map(([t,i])=>item('choose:'+i,{title:taskName(t),meta:tag(t.project)+'<span class="text-3">·</span>Due '+t.due,trail:state.task===i?`<span style="color:var(--accent)">${svg('check')}</span>`:'',extra:{'aria-current':String(state.task===i)}})).join('')||'<p class="caption" style="padding:8px 10px">No matching tasks.</p>'}</div>`
    foot = button('new-task','New task',{variant:'outline',icon:'add'})
  } else if(menu==='modes') {
    head = 'Timer mode'
    body = `<div class="list inset">${modes.map((m,i)=>item('mode:'+i,{title:m,meta:modeInfo[i],lead:leadIcon(['timer','wave','clock','target'][i]),trail:state.mode===m?`<span style="color:var(--accent)">${svg('check')}</span>`:'',extra:{'aria-current':String(state.mode===m)}})).join('')}</div>`
  } else if(menu==='more') {
    head = 'Session controls'
    body = `<div class="list inset">${up()?'':item('extend',{title:'Add 5 minutes',meta:'Keep going on this task',lead:leadIcon('add')})}${state.mode==='Pomodoro'?item('skip',{title:'Skip to break',meta:'Logs the time, earns no points',lead:leadIcon('skip')}):''}${item('mini',{title:'Mini view',meta:'Keep the timer on top of other windows',lead:leadIcon('mini')})}${item('end',{title:up()?'Finish session':'End early',meta:'Save '+duration(elapsed())+' and review it',lead:leadIcon('stop')})}</div>`
  } else if(menu==='delete') {
    const it = entry(), t = state.tasks[it.id]
    cls += ' center'
    body = `<div class="symbol danger">${svg('trash')}</div><h2 style="font-size:var(--text-lg)">Delete this session?</h2><p style="margin-top:6px;font-size:var(--text-sm)">${duration(it.ms)} on ${taskName(t)} will leave your log, reports and room points. You can’t undo this.</p>`
    foot = button('close','Keep it',{variant:'outline'})+button('confirm','Delete session',{variant:'danger'})
  } else if(menu==='add-step'||menu==='add-habit') {
    head = menu==='add-step'?'Add a step':'Add a habit'
    body = formWrap(menu,field('Name','name','',{placeholder:menu==='add-step'?'The next small action':'e.g. Stretch after lunch'}),submitBtn('Add')+button('close','Cancel',{variant:'outline'}))
  } else if(menu==='unlocked') {
    cls += ' center'
    const got = lastUnlock()||unlocks[0]
    body = `${buddy()}${overline(`Stage ${got[0]} reached`)}<h2 style="margin-top:4px">New item: ${got[2]}</h2><p style="margin-top:6px;font-size:var(--text-sm)">Your focus time earned it. ${roster[petName()]} put it in the room.</p>`
    foot = button('close','Later',{variant:'outline'})+button('close','Place it',{variant:'primary',icon:'sparkle'})
  }
  if(!desktop) cls += ' sheet'
  const title = head?`<div class="dialog-head"><h2>${head}</h2>${iconBtn('close','close','Close')}</div>`:''
  return `<div class="scrim ${desktop?'':'bottom'}"><div role="dialog" aria-modal="true" aria-label="${esc(head||'Dialog')}" class="${cls}">${title}${body}${foot?`<div class="dialog-foot">${foot}</div>`:''}</div></div>`
}

function content() {
  switch(screen) {
    case 'timer':return phoneTimer()
    case 'today':return todayPhone()
    case 'task':return taskDetails()
    case 'new-task':return newTaskForm()
    case 'habits':return habitsBody()
    case 'presets':return presetsBody()
    case 'custom':return customForm()
    case 'log':return logPhone()
    case 'review':return reviewPage()
    case 'details':return detailsBody()
    case 'add-time':return timeForm()
    case 'week':return reportPhone()
    case 'projects':return projectBars()
    case 'room':return roomBody()
    case 'sound':return soundBody()
    case 'protection':return protectionBody()
    case 'blocked':return blockedBody()
    case 'alarm':return alarmBody()
    case 'pair':case 'sync':return state.paired||screen==='pair'?pairBody():syncBody()
    case 'unlock':return unlockBody()
    case 'settings':return settingsBody()
  }
  return ''
}
function surfacePage() {
  const rest = isBreak()
  if(frame.startsWith('widget')) {
    const idle = !timed()
    const done = state.tasks.filter(t=>t.done).length
    return `<div class="wall"><div class="widget ${idle?'idle':''}"><div class="widget-head">${buddy()}<div class="mini-body"><span class="overline">${idle?'Today · '+done+' of '+state.tasks.length+' done':phaseName()}</span><strong>${idle?'Next: '+taskName(task()):taskName(task())}</strong></div>${iconBtn('expand','expand','Open app')}</div><div class="widget-main">${idle?`<span class="mini-time">${duration(sum(byDay(0)))} focused today</span>`:'<time class="mini-time" data-clock></time>'}${button('play','',{icon:idle||!running()?'play':'pause',variant:'primary',title:action()})}</div>${idle?'':liveMeter(rest?'rest thin':'thin')}</div></div>`
  }
  if(frame.startsWith('notification')) {
    return `<div class="shade"><div class="notif"><div class="notif-app ${rest?'rest':''}"><i></i>Companion · now</div><div class="notif-body"><div class="item-body"><b>${rest?'Short break':'Focusing'} · <time data-clock></time> left</b><span>${rest?'Next: '+taskName(task()):taskName(task())+' · Round '+roundNo()+' of '+preset().every}</span></div></div>${liveMeter(rest?'rest':'')}<div class="notif-actions ${rest?'rest':''}">${rest?button('skip','Skip break')+button('extend','+5 min'):button('play','Pause')+button('extend','+5 min')+button('end','End')}</div></div></div>`
  }
  const done = screen==='review'
  const tone = done?'focus':rest?'rest':timed()&&running()?'focus':timed()?'paused':''
  const title = done?taskName(state.tasks[state.log[state.review]?.id]):rest?'Time to stretch':taskName(task())||'No task chosen'
  const end = done?button('expand','Rate it',{variant:'primary',size:'sm',icon:'sparkle'}):`<time class="mini-time" data-clock></time>${button('play','',{icon:running()?'pause':'play',variant:'primary',title:action()})}`
  return `<div class="mini ${tone}">${iconBtn('expand','expand','Back to full window')}${buddy()}<div class="mini-body"><span class="overline">${done?'Session complete':phaseName()}</span><strong>${title}</strong></div>${end}${done||!timed()?'':liveMeter(rest?'rest':'')}</div>`
}
function phonePage() {
  const tabs = [['timer','Timer','timer'],['today','Tasks','tasks'],['log','Log','history'],['room','Room','room']]
  const top = tabs.some(([k])=>k===screen)||screen==='review'
  const tabFor = {review:'timer',task:'today','new-task':'today',details:'log','add-time':'log',week:'log',projects:'log'}
  const current = tabFor[screen]||screen
  const tools = screen==='timer'?iconBtn('sound','sound','Sound mix')+iconBtn('settings','settings','Settings'):screen==='log'?iconBtn('week','reports','Reports'):''
  const bar = screen==='blocked'?'':top?`<header class="appbar"><h2>${titles[screen]}</h2>${tools}</header>`:`<header class="appbar sub">${iconBtn('back','back','Back')}<h2>${titles[screen]}</h2></header>`
  const style = screen==='timer'?'timer':['blocked','alarm','sync'].includes(screen)?'center':''
  const nav = tabs.some(([k])=>k===current)&&screen!=='blocked'?`<nav class="tabbar">${tabs.map(([k,label,icon])=>press(k,`<span class="pill">${svg(icon)}</span>${label}`,'tab',{'aria-current':current===k?'page':null})).join('')}</nav>`:''
  return `<div class="phone-shell ${screen==='blocked'?'blocked-screen':''}" ${menu?'inert':''}>${phone?'<div class="statusbar"><span>11:12</span><span><i></i><i></i><i></i></span></div>':''}${bar}<main class="screen ${style}">${content()}</main>${nav}</div>`
}

const compactQuery = matchMedia('(max-height:190px)')
const companionMotion = matchMedia('(prefers-reduced-motion: reduce)')
let companionFrame
let companion
function playCompanions() {
  cancelAnimationFrame(companionFrame)
  if(!companion||document.hidden||!document.querySelector('.sprite:not(.pets .sprite)'))return
  if(companionMotion.matches) {
    companion.to(petPose(),true)
    return
  }
  let last = performance.now()
  function tick(ms) {
    const dt = Math.min(64,Math.max(0,ms-last))/1000
    last = ms
    companion.advance(dt)
    companionFrame = requestAnimationFrame(tick)
  }
  companionFrame = requestAnimationFrame(tick)
}
function animateCompanions() {
  const hosts = []
  for(const node of document.querySelectorAll('.sprite')) {
    if(node.closest('.pets')) {
      node.innerHTML = smooth(node.dataset.char,'idle')
      const model = rig(node.querySelector('svg'))
      model.draw(model.delay)
    } else hosts.push(node)
  }
  if(hosts.length) {
    const name = petName()
    const pose = petPose()
    if(!companion||companion.kind!==name) companion = companionPlayer(name,pose)
    companion.bind(hosts)
    companion.to(pose,companionMotion.matches)
  }
  playCompanions()
}
companionMotion.onchange = playCompanions
document.addEventListener('visibilitychange',playCompanions)
function render() {
  const small = (surface||mini&&(screen==='timer'||screen==='review'))&&!forceFull
  document.body.className = [state.dark?'dark':'',small?'floating':'',phone?'phone':'',isBreak()?'rest':''].filter(Boolean).join(' ')
  if(small) document.body.innerHTML = surfacePage()
  else if(typeof desktopFrame!=='undefined' && desktopFrame && desktopQuery.matches) {
    document.body.classList.add('desktop')
    document.body.innerHTML = desktopPage()+(menu?sheet():'')
  } else document.body.innerHTML = phonePage()+(menu?sheet():'')
  animateCompanions()
  if(menu && live) document.querySelector('.dialog input,.dialog button:not([data-id=close])')?.focus()
  update()
}
function update() {
  const seconds = up()?Math.floor(elapsed()/1000):Math.ceil(remaining()/1000)
  const text = (seconds>=3600?Math.floor(seconds/3600)+':'+pad(Math.floor(seconds/60)%60):Math.floor(seconds/60))+':'+pad(seconds%60)
  document.querySelectorAll('[data-clock]').forEach(n=>{n.textContent=text})
  const pct = fraction()*100
  document.querySelectorAll('.dial').forEach(n=>n.style.setProperty('--gone',(up()?100-pct:pct)+'%'))
  document.querySelectorAll('[data-progress] i').forEach(n=>{n.style.width=pct+'%'})
  document.querySelectorAll('.ring').forEach(n=>n.style.setProperty('--p',(100-pct)+'%'))
}
function exportLog() {
  const cell = value => '"'+String(value).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"'
  const rows = state.log.map(l=>[state.tasks[l.id].name,new Date(l.start).toISOString(),new Date(l.end).toISOString(),l.ms,l.status,l.stars||'',l.note])
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([['Task,Start,End,DurationMs,Status,Stars,Note',...rows.map(r=>r.map(cell).join(','))].join('\r\n')],{type:'text/csv'}))
  link.download = 'focus-log.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function show() {
  formError = null
  formValues = {}
  persist()
  render()
  window.scrollTo(0,0)
}
function setRating(name,value) {
  const target = name==='daily'?state.ratings:state.log[screen==='review'?state.review:picked]
  const prop = name==='daily'?today(day):'stars'
  target[prop] = target[prop]===value?0:value
  const group = document.querySelector(`[data-rating="${name}"]`)
  const size = group.classList.contains('lg')?'lg':group.classList.contains('md')?'md':''
  group.outerHTML = rating(name,target[prop],size)
  document.querySelector(`[data-rating="${name}"] .star:nth-child(${Math.max(1,target[prop])})`)?.focus()
  persist()
}
document.onclick = e => {
  const id = e.target.closest('button')?.dataset.id
  if(!id && !e.target.matches('.scrim')) return
  if(settle()) {show();return}
  const [cmd,arg] = (id||'close').split(':')
  const i = Number(arg)
  if(cmd==='stars'||cmd==='daily') {setRating(cmd,i);return}
  if(cmd==='export') {exportLog();return}
  if(cmd==='auto'||cmd==='auto-sound') {
    const t = e.target.closest('button').querySelector('.switch')
    t.setAttribute('aria-checked',String(t.classList.toggle('on')))
    return
  }
  menu = ''
  if(['modes','choose','more','delete','add-step','add-habit'].includes(cmd)&&arg==null) {menu=cmd;search=''}
  else if(cmd==='play') {
    if(!timed()) begin()
    else if(running()) {state.ms=elapsed();state.at=null}
    else {fixed=false;state.at=now()}
  }
  else if(cmd==='extend') state.target+=5*minute
  else if(cmd==='rest') begin(true,Date.now(),5)
  else if(cmd==='end'||cmd==='skip') {
    const rest = isBreak()
    finish(cmd==='skip'?'Skipped':up()?'Completed':'Ended early')
    if(cmd==='skip'&&!rest) begin(true)
  }
  else if(cmd==='mode') state.mode=modes[i]
  else if(cmd==='preset') {state.preset=i;state.round=0;screen='timer'}
  else if(cmd==='agenda') agendaOpen=!agendaOpen
  else if(cmd==='sub') {const step=task().steps[i];step.done=!step.done}
  else if(cmd==='pet'&&Object.hasOwn(roster,arg)) state.pet=arg
  else if(cmd==='mini') mini=true
  else if(cmd==='expand') {mini=false;forceFull=true}
  else if(cmd==='back') screen=screen==='sound'&&origin!=='sound'?origin:parents[screen]||'timer'
  else if(cmd==='close-review') {
    const note = document.querySelector('textarea[name=note]')
    if(note) state.log[state.review].note=note.value.trim()
    state.review=null
    screen='timer'
  }
  else if(cmd==='task'||cmd==='current') {editTask=cmd==='task'?i:state.task;screen='task'}
  else if(cmd==='choose'||cmd==='start') {
    if(!timed()) {state.task=i;if(cmd==='start')begin()}
    screen='timer'
  }
  else if(cmd==='check') state.tasks[i].done=!state.tasks[i].done
  else if(cmd==='step') {const s=state.tasks[editTask].steps[i];s.done=!s.done}
  else if(cmd==='habit') state.habits[i].days[6]=state.habits[i].days[6]?0:1
  else if(cmd==='block') state.blocked[i]=!state.blocked[i]
  else if(cmd==='dark'||cmd==='quiet') state[cmd]=!state[cmd]
  else if(cmd==='fast') {
    if(running()) {state.ms=elapsed();state.at=now()}
    state.fast=!state.fast
  }
  else if(cmd==='entry') {picked=i;screen='details'}
  else if(cmd==='edit'||cmd==='add-time') {editing=cmd==='edit';screen='add-time'}
  else if(cmd==='confirm') {state.log.splice(picked,1);picked=0;screen='log'}
  else if(cmd==='prev') {day--;screen='log'}
  else if(cmd==='next') {day=Math.min(0,day+1);screen='log'}
  else if(cmd==='period') filter=periods[i]
  else if(cmd==='buy'||cmd==='restore') state.owned=true
  else if(cmd==='unlink') state.paired=false
  else if(cmd==='allow') screen='timer'
  else if(cmd==='close') {}
  else if(Object.hasOwn(titles,cmd)) {
    if(cmd==='sound'&&screen!=='sound') origin=screen
    screen=cmd
  }
  show()
}
document.oninput = e => {
  if(screen==='review' && e.target.name==='note') {state.log[state.review].note=e.target.value;persist()}
  if(e.target.matches('[data-search]')) {
    search = e.target.value
    const at = e.target.selectionStart
    document.querySelector('.scrim').outerHTML = sheet()
    const box = document.querySelector('[data-search]')
    box.focus()
    box.setSelectionRange(at,at)
  }
  const i = e.target.dataset.volume
  if(i!==undefined) {
    state.mix[i] = Number(e.target.value)
    e.target.parentElement.querySelector('output').textContent = e.target.value+'%'
    persist()
  }
}
function showError(form,name,text) {
  form.querySelectorAll('.field.invalid').forEach(f=>{f.classList.remove('invalid');f.querySelector('.field-error')?.remove()})
  const f = form.querySelector(`[data-field="${name}"]`)
  if(!f) return
  f.classList.add('invalid')
  f.querySelector('.field-hint')?.remove()
  f.insertAdjacentHTML('beforeend',`<span class="field-error">${svg('alert')}${text}</span>`)
  f.querySelector('input,textarea')?.focus()
}
const clockOk = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v||'')
document.onsubmit = e => {
  e.preventDefault()
  const form = e.target
  const data = Object.fromEntries(new FormData(form))
  const kind = form.dataset.form
  const fail = (name,text) => showError(form,name,text)
  if(data.name!=null&&!data.name.trim()) return fail('name',kind==='preset'?'Give the preset a name.':kind==='task'?'Enter a task name.':'Enter a name.')
  if(kind==='preset') {
    for(const k of ['work','rest','long']) if(!(+data[k]>=1&&+data[k]<=180)) return fail(k,'Use 1 to 180 minutes.')
    if(!(+data.every>=2&&+data.every<=12)) return fail('every','Use 2 to 12 rounds.')
    state.preset = state.presets.push({name:data.name.trim(),work:+data.work,rest:+data.rest,long:+data.long,every:+data.every,auto:form.querySelector('.switch').classList.contains('on')})-1
    state.round = 0
    screen = 'timer'
  } else if(kind==='note') {
    const review = screen==='review'
    state.log[review?state.review:picked].note = data.note.trim()
    state.review = null
    if(review && state.mode==='Pomodoro') begin(true)
    else screen = review?'timer':'log'
  } else if(kind==='task') {
    if(!clockOk(data.due)) return fail('due','Use 24-hour time, like 17:00.')
    editTask = state.tasks.length
    state.tasks.push({id:editTask,name:data.name.trim(),project:data.project.trim()||'Personal',due:data.due,steps:data.step?[{text:data.step,done:false}]:[],done:false})
    if(!timed()||!task()) state.task = editTask
    screen = 'today'
  } else if(kind==='add-step') state.tasks[editTask].steps.push({text:data.name.trim(),done:false})
  else if(kind==='add-habit') state.habits.push({name:data.name.trim(),days:[0,0,0,0,0,0,0]})
  else if(kind==='manual') {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) return fail('date','Use the format 2026-12-28.')
    if(!clockOk(data.start)) return fail('start','Use 24-hour time, like 09:30.')
    if(!clockOk(data.end)) return fail('end','Use 24-hour time, like 10:15.')
    const a = +new Date(data.date+'T'+data.start)
    let b = +new Date(data.date+'T'+data.end)
    if(a===b) return fail('end','End must differ from start.')
    if(b<a) {const d=new Date(b);d.setDate(d.getDate()+1);b=+d}
    if(b>now()) return fail('end','Pick a time in the past.')
    const clash = state.log.find((l,k)=>(!editing||k!==picked)&&l.start<b&&l.end>a)
    if(clash) return fail('start','Overlaps '+state.tasks[clash.id].name+', '+stamp(clash.start)+' – '+stamp(clash.end)+'.')
    if(timed()&&b>state.started) return fail('end','Overlaps the running session.')
    let id = state.tasks.findIndex(t=>t.name===data.name.trim())
    if(id===-1) {
      id = state.tasks.length
      state.tasks.push({id,name:data.name.trim(),project:'Personal',due:data.start,done:false,steps:[]})
    }
    const row = record(id,a,b-a,editing?entry().status:'Manual',data.note,editing?entry().stars:0,editing?entry().planned:0)
    if(editing) state.log[picked]=row
    else state.log.push(row)
    state.log.sort((x,y)=>y.start-x.start)
    picked = state.log.indexOf(row)
    day = Math.round((new Date(data.date+'T00:00')-today())/86400000)
    screen = 'log'
  }
  menu = ''
  show()
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu) {menu='';render();return}
  if(!live||e.target.closest('input,textarea')||menu) return
  if(e.key===' '&&screen==='timer') {e.preventDefault();document.querySelector('[data-id=play]')?.click()}
  else if(e.key==='m'&&!phone) {mini=!mini;forceFull=!mini;render()}
  else if(e.key==='n') {screen='new-task';show()}
})
compactQuery.onchange = () => {forceFull=false;render()}
render()
setInterval(()=>{if(running()&&!document.hidden){if(settle()){menu='';render()}else update()}},500)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&settle())render()})
