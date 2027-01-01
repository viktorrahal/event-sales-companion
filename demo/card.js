// Separate local and practice cards. Only shared fields leave the editor.
Object.assign(paths,{
 scan:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m4-8h3v3H7zm7 0h3v3h-3zm-7 7h3v3H7zm7 0h3v3h-3z",
 card:"M2 5h20v14H2zM13 10h6m-6 4h4M5 16c0-3 6-3 6 0M10 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
 camera:"M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
 upload:"M12 16V3m-5 5 5-5 5 5M3 14v7h18v-7",
 user:"M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21c0-9 16-9 16 0M20 6v6m-3-3h6",
 expand:"M3 10V3h7m4 0h7v7m0 4v7h-7m-4 0H3v-7",
 download:"M12 3v13m-5-5 5 5 5-5M4 20h16",
 copy:"M8 8h13v13H8zM4 16H3V3h13v1"
})
const cardLabels={first:"First name",last:"Last name",role:"Job title",name:"Company",phone:"Mobile phone",email:"Email",site:"Website",linkedin:"LinkedIn profile URL"}
const exampleCard={first:"Åsa",last:"Öster",role:"Head of E-commerce",name:"Äng & Fjord",phone:"+44 7700 900123",email:"asa@fjord.example",site:"https://fjord.example",linkedin:"https://www.linkedin.com/in/fictional-asa-oster-example",share:Object.keys(cardLabels)}
const cardKey=()=>isDemo()?"practiceCard":"personalCard"
const cardData=()=>state[cardKey()]||(isDemo()?exampleCard:{share:Object.keys(cardLabels)})
const sharedCard=()=>pick(cardData(),cardData().share)
const fullName=v=>[v.first,v.last].filter(Boolean).join(" ")
const vEscape=s=>String(s||"").replace(/([\\;,])/g,"\\$1").replace(/\r?\n/g,"\\n")
const webAddress=s=>/^https?:\/\//i.test(s)?s:"https://"+s
function vCard(v){
 const label=fullName(v)||v.name||v.email||v.phone||v.site||v.linkedin||v.role
 if(!label)return ""
 const lines=["BEGIN:VCARD","VERSION:3.0","N:"+[v.last,v.first,"","",""].map(vEscape).join(";"),"FN:"+vEscape(label)]
 for(const [k,prop] of Object.entries({name:"ORG",role:"TITLE",phone:"TEL;TYPE=CELL",email:"EMAIL;TYPE=INTERNET",site:"URL",linkedin:"URL;TYPE=WORK"}))
 if(v[k])lines.push(prop+":"+vEscape(["linkedin","site"].includes(k)?webAddress(v[k]):v[k]))
 return [...lines,"END:VCARD",""].join("\r\n")
}
function qrCanvas(text){
 const code=qrcode(0,"M")
 qrcode.stringToBytes=s=>Array.from(new TextEncoder().encode(s))
 code.addData(text,"Byte");code.make()
 const n=code.getModuleCount(),canvas=document.createElement("canvas")
 canvas.width=canvas.height=(n+8)*12
 const g=canvas.getContext("2d")
 g.fillStyle="white";g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle="black"
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(code.isDark(r,c))g.fillRect((c+4)*12,(r+4)*12,12,12)
 return canvas
}
let profileQR=false
function cardImage(){
 const data=sharedCard(),payload=profileQR?webAddress(data.linkedin):vCard(data)
 return '<img class="codeImage" alt="'+(profileQR?"LinkedIn profile":"Contact vCard")+' QR code" src="'+qrCanvas(payload).toDataURL()+'">'
}
function cardView(){
 const v=sharedCard()
 if(!v.linkedin)profileQR=false
 return '<div class="exchangeView">'+btn("Live Event",icon("back")+"Live Event")+'<div class="bar">'+title("My Business Card")+btn("editCard","Edit "+icon("note"))+'</div>'+
 (vCard(v)?'<section class="panel shareCard"><div class="tabs">'+btn("vCard","Contact QR",!profileQR?"primary":"outline")+(v.linkedin?btn("profileQR","LinkedIn QR",profileQR?"primary":"outline"):"")+'</div>'+
 cardImage()+'<h2>'+esc(profileQR?"LinkedIn profile":fullName(v)||v.name||"My details")+'</h2><small>'+esc(profileQR?webAddress(v.linkedin):[v.role,v.name].filter(Boolean).join(" · "))+'</small>'+
 btn("expandQR",icon("expand")+"Full screen","outline")+'</section><div class="bar">'+btn("downloadCard",icon("download")+"Download vCard")+btn("copyCard",icon("copy")+"Copy details")+'</div>'+
 '<details class="panel pad"><summary>Shared contact details</summary>'+Object.entries(v).filter(([,s])=>s).map(([k,s])=>'<p><b>'+cardLabels[k]+'</b> · '+esc(s)+'</p>').join("")+'</details>':
 '<div class="panel pad"><p>Choose which details to share on your card.</p>'+btn("editCard","Set up my card","primary")+'</div>')+
 '<small class="cardNote">'+(isDemo()?"Fictional practice card · Your personal card stays separate.":"Saved in this browser · Only selected fields are shared.")+'</small></div>'
}
function editCard(){
 const data=cardData()
 formBox(isDemo()?"Edit practice card":"Edit business card",'<p>Check Share for each field to include in the QR code, file and copied details.</p>'+
 Object.entries(cardLabels).map(([k,l])=>'<div class="shareField">'+optional(l,k,data,k==="phone"?"tel":"text")+'<label><input type="checkbox" name="share_'+k+'" '+(data.share.includes(k)?"checked":"")+' aria-label="Share '+l+'">Share</label></div>').join(""),"Save card",values=>{
 const v=pick(values,Object.keys(cardLabels)),share=Object.keys(v).filter(k=>values["share_"+k])
 const issue=checkEntry({...v,contact:fullName(v)})
 if(issue)return issue
 const text=vCard(pick(v,share))
 if(text){try{qrCanvas(text)}catch{return "Too much text for one QR code. Share fewer fields."}}
 state[cardKey()]={...v,share};profileQR=false;persist();render()
 })
}
async function copyCard(){
 const v=sharedCard(),text=[fullName(v),v.role,v.name,v.phone,v.email,v.site,v.linkedin].filter(Boolean).join("\n")
 try{await navigator.clipboard.writeText(text);toast("Shared details copied")}
 catch{modal(["Copy shared details",'<textarea rows="9" readonly aria-label="Shared details">'+esc(text)+'</textarea>']);$("dialog textarea").select()}
}
function cardClick(action){
 switch(action){
 case "Card":profileQR=false;navigate("Card");break
 case "editCard":editCard();break
 case "profileQR":case "vCard":profileQR=action==="profileQR";render();break
 case "expandQR":
 modal([profileQR?"LinkedIn profile":"Contact QR",'<div class="largeQR">'+cardImage()+btn("close","Close","outline")+'</div>'])
 break
 case "downloadCard":{
 const a=document.createElement("a")
 a.href=URL.createObjectURL(new Blob([vCard(sharedCard())],{type:"text/vcard;charset=utf-8"}))
 a.download=isDemo()?"sample-contact.vcf":"contact.vcf";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);break
 }
 case "copyCard":copyCard();break
 default:return false
 }
 return true
}
