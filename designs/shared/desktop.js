const desktopFrame = !phone && !surface
const desktopQuery = matchMedia('(min-width:760px)')
desktopQuery.onchange = () => render()
const navGroups = [
  ['Focus',[['timer','Timer','timer',['review']],['presets','Presets','presets',['custom']],['sound','Sound mix','sound',[]]]],
  ['Plan',[['today','Tasks','tasks',['task','new-task']],['habits','Habits','habits',[]]]],
  ['Insights',[['log','Time log','history',['details','add-time']],['week','Reports','reports',['projects']]]]
]
function rail() {
  const link = ([id,label,icon,kids]) => press(id,svg(icon)+`<span>${label}</span>`+(id==='today'?`<span class="nav-count">${state.tasks.filter(t=>!t.done).length||''}</span>`:''),'nav-item',{'aria-current':id===screen||kids.includes(screen)?'page':null,title:label})
  const groups = navGroups.map(([label,items])=>`<div class="nav-label overline">${label}</div>`+items.map(link).join('')).join('')
  const liveCard = timed()&&screen!=='timer'?press('timer',`<span class="ring"></span><span>${isBreak()?'Break':taskName(task())}</span><b><time data-clock></time></b>`,'live-card'+(isBreak()?' rest':''),{title:'Back to timer'}):''
  const n = Math.floor(earned())
  const card = press('room',buddy()+`<span><b>${roster[petName()]}</b><small>Stage ${1+Math.floor(n/120)} · ${n%120} / 120</small></span>`+meter(n%120/1.2),'buddy-card',{'aria-current':screen==='room'?'page':null,title:'Room'})
  return `<aside class="rail"><div class="brand"><span class="brand-mark"></span>Companion</div>${groups}<span class="spacer"></span>${liveCard}${card}${link(['settings','Settings','settings',['pair','protection','unlock']])}</aside>`
}
function topbar() {
  const parent = parents[screen]
  const crumbs = parent?`<button type="button" data-id="${parent}">${titles[parent]}</button>${svg('next')}<b>${titles[screen]}</b>`:`<b>${titles[screen]}</b>`
  const tools = screen==='timer'?button('mini','Mini view',{variant:'ghost',size:'sm',icon:'mini'})+iconBtn('agenda','panel',agendaOpen?'Hide Today panel':'Show Today panel','ghost','sm'):''
  return `<header class="topbar">${parent?button('back','',{icon:'back',title:'Back',variant:'ghost',size:'sm',cls:'back'}):''}<nav class="crumbs" aria-label="Breadcrumb">${crumbs}</nav><span class="spacer"></span>${tools}</header>`
}
function hints() {
  return `<div class="hints"><span><kbd class="kbd">Space</kbd>${timed()&&running()?'Pause':timed()?'Resume':'Start'}</span><span><kbd class="kbd">M</kbd>Mini view</span><span><kbd class="kbd">N</kbd>New task</span></div>`
}
function deskTimer() {
  return `<section class="timer-stage">${setupPill()}${timerHead()}${dial()}${rounds()}${controls()}${isBreak()?'':hints()}</section>`
}
function agenda() {
  const t = task()
  const queue = state.tasks.map((x,i)=>[x,i]).filter(([x,i])=>i!==state.task&&!x.done).slice(0,4)
  const done = state.tasks.filter(x=>x.done).length
  const head = `<div class="section-head"><div><h2>Today</h2><div class="agenda-date">${longDate(today())}</div></div>${iconBtn('new-task','add','Add task','outline','sm')}</div>`
  if(!state.tasks.length) return `<aside class="inspector agenda">${head}${emptyState({icon:'tasks',title:'No tasks yet',text:'Plan a few things for today. You can still start a session without one.',action:button('new-task','Add a task',{variant:'outline',size:'sm',icon:'add'})})}</aside>`
  const steps = t?t.steps.map((s,i)=>press('sub:'+i,checkMark(s.done)+`<span>${esc(s.text)}</span>`,'step'+(s.done?' done':''))).join(''):''
  const current = t?`<div class="current">${overline(timed()&&!isBreak()?'Working on':'Current task')}${press('current',`<span class="item-body"><span class="item-title">${taskName(t)}</span><span class="item-meta">${tag(t.project)}<span class="text-3">·</span>Due ${t.due}</span></span>${svg('next')}`,'current-head')}${steps?`<div class="steps">${steps}</div>`:''}</div>`:''
  const list = queue.map(([x,i])=>taskRow(x,i,{play:false,cmd:timed()?'task':'choose'})).join('')
  return `<aside class="inspector agenda">${head}<div class="stats">${stat(duration(sum(byDay(0)))||'0m','Focused')}${stat(byDay(0).filter(l=>l.status==='Completed').length,'Sessions')}${stat(done+'/'+state.tasks.length,'Tasks')}</div>${current}<div class="section">${sectionHead('Up next',button('today','All tasks',{variant:'link',trail:'next'}))}<div class="list">${list||'<p class="caption">Nothing else planned today.</p>'}</div></div></aside>`
}
function deskToday() {
  const list = state.tasks, done = list.filter(t=>t.done).length
  const rows = list.map((t,i)=>{
    const steps = t.steps.length?`<span class="caption">${t.steps.filter(s=>s.done).length} of ${t.steps.length} steps</span>`:''
    const spent = sum(state.log.filter(l=>l.id===i))
    const current = editTask===i&&screen!=='new-task'
    return `<div class="trow ${t.done?'done':''}" ${current?'aria-current="true"':''}>${checkBtn('check:'+i,t.done,t.done?'Reopen task':'Complete task')}${press('task:'+i,`<span class="item-title">${taskName(t)}</span>${steps}`,'grow')}${tag(t.project)}<span>${t.due}</span><span class="end">${spent?duration(spent):'–'}</span><span class="end">${t.done?'':button('start:'+i,'',{icon:'play',title:'Focus on this task',variant:'ghost',size:'sm',cls:'row-action',disabled:timed()})}</span></div>`
  }).join('')
  const habits = state.habits.map((h,i)=>press('habit:'+i,checkMark(h.days[6])+`<span>${esc(h.name)}</span>`,'step'+(h.days[6]?' done':''))).join('')
  const table = list.length?`${done===list.length?allDone():''}<div class="table" style="--cols:28px minmax(0,1fr) 92px 48px 56px 28px"><div class="thead"><span></span><span>Task</span><span>Project</span><span>Due</span><span class="end">Focus</span><span></span></div>${rows}</div><div class="section">${sectionHead('Habits',button('habits','Manage',{variant:'link',trail:'next'}))}<div class="steps">${habits}</div></div>`:emptyTasks()
  const head = `<div class="page-head"><div><h1>Today</h1><div class="page-sub">${longDate(today())}${list.length?' · '+done+' of '+list.length+' done':''}</div></div>${button('new-task','Add task',{variant:'primary',icon:'add'})}</div>`
  const side = screen==='new-task'?`<h2>New task</h2><p class="caption" style="margin:4px 0 var(--space-5)">It joins today’s list and becomes the current task if no session is running.</p>${newTaskForm()}`:taskDetails()
  return `<section class="page">${head}${list.length?meter(done/list.length*100,'rest')+'<div style="height:16px"></div>':''}${table}</section><aside class="inspector">${side}</aside>`
}
function timeline(items) {
  const inProgress = running()&&!isBreak()&&day===0
  const all = items.concat(inProgress?[{start:state.started,end:now(),ms:now()-state.started,status:'live'}]:[])
  const from = Math.min(8,...all.map(l=>new Date(l.start).getHours()))
  const to = Math.max(20,...all.map(l=>new Date(l.end).getHours()+1))
  const base = today(day,from), span = (to-from)*60*minute
  const blocks = all.map(l=>`<i class="${l.status==='live'?'live':l.status.split(' ')[0]}" style="left:${(l.start-base)/span*100}%;width:${l.ms/span*100}%" title="${stamp(l.start)} – ${stamp(l.end)}"></i>`).join('')
  const marks = []
  for(let h=from;h<=to;h+=2) marks.push(`<span>${pad(h)}:00</span>`)
  return `<div class="timeline" aria-hidden="true"><div class="timeline-track">${blocks}</div><div class="timeline-axis">${marks.join('')}</div></div>`
}
function daySummary(items) {
  const manual = sum(items.filter(i=>i.status==='Manual'))
  return `<h2>${day===0?'Today':dayTitle(day)}</h2><div class="caption">${longDate(today(day))}</div>
  <div class="stat hero" style="margin:var(--space-5) 0 var(--space-4)"><div class="stat-value">${duration(sum(items))||'0m'}</div><div class="stat-label">Tracked time</div></div>
  <div class="stats">${stat(items.filter(i=>i.status==='Completed').length,'Completed')}${stat(manual?duration(manual):'0m','Manual')}${stat(average(items)||'–','Avg rating')}</div>
  <div class="section">${sectionHead('How did the day go?')}${rating('daily',state.ratings[today(day)],'md')}<p class="caption" style="margin-top:6px">Rate the whole day apart from single sessions.</p></div>
  <div class="section">${button('week','Open reports',{variant:'outline',block:true,icon:'reports'})}</div>`
}
function deskLog() {
  const items = byDay(day)
  const inProgress = running()&&!isBreak()&&day===0
  const row = l => {
    const t = state.tasks[l.id]
    return press('entry:'+state.log.indexOf(l),`<span class="grow"><span class="item-title">${taskName(t)}</span><span class="item-meta">${tag(t.project)}<span>${stamp(l.start)} – ${stamp(l.end)}</span></span></span><span>${statusBadge(l.status)}</span><span>${starsRead(l.stars)}</span><b class="end">${duration(l.ms)}</b>`,'trow',{'aria-current':screen==='details'||screen==='add-time'&&editing?String(entry()===l):null})
  }
  const liveRow = inProgress?press('timer',`<span class="grow"><span class="item-title">${taskName(task())}</span><span class="item-meta">${tag(task().project)}<span>${stamp(state.started)} – now</span></span></span><span>${badge('In progress','accent')}</span><span></span><b class="end"><time data-clock></time></b>`,'trow live'):''
  const head = `<div class="page-head"><div class="btn-row">${iconBtn('prev','prev','Previous day','outline','sm')}<div style="min-width:150px;text-align:center"><h1 style="font-size:var(--text-xl)">${dayTitle(day)}</h1></div>${button('next','',{icon:'next',title:'Next day',variant:'outline',size:'sm',disabled:day===0})}</div>${button('add-time','Add time',{variant:'primary',icon:'add'})}</div>`
  const table = items.length||inProgress?`${timeline(items)}<div class="table" style="--cols:minmax(0,1fr) 104px 76px 52px"><div class="thead"><span>Task</span><span>Status</span><span>Rating</span><span class="end">Total</span></div>${liveRow}${items.map(row).join('')}</div>`:`<div class="card sunken" style="margin-top:var(--space-4)">${emptyState({icon:'history',title:'No time on this day',text:'Sessions you finish show up here. Forgot to start the timer? Add the time by hand.',action:button('add-time','Add time',{variant:'outline',icon:'add'})})}</div>`
  const side = screen==='details'?detailsBody():screen==='add-time'?`<h2>${editing?'Edit time':'Add time'}</h2><p class="caption" style="margin:4px 0 var(--space-5)">${editing?'Change when this session happened.':'Log work you did away from the timer.'}</p>${timeForm()}`:daySummary(items)
  return `<section class="page">${head}${table}</section><aside class="inspector">${side}</aside>`
}
function deskReports() {
  const label = days()===1?'Today':'Last '+days()+' days'
  const flat = totals().flat()
  const counts = [5,4,3,2,1].map(n=>[n,flat.filter(l=>l.stars===n).length])
  const most = Math.max(1,...counts.map(c=>c[1]))
  const dist = counts.map(([n,c])=>`<div class="kv"><span style="display:flex;align-items:center;gap:6px;min-width:44px">${n}<span class="star on" style="--size:12px;width:auto;height:auto">${starSvg}</span></span><span style="flex:1;margin:0 12px">${meter(c/most*100)}</span><b>${c}</b></div>`).join('')
  const head = `<div class="page-head"><div><h1>Reports</h1><div class="page-sub">${label}</div></div><div class="btn-row">${segmented(periods,filter,'period')}${button('export','Export',{variant:'outline',icon:'download'})}</div></div>`
  const body = `<div class="card">${reportStats()}${days()>1?chart():`<div style="margin-top:var(--space-5)">${timeline(byDay(0))}</div>`}</div>`
  return `<section class="page">${head}${body}<div class="section">${sectionHead('Recent sessions',button('log','Time log',{variant:'link',trail:'next'}))}<div class="list">${flat.slice(0,2).map(logRow).join('')||'<p class="caption">No sessions in this period.</p>'}</div></div></section><aside class="inspector"><h2>By project</h2><div class="caption">${label}</div><div style="margin-top:var(--space-3)">${projectBars()}</div>${button('projects','All sessions by project',{variant:'link',trail:'next'})}<div class="section">${sectionHead('Ratings')}${dist}</div></aside>`
}
function deskProjects() {
  const all = totals().flat()
  const names = [...new Set(state.tasks.map(t=>t.project))]
  return `<section class="page narrow"><div><div class="page-head"><div><h1>Projects</h1><div class="page-sub">${days()===1?'Today':'Last '+days()+' days'} · ${duration(sum(all))||'0m'} in total</div></div>${segmented(periods,filter,'period')}</div>${names.map(p=>{
    const items = all.filter(l=>state.tasks[l.id].project===p)
    return `<div class="section">${sectionHead(tag(p),`<b>${duration(sum(items))||'0m'}</b>`)}<div class="list">${items.map(logRow).join('')||'<p class="caption">No sessions.</p>'}</div></div>`
  }).join('')}</div></section>`
}
const narrowPage = (title,sub,body) => `<section class="page narrow"><div><div class="page-head"><div><h1>${title}</h1>${sub?`<div class="page-sub">${sub}</div>`:''}</div></div>${body}</div></section>`
function desktopPage() {
  let body
  if(screen==='timer') body = deskTimer()+(agendaOpen?agenda():'')
  else if(screen==='review') body = `<section class="page center">${reviewPage()}</section>`
  else if(['today','task','new-task'].includes(screen)) body = deskToday()
  else if(['log','details','add-time'].includes(screen)) body = deskLog()
  else if(screen==='week') body = deskReports()
  else if(screen==='projects') body = deskProjects()
  else if(screen==='room') body = `<section class="page"><div class="page-head"><div><h1>Room</h1><div class="page-sub">${roster[petName()]} grows the room from your real focus time.</div></div></div>${roomBody(false)}</section><aside class="inspector"><h2>Companion</h2><div class="caption" style="margin-bottom:var(--space-4)">Pick who works beside you.</div>${petPicker()}<div class="section">${sectionHead('Next items')}${nextItems()}</div></aside>`
  else if(screen==='settings') body = narrowPage('Settings','',settingsBody())
  else if(screen==='presets') body = narrowPage('Presets','Choose how long you focus and rest.',presetsBody())
  else if(screen==='custom') body = narrowPage('New preset','Set your own focus and break lengths.',customForm())
  else if(screen==='habits') body = narrowPage('Habits','',habitsBody())
  else if(screen==='sound') body = narrowPage('Sound mix','Blend background sounds for '+esc(preset().name)+' sessions.',soundBody())
  else if(screen==='protection') body = narrowPage('Focus protection','Keep distractions away while a session runs.',protectionBody())
  else if(screen==='pair') body = narrowPage(state.paired?'Phone linked':'Link a phone',state.paired?'Your phone and PC share sessions, tasks and the room.':'Sync sessions, tasks and your room between phone and PC.',pairBody())
  else if(screen==='unlock') body = narrowPage('Full access','',unlockBody())
  else body = narrowPage(titles[screen]||'','',content())
  return `<div class="app" ${menu?'inert':''}>${rail()}<div class="main">${topbar()}<div class="panes">${body}</div></div></div>`
}
