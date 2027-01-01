const stepNames=["Event","Participants","Research","Plan"]
const currentStep=()=>state.steps[state.event]||1
const eventIds=()=>Object.keys(events).filter(i=>events[i].profile===industry())
const refDate=()=>historical.includes(state.event)?snapshot:todayISO()
const done=x=>!!state.done[x.id]
const due=x=>!done(x)&&x.date<=refDate()
const groupFor=x=>done(x)?"Completed":x.status===1?"Needs verification":due(x)?"Due now":"Upcoming"
function eventCard(id,action){
 const e=events[id],group=replay().filter(x=>x.event===id),contacts=distinct(group.filter(collected)).length
 const identified=distinct(group.filter(x=>!x.anonymous),x=>x.account).length
 return btn(action+" "+id,icon("Prepare")+'<span><small class="ink">'+(demoEvent(id)?"Fictional demo":"Local event")+' · '+fmt(e.date)+'</small><strong>'+e.name+'</strong>'+
 (action==="choose"&&e.location?'<small>'+[e.location,e.objective].filter(Boolean).join(" · ")+'</small>':"")+
 '<small>'+identified+' companies · '+contacts+' contacts · '+allTasks(group).filter(openTask).length+' pending</small></span>'+icon("right"),"task")
}
function welcome(){
 const options=eventIds().sort((x,y)=>Number(y===state.event)-Number(x===state.event))
 return '<div class="bar">'+title("Select event")+btn("quick",icon("plus")+" New event","primary")+'</div>'+
 (options.length?'<div class="panel">'+options.map(id=>eventCard(id,"open")).join("")+'</div>':"")+
 btn("Prepare","Prepare for an event "+icon("arrow"))
}
function eventChoice(){
 return select("Event",[...eventIds().map(id=>[id,(demoEvent(id)?"Demo · ":"")+events[id].name+" · "+fmt(events[id].date)]),["choose","Select or create event…"]],state.event,"<strong>"+ev.name+"</strong>")
}
function arrive(){
 modal(["Join an event",btn("quick",icon("plus")+" Create temporary event","primary wide")+'<h3>Open existing event</h3>'+eventIds().map(id=>btn("open "+id,'<span>'+events[id].name+'<small>'+fmt(events[id].date)+'</small></span>'+icon("right"),"task")).join("")])
}
function input(label,name,value="",type="text",extra="required"){
 return `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" maxlength="120" ${extra}></label>`
}
function formBox(name,fields,submit,save){
 modal([name,'<form>'+fields+'<p role="alert"></p><button class="primary wide">'+submit+icon("arrow")+'</button></form>'])
 $("dialog form").onsubmit=e=>{
 e.preventDefault()
 const values=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]))
 const error=save(values)
 if(error)$("dialog form [role=alert]").textContent=error
 else dialog.close()
 }
}
const validSite=v=>!v||/^(https?:\/\/)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?::\d+)?(?:[/?#][^\s<>"']*)?$/i.test(v)
function createEvent(quick){
 formBox(quick?"New event":"Create event",input("Event name","name",quick?"Walk-in event":"")+
 (quick?"<p>Today · "+fmt(todayISO())+" · "+p.name+"</p>":input("Location","location")+input("Date","date",todayISO(),"date",'required max="9998-12-31"')+input("Website · optional, stored only","site","","text","")+input("Event objectives","objective")+
 '<label>Industry profile<select name="profile">'+Object.entries(profiles).map(([k,v])=>'<option value="'+k+'" '+(industry()===k?'selected':'')+'>'+v.name+'</option>').join("")+'</select></label>'),
 quick?"Start live event":"Save event",v=>{
 if(!v.name||(!quick&&(!v.location||!v.objective)))return "Complete the event details."
 if(!validSite(v.site))return "Check the website address."
 const profile=v.profile||industry(),date=v.date||todayISO()
 if(Object.values(events).some(e=>e.profile===profile&&e.date===date&&e.name.toLowerCase()===esc(v.name.toLowerCase())))return "Event already exists. Open it or choose a new name."
 const id=uid()
 state.localEvents[id]={profile,date,name:esc(v.name),raw:v.name,location:esc(v.location||""),objective:esc(v.objective||""),site:v.site}
 hydrate();state.event=id;state.steps[id]=quick?1:2;navigate(quick?"Live Event":"Prepare")
 })
}
function prep(){
 const step=currentStep()
 const targets=rows.filter(x=>x.star)
 const loaded=step>=3||state.loaded[state.event]||!historical.includes(state.event)
 const participants=rows.filter(x=>!x.repeat&&(loaded||x.local))
 return title("Prepare")+ `<div class="steps">${stepNames.map((s,i)=>btn("step "+(i+1),'<b>'+(i+1)+'</b>'+s,step===i+1?"selected":"")).join("")}</div>`+
 (step===1?`<div class="bar"><h2>Select an event</h2>${btn("create",icon("plus")+" Create event","outline")}</div>
 <div class="panel">${eventIds().map(id=>eventCard(id,"choose")).join("")||empty("Create your first event to start planning.")}</div>`:
 (step===2?`<h2>Identify target accounts</h2><div class="panel pad">
 ${importTools()}</div>
 <div class="bar"><h2>Participants · ${participants.length}</h2>${btn("step 3","Research "+icon("arrow"))}</div><div class="panel">${participants.map(x=>'<div class="bar pad"><span>'+accounts[x.account][0]+'<small>'+source(x)+'</small></span>'+(state.participants.some(q=>q.id===x.id)&&!known(x)?btn("remove "+x.id,"Remove"):"")+'</div>').join("")||empty("Add a contact or import a list.")}</div>`:
 step===3?`<div class="bar"><h2>Research & prioritise</h2>${btn("step 4","Build plan "+icon("arrow"))}</div>
 <p>Simulated research is limited to sample accounts. Select a company for evidence and discovery questions.</p>
 <div class="panel">${[...participants].sort((a,b)=>rank(a)-rank(b)).map(planRow).join("")||empty("Add participants in step 2.")}</div>`:
 `<div class="bar"><h2>Conversation plan</h2>${btn("Live Event","Go live "+icon("arrow"),"primary")}</div><div class="panel">${targets.map(planRow).join("")||empty("Shortlist accounts in Research or go live without a plan.")}</div>${btn("step 3","Review research")}`))
}
function planRow(x){
 return '<div class="planning">'+liveRow(x,false,false)+'<div class="actions">'+btn("star "+x.id,x.star?"✓ Shortlisted":"Shortlist","outline")+btn("plan "+x.id,x.star&&x.time?"Change "+x.time:"Plan conversation")+'</div></div>'
}
function plan(x){
 formBox("Plan conversation",'<p>'+accounts[x.account][0]+' · '+fmt(ev.date)+'</p>'+input("Conversation time","time",x.time,"time"),"Save to plan",v=>{
 state.plans[x.id]={star:true,time:v.time};state.steps[state.event]=4;navigate("Prepare")
 })
}
const profileFields={name:"Profile name",solutions:"Products and services",target:"Target industries",size:"Ideal customer size",roles:"Buyer roles",challenges:"Business challenges",signals:"Commercial signals",questions:"Discovery questions",metrics:"Pilot metrics"}
function config(create=false){
 if(!create)return salesSettings()
 const base=create?{name:"",target:"Professional services",size:"Mid-market",solutions:["Workflow consulting"],roles:["Operations lead","Director"],challenges:"Manual processes",signals:["Growing teams"],questions:["Where does work slow down?","How do you measure quality?"],metrics:"Handling time, rework"}:p
 return title("Sales Profile &amp; Targeting")+
 '<div class="actions">'+btn("custom","Create profile","primary")+btn("Config","Use active profile","outline")+'</div>'+(create?'<form id="profileForm" class="panel pad"><h2>'+(create?"New profile":p.name)+'</h2><p>Use one item per line for lists. Separate target industries with commas.</p><div class="fields">'+Object.entries(profileFields).map(([k,l])=>'<label>'+l+(Array.isArray(base[k])?'<textarea name="'+k+'" rows="3" maxlength="800" required>'+base[k].join("\n")+'</textarea>':'<input required maxlength="250" name="'+k+'" value="'+(k==="name"&&!create?"":base[k])+'">')+'</label>').join("")+'</div><p role="alert"></p><button class="primary">Save new profile</button></form>':rules()+'<section class="danger"><small>Remove all local data, including saved cards and profiles.</small>'+btn("reset",icon("reset")+" Reset all data")+'</section>')
}
function saveProfile(form){
 const obj={example:"Local profile",allowPilot:true}
 for(const [k,v] of new FormData(form)){
 if(!v.trim())return $("#profileForm [role=alert]").textContent="Complete all fields."
 obj[k]=["roles","solutions","signals","questions"].includes(k)?v.split("\n").map(x=>esc(x.trim())).filter(Boolean):esc(v.trim())
 }
 if(Object.values(profiles).some(x=>x.name.toLowerCase()===obj.name.toLowerCase()))return $("#profileForm [role=alert]").textContent="Choose a unique profile name."
 const id=uid();state.custom[id]=obj;hydrate();switchProfile(id)
}
function switchProfile(id){
 state.profile=id;state.event=Object.keys(events).find(k=>events[k].profile===id&&!demoEvent(k))||Object.keys(events).find(k=>events[k].profile===id)||null
 navigate("Live Event")
}
