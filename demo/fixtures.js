const events={
 E1:{profile:"commerce",name:"London Commerce Forum",date:"2027-03-16",cost:8000,clock:"09:00"},
 E2:{profile:"commerce",name:"Manchester Retail Exchange",date:"2027-04-20",cost:6000,clock:"10:00"},
 E3:{profile:"service",name:"Service Workflow Meet-up",date:"2027-04-22",cost:1500,clock:"09:00"}
}
const accounts={
 A01:["Northstar Outdoor","Head of E-commerce","Expanding into two additional languages","Manual translation may delay the next launch. A shared approval workflow could reduce rework.","9 of 24 products lacked a relevant material attribute in one observed channel. 37.5% of this sample only. No catalogue-wide inference.","Current PIM, team capacity and available resources",1,"How many minutes does each new language add per product?"],
 A02:["Harbor Home","E-commerce Director","New marketplace requirements","Channel-specific rules could create avoidable listing rejections.","A commercial opportunity already existed on 1 March, before London.","Rejection rate and current validation rules",2,"Which marketplace rules cause the most corrections?"],
 A03:["Alder Studio","Founder","One market and just 35 products","The current workflow appears sufficient at this scale.","Single-market catalogue with 35 products.","Plans for new markets",0,"What change would justify replacing your current workflow?"],
 A04:["Summit Goods","Content Manager","Conflicting expansion signals","Localisation needs depend on whether expansion is still planned.","The account brief suggests expansion. The event conversation suggests a pause. Verify before proposing work.","Launch decision and timing",1,"Has the expansion plan been approved or paused?","conflict"],
 A05:["Slate Retail","Product Data Lead","Manual feed adjustments across channels","Repeated channel edits may be reduced with reusable mappings.","Multiple channels require manual changes. A follow-up was agreed.","Time per correction and error frequency",2,"Which feed fields need manual adjustment most often?"],
 A06:["Elm Market","Owner","Two stores and a simple catalogue","Low complexity makes automation a low priority.","No current workflow problem identified.","Future channel plans",0,"Are any new channels planned?"],
 A07:["FieldOps Demo","Service Manager","Six unnecessary handovers in 20 tickets","Routing gaps may be sending tickets to the wrong team.","Six unnecessary handovers in a synthetic sample of 20 support tickets. Wider impact is unverified.","Routing rules, volumes and escalation costs",0]
}
const meetings=[
 ["M01","E1","A01","09:30",0,"We currently translate product descriptions manually and need a repeatable workflow before the next launch.","Review a 24-product sample with the content lead","2027-03-18"],
 ["M02","E1","A02","10:45",0,"New marketplace rules require manual product checks.","Map the new marketplace requirements","2027-03-19"],
 ["M03","E1","A03","14:30",2,"Our workflow is sufficient for 35 products.","Revisit if the catalogue grows","2027-09-16"],
 ["M04","E1","A04","13:00",1,"Expansion may be on hold.","Verify the expansion timeline","2027-03-22"],
 ["M05","E2","A01","10:30",0,"Manual localisation remains a bottleneck. Human approval is essential.","Review approval steps with the content lead","2027-04-23"],
 ["M06","E2","A05","11:30",0,"We manually adjust feeds across several channels.","Review a sample feed together","2027-04-22"],
 ["M07","E2","A06","14:00",2,"Our two stores have no current catalogue issues.","Reassess after a new channel launch","2027-10-20"],
 ["M08","E3","A07","09:45",1,"The sample needs checking against escalation rules.","Validate the handovers with the service lead","2027-04-26"]
].map(([id,event,account,time,status,obs,action,date])=>({id,event,account,time,status,obs,action,date,role:accounts[account][1]}))
const opportunities=[
 {id:"O01",account:"A01",value:16000,created:"2027-03-18",source:"E1",influence:["E2"]},
 {id:"O02",account:"A02",value:20000,created:"2027-03-01",won:"2027-04-12",influence:["E1"]},
 {id:"O03",account:"A05",value:12000,created:"2027-04-21",source:"E2",influence:[]}
]

const descriptions={
 A01:"Outdoor goods retailer expanding its multilingual catalogue.",
 A02:"Home goods retailer selling through marketplaces.",
 A03:"Small studio with 35 products in one market.",
 A04:"Consumer goods brand with an uncertain expansion plan.",
 A05:"Retailer managing product feeds across several channels.",
 A06:"Two-store retailer with a small catalogue.",
 A07:"B2B service team handling support tickets."
}
