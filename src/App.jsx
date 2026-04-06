import { useState, useEffect, useCallback, useMemo } from "react";

const C = {
  green:"#004D3D",greenMid:"#338C6E",greenLight:"#E6F0ED",greenAccent:"#4CA97C",
  white:"#FFFFFF",dark:"#1A2B23",gray:"#5F7068",grayLight:"#A8B8B0",
  grayBorder:"#D4DDD8",amber:"#C8963E",amberLight:"#FFF8ED",red:"#B85454",
  redLight:"#FFF0F0",blue:"#3B7DD8",purple:"#7B5EA7",dh:"#D46A00",dhLight:"#FFF6EC",
};
const font=`'Calibri','Segoe UI',sans-serif`;
const store={get:k=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},del:k=>{try{localStorage.removeItem(k)}catch{}}};

const AT={
  FTO:{label:"Flexible Time Off",color:C.green,approval:true},
  SICK:{label:"Sick Leave",color:C.amber,approval:false},
  MEDICAL:{label:"Medical Absence",color:C.red,approval:false},
  BEREAVEMENT:{label:"Bereavement",color:C.gray,approval:false},
  JURY:{label:"Jury Duty",color:C.blue,approval:false},
  PARENTAL:{label:"Parental Leave",color:C.purple,approval:false},
};
const ST={PPM:"pending_pm",PD:"pm_denied",PWG:"pending_wgm",WD:"wgm_denied",PDH:"pending_dh",DD:"dh_denied",POR:"pending_oracle",DONE:"completed",AUTO:"auto_approved"};
const STL={[ST.PPM]:"Pending PM",[ST.PD]:"PM Denied",[ST.PWG]:"Pending WGM",[ST.WD]:"WGM Denied",[ST.PDH]:"Pending DH",[ST.DD]:"DH Denied",[ST.POR]:"Enter Oracle",[ST.DONE]:"Completed",[ST.AUTO]:"Auto-Approved"};
const STC={[ST.PPM]:C.amber,[ST.PD]:C.red,[ST.PWG]:C.amber,[ST.WD]:C.red,[ST.PDH]:C.dh,[ST.DD]:C.red,[ST.POR]:C.amber,[ST.DONE]:C.green,[ST.AUTO]:C.greenAccent};

function genWeeks(){const w=[];const s=new Date(2026,2,2);for(let i=0;i<22;i++){const ws=new Date(s);ws.setDate(ws.getDate()+i*7);const we=new Date(ws);we.setDate(we.getDate()+4);const b={FTO:~~(Math.random()*450+280),SICK:~~(Math.random()*110+30),MEDICAL:~~(Math.random()*50+8),BEREAVEMENT:~~(Math.random()*20),JURY:~~(Math.random()*16),PARENTAL:~~(Math.random()*35)};w.push({weekStart:ws.toISOString().slice(0,10),weekEnd:we.toISOString().slice(0,10),weekNum:i+1,breakdown:b,total:Object.values(b).reduce((a,c)=>a+c,0)});}return w;}
function getBD(s,e){if(!s||!e)return 0;let d=new Date(s+"T00:00:00");const en=new Date(e+"T00:00:00");let c=0;while(d<=en){if(d.getDay()!==0&&d.getDay()!==6)c++;d.setDate(d.getDate()+1);}return c;}
function getAdv(s){if(!s)return 0;const t=new Date();t.setHours(0,0,0,0);return Math.floor((new Date(s+"T00:00:00")-t)/864e5);}
function getReqN(bd,r){if(r==="Mexico"){if(bd<=5)return 30;if(bd<=12)return 60;return 90;}if(bd<=5)return 30;if(bd<=15)return 60;return 90;}
function needsDH(sd,ed,rg,wks,cap){if(!sd||!ed)return false;const bd=getBD(sd,ed),hrs=bd*8,ad=getAdv(sd),rn=getReqN(bd,rg),mn=ad>=rn,wm=wks.find(w=>sd>=w.weekStart&&sd<=w.weekEnd),wr=wm?cap-wm.total:cap;return bd>15||!mn||hrs>wr;}
function getMK(ds){return new Date(ds+"T00:00:00").toLocaleDateString("en-US",{month:"short",year:"numeric"});}
function grpM(wks){const m={};wks.forEach(w=>{const k=getMK(w.weekStart);if(!m[k])m[k]={label:k,breakdown:{},total:0,wc:0,weeks:[]};m[k].wc++;m[k].total+=w.total;m[k].weeks.push(w);Object.entries(w.breakdown).forEach(([t,h])=>{m[k].breakdown[t]=(m[k].breakdown[t]||0)+h;});});return Object.values(m);}

// ── Simple Bar Chart Component ──
function MiniBarChart({data,colors,labels,height=120,cap:chartCap}){
  const max=chartCap||Math.max(...data,1);
  return <div style={{display:"flex",alignItems:"flex-end",gap:4,height,padding:"0 4px"}}>
    {data.map((v,i)=>{const h=Math.max((v/max)*height*0.85,2);const pct=~~((v/max)*100);
      return <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
        <span style={{fontSize:8,color:C.gray,fontFamily:font}}>{v}h</span>
        <div style={{width:"100%",height:h,backgroundColor:colors?colors[i]:C.green,borderRadius:"3px 3px 0 0",opacity:0.85,transition:"height 0.3s ease"}}/>
        <span style={{fontSize:8,color:C.gray,fontFamily:font,textAlign:"center",lineHeight:1.1}}>{labels?labels[i]:""}</span>
      </div>;})}
  </div>;
}

// ── Donut Chart Component ──
function DonutChart({data,colors,labels,size=130}){
  const total=data.reduce((a,c)=>a+c,0);
  if(total===0)return null;
  const r=size/2,stroke=18,cr=r-stroke/2;
  const circ=2*Math.PI*cr;
  let offset=0;
  return <div style={{display:"flex",alignItems:"center",gap:16}}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {data.map((v,i)=>{const pct=v/total;const dash=pct*circ;const gap=circ-dash;const rot=-90+offset*360;offset+=pct;
        return pct>0?<circle key={i} cx={r} cy={r} r={cr} fill="none" stroke={colors[i]} strokeWidth={stroke} strokeDasharray={`${dash} ${gap}`} transform={`rotate(${rot} ${r} ${r})`} style={{opacity:0.85}}/>:null;})}
      <text x={r} y={r-4} textAnchor="middle" fontSize="16" fontWeight="700" fill={C.dark} fontFamily={font}>{total}h</text>
      <text x={r} y={r+12} textAnchor="middle" fontSize="9" fill={C.gray} fontFamily={font}>Total</text>
    </svg>
    <div style={{display:"flex",flexDirection:"column",gap:3}}>
      {labels.map((l,i)=>data[i]>0?<div key={i} style={{display:"flex",alignItems:"center",gap:5,fontSize:11,fontFamily:font}}>
        <div style={{width:8,height:8,borderRadius:2,backgroundColor:colors[i],flexShrink:0}}/>
        <span style={{color:C.dark,fontWeight:600}}>{data[i]}h</span>
        <span style={{color:C.gray}}>{l} ({~~((data[i]/total)*100)}%)</span>
      </div>:null)}
    </div>
  </div>;
}

// ── AI Insights Generator (expanded) ──
function generateInsights(reqs,wks,cap){
  const insights=[];
  const byPerson={};reqs.forEach(r=>{byPerson[r.collaborator]=(byPerson[r.collaborator]||0)+1;});
  Object.entries(byPerson).filter(([,c])=>c>=3).sort((a,b)=>b[1]-a[1]).forEach(([name,c])=>{
    insights.push({type:"warning",title:`${name} has ${c} absence requests`,desc:`High frequency. Review if workload redistribution or wellbeing support is needed. Consider scheduling a 1:1 check-in.`});
  });
  const hotWeeks=wks.filter(w=>(w.total/cap)>=0.75);
  if(hotWeeks.length>0)insights.push({type:"alert",title:`${hotWeeks.length} weeks at or above 75% allowance`,desc:`These weeks have limited remaining capacity. Consider pausing new FTO approvals and directing collaborators to lower-usage periods.`});
  const overWeeks=wks.filter(w=>(w.total/cap)>=1);
  if(overWeeks.length>0)insights.push({type:"critical",title:`${overWeeks.length} weeks exceeded weekly cap (${cap}h)`,desc:`Billable capacity is at risk for these periods. Immediate action recommended: review and redistribute approved absences where possible, restrict new approvals.`});
  const totalSick=wks.reduce((a,w)=>a+w.breakdown.SICK,0);
  const avgSick=totalSick/wks.length;
  const recentSick=wks.slice(-4).reduce((a,w)=>a+w.breakdown.SICK,0)/4;
  if(recentSick>avgSick*1.3)insights.push({type:"warning",title:"Sick leave trending up",desc:`Recent 4-week average (${~~recentSick}h/wk) is ${~~((recentSick/avgSick-1)*100)}% above overall average (${~~avgSick}h/wk). Monitor for potential seasonal pattern or team burnout indicators.`});
  const pending=reqs.filter(r=>[ST.PPM,ST.PWG,ST.PDH].includes(r.status));
  if(pending.length>0)insights.push({type:"action",title:`${pending.length} requests awaiting approval`,desc:`Breakdown: ${pending.filter(r=>r.status===ST.PPM).length} at PM level, ${pending.filter(r=>r.status===ST.PWG).length} at WGM level, ${pending.filter(r=>r.status===ST.PDH).length} at Delivery Head. Aging requests can delay capacity planning.`});
  const ftoTotal=wks.reduce((a,w)=>a+w.breakdown.FTO,0);
  const allTotal=wks.reduce((a,w)=>a+w.total,0);
  const ftoPct=allTotal>0?~~((ftoTotal/allTotal)*100):0;
  insights.push({type:"info",title:`FTO represents ${ftoPct}% of all absence hours`,desc:`${ftoTotal}h out of ${allTotal}h total. ${ftoPct>70?"FTO is the dominant driver. Consider whether policy adjustments or approval tightening are needed.":"Distribution across absence types looks balanced."}`});
  const needsOracle=reqs.filter(r=>r.status===ST.POR||r.status===ST.AUTO);
  if(needsOracle.length>0)insights.push({type:"action",title:`${needsOracle.length} approved absences not yet in Oracle Cloud`,desc:`These must be recorded promptly for accurate HR records, payroll processing, and capacity reporting. Follow up with collaborators.`});
  // Average weekly usage
  const avgWeekly=allTotal>0?~~(allTotal/wks.length):0;
  const avgPct=~~((avgWeekly/cap)*100);
  insights.push({type:avgPct>=80?"alert":"info",title:`Average weekly allowance usage: ${avgPct}% (${avgWeekly}h/wk)`,desc:`${avgPct>=80?"Running close to capacity on average. Limited buffer for unplanned absences.":"Healthy average with room for unplanned absences."} Target: keep below 85% for operational buffer.`});
  // Denied requests
  const denied=reqs.filter(r=>[ST.PD,ST.WD,ST.DD].includes(r.status));
  if(denied.length>0)insights.push({type:"info",title:`${denied.length} requests have been denied`,desc:`Review whether denied collaborators need guidance on alternative dates or whether patterns indicate systemic planning issues.`});
  // DH escalations
  const dhReqs=reqs.filter(r=>r.needsDH);
  if(dhReqs.length>0)insights.push({type:"warning",title:`${dhReqs.length} requests required Delivery Head escalation`,desc:`High escalation volume may indicate that advance notice policies need reinforcement or that weekly caps should be reviewed.`});
  return insights;
}

// ── Month AI Summary ──
function monthAISummary(month,cap){
  const mc=cap*month.wc,pct=~~((month.total/mc)*100);
  const peak=month.weeks.reduce((a,w)=>w.total>a.total?w:a,month.weeks[0]);
  const peakPct=~~((peak.total/cap)*100);
  const lines=[];
  lines.push(pct>=90?`Critical: ${month.label} is at ${pct}% allowance usage. Very limited room for additional approvals.`:pct>=75?`Advisory: ${month.label} is at ${pct}% allowance usage. Approaching capacity limits.`:`Healthy: ${month.label} is at ${pct}% allowance usage. Sufficient capacity available.`);
  lines.push(`Peak week: Wk ${peak.weekNum} (${peak.weekStart}) at ${peakPct}% with ${peak.total}h consumed.`);
  const topType=Object.entries(month.breakdown).sort((a,b)=>b[1]-a[1])[0];
  lines.push(`Largest category: ${AT[topType[0]]?.label} with ${topType[1]}h (${~~((topType[1]/month.total)*100)}% of total).`);
  if(pct>=75)lines.push(`Action: Consider pausing FTO approvals for remaining weeks in ${month.label} and guide collaborators to alternative months.`);
  else lines.push(`Action: Continue standard approval process. Monitor weekly for spikes.`);
  return lines;
}

function getUserAlerts(wks,cap){
  const alerts=[];
  const upcoming=wks.filter(w=>{const ws=new Date(w.weekStart+"T00:00:00");const now=new Date();now.setHours(0,0,0,0);return ws>=now;});
  const busy=upcoming.filter(w=>(w.total/cap)>=0.75);
  if(busy.length>0){const next=busy[0];const pct=~~((next.total/cap)*100);
    alerts.push({type:pct>=100?"closed":"busy",pct,msg:pct>=100?`Week of ${next.weekStart} is fully booked (${pct}%). Consider an alternative week.`:`Week of ${next.weekStart} is getting busy (${pct}% used). Submit your request soon to secure availability.`});}
  const nextMonth=upcoming.length>=4?upcoming.slice(0,4):upcoming;
  if(nextMonth.length>0){const avg=~~(nextMonth.reduce((a,w)=>a+((w.total/cap)*100),0)/nextMonth.length);
    if(avg>=65)alerts.push({type:"trend",pct:avg,msg:`The next ${nextMonth.length} weeks average ${avg}% capacity. Plan your time off early to avoid peak periods.`});}
  return alerts;
}

// ── Components ──
function Badge({status}){return <span style={{display:"inline-block",padding:"2px 9px",borderRadius:11,fontSize:10,fontWeight:600,fontFamily:font,color:C.white,backgroundColor:STC[status]||C.gray}}>{STL[status]}</span>;}
function TBadge({type}){const t=AT[type];return <span style={{display:"inline-block",padding:"2px 8px",borderRadius:10,fontSize:10,fontWeight:600,fontFamily:font,color:C.white,backgroundColor:t?.color||C.gray}}>{t?.label||type}</span>;}
function Steps({status,showDH}){
  const s=[{l:"Submit",n:"1"},{l:"PM",n:"2"},{l:"WGM",n:"3"}];
  if(showDH)s.push({l:"DH",n:"4"});
  s.push({l:"Oracle",n:showDH?"5":"4"},{l:"Done",n:"✓"});
  const ord=[ST.PPM,ST.PWG];if(showDH)ord.push(ST.PDH);ord.push(ST.POR,ST.DONE);
  const denied=[ST.PD,ST.WD,ST.DD].includes(status);
  const isDone=status===ST.DONE;
  const idx=denied?-1:isDone?s.length:status===ST.AUTO?s.length:ord.indexOf(status)+1;
  return <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:0,margin:"10px 0"}}>{s.map((st,i)=><div key={i} style={{display:"flex",alignItems:"center"}}><div style={{display:"flex",flexDirection:"column",alignItems:"center",minWidth:showDH?36:44}}><div style={{width:24,height:24,borderRadius:"50%",backgroundColor:i<idx?C.green:denied?C.red:C.grayBorder,color:i<idx||denied?C.white:C.gray,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,fontFamily:font}}>{st.n}</div><span style={{fontSize:8,color:i<idx?C.dark:C.grayLight,marginTop:2,fontFamily:font,fontWeight:i<idx?600:400}}>{st.l}</span></div>{i<s.length-1&&<div style={{width:showDH?12:20,height:2,backgroundColor:i<idx-1?C.green:C.grayBorder,marginBottom:12}}/>}</div>)}</div>;
}
function AIRec({req,wks,cap}){
  if(!req.startDate||!req.endDate)return null;
  const bd=getBD(req.startDate,req.endDate),hrs=bd*8,ad=getAdv(req.startDate),rn=getReqN(bd,req.region);
  const mn=ad>=rn,wm=wks.find(w=>req.startDate>=w.weekStart&&req.startDate<=w.weekEnd),wr=wm?cap-wm.total:cap,wb=hrs<=wr,ndh=bd>15||!mn||!wb;
  const pos=[],iss=[];
  if(mn)pos.push(`${ad}d notice meets ${rn}d requirement`);else iss.push(`${ad}d notice. Needs ${rn}d. DH required.`);
  if(wb)pos.push(`${hrs}h within ${wr}h remaining`);else iss.push(`${hrs}h exceeds ${wr}h remaining`);
  if(ndh&&mn&&wb)iss.push(">15 days. DH escalation");
  const rc=iss.length===0?"approve":wb?"conditional":"deny";
  const bg=rc==="approve"?C.greenLight:rc==="conditional"?C.amberLight:C.redLight;
  const tc=rc==="approve"?C.green:rc==="conditional"?C.amber:C.red;
  return <div style={{backgroundColor:bg,border:`1px solid ${tc}`,borderRadius:6,padding:10,margin:"8px 0",fontFamily:font}}><div style={{fontSize:10,fontWeight:700,color:tc,marginBottom:3,letterSpacing:1}}>AI: {rc==="approve"?"APPROVE":rc==="conditional"?"REVIEW":"DENY"}</div>{pos.map((p,i)=><div key={`p${i}`} style={{fontSize:11,color:C.green,marginBottom:1}}>+ {p}</div>)}{iss.map((p,i)=><div key={`i${i}`} style={{fontSize:11,color:C.red,marginBottom:1}}>- {p}</div>)}<div style={{fontSize:9,color:C.gray,marginTop:3,fontStyle:"italic"}}>{bd}d / {hrs}h{req.region==="Mexico"?" / Mexico":""}</div></div>;
}

// ── MAIN APP ──
export default function App(){
  const [role,setRole]=useState(null);
  const [reqs,setReqs]=useState([]);
  const [wks,setWks]=useState([]);
  const [cap,setCap]=useState(1200);
  const [view,setView]=useState("list");
  const [sel,setSel]=useState(null);
  const [aView,setAView]=useState("insights");
  const [drillMonth,setDrillMonth]=useState(null);
  const [timeFilter,setTimeFilter]=useState("all"); // all, year, month, week
  const [selectedMonth,setSelectedMonth]=useState(null); // for month filter drill
  const [form,setForm]=useState({collaborator:"",absenceType:"FTO",serviceLine:"Commerce",region:"Global",startDate:"",endDate:"",pm:"",coveragePlan:""});

  useEffect(()=>{
    const sr=store.get("fto-r4");if(sr)setReqs(sr);
    let sw=store.get("fto-w4");if(!sw){sw=genWeeks();store.set("fto-w4",sw);}setWks(sw);
    const sc=store.get("fto-c4");if(sc)setCap(sc);
  },[]);
  const saveR=useCallback(r=>{setReqs(r);store.set("fto-r4",r);},[]);
  const saveC=useCallback(v=>{setCap(v);store.set("fto-c4",v);},[]);

  const submit=()=>{
    if(!form.collaborator||!form.startDate||!form.endDate)return;
    const bd=getBD(form.startDate,form.endDate),hrs=bd*8,na=AT[form.absenceType]?.approval;
    const dh=na?needsDH(form.startDate,form.endDate,form.region,wks,cap):false;
    const nr={...form,id:Date.now().toString(),bizDays:bd,hours:hrs,needsDH:dh,status:na?ST.PPM:ST.AUTO,submittedAt:new Date().toISOString(),history:[{action:na?(dh?"Submitted (DH escalation flagged)":"Submitted for approval"):`Auto-approved (${AT[form.absenceType]?.label})`,by:form.collaborator,at:new Date().toISOString()}]};
    if(!na)nr.history.push({action:"Enter in Oracle Cloud",by:"System",at:new Date().toISOString()});
    saveR([nr,...reqs]);setForm({collaborator:"",absenceType:"FTO",serviceLine:"Commerce",region:"Global",startDate:"",endDate:"",pm:"",coveragePlan:""});setSel(nr);setView("detail");
  };
  const act=(id,action)=>{
    const nr=reqs.map(r=>{if(r.id!==id)return r;const u={...r,history:[...r.history]};
      if(action==="pm_approve"){u.status=ST.PWG;u.history.push({action:"PM Approved",by:r.pm,at:new Date().toISOString()});}
      else if(action==="pm_deny"){u.status=ST.PD;u.history.push({action:"PM Denied",by:r.pm,at:new Date().toISOString()});}
      else if(action==="wgm_approve"){if(u.needsDH){u.status=ST.PDH;u.history.push({action:"WGM Approved. Escalated to DH",by:"WGM Lead",at:new Date().toISOString()});}else{u.status=ST.POR;u.history.push({action:"WGM Approved",by:"WGM Lead",at:new Date().toISOString()});}}
      else if(action==="wgm_deny"){u.status=ST.WD;u.history.push({action:"WGM Denied",by:"WGM Lead",at:new Date().toISOString()});}
      else if(action==="dh_approve"){u.status=ST.POR;u.history.push({action:"Delivery Head Approved",by:"Delivery Head",at:new Date().toISOString()});}
      else if(action==="dh_deny"){u.status=ST.DD;u.history.push({action:"Delivery Head Denied",by:"Delivery Head",at:new Date().toISOString()});}
      else if(action==="oracle"){u.status=ST.DONE;u.history.push({action:"Recorded in Oracle Cloud",by:r.collaborator,at:new Date().toISOString()});}
      setSel(u);return u;});
    saveR(nr);
  };
  const reset=()=>{const d=genWeeks();setWks(d);setReqs([]);setCap(1200);setView("list");setSel(null);setDrillMonth(null);store.set("fto-w4",d);store.del("fto-r4");store.set("fto-c4",1200);};

  const months=useMemo(()=>grpM(wks),[wks]);
  const insights=useMemo(()=>generateInsights(reqs,wks,cap),[reqs,wks,cap]);
  const userAlerts=useMemo(()=>getUserAlerts(wks,cap),[wks,cap]);
  const pending=reqs.filter(r=>[ST.PPM,ST.PWG,ST.PDH].includes(r.status));
  const byType={};reqs.forEach(r=>{byType[r.absenceType]=(byType[r.absenceType]||0)+1;});

  // Time-filtered weeks
  const availableMonths=useMemo(()=>{const s=new Set();wks.forEach(w=>s.add(getMK(w.weekStart)));return [...s];},[wks]);
  const availableYears=useMemo(()=>{const s=new Set();wks.forEach(w=>s.add(new Date(w.weekStart+"T00:00:00").getFullYear().toString()));return [...s];},[wks]);

  const filteredWks=useMemo(()=>{
    if(timeFilter==="all")return wks;
    if(timeFilter==="year"&&selectedMonth){return wks.filter(w=>new Date(w.weekStart+"T00:00:00").getFullYear().toString()===selectedMonth);}
    if(timeFilter==="month"&&selectedMonth){return wks.filter(w=>getMK(w.weekStart)===selectedMonth);}
    return wks;
  },[wks,timeFilter,selectedMonth]);

  const TimeFilterBar=({onChange})=>{
    const filterBtn=(label,val)=>(<button key={val} onClick={()=>{
      if(val==="all"){setTimeFilter("all");setSelectedMonth(null);}
      else{setTimeFilter(val);if(val==="month")setSelectedMonth(availableMonths[0]||null);if(val==="year")setSelectedMonth(availableYears[0]||null);}
      if(onChange)onChange();
    }} style={{padding:"5px 14px",borderRadius:5,fontSize:11,fontWeight:timeFilter===val?700:400,fontFamily:font,cursor:"pointer",border:timeFilter===val?`1px solid ${C.green}`:`1px solid ${C.grayBorder}`,backgroundColor:timeFilter===val?C.greenLight:C.white,color:timeFilter===val?C.green:C.gray}}>{label}</button>);
    return <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:14,flexWrap:"wrap"}}>
      <span style={{fontSize:11,fontWeight:600,color:C.dark,marginRight:4}}>View:</span>
      {filterBtn("All Time","all")}
      {filterBtn("By Year","year")}
      {filterBtn("By Month","month")}
      {timeFilter==="month"&&<select value={selectedMonth||""} onChange={e=>setSelectedMonth(e.target.value)} style={{padding:"5px 8px",borderRadius:5,fontSize:11,fontFamily:font,border:`1px solid ${C.green}`,color:C.green,fontWeight:600,backgroundColor:C.greenLight,outline:"none"}}>
        {availableMonths.map(m=><option key={m} value={m}>{m}</option>)}
      </select>}
      {timeFilter==="year"&&<select value={selectedMonth||""} onChange={e=>setSelectedMonth(e.target.value)} style={{padding:"5px 8px",borderRadius:5,fontSize:11,fontFamily:font,border:`1px solid ${C.green}`,color:C.green,fontWeight:600,backgroundColor:C.greenLight,outline:"none"}}>
        {availableYears.map(y=><option key={y} value={y}>{y}</option>)}
      </select>}
      {timeFilter!=="all"&&<span style={{fontSize:10,color:C.gray,marginLeft:4}}>Showing {filteredWks.length} weeks</span>}
    </div>;
  };

  const inp={width:"100%",padding:"8px 10px",border:`1px solid ${C.grayBorder}`,borderRadius:6,fontSize:13,fontFamily:font,color:C.dark,outline:"none",boxSizing:"border-box",backgroundColor:C.white};
  const lbl={fontSize:11,fontWeight:600,color:C.gray,marginBottom:3,display:"block",fontFamily:font};
  const bt=(bg,cl,bc)=>({padding:"7px 16px",backgroundColor:bg,color:cl,border:bc?`1px solid ${bc}`:"none",borderRadius:6,fontSize:12,fontWeight:600,fontFamily:font,cursor:"pointer"});
  const insightColors={critical:C.red,alert:C.amber,warning:C.dh,action:C.blue,info:C.green};

  const reqCard=(r,onClick)=><div key={r.id} onClick={onClick} style={{border:`1px solid ${C.grayBorder}`,borderLeft:`3px solid ${AT[r.absenceType]?.color}`,borderRadius:6,padding:10,marginBottom:5,cursor:"pointer",transition:"border-color 0.15s"}} onMouseEnter={e=>e.currentTarget.style.borderColor=C.greenAccent} onMouseLeave={e=>{e.currentTarget.style.borderColor=C.grayBorder;e.currentTarget.style.borderLeftColor=AT[r.absenceType]?.color;}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div style={{display:"flex",alignItems:"center",gap:6}}><TBadge type={r.absenceType}/><span style={{fontSize:13,fontWeight:600,color:C.dark}}>{r.collaborator}</span>{r.serviceLine&&<span style={{fontSize:10,color:C.gray}}>{r.serviceLine}</span>}</div><Badge status={r.status}/></div><div style={{fontSize:10,color:C.gray,marginTop:3}}>{r.startDate} to {r.endDate} / {r.bizDays}d / {r.hours}h{r.pm?` / PM: ${r.pm}`:""}</div></div>;

  const detailView=(r,showAct)=><div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}><div style={{display:"flex",alignItems:"center",gap:8}}><TBadge type={r.absenceType}/><span style={{fontSize:15,fontWeight:700,color:C.dark}}>{r.collaborator}</span>{r.needsDH&&<span style={{fontSize:9,fontWeight:600,color:C.dh,border:`1px solid ${C.dh}`,padding:"1px 6px",borderRadius:8}}>DH REQUIRED</span>}</div><Badge status={r.status}/></div>
    {r.absenceType==="FTO"&&<Steps status={r.status} showDH={r.needsDH}/>}
    <div style={{border:`1px solid ${C.grayBorder}`,borderRadius:6,padding:12,marginBottom:10,display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,fontSize:12}}>{[["Dates",`${r.startDate} to ${r.endDate}`],["Days",r.bizDays],["Hours",`${r.hours}h`],...(r.absenceType==="FTO"?[["Service Line",r.serviceLine],["Region",r.region],["PM",r.pm]]:[["Type",AT[r.absenceType]?.label]])].map(([l,v],i)=><div key={i}><div style={{fontSize:9,color:C.grayLight,fontWeight:600}}>{l}</div><div style={{color:C.dark,fontWeight:600}}>{v}</div></div>)}</div>
    {showAct&&r.absenceType==="FTO"&&<AIRec req={r} wks={wks} cap={cap}/>}
    {showAct&&r.status===ST.PPM&&<div style={{border:`1px solid ${C.grayBorder}`,borderRadius:6,padding:12,marginBottom:10}}><div style={{fontSize:11,fontWeight:700,color:C.dark,marginBottom:6}}>PM ACTION</div><div style={{display:"flex",gap:6}}><button onClick={()=>act(r.id,"pm_approve")} style={bt(C.green,C.white)}>Approve</button><button onClick={()=>act(r.id,"pm_deny")} style={bt(C.white,C.red,C.red)}>Deny</button></div></div>}
    {showAct&&r.status===ST.PWG&&<div style={{border:`1px solid ${C.grayBorder}`,borderRadius:6,padding:12,marginBottom:10}}><div style={{fontSize:11,fontWeight:700,color:C.dark,marginBottom:4}}>WGM LEAD ACTION</div><div style={{fontSize:10,color:C.gray,marginBottom:6}}>Weekly cap: {cap}h{r.needsDH?" / Will escalate to DH":""}</div><div style={{display:"flex",gap:6}}><button onClick={()=>act(r.id,"wgm_approve")} style={bt(C.green,C.white)}>{r.needsDH?"Approve & Escalate":"Approve"}</button><button onClick={()=>act(r.id,"wgm_deny")} style={bt(C.white,C.red,C.red)}>Deny</button></div></div>}
    {showAct&&r.status===ST.PDH&&<div style={{border:`1px solid ${C.dh}`,borderRadius:6,padding:12,marginBottom:10,backgroundColor:C.dhLight}}><div style={{fontSize:11,fontWeight:700,color:C.dh,marginBottom:4}}>DELIVERY HEAD ACTION</div><div style={{fontSize:10,color:C.gray,marginBottom:6}}>AI flagged this for escalation. Exceeds standard thresholds.</div><div style={{display:"flex",gap:6}}><button onClick={()=>act(r.id,"dh_approve")} style={bt(C.green,C.white)}>Approve (DH)</button><button onClick={()=>act(r.id,"dh_deny")} style={bt(C.white,C.red,C.red)}>Deny</button></div></div>}
    {(r.status===ST.POR||r.status===ST.AUTO)&&<div style={{backgroundColor:C.amberLight,border:`1px solid ${C.amber}`,borderRadius:6,padding:10,marginBottom:10}}><div style={{fontSize:11,fontWeight:700,color:C.amber,marginBottom:3}}>{r.status===ST.AUTO?"REMINDER":"FINAL STEP"}: ORACLE CLOUD</div><div style={{fontSize:10,color:C.gray,marginBottom:6}}>Record in Oracle Cloud HCM.</div><button onClick={()=>act(r.id,"oracle")} style={{...bt(C.green,C.white),fontSize:11,padding:"5px 12px"}}>Mark Recorded</button></div>}
    {r.status===ST.DONE&&<div style={{backgroundColor:C.greenLight,border:`1px solid ${C.green}`,borderRadius:8,padding:14,marginBottom:10}}><div style={{fontSize:13,fontWeight:700,color:C.green,marginBottom:4}}>Your request has been approved</div><div style={{fontSize:12,color:C.dark}}>All approvals are complete and this absence has been recorded in Oracle Cloud HCM. Your time off is confirmed. No further action is needed.</div></div>}
    {[ST.PD,ST.WD,ST.DD].includes(r.status)&&<div style={{backgroundColor:C.redLight,border:`1px solid ${C.red}`,borderRadius:6,padding:9,marginBottom:10,fontSize:11,fontWeight:700,color:C.red}}>Denied at {r.status===ST.PD?"PM":r.status===ST.WD?"WGM":"DH"} level</div>}
    <div style={{fontSize:11,fontWeight:700,color:C.dark,marginBottom:5}}>HISTORY</div>
    {r.history.map((h,i)=><div key={i} style={{display:"flex",gap:7,marginBottom:5,fontSize:11}}><div style={{width:6,height:6,borderRadius:"50%",backgroundColor:C.green,marginTop:4,flexShrink:0}}/><div><span style={{fontWeight:600,color:C.dark}}>{h.action}</span> <span style={{color:C.gray}}>by {h.by}</span><div style={{fontSize:9,color:C.grayLight}}>{new Date(h.at).toLocaleString()}</div></div></div>)}
  </div>;

  // ═══ ROLE SELECT ═══
  if(!role)return <div style={{minHeight:"100vh",backgroundColor:C.white,fontFamily:font,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}><div style={{textAlign:"center",maxWidth:460}}>
    <div style={{width:56,height:56,borderRadius:"50%",backgroundColor:C.green,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px",fontSize:24,color:C.white,fontWeight:700}}>P</div>
    <div style={{fontSize:22,fontWeight:700,color:C.dark,marginBottom:4}}>FTO Approval System</div>
    <div style={{fontSize:13,color:C.gray,marginBottom:32}}>Commerce Business Unit / Workforce Management</div>
    <div style={{display:"flex",gap:16,justifyContent:"center"}}>{[["user","U","Collaborator","Submit & track requests"],["admin","A","Admin","PM / WFM / Delivery Head"]].map(([r,ico,ttl,sub])=><button key={r} onClick={()=>setRole(r)} style={{padding:"20px 32px",backgroundColor:C.white,border:`2px solid ${C.green}`,borderRadius:10,cursor:"pointer",textAlign:"center",minWidth:160,transition:"all 0.2s"}} onMouseEnter={e=>e.currentTarget.style.backgroundColor=C.greenLight} onMouseLeave={e=>e.currentTarget.style.backgroundColor=C.white}><div style={{width:40,height:40,borderRadius:"50%",backgroundColor:r==="admin"?C.green:C.greenAccent,color:C.white,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:700,fontFamily:font,margin:"0 auto 8px"}}>{ico}</div><div style={{fontSize:15,fontWeight:700,color:C.dark,fontFamily:font}}>{ttl}</div><div style={{fontSize:10,color:C.gray,fontFamily:font,marginTop:4}}>{sub}</div></button>)}</div>
  </div></div>;

  const hdr=<div style={{backgroundColor:C.green,padding:"12px 24px",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
    <div><div style={{color:C.white,fontSize:16,fontWeight:700}}>FTO Approval System <span style={{fontSize:10,fontWeight:400,color:C.greenAccent,marginLeft:8,border:`1px solid ${C.greenAccent}`,padding:"1px 8px",borderRadius:10}}>{role==="admin"?"ADMIN":"COLLABORATOR"}</span></div><div style={{color:C.greenAccent,fontSize:10}}>Commerce Business Unit</div></div>
    <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
      {role==="user"&&<><button onClick={()=>{setView("list");setSel(null);}} style={bt(C.green,C.white,C.greenAccent)}>My Requests</button><button onClick={()=>setView("new")} style={bt(C.greenAccent,C.white)}>+ New</button></>}
      {role==="admin"&&<></>}
      <button onClick={()=>{setRole(null);setView("list");setSel(null);setAView("insights");setDrillMonth(null);}} style={bt(C.green,C.grayLight,C.grayLight)}>Switch</button>
    </div>
  </div>;

  const legend=<div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:10}}>{Object.entries(AT).map(([k,v])=><span key={k} style={{fontSize:9,fontFamily:font,color:C.gray}}><span style={{display:"inline-block",width:8,height:8,borderRadius:2,backgroundColor:v.color,marginRight:3,verticalAlign:"middle"}}/>{v.label}</span>)}</div>;

  // ═══ USER ═══
  if(role==="user")return <div style={{minHeight:"100vh",backgroundColor:C.white,fontFamily:font}}>{hdr}<div style={{maxWidth:1100,margin:"0 auto",padding:"24px 32px"}}>
    {view==="list"&&userAlerts.length>0&&<div style={{marginBottom:14}}>{userAlerts.map((a,i)=><div key={i} style={{backgroundColor:a.type==="closed"?C.redLight:a.type==="busy"?C.amberLight:C.greenLight,border:`1px solid ${a.type==="closed"?C.red:a.type==="busy"?C.amber:C.greenAccent}`,borderRadius:6,padding:10,marginBottom:6,fontSize:12,fontFamily:font}}><span style={{fontWeight:700,color:a.type==="closed"?C.red:a.type==="busy"?C.amber:C.green}}>{a.type==="closed"?"CLOSED":a.type==="busy"?"HEADS UP":"PLAN AHEAD"}</span><span style={{color:C.dark,marginLeft:8}}>{a.msg}</span></div>)}</div>}
    {view==="list"&&<div><div style={{fontSize:15,fontWeight:700,color:C.dark,marginBottom:12}}>My Absence Requests</div>{reqs.length===0?<div style={{textAlign:"center",padding:40,color:C.grayLight,fontSize:13}}>No requests yet. Click "+ New" to submit.</div>:reqs.map(r=>reqCard(r,()=>{setSel(r);setView("detail");}))}</div>}
    {view==="new"&&<div><div style={{fontSize:15,fontWeight:700,color:C.dark,marginBottom:14}}>New Absence Request</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}><div><label style={lbl}>Your Name</label><input style={inp} value={form.collaborator} onChange={e=>setForm({...form,collaborator:e.target.value})} placeholder="Full name"/></div><div><label style={lbl}>Absence Type</label><select style={inp} value={form.absenceType} onChange={e=>setForm({...form,absenceType:e.target.value})}>{Object.entries(AT).map(([k,v])=><option key={k} value={k}>{v.label}{v.approval?"":" (auto)"}</option>)}</select></div></div>
      {form.absenceType==="FTO"&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:12}}><div><label style={lbl}>Service Line</label><select style={inp} value={form.serviceLine} onChange={e=>setForm({...form,serviceLine:e.target.value})}>{["Commerce","Data & Analytics","Experience Design","Cloud & DevOps","Digital Engineering"].map(s=><option key={s}>{s}</option>)}</select></div><div><label style={lbl}>Region</label><select style={inp} value={form.region} onChange={e=>setForm({...form,region:e.target.value})}><option>Global</option><option>Mexico</option></select></div><div><label style={lbl}>Project Manager</label><input style={inp} value={form.pm} onChange={e=>setForm({...form,pm:e.target.value})} placeholder="PM name"/></div></div>}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}><div><label style={lbl}>Start Date</label><input style={inp} type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})}/></div><div><label style={lbl}>End Date</label><input style={inp} type="date" value={form.endDate} onChange={e=>setForm({...form,endDate:e.target.value})}/></div></div>
      {form.absenceType==="FTO"&&<div style={{marginBottom:12}}><label style={lbl}>Coverage Plan</label><textarea style={{...inp,minHeight:50,resize:"vertical"}} value={form.coveragePlan} onChange={e=>setForm({...form,coveragePlan:e.target.value})} placeholder="Optional..."/></div>}
      {form.absenceType!=="FTO"&&form.startDate&&form.endDate&&<div style={{backgroundColor:C.greenLight,border:`1px solid ${C.greenAccent}`,borderRadius:6,padding:10,margin:"8px 0",fontSize:12}}><span style={{fontWeight:700,color:C.green}}>AUTO-APPROVED </span><span style={{color:C.dark}}>Record in Oracle Cloud after submission.</span></div>}
      {form.startDate&&form.endDate&&<div style={{fontSize:12,color:C.gray,margin:"6px 0"}}>{getBD(form.startDate,form.endDate)} business days / {getBD(form.startDate,form.endDate)*8} hours</div>}
      <div style={{display:"flex",gap:8,marginTop:14}}><button onClick={submit} style={bt(C.green,C.white)} disabled={!form.collaborator||!form.startDate||!form.endDate||(form.absenceType==="FTO"&&!form.pm)}>{AT[form.absenceType]?.approval?"Submit for Approval":"Submit"}</button><button onClick={()=>setView("list")} style={bt(C.white,C.green,C.green)}>Cancel</button></div>
    </div>}
    {view==="detail"&&sel&&<div><button onClick={()=>{setView("list");setSel(null);}} style={{background:"none",border:"none",color:C.green,fontSize:12,fontFamily:font,cursor:"pointer",padding:0,marginBottom:10}}>← Back</button>{detailView(sel,false)}</div>}
  </div></div>;

  // ═══ ADMIN ═══
  // Chart data (filtered)
  const weeklyTotals=filteredWks.map(w=>w.total);
  const weeklyLabels=filteredWks.map(w=>`Wk${w.weekNum}`);
  const weeklyColors=filteredWks.map(w=>(w.total/cap)>=1?C.red:(w.total/cap)>=0.75?C.amber:C.greenAccent);
  const typeKeys=Object.keys(AT);
  const typeData=typeKeys.map(k=>filteredWks.reduce((a,w)=>a+(w.breakdown[k]||0),0));
  const typeColors=typeKeys.map(k=>AT[k].color);
  const typeLabels=typeKeys.map(k=>AT[k].label);

  return <div style={{minHeight:"100vh",backgroundColor:C.white,fontFamily:font}}>{hdr}<div style={{display:"flex",maxWidth:1280,margin:"0 auto"}}>
    <div style={{width:180,minHeight:"calc(100vh - 52px)",borderRight:`1px solid ${C.grayBorder}`,padding:"16px 0",flexShrink:0}}>
      {["insights","weekly","monthly","requests","settings"].map(v=><div key={v} onClick={()=>{setAView(v);setSel(null);setDrillMonth(null);}} style={{padding:"10px 20px",fontSize:13,fontWeight:aView===v?700:400,color:aView===v?C.green:C.gray,backgroundColor:aView===v?C.greenLight:"transparent",cursor:"pointer",borderLeft:aView===v?`3px solid ${C.green}`:"3px solid transparent",transition:"all 0.15s",fontFamily:font}}>{v==="settings"?"Settings":v==="insights"?"AI Insights":v==="weekly"?"Weekly":v==="monthly"?"Monthly":"Requests"}</div>)}
    </div>
    <div style={{flex:1,padding:"24px 32px",minWidth:0}}>

    {/* Clickable Stats row */}
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr 1fr",gap:10,marginBottom:16}}>
      {[[`${cap}h`,"Weekly Cap",C.green,"settings"],[reqs.length,"Requests",C.dark,"requests"],[pending.length,"Pending",C.amber,"requests"],[Object.keys(byType).length,"Abs. Types",C.blue,"insights"],[insights.filter(i=>i.type==="critical"||i.type==="alert").length,"Alerts",C.red,"insights"]].map(([v,l,c,nav],i)=><div key={i} onClick={()=>{setAView(nav);setSel(null);setDrillMonth(null);}} style={{border:`1px solid ${C.grayBorder}`,borderRadius:6,padding:12,textAlign:"center",borderTop:`3px solid ${c}`,cursor:"pointer",transition:"border-color 0.15s"}} onMouseEnter={e=>e.currentTarget.style.borderColor=c} onMouseLeave={e=>e.currentTarget.style.borderColor=C.grayBorder}><div style={{fontSize:20,fontWeight:700,color:c}}>{v}</div><div style={{fontSize:10,color:C.gray,marginTop:2}}>{l}</div></div>)}
    </div>

    {/* By type */}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",border:`1px solid ${C.grayBorder}`,borderRadius:6,padding:12,marginBottom:16,flexWrap:"wrap",gap:8}}>
      <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>{Object.entries(AT).map(([k,v])=><div key={k} style={{display:"flex",alignItems:"center",gap:4,fontSize:12}}><div style={{width:10,height:10,borderRadius:2,backgroundColor:v.color}}/><span style={{fontWeight:600,color:C.dark}}>{byType[k]||0}</span><span style={{color:C.gray}}>{v.label}</span></div>)}</div>
    </div>

    {/* INSIGHTS with charts */}
    {aView==="insights"&&<div>
      <div style={{fontSize:14,fontWeight:700,color:C.dark,marginBottom:14}}>AI INSIGHTS & RECOMMENDATIONS</div>
      <TimeFilterBar/>

      {/* Charts row */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:20}}>
        {/* Weekly usage bar chart */}
        <div style={{border:`1px solid ${C.grayBorder}`,borderRadius:8,padding:16}}>
          <div style={{fontSize:12,fontWeight:700,color:C.dark,marginBottom:8}}>WEEKLY ALLOWANCE USAGE</div>
          <MiniBarChart data={weeklyTotals} colors={weeklyColors} labels={weeklyLabels} height={100} cap={cap}/>
          <div style={{fontSize:9,color:C.grayLight,marginTop:6,textAlign:"center"}}>Cap: {cap}h/week. Red = exceeded, Amber = above 75%</div>
        </div>
        {/* Absence type donut */}
        <div style={{border:`1px solid ${C.grayBorder}`,borderRadius:8,padding:16}}>
          <div style={{fontSize:12,fontWeight:700,color:C.dark,marginBottom:8}}>ABSENCE HOURS BY TYPE</div>
          <DonutChart data={typeData} colors={typeColors} labels={typeLabels}/>
        </div>
      </div>

      {/* Insight cards */}
      {insights.length===0?<div style={{textAlign:"center",padding:30,color:C.grayLight,fontSize:13}}>No insights yet. Submit requests to generate recommendations.</div>:
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
        {insights.map((ins,i)=><div key={i} style={{border:`1px solid ${C.grayBorder}`,borderLeft:`4px solid ${insightColors[ins.type]}`,borderRadius:6,padding:14}}>
          <div style={{fontSize:12,fontWeight:700,color:C.dark,marginBottom:4}}>{ins.title}</div>
          <div style={{fontSize:11,color:C.gray,lineHeight:1.5}}>{ins.desc}</div>
        </div>)}
      </div>}
    </div>}

    {/* WEEKLY */}
    {aView==="weekly"&&<div>
      <div style={{fontSize:14,fontWeight:700,color:C.dark,marginBottom:10}}>WEEKLY ALLOWANCE USAGE</div>
      <TimeFilterBar/>
      {/* Summary stats for filtered period */}
      {filteredWks.length>0&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:10,marginBottom:14}}>
        {(()=>{const tot=filteredWks.reduce((a,w)=>a+w.total,0);const avg=~~(tot/filteredWks.length);const avgPct=~~((avg/cap)*100);const peak=filteredWks.reduce((a,w)=>w.total>a.total?w:a,filteredWks[0]);
          return [[`${avgPct}%`,"Avg Allowance Usage",avgPct>=90?C.red:avgPct>=75?C.amber:C.green],[`${tot}h`,"Total Hours",C.dark],[`${avg}h`,"Avg/Week",C.blue],[`Wk ${peak.weekNum}`,"Peak Week",C.dh]];
        })().map(([v,l,c],i)=><div key={i} style={{border:`1px solid ${C.grayBorder}`,borderRadius:6,padding:10,textAlign:"center",borderTop:`3px solid ${c}`}}><div style={{fontSize:17,fontWeight:700,color:c}}>{v}</div><div style={{fontSize:9,color:C.gray,marginTop:2}}>{l}</div></div>)}
      </div>}
      {legend}
      {filteredWks.map((w,i)=>{const pct=Math.min((w.total/cap)*100,100);const color=pct>=100?C.red:pct>=75?C.amber:C.greenAccent;
        return <div key={i} style={{marginBottom:6}}><div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:2}}><span style={{color:C.dark,fontWeight:600}}>Wk {w.weekNum}: {w.weekStart}</span><span style={{color,fontWeight:600}}>{w.total}h / {cap}h ({Math.round(pct)}%)</span></div>
        <div style={{height:14,backgroundColor:C.grayBorder,borderRadius:3,overflow:"hidden",display:"flex"}}>{Object.entries(w.breakdown).map(([t,h])=>{const wd=(h/cap)*100;return wd>0?<div key={t} title={`${AT[t]?.label}: ${h}h`} style={{width:`${wd}%`,height:"100%",backgroundColor:AT[t]?.color,opacity:0.85}}/>:null;})}</div>
        {/* Show breakdown for each week when month filter */}
        {timeFilter==="month"&&<div style={{display:"flex",gap:10,marginTop:3,flexWrap:"wrap"}}>{Object.entries(w.breakdown).filter(([,v])=>v>0).map(([t,h])=><span key={t} style={{fontSize:9,color:C.gray}}><span style={{display:"inline-block",width:7,height:7,borderRadius:2,backgroundColor:AT[t]?.color,marginRight:3,verticalAlign:"middle"}}/>{AT[t]?.label}: {h}h</span>)}</div>}
        </div>;})}
    </div>}

    {/* MONTHLY (clickable) */}
    {aView==="monthly"&&!drillMonth&&<div>
      <div style={{fontSize:14,fontWeight:700,color:C.dark,marginBottom:4}}>MONTHLY ALLOWANCE USAGE</div>
      <div style={{fontSize:11,color:C.gray,marginBottom:10}}>Click a month to drill down into weekly detail with AI analysis.</div>
      {legend}
      {months.map((m,i)=>{const mc=cap*m.wc;const pct=Math.min((m.total/mc)*100,100);const color=pct>=100?C.red:pct>=75?C.amber:C.greenAccent;
        return <div key={i} onClick={()=>setDrillMonth(m)} style={{marginBottom:10,cursor:"pointer",padding:10,borderRadius:6,border:`1px solid ${C.grayBorder}`,transition:"border-color 0.15s"}} onMouseEnter={e=>e.currentTarget.style.borderColor=C.greenAccent} onMouseLeave={e=>e.currentTarget.style.borderColor=C.grayBorder}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3}}><span style={{color:C.dark,fontWeight:700}}>{m.label}</span><span style={{color,fontWeight:600}}>{m.total}h / {mc}h ({Math.round(pct)}%)</span></div>
          <div style={{height:18,backgroundColor:C.grayBorder,borderRadius:3,overflow:"hidden",display:"flex"}}>{Object.entries(m.breakdown).map(([t,h])=>{const wd=(h/mc)*100;return wd>0?<div key={t} title={`${AT[t]?.label}: ${h}h`} style={{width:`${wd}%`,height:"100%",backgroundColor:AT[t]?.color,opacity:0.85}}/>:null;})}</div>
          <div style={{display:"flex",gap:10,marginTop:4,flexWrap:"wrap"}}>{Object.entries(m.breakdown).filter(([,v])=>v>0).map(([t,h])=><span key={t} style={{fontSize:10,color:C.gray}}><span style={{display:"inline-block",width:8,height:8,borderRadius:2,backgroundColor:AT[t]?.color,marginRight:3,verticalAlign:"middle"}}/>{AT[t]?.label}: {h}h</span>)}</div>
        </div>;})}
    </div>}

    {/* MONTHLY DRILL-DOWN */}
    {aView==="monthly"&&drillMonth&&<div>
      <button onClick={()=>setDrillMonth(null)} style={{background:"none",border:"none",color:C.green,fontSize:13,fontFamily:font,cursor:"pointer",padding:0,marginBottom:12,fontWeight:600}}>← Back to All Months</button>
      <div style={{fontSize:16,fontWeight:700,color:C.dark,marginBottom:12}}>{drillMonth.label} — Weekly Breakdown</div>
      <div style={{backgroundColor:C.greenLight,border:`1px solid ${C.greenAccent}`,borderRadius:8,padding:16,marginBottom:16}}>
        <div style={{fontSize:12,fontWeight:700,color:C.green,marginBottom:8,letterSpacing:0.5}}>AI ANALYSIS — {drillMonth.label.toUpperCase()}</div>
        {monthAISummary(drillMonth,cap).map((line,i)=><div key={i} style={{fontSize:12,color:C.dark,marginBottom:6,lineHeight:1.5}}>{line}</div>)}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:10,marginBottom:16}}>
        {(()=>{const mc=cap*drillMonth.wc;const pct=~~((drillMonth.total/mc)*100);const peak=drillMonth.weeks.reduce((a,w)=>w.total>a.total?w:a,drillMonth.weeks[0]);const avgW=~~(drillMonth.total/drillMonth.wc);
          return [[`${pct}%`,"Allowance Usage",pct>=90?C.red:pct>=75?C.amber:C.green],[`${drillMonth.total}h`,"Total Hours",C.dark],[`${avgW}h`,"Avg/Week",C.blue],[`Wk ${peak.weekNum}`,"Peak Week",C.dh]];
        })().map(([v,l,c],i)=><div key={i} style={{border:`1px solid ${C.grayBorder}`,borderRadius:6,padding:10,textAlign:"center",borderTop:`3px solid ${c}`}}><div style={{fontSize:18,fontWeight:700,color:c}}>{v}</div><div style={{fontSize:9,color:C.gray,marginTop:2}}>{l}</div></div>)}
      </div>
      {legend}
      {drillMonth.weeks.map((w,i)=>{const pct=Math.min((w.total/cap)*100,100);const color=pct>=100?C.red:pct>=75?C.amber:C.greenAccent;
        return <div key={i} style={{marginBottom:8,padding:10,borderRadius:6,border:`1px solid ${C.grayBorder}`}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3}}><span style={{color:C.dark,fontWeight:700}}>Week {w.weekNum}: {w.weekStart} to {w.weekEnd}</span><span style={{color,fontWeight:600}}>{w.total}h / {cap}h ({Math.round(pct)}%)</span></div>
          <div style={{height:16,backgroundColor:C.grayBorder,borderRadius:3,overflow:"hidden",display:"flex",marginBottom:4}}>{Object.entries(w.breakdown).map(([t,h])=>{const wd=(h/cap)*100;return wd>0?<div key={t} title={`${AT[t]?.label}: ${h}h`} style={{width:`${wd}%`,height:"100%",backgroundColor:AT[t]?.color,opacity:0.85}}/>:null;})}</div>
          <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>{Object.entries(w.breakdown).filter(([,v])=>v>0).map(([t,h])=><span key={t} style={{fontSize:10,color:C.gray}}><span style={{display:"inline-block",width:8,height:8,borderRadius:2,backgroundColor:AT[t]?.color,marginRight:3,verticalAlign:"middle"}}/>{AT[t]?.label}: {h}h</span>)}</div>
        </div>;})}
    </div>}

    {/* REQUESTS */}
    {aView==="requests"&&!sel&&<div><div style={{fontSize:14,fontWeight:700,color:C.dark,marginBottom:10}}>ALL REQUESTS ({reqs.length})</div>{pending.length>0&&<div style={{fontSize:12,fontWeight:700,color:C.amber,marginBottom:8}}>{pending.length} pending approval</div>}{reqs.length===0?<div style={{textAlign:"center",padding:32,color:C.grayLight,fontSize:13}}>No requests.</div>:reqs.map(r=>reqCard(r,()=>setSel(r)))}</div>}
    {aView==="requests"&&sel&&<div><button onClick={()=>setSel(null)} style={{background:"none",border:"none",color:C.green,fontSize:13,fontFamily:font,cursor:"pointer",padding:0,marginBottom:10}}>← Back</button>{detailView(sel,true)}</div>}

    {/* SETTINGS */}
    {aView==="settings"&&<div><div style={{fontSize:14,fontWeight:700,color:C.dark,marginBottom:12}}>ADMIN SETTINGS</div><div style={{border:`1px solid ${C.grayBorder}`,borderRadius:6,padding:16,marginBottom:16}}><label style={lbl}>Weekly Hours Cap</label><div style={{display:"flex",gap:8,alignItems:"center"}}><input style={{...inp,maxWidth:120}} type="number" value={cap} onChange={e=>saveC(Number(e.target.value))}/><span style={{fontSize:12,color:C.gray}}>hours/week across all service lines</span></div></div><button onClick={reset} style={bt(C.white,C.red,C.red)}>Reset All Data (Demo)</button></div>}
  </div></div></div>;
}
