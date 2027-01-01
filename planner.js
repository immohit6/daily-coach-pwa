(() => {
"use strict";
const KEY = "evolution.plan.v1";
const byId = id => document.getElementById(id);
const content = byId("planner-content");
const tabs = [...document.querySelectorAll("[data-tab]")];
const categories = ["Health & fitness", "Financial freedom", "Marriage & family"];
const blankGoal = () => ({title:"",outcome:"",deadline:"",done:false});
const blankMilestone = () => ({title:"",deadline:"",done:false});
const blankTask = () => ({title:"",goal:"",done:false});
let data = {months:{},days:{}};
let storageBlocked = false;
try {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    const saved = JSON.parse(raw);
    if (!saved || typeof saved.months !== "object" || !saved.months || typeof saved.days !== "object" || !saved.days) throw new Error("Invalid saved plan");
    data = saved;
  }
} catch {
  storageBlocked = true;
  byId("plan-notice").textContent = "Saved plans could not be loaded. Your existing data will not be overwritten.";
}
function save() {
  if (storageBlocked) return;
  try { localStorage.setItem(KEY, JSON.stringify(data)); byId("plan-notice").textContent = ""; }
  catch { byId("plan-notice").textContent = "Storage is unavailable. Your changes might not be saved."; }
}
const pad = n => String(n).padStart(2,"0");
const dateKey = d => d.getFullYear() + "-" + pad(d.getMonth()+1) + "-" + pad(d.getDate());
const monthKey = d => dateKey(d).slice(0,7);
const fromKey = key => { const [y,m,d] = key.split("-").map(Number); return new Date(y,m-1,d); };
const localToday = () => fromKey(dateKey(new Date()));
const addDays = (d,n) => new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const firstOfMonth = d => new Date(d.getFullYear(),d.getMonth(),1);
const lastOfMonth = d => new Date(d.getFullYear(),d.getMonth()+1,0);
const fmt = (d,options) => d.toLocaleDateString("en-AU",options);
function weekRange(d) {
  const monday = addDays(d,-((d.getDay()+6)%7)), sunday = addDays(monday,6);
  return {start: monday < firstOfMonth(d) ? firstOfMonth(d) : monday, end: sunday > lastOfMonth(d) ? lastOfMonth(d) : sunday};
}
function monthData(d) {
  const key = monthKey(d);
  if (!data.months[key]) data.months[key] = {goals:Array.from({length:3},blankGoal),weeks:{},review:""};
  return data.months[key];
}
function weekData(d) {
  const m = monthData(d), key = dateKey(weekRange(d).start);
  if (!m.weeks[key]) m.weeks[key] = {milestones:Array.from({length:m.goals.length},blankMilestone),review:""};
  const week = m.weeks[key];
  while (week.milestones.length < m.goals.length) week.milestones.push(blankMilestone());
  return week;
}
const DAY_MODES = {work:{label:"Workday",minutes:45},off:{label:"Day off",minutes:180},rest:{label:"Rest day",minutes:15}};
function dayData(d) {
  const key = dateKey(d);
  if (!data.days[key]) data.days[key] = {tasks:Array.from({length:3},blankTask),review:""};
  const day=data.days[key];
  if(!Object.hasOwn(DAY_MODES,day.mode))day.mode="work";
  if(!Number.isInteger(day.focusBudget)||day.focusBudget<0||day.focusBudget>720)day.focusBudget=DAY_MODES[day.mode].minutes;
  return day;
}
function validDate(key) {
  return typeof key==="string" && /^\d{4}-\d{2}-\d{2}$/.test(key) && dateKey(fromKey(key))===key;
}
function dueDate(goal,milestone,d) {
  const goalDue=validDate(goal.deadline)?goal.deadline:dateKey(lastOfMonth(d));
  const weeklyDue=validDate(milestone?.deadline)?milestone.deadline:dateKey(weekRange(d).end);
  return milestone?.title.trim()?(goalDue<weeklyDue?goalDue:weeklyDue):goalDue;
}
function dueLabel(due,reference) {
  const ref=dateKey(reference);
  return due<ref?"Overdue · "+fmt(fromKey(due),{day:"numeric",month:"short"}):due===ref?"Due today":"Due "+fmt(fromKey(due),{day:"numeric",month:"short"});
}
function suggest(m,w,d,day) {
  const limit=d.focusBudget===0?0:d.mode==="rest"||d.focusBudget<=30?1:d.mode==="work"||d.focusBudget<=90?2:3;
  const free=d.tasks.filter(t=>!t.title.trim()).length;
  const remaining=Math.max(0,limit-(d.tasks.length-free));
  return m.goals.flatMap((g,i)=>{
    const x=w.milestones[i];
    if(!g.title.trim()||g.done||(x?.done&&x.title.trim()))return [];
    const hasMilestone=!!x?.title.trim();
    const title=hasMilestone?x.title.trim():"Plan a next step for "+g.title.trim();
    if(d.tasks.some(t=>t.title.trim()&&(t.goal===String(i)||t.title.trim().toLowerCase()===title.toLowerCase())))return [];
    return [{title:title.slice(0,220),goal:String(i),goalTitle:g.title,due:dueDate(g,x,day),hasMilestone}];
  }).sort((a,b)=>a.due.localeCompare(b.due)||Number(b.hasMilestone)-Number(a.hasMilestone)||Number(a.goal)-Number(b.goal)).slice(0,Math.min(remaining,free));
}
function el(tag,cls,text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function labelFor(text,id) {
  const n = el("label","field",text); n.htmlFor=id; return n;
}
function field(parent,{id,label,value,placeholder,area=false,onInput}) {
  parent.append(labelFor(label,id));
  const n = el(area?"textarea":"input","field-input");
  if (!area) n.type="text";
  else n.rows=2;
  n.id=id; n.value=value||""; n.placeholder=placeholder||""; n.maxLength=area?1500:220;
  n.addEventListener("input",()=>{onInput(n.value);save();});
  parent.append(n); return n;
}
function deadlineField(parent,{id,label,obj,start,end}) {
  parent.append(labelFor(label,id));
  const n=el("input","field-input");n.type="date";n.id=id;
  n.min=dateKey(start);n.max=dateKey(end);n.value=validDate(obj.deadline)?obj.deadline:"";
  n.addEventListener("change",()=>{
    if(n.value!==""&&(!validDate(n.value)||n.value<n.min||n.value>n.max)){n.value=obj.deadline||"";return;}
    obj.deadline=n.value;save();
  });
  parent.append(n);return n;
}
function action(parent,label,fn,primary=false) {
  const b=el("button","evo-btn"+(primary?" primary":""),label); b.type="button"; b.addEventListener("click",fn); parent.append(b); return b;
}
function check(label,value,disabled,onChange) {
  const row=el("label","checkline"), input=el("input"); input.type="checkbox"; input.checked=!!value; input.disabled=!!disabled;
  input.addEventListener("change",()=>{onChange(input.checked);save();});
  row.append(input,el("span","",label)); return {row,input};
}
function card(title) {
  const c=el("section","evo-card"); if(title)c.append(el("h3","",title));content.append(c);return c;
}
function summary() {
  const c=el("section","evo-summary"); const h=el("h3",""), count=el("p","large"), detail=el("p","");
  c.append(h,count,detail);content.append(c);
  return {h,count,detail};
}
function review(label,placeholder,obj,id) {
  const c=card();
  field(c,{id,label,value:obj.review,placeholder,area:true,onInput:v=>obj.review=v});
}
let selected=localToday(), currentTab="calendar";
function show(tab) {
  currentTab = tab;
  tabs.forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===tab)));
  byId("planner-panel").hidden=tab==="calendar";
  byId("calendar-panel").hidden=tab!=="calendar";
  if(tab!=="calendar") render();
}
tabs.forEach(b=>b.addEventListener("click",()=>show(b.dataset.tab)));
function move(n) {
  if(currentTab==="today") selected=addDays(selected,n);
  else if(currentTab==="week"){const range=weekRange(selected);selected=addDays(n<0?range.start:range.end,n);}
  else if(currentTab==="month") selected=new Date(selected.getFullYear(),selected.getMonth()+n,1);
  render();
}
byId("period-prev").addEventListener("click",()=>move(-1));
byId("period-next").addEventListener("click",()=>move(1));
byId("period-now").addEventListener("click",()=>{selected=localToday();render();});
function render() {
  content.replaceChildren();
  byId("period-bar").hidden=currentTab==="focus";
  if(currentTab==="focus"){renderFocusTimer();return;}
  const title=byId("period-title"), sub=byId("period-subtitle");
  if(currentTab==="today") {
    title.textContent=fmt(selected,{weekday:"long",day:"numeric",month:"short"});
    sub.textContent=fmt(selected,{month:"long",year:"numeric"});
    renderDay();
  } else if(currentTab==="week") {
    const r=weekRange(selected);
    title.textContent=fmt(r.start,{day:"numeric",month:"short"})+" – "+fmt(r.end,{day:"numeric",month:"short"});
    sub.textContent=fmt(selected,{month:"long",year:"numeric"})+" · Weekly milestones";
    renderWeek();
  } else {
    title.textContent=fmt(selected,{month:"long",year:"numeric"});
    sub.textContent="Set measurable monthly outcomes.";
    renderMonth();
  }
}
function renderMonth() {
  const m=monthData(selected);
  const addGoal=action(content,"+ Add more goals",()=>{
    const index=m.goals.length;
    m.goals.push(blankGoal());
    save();
    render();
    byId("goal-title-"+index)?.focus();
  },true);
  addGoal.classList.add("add-goal");
  const s=summary();
  s.h.textContent="Monthly goals";
  function refresh(){
    const goals=m.goals.filter(g=>g.title.trim()), achieved=goals.filter(g=>g.done).length;
    const milestones=Object.values(m.weeks).flatMap(w=>w.milestones.filter((x,i)=>m.goals[i].title.trim()&&x.title.trim()));
    s.count.textContent=achieved+" / "+goals.length+" achieved";
    s.detail.textContent=goals.length?milestones.filter(x=>x.done).length+" of "+milestones.length+" weekly milestones completed.":"Start with the outcomes you want by the end of this month.";
  }
  m.goals.forEach((g,i)=>{
    const c=card(), top=el("div","goal-top");
    const done=check("Achieved",g.done,!g.title.trim(),v=>{g.done=v;refresh();});
    top.append(el("h3","","Goal "+(i+1)),done.row);c.append(top);
    field(c,{id:"goal-title-"+i,label:"Goal",value:g.title,placeholder:categories[i]||"Enter your goal",onInput:v=>{g.title=v;if(!v.trim()){g.done=false;done.input.checked=false;}done.input.disabled=!v.trim();refresh();}});
    field(c,{id:"goal-outcome-"+i,label:"How will I know it’s done?",value:g.outcome,placeholder:"Define a measurable result",onInput:v=>g.outcome=v});
    deadlineField(c,{id:"goal-deadline-"+i,label:"Target date (optional; month end by default)",obj:g,start:firstOfMonth(selected),end:lastOfMonth(selected)});
  });
  const controls=el("div","evo-card");
  controls.append(el("p","muted","Next, decide what you can realistically achieve this week for each goal."));
  const btn=action(controls,"Plan this week",()=>show("week"),true);btn.style.marginTop="12px";content.append(controls);
  review("End-of-month review (optional)","What worked? What will you change next month?",m,"month-review");
  refresh();
}
function renderWeek() {
  const m=monthData(selected), w=weekData(selected), s=summary();
  let updatePerformance=()=>{};
  s.h.textContent="Weekly progress";
  function refresh(){
    const milestones=w.milestones.filter((x,i)=>m.goals[i].title.trim()&&x.title.trim());
    const n=milestones.filter(x=>x.done).length;
    s.count.textContent=n+" / "+milestones.length+" complete";
    const next=w.milestones.map((x,i)=>({x,g:m.goals[i]})).filter(({x,g})=>g?.title.trim()&&x.title.trim()&&!x.done).sort((a,b)=>dueDate(a.g,a.x,selected).localeCompare(dueDate(b.g,b.x,selected)))[0]?.x;
    s.detail.textContent=next?"Next: "+next.title:milestones.length?"All planned milestones checked off. Review before moving forward.":"Choose one concrete result for each active monthly goal.";
    updatePerformance();
  }
  updatePerformance=renderWeekPerformance(m,w);
  if(!m.goals.some(g=>g.title.trim())) {
    const c=card("Set your monthly goals first");
    c.append(el("p","muted","Your weekly milestones will be linked to your monthly goals."));
    const b=action(c,"Set monthly goals",()=>show("month"),true);b.style.marginTop="12px";
  }
  m.goals.forEach((g,i)=>{
    if(!g.title.trim()) return;
    const x=w.milestones[i], c=card(), top=el("div","goal-top");
    const done=check("Done",x.done,!x.title.trim(),v=>{x.done=v;refresh();});
    top.append(el("h3","",g.title),done.row);c.append(top);
    if(g.outcome.trim())c.append(el("p","muted","Monthly result: "+g.outcome));
    field(c,{id:"milestone-"+i,label:"This week's outcome",value:x.title,placeholder:"What can I finish this week?",onInput:v=>{x.title=v;if(!v.trim()){x.done=false;done.input.checked=false;}done.input.disabled=!v.trim();refresh();}});
    const range=weekRange(selected);
    const dateInput=deadlineField(c,{id:"milestone-deadline-"+i,label:"Due date (optional; week end by default)",obj:x,start:range.start,end:range.end});
    dateInput.addEventListener("change",refresh);
  });
  review("Weekly review (optional)","What was completed? What needs to change?",w,"week-review");
  refresh();
}
function renderWeekPerformance(m,w) {
  const range=weekRange(selected), days=[];
  for(let day=range.start;day<=range.end;day=addDays(day,1)) {
    const entry=data.days[dateKey(day)];if(entry)days.push(entry);
  }
  const tasks=days.flatMap(d=>d.tasks).filter(t=>t.title.trim());
  const focus=days.reduce((n,d)=>n+(Number.isFinite(d.focusMinutes)?d.focusMinutes:0),0);
  const sessions=days.reduce((n,d)=>n+(Number.isFinite(d.focusSessions)?d.focusSessions:0),0);
  const logged=days.filter(d=>d.tasks.some(t=>t.title.trim())||(d.review||"").trim()||d.focusSessions>0).length;
  const c=card("Weekly performance");
  const metrics=el("div","evo-metrics");
  const stat=(value,label)=>{const b=el("div","evo-stat");b.append(el("strong","",value),el("span","",label));metrics.append(b);};
  stat(tasks.filter(t=>t.done).length+"/"+tasks.length,"Daily priorities");
  stat(String(logged),"Days logged");
  stat(focus+" min",sessions+" focus session"+(sessions===1?"":"s"));
  c.append(metrics);
  const note=el("p","evo-hint");c.append(note);
  const update=()=>{
    const today=dateKey(localToday());
    const missed=w.milestones.filter((x,i)=>m.goals[i]?.title.trim()&&!m.goals[i].done&&x.title.trim()&&!x.done&&dueDate(m.goals[i],x,selected)<today).length;
    const unfinished=tasks.filter(t=>!t.done).length;
    note.textContent=missed?missed+" overdue milestone"+(missed===1?"":"s")+". Decide what to finish or revise first.":unfinished?unfinished+" daily priorit"+(unfinished===1?"y remains":"ies remain")+" incomplete. Review what is still important.":tasks.length?"All recorded daily priorities completed. Review your outcomes before planning ahead.":"Log daily actions to see your weekly progress.";
  };
  update();
  return update;
}

const TIMER_PRESETS=[15,25,50,90];
const SHORTCUT_NAME="Evolution Focus Timer";
const newTimer=(minutes=25)=>({minutes,status:"idle",remainingMs:minutes*60000,endAt:0,sessionDate:"",nativeRequested:false});
let timer=data.focusTimer;
if(!timer||!TIMER_PRESETS.includes(timer.minutes)||!["idle","running","paused","complete"].includes(timer.status)||!Number.isFinite(timer.remainingMs)||timer.remainingMs<0||timer.remainingMs>timer.minutes*60000||!Number.isFinite(timer.endAt)||(timer.status!=="idle"&&!validDate(timer.sessionDate))||(timer.status==="running"&&timer.endAt<=0))timer=newTimer();
function saveTimer(){data.focusTimer=timer;save();}
function currentRemaining(){
  return timer.status==="running"?Math.max(0,timer.endAt-Date.now()):Math.max(0,timer.remainingMs);
}
function timerText(){
  const seconds=Math.ceil(currentRemaining()/1000);
  return pad(Math.floor(seconds/60))+":"+pad(seconds%60);
}
const notificationSettings = () => typeof Notification !== "undefined" ? Notification.permission : "unsupported";
let notificationHint="";
function updateAlertUI(){
  const note=byId("focus-alert-note"),enable=byId("focus-alert-enable");
  const perm=notificationSettings();
  if(enable){
    enable.hidden=perm==="granted"||perm==="unsupported";
    enable.disabled=perm==="denied";
    enable.textContent=perm==="denied"?"Notifications blocked":"Enable finish notifications";
  }
  if(note)note.textContent=notificationHint||(perm==="granted"?"Finish notifications are enabled while Evolution is active.":perm==="denied"?"Allow Evolution notifications in your device settings.":perm==="unsupported"?"Install Evolution on your iPhone Home Screen to enable notifications.":"Allow notifications to receive a finish alert while Evolution is active.");
}
async function enableFinishAlert(){
  try{
    if(notificationSettings()==="default"){
      const permission=await Notification.requestPermission();
      notificationHint=permission==="granted"?"Finish notifications enabled.":"Notification permission was not granted.";
    }
  }catch{notificationHint="Could not enable notifications. Check your device settings.";}
  updateAlertUI();
}
async function showFinishAlert(minutes,endAt){
  if(notificationSettings()!=="granted"||!navigator.serviceWorker)return;
  try{
    const reg=await navigator.serviceWorker.getRegistration();
    if(!reg||!reg.active)throw Error("App service worker is not ready.");
    await reg.showNotification("Evolution 2.0 · Focus complete",{
      body:minutes+" minutes done. Take a short break — you've earned it.",
      icon:"./momentum-192.png",tag:"evolution-focus-"+endAt,data:{tab:"focus"}
    });
  }catch{notificationHint="Timer complete, but the notification could not be shown. Check your device settings.";updateAlertUI();}
}
function tickTimer(){
  if(timer.status==="running"&&currentRemaining()===0){
    const day=dayData(fromKey(timer.sessionDate));
    day.focusSessions=(Number(day.focusSessions)||0)+1;day.focusMinutes=(Number(day.focusMinutes)||0)+timer.minutes;
    const endAt=timer.endAt;
    const nativeRequested=timer.nativeRequested;
    timer.status="complete";timer.endAt=0;timer.remainingMs=0;saveTimer();
    // Do not double-alert after an iPhone Clock handoff or send very stale alerts on reopening.
    if(!nativeRequested&&Date.now()-endAt<=60000)void showFinishAlert(timer.minutes,endAt);
  }
  refreshTimerUI();
}
function startOrResume(){
  if(timer.status==="running")return;
  if(timer.status!=="paused"){timer.remainingMs=timer.minutes*60000;timer.sessionDate=dateKey(localToday());timer.nativeRequested=false;}
  timer.status="running";timer.endAt=Date.now()+timer.remainingMs;
  saveTimer();refreshTimerUI();
}
function toggleTimer(){
  tickTimer();
  if(timer.status==="running"){
    timer.remainingMs=currentRemaining();timer.status="paused";timer.endAt=0;saveTimer();refreshTimerUI();
  }else startOrResume();
}
function runningStatus(){
  return timer.status==="running"?"Focus session in progress":timer.status==="paused"?"Session paused":timer.status==="complete"?"Session completed":"Ready to focus";
}
function isAppleMobile(){
  return /iPhone|iPad|iPod/i.test(navigator.userAgent||"")||((navigator.platform==="MacIntel")&&navigator.maxTouchPoints>1);
}
function nativeShortcutUrl(seconds){
  return "shortcuts://run-shortcut?name="+encodeURIComponent(SHORTCUT_NAME)+"&input=text&text="+encodeURIComponent(String(seconds));
}
function openNativeTimer(){
  if(!isAppleMobile())return;
  tickTimer();
  if(timer.nativeRequested && (timer.status==="running"||timer.status==="paused")){
    if(!confirm("Another iPhone Clock timer may already be running. Stop it in Clock before opening a new timer. Continue?"))return;
  }
  startOrResume();
  const seconds=Math.max(1,Math.ceil(currentRemaining()/1000));
  timer.nativeRequested=true;saveTimer();refreshTimerUI();
  // URL handoff is initiated directly by the user's tap. iOS may ask for confirmation.
  location.href=nativeShortcutUrl(seconds);
}
function refreshTimerUI(){
  const mini=byId("focus-mini");
  if(mini)mini.textContent=timerText()+" · "+runningStatus();
  const display=byId("focus-display");if(!display)return;
  display.textContent=timerText();
  const clock=byId("focus-clock");if(clock)clock.style.setProperty("--timer-angle",String(Math.min(360,Math.max(0,currentRemaining()/(timer.minutes*60000)*360)))+"deg");
  const state=byId("focus-status"),start=byId("focus-start"),reset=byId("focus-reset"),native=byId("focus-native"),note=byId("focus-native-note");
  if(state)state.textContent=runningStatus();
  if(start)start.textContent=timer.status==="running"?"Pause":timer.status==="paused"?"Resume":timer.status==="complete"?"Start again":"Start focus";
  if(reset)reset.disabled=timer.status==="idle";
  if(native){
    native.textContent=timer.status==="running"?"Set iPhone Clock for remaining time":"Start with iPhone Clock";
    native.disabled=!isAppleMobile();
  }
  if(note)note.textContent=!isAppleMobile()?"Open this app on your iPhone or iPad to use the Clock option.":timer.nativeRequested?"Clock handoff requested. Confirm it started in Clock; pause or cancel it separately.":"Set up the Shortcut once to get an iPhone Clock alert while Evolution is closed.";
  const day=data.days[dateKey(localToday())];
  const sessions=byId("focus-sessions-today"),minutes=byId("focus-minutes-today");
  if(sessions)sessions.textContent=String(Number(day?.focusSessions)||0);
  if(minutes)minutes.textContent=(Number(day?.focusMinutes)||0)+" min";
  document.querySelectorAll("[data-focus-minutes]").forEach(b=>{b.setAttribute("aria-pressed",String(Number(b.dataset.focusMinutes)===timer.minutes));b.disabled=timer.status==="running"||timer.status==="paused";});
}
function renderFocusTimer(){
  const c=card();c.classList.add("focus-shell");
  const header=el("div","focus-header");
  header.append(el("h2","","Focus timer"));
  c.append(header);
  const clock=el("div","focus-clock");clock.id="focus-clock";
  const ring=el("div","focus-ring");
  const core=el("div","focus-core");
  const display=el("div","focus-display");display.id="focus-display";
  display.setAttribute("aria-label","Remaining focus time");
  const status=el("p","focus-state");status.id="focus-status";
  core.append(display,status);ring.append(core);clock.append(ring);c.append(clock);
  const presets=el("div","focus-presets");
  TIMER_PRESETS.forEach(minutes=>{
    const b=action(presets,minutes+" min",()=>{timer=newTimer(minutes);saveTimer();refreshTimerUI();});
    b.dataset.focusMinutes=String(minutes);
  });
  c.append(presets);
  const actions=el("div","focus-actions");
  const start=action(actions,"Start focus",toggleTimer,true);start.id="focus-start";
  const reset=action(actions,"Reset",()=>{
    if(timer.nativeRequested && (timer.status==="running"||timer.status==="paused")){
      if(!confirm("Reset Evolution's timer? An iPhone Clock timer will continue until you stop it separately."))return;
    }
    timer=newTimer(timer.minutes);saveTimer();refreshTimerUI();
  });reset.id="focus-reset";
  c.append(actions);
  const stats=el("div","focus-stats");
  const stat=(id,label)=>{const b=el("div","focus-stat"),v=el("strong");v.id=id;b.append(v,el("span","",label));stats.append(b);};
  stat("focus-sessions-today","Sessions today");stat("focus-minutes-today","Focus time today");c.append(stats);
  const alerts=card("Finish notification");
  const alertNote=el("p","evo-hint");alertNote.id="focus-alert-note";alerts.append(alertNote);
  const enable=action(alerts,"Enable finish notifications",enableFinishAlert,true);enable.id="focus-alert-enable";enable.classList.add("focus-native-btn");
  alerts.append(el("p","evo-hint","For an alert with the screen locked or the app closed, use the iPhone Clock option below."));
  updateAlertUI();
  const iphone=card("iPhone Clock alert");
  const native=action(iphone,"Start with iPhone Clock",openNativeTimer,true);native.id="focus-native";native.classList.add("focus-native-btn");
  const note=el("p","evo-hint");note.id="focus-native-note";iphone.append(note);
  const help=el("details","focus-setup"),helpTitle=el("summary","","Set up iPhone Clock (one time)");
  const steps=el("ol");
  ["Open the Shortcuts app on your iPhone and tap + to create a shortcut.","Add the Clock action Start Timer.","Tap or hold its duration number and choose Shortcut Input.","Set the duration unit to seconds.","Rename the shortcut exactly Evolution Focus Timer, then tap Done.","Return here and tap Start with iPhone Clock. Allow the handoff if iOS asks."].forEach(s=>steps.append(el("li","",s)));
  help.append(helpTitle,steps,el("p","evo-hint","The native Clock and Evolution timers run separately. Evolution cannot detect, pause or cancel the Clock timer. Use Clock itself for its controls."));
  iphone.append(help);
  tickTimer();
}
function renderTimerPreview(){
  const c=card("Focus timer"),mini=el("p","muted");mini.id="focus-mini";c.append(mini);
  const b=action(c,"Open focus timer",()=>show("focus"),true);b.style.marginTop="10px";tickTimer();
}

function renderDay() {
  const m=monthData(selected), w=weekData(selected), d=dayData(selected), s=summary();
  s.h.textContent="Today's priorities";
  const datePicker=el("input","date-input");datePicker.type="date";datePicker.value=dateKey(selected);datePicker.setAttribute("aria-label","Select date");
  datePicker.style.marginBottom="13px";
  datePicker.addEventListener("change",()=>{if(datePicker.value){selected=fromKey(datePicker.value);render();}});
  content.insertBefore(datePicker,s.h.parentElement);
  function refresh(){
    const tasks=d.tasks.filter(t=>t.title.trim()), count=tasks.filter(t=>t.done).length;
    s.count.textContent=count+" / "+tasks.length+" completed";
    const first=tasks.find(t=>!t.done);
    s.detail.textContent=first?"Focus next on: "+first.title:tasks.length?"Today's list is complete. Take a moment to review.":"Choose up to three meaningful actions for today.";
  }
  const guide=card("Plan your day"), modes=el("div","evo-modes");
  Object.entries(DAY_MODES).forEach(([mode,config])=>{
    const b=action(modes,config.label,()=>{d.mode=mode;d.focusBudget=config.minutes;save();render();});
    b.setAttribute("aria-pressed",String(d.mode===mode));
  });
  guide.append(modes);
  const budgetRow=el("div","budget-row");
  const budgetText=el("div");budgetText.append(labelFor("Available focus time (minutes)","focus-budget"));
  const budget=el("input");budget.id="focus-budget";budget.type="number";budget.min="0";budget.max="720";budget.step="1";budget.value=String(d.focusBudget);
  budget.addEventListener("change",()=>{
    const n=Number(budget.value);if(!Number.isInteger(n)||n<0||n>720){budget.value=String(d.focusBudget);return;}
    d.focusBudget=n;save();renderSuggestions();
  });
  budgetRow.append(budgetText,budget);guide.append(budgetRow);
  const suggested=el("div","suggestion-list");guide.append(suggested);
  function renderSuggestions(){
    suggested.replaceChildren();
    suggested.append(el("h3","","Suggested priorities"));
    const items=suggest(m,w,d,selected);
    if(items.length){
      suggested.append(el("p","muted","Based on your unfinished goals, milestones and target dates. Add what is realistic."));
      items.forEach(item=>{
        const line=el("div","suggestion-row"), body=el("div","suggestion-body");
        const label=el("strong","",item.title),meta=el("p","muted",item.goalTitle+" · "+dueLabel(item.due,selected));
        body.append(label,meta);line.append(body);
        const add=action(line,"+ Add",()=>{
          const slot=d.tasks.find(t=>!t.title.trim());if(!slot)return;
          slot.title=item.title;slot.goal=item.goal;slot.done=false;save();render();
        });
        add.setAttribute("aria-label","Add suggested priority: "+item.title);
        suggested.append(line);
      });
    }else{
      const allGoals=m.goals.some(g=>g.title.trim()&&!g.done);
      suggested.append(el("p","muted",d.tasks.every(t=>t.title.trim())?"Daily list is full. Finish or edit an existing priority.":d.focusBudget===0?"No focus time planned for this day.":(d.tasks.filter(t=>t.title.trim()).length>=(d.mode==="rest"||d.focusBudget<=30?1:d.mode==="work"||d.focusBudget<=90?2:3))?"Suggested workload reached. You can still edit your priorities.":!allGoals?"Set a monthly goal to get relevant suggestions.":"No additional suggestions for your remaining goals. Review your weekly plan."));
    }
  }
  renderSuggestions();
  const wb=action(guide,"View weekly plan",()=>show("week"));wb.style.marginTop="12px";
  const c=card("Daily action list");
  d.tasks.forEach((t,i)=>{
    const row=el("div","task-row"), line=el("div","task-top"), checkbox=el("input"), input=el("input");
    checkbox.type="checkbox";checkbox.checked=!!t.done;checkbox.disabled=!t.title.trim();checkbox.setAttribute("aria-label","Complete priority "+(i+1));
    input.type="text";input.placeholder="Priority "+(i+1);input.value=t.title;input.maxLength=220;input.classList.toggle("completed",!!t.done);input.setAttribute("aria-label","Priority "+(i+1));
    checkbox.addEventListener("change",()=>{t.done=checkbox.checked;input.classList.toggle("completed",t.done);save();refresh();});
    input.addEventListener("input",()=>{t.title=input.value;if(!t.title.trim()){t.done=false;checkbox.checked=false;input.classList.remove("completed");}checkbox.disabled=!t.title.trim();save();refresh();renderSuggestions();});
    const link=el("select");link.setAttribute("aria-label","Linked monthly goal for priority "+(i+1));
    const opt=el("option","","No linked goal");opt.value="";link.append(opt);
    m.goals.forEach((g,j)=>{if(g.title.trim()){const o=el("option","",g.title);o.value=String(j);link.append(o);}});
    if(t.goal!==""&&!m.goals[Number(t.goal)]?.title.trim()){const o=el("option","","Previous goal "+(Number(t.goal)+1));o.value=t.goal;link.append(o);}
    link.value=t.goal;link.addEventListener("change",()=>{t.goal=link.value;save();renderSuggestions();});
    line.append(checkbox,input);row.append(line,link);c.append(row);
  });
  if(dateKey(selected)===dateKey(localToday()))renderTimerPreview();
  review("Evening check-in (optional)","What went well, or what got in the way?",d,"day-review");
  const next=el("p","evo-hint","When you're ready, use the Calendar tab to mark your challenge day complete.");
  content.append(next);
  refresh();
}
const initialTab=new URLSearchParams(location.search||"").get("tab");
show(["today","week","month","calendar","focus"].includes(initialTab)?initialTab:"calendar");
tickTimer();setInterval(tickTimer,1000);
})();
