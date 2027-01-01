// The participant list and the saved conversations are separate views of the same accounts.
const saved=x=>!!state.notes[x.id]
const actionable=x=>!["pending","dismissed"].includes(x.decision)
const company=x=>accounts[x.account][0]
const source=x=>esc([x.origin||"Local record",x.industry,x.site].filter(Boolean).join(" · "))
const personName=x=>x.contact||x.email||x.phone||x.linkedin||""
const detail=x=>esc([personName(x),x.role].filter(Boolean).join(" · ")||x.industry||"Company only")
const searchText=x=>norm([raw(company(x)),...personFields.map(k=>x[k]),x.industry,x.site,x.country,x.booth,x.facts,x.origin,x.memo].join(" "))
const findRows=(items,q)=>items.filter(x=>searchText(x).includes(norm(q)))
let fitCache,records=[],cfg,filters={},visible=[]
function prepareView(){
 records=pool();cfg=settings();fitCache=new Map()
}
function previous(x){
 return records.filter(y=>y.account===x.account&&known(y)&&y.event!==x.event&&(!x.demo||dateOf(y)<=events[x.event].date))
}
function match(x){
 if(!fitCache.has(x.id))fitCache.set(x.id,classify(x))
 return fitCache.get(x.id)
}
function classify(x){
 const prior=previous(x),notes=records.filter(y=>y.account===x.account&&known(y)&&(!x.demo||dateOf(y)<=events[x.event].date))
 const evidence=[x.facts,x.memo,accounts[x.account][2],...notes.flatMap(y=>[y.need,y.obs,y.signals])].join(" ")
 const test=(key,value)=>terms(cfg[key]).find(k=>k.length<=3?norm(value).split(/[^a-z0-9]+/).includes(norm(k)):norm(value).includes(norm(k)))
 const sector=test("industries",x.industry),feature=test("traits",evidence),signal=test("signals",evidence),excluded=test("exclude",x.industry+" "+evidence),role=test("roles",x.role)
 const reasons=[sector&&"Industry · "+sector,feature&&"Profile · "+feature,signal&&"Signal · "+signal,prior.length&&"Previous conversation"].filter(Boolean)
 const rank=excluded?2:reasons.length>=2?0:reasons.length?1:x.industry||x.facts?2:3
 const person=role?0:!x.role?3:terms(cfg.roles).some(r=>norm(r).split(/\s+/).some(t=>t.length>=4&&norm(x.role).includes(t)))?1:2
 return {rank,person,why:esc(excluded?"Excluded · "+excluded:reasons.join(" · ")||(rank===3?"Industry and commercial signals unknown":"No configured criteria matched")),who:esc(role?"Target title · "+role:person===3?"Job title missing":person===1?"Partial title match · check responsibility":"Outside target roles")}
}
const rank=x=>match(x).rank
const reason=x=>match(x).why
const fit=i=>tag(i,ratings)
const metricBox=values=>'<div class="metrics current">'+values.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join("")+'</div>'
const starButton=x=>'<button aria-label="Shortlist '+company(x)+'" aria-pressed="'+!!x.star+'" data-do="priority '+x.id+'">'+(x.star?"★":"☆")+'</button>'
function prospectDetail(x,f){
 const booth=[x.booth&&"Booth "+x.booth,x.type!=="Unknown"&&x.type,previous(x).length&&"Met before"].filter(Boolean)
 const reason=x.facts?.split("•")[0]||accounts[x.account][2]
 return '<small class="ink">'+ratings[f.rank]+'</small><small>'+((f.rank<2&&reason)?esc(reason):f.why.split(" · ").slice(0,2).join(" · "))+'</small>'+(booth.length?'<small>'+esc(booth.join(" · "))+'</small>':"")
}
function liveRow(x,expanded=false,star=true){
 const f=match(x)
 return '<div class="liveRow"><button data-do="Brief '+x.id+'">'+mark(x.account)+'<span class="info"><b>'+company(x)+'</b><small>'+detail(x)+'</small>'+
 (expanded?'<small>'+esc([x.type,x.attendance,x.booth&&"Booth "+x.booth,inEvent(x)?"":"Previous event"].filter(Boolean).join(" · "))+'</small><span class="pair">Company '+fit(f.rank)+' Contact '+fit(f.person)+'</span><small>'+f.why+' · '+f.who+'</small>':prospectDetail(x,f))+'</span></button>'+(star?starButton(x):"")+'</div>'
}
function lookupField(){
 return '<div class="lookup">'+icon("search")+'<input id="find" type="search" aria-label="Search company or contact" placeholder="Search company or contact"></div><div class="matchlist" id="matches"></div>'
}
function searchHits(value,fast=false){
 return findRows(directory(records),value).slice(0,8).map(x=>btn((fast?"fast ":"Brief ")+x.id,'<span><b>'+company(x)+'</b><small>'+detail(x)+(inEvent(x)?"":" · Previous event")+'</small></span>'+icon("right"),"task")).join("")+
 (fast?"":btn("createNow",icon("plus")+"Add “"+esc(value)+"”","task"))
}
function live(){
 if(!ev)return welcome()
 const list=directory(records.filter(inEvent)),recent=records.filter(x=>inEvent(x)&&saved(x))
 const clock=ev.clock||(ev.date===todayISO()?new Date().toTimeString().slice(0,5):"00:00")
 const planned=rows.filter(x=>x.time&&!saved(x)&&!recent.some(r=>identity(r)===identity(x))&&(ev.clock||ev.date>=todayISO())&&x.time>=clock)
 const next=planned[0],priority=list.filter(x=>identity(x)!==(next&&identity(next))&&(x.star||!known(x)&&rank(x)===0)).sort(compareFit).slice(0,4)
 const stats=summary(records.filter(inEvent)),tasks=allTasks(records).filter(openTask),count=tasks.filter(overdueToday).length
 const agenda=planned.length>1?'<h2>Conversation plan</h2><div class="panel schedule">'+planned.slice(1).map(x=>btn("Brief "+x.id,'<time>'+x.time+'</time><i></i><span>'+company(x)+'</span>',"slot")).join("")+'</div>':""
 const log=recent.length?'<h2>Recent conversations</h2><div class="panel">'+recent.slice(0,4).map(x=>btn("Actions "+x.id,'<span><b>'+company(x)+'</b><small>'+esc(x.obs||x.outcome||"Conversation")+'</small></span>'+icon("right"),"task")).join("")+'</div>':""
 return `<div class="grid fieldgrid workspace"><section>
 <div class="bar"><h1>Live Event</h1>${btn("quick",icon("plus")+"New event")}</div>${lookupField()}
 <div class="livebuttons">${btn("Scan",icon("scan")+"Scan QR","primary")}${btn("Card",icon("card")+"My Business Card","primary")}${btn("fastFind",icon("mic")+"Quick Capture","outline")}${btn("Radar",icon("radar")+"Event Radar","outline")}${btn("Contacts",icon("user")+"Contacts","outline")}${btn("Follow-up",icon("clock")+"Follow-up Tasks <b title='Due across events'>"+count+"</b>","outline")}</div>
 ${metricBox([["Contacts collected",stats.contacts],["Companies contacted",stats.companies],["Priority prospects",stats.high],["Pending · all events",tasks.length]])}
 <div class="bar"><small>${fmt(ev.date)}</small>${btn("export","Export CSV "+icon("arrow"))}</div>
 ${next?btn("Brief "+next.id,'<time>Next<b>'+next.time+'</b></time><span><b>'+company(next)+'</b><small>'+detail(next)+'</small></span>'+icon("right"),"upnext"):""}
 ${priority.length?'<div class="bar"><h2>Priority prospects</h2>'+btn("Radar","See all "+icon("arrow"))+'</div><div class="panel">'+priority.map(x=>liveRow(x)).join("")+'</div>':""}
 </section><section><small>${ev.clock?"Demo replay · ":""}${fmt(ev.date)}</small>${agenda+log}
 ${!list.length?'<div class="tip"><b>Start with a name</b><p>Add a contact or log a conversation now. You can fill in the details later.</p>'+btn("Radar","Import a list "+icon("arrow"))+'</div>':""}
 ${isDemo()?'<p class="hint">Fictional practice event. Create a new event for your own contacts and tasks.</p>':""}</section></div>`
}
function compareFit(x,y){return Number(!!y.star)-Number(!!x.star)||rank(x)-rank(y)||match(x).person-match(y).person||company(x).localeCompare(company(y))}
function radar(){
 const contacts=page==="Contacts",list=directory(records)
 const field=(k,l,options)=>dropdown(l,k,options,filters[k])
 return btn("Live Event",icon("back")+"Live Event")+'<div class="bar">'+title(contacts?"Contacts":"Event Radar")+btn("add",icon("plus")+"Add contact","primary")+'</div>'+
 '<div class="bar">'+btn("export","Export CSV")+(!contacts?btn("import","Import CSV","outline"):btn("Radar","Event Radar"))+'</div>'+
 (!contacts?importTools():"")+
 '<div class="lookup">'+icon("search")+'<input type="search" id="radarSearch" aria-label="Search directory" placeholder="Search company or contact" value="'+esc(filters.q||"")+'"></div>'+
 '<div id="filters"><div class="fields">'+field("scope","List",contacts?["All events","Current event","Previous events"]:["Current event","All events","Previous events"])+field("order","Sort",["Priority","Company","Contact","Last interaction"])+'</div>'+
 '<details class="panel pad"><summary>Filters &amp; shortlist</summary><div class="fields">'+field("fit","Company",["All",...ratings])+field("person","Decision-maker",["All",...ratings])+field("sector","Industry",["All",...new Set(list.map(x=>x.industry).filter(Boolean))])+field("type","Participant type",["All",...types])+field("history","Relationship",["All","Met before","New"])+field("met","Contacted at event",["All","Already contacted","Not yet contacted"])+field("star","Shortlist",["All","Shortlisted"])+field("attendance","Attendance",["All",...attendance])+'</div>'+btn("clear","Clear filters")+'</details></div><div id="radarResults">'+radarResults()+'</div>'
}
function radarResults(){
 const f=filters,scope=f.scope||(page==="Contacts"?"All events":"Current event")
 const accepts=(k,v)=>!f[k]||f[k]==="All"||f[k]===v
 const source=records.filter(x=>scope==="All events"||(scope==="Current event")===inEvent(x))
 const results=findRows(source,f.q).filter(x=>{
 const fit=match(x),met=records.some(y=>y.event===x.event&&identity(y)===identity(x)&&(known(y)||y.attendance==="Met"))
 return (page!=="Contacts"||x.person)&&accepts("fit",ratings[fit.rank])&&accepts("person",ratings[fit.person])&&accepts("sector",x.industry)&&accepts("type",x.type)&&accepts("history",previous(x).length?"Met before":"New")&&accepts("met",met?"Already contacted":"Not yet contacted")&&accepts("star",x.star?"Shortlisted":"")&&accepts("attendance",x.attendance)
 })
 visible=directory(results)
 const last=x=>dateOf(records.find(y=>identity(y)===identity(x)&&known(y))||{logged:"0000"})
 visible.sort(f.order==="Company"?(x,y)=>company(x).localeCompare(company(y)):f.order==="Contact"?(x,y)=>personName(x).localeCompare(personName(y)):f.order==="Last interaction"?(x,y)=>last(y).localeCompare(last(x)):compareFit)
 return '<div class="bar"><h2>'+visible.length+' results</h2>'+btn("clear","Reset")+'</div><div class="panel radar">'+(visible.map(x=>liveRow(x,true)).join("")||empty("No matches. Add a contact or change the list."))+'</div>'
}
function memory(x){
 const last=(inEvent(x)?previous(x):records.filter(y=>y.account===x.account&&known(y)&&!inEvent(y)))[0],opp=opportunities.find(o=>o.account===x.account&&o.created<=events[x.event].date)
 return '<section class="memory"><div class="bar"><h2>Relationship Memory</h2>'+btn("History "+x.id,"History "+icon("arrow"))+'</div>'+
 (last?'<b>You have met this company before.</b><small>'+events[last.event].name+' · '+fmt(dateOf(last))+'</small><p>'+esc(last.need||last.obs||last.outcome||"Conversation")+'</p>'+(openTask(last)?'<small>Outstanding · '+esc(last.action)+'</small>':""):'<small>No earlier event conversation recorded.</small>')+
 (opp?'<p>'+opp.id+' · '+money(opp.value)+(opp.won&&opp.won<=events[x.event].date?" won":" open")+' ACV</p>':"")+'</section>'
}
function quickBrief(){
 const f=match(m),intro=f.rank<2&&f.person>=2,plan=origin==="Prepare",qs=cfg.starters.split("\n").filter(Boolean)
 const question=intro?cfg.ask:!state.preferences[industry()]&&a[7]||qs[0]
 const action=intro?"Ask for an introduction to the "+cfg.intro+".":openTask(m)?m.action:"Check priorities and agree a next step."
 return btn(origin,icon("back")+" "+origin)+
 '<div class="heading">'+mark(m.account)+'<div>'+title(a[0])+'<small>'+esc(m.industry||"Industry unknown")+' · '+events[m.event].name+'</small></div></div>'+
 `<div class="grid fieldgrid"><section class="briefmain">
 <div class="bar"><b>Company</b>${fit(f.rank)}</div><p>${f.why}</p>
 <div class="bar"><b>${esc(personName(m)||"Contact")}</b>${fit(f.person)}</div><small>${esc(m.role||"Role unknown")} · ${f.who}</small>
 <p>Look for · ${esc(cfg.intro)}</p>
 <div class="opener"><small>Conversation starter</small><strong>${esc(question)}</strong></div>
 <p><b>Next</b> · ${esc(action)}</p><div class="briefbuttons">${plan?btn("plan "+mid,"Plan conversation","primary")+btn("star "+mid,m.star?"Shortlisted":"Shortlist","outline"):btn("capture "+mid,icon("note")+"Quick Capture","primary")+btn("Actions "+mid,icon("bolt")+"Quick Actions","outline")}</div>
 <div class="bar">${btn("intro "+mid,"Find an introduction")}${askButton(m)}</div>
 </section><section>${memory(m)}
 <div class="actions">${btn("editContact "+mid,"Edit contact")}${m.person?btn("Person "+mid,"Contact history"):""}${!inEvent(m)?btn("join "+mid,"Add to current event","outline"):""}${!m.anonymous&&inEvent(m)?btn("colleague "+mid,"Add colleague"):""}</div>
 <details class="panel pad"><summary>Contact &amp; source</summary>${esc([m.email,m.phone,m.linkedin,m.country].filter(Boolean).join(" · ")||"Contact details missing")}<p>${esc([m.type,m.attendance,m.booth].filter(Boolean).join(" · "))}</p>${source(m)}<p>${esc(m.memo||"")}</p></details>
 <details class="panel pad"><summary>Evidence &amp; more questions</summary>
 <h3>${m.demo?"Fictional evidence":"Recorded information"}</h3>${esc(m.facts||"")} ${a[2]||""}<p>${a[4]||esc(m.obs||"No additional evidence. Websites are not analysed.")}</p>
 <b>Hypothesis</b> · ${a[3]||"Check for "+p.challenges+". Verify before proposing a solution."}
 <p>Potential fit · ${a[6]!==undefined?p.solutions[a[6]]:p.solutions.join(", ")}</p><small>Unknown · ${a[5]||"Budget, timing and decision process"}</small>
 <ol>${qs.map(q=>"<li>"+esc(q)+"</li>").join("")}</ol><small>Buyers · ${esc(cfg.roles)}<br>Measure · ${p.metrics}</small></details>
 ${known(m)&&m.decision!=="dismissed"?btn((actionable(m)?"Draft ":"Next ")+mid,"Review follow-up"):""}</section></div>`
}
const choices=["Arrange a follow-up meeting","Prepare a relevant demonstration","Request additional information","Propose a small diagnostic review","Reconnect later","Do not pursue"]
function actionInputs(v){
 return input("Next action","action",v.action||"","text",'list="actionList" placeholder="Suggest from note"')+'<datalist id="actionList">'+choices.map(t=>'<option>'+t+'</option>').join("")+'</datalist>'+input("Follow-up date","date",v.date,"date",'')+'<label class="agreed"><input type="checkbox" name="agreed" '+(v.agreed?"checked":"")+'>Customer agreed to this step</label>'
}
function nextAction(){
 return btn("Live Event",icon("back")+" Live Event")+title("Next Best Action",a[0]+" · Conversation saved")+
 `<div class="grid"><section class="panel pad">${suggest()}<h2>${esc(m.action)}</h2><p>${esc(m.why)}</p><p>Follow-up · ${fmt(m.date)}</p><small>${m.agreed?"Customer agreement recorded":"Proposed only · no agreement recorded"}</small>
 <div class="actions">${btn("accept",icon("check")+"Accept","primary")}${btn("editAction","Edit","outline")}${btn("dismiss","Dismiss")}</div><small>Accept adds this step to Follow-up. Dismiss keeps the note only.</small></section>
 <section class="tip"><b>Observation</b><p>${esc(m.obs)}</p>${m.need?"Interest · "+esc(m.need)+"<br>":""}${btn("editCapture "+mid,"Edit details")}</section></div>`
}
function decide(decision){
 state.notes[mid].decision=decision
 if(decision==="accepted"&&m.action===choices[5])state.done[mid]=true
 navigate(decision==="accepted"?(m.action===choices[5]?"Follow-up":"Draft"):"Live Event",mid)
}
function editAction(){
 formBox("Edit next action",actionInputs(m),"Review action",v=>{
 if(!v.action||!v.date)return "Enter an action and date."
 Object.assign(state.notes[mid],v,{agreed:v.agreed||"",why:"Edited by seller.",decision:"pending"})
 navigate("Next",mid)
 })
}
function statusText(x){
 if(x.decision==="dismissed")return "Dismissed"
 if(x.decision==="pending")return "Awaiting review"
 if(x.agreed||(!saved(x)&&x.account==="A05"))return "Customer agreed"
 return "Seller planned"
}

function fieldClick(action,id){
 const x=records.find(x=>x.id===id)
 switch(action){
 case "clear":filters={};render();break
 case "priority":{const y=attend(x);state.plans[y.id]={...state.plans[y.id],star:!y.star};persist();render();break}
 case "editContact":contactForm(x);break
 case "join":navigate("Brief",attend(x).id);break
 case "colleague":contactForm(x,"",true);break
 case "createNow":contactForm(null,$("#find").value.trim());break
 case "accept":decide("accepted");break
 case "dismiss":decide("dismissed");break
 case "editAction":editAction();break
 default:return false
 }
 return true
}
document.addEventListener("input",({target:t})=>{
 if(t.id==="find")$("#matches").innerHTML=t.value.trim()?searchHits(t.value):""
 if(t.id==="radarSearch"){filters.q=t.value;$("#radarResults").innerHTML=radarResults()}
 if(t.closest("#filters")){filters[t.name]=t.value;$("#radarResults").innerHTML=radarResults()}
})
document.addEventListener("keydown",e=>{
 if(e.key==="Enter"&&e.target.id==="find")$("#matches button")?.click()
})
