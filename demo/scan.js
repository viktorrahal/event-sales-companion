// Read text only. Never follow a scanned link or interpret badge identifiers.
const unsupported="Unsupported QR content. Use a readable contact card or website. Private badge IDs cannot be looked up."
const unquoteCard=s=>s.replace(/\\([nN\\,;:])/g,(_,c)=>/[nN]/.test(c)?" ":c).trim()
function separate(s,sep){
 const parts=[""]
 for(let i=0;i<s.length;i++){
 if(s[i]==="\\"&&i+1<s.length)parts[parts.length-1]+=s[i]+s[++i]
 else if(s[i]===sep)parts.push("")
 else parts[parts.length-1]+=s[i]
 }
 return parts
}
function parseContact(text,pasted=false){
 const s=text.trim().replace(/^\uFEFF/,"")
 if(!s||s.length>12000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/.test(s))throw Error(unsupported)
 const v={}
 function address(url){
 if(!validSite(url)||!url||!/^https?:\/\//i.test(webAddress(url)))return
 const parsed=new URL(webAddress(url))
 if(parsed.username||parsed.password)return
 if(/(^|\.)linkedin\.com$/i.test(parsed.hostname)&&/^\/in\/[^/]+/i.test(parsed.pathname))v.linkedin=parsed.origin+parsed.pathname
 else v.site=url
 }
 const me=/^MECARD:/i.test(s),vc=/^BEGIN:VCARD\r?\n/i.test(s)
 if(vc||me){
 if(vc&&(!/\nEND:VCARD$/i.test(s)||/\nBEGIN:VCARD/i.test(s)))throw Error("Provide one complete vCard at a time.")
 const lines=me?separate(s.slice(7),";"):s.replace(/\r?\n[ \t]/g,"").split(/\r?\n/)
 for(const line of lines){
 const i=line.indexOf(":")
 if(i<=0)continue
 const key=line.slice(0,i).split(";")[0].split(".").pop().toUpperCase(),data=line.slice(i+1),value=unquoteCard(data)
 if(!value)continue
 switch(key){
 case "FN":v.contact=value;break
 case "N":{
 const [last,first,middle]=separate(data,me?",":";").map(unquoteCard)
 v.contact||=[first,middle,last].filter(Boolean).join(" ");break
 }
 case "ORG":v.name=unquoteCard(separate(data,";")[0]);break
 case "TITLE":v.role=value;break
 case "EMAIL":v.email||=value.replace(/^mailto:/i,"");break
 case "TEL":v.phone||=value.replace(/^tel:/i,"");break
 case "URL":case "X-SOCIALPROFILE":address(value);break
 }
 }
 }else if(/^https?:\/\//i.test(s)||/^www\./i.test(s)||validSite(s))address(s)
 else if(pasted){
 for(const line of s.split(/\r?\n/)){
 const value=line.trim(),pair=value.match(/^(name|company|job title|title|phone|mobile|tel|email|website|linkedin)\s*:\s*(.+)$/i)
 if(pair){
 const k=({name:"contact",company:"name",title:"role","job title":"role",phone:"phone",mobile:"phone",tel:"phone",email:"email"})[norm(pair[1])]
 if(k)v[k]=pair[2];else address(pair[2])
 }else if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))v.email=value
 else if(/^\+?[\d ()-]{7,}$/.test(value)&&s.includes("\n"))v.phone=value
 else if(validSite(value))address(value)
 else if(s.includes("\n")&&!v.contact&&/^[\p{L} .'-]+$/u.test(value))v.contact=value
 }
 }
 if(!hasPerson(v)&&!v.name&&!v.site)throw Error(unsupported)
 if(Object.values(v).some(value=>value.length>500))throw Error("A field is too long. Enter contact details manually.")
 return v
}
const sameReference=(x,v)=>(v.email&&norm(v.email)===norm(x.email))||(v.linkedin&&linkedin(v.linkedin)===linkedin(x.linkedin))
const phoneId=s=>String(s||"").replace(/\D/g,"").replace(/^00/,"")
function identify(v){
 const candidates=distinct(records.filter(x=>x.person)).map(x=>{
 const email=!!v.email&&norm(v.email)===norm(x.email),social=!!v.linkedin&&linkedin(v.linkedin)===linkedin(x.linkedin)
 const phone=phoneId(v.phone).length>=7&&phoneId(v.phone)===phoneId(x.phone)
 const name=v.contact&&norm(x.contact)===norm(v.contact)
 const conflict=!!(v.email&&x.email&&!email||v.linkedin&&x.linkedin&&!social||v.contact&&x.contact&&!name||v.name&&!x.anonymous&&norm(raw(company(x)))!==norm(v.name))
 return {x,hit:email||social||phone||name,certain:!conflict&&(email||social||phone&&name)}
 }).filter(r=>r.hit)
 return {matches:candidates.map(r=>r.x),status:!candidates.length?"New contact":candidates.length===1&&candidates[0].certain?"Existing contact":"Possible duplicate"}
}
let scanData=null,scanToken=0,cameraStream=null,scanTimer
function scanner(){
 return '<section class="exchangeView">'+btn("Live Event",icon("back")+"Live Event")+title("Scan QR")+
 '<section class="panel reader"><div class="viewfinder"><video playsinline muted hidden></video><span>'+icon("scan")+'</span></div>'+
 '<div id="scanStatus" role="status">Scan a contact card, LinkedIn profile or website.</div>'+
 btn("camera",icon("camera")+"Scan with camera","primary wide")+btn("stopScan","Cancel camera","outline wide")+'</section>'+
 '<div class="scanChoices">'+btn("upload",icon("upload")+"Upload QR image"+icon("right"),"task")+btn("paste",icon("copy")+"Paste contact information"+icon("right"),"task")+btn("add",icon("user")+"Enter contact manually"+icon("right"),"task")+'</div>'+
 '<input hidden type="file" id="qrFile" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"><small>Processed on this device. Review before saving. No links open automatically.</small></section>'
}
function stopScan(message){
 ++scanToken;clearTimeout(scanTimer)
 cameraStream?.getTracks().forEach(t=>t.stop());cameraStream=null
 const video=$(".reader video")
 if(video){video.srcObject=null;video.hidden=true;$(".reader").classList.remove("reading")}
 if(message&&$("#scanStatus"))$("#scanStatus").textContent=message
}
window.addEventListener("pagehide",()=>stopScan())
document.addEventListener("visibilitychange",()=>{if(document.hidden&&$(".reading"))stopScan("Camera stopped. Tap Scan with camera to restart.")})
function acceptText(text,pasted=false){
 stopScan()
 const data=parseContact(text,pasted)
 dialog.close();scanData=data;navigate("Review")
}
let detector
async function decodeCode(image){
 const width=image.videoWidth||image.naturalWidth||image.width,height=image.videoHeight||image.naturalHeight||image.height
 if(!width||!height)return ""
 const scale=Math.min(1,(image.videoWidth?960:1800)/Math.max(width,height)),canvas=document.createElement("canvas")
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale)
 const g=canvas.getContext("2d",{willReadFrequently:true})
 g.drawImage(image,0,0,canvas.width,canvas.height)
 if("BarcodeDetector" in window&&detector!==false){
 try{
 detector??=new BarcodeDetector({formats:["qr_code"]})
 const [code]=await detector.detect(canvas)
 if(code?.rawValue)return code.rawValue
 }catch{detector=false}
 }
 const pixels=g.getImageData(0,0,canvas.width,canvas.height)
 return jsQR(pixels.data,pixels.width,pixels.height)?.data||""
}
async function scanFile(file){
 if(!file)return
 stopScan("Reading image…")
 const token=scanToken
 if(!/^image\/(png|jpe?g|gif|webp|bmp)$/i.test(file.type)||file.size>15000000)return stopScan("Choose a PNG or JPEG under 15 MB.")
 const url=URL.createObjectURL(file)
 try{
 const pic=new Image();pic.src=url;await pic.decode()
 if(token!==scanToken)return
 const text=await decodeCode(pic)
 if(token!==scanToken)return
 if(!text)return stopScan("No QR code found. Try a clearer image or paste details.")
 try{acceptText(text)}catch(e){stopScan(e.message)}
 }catch{if(token===scanToken)stopScan("Cannot read this image. Try a PNG or JPEG.")}
 finally{URL.revokeObjectURL(url)}
}
async function launchCamera(){
 stopScan()
 if(!navigator.mediaDevices?.getUserMedia)return stopScan("Camera unavailable. Use a secure connection or upload an image.")
 const token=scanToken,video=$(".reader video")
 $(".reader").classList.add("reading");$("#scanStatus").textContent="Waiting for camera permission…"
 try{
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false})
 if(token!==scanToken){stream.getTracks().forEach(t=>t.stop());return}
 cameraStream=stream;video.srcObject=stream;video.hidden=false;await video.play()
 if(token!==scanToken)return
 $("#scanStatus").textContent="Hold the entire QR code inside the frame."
 async function frame(){
 if(token!==scanToken)return
 try{
 const value=await decodeCode(video)
 if(token!==scanToken)return
 if(value){try{acceptText(value)}catch(e){stopScan(e.message)};return}
 scanTimer=setTimeout(frame,220)
 }catch{if(token===scanToken)stopScan("Camera scan failed. Upload an image instead.")}
 }
 frame()
 }catch(e){if(token===scanToken)stopScan(e.name==="NotAllowedError"?"Camera permission denied. Allow camera access or upload an image.":"Camera unavailable. Upload an image or paste details.")}
}
function scanClick(action,id){
 switch(action){
 case "camera":launchCamera();break
 case "stopScan":stopScan("Camera stopped.");break
 case "upload":stopScan();$("#qrFile").click();break
 case "paste":
 stopScan()
 formBox("Paste contact information",'<label>vCard, MECARD, website or contact details<textarea name="text" required rows="7" maxlength="12000" placeholder="Name, email and phone on separate lines"></textarea></label>',"Review contact",v=>{
 try{acceptText(v.text,true)}catch(e){return e.message}
 });break
 case "saveScan":case "captureScan":case "updateScan":saveScan(action,id);break
 default:return false
 }
 return true
}
document.addEventListener("change",({target})=>{
 if(target.id==="qrFile"){scanFile(target.files[0]);target.value=""}
})
function reviewScan(){
 const v=scanData
 return '<section class="exchangeView"><div class="bar">'+title("Review contact")+btn("Live Event","Cancel")+'</div>'+
 '<small>'+ev.name+' · Review before saving</small><div id="recognition">'+recognition(v)+'</div>'+
 '<form id="preview" class="panel pad">'+optional("Contact name","contact",v)+optional("Company","name",v)+optional("Job title","role",v)+optional("Email","email",v,"email")+optional("Phone","phone",v,"tel")+optional("Website","site",v)+optional("LinkedIn profile URL","linkedin",v)+'</form>'+
 '<p role="alert" id="scanError"></p><div class="reviewActions">'+btn("saveScan","Save contact","outline")+btn("captureScan","Save &amp; Quick Capture","primary")+'</div>'+
 '<small>Saving a match links the existing contact without changing shared details. Only Quick Capture records a conversation.</small></section>'
}
function scanValues(){return Object.fromEntries([...new FormData($("#preview"))].map(([k,v])=>[k,v.trim()]))}
function recognition(v){
 const {matches,status}=identify(v)
 const distinctChoice=status==="Possible duplicate"&&!matches.some(x=>sameReference(x,v))?'<label class="agreed"><input type="checkbox" id="separateContact">I checked these matches. Save as a separate person.</label>':""
 return '<div class="scanMatch"><b>'+status+'</b>'+matches.map(x=>{
 const past=records.filter(y=>y.person===x.person),last=past.find(known),tasks=past.filter(openTask),ops=opportunities.filter(o=>o.account===x.account)
 return '<article><strong>'+company(x)+' · '+esc(personName(x))+'</strong><small>Last interaction · '+(last?fmt(dateOf(last))+" · "+esc(last.obs||last.outcome||"Conversation"):"None recorded")+'</small>'+
 '<small>Events · '+distinct(past,y=>y.event).map(y=>events[y.event].name).join(" · ")+'</small>'+
 '<small>Outstanding tasks · '+(tasks.map(y=>esc(y.action)+" ("+fmt(y.date)+")").join(" · ")||"None")+'</small>'+
 ops.map(o=>'<small>Opportunity · '+o.id+" · "+money(o.value)+(o.won?" won":" open")+'</small>').join("")+
 btn("updateScan "+x.id,"Update existing contact","outline")+'</article>'
 }).join("")+distinctChoice+'</div>'
}
document.addEventListener("input",({target})=>{
 if(target.closest("#preview")){$("#recognition").innerHTML=recognition(scanValues());$("#scanError").textContent=""}
})
document.addEventListener("submit",e=>{if(e.target.id==="preview")e.preventDefault()})
function saveScan(action,id){
 const v=scanValues(),{status,matches}=identify(v)
 const error=message=>{$("#scanError").textContent=message;$("#scanError").scrollIntoView({block:"center"})}
 const issue=checkEntry(v)
 if(issue)return error(issue)
 let x
 if(action==="updateScan"){
 x=matches.find(y=>y.id===id)
 if(!x)return error("Check the match again.")
 if(v.name&&!x.anonymous&&norm(v.name)!==norm(raw(company(x))))return error("Company differs. Check the employer before updating this contact.")
 if(!v.name&&!x.anonymous)v.name=raw(company(x))
 const update=register(Object.fromEntries(Object.entries(v).filter(([,s])=>s)),x)
 if(update.error)return error(update.error)
 x=replay().find(y=>y.id===id)
 }else if(status==="Existing contact")x=matches[0]
 else{
 const separate=!!$("#separateContact")?.checked
 if(status==="Possible duplicate"&&!separate)return error("Review the matching record. Update it explicitly or correct the details before saving.")
 const result=register({...v,origin:"QR / contact exchange",collected:true},null,null,separate)
 if(result.error)return error(result.error)
 x=replay().find(y=>y.id===result.id)
 }
 const row=attend(x)
 state.entries[row.id]={...state.entries[row.id],collected:true}
 navigate("Live Event")
 if(action==="captureScan")capture(records.find(y=>y.id===row.id),false,false,true)
 else toast(action==="updateScan"?"Contact updated":"Contact saved to this event")
}
