const frame = document.documentElement.dataset.view
const live = frame.endsWith('demo')
const phone = frame.startsWith('phone-')
const surface = /^(mini|widget|notification)/.test(frame)
const view = frame.replace(/^phone-/, '')
const key = 'companion-v2-'+frame
const minute = 60000
const today = (offset=0,h=0,m=0) => {
  const d = new Date()
  return +new Date(d.getFullYear(),d.getMonth(),d.getDate()+offset,h,m)
}
const pad = n => String(n).padStart(2,'0')
const stamp = t => pad(new Date(t).getHours())+':'+pad(new Date(t).getMinutes())
const date = t => new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'})
const longDate = t => new Date(t).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})
const duration = ms => {
  const s = Math.max(0,Math.floor(ms/1000))
  if (!s) return '0m'
  if (s<60) return s+'s'
  const h = Math.floor(s/3600), m = Math.floor(s/60)%60
  return h ? h+'h'+(m?' '+m+'m':'') : m+'m'
}
const defaults = [
  {name:'Classic',work:25,rest:5,long:15,every:4,auto:false},
  {name:'Deep work',work:50,rest:10,long:25,every:3,auto:false},
  {name:'Quick start',work:10,rest:2,long:10,every:4,auto:false}
]
const sampleTasks = () => [
  ['Edit the interview','Podcast','10:30','Trim the intro','Check the transcript','Balance the levels'],
  ['Write the show notes','Podcast','12:00','Add chapter links','Credit the guests'],
  ['Sketch the cover','Studio','15:30','Check print size'],
  ['Send the first cut','Podcast','17:00'],
  ['Collect references','Studio','09:00']
].map(([name,project,due,...steps],id)=>({id,name,project,due,steps:steps.map((text,i)=>({text,done:id===0&&i===0})),done:id===4&&!live}))
const state = {
  tasks:sampleTasks(),task:0,presets:defaults,preset:0,mode:'Pomodoro',phase:'ready',round:0,ms:0,at:null,target:0,started:null,
  log:[],ratings:{},habits:[{name:'Read for 15 minutes',days:[1,1,0,1,1,0,0]},{name:'Walk at lunch',days:[1,0,1,1,0,1,1]},{name:'Plan tomorrow',days:[0,1,1,0,1,1,0]}],
  dark:false,fast:false,quiet:true,mix:[35,0,15],blocked:[true,true,false],review:null,notice:null,paired:false,owned:false,goal:120
}
if(live) {
  try { Object.assign(state,JSON.parse(localStorage.getItem(key))) } catch {}
}
function persist() {
  if(live) try { localStorage.setItem(key,JSON.stringify(state)) } catch { document.body.dataset.storage='unavailable' }
}
let mini = frame.startsWith('mini-')
let fixed = !live
const now = () => fixed ? today(0,11,12) : Date.now()
const preset = () => state.presets[state.preset]
const task = () => state.tasks[state.task]
const isBreak = () => state.phase==='break'
const running = () => state.at != null
const timed = () => ['work','break'].includes(state.phase)
const up = () => ['Flow','Stopwatch'].includes(state.mode) && !isBreak()
const speed = () => state.fast?60:1
const elapsed = () => state.ms+(running()?Math.max(0,now()-state.at)*speed():0)
const total = () => timed()?state.target:preset().work*minute
const remaining = () => Math.max(0,total()-elapsed())
const roundNo = () => state.round%preset().every+1
const isLong = () => isBreak() && state.round>0 && state.round%preset().every===0
const nextRest = () => state.round && state.round%preset().every===0?preset().long:preset().rest
const fraction = () => up() ? elapsed()%(60*minute)/(60*minute) : Math.min(1,elapsed()/Math.max(1,total()))
const record = (id,start,ms,status,note='',stars=0,planned=0) => ({id,start,end:start+ms,ms,status,note,stars,planned})
let screen = 'timer', day = 0, picked = 0, editTask = 0, filter = 'Week', menu = '', origin = 'timer'
let editing = false, forceFull = false, formError = null, formValues = {}, agendaOpen = true, search = ''
const entry = () => state.log[picked]
const work = () => state.log.filter(item=>item.status!=='Skipped')
const sum = items => items.reduce((acc,item)=>acc+item.ms,0)
const byDay = d => work().filter(item=>item.start>=today(d)&&item.start<today(d+1))
const earned = () => sum(state.log.filter(i=>i.status==='Completed'||i.status==='Ended early'))/minute+state.tasks.filter(t=>t.done).length*5
function begin(rest=false,at=Date.now(),minutes) {
  fixed=false
  state.phase=rest?'break':'work'
  state.at=state.started=at
  state.ms=0
  state.target=(minutes ?? (rest?nextRest():preset().work))*minute
  state.notice=null
  screen='timer'
  state.review=null
}
function finish(reason) {
  const rest=isBreak()
  const hit=reason==='Completed' && !up()
  const end=hit && running()?state.at+(state.target-state.ms)/speed():now()
  const amount=hit?state.target:elapsed()
  const planned=up()?0:state.target
  state.phase='ready'
  state.at=null
  state.ms=0
  screen='timer'
  if(rest) {
    if(reason==='Completed') state.notice='break-over'
  } else {
    const row=record(state.task,state.started,amount,reason,'',0,planned)
    row.end=end
    row.mode=state.mode
    row.fast=state.fast
    state.log.unshift(row)
    if(reason==='Completed' && state.mode==='Pomodoro') state.round++
    if(reason!=='Skipped') {
      state.review=0
      screen='review'
    }
  }
  if(preset().auto && state.mode==='Pomodoro' && reason==='Completed') begin(!rest)
  persist()
}
function settle() {
  if(running()&&!up()&&remaining()===0) {finish('Completed');return true}
  return false
}
function sample(phase,seconds,minutes,paused=false) {
  state.phase=phase
  state.ms=seconds*1000
  state.target=minutes*minute
  state.at=paused?null:now()
  state.started=now()-state.ms
}
const screens = {
  demo:'timer','first-run':'timer',ready:'timer',choose:'timer',focus:'timer',controls:'timer',paused:'timer',break:'timer','long-break':'timer','break-over':'timer',modes:'timer',flow:'timer',dark:'timer',
  'review-early':'review','custom-error':'custom','new-task-error':'new-task','today-empty':'today','all-done':'today','time-log':'log',
  'edit-time':'add-time',overlap:'add-time',delete:'details','log-empty':'log',month:'week',unlocked:'room',paired:'pair',owned:'unlock'
}
const scenes = {
  'first-run':()=>{state.tasks=[];state.log=[];state.round=0;state.ratings={}},
  choose:()=>{menu='choose'},
  focus:()=>sample('work',428,25),
  controls:()=>{sample('work',428,25);menu='more'},
  paused:()=>sample('work',428,25,true),
  review:()=>{state.review=0},
  'review-early':()=>{state.review=2},
  break:()=>sample('break',76,5),
  'long-break':()=>{state.round=4;sample('break',190,15)},
  'break-over':()=>{state.round=2;state.notice='break-over'},
  modes:()=>{menu='modes'},
  flow:()=>{state.mode='Flow';sample('work',23*60+8,0)},
  dark:()=>{state.dark=true;sample('work',428,25)},
  'custom-error':()=>{formError={field:'name',text:'Give the preset a name.'};formValues={name:'',work:40,rest:10,long:20,every:4}},
  task:()=>{editTask=1},
  'new-task-error':()=>{formError={field:'name',text:'Enter a task name.'}},
  'today-empty':()=>{state.tasks=[];state.log=[]},
  'all-done':()=>{state.tasks.forEach(t=>{t.done=true;t.steps.forEach(s=>s.done=true)})},
  details:()=>{picked=0},
  'edit-time':()=>{picked=0;editing=true},
  overlap:()=>{formError={field:'start',text:'Overlaps Edit the interview, 10:00 – 10:25.'};formValues={name:'Write the show notes',start:'10:15',end:'10:45'}},
  delete:()=>{picked=0;menu='delete'},
  'log-empty':()=>{day=-4},
  week:()=>{filter='Week'},
  month:()=>{filter='Month'},
  unlocked:()=>{menu='unlocked'},
  paired:()=>{state.paired=true},
  owned:()=>{state.owned=true},
  'phone-blocked':()=>sample('work',428,25),
  'mini-focus':()=>sample('work',428,25),
  'mini-paused':()=>sample('work',428,25,true),
  'mini-break':()=>sample('break',76,5),
  'mini-done':()=>{state.review=0;screen='review'},
  widget:()=>sample('work',428,25),
  notification:()=>sample('work',428,25),
  'notification-break':()=>sample('break',76,5)
}
screen = screens[view] || (surface ? 'timer' : view)
if(phone) screen = {demo:'timer',focus:'timer',break:'timer'}[view] || view
if(!live) {
  state.log = [
    record(0,today(0,10),25*minute,'Completed','Tightened the intro and removed the false starts.',4,25*minute),
    record(4,today(0,9),42*minute,'Manual','Saved five examples.'),
    record(2,today(0,8,15),13*minute,'Ended early','',0,25*minute),
    record(1,today(-1,13),50*minute,'Completed','Checked every link.',5,50*minute),
    record(1,today(-1,15),25*minute,'Completed','',3,25*minute),
    record(2,today(-2,11),25*minute,'Completed','',4,25*minute),
    record(4,today(-3,14),75*minute,'Completed','',5,25*minute),
    record(0,today(-5,10),100*minute,'Completed','',4,50*minute),
    record(3,today(-6,16),35*minute,'Ended early','',2,50*minute),
    record(2,today(-9,10),50*minute,'Completed','',4,50*minute),
    record(0,today(-12,9),75*minute,'Completed','',5,25*minute),
    record(1,today(-15,14),25*minute,'Completed','',3,25*minute),
    record(3,today(-19,11),50*minute,'Completed','',4,50*minute),
    record(2,today(-24,10),100*minute,'Completed','',5,50*minute)
  ]
  state.round=1
  state.ratings[today()]=4
  state.ratings[today(-1)]=5
  const scene = scenes[frame] || scenes[view]
  if(scene) scene()
}
if(live && state.review!=null) screen='review'
settle()
