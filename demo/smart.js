Object.assign(paths,{
 mic:"M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8",
 bolt:"M14 2 4 14h7l-1 8 10-13h-7z",
 slides:"M3 4h18v13H3zM12 17v4m-5 0 5-4 5 4M7 9h10M7 12h6",
 play:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 8l6 4-6 4z",
 link:"M9 15l6-6m-4-3 2-2a5 5 0 0 1 7 7l-3 3m-4 4-2 2a5 5 0 0 1-7-7l3-3",
 send:"M21 3 3 10l8 3 3 8zM11 13 21 3"
})
const weekdays=["sunday","monday","tuesday","wednesday","thursday","friday","saturday"]
const svenska=["söndag","måndag","tisdag","onsdag","torsdag","fredag","lördag"]
function relativeDates(text,base){
 const dates=new Set()
 const pattern=/\b(today|i ?dag|tomorrow|i ?morgon|next week|nästa vecka|next (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|nästa (?:måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag))\b/gu
 for(const [w] of text.matchAll(pattern)){
 const day=w.split(" ").at(-1),i=Math.max(weekdays.indexOf(day),svenska.indexOf(day))
 const offset=i>=0?(i-new Date(base+"T12:00:00").getDay()+7)%7||7:/week|vecka/.test(w)?7:/tomorrow|morgon/.test(w)?1:0
 dates.add(afterDays(offset,base))
 }
 return [...dates]
}
// Only explicit, unambiguous phrases. A date belongs to its own action clause.
function interpretNote(note,base=activityDay(),rules=cfg){
 const text=norm(note).replace(/\s+/g," "),v={},warnings=[]
 if(!text)return {v,warnings:["Enter or paste a note first."]}
 const uncertain=/\b(?:no|not|never|don't|doesn't|won't|cannot|can't|unsure|unclear|maybe|possibly|might|or|inte|ingen|inget|inga|ej|aldrig|osäker|kanske|eller)\b|n['’]t\b|\?/
 const parts=text.split(/[.!;\n]+|,\s*|\s+(?:and|och|then|sedan)\s+(?=follow|send|skicka|följ|book|boka)/u).filter(Boolean)
 const negative=uncertain.test(text)
 if(negative)warnings.push("Negative or uncertain wording. Check the note manually.")
 const clean=parts.filter(s=>!uncertain.test(s)).join(". ")
 const interest=[[/\b(high interest|very interested|highly interested|högt intresse|mycket intresserad(?:e)?)\b/,"High"],[/\b(medium interest|moderate interest|måttligt intresse|medelhögt intresse)\b/,"Medium"],[/\b(low interest|little interest|lågt intresse|svagt intresse)\b/,"Low"]].filter(([r])=>r.test(clean))
 if(!negative&&interest.length===1)v.interest=interest[0][1]
 if(interest.length>1)warnings.push("Conflicting interest levels. Choose one.")
 if(negative)return {v,warnings}
 const needs=terms(rules.interests).filter(k=>clean.includes(norm(k)))
 const signals=terms(rules.signals).filter(k=>clean.includes(norm(k)))
 if(/translat(?:e|ing|ion)|översätt/.test(clean)&&needs.length===0){
 const category=terms(rules.interests).find(k=>/translation|översätt/i.test(k))
 if(category)needs.push(category)
 }
 if(industry()==="commerce"){
 if(/expand(?:ing|s)? (?:into|to)|expanderar till|international expansion/.test(clean))signals.push("International expansion")
 if(/manual(?:ly|lt)?|manuellt/.test(clean)&&/translat|översätt/.test(clean))signals.push("Manual translation")
 }
 if(needs.length)v.need=needs.join(", ")
 if(signals.length)v.signals=[...new Set(signals)].join(", ")
 const actions=[]
 for(const part of parts){
 let material=""
 const send=/\b(send|share|email|skicka|dela|mejla|requested|asked for|bad om)\b/.test(part)
 if(send&&/demo|demonstration/.test(part))material="Product demo"
 if(send&&/presentation|slide deck/.test(part))material="Presentation"
 if(send&&/booking link|bokningslänk/.test(part))material="Meeting booking link"
 const intro=/\b(ask(?:ed)? for an introduction|introduction requested|request an introduction|introduce me|bad om en introduktion|be om en introduktion|introducera mig)/.test(part)
 const meeting=/\b(request(?:ed)? a meeting|meeting request|asked for a meeting|book a meeting|arrange a meeting|schedule a meeting|boka (?:ett )?möte|bad om (?:ett )?möte|mötesförfrågan)/.test(part)
 const follow=/follow[ -]?up|följ(?:a)? upp|återkom/.test(part)
 if(intro){v.outcome=resultsList[2];v.introduction=resultsList[2]}
 if(meeting)v.outcome=resultsList[3]
 const dates=relativeDates(part,base)
 if(dates.length>1)warnings.push("Several dates found. Choose the date manually.")
 const action=material?stepsList[0]:meeting?stepsList[2]:intro?stepsList[3]:follow?stepsList[4]:null
 if(action)actions.push({action,material,date:dates.length===1?dates[0]:null})
 }
 if(actions.length){
 const [first,other]=actions
 v.action=first.action
 if(first.material)v.material=first.material
 if(first.date)v.date=first.date
 if(other){v.extraAction=other.material?"Send "+other.material.toLowerCase():other.action;if(other.date)v.extraDate=other.date}
 if(actions.length>2)warnings.push("More actions mentioned. Review the remaining note.")
 }else{
 const dates=relativeDates(text,base)
 if(dates.length===1)v.date=dates[0]
 if(dates.length>1)warnings.push("Conflicting dates. Choose a date manually.")
 }
 return {v,warnings}
}
const Voice=()=>window.SpeechRecognition||window.webkitSpeechRecognition
function notePanel(v,x){
 return '<label>Conversation notes<textarea name="obs" rows="4" placeholder="Type or paste your own summary…">'+esc(v.obs||"")+'</textarea></label>'+
 '<div class="bar speech">'+(Voice()?'<button type="button" class="outline" id="voice">'+icon("mic")+'Dictate</button>':'<small>Use keyboard dictation</small>')+
 '<button type="button" class="link" id="pasteNote">'+icon("copy")+'Paste</button>'+askButton(x,"capture")+'</div>'+
 '<section id="voiceInfo" class="tip" hidden><small>Speak your own summary only. Your browser may send speech to its provider and require internet. This app saves no audio.</small>'+
 '<div class="bar"><select aria-label="Speech language" id="voiceLang"><option value="en-US">English</option><option value="sv-SE">Svenska</option></select><button type="button" id="startVoice" class="primary">Start dictation</button></div></section>'+
 '<small id="voiceStatus" role="status"></small><button type="button" id="suggestNote" class="outline wide">'+icon("spark")+'Suggest details from notes</button>'+
 '<small class="localHint">Local rules · Review highlighted fields</small><div id="suggestFeedback" role="status"></div>'+
 (v.original?'<details><summary>Original note</summary><p>'+esc(v.original)+'</p></details>':"")
}
function smartFields(v){
 return '<details id="extras" '+(v.extraAction||v.material||v.signals?"open":"")+'><summary>Signals, material &amp; second action</summary>'+
 optional("Commercial signals","signals",v)+dropdown("Requested material","material",["","Presentation","Product demo","Meeting booking link"],v.material)+
 optional("Additional reminder","extraAction",v)+optional("Reminder date","extraDate",v,"date")+'</details>'
}
let listening
function stopVoice(){
 const old=listening;listening=null
 if(old)try{old.abort()}catch{}
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopVoice()})
window.addEventListener("pagehide",stopVoice)
function bindSmart(form,v,update,day){
 const f=form.elements,manual=new Set(),suggested=new Map(),obs=f.obs,status=$("#voiceStatus")
 const fallback="Type or paste, or use your keyboard microphone."
 const touch=e=>{
 $("#reviewSummary").hidden=true
 const k=e.target.name
 if(!k)return
 manual.add(k)
 if(k==="date")manual.add("when")
 if(k==="outcome"||k==="introduction")for(const key of ["action","introduction","outcome"])manual.add(key)
 e.target.closest("fieldset,label")?.classList.remove("extracted")
 }
 form.addEventListener("input",touch)
 form.addEventListener("click",e=>{if(e.target.matches('input[type=radio]'))touch(e);if(e.target.dataset.interest)manual.add("need")})
 $("#pasteNote").onclick=async()=>{
 try{const t=await navigator.clipboard.readText();obs.value+=(obs.value?"\n":"")+t;obs.focus()}
 catch{status.textContent="Paste directly in the notes field.";obs.focus()}
 }
 if($("#voice"))$("#voice").onclick=()=>{$("#voiceInfo").hidden=!$("#voiceInfo").hidden;if($("#voiceInfo").hidden){stopVoice();$("#startVoice").textContent="Start dictation";status.textContent=""}}
 const start=$("#startVoice")
 start.onclick=()=>{
 if(listening){listening.stop();return}
 try{
 const engine=new (Voice())()
 listening=engine;engine.lang=$("#voiceLang").value;engine.continuous=false;engine.interimResults=false
 engine.onresult=e=>{
 if(engine!==listening||!form.isConnected)return
 const t=e.results[0][0].transcript
 obs.value+=(obs.value?" ":"")+t;status.textContent="Review the transcript before saving."
 }
 engine.onerror=()=>{if(engine===listening){status.textContent="Speech unavailable or denied. "+fallback;listening=null;start.textContent="Start dictation"}}
 engine.onend=()=>{if(engine===listening){listening=null;start.textContent="Start dictation";if(status.textContent==="Listening…")status.textContent=fallback}}
 engine.start();if(listening){status.textContent="Listening…";start.textContent="Stop"}
 }catch{stopVoice();status.textContent=fallback}
 }
 dialog.addEventListener("close",()=>{if(!dialog.open)stopVoice()},{once:true})
 $("#suggestNote").onclick=()=>{
 const {v:fields,warnings}=interpretNote(obs.value,day)
 for(const [k,prior] of suggested)if(!manual.has(k))f[k].value=prior
 suggested.clear()
 form.querySelectorAll(".extracted").forEach(el=>el.classList.remove("extracted"))
 $("#reviewSummary").hidden=true
 if(obs.value.trim()&&!form.originalNote)form.originalNote=obs.value
 let applied=0
 const skipped=[]
 for(const [k,val] of Object.entries(fields)){
 const input=f[k]
 if(!input)continue
 if(manual.has(k)||v[k]&&v[k]!==val||k==="date"&&manual.has("when")||k==="action"&&manual.has("outcome")){
 if(input.value!==val)skipped.push(k)
 continue
 }
 suggested.set(k,input.value)
 if(k==="date"){
 suggested.set("when",f.when.value)
 f.when.value=val===day?"Today":val===afterDays(1,day)?"Tomorrow":val===afterDays(7,day)?"Next week":"Custom date"
 }
 input.value=val
 const el=input[0]?.type==="radio"?[...input].find(r=>r.checked):input
 if(!el)continue
 el.closest("fieldset,label")?.classList.add("extracted")
 for(let parent=el.parentElement;parent&&parent!==form;parent=parent.parentElement)if(parent.tagName==="DETAILS")parent.open=true
 applied++
 }
 update()
 if(f.action.value===noAction&&fields.date&&!manual.has("action"))$("#timing").hidden=false
 $("#suggestFeedback").textContent=[applied?applied+" suggested fields.":"No changes.",...warnings,skipped.length?"Kept your entries for "+skipped.join(", ")+".":""].filter(Boolean).join(" ")
 if(applied&&(fields.material||fields.extraAction)){
 const lines=[fields.material&&f.material.value&&f.material.value+" · "+(f.when.value==="Custom date"?f.date.value:f.when.value),fields.extraAction&&f.extraAction.value&&f.extraAction.value+(f.extraDate.value?" · "+fmt(f.extraDate.value):"")].filter(Boolean)
 if(lines.length)$("#suggestFeedback").innerHTML+='<div class="nextSummary">'+lines.map(t=>'<small>'+esc(t)+'</small>').join("")+'</div>'
 }
 form.querySelector(".localHint").scrollIntoView({block:"start"})
 }
 $("#reviewSave").onclick=()=>{
 const data=Object.fromEntries(new FormData(form))
 const chosen=data.action===noAction?"No follow-up":data.action+" · "+(data.when==="Custom date"?data.date:data.when)
 $("#reviewSummary").innerHTML='<b>Review before saving</b><p>'+esc([data.interest,data.need,chosen,data.extraAction,data.extraDate].filter(Boolean).join(" · "))+'</p><small>'+esc(data.obs||"No note")+'</small><button type="submit" class="outline">Confirm &amp; save</button>'
 $("#reviewSummary").hidden=false;$("#reviewSummary").scrollIntoView({block:"center"})
 }
}
