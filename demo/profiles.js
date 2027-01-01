const profiles={
 commerce:{allowPilot:true,name:"Commerce / PIM",example:"Product information",target:"Multichannel retailers and consumer brands",roles:["Head of E-commerce","Content Lead","IT","CFO","CEO"],
 signals:["International expansion","New languages","Catalogue complexity","Manual feed changes"],
 solutions:["PIM and digital assets","Enrichment with human-reviewed AI automation","Feed management"],
 questions:["How many products, channels and languages are in scope?","Which PIM and manual steps do you use today?","Who approves content and how do you track rework?"],
 metrics:"Minutes per product and language, content quality, rework and approval",
 pilot:"Compare the current workflow with assisted enrichment on 24 representative products. Check brand tone and require human approval before release."},
 service:{allowPilot:false,name:"IT Service Workflow",example:"Fictional offering",target:"Mid-market B2B service organisations",roles:["Head of Service","Operations","IT","Finance"],
 signals:["Service team growth","Rising ticket volume","Inefficient handovers"],
 solutions:["Ticket triage and knowledge management","Escalation and workflow integration"],
 questions:["How have ticket volumes and response times changed?","Which handovers require escalation?","Which systems hold routing rules and team knowledge?"],
 metrics:"Processing time, handovers, reopened tickets and quality",
 pilot:"Compare assisted triage with current routing on a representative ticket sample. Have service leads check escalation quality."}
}



profiles.commerce.size=profiles.service.size="Mid-market"
profiles.commerce.challenges="manual product updates"
profiles.service.challenges="slow ticket routing"

