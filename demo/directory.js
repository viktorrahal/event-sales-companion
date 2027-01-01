// Sample identities and enrolments are immutable. Changes live in local overlays.
const types=["Unknown","Visitor","Exhibitor","Speaker","Partner"]
const attendance=["Unknown","Registered","Confirmed on site","Met"]
const ratings=["High relevance","Medium relevance","Low relevance","Insufficient information"]
const samplePeople={},sampleFirms={},sampleLinks={},attendees=[]
const participantsDemo=[
 ["","Retail","Multilingual product catalogues • International expansion","Maya Ellis","Events Assistant","Owen Reid"],
 ["","Home retail","Multiple marketplaces","Noah Patel","Marketing Manager","Eve Kim"],
 ["","Design","Single market","Elin Gray"],["","Consumer goods","","Lucas Bell"],
 ["","Retail","Manual feed changes","Zara Stone"],["","Retail","Single market","Jon Quinn"],
 ["","B2B service","Inefficient handovers","Ben Page","Operations Lead","Sara Holm"],
 ["Birch & Tide","Apparel","Product content approval delays","Ida West","Product Content Manager","Ava Long"],
 ["Arcwell Cycles","Retail","International expansion","Sven Berg","Sales Associate","Lin Roy"],
 ["Pine & Finch","Consumer goods","Manual product information management","Emma King","Content Lead","Leo Khan"],
 ["Copper Lane","Hospitality","","Kai Rose","Event Coordinator","Alma Yu"],
 ["Wicklow Supply","Wholesale","Multiple marketplaces","Jude Moss","IT Director","Will Chan"],
 ["Lumen Kitchen","Retail","Multilingual product catalogues","Hana Shah","Photographer","Mark Ng"],
 ["Rill Audio","Consumer goods","New languages","Anne Park","Brand Director","Jas Day"],
 ["Meadow Threads","Apparel","Product content approval delays","Pia Dahl","Designer","Jo Wood"],
 ["Riverbank Press","Publishing","","Iris Reed","Editor","Finn Lee"],
 ["Delta Trail","Retail","Manual feed changes","Axel Hall","Buyer","Nora Mann"],
 ["Tern Tools","Manufacturing","Multiple marketplaces","Ada Oak","Operations Lead","Sam Lake"],
 ["Fjord Textiles","Apparel","International expansion","Eva Åberg","Export Manager","Lars Ek"],
 ["Canopy Stationery","Retail","","Mo Webb","Founder"],
 ["Sable Coffee","Hospitality","","Jay Moon","Barista"],["Beacon Media","Agency","","Tess Dunn","Reporter"],
 ["Orchid Lighting","Retail","Manual feed changes","Tom Hill","Head of E-commerce"],
 ["Peak Service Desk","B2B service","Rising ticket volume","Liam Fox","Head of Service"],
 ["Vale Networks","IT services","Service team growth","Amy Dale","Support Engineer"]
]
participantsDemo.forEach(([name,sector,facts,first,otherRole,second],i)=>{
 const account="A"+String(i+1).padStart(2,"0"),site="stand"+(i+1)+".example"
 if(name)accounts[account]=[name]
 sampleFirms[account]={industry:sector,facts,site,country:i===18?"Sweden":"United Kingdom"}
 const event=i===6||i>=23?"E3":i<4||i>=7&&i<16?"E1":"E2"
 ;[first,second].forEach((contact,j)=>{
 if(!contact)return
 const person="P"+account+j,role=j?otherRole:accounts[account][1]||(second?"Head of E-commerce":otherRole)
 samplePeople[person]=i===20?{contact:"Jay",role:""}:{contact,role,email:contact.split(" ")[0].toLowerCase()+"@"+site}
 const type=i===20?"Visitor":types[1+(i+j)%4],base={account,person,type,booth:type==="Exhibitor"?"B"+(11+i):"",origin:"Fictional list",attendance:"Registered"}
 const linked=meetings.filter(x=>x.account===account&&!j)
 for(const x of linked)sampleLinks[x.id]={...base,attendance:"Met",interest:x.status===0?"High":"Unknown",outcome:x.id==="M05"?"Meeting requested":"Contact established",agreed:x.id==="M06"}
 if(!linked.length)attendees.push({...base,event,id:"D"+person,local:true,status:1,attendance:i%3?"Registered":"Confirmed on site"})
 if(!j&&[1,7,9].includes(i))attendees.push({...base,event:"E2",id:"R"+person,local:true,status:1})
 })
})
const raw=s=>String(s??"").replaceAll("&quot;",'"').replaceAll("&lt;","<").replaceAll("&amp;","&")
const norm=s=>String(s||"").trim().toLowerCase()
const domain=s=>norm(s).replace(/^https?:\/\//,"").replace(/^www\./,"").split(/[/?#:]/)[0]
const linkedin=s=>norm(s).replace(/^https?:\/\//,"").replace(/^www\./,"").split(/[?#]/)[0].replace(/\/+$/,"")
const demoEvent=id=>historical.includes(id)
const isDemo=()=>demoEvent(state.event)
const dateOf=x=>x.logged||events[x.event].date
const recentFirst=(x,y)=>dateOf(y).localeCompare(dateOf(x))||(y.sequence||0)-(x.sequence||0)
const identity=x=>x.person||x.account
function distinct(items,by=identity){const seen=new Set();return items.filter(x=>!seen.has(by(x))&&seen.add(by(x)))}
function joinEntry(x){
 const legacy=x.contact&&!x.person?{person:"old"+x.id}:sampleLinks[x.id]
 const entry={...legacy,...state.entries[x.id]}
 const person=entry.person||x.person
 return {type:"Unknown",attendance:"Unknown",role:"",obs:"",...x,...entry,...sampleFirms[x.account],...state.firms[x.account],...samplePeople[person],...state.people[person],
 demo:demoEvent(x.event)||!!x.sample,attendance:known(x)?"Met":entry.attendance||x.attendance||"Unknown"}
}
const pool=()=>replay().filter(x=>events[x.event]?.profile===industry()&&x.demo===isDemo()).sort(recentFirst)
const inEvent=x=>x.event===state.event
function directory(items=pool()){
 return distinct([...items.filter(inEvent),...items.filter(x=>!inEvent(x))])
}
const personFields=["contact","role","email","phone","linkedin"]
const firmFields=["industry","site","country","facts"]
const pick=(v,keys)=>Object.fromEntries(keys.filter(k=>k in v).map(k=>[k,v[k]]))
const hasPerson=v=>!!(v.contact||v.email||v.linkedin||v.phone)
function checkEntry(v){
 if(!v.name&&!hasPerson(v)&&!v.site)return "Enter a company or a contact."
 if(!validSite(v.site))return "Check the website address."
 if(v.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))return "Check the email address."
 if(v.linkedin&&(!validSite(v.linkedin)||!/^([a-z]+\.)?linkedin\.com\/in\/.+/i.test(linkedin(v.linkedin))))return "Check the LinkedIn profile URL."
 if(v.type&&!types.includes(v.type)||v.attendance&&!attendance.includes(v.attendance))return "Check participant type or attendance."
}
// Resolve strong identifiers first. Name-only collisions require an explicit choice.
function register(v,existing=null,batch=null,separatePerson=false){
 const error=checkEntry(v)
 if(error)return {error}
 const all=batch||pool(),list=all,hits=distinct(list.filter(x=>x.person&&((v.email&&norm(v.email)===norm(x.email))||(v.linkedin&&linkedin(v.linkedin)===linkedin(x.linkedin)))))
 const conflict=(x)=>["email","linkedin","contact"].some(k=>v[k]&&x[k]&&(k==="linkedin"?linkedin(v[k])!==linkedin(x[k]):norm(v[k])!==norm(x[k])))
 const review="Possible duplicate or conflicting details. Search Contacts and review the existing record."
 if(hits.length&&existing&&!existing.person||hits.length>1||hits.length&&(existing?.person?hits[0].person!==existing.person:conflict(hits[0])))return {error:review}
 const hit=hits[0],name=v.name||v.site||existing&&!existing.anonymous&&raw(company(existing))
 const firms=distinct(all.filter(x=>!x.anonymous&&(name&&norm(raw(company(x)))===norm(name)||v.site&&domain(x.site)===domain(v.site))),x=>x.account)
 if(!existing&&firms.length>1)return {error:review}
 const firm=existing||firms[0]||hit
 if(firm&&((hit&&firm.account!==hit.account)||v.site&&firm.site&&domain(v.site)!==domain(firm.site)&&!existing||
 !existing&&v.name&&!firm.anonymous&&norm(raw(company(firm)))!==norm(v.name)))return {error:review}
 const account=firm?.account||uid()
 if(existing&&firms.some(y=>y.account!==account))return {error:review}
 if(!separatePerson&&!existing&&!hit&&v.contact&&list.some(x=>(x.account===account||!name&&x.anonymous)&&norm(x.contact)===norm(v.contact)&&!(x.email&&v.email&&norm(x.email)!==norm(v.email))))return {error:review}
 if(!separatePerson&&!existing&&!hit&&v.phone&&list.some(x=>x.phone&&x.phone.replace(/\D/g,"")===v.phone.replace(/\D/g,"")&&!x.email&&!v.email))return {error:review}
 const person=existing?.person||hit?.person||(hasPerson(v)?uid():undefined)
 const same=all.find(x=>inEvent(x)&&x.account===account&&x.person===person&&!x.repeat)
 if(same&&!existing)return {id:same.id,duplicate:true}
 const id=existing?.id||uid(),anonymous=!name&&(!firm||firm.anonymous)
 if(!firm)accounts[account]=state.companies[account]={0:esc(name||"Company unknown"),profile:industry()}
 else if((existing||firm.anonymous)&&name&&state.companies[account])state.companies[account][0]=esc(name)
 const merge=(base,keys)=>({...pick(base||{},keys),...pick(v,keys.filter(k=>existing||v[k]))})
 state.firms[account]={...merge(firm,firmFields),anonymous}
 if(person)state.people[person]=merge(existing||hit,personFields)
 const details={person,...pick(v,["type","attendance","booth","origin","memo","collected"]),role:v.role||""}
 if(existing)state.entries[id]={...state.entries[id],...details}
 else state.participants.push({id,event:state.event,account,local:true,status:1,time:"",...details})
 if(batch)batch.push(joinEntry(state.participants.at(-1)))
 return {id}
}
function attend(x){
 if(inEvent(x))return x
 const found=rows.find(y=>identity(y)===identity(x))
 if(found)return found
 const id=uid()
 if(x.person&&!samplePeople[x.person]&&!state.people[x.person])state.people[x.person]=pick(x,personFields)
 if(!state.firms[x.account]&&!sampleFirms[x.account])state.firms[x.account]=pick(x,firmFields)
 state.participants.push({id,event:state.event,account:x.account,person:x.person,role:x.role,origin:"Previous event",local:true,status:1})
 return replay().find(y=>y.id===id)
}
function dropdown(label,name,items,value=""){
 return '<label>'+label+'<select name="'+name+'">'+items.map(s=>'<option '+(s===value?"selected":"")+'>'+esc(s)+'</option>').join("")+'</select></label>'
}
const optional=(label,k,v={},type="text")=>input(label,k,v[k]||"",type,"")
function personInputs(v){
 return optional("Contact name","contact",v)+optional("Job title","role",v)+optional("Email","email",v,"email")+optional("Phone","phone",v,"tel")+optional("LinkedIn URL","linkedin",v)
}
function contactForm(x,seed="",colleague=false){
 const edit=x&&!colleague,v=edit?x:{name:seed,origin:"Manual entry",...(colleague?pick(x,firmFields):{})}
 const name=x&&!x.anonymous?raw(company(x)):seed
 formBox(edit?"Edit contact":"Add contact",input("Company","name",name,"text",x&&(!state.companies[x.account]||colleague)?"readonly":"")+personInputs(v)+
 '<details><summary>Company &amp; event details</summary>'+optional("Industry","industry",v)+optional("Website","site",v)+optional("Country","country",v)+optional("Company characteristics or signals","facts",v)+dropdown("Participant type","type",types,v.type)+dropdown("Attendance status","attendance",attendance,v.attendance)+optional("Booth number","booth",v)+optional("Information source","origin",v)+'<label>Notes<textarea name="memo" rows="2">'+esc(v.memo||"")+'</textarea></label></details>',
 edit?"Save changes":"Save contact",data=>{
 if((edit&&x.person||colleague)&&!hasPerson(data))return "Enter a name or contact detail."
 const result=register(edit?data:{...data,collected:true},edit?x:null)
 if(result.error)return result.error
 navigate(page==="Prepare"?"Prepare":"Brief",result.id)
 if(result.duplicate)toast("Already listed · opened existing record")
 })
}
function settings(){
 const commerce=industry()==="commerce",service=industry()==="service"
 return {industries:commerce?"Retail, Consumer goods, Apparel, E-commerce, Multichannel retailers, Consumer brands":service?"B2B service, IT services, Service organisations":raw(p.target),
 roles:[...p.roles.map(raw),...(commerce?["Product Content Manager","E-commerce Director","Product Data Lead","Content Manager"]:[])].join(", "),
 signals:[...p.signals.map(raw),...(commerce?["Multilingual product catalogues","Approval delays","Manual product information management","Multiple marketplaces","Manual translation"]:[])].join(", "),
 traits:commerce?"Multi-channel, multilingual, marketplaces":raw(p.size),exclude:commerce?"Single market":"",interests:commerce?"Translation, Product approvals, Marketplace feeds, Catalogue quality":service?"Ticket routing, Handovers, Response times":p.solutions.map(raw).join(", "),
 starters:p.questions.map(raw).join("\n"),intro:commerce?"Head of E-commerce or Product Content Manager":p.roles.map(raw).slice(0,2).join(" or "),
 ask:commerce?"Who in your organisation is responsible for managing product information across your different markets?":"Who leads decisions about "+raw(p.challenges)+"?",
 template:"Hi {name},\n\nThanks for speaking with me at {event}. {notes}\n\n{interest}\n{next}",...state.preferences[industry()]}
}
const terms=s=>s.split(/[,;\n]/).map(t=>t.trim()).filter(Boolean)
function rules(){
 const labels={industries:"Target industries",traits:"Company characteristics",roles:"Target job titles",signals:"Commercial signals",exclude:"Exclusions",interests:"Customer interests",starters:"Conversation starters · one per line",intro:"Introduction target roles",ask:"Introduction question",template:"Follow-up template"}
 const cfg=settings()
 const groups=[["Ideal Customer Profile","industries","traits","exclude"],["Target Decision-Makers","roles"],["Commercial Signals","signals"],["Customer Interests","interests"],["Conversation Starters","starters"],["Introduction Strategy","intro","ask"],["Follow-up Templates","template"]]
 return '<form class="panel pad" id="rules"><h2>'+p.name+'</h2><p>Separate keywords with commas. Only recorded information is matched.</p>'+
 groups.map(([name,...keys])=>'<details '+(keys[0]==="industries"?"open":"")+'><summary>'+name+'</summary>'+
 keys.map(k=>'<label>'+labels[k]+'<textarea name="'+k+'" rows="'+(k==="template"?6:3)+'" maxlength="1600" '+(["template","ask","starters","intro"].includes(k)?"required":"")+'>'+esc(cfg[k])+'</textarea></label>').join("")+
 (keys.includes("template")?'<small>Fields · {name} {company} {event} {notes} {interest} {next} {action} {date}</small>':"")+'</details>').join("")+'<button class="primary">Save settings</button></form>'
}
document.addEventListener("invalid",e=>{if(e.target.closest("#rules details"))e.target.closest("details").open=true},true)
document.addEventListener("submit",e=>{
 if(e.target.id!=="rules")return
 e.preventDefault()
 const values=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]))
 if(["template","ask","intro","starters"].some(k=>!values[k]))return toast("Complete the required fields")
 state.preferences[industry()]=values;navigate("Config");toast("Profile settings saved")
})
