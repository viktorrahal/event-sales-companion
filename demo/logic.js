const unique=items=>Array.from(new Map(items.map(item=>[item.id,item])).values())
const snapshot="2027-05-15"
const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000
function report(ids,ms=meetings,ops=opportunities){
 const held=unique(ms).filter(m=>ids.includes(m.event))
 const linked=unique(ops).filter(o=>o.created<=snapshot)
 const sourced=linked.filter(o=>ids.includes(o.source)&&days(events[o.source].date,o.created)>=0&&days(events[o.source].date,o.created)<=30&&held.some(m=>m.event===o.source&&m.account===o.account&&!m.status))
 const influenced=linked.filter(o=>ids.some(id=>o.influence.includes(id)&&o.created<events[id].date&&(!o.won||o.won>=events[id].date)&&held.some(m=>m.event===id&&m.account===o.account)))
 const all=unique([...sourced,...influenced])
 const sum=(rows,won=false)=>rows.reduce((n,o)=>n+(Boolean(o.won&&o.won<=snapshot)===won?o.value:0),0)
 const cost=ids.reduce((n,id)=>n+events[id].cost,0)
 return {held:held.length,qualified:held.filter(m=>!m.status).length,newCount:sourced.length,influenced:influenced.length,open:sum(all),sourceOpen:sum(sourced),influenceOpen:sum(influenced),won:sum(influenced,true),cost,unit:sourced.length?cost/sourced.length:null,all}
}
const baseline=[600,2,6,4,35,50,6000,2000]
function calculate(values){
 if(values.length!==8||values.some((v,i)=>v==null||!String(v).trim()||!Number.isFinite(+v)||+v<0||([0,1,3].includes(i)&&(!Number.isSafeInteger(+v)||+v<1))))return null
 const [sku,lang,min,count,rate,pct,annual,initial]=values.map(Number)
 if(pct>100)return null
 const launch=sku*lang*min/60,year=launch*count,value=year*rate,real=value*pct/100
 if(!Number.isFinite(real+value+year+annual+initial))return null
 return {launch,year,value,real,net:real-annual-initial}
}
