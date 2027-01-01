function parseCSV(text){
 text=text.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n")+"\n"
 const delimiter=text.split("\n")[0].includes(";")?";":","
 const lines=[];let row=[],field="",quoted=false,closed=false
 for(let i=0;i<text.length;i++){
 const c=text[i]
 if(quoted){if(c!=='"')field+=c;else if(text[i+1]==='"'){field+=c;i++}else{quoted=false;closed=true}}
 else if(c===delimiter||c==="\n"){row.push(field.trim());field="";closed=false;if(c==="\n"){if(row.some(Boolean))lines.push(row);row=[]}}
 else if(c==='"'&&!field&&!closed)quoted=true
 else if(closed||c==='"')throw Error("Invalid quoted field.")
 else field+=c
 }
 if(quoted)throw Error("Unclosed quotation mark.")
 return lines
}

function importTools(){
 return '<input type="file" id="csv" accept=".csv" hidden><details class="templates" '+(page==="Prepare"?"open":"")+'><summary>CSV templates &amp; import</summary><div class="actions">'+(page==="Prepare"?btn("add","Add contact","outline")+btn("import","Import CSV","primary"):"")+'<a download href="participants.csv">Participants</a><a download href="exhibitors.csv">Exhibitors</a></div><small>Remove example rows for local import. Registration does not confirm attendance.</small></details><div role="status" id="feedback"></div>'
}
const columns={name:"Company",contact:"Contact name",role:"Job title",industry:"Industry",site:"Website",country:"Country",email:"Email",phone:"Phone",linkedin:"LinkedIn URL",booth:"Booth number",type:"Participant type",attendance:"Attendance status",origin:"Information source",facts:"Commercial signals",memo:"Notes"}
const aliases={companyname:"name",contact:"contact",fullname:"contact",role:"role",jobtitle:"role",linkedin:"linkedin",site:"site",booth:"booth",type:"type",attendance:"attendance",source:"origin",note:"memo"}
const cleanHeader=s=>norm(s).replace(/[ _-]/g,"")
for(const [k,v] of Object.entries(columns))aliases[cleanHeader(v)]=k
const dangerous=/^[\s\u200B-\u200F\uFEFF]*[=+@\-＝＋＠－]|^[\t\r\n]/
async function importCSV(file){
 if(!file)return
 const target=state.event,feedback=$("#feedback")
 try{
 if(!/\.csv$/i.test(file.name)||file.size>2000000)throw Error("Choose a CSV under 2 MB.")
 const [header,...data]=parseCSV(await file.text())
 const fields=(header||[]).map(h=>Object.hasOwn(aliases,cleanHeader(h))?aliases[cleanHeader(h)]:"")
 if(!data.length||!fields.some(k=>["name","site","email","contact","phone","linkedin"].includes(k))||new Set(fields.filter(Boolean)).size!==fields.filter(Boolean).length)throw Error("Use unique template headings and at least one entry.")
 const scope=header.findIndex(h=>norm(h)==="dataset")
 const imported=data.map((row,i)=>{
 const v={}
 row.forEach((s,j)=>{if(fields[j])v[fields[j]]=s.startsWith("'")&&dangerous.test(s.slice(1))?s.slice(1):s})
 if(scope>=0&&row[scope]&&row[scope]!== (isDemo()?"Demo":"Local"))throw Error("Select a matching "+(isDemo()?"demo":"local")+" dataset. No rows imported.")
 for(const [k,options] of [["type",types],["attendance",attendance]])v[k]=options.find(s=>norm(s)===norm(v[k]))||v[k]||"Unknown"
 v.origin=v.origin||"CSV import"
 const msg=checkEntry(v)
 if(row.length!==header.length||msg||row.some(s=>s.length>10000))throw Error("Check row "+(i+2)+". "+(msg||"Check field lengths and columns.")+" No rows imported.")
 return v
 })
 if(target!==state.event||!feedback.isConnected)return
 const batch=pool()
 let count=0,duplicates=0,review=[]
 imported.forEach((v,i)=>{
 const result=register(v,null,batch)
 if(result.error)review.push(i+2)
 else if(result.duplicate)duplicates++
 else count++
 })
 render();persist()
 $("#feedback").textContent=count+" imported · "+duplicates+" duplicates skipped"+(review.length?" · Possible conflicts skipped. Review rows "+review.join(", "):"")
 }catch(e){feedback.textContent=e.message}
 finally{const input=$("#csv");if(input)input.value=""}
}
const exportsList=["All contacts","Current event contacts","Companies","Conversations","Follow-up tasks","High-priority prospects","Filtered results"]
function exportDialog(){
 const filtered=["Radar","Contacts"].includes(page)
 formBox("Export CSV",'<p>'+p.name+' · '+(isDemo()?"Fictional demo only":"Local records only")+'</p>'+dropdown("Records","mode",filtered?exportsList:exportsList.slice(0,6),filtered?"Filtered results":page==="Follow-up"?"Follow-up tasks":"All contacts")+dropdown("Delimiter","separator",["Comma","Semicolon"])+
 '<small>UTF-8 for Excel or manual CRM import. Includes contact details and notes.</small>',"Download CSV",v=>{
 const data=exportRows(v.mode)
 if(!data.length)return "No matching records."
 const csv=toCSV(data,v.separator==="Comma"?",":";")
 const a=document.createElement("a")
 a.href=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}))
 a.download=(isDemo()?"demo-":"local-")+v.mode.replaceAll(" ","-")+"-"+todayISO()+".csv"
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 })
}
function exportRows(mode){
 const list=[distinct(records.filter(x=>x.person)),distinct(records.filter(x=>x.person&&inEvent(x))),distinct(records.filter(x=>!x.anonymous),x=>x.account),records.filter(known),allTasks(records),distinct(records.filter(hot)),visible][exportsList.indexOf(mode)]
 return list.map(x=>{
 const event=events[x.event],firm=mode==="Companies",f=match(x)
 const item={Dataset:x.demo?"Demo":"Local",Profile:raw(p.name),"Event name":raw(event.name),"Event date":event.date,"Event ID":x.event,"Company ID":x.account,"Contact ID":firm?"":x.person||""}
 for(const [k,label] of Object.entries(columns))item[label]=k==="name"?(x.anonymous?"":raw(company(x))):firm&&personFields.includes(k)?"":x[k]||""
 return {...item,"Company relevance":ratings[f.rank],"Contact relevance":firm?"":ratings[f.person],"Match reason":raw(f.why),"Conversation ID":x.reminder?(known(records.find(r=>r.id===x.parent))?x.parent:""):known(x)?x.id:"","Conversation date":!x.reminder&&known(x)?dateOf(x):"","Conversation notes":x.obs,Interest:x.interest,Need:x.need,Outcome:x.outcome,Introduction:x.introduction,"Referred name":x.referred,"Referred role":x.refRole,"Next action":x.action,"Follow-up date":x.date,Priority:priorityOf(x),Commitment:task(x)?statusText(x):"","Task status":task(x)?taskGroup(x):x.decision,"Opportunity IDs":opportunities.filter(o=>o.account===x.account).map(o=>o.id).join(" | ")}
 })
}
function toCSV(items,sep){
 const quote=s=>{s=String(s??"");return '"'+(dangerous.test(s)?"'":"")+s.replaceAll('"','""')+'"'}
 return [Object.keys(items[0]),...items.map(Object.values)].map(row=>row.map(quote).join(sep)).join("\r\n")
}
