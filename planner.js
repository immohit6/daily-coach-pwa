(() => {
"use strict";
const KEY = "evolution.plan.v1";
const byId = id => document.getElementById(id);
const content = byId("planner-content");
const tabs = [...document.querySelectorAll("[data-tab]")];
const categories = ["Health & fitness", "Financial freedom", "Marriage & family"];
const blankGoal = () => ({title:"",outcome:"",done:false});
const blankMilestone = () => ({title:"",done:false});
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
function dayData(d) {
  const key = dateKey(d);
  if (!data.days[key]) data.days[key] = {tasks:Array.from({length:3},blankTask),review:""};
  return data.days[key];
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
let selected=localToday(), currentTab="today";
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
  const m=monthData(selected), s=summary();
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
  });
  const addGoal=action(content,"+ Add goal",()=>{
    const index=m.goals.length;
    m.goals.push(blankGoal());
    save();
    render();
    byId("goal-title-"+index)?.focus();
  });
  addGoal.classList.add("add-goal");
  const controls=el("div","evo-card");
  controls.append(el("p","muted","Next, decide what you can realistically achieve this week for each goal."));
  const btn=action(controls,"Plan this week",()=>show("week"),true);btn.style.marginTop="12px";content.append(controls);
  review("End-of-month review (optional)","What worked? What will you change next month?",m,"month-review");
  refresh();
}
function renderWeek() {
  const m=monthData(selected), w=weekData(selected), s=summary();
  s.h.textContent="Weekly progress";
  function refresh(){
    const milestones=w.milestones.filter((x,i)=>m.goals[i].title.trim()&&x.title.trim());
    const n=milestones.filter(x=>x.done).length;
    s.count.textContent=n+" / "+milestones.length+" complete";
    const next=milestones.find(x=>!x.done);
    s.detail.textContent=next?"Next: "+next.title:milestones.length?"All planned milestones checked off. Review before moving forward.":"Choose one concrete result for each active monthly goal.";
  }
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
  });
  review("Weekly review (optional)","What was completed? What needs to change?",w,"week-review");
  refresh();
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
  const active=w.milestones.map((x,i)=>({x,g:m.goals[i]})).filter(({x,g})=>g.title.trim()&&x.title.trim()&&!x.done);
  const guide=card("This week's focus");
  if(active.length){active.forEach(({x,g})=>{const p=el("p","muted",g.title+": "+x.title);p.style.marginTop="6px";guide.append(p);});}
  else guide.append(el("p","muted","Set a weekly milestone to guide your daily actions."));
  const wb=action(guide,"View weekly plan",()=>show("week"));wb.style.marginTop="12px";
  const c=card("Daily action list");
  d.tasks.forEach((t,i)=>{
    const row=el("div","task-row"), line=el("div","task-top"), checkbox=el("input"), input=el("input");
    checkbox.type="checkbox";checkbox.checked=!!t.done;checkbox.disabled=!t.title.trim();checkbox.setAttribute("aria-label","Complete priority "+(i+1));
    input.type="text";input.placeholder="Priority "+(i+1);input.value=t.title;input.maxLength=220;input.classList.toggle("completed",!!t.done);input.setAttribute("aria-label","Priority "+(i+1));
    checkbox.addEventListener("change",()=>{t.done=checkbox.checked;input.classList.toggle("completed",t.done);save();refresh();});
    input.addEventListener("input",()=>{t.title=input.value;if(!t.title.trim()){t.done=false;checkbox.checked=false;input.classList.remove("completed");}checkbox.disabled=!t.title.trim();save();refresh();});
    const link=el("select");link.setAttribute("aria-label","Linked monthly goal for priority "+(i+1));
    const opt=el("option","","No linked goal");opt.value="";link.append(opt);
    m.goals.forEach((g,j)=>{if(g.title.trim()){const o=el("option","",g.title);o.value=String(j);link.append(o);}});
    if(t.goal!==""&&!m.goals[Number(t.goal)]?.title.trim()){const o=el("option","","Previous goal "+(Number(t.goal)+1));o.value=t.goal;link.append(o);}
    link.value=t.goal;link.addEventListener("change",()=>{t.goal=link.value;save();});
    line.append(checkbox,input);row.append(line,link);c.append(row);
  });
  review("Evening check-in (optional)","What went well, or what got in the way?",d,"day-review");
  const next=el("p","evo-hint","When you're ready, use the Calendar tab to mark your challenge day complete.");
  content.append(next);
  refresh();
}
show("today");
})();
