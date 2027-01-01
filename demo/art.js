const paths={
 Today:"M3 5h18v16H3z M7 3v4m10-4v4M3 10h18M8 15h3v2H8z",
 Accounts:"M3 21V5l11-3v19M14 9h7v12M2 21h20M7 8h3m-3 4h3m-3 4h3m7-3h1m-1 4h1",
 "Follow-up":"M3 5h18v14H3z M3 6l9 7 9-7",
 History:"M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2",
 Manager:"M4 20v-7m7 7V4m7 16V9",
 reset:"M4 10a8 8 0 1 1 1 7M4 4v6h6",down:"M6 9l6 6 6-6",right:"M9 6l6 6-6 6",back:"M20 12H4m7-7-7 7 7 7",
 note:"M14 5H4v16h16V11M10 15l1-4 9-9 3 3-9 9z",clock:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2",
 layers:"M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",close:"M6 6l12 12M6 18 18 6",check:"M4 12l5 5L20 6",arrow:"M4 12h16m-6-6 6 6-6 6",search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",spark:"M10 3Q10 12 2 13Q10 13 10 22Q10 13 18 13Q10 12 10 3M19 2v6m-3-3h6",plus:"M12 5v14M5 12h14",
 replay:"M3 10a9 9 0 1 1 1 7M3 4v6h6M10 9l5 3-5 3z"
}
function icon(k){return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
function mark(a){
 const shape={A01:"M2 27 14 5l5 9-3 5-2-4-7 12zM12 27 23 9l11 18H22l-3-5h6l-2-4-6 9z",A02:"M5 16 18 4l13 12v15H20V20h-4v11H5z",A03:"M4 30 16 5h4l12 25h-6L18 13l-8 17zM14 27l4-8 4 8z",A04:"M2 28 17 6h6L9 28zM13 28l12-18 9 18H20l4-6h2l-1-2-6 8z",A05:"M4 10 29 4v7L4 17zm0 10 25-6v7L4 27zm0 10 25-6v5L4 35z",A06:"M5 28Q2 4 32 4Q32 31 11 30L25 12z",A07:"M6 4h25v7H13v6h13v6H13v9H6z"}[a]
 if(!shape)return '<span class="mark">'+icon("Accounts")+'</span>'
 return '<span class="mark '+a+'"><svg viewBox="0 0 36 36" fill="currentColor"><path d="'+shape+'"/></svg></span>'
}
function skyline(id){
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("")
 const houses=(y,n,w)=>repeat(n,i=>{let h=14+(i*37%47),x=i*w;return '<path d="M'+x+' '+y+'v-'+h+'h'+(w-3)+'v'+h+'z"/>'})
 const tower='<path d="M-14 167V66h-3l4-8V44L-6 29 0 4 6 29 13 44v14l4 8h-3v101z"/><path fill="#d2eae4" d="M-12 68h24v27h-24zM-11 48h22v9h-22z"/><circle cy="81" r="10" fill="#eff8eb"/><path d="M0 74v7l5 2M-15 99h30M-15 104h30M-15 155h30" fill="none"/>'+repeat(5,i=>'<path stroke="#b3d8d1" d="M'+(i*5-10)+' 108v43m0-101v6"/>')
 return `<svg class="sky" viewBox="0 0 540 210" aria-hidden="true">
 <circle cx="353" cy="96" r="82" fill="#f7f6d9"/>
 <path stroke="#fff" opacity=".8" stroke-width="3" d="M34 79h84m-63-7h91m63-30h82m-47-6h75m119 20h70M161 92h110"/>
 <path stroke="#488581" fill="none" d="M240 67q5-2 9 3 3-6 10-6m-41 13q5-2 8 2 2-5 8-5m199-48q6-1 10 4 3-7 11-7"/>
 <g fill="#aad4cd">${houses(168,25,23)}</g>
 ${id==="E1"?`<g transform="translate(145 113)" stroke="#569994" fill="none"><circle r="61" stroke-width="2"/><circle r="57"/>${repeat(24,i=>'<g transform="rotate('+i*15+')"><path stroke-width=".55" d="M0 0L0 -60"/><rect x="-3" y="-65" width="6" height="4" rx="2" fill="#569994"/></g>')}<path d="M-20 56 0 0l19 56" stroke-width="4"/><circle r="4" fill="#397e7d"/></g>
 <g fill="#5b9995" stroke="#286968" transform="translate(360 0)">${tower}</g>
 <g fill="#488883" stroke="#246766"><path d="M377 167v-48h18v-10h130v58z"/>${repeat(6,i=>'<path transform="translate('+(397+24*i)+' 0)" d="M0 111V82l3 9 3-9v29l9 8H-4z"/>')}<path d="M486 166V85l4-21 4 18h17l4-18 4 21v81z"/></g>`:`<g fill="#589692" stroke="#317673">${repeat(8,i=>'<g transform="translate('+(130+i*54)+' '+(55+i*23%54)+')"><path d="M0 120V10L40 0v120z"/>'+repeat(5,j=>'<path stroke="#abdbd5" d="M'+(5+7*j)+' 16v95"/>')+'</g>')}</g>`}
 <path fill="#347875" d="M231 166v-42h310v42z"/>${repeat(43,i=>'<path stroke="#a8d1bd" stroke-width="2" d="M'+(239+i*7)+' 131v10m0 4v10"/>')}
 <path fill="#8fc8bf" d="M0 165h540v45H0z"/><path fill="#266969" d="M0 146l345 17v8l-345-14z"/>
 ${repeat(5,i=>'<path transform="translate('+(i*69)+' '+(152+i*3)+')" fill="#266969" d="M0 0h70v18h-6C62 3 8 2 6 18H0z"/>')}
 <path stroke="#d3ede4" stroke-width="2" d="M70 181h130m-52 7h96m35-6h105m-54 9h86m-24-11h110m-307 20h173m75 1h80"/>
 <path fill="#235e61" d="M370 181h93l-11 7h-72zM387 179v-7h53v7z"/><path stroke="#d2eae4" stroke-dasharray="4 2" stroke-width="3" d="M390 175h48"/>
 </svg>`
}


Object.assign(paths,{Prepare:paths.Today,"Live Event":"M8 7a7 7 0 0 0 0 10M16 7a7 7 0 0 1 0 10M5 4a11 11 0 0 0 0 16M19 4a11 11 0 0 1 0 16M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",Insights:paths.Manager,settings:"M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2M15 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0",home:"M3 10l9-8 9 8v11h-7v-7h-4v7H3z"})

paths.radar="M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l9-9"
