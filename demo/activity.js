const levels=["High","Medium","Low","Unknown"]
const resultsList=["Contact established","Interest expressed","Introduction requested","Meeting requested","Meeting agreed","Not relevant"]
const stepsList=["Send information","Connect on LinkedIn","Arrange a meeting","Ask for an introduction","Follow up later","No action required"]
const noAction=stepsList[5]
const afterDays=(n,day=todayISO())=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
const task=x=>known(x)&&actionable(x)&&!!x.action&&x.action!==noAction
const openTask=x=>task(x)&&!done(x)
const activityDay=(id=state.event)=>demoEvent(id)?events[id].date:todayISO()
const taskClock=x=>x.demo?x.logged?activityDay():snapshot:todayISO()
const overdueToday=x=>x.date<=taskClock(x)
const priorityOf=x=>x.priority||x.interest||"Unknown"
const hot=x=>priorityOf(x)==="High"||(!known(x)&&rank(x)===0&&match(x).person<2)
function pills(label,name,items,value,cols=2){
 return '<fieldset><legend>'+label+'</legend><div class="choices tiles" style="--cols:'+cols+'">'+items.map(k=>'<label><input type="radio" name="'+name+'" value="'+esc(k)+'" '+(k===value?"checked":"")+'>'+esc(k)+'</label>').join("")+'</div></fieldset>'
}
function capture(x,edit=false,intro=false,fromScan=false){
 const v=edit?x:{},start=activityDay(edit?x.event:state.event),date=v.date||afterDays(1,start)
 const step=intro?stepsList[3]:v.decision==="dismissed"?noAction:v.action||noAction
 const story='<label>Customer interest<input name="need" value="'+esc(v.need||"")+'" list="scanInterests" placeholder="Choose or type"></label><datalist id="scanInterests">'+terms(cfg.interests).map(k=>'<option value="'+esc(k)+'"></option>').join("")+'</datalist>'
 const fields=(x?'<div class="captureco">'+mark(x.account)+'<span><b>'+company(x)+'</b><small>'+detail(x)+' · '+(edit?events[x.event].name:ev.name)+'</small></span></div>':
 '<label>Company or contact<input id="fastFind" name="name" autocomplete="off" placeholder="Search or type a name"></label><div class="matchlist" id="fastMatches"></div><label class="agreed"><input type="checkbox" name="personOnly">This is a contact name</label>')+
 notePanel(v,x)+
 (intro?'<p class="opener">'+esc(cfg.ask)+'</p>':"")+
 '<details '+(intro||v.introduction?"open":"")+' id="referral"><summary>Introduction details</summary>'+dropdown("Introduction","introduction",["None","Introduction requested","Introduction promised"],intro?"Introduction requested":v.introduction)+optional("Referred contact name","referred",v)+optional("Referred contact role","refRole",v)+'</details>'+
 pills("Interest level","interest",levels,v.interest||"Unknown",4)+story+
 pills("Conversation outcome","outcome",resultsList,intro?resultsList[2]:v.outcome||resultsList[0])+
 pills("Next action","action",distinct([...stepsList,step],s=>s),step)+
 '<div id="timing">'+pills("Follow-up","when",["Today","Tomorrow","Next week","Custom date"],v.date?"Custom date":"Tomorrow",4)+
 '<label id="customDate">Follow-up date<input type="date" name="date" value="'+date+'"></label><label class="agreed"><input type="checkbox" name="agreed" '+(v.agreed?"checked":"")+'>Customer agreed to this step</label></div>'+
 smartFields(v)+
 '<details><summary>More interests</summary><div class="interests">'+terms(cfg.interests).map(k=>'<button type="button" class="outline" data-interest="'+esc(k)+'">'+esc(k)+'</button>').join("")+'</div></details>'+
 '<details><summary>Contact details &amp; qualification</summary>'+personInputs(x||{})+'<label>Card notes<textarea name="card" rows="2">'+esc(v.card||"")+'</textarea></label>'+pills("Problem assessment","status",outcomes,outcomes[v.status??1],3)+'</details><div id="reviewSummary" class="tip" hidden></div><button type="button" class="outline" id="reviewSave">Review &amp; Save</button>'
 formBox(edit?"Edit conversation":"Quick Capture",fields,"Save &amp; Follow Up",n=>{
 stopVoice()
 if(n.extraAction&&!n.extraDate){$("#extras").open=true;f.extraDate.focus();return "Choose a reminder date for the additional action."}
 const next=n.action!==noAction
 if(n.when!=="Custom date")n.date=afterDays({"Today":0,"Tomorrow":1,"Next week":7}[n.when],start)
 if(next&&!n.date)return "Select a follow-up date."
 if(!next)n.date=""
 const data=pick(n,personFields)
 let base=x
 if(!x){
 if(n.personOnly&&n.name)data.contact=n.name
 const result=register({...data,name:n.personOnly?"":n.name,origin:"Quick Capture",collected:true})
 if(result.error)return result.error
 base=replay().find(y=>y.id===result.id)
 }else if(personFields.some(k=>norm(data[k])!==norm(x[k]))){
 if(x.person&&!hasPerson(data))return "Keep a contact name or identifier."
 const result=register({...data,name:x.anonymous?"":raw(company(x))},x)
 if(result.error)return result.error
 base=replay().find(y=>y.id===result.id)
 }
 if(!edit)base=attend(base)
 const id=edit||!known(base)?base.id:uid()
 if(id!==base.id)state.records.push({...pick(base,["event","account","person","role","type","booth","origin","industry","site"]),id,local:true,repeat:true,time:""})
 const note={...state.notes[id],original:v.original||form.originalNote||n.obs,...pick(n,["obs","need","material","signals","extraAction","extraDate","card","interest","outcome","action","date","introduction","referred","refRole","role"]),
 person:base.person,agreed:!!(next&&n.agreed),decision:next?"accepted":"dismissed",status:outcomes.indexOf(n.status),logged:edit?dateOf(x):start,sequence:edit?x.sequence:++state.counter}
 if(note.introduction==="None")note.introduction=""
 if(edit&&x.demo&&!x.logged)delete note.logged
 if(edit&&x.interest!==note.interest)note.priority=note.interest
 state.notes[id]=note
 if(n.extraAction)saveReminder({...base,...note,id},n.extraAction,n.extraDate,id)
 else if(edit&&v.extraAction)delete state.reminders[id]
 if(!edit||v.action!==note.action||v.date!==note.date)delete state.done[id]
 if(state.drafts[id])state.drafts[id].reviewed=false
 navigate(edit?"Follow-up":n.material?"Actions":"Live Event",!edit&&n.material?id:undefined)
 toast(next?"Saved · Follow-up added":"Conversation saved")
 })
 const form=$("dialog form"),f=form.elements
 dialog.scrollTop=0
 if(fromScan){
 const options=document.createElement("details")
 options.innerHTML="<summary>Outcome &amp; introduction</summary>"
 form.insertBefore(options,$("#timing").nextSibling)
 options.append(f.outcome[0].closest("fieldset"),$("#referral"))
 form.classList.add("scanCapture")
 }
 function update(){
 $("#timing").hidden=f.action.value===noAction
 $("#customDate").hidden=f.when.value!=="Custom date"
 }
 form.onchange=e=>{
 if(e.target.name==="outcome"){
 const i=resultsList.indexOf(f.outcome.value)
 f.action.value=[noAction,stepsList[0],stepsList[3],stepsList[2],stepsList[2],noAction][i]
 f.agreed.checked=i===4
 f.introduction.value=i===2?resultsList[2]:"None"
 }
 if(e.target.name==="introduction"&&f.introduction.value!=="None"){
 f.action.value=stepsList[3];f.outcome.value=resultsList[2]
 }
 if(f.action.value===stepsList[3]){
 $("#referral").open=true;if(fromScan)$("#referral").parentElement.open=true
 if(f.introduction.value==="None"&&f.outcome.value===resultsList[2])f.introduction.value=resultsList[2]
 }
 update()
 }
 form.onclick=e=>{if(e.target.dataset.interest)f.need.value=e.target.dataset.interest}
 form.classList.add("smart")
 bindSmart(form,v,update,start)
 if(!x)$("#fastFind").oninput=e=>$("#fastMatches").innerHTML=e.target.value?searchHits(e.target.value,true):""
 update()
}
function compose(x){
 const name=x.contact?x.contact.split(" ")[0]:"there"
 const ref=[x.referred,x.refRole].filter(Boolean).join(" · ")
 const next=[ "May I send you some information to review?", "Would you like to connect on LinkedIn?", "Would a short meeting on "+fmt(x.date)+" work for you?", "Could you introduce me to "+(ref||cfg.intro)+"?", "May I check back on "+fmt(x.date)+"?" ][stepsList.indexOf(x.action)]||"Could we "+lower(x.action).replace(/[.?!]+$/,"")+"?"
 const tokens={name,company:x.anonymous?"your team":raw(company(x)),event:raw(events[x.event].name),notes:"",interest:x.need?"We discussed "+x.need+".":"",next:x.agreed?"As agreed, our next step is to "+lower(x.action)+(ref?" ("+ref+")":"")+".":next,action:x.action,date:fmt(x.date)}
 return settings().template.replace(/\{(\w+)\}/g,(s,k)=>Object.hasOwn(tokens,k)?tokens[k]:s).replace(/\n{3,}/g,"\n\n").trim()
}
function taskGroup(x){return done(x)?"Completed":x.date<taskClock(x)?"Overdue":x.date===taskClock(x)?"Today":"Upcoming"}
function editTask(x){
 formBox("Edit follow-up",input("Next action","action",x.action)+input("Follow-up date","date",x.date,"date")+dropdown("Priority","priority",levels,priorityOf(x))+'<label class="agreed"><input type="checkbox" name="agreed" '+(x.agreed?"checked":"")+'>Customer agreed to this step</label>',"Save task",v=>{
 if(!v.action)return "Enter an action."
 if(x.reminder){
 Object.assign(state.reminders[x.reminder],v,{agreed:!!v.agreed})
 if(state.notes[x.reminder])Object.assign(state.notes[x.reminder],{extraAction:v.action,extraDate:v.date})
 }else state.notes[x.id]={...state.notes[x.id],...v,agreed:!!v.agreed}
 if(state.drafts[x.id])state.drafts[x.id].reviewed=false
 persist();render()
 })
}
function taskRow(x){
 return '<article class="todo"><div class="bar"><b>'+company(x)+'</b>'+tag(levels.indexOf(priorityOf(x)),levels)+'</div><small>'+detail(x)+' · '+events[x.event].name+'</small><p>'+esc(x.action)+(!x.reminder&&x.material?" · "+esc(x.material):"")+(x.referred?" · "+esc(x.referred):"")+'</p><small>'+fmt(x.date)+' · '+statusText(x)+'</small><div class="actions">'+btn("complete "+x.id,done(x)?"Reopen":icon("check")+"Done","outline")+btn("changeTask "+x.id,"Edit / reschedule")+(x.reminder?"":btn("Draft "+x.id,"Draft"))+btn("History "+(x.parent||x.id),"History")+btn("Actions "+(x.parent||x.id),"Quick Actions")+askButton(x.parent?records.find(y=>y.id===x.parent):x)+'</div></article>'
}
function tasks(){
 if(!ev)return welcome()
 const list=allTasks(records).sort((a,b)=>a.date.localeCompare(b.date)||levels.indexOf(priorityOf(a))-levels.indexOf(priorityOf(b)))
 const pending=records.filter(x=>x.decision==="pending")
 return '<div class="bar">'+title("Follow-up")+btn("Contacts",icon("Accounts")+"Contacts")+'</div><div class="bar"><small>'+(isDemo()?"Demo · "+fmt(snapshot)+" for sample tasks":"All local events · "+fmt(todayISO()))+'</small>'+btn("export","Export CSV")+'</div>'+
 pending.map(x=>btn("Next "+x.id,"Review suggested action · "+company(x),"task")).join("")+
 (!list.length&&!pending.length?empty("No tasks yet. Select a next action in Quick Capture.")+btn("Live Event","Open Live Event "+icon("arrow")):"")+
 ["Overdue","Today","Upcoming","Completed"].map(k=>{
 const group=list.filter(x=>taskGroup(x)===k)
 return group.length?'<h2>'+k+' · '+group.length+'</h2><div class="panel taskgrid">'+group.map(taskRow).join("")+'</div>':""
 }).join("")
}
function historyView(){
 const personal=page==="Person",all=records.filter(x=>x.account===m.account),people=distinct(all.filter(x=>x.person))
 const scope=all.filter(x=>!personal||x.person===m.person),logged=scope.filter(known),last=logged[0]
 const timeline=logged.map(x=>[dateOf(x),events[x.event].name,
 '<b>'+detail(x)+'</b><p>'+esc(x.outcome||outcomes[x.status])+' · '+esc(x.obs)+'</p>'+
 (x.need?'<p>Need · '+esc(x.need)+'</p>':"")+
 (x.introduction?'<p>'+esc([x.introduction,x.referred,x.refRole].filter(Boolean).join(" · "))+'</p>':"")+
 (task(x)?'<small>'+taskGroup(x)+' · '+statusText(x)+' · '+fmt(x.date)+'</small>'+esc(x.action)+'<br>'+btn("Draft "+x.id,"Open draft"):x.decision==="pending"?btn("Next "+x.id,"Review action"):"")+
 btn("editCapture "+x.id,"Edit conversation")])
 addHistory(timeline,scope)
 for(const o of opportunities.filter(o=>o.account===m.account)){
 timeline.push([o.created,"Company opportunity · "+o.id,money(o.value)+" ACV · "+(o.won?"Won":"Open")])
 if(o.won)timeline.push([o.won,"Contract won · "+o.id,money(o.value)])
 }
 return btn("Brief "+mid,icon("back")+"Company brief")+title(personal?esc(personName(m)):a[0],"Relationship Memory · "+p.name)+
 '<div class="tip"><b>'+(last?"Last conversation · "+fmt(dateOf(last)):"No recorded conversations")+'</b><p>'+allTasks(scope).filter(openTask).length+' outstanding follow-ups</p>'+
 distinct(scope,x=>x.event).map(x=>'<small>'+events[x.event].name+' · '+fmt(events[x.event].date)+' · '+esc(x.attendance)+'</small>').join("")+'</div>'+
 '<div class="bar">'+btn("Actions "+mid,icon("bolt")+"Quick Actions","outline")+askButton(m)+'</div>'+
 (personal?btn("History "+mid,"Company history · "+a[0]):'<div class="actions">'+people.map(x=>btn("Person "+x.id,esc(personName(x)),"outline")).join("")+'</div>')+
 '<section class="panel pad journey">'+(timeline.sort((a,b)=>b[0].localeCompare(a[0])).map(([date,t,s])=>'<article><small>'+fmt(date)+'</small><h3>'+t+'</h3>'+s+'</article>').join("")||"No interactions yet.")+'</section>'
}
const collected=x=>x.person&&(x.collected||known(x)||x.attendance==="Met"||x.origin==="Manual entry"||x.origin==="Quick Capture")
function summary(group){
 const logged=group.filter(known),met=group.filter(x=>known(x)||x.attendance==="Met")
 const count=(arr,k)=>distinct(arr,k).length
 const contacts=count(group.filter(collected)),companies=count(met.filter(x=>!x.anonymous),x=>x.account)
 const meetings=agreedRows(group),work=allTasks(group)
 return {contacts,companies,high:count(group.filter(hot)),pending:work.filter(openTask).length,created:work.length,completed:work.filter(done).length,
 meetings:meetings.length,conversion:contacts?Math.round(count(meetings.filter(x=>x.person))*100/contacts)+"%":"—",
 intros:logged.filter(x=>x.introduction||x.outcome==="Introduction requested").length,
 repeat:logged.filter(x=>!x.anonymous).length-count(logged.filter(x=>!x.anonymous),x=>x.account)}
}
function countsChart(title,items,key,min=1){
 const groups=new Map()
 for(const x of items){const k=key(x);if(k)groups.set(k,(groups.get(k)||0)+1)}
 const values=[...groups].filter(([,n])=>n>=min).sort((a,b)=>b[1]-a[1]).slice(0,5)
 return values.length?'<h2>'+title+'</h2><div class="panel pad">'+values.map(([k,n])=>'<div class="trend"><span>'+esc(k)+'</span><meter aria-label="'+esc(k)+'" value="'+n+'" max="'+items.length+'"></meter><b>'+n+'</b></div>').join("")+'</div>':""
}
let insightAll=false
function ratioBar(label,n,d){
 return '<div class="ratio"><div class="bar"><b>'+label+'</b><span>'+n+' / '+d+(d?' · '+Math.round(100*n/d)+'%':'')+'</span></div><meter aria-label="'+label+'" max="'+(d||1)+'" value="'+n+'"></meter></div>'
}
function insights(){
 const group=insightAll?records:records.filter(inEvent),s=summary(group)
 const contacts=distinct(group.filter(collected)),high=contacts.filter(hot)
 const agreed=distinct(agreedRows(group).filter(collected))
 const outstanding=allTasks(group).filter(openTask).sort((a,b)=>a.date.localeCompare(b.date))
 const due=outstanding.filter(overdueToday),urgent=distinct(outstanding.filter(x=>x.person&&hot(x)))
 const identified=distinct(group.filter(x=>x.person&&!contacts.some(y=>y.person===x.person)))
 const fixed=historical.filter(i=>events[i].profile===industry())
 const comparison=eventIds().filter(id=>demoEvent(id)===isDemo()).map(id=>({id,...summary(records.filter(x=>x.event===id))}))
 const max=Math.max(1,...comparison.map(t=>t.contacts))
 const grouped=distinct(outstanding,x=>x.account).map(x=>{
 const list=outstanding.filter(y=>y.account===x.account)
 return '<details><summary>'+company(x)+' · '+list.length+'</summary>'+list.map(y=>btn(y.reminder?"Actions "+y.parent:"Draft "+y.id,'<span>'+esc(y.action)+'<small>'+detail(y)+' · '+fmt(y.date)+'</small></span>'+icon("right"),"task")).join("")+'</details>'
 }).join("")
 const pipeline=report(fixed).all.filter(o=>!o.won).sort((a,b)=>b.value-a.value)
 const chart=pipeline.length?'<h2>Open opportunities by value</h2><section class="panel pad">'+pipeline.map(o=>btn("History "+meetings.find(x=>x.account===o.account).id,'<span>'+accounts[o.account][0]+'</span><meter aria-label="Share of open ACV" min="0" max="'+report(fixed).open+'" value="'+o.value+'"></meter><b>'+money(o.value)+'</b>'+icon("right"),"opbar")).join("")+'</section>':""
 return '<div class="bar">'+title("Insights")+askButton(null,"insights")+btn("export","Export CSV")+'</div>'+
 '<div class="tabs">'+btn("scopeEvent","Current event",insightAll?"outline":"primary")+btn("scopeAll","All events",insightAll?"primary":"outline")+'</div>'+
 '<small>'+(isDemo()?"Fictional practice":"Local activity")+' · '+(insightAll?p.name:ev?.name||"No event")+'</small>'+
 metricBox([["Unique contacts",s.contacts],["High-priority contacts",high.length],["Meetings agreed",s.meetings],["Follow-ups due",due.length]])+
 '<small>'+identified.length+' identified prospects not yet collected</small>'+aiNotes(null)+
 (urgent.length||due.length?'<div class="tip observe">'+btn("Follow-up",(urgent.length?urgent.length+" high-priority contact"+(urgent.length===1?" needs":"s need")+" follow-up":due.length+" due · Review tasks")+icon("arrow"))+'</div>':"")+
 '<div class="grid insightGrid"><section><div class="panel pad">'+ratioBar("Contacts with meetings",agreed.length,s.contacts)+ratioBar("Follow-ups completed",s.completed,s.created)+'</div>'+
 '<details class="panel pad secondary"><summary>More activity metrics</summary>'+stats([["Companies contacted",s.companies],["Conversations",group.filter(known).length],["Tasks created",s.created],["Tasks completed",s.completed],["Introductions requested",s.intros],["Repeat interactions",s.repeat],["Pending tasks",s.pending]])+'</details>'+
 (grouped?'<details class="panel pad secondary"><summary>Outstanding tasks · '+outstanding.length+'</summary>'+grouped+'</details>':"")+'</section><section>'+
 (comparison.length?'<h2>Event comparison</h2><div class="panel pad"><small>Collected contacts · Meetings agreed</small>'+comparison.map(t=>'<div class="ratio"><div class="bar"><b>'+events[t.id].name+'</b><span>'+t.contacts+' · '+t.meetings+'</span></div><meter aria-label="Collected contacts" max="'+max+'" value="'+t.contacts+'"></meter></div>').join("")+'</div>':"")+
 countsChart("High-priority contacts by industry",high,x=>x.industry||"Unknown industry")+countsChart("Top customer interests",group.filter(known),x=>norm(x.need))+'</section></div>'+
 (fixed.length&&isDemo()?'<details class="panel pad historical"><summary>Historical snapshot · '+fmt(snapshot)+'</summary>'+manager(fixed)+chart+'</details>':"")
}
function activityClick(action,id){
 const x=records.find(x=>x.id===id)||allTasks(records).find(x=>x.id===id)
 switch(action){
 case "scopeEvent":case "scopeAll":insightAll=action==="scopeAll";render();break
 case "fastFind":capture();break
 case "fast":{
 const text=$("dialog textarea[name=obs]")?.value||""
 stopVoice();dialog.close();capture(x)
 $("dialog textarea[name=obs]").value=text
 break
 }
 case "capture":case "editCapture":case "intro":capture(x,action==="editCapture",action==="intro");break
 case "complete":state.done[id]=!done(x);persist();render();break
 case "changeTask":editTask(x);break
 case "export":exportDialog();break
 default:return false
 }
 return true
}
