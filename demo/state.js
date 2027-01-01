const key="esc-showcase-v1-tab"
function fresh(){return {libraries:{},mailSettings:{},reminders:{},salesLog:[],assistantNotes:{},people:{},firms:{},entries:{},preferences:{},event:"E1",records:[],counter:0,custom:{},localEvents:{},companies:{},participants:[],plans:{},steps:{},loaded:{},done:{},notes:{},drafts:{},values:baseline.slice()}}
let state=fresh(),temporary=false
try{Object.assign(state,JSON.parse(sessionStorage.getItem(key))||{})}catch{temporary=true}
function persist(){try{sessionStorage.setItem(key,JSON.stringify(state))}catch{temporary=true}}
function replay(){return unique([...meetings,...attendees,...state.participants,...state.records]).map(m=>joinEntry({...m,...state.plans[m.id],...state.notes[m.id]}))}
function draftText(m){
 if(m.logged||state.notes[m.id]||m.person&&state.preferences[industry()])return compose(m)
 if(m.id==="M01"&&signature(m)===signature(meetings[0]))return "Thanks for speaking with me at the London Commerce Forum. You mentioned that localising product descriptions still takes time ahead of launches.\n\nWould it be useful to review 24 products with your content lead on 18 March, measure current handling time and agree what a repeatable workflow would need to improve?"
 const intro=m.status===2?"Thank you for clarifying your current priorities.":"You mentioned the following."
 const next=m.status===2?"I’ll leave things here for now. My reminder is to "+lower(m.action):"Would it be useful to "+lower(m.action)
 return "Thanks for speaking with me at the "+(events[m.event].raw||events[m.event].name)+". "+intro+(m.obs?" “"+m.obs+"”":"")+"\n\n"+next.replace(/[.?!]+$/,"")+" on "+fmt(m.date)+(m.status===2?".":"?")
}
function lower(s){return s.charAt(0).toLowerCase()+s.slice(1)}
function signature(m){return JSON.stringify([m.status,m.obs,m.action,m.date,m.role,...(m.logged?[m.contact,m.need,m.agreed,m.referred,m.refRole,settings().template]:[])])}
function getDraft(m){return state.drafts[m.id]??={body:draftText(m),sig:signature(m),reviewed:false}}



const historical=Object.keys(events)
const industry=()=>events[state.event]?.profile||state.profile||"commerce"
function hydrate(){
 Object.assign(events,state.localEvents)
 Object.assign(accounts,state.companies)
 Object.assign(profiles,state.custom)
}
hydrate()
function uid(){return "L"+Date.now().toString(36)+Math.random().toString(36).slice(2,9)}
function todayISO(){const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function nextDay(date){return new Date(Date.parse(date)+86400000).toISOString().slice(0,10)}
function known(x){return !x.local||!!state.notes[x.id]}
function resetDemo(){
 for(const [map,added] of [[events,state.localEvents],[profiles,state.custom],[accounts,state.companies]])for(const id in added)delete map[id]
 state=fresh()
}
