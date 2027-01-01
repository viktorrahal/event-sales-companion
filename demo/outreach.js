// Additional tasks reference a contact row without creating another conversation.
function saveReminder(x,action,date,key=uid()){
 const old=state.reminders[key]
 const id=old?.id||uid()
 if(old&&(old.date!==date||old.action!==action))delete state.done[id]
 state.reminders[key]={...old,id,reminder:key,parent:x.id,action,date,logged:old?.logged||activityDay(x.event),priority:old?.priority||priorityOf(x),agreed:old?.agreed||false}
}
function remindersFor(group){
 const parents=new Map(group.map(x=>[x.id,x]))
 return Object.values(state.reminders).filter(t=>parents.has(t.parent)).map(t=>({...parents.get(t.parent),...t,decision:"accepted",local:false,obs:""}))
}
const allTasks=group=>[...group.filter(task),...remindersFor(group)]
const salesEvents=group=>state.salesLog.filter(y=>group.some(x=>x.id===y.parent))
function agreedRows(group){
 const rows=group.filter(x=>known(x)&&x.outcome==="Meeting agreed")
 for(const entry of salesEvents(group).filter(y=>y.label==="Meeting agreed")){
 const x=group.find(r=>r.id===entry.parent)
 if(x&&!rows.some(y=>identity(y)===identity(x)&&x.event===y.event))rows.push(x)
 }
 return rows
}
function logSales(x,label,description=""){
 const row=attend(x)
 state.salesLog.push({id:uid(),parent:row.id,label,description,date:activityDay()})
 persist()
}
function addHistory(timeline,group){
 for(const y of salesEvents(group)){
 const x=group.find(x=>x.id===y.parent)
 timeline.push([y.date,esc(y.label),events[x.event].name+' · '+detail(x)+'<p>'+esc(y.description)+'</p>'])
 }
 for(const y of remindersFor(group))timeline.push([y.date,taskGroup(y)+" · Reminder",esc(y.action)+" · "+statusText(y)+btn("Follow-up","View tasks")])
 for(const x of group.filter(known)){
 const row=timeline.find(t=>t[2].includes('data-do="editCapture '+x.id+'"'))
 if(row)row[2]+=(x.signals?'<small>Reported signals · '+esc(x.signals)+'</small>':"")+(x.material?'<small>Material · '+esc(x.material)+'</small>':"")+(x.original&&x.original!==x.obs?'<details><summary>Original note</summary><p>'+esc(x.original)+'</p></details>':"")
 }
}
const categories=["Company presentation","Product presentation","Product demo","Customer case","Industry-specific case","Product information","ROI calculator","Meeting booking link","Other"]
const modes={slides:"Presentation",demo:"Product demo",booking:"Meeting booking link",invite:"Meeting invitation",any:"Sales material"}
const areaKey=()=> (isDemo()?"demo-":"local-")+industry()
const practiceResources=()=>[
 ["Catalogue workflow demo",2,"demo","English","Product enrichment and approvals"],
 ["Commerce overview",1,"presentation","English","A short introduction to the product"],
 ["Book a discovery call",7,"booking","English","A 20-minute product conversation"],
 ["Produktdemo",2,"sv-demo","Swedish","Produktinformation för flera marknader"]
].map(([name,i,slug,language,description])=>({id:"ex"+slug,name,category:categories[i],language,description,url:"https://sales.example/"+slug,favourite:slug!=="sv-demo",profile:industry()}))
const library=()=>state.libraries[areaKey()]??(isDemo()?practiceResources():[])
function resourcesFor(mode){
 return library().filter(r=>mode==="any"||mode==="slides"&&categories.slice(0,2).includes(r.category)||r.category===modes[mode]).sort((a,b)=>Number(b.favourite)-Number(a.favourite))
}
function safeResource(url){
 try{
 const u=new URL(url)
 return validSite(url)&&/^https?:\/\//i.test(url)&&!u.username&&!u.password&&u.hostname.includes(".")&&!/[\s<>"\\]/.test(url)&&
 (isDemo()||!/(^|\.)(example|invalid|test|local(?:host)?|example\.(com|org|net))\.?$/i.test(u.hostname))
 }catch{return false}
}
function resourceForm(id="",mode="",back=false){
 const v=library().find(r=>r.id===id)||{category:mode==="slides"?categories[1]:modes[mode]||categories[0],language:"English"}
 formBox(v.id?"Edit resource":"Add resource",'<small>'+p.name+' · '+(isDemo()?"Demo only":"Local library")+'</small>'+
 input("Resource name","name",v.name||"")+dropdown("Category","category",categories,v.category)+
 '<label>Resource URL<input type="url" required name="url" maxlength="1800" value="'+esc(v.url||"")+'" placeholder="https://"></label>'+
 input("Language","language",v.language)+optional("Short description","description",v)+
 '<label class="agreed"><input type="checkbox" name="favourite" '+(v.favourite?"checked":"")+'>Favourite · show first</label><small>Check that the intended recipient has access.</small>',"Save resource",n=>{
 if(!n.name||!n.language||!safeResource(n.url))return "Enter a name, language and valid HTTP or HTTPS link. Local resources cannot use example domains."
 const item={...n,profile:industry(),id:v.id||uid(),favourite:!!n.favourite}
 state.libraries[areaKey()]=[item,...library().filter(r=>r.id!==v.id)]
 persist()
 if(back){mailMode="any";selectedResource=item.id;navigate("Email",mid)}
 else showLibrary()
 })
}
function showLibrary(){
 render();$("#library").open=true;$("#library").scrollIntoView({block:"start"})
}
function contentLibrary(){
 return '<details id="library"><summary>'+icon("slides")+'Sales Content Library</summary><div class="bar"><small>'+p.name+'</small>'+btn("newResource",icon("plus")+"Add resource","outline")+'</div>'+
 (isDemo()?'<p class="demoNote">Fictional links · Practice only</p>':"")+
 (library().map(r=>'<article class="asset"><b>'+(r.favourite?"★ ":"")+esc(r.name)+'</b><small>'+esc(r.category)+" · "+esc(r.language)+'</small><small>'+esc(r.description)+'</small><div class="bar"><small>'+esc(r.url)+'</small>'+btn("editResource "+r.id,"Edit")+btn("deleteResource "+r.id,"Delete")+'</div></article>').join("")||'<p>Add your own links before sharing material.</p>')+
 btn("newResource booking",icon("link")+"Add personal booking link")+'</details>'
}
const mailDefaults={
 English:{subject:"Great meeting you at {event}",body:"Hi {first},\n\nIt was good to meet you at {event}.{topic}\n\n{resource}\n\n{next}\n\nBest regards,\n{seller}"},
 Swedish:{subject:"Tack för samtalet på {event}",body:"Hej {first},\n\nTack för ett trevligt samtal på {event}.{topic}\n\n{resource}\n\n{next}\n\nVänliga hälsningar,\n{seller}"}
}
const mailPrefs=()=>state.mailSettings[areaKey()]||{}
function templateSettings(){
 const prefs=mailPrefs()
 return '<details><summary>'+icon("Follow-up")+'Email Templates</summary><form id="mailPrefs">'+
 dropdown("Preferred language","language",["English","Swedish"],prefs.language)+optional("Sender name · defaults to shared card name","seller",prefs)+
 ["English","Swedish"].map(l=>'<details><summary>'+l+'</summary>'+input("Subject",l+"Subject",prefs[l+"Subject"]||mailDefaults[l].subject)+'<label>Message<textarea rows="9" name="'+l+'Body" required>'+esc(prefs[l+"Body"]||mailDefaults[l].body)+'</textarea></label></details>').join("")+
 '<small>Available fields · {first} {company} {event} {topic} {resource} {next} {seller}</small><button class="primary">Save templates</button></form></details>'
}
function salesSettings(){
 return '<div class="bar">'+title("Settings")+'<small>'+p.name+'</small></div><div class="panel pad settings16">'+
 '<details><summary>'+icon("card")+'My Business Card</summary>'+btn("Card","View or edit "+(isDemo()?"practice":"personal")+" card "+icon("arrow"))+'</details>'+
 '<details id="targeting"><summary>'+icon("radar")+'Sales Profile &amp; Targeting</summary>'+btn("custom","Create profile","outline")+rules()+'</details>'+
 contentLibrary()+templateSettings()+assistantSettings()+'</div><section class="danger"><small>Remove local data, including saved cards, resources and profiles.</small>'+btn("reset",icon("reset")+" Reset all data")+'</section>'
}
document.addEventListener("submit",e=>{
 if(e.target.id!=="mailPrefs")return
 e.preventDefault();state.mailSettings[areaKey()]=Object.fromEntries(new FormData(e.target));persist();toast("Email settings saved")
})
function contactActions(){
 const choices=[["capture","mic","Capture notes"],["slides","slides","Send presentation"],["demo","play","Send demo"],["booking","link","Share booking link"],["schedule","clock","Schedule follow‑up"],["History","History","View history"]]
 const booking=resourcesFor("booking")[0]
 const previous=salesEvents(records.filter(x=>identity(x)===identity(m)&&inEvent(x))).filter(y=>meetingStates.includes(y.label)).at(-1)
 return '<section class="actionView">'+btn("Brief "+mid,icon("back")+"Company brief")+
 '<div class="heading">'+mark(m.account)+'<div>'+title(company(m))+'<small>'+detail(m)+'</small></div></div>'+
 '<div class="bar"><small>'+esc(m.email||"No email saved")+'</small>'+btn("editContact "+mid,m.email?"Edit contact":"Add email")+'</div>'+
 '<section class="panel pad"><div class="bar"><h2>Quick Actions</h2>'+askButton(m)+'</div><div class="tiles16">'+
 choices.map(([a,i,l])=>btn(a+" "+mid,icon(i)+l,a==="capture"?"primary":"outline")).join("")+'</div>'+
 '<div class="bar">'+btn("any "+mid,icon("slides")+"Other material")+btn("intro "+mid,"Find an introduction")+'</div></section>'+
 '<section class="panel pad meetingBox"><h2>Meetings</h2><small>'+esc(previous?.label||(m.outcome==="Meeting agreed"?"Meeting agreed":"No status recorded"))+'</small>'+
 '<div class="actions">'+btn("invite "+mid,icon("Follow-up")+"Prepare invitation")+
 (booking?btn("copyBooking",icon("copy")+"Copy booking link"):btn("newResource booking","Add booking link"))+btn("meeting "+mid,"Record meeting status","outline")+'</div></section>'+
 (m.material?'<small>Requested · '+esc(m.material)+'</small>':"")+aiNotes(m)+'</section>'
}
const meetingStates=["Meeting proposed","Booking link shared","Meeting agreed","Meeting completed"]
function meetingStatus(x){
 formBox("Record meeting status",'<p>'+company(x)+' · '+ev.name+'</p>'+dropdown("Confirmed by you","label",meetingStates,"Meeting proposed")+
 '<small>No availability check or invitation is sent.</small>',"Confirm status",v=>{
 logSales(x,v.label);render();toast("Status saved to history")
 })
}
function scheduleTask(x){
 formBox("Schedule follow-up",'<p>'+company(x)+' · '+ev.name+'</p>'+input("Reminder","action","Follow up about a meeting")+input("Date","date",nextDay(activityDay()),"date"),"Save reminder",v=>{
 if(!v.action)return "Enter a reminder."
 if(allTasks(records).some(y=>inEvent(y)&&identity(y)===identity(x)&&openTask(y)&&norm(y.action)===norm(v.action)&&y.date===v.date))return "This reminder is already scheduled."
 saveReminder(attend(x),v.action,v.date);navigate("Follow-up")
 })
}
let mailMode,selectedResource
function draftMail(x,r,language,topic=""){
 const sv=language==="Swedish",pref=mailPrefs(),name=fullName(sharedCard())
 const data={first:x.contact?.trim().split(/\s+/)[0]||(sv?"":"there"),company:x.anonymous?"":raw(company(x)),event:raw(ev.name),
 topic:topic.trim()?" "+topic.trim():"",seller:pref.seller||name,
 resource:r?(sv?"Här är länken till ":"Here’s the link to ")+r.name+"\n"+r.url:(sv?"Skulle du vilja boka ett kort möte?":"Would you be interested in a short meeting?"),
 next:r?.category===categories[7]?(sv?"Välj gärna en tid som passar dig.":"Please choose a time that works for you."):!r?(sv?"Vilken tid passar dig?":"What time would suit you?"):(sv?"Vill du diskutera hur det kan fungera för er?":"Would you like to discuss how this could work for your team?")}
 const fill=s=>s.replace(/\{(\w+)\}/g,(token,k)=>Object.hasOwn(data,k)?data[k]:token).replace(/^Hej ,/,"Hej,").trim()
 let body=fill(pref[language+"Body"]||mailDefaults[language].body)
 if(r&&!body.includes(r.url))body+="\n\n"+r.url
 return {subject:fill(pref[language+"Subject"]||mailDefaults[language].subject),body}
}
function emailView(){
 const items=resourcesFor(mailMode),r=items.find(r=>r.id===selectedResource)||items[0]
 const head='<section class="actionView">'+btn("Actions "+mid,icon("back")+"Quick Actions")+'<div class="bar">'+title("Instant Email")+'<small>'+company(m)+'</small></div>'
 if(!r&&mailMode!=="invite")return head+'<div class="panel pad"><p>Add a link for '+esc(modes[mailMode].toLowerCase())+' to continue.</p>'+btn("setupMail "+mailMode,"Add resource","primary")+'</div></section>'
 const language=mailPrefs().language||(r?.language==="Swedish"?"Swedish":"English"),v=draftMail(m,r,language)
 return head+(isDemo()?'<p class="demoNote">Practice only · Email handoff disabled</p>':'<small>Check the recipient and link access before sharing.</small>')+
 '<form id="instant" class="panel pad"><div class="fields">'+(r?'<label>Resource<select name="resource">'+items.map(t=>'<option value="'+t.id+'" '+(r.id===t.id?"selected":"")+'>'+esc(t.name+" · "+t.language)+'</option>').join("")+'</select></label>':"")+
 dropdown("Language","language",["English","Swedish"],language)+'</div>'+input("Recipient","to",m.email||"","email")+input("Subject","subject",v.subject)+
 '<details><summary>Include conversation details</summary><label>Customer-facing sentence<textarea name="topic" rows="2"></textarea></label>'+
 (m.need?'<label class="agreed"><input type="checkbox" name="topicOK">Include confirmed interest · '+esc(m.need)+'</label>':"")+
 '<small>Apply replaces message edits. Internal notes stay private.</small><button type="button" class="link" data-do="rebuild">Apply to message</button></details>'+
 '<label>Message<textarea rows="10" name="message">'+esc(v.body)+'</textarea></label><p role="status" id="mailStatus"></p></form>'+
 '<div class="mailButtons">'+(isDemo()?"":btn("openMail",icon("send")+"Open email app","primary"))+btn("copyMail",icon("copy")+"Copy message","outline")+(r?btn("copyLink","Copy resource link"):"")+
 btn("sent","Mark as sent","outline")+'</div><small>Confirm only after sending. No delivery tracking.</small></section>'
}
function mailValues(){
 const data=Object.fromEntries(new FormData($("#instant")))
 data.resource=library().find(r=>r.id===data.resource)
 return data
}
function refreshMail(){
 const d=mailValues(),form=$("#instant").elements
 const topic=[d.topicOK?(d.language==="Swedish"?"Vi pratade om ":"We discussed ")+m.need+".":"",d.topic].filter(Boolean).join(" ")
 const next=draftMail(m,d.resource,d.language,topic)
 form.subject.value=next.subject;form.message.value=next.body
 $("#mailStatus").textContent=""
}
document.addEventListener("change",e=>{if(e.target.matches("#instant select")){
 if(e.target.name==="resource"&&["English","Swedish"].includes(mailValues().resource?.language))$("#instant").elements.language.value=mailValues().resource.language
 refreshMail()
 }})
document.addEventListener("submit",e=>{if(e.target.id==="instant")e.preventDefault()})
function mailLink(d){
 if(!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(d.to)||/[\r\n]/.test(d.subject)||!d.subject.trim()||!d.message.trim())return ""
 if(!isDemo()&&(/@(.*\.)?(example|invalid|test|example\.(com|org|net))$/i.test(d.to)||[...d.message.matchAll(/https?:\/\/\S+/gi)].some(([url])=>!safeResource(url))))return ""
 return "mailto:"+encodeURIComponent(d.to).replace("%40","@")+"?subject="+encodeURIComponent(d.subject)+"&body="+encodeURIComponent(d.message.replace(/\r?\n/g,"\r\n"))
}
async function copyText(text){
 try{await navigator.clipboard.writeText(text);toast("Copied")}
 catch{modal(["Copy manually",'<textarea id="manualCopy" readonly rows="9">'+esc(text)+'</textarea>']);$("#manualCopy").select()}
}
function outreachClick(action,id){
 const x=records.find(y=>y.id===id)
 if(Object.hasOwn(modes,action)){mailMode=action;selectedResource=null;navigate("Email",id);return true}
 switch(action){
 case "newResource":resourceForm("",id);break
 case "setupMail":resourceForm("",id,true);break
 case "editResource":resourceForm(id);break
 case "deleteResource":modal(["Delete resource?",'<p>'+esc(library().find(y=>y.id===id).name)+'</p>'+btn("removeAsset "+id,"Delete","primary")+btn("close","Cancel")]);break
 case "removeAsset":state.libraries[areaKey()]=library().filter(r=>r.id!==id);persist();dialog.close();showLibrary();break
 case "schedule":scheduleTask(x);break
 case "meeting":meetingStatus(x);break
 case "copyBooking":copyText(resourcesFor("booking")[0].url);break
 case "copyLink":copyText(mailValues().resource.url);break
 case "copyMail":copyText(mailValues().message);break
 case "rebuild":refreshMail();break
 case "openMail":{
 if(isDemo())break
 const uri=mailLink(mailValues())
 if(!uri){$("#mailStatus").textContent="Check recipient, subject, message and resource links.";break}
 $("#mailStatus").textContent="Email app requested. Sending is unconfirmed."
 window.location.href=uri;break
 }
 case "sent":{
 const d=mailValues()
 if(!mailLink(d)){$("#mailStatus").textContent="Check recipient, subject and message first.";break}
 logSales(m,d.resource?.category===categories[7]&&d.message.includes(d.resource.url)?"Booking link shared":"Email marked as sent",d.subject)
 navigate("Actions",mid);toast(isDemo()?"Practice activity recorded":"Recorded your confirmation");break
 }
 default:return false
 }
 return true
}
