const $=s=>document.querySelector(s), dialog=$("dialog")
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;")
const fmt=d=>new Date(d+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})
const money=n=>n===null?"Unavailable":(n<0?"−":"")+"£"+Math.abs(n).toLocaleString("en-GB",{maximumFractionDigits:2})
const nav=["Prepare","Live Event","Follow-up","Insights"],labels=["High relevance","Verify first","Not now"],outcomes=["Problem confirmed","Verify first","Not a fit"]
let focusId=null,origin="Live Event",page="Live Event",mid="M01",filter=-1,query="",ev,p,ids,rows,m,a,timer
function btn(action,label,cls="link"){return `<button class="${cls}" data-do="${action}">${label}</button>`}
const go=(target,id)=>target+" "+id
const tag=(i,arr=labels)=>`<span class="tag s${i}">${arr[i]}</span>`
const title=(t,sub="")=>`<h1>${t}</h1>${sub?"<p>"+sub+"</p>":""}`
const suggest=()=>'<small class="sim">'+icon("spark")+' Simulated suggestion</small>'
function select(type,items,current,display){return `<label class="picker">${display}${icon("down")}<select aria-label="${type}" id="${type}">${items.map(([id,text])=>`<option value="${id}" ${current===id?"selected":""}>${text}</option>`).join("")}</select></label>`}

function render(){
 ev=events[state.event];p=profiles[industry()];ids=eventIds();prepareView()
 rows=replay().filter(x=>x.event===state.event).sort((x,y)=>(x.time||"99").localeCompare(y.time||"99"))
 m=replay().find(x=>x.id===focusId)||rows.find(x=>x.id===mid)||rows[0];mid=m?.id;a=accounts[m?.account]
 const active=({Actions:"Live Event",Email:"Follow-up",Card:"Live Event",Scan:"Live Event",Review:"Live Event",Contacts:"Live Event",Person:"Live Event",Next:"Live Event",Radar:"Live Event",Accounts:"Live Event",Brief:origin,Draft:"Follow-up",Pilot:"Follow-up",History:"Insights"})[page]||page
 const navigation=nav.map(k=>btn(k,icon(k)+k,k===active?"active":"")).join("")
 const profile=select("Industry",Object.entries(profiles).map(([k,v])=>[k,v.name+" · "+v.example]),industry(),icon("layers")+'<strong>'+p.name+'</strong>')
 const logo='<svg aria-hidden="true" viewBox="0 0 40 40"><path fill="currentColor" d="M1 7h38L27 17H1zM1 21h23L12 32H1z"/></svg>'
 $("#app").innerHTML=`<aside><button data-do="Welcome" class="brand">${logo}Event Sales<br>Companion</button><nav>${navigation}</nav></aside>
 <header class="compact"><button aria-label="Event Sales Companion · Select event" data-do="Welcome">${logo}</button>
 ${ev?eventChoice():btn("Welcome","Select event","link")}
 ${profile}<div class="demo">${isDemo()?"DEMO · Fictional":"Local only"}</div><button aria-label="Settings" title="Settings" data-do="Config">${icon("settings")}</button></header>
 <main>${temporary?"<p>Storage unavailable. Changes last only in this tab.</p>":""}
 ${({Actions:contactActions,Email:emailView,Card:cardView,Scan:scanner,Review:reviewScan,Welcome:welcome,Prepare:prep,"Live Event":live,Contacts:radar,Person:historyView,"Follow-up":tasks,History:historyView,Insights:insights,Brief:quickBrief,Next:nextAction,Radar:radar,Draft:draft,Pilot:pilot,Config:()=>config(),Custom:()=>config(true)})[page]()}</main>
 <nav class="bottom">${navigation}</nav>`
}
function empty(t){return '<p class="pad">'+t+'</p>'}
function heading(t){return '<div class="heading">'+mark(m.account)+'<div>'+title(a[0])+'<small>'+(esc(m.role)||"Role unknown")+' · '+t+'</small></div></div>'}

function modal(content){
 dialog.innerHTML='<div class="bar"><h2>'+content[0]+'</h2>'+'<button class="close" aria-label="Close" data-do="close">'+icon("close")+'</button>'+'</div>'+content[1]
 dialog.showModal()
}
function draft(){
 const d=getDraft(m),stale=d.sig!==signature(m)
 return btn("Follow-up",icon("back")+" All follow-up")+heading(events[m.event].name+" · "+fmt(m.date))+`
 <div class="grid"><section class="panel pad"><small>Local template · Review before copying</small><div class="bar"><h2>Follow-up draft</h2>${askButton(m)}</div>
 ${stale?'<p class="warn">Note changed. Refresh to replace this draft with the updated observation and action.</p>':""}
 <textarea id="body" aria-label="Follow-up draft" rows="9">${esc(d.body)}</textarea>
 <div class="actions">${btn("refresh",icon("reset")+" Refresh draft","link")}${btn("copy","Copy draft","outline")}<button class="primary" data-do="review" ${stale||!d.body.trim()?"disabled":""}>${icon("check")}${d.reviewed?"Reviewed":"Mark reviewed"}</button></div><small>Refresh replaces your edits. Nothing will be sent.</small></section>
 <section class="panel pad">${m.outcome?esc(m.outcome):tag(m.status,outcomes)}<p>${esc(m.obs)}</p><h3>Relevance</h3>${reason(m)}<h3>Still to verify</h3>${a[5]||"Scope, timing and buyer priorities"}<h3>Next step · ${statusText(m)}</h3>${esc(m.action)}<br><div class="actions">${btn("editCapture "+mid,"Edit note "+icon("note"))}${btn("History "+mid,"Account history")}${btn("done",done(m)?"Reopen follow-up":"Mark completed","outline")}</div><hr>
 ${(m.status===0||m.interest==="High")&&p.allowPilot?btn("Pilot "+mid,"Open pilot scenario "+icon("arrow"),"primary"):"<p>Validate the problem and scope before proposing a pilot.</p>"} </section></div>`
}

function stats(items){return items.map(([l,v])=>'<div class="stat"><span>'+l+'</span><strong>'+v+'</strong></div>').join("")}
function results(){
 const r=calculate(state.values)
 return r?stats([["Hours / launch",+r.launch.toFixed(2)],["Hours / year",+r.year.toFixed(2)],["Annual capacity value",money(r.value)],["Realised value (hypothetical)",money(r.real)],["First-year net",money(r.net)]])+'<p>Released capacity is not cash saved. Net deducts annual and initial costs from the assumed realised value.</p>':'<p class="warn">Unknown · Complete all inputs. Use positive whole counts, non-negative costs and time, and 0–100% realisation.</p>'
}
function pilot(){
 const north=m.account==="A01"
 return btn("Draft "+mid,icon("back")+" Draft")+title("30-day pilot",a[0]+" · Simulated proposal, not agreed")+`<div class="tip">${m.local?"Test "+p.solutions[0]+" on a small agreed sample and compare results with the current process.":north?p.pilot:"Compare current and proposed feed checks on one marketplace."}<h3>Measure</h3>${p.metrics}</div>`+(north?`
 <h2>Hypothetical business value</h2><p>Illustrative assumptions only. These figures are fictional.</p>
 <div class="grid"><section class="panel pad fields">${["SKUs / launch","Additional languages","Net minutes / SKU / language","Launches / year","Hourly cost (£)","Economic realisation (%)","Annual cost (£)","Initial cost (£)"].map((l,i)=>`<label>${l}<input type="number" min="${[0,1,3].includes(i)?1:0}" ${i===5?'max="100"':""} required step="${[0,1,3].includes(i)?1:"any"}" value="${esc(state.values[i])}" data-num="${i}"></label>`).join("")}</section><section class="panel pad" aria-live="polite" id="results">${results()}</section></div>`:"")
}
function manager(ids){
 const r=report(ids)
 return "<small>Fixed demo evidence · "+p.name+" · independent of current activity</small>"+
 '<div class="metrics">'+[["Unique open pipeline",money(r.open)],["Influenced won ACV",money(r.won)],["Event cost",money(r.cost)],["New sourced",r.newCount],["Cost / qualified new",money(r.unit)]].map(([l,v])=>'<div><small>'+l+'</small><strong>'+v+'</strong></div>').join("")+'</div><h2>Event comparison</h2><div class="compare">'+ids.map(id=>{
 const t=report([id]),e=events[id]
 return '<section class="panel pad"><h3>'+e.name+'</h3><small>'+fmt(e.date)+'</small>'+(days(e.date,snapshot)<30?'<p class="warn">30-day window incomplete</p>':'<p>30-day window complete</p>')+stats([["Held / qualified meetings",t.held+" / "+t.qualified],["New sourced opportunities",t.newCount],["Influenced opportunities",t.influenced],["Sourced open pipeline",money(t.sourceOpen)],["Influenced open pipeline",money(t.influenceOpen)],["Influenced won ACV",money(t.won)],["Event cost",money(t.cost)],["Cost / qualified new",money(t.unit)]])+'</section>'}).join("")+'</div><h2>Opportunity evidence</h2><div class="panel">'+(r.all.map(o=>'<details class="pad"><summary>'+accounts[o.account][0]+' · '+o.id+' · '+money(o.value)+(o.won?" won":" open")+'</summary><p>Created '+fmt(o.created)+(o.won?" · Won "+fmt(o.won):"")+'</p>'+meetings.filter(x=>x.account===o.account).map(x=>'<article><b>'+events[x.event].name+' · '+(x.event===o.source?"Sourced":"Influenced")+'</b><small>'+fmt(events[x.event].date)+' · '+x.id+'</small><p>'+x.obs+'</p>'+btn('History '+x.id,'Account journey')+'</article>').join("")+'</details>').join("")||empty("No qualified opportunities linked. Validate service handovers first."))+'</div><p>Qualified meetings have a confirmed problem and a next step. Sourced opportunities were created within 30 days of a linked qualifying meeting. Influence records a touch on an existing open opportunity at the event. Later wins are shown at snapshot date. Influence does not establish causation.</p><p>Each opportunity ID counts once in the portfolio. Never add influenced values to sourced totals. ACV means annual contract value. Cost per qualified new opportunity divides event spend by unique new sourced opportunities.</p>'
}

function navigate(target,id){
 if(page==="Scan")stopScan()
 if(target!=="Review")scanData=null
 if(target==="Insights"&&page!=="Insights")insightAll=false
 if(["Radar","Contacts"].includes(target)&&page!=="Brief")filters={}
 focusId=id||null
 if(id)mid=id
 if(target==="Draft"&&!actionable(replay().find(x=>x.id===(id||mid))))target="Next"
 if(target==="Brief")origin=["Prepare","Radar","Contacts","Follow-up"].includes(page)?page:"Live Event"
 $("#toast").textContent="";page=target;filter=-1;query="";render();persist();window.scrollTo(0,0)
}
function toast(t){$("#toast").textContent=t;clearTimeout(timer);timer=setTimeout(()=>$("#toast").textContent="",3000)}
document.addEventListener("click",async e=>{
 const button=e.target.closest("[data-do]");if(!button)return
 const [action,id]=nav.includes(button.dataset.do)?[button.dataset.do]:button.dataset.do.split(" ")
 if(action==="close")return dialog.close()

 if(outreachClick(action,id)||assistantClick(action,id)||cardClick(action)||scanClick(action,id)||activityClick(action,id)||fieldClick(action,id))return
 const x=rows.find(x=>x.id===id)
 if(action==="reset")return modal(["Reset this demo?",'<p>Remove all local profiles, events, companies, plans, notes, drafts, cards and assumptions? This cannot be undone.</p>'+btn("confirm","Reset demo","primary")+btn("close","Cancel")])
 if(action==="confirm"){dialog.close();resetDemo();return navigate("Live Event")}
 if(action==="arrive")return arrive()
 if(action==="quick"||action==="create"){dialog.close();return createEvent(action==="quick")}
 if(action==="choose"||action==="open"){
 dialog.close();state.event=id
 if(action==="choose")state.steps[id]=2
 return navigate(action==="choose"?"Prepare":"Live Event")
 }
 if(action==="step"){if(!ev)return createEvent(false);state.steps[state.event]=+id;return navigate("Prepare")}
 if(action==="import")return $("#csv").click()
 if(action==="add"){if(page==="Scan")stopScan();dialog.close();return contactForm()}
 if(action==="remove"){state.participants=state.participants.filter(x=>x.id!==id);delete state.plans[id];render();return persist()}
 if(action==="star"){state.plans[id]={...state.plans[id],star:!x.star};render();return persist()}
 if(action==="plan")return plan(x)
 if(action==="custom")return navigate("Custom")
 if(action==="done"){state.done[mid]=!done(m);return navigate("Follow-up")}
 if(action==="refresh"){delete state.drafts[mid];render();persist();return toast("Draft refreshed")}
 if(action==="review"){getDraft(m).reviewed=true;persist();render();return toast("Reviewed · Nothing sent")}
 if(action==="copy"){try{await navigator.clipboard.writeText(getDraft(m).body);toast("Draft copied")}catch{$("#body").focus();$("#body").select();toast("Text selected · Use Copy")};return}
 navigate(action,id)
})
document.addEventListener("change",({target:t})=>{

 if(t.id==="Industry")switchProfile(t.value)
 if(t.id==="Event"){if(t.value==="choose")return navigate("Welcome");state.event=t.value;navigate(nav.includes(page)?page:"Live Event")}
 if(t.id==="Journey")navigate("History",replay().find(x=>known(x)&&x.account===t.value).id)
 if(t.id==="csv")importCSV(t.files[0])
})
document.addEventListener("submit",e=>{if(e.target.id==="profileForm"){e.preventDefault();saveProfile(e.target)}})
document.addEventListener("input",({target:t})=>{

 if(t.id==="body"){let d=getDraft(m);d.body=t.value;d.reviewed=false;const b=$('[data-do="review"]');b.innerHTML=icon("check")+"Mark reviewed";b.disabled=!d.body.trim()||d.sig!==signature(m);persist()}
 if(t.dataset.num!==undefined){state.values[t.dataset.num]=t.value;$("#results").innerHTML=results();persist()}
})
render()
