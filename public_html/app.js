(function(){
'use strict';
/* ===== app/01-constants.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
const KEY='az-planner-data-v1', PKEY='az-planner-prefs-v1';
const P_STAT=['Not started','In progress','On hold','Completed'];
const D_STAT=['Planned','In progress','Waiting information','Delivered'];
const T_STAT=['To Do','In progress','Waiting information','QA','Done'];
const PRIOS=['Low','Normal','High'];
const SOURCES=['Planned','Design Change','Rework','Incoming Info','Delay','Error','Coordination Issue'];
function defaultServices(){return ['Electrical','Mechanical','Hydraulics','Coordination','Other'].map(n=>({id:'sv-'+n.toLowerCase(),name:n}))}
const TF0=()=>({q:'',project:'',pm:'',assignee:'',status:'',priority:'',phase:'',service:'',source:'',from:'',to:'',qOver:false,qWait:false,qWeek:false,qUnas:false,qNoDue:false,showDone:false,archived:false});
const PTF0=()=>({assignee:'',status:'',deliv:'',showDone:false,mode:'table'});
const COLORS=['#7A6FB0','#2A9D8F','#3A6FD8','#D08C2B','#4F8A3C','#B5568E','#5B8FA8','#8A7B3B','#C46A3A','#6B7A8F'];
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAY=864e5;
const ICON={
  chev:'<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  up:'<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 7.5 6 4.5l3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  down:'<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  del:'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 4h9M5.5 4V2.5h3V4M3.8 4l.6 7.5h5.2l.6-7.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  open:'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M5.5 3H3v8h8V8.5M8 2.5h3.5V6M11.5 2.5 6.5 7.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  edit:'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 11.5h2.2l6.3-6.3-2.2-2.2-6.3 6.3zM7.7 4.1l2.2 2.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
  task:'<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="1.5" y="1.5" width="9" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M3.8 6.2 5.3 7.6 8.3 4.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  info:'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.8" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M7 6.2v3.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="7" cy="4.3" r=".9" fill="currentColor"/></svg>',
  moon:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 10.1A5.6 5.6 0 0 1 5.9 2.8a5.6 5.6 0 1 0 7.3 7.3z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  sun:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  more:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="3.5" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="12.5" cy="8" r="1.4" fill="currentColor"/></svg>'
};

let S=null, storageOK=true, lastSaved=null;
let prefs={filters:{q:'',pm:'',status:'',phase:'',from:'',to:''},ovMode:'timeline',tlMode:'milestones',range:'3w',expanded:{},sort:{k:'',dir:1},sortV:2,projTab:'active',projQ:'',tf:TF0(),ptf:PTF0(),tvG:{layout:'table',group:'status',listGroup:'project',fields:false},tvP:{layout:'table',group:'status',listGroup:'deliverable',fields:false},moreTF:false,delivTimeline:true,activeView:{},drafts:{},theme:'system',resF:{project:'',pm:'',team:'',phase:'',status:'',discipline:'',person:''},resShowInactive:false,resCollapsed:{},resMode:'matrix',resWeek:'',resSort:{k:'',dir:1},fOpen:{},projF:{pm:'',status:'',team:'',phase:''},projSort:{k:'',dir:1},resCols:{}};
const ui={view:'overview',pid:null,ptab:'summary',panel:null,panelStack:[],panelNote:'',focusAfter:null,sel:new Set(),visible:[],qaDeliv:'',addProj:'',colAdd:null,winStart:0};
const app=document.getElementById('app');
const tip=document.getElementById('tip');
const modalRoot=document.getElementById('modal-root');


/* ===== app/02-utils.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- utils ---------- */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const iso2dn=s=>{if(!s)return null;const[y,m,d]=s.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/DAY)};
const dn2iso=n=>new Date(n*DAY).toISOString().slice(0,10);
const todayDN=()=>{const t=new Date();return Math.round(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/DAY)};
const fmt=s=>{if(!s)return '—';const[y,m,d]=s.split('-');return `${d} ${MON[+m-1]} ${y}`};
const fmtDN=n=>fmt(dn2iso(n));
const dowMon=n=>(new Date(n*DAY).getUTCDay()+6)%7;
const ymd=n=>{const d=new Date(n*DAY);return[d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()]};
const monthStart=n=>{const[y,m]=ymd(n);return Math.round(Date.UTC(y,m,1)/DAY)};
const nextMonth=n=>{const[y,m]=ymd(n);return Math.round(Date.UTC(y,m+1,1)/DAY)};
function isoWeek(n){const d=new Date(n*DAY);d.setUTCDate(d.getUTCDate()+3-((d.getUTCDay()+6)%7));const j4=new Date(Date.UTC(d.getUTCFullYear(),0,4));return 1+Math.round(((d-j4)/DAY-3+((j4.getUTCDay()+6)%7))/7)}
function rel(due){const diff=iso2dn(due)-todayDN();if(diff===0)return 'today';if(diff===1)return 'tomorrow';if(diff===-1)return '1 day overdue';if(diff>0)return `in ${diff} days`;return `${-diff} days overdue`}
const plural=(n,w,pl)=>`${n} ${n===1?w:(pl||w+'s')}`;
function normUrl(u){u=(u||'').trim();if(!u)return '';if(/^[a-z][a-z0-9+.-]*:/i.test(u))return u;if(/^\\\\|^[A-Za-z]:\\/.test(u))return u;return 'https://'+u}


/* ===== app/03-data.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- data ---------- */
const person=id=>S.people.find(p=>p.id===id);
const pname=id=>person(id)?.name||'Unassigned';
const phase=id=>S.phases.find(p=>p.id===id);
const phColor=id=>phase(id)?.color||'#8A93A3';
const phName=id=>phase(id)?.name||'No phase';
const project=id=>S.projects.find(p=>p.id===id);
const delivsOf=pid=>S.deliverables.filter(d=>d.projectId===pid);
const ownerId=d=>d.ownerId||project(d.projectId)?.pmId||null;
const isOverdue=d=>!!d.due&&d.status!=='Delivered'&&iso2dn(d.due)<todayDN();
const phIdx=d=>{const i=S.phases.findIndex(p=>p.id===d.phaseId);return i<0?99:i};
function sortDelivs(arr){const k=d=>d.due?iso2dn(d.start||d.due):Infinity;return arr.slice().sort((a,b)=>(k(a)-k(b))||((iso2dn(a.due)??Infinity)-(iso2dn(b.due)??Infinity))||(phIdx(a)-phIdx(b))||((a.seq||0)-(b.seq||0)))}
function nextPending(ds){let best=null;for(const d of ds){if(!d.due||d.status==='Delivered')continue;if(!best||d.due<best.due)best=d}return best}
const codeTaken=(code,exceptId)=>S.projects.find(p=>p.id!==exceptId&&p.code.trim().toLowerCase()===code.trim().toLowerCase());
const deliv=id=>S.deliverables.find(d=>d.id===id);
const service=id=>S.services.find(s=>s.id===id);
const tasksOf=pid=>S.tasks.filter(t=>t.projectId===pid);
const delivTasks=did=>S.tasks.filter(t=>t.deliverableId===did);
const taskPhaseId=t=>t.deliverableId?(deliv(t.deliverableId)?.phaseId||null):(t.phaseId||null);
const taskOpen=t=>t.status!=='Done';
const isTaskOverdue=t=>!!t.due&&t.status!=='Done'&&iso2dn(t.due)<todayDN();
const taskLate=t=>{if(!t.due||!t.deliverableId)return false;const d=deliv(t.deliverableId);return !!(d&&d.due&&t.due>d.due)};
function sortTasks(arr){const pr={High:0,Normal:1,Low:2};return arr.slice().sort((a,b)=>((a.status==='Done')-(b.status==='Done'))||((iso2dn(a.due)??Infinity)-(iso2dn(b.due)??Infinity))||((pr[a.priority]??1)-(pr[b.priority]??1))||((a.seq||0)-(b.seq||0)))}
function newTask(o){const now=new Date().toISOString();return {id:uid('tk'),projectId:o.projectId,deliverableId:o.deliverableId||null,name:o.name,assignedToId:o.assignedToId||null,status:o.status||'To Do',priority:o.priority||'Normal',due:o.due||null,phaseId:o.deliverableId?null:(o.phaseId||null),serviceId:o.serviceId||null,source:o.source||'Planned',notes:o.notes||'',links:o.links||[],createdAt:now,updatedAt:now,completedAt:o.status==='Done'?now:null,seq:nextSeq()}}
// One place for task changes: keeps completedAt and the deliverable/phase link consistent.
function setTaskField(t,f,v){
  /* a Decision / QA is completed with its answer */
  if(f==='status'&&v==='Done'&&t.status!=='Done'&&typeof wfStep==='function'&&t.wfStepId){const s=wfStep(t.wfStepId);if(s&&wfIsDec(s)&&!t.wfAnswer&&wfIsInt(t)){toast(`“${s.name}” needs an answer (Yes or No) before it can be completed.`,'err');return false}}
  if(f==='status'){if(v==='Done'&&t.status!=='Done')t.completedAt=new Date().toISOString();else if(v!=='Done')t.completedAt=null}
  if(f==='status'&&v==='Done'&&t.status!=='Done'&&typeof wfOnDone==='function'&&t.wfStepId)setTimeout(()=>wfOnDone(t),0);   // rework with a review return: asked once
  if(f==='deliverableId'){v=v||null;if(v){const d=deliv(v);if(!d||d.projectId!==t.projectId)return false;t.phaseId=null}else if(t.deliverableId){t.phaseId=deliv(t.deliverableId)?.phaseId||null}}
  if(f==='projectId'&&v!==t.projectId){if(t.deliverableId)t.phaseId=deliv(t.deliverableId)?.phaseId||null;t.deliverableId=null}
  t[f]=v;t.updatedAt=new Date().toISOString();return true;
}
let seqN=Date.now();
const nextSeq=()=>++seqN;

function defaultPhases(){return [
  {id:'ph-fee',name:'Fee',color:COLORS[0]},
  {id:'ph-sd',name:'Sketch / Schematic Design',color:COLORS[1]},
  {id:'ph-dd',name:'Design Development',color:COLORS[2]},
  {id:'ph-ti',name:'Tender Issue',color:COLORS[3]},
  {id:'ph-ci',name:'Construction Issue',color:COLORS[4]}]}
function defaultTemplate(){return [
  {id:'t1',name:'Sketch',phaseId:'ph-sd'},{id:'t2',name:'50% DD',phaseId:'ph-dd'},{id:'t3',name:'100% DD',phaseId:'ph-dd'},
  {id:'t4',name:'Tender Issue',phaseId:'ph-ti'},{id:'t5',name:'Construction Issue',phaseId:'ph-ci'}]}
function exampleData(){
  const t=todayDN(),D=n=>dn2iso(t+n);
  const people=[{id:'pe-sm',name:'Sarah Mitchell',example:true},{id:'pe-jo',name:'James Okafor',example:true},{id:'pe-lc',name:'Laura Chen',example:true},{id:'pe-dr',name:'Daniel Ruiz',example:true}];
  const P=(id,code,name,client,pm,status,extra={})=>({id,code,name,client,pmId:pm,status,description:'',notes:'',links:[],archived:false,example:true,createdAt:new Date().toISOString(),...extra});
  const projects=[
    P('px-rmc','AZ-2401','Riverside Medical Centre','Swan Valley Health Trust','pe-sm','In progress',{description:'Structural and civil design for a three-storey outpatient building with basement car park.',notes:'Client review meetings every second Tuesday. Hydraulic consultant still to confirm stormwater connection point.',links:[{label:'Project folder',url:'https://example.com/projects/AZ-2401'},{label:'Revizto project',url:'https://example.com/revizto/AZ-2401'}]}),
    P('px-fft','AZ-2407','Fremantle Ferry Terminal Upgrade','Port Coast Authority','pe-jo','In progress',{description:'Wharf strengthening and new passenger canopy.'}),
    P('px-jps','AZ-2412','Joondalup Primary School Extension','Northern Schools Authority','pe-lc','In progress'),
    P('px-klw','AZ-2415','Kwinana Logistics Warehouse','Cockburn Freight Co.','pe-dr','On hold',{notes:'On hold pending land title transfer.'}),
    P('px-nof','AZ-2420','Northbridge Office Fitout','','pe-sm','Not started')];
  let dxi=0;const d=(projectId,name,phaseId,start,due,status,notes='')=>({id:'dx'+(++dxi),projectId,name,phaseId,start:start==null?null:D(start),due:due==null?null:D(due),ownerId:null,status,notes,seq:nextSeq()});
  const deliverables=[
    d('px-rmc','Fee proposal','ph-fee',null,-95,'Delivered'),
    d('px-rmc','Schematic Design','ph-sd',-80,-40,'Delivered'),
    d('px-rmc','50% DD','ph-dd',-35,-3,'In progress','Waiting on architect background update.'),
    d('px-rmc','100% DD','ph-dd',-2,26,'Planned'),
    d('px-rmc','Revised DD','ph-dd',null,40,'Planned'),
    d('px-rmc','Tender Issue','ph-ti',45,75,'Planned'),
    d('px-rmc','Construction Issue','ph-ci',null,120,'Planned'),
    d('px-fft','Fee proposal','ph-fee',null,-60,'Delivered'),
    d('px-fft','Sketch','ph-sd',-50,-20,'Delivered'),
    d('px-fft','50% DD','ph-dd',-18,5,'In progress'),
    d('px-fft','100% DD','ph-dd',null,34,'Waiting information','Geotech report outstanding.'),
    d('px-fft','Tender Issue','ph-ti',null,70,'Planned'),
    d('px-jps','Fee proposal','ph-fee',null,-30,'Delivered'),
    d('px-jps','Sketch','ph-sd',-10,12,'In progress'),
    d('px-jps','Design Development','ph-dd',14,60,'Planned'),
    d('px-jps','Tender Issue','ph-ti',null,null,'Planned'),
    d('px-klw','Fee proposal','ph-fee',null,-45,'Delivered'),
    d('px-klw','Sketch','ph-sd',null,-12,'Waiting information'),
    d('px-nof','Fee proposal','ph-fee',null,9,'Planned'),
    d('px-nof','Sketch','ph-sd',null,null,'Planned')];
  // Laura owns one deliverable on another project, to show per-deliverable responsibility
  deliverables[13].ownerId='pe-lc';
  return {people,projects,deliverables};
}
function seed(){const ex=exampleData();const st={version:2,people:ex.people,phases:defaultPhases(),template:defaultTemplate(),services:defaultServices(),projects:ex.projects,deliverables:ex.deliverables,tasks:[]};st.tasks=exampleTasks(st);return st}
function arr(x){return Array.isArray(x)?x:[]}
function normalize(d){
  const o={version:2,people:arr(d.people).filter(p=>p&&p.id&&p.name),phases:arr(d.phases).filter(p=>p&&p.id),template:arr(d.template).filter(t=>t&&t.id),projects:arr(d.projects).filter(p=>p&&p.id),deliverables:arr(d.deliverables).filter(x=>x&&x.id),services:Array.isArray(d.services)?d.services.filter(x=>x&&x.id&&x.name).map(x=>({id:x.id,name:String(x.name)})):defaultServices(),tasks:arr(d.tasks).filter(t=>t&&t.id)};
  if(!o.phases.length)o.phases=defaultPhases();
  o.phases.forEach((p,i)=>{p.name=String(p.name||'Phase');if(!/^#[0-9a-f]{6}$/i.test(p.color||''))p.color=COLORS[i%COLORS.length]});
  o.projects.forEach(p=>{p.name=String(p.name||'Untitled');p.code=String(p.code||'—');p.client=p.client||'';p.description=p.description||'';p.notes=p.notes||'';p.links=arr(p.links);if(!P_STAT.includes(p.status))p.status='Not started';p.archived=!!p.archived;p.example=!!p.example});
  const pids=new Set(o.projects.map(p=>p.id));
  o.deliverables=o.deliverables.filter(x=>pids.has(x.projectId));
  o.deliverables.forEach(x=>{x.name=String(x.name||'Deliverable');if(!D_STAT.includes(x.status))x.status='Planned';x.start=x.start||null;x.due=x.due||null;x.ownerId=x.ownerId||null;x.notes=x.notes||'';x.seq=x.seq||0;if(x.start&&x.due&&x.start>x.due)x.start=null});
  const dmap=new Map(o.deliverables.map(x=>[x.id,x])),pe=new Set(o.people.map(p=>p.id)),phs=new Set(o.phases.map(p=>p.id)),svs=new Set(o.services.map(x=>x.id)),now=new Date().toISOString();
  o.tasks=o.tasks.filter(t=>pids.has(t.projectId));
  o.tasks.forEach(t=>{
    t.name=String(t.name||'Untitled task');const dv=t.deliverableId&&dmap.get(t.deliverableId);t.deliverableId=dv&&dv.projectId===t.projectId?dv.id:null;
    t.phaseId=t.deliverableId?null:(phs.has(t.phaseId)?t.phaseId:null);t.assignedToId=pe.has(t.assignedToId)?t.assignedToId:null;t.serviceId=svs.has(t.serviceId)?t.serviceId:null;
    if(!T_STAT.includes(t.status))t.status='To Do';if(!PRIOS.includes(t.priority))t.priority='Normal';if(!SOURCES.includes(t.source))t.source='Planned';
    t.due=typeof t.due==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t.due)?t.due:null;t.notes=String(t.notes||'');
    t.links=arr(t.links).filter(l=>l&&typeof l==='object').map(l=>({label:String(l.label||''),url:String(l.url||'')}));
    t.createdAt=t.createdAt||now;t.updatedAt=t.updatedAt||t.createdAt;t.completedAt=t.status==='Done'?(t.completedAt||t.updatedAt):null;t.seq=t.seq||0;
  });
  return o;
}
function load(){
  let migrated=false;
  try{const raw=localStorage.getItem(KEY);if(raw){const parsed=JSON.parse(raw);const noSeq=arr(parsed.projects).some(p=>!p||!p.seq);S=normalize(parsed);migrated=noSeq||parsed.version!==4||!parsed.branding||parsed.branding.logo!==undefined||!Array.isArray(parsed.assignments)}}catch(e){storageOK=false}
  if(!S){S=seed();save(true)}else if(migrated)save(true);
  try{const p=JSON.parse(localStorage.getItem(PKEY)||'null');if(p){prefs={...prefs,...p,filters:{...prefs.filters,...(p.filters||{})},sort:{...prefs.sort,...(p.sort||{})},tf:{...TF0(),...(p.tf||{})},ptf:{...PTF0(),...(p.ptf||{})},tvG:{...prefs.tvG,...(p.tvG||{})},tvP:{...prefs.tvP,...(p.tvP||{})},expanded:{...(p.expanded||{})},activeView:{...(p.activeView&&typeof p.activeView==='object'?p.activeView:{})},drafts:{...(p.drafts&&typeof p.drafts==='object'?p.drafts:{})},resF:{...prefs.resF,...(p.resF||{})},resCollapsed:{...(p.resCollapsed||{})}};if(prefs.sortV!==2){prefs.sort={k:'',dir:1};prefs.sortV=2}if(!RANGES[prefs.range])prefs.range='3w';if(!['timeline','table','calendar'].includes(prefs.ovMode))prefs.ovMode='timeline'}}catch(e){}
}
function save(quiet){
  try{localStorage.setItem(KEY,JSON.stringify(S));storageOK=true;lastSaved=new Date();}
  catch(e){storageOK=false;if(!quiet)toast('Could not save in this browser. Export a backup to keep your changes.','err')}
  setSaveInd();
}
function savePrefs(){try{localStorage.setItem(PKEY,JSON.stringify(prefs))}catch(e){}}



/* ===== app/04-data-phases.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- v3 data: global phase definitions, standard milestones, project phases ---------- */
const PP_STAT=['Not started','In progress','On hold','Completed','Not applicable'];
const PPGLYPH={'Not started':'○','In progress':'→','On hold':'‖','Completed':'✓','Not applicable':'–'};
const isoOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const phIdxId=id=>{const i=S.phases.findIndex(p=>p.id===id);return i<0?99:i};
const pphase=id=>S.projectPhases.find(x=>x.id===id);
// global phase order (Settings) always decides the vertical order, never dates or the order phases were added
const ppOf=pid=>S.projectPhases.filter(x=>x.projectId===pid).sort((a,b)=>(phIdxId(a.phaseId)-phIdxId(b.phaseId))||((a.order||0)-(b.order||0)));
const ppFor=(pid,phaseId)=>S.projectPhases.find(x=>x.projectId===pid&&x.phaseId===phaseId);
const ppDelivs=pp=>S.deliverables.filter(d=>d.projectId===pp.projectId&&d.phaseId===pp.phaseId);
const ppTasks=pp=>S.tasks.filter(t=>t.projectId===pp.projectId&&!t.deliverableId&&t.phaseId===pp.phaseId);
const ppScheduled=pp=>!!(pp.start&&pp.end);
const ppLate=pp=>ppScheduled(pp)&&!['Completed','Not applicable'].includes(pp.status)&&iso2dn(pp.end)<todayDN();
const ppName=pp=>phase(pp.phaseId)?.name||'Phase';
function findMs(msId){if(!msId)return null;for(const p of S.phases){const m=p.milestones.find(x=>x.id===msId);if(m)return {phase:p,ms:m}}return null}
function outOfPhase(d){const pp=ppFor(d.projectId,d.phaseId);if(!pp||!ppScheduled(pp)||!d.due)return false;return d.due>pp.end||(d.start||d.due)<pp.start}
function msChanged(d){const f=findMs(d.milestoneId);return !!(f&&d.milestoneRev&&f.ms.updatedAt>d.milestoneRev)}
function newPP(pid,phaseId,order){return {id:uid('pp'),projectId:pid,phaseId,start:null,end:null,status:'Not started',notes:'',order}}
function ensurePP(pid,phaseId,st){st=st||S;if(!phaseId)return null;let pp=st.projectPhases.find(x=>x.projectId===pid&&x.phaseId===phaseId);if(!pp){pp=newPP(pid,phaseId,st.projectPhases.filter(x=>x.projectId===pid).length);st.projectPhases.push(pp)}return pp}
function suggestDates(pp){const ds=ppDelivs(pp).filter(d=>d.due);if(!ds.length)return null;let s=Infinity,e=-Infinity;ds.forEach(d=>{s=Math.min(s,iso2dn(d.start||d.due));e=Math.max(e,iso2dn(d.due))});return {start:dn2iso(s),end:dn2iso(e),n:ds.length}}
function msOpts(phaseId,sel){const p=phase(phaseId);return (p?p.milestones:[]).map(m=>`<option value="${m.id}"${m.id===sel?' selected':''}>${esc(m.name)}${m.target!=null?` · ${m.target}% target`:''}</option>`).join('')}
function ppPhaseOpts(pid,sel){return ppOf(pid).map(pp=>`<option value="${pp.phaseId}"${pp.phaseId===sel?' selected':''}>${esc(ppName(pp))}${pp.status==='Not applicable'?' (not applicable)':''}</option>`).join('')}
function pctFromName(n){const m=String(n||'').match(/(\d{1,3})\s*%/);return m?Math.min(100,+m[1]):null}
function mkMs(name,target){return {id:uid('ms'),name,target:target==null?null:target,description:'',outputs:'',checklist:[],updatedAt:new Date().toISOString()}}
function defaultPhases(){
  const base=[['ph-fee','Fee',COLORS[0],[]],['ph-sd','Sketch / Schematic Design',COLORS[1],[['Sketch',null]]],['ph-dd','Design Development',COLORS[2],[['50% DD',50],['100% DD',100]]],['ph-ti','Tender Issue',COLORS[3],[['70% Tender',70],['100% Tender',100]]],['ph-ci','Construction Issue',COLORS[4],[['Construction Issue',null]]]];
  return base.map(([id,name,color,ms])=>({id,name,color,description:'',completion:'',active:true,milestones:ms.map(([n,t])=>mkMs(n,t))}));
}
function examplePhaseRows(){return {
  'px-rmc':[['ph-fee',-110,-90,'Completed'],['ph-sd',-85,-38,'Completed'],['ph-dd',-36,42,'In progress'],['ph-ti',36,80,'Not started'],['ph-ci',85,140,'Not started']],
  'px-fft':[['ph-fee',-70,-55,'Completed'],['ph-sd',-55,-18,'Completed'],['ph-dd',-20,38,'In progress'],['ph-ti',45,75,'Not started'],['ph-ci',null,null,'Not started']],
  'px-jps':[['ph-fee',-40,-28,'Completed'],['ph-sd',-12,14,'In progress'],['ph-dd',10,62,'Not started'],['ph-ti',null,null,'Not started'],['ph-ci',null,null,'Not applicable']],
  'px-klw':[['ph-fee',-60,-40,'Completed'],['ph-sd',-30,-8,'On hold'],['ph-dd',null,null,'Not started'],['ph-ti',null,null,'Not started'],['ph-ci',null,null,'Not started']],
  'px-nof':[['ph-fee',0,12,'In progress'],['ph-sd',null,null,'Not started'],['ph-dd',null,null,'Not started'],['ph-ti',null,null,'Not started'],['ph-ci',null,null,'Not started']]}}
/* Fills example dates only on example projects whose phases have no dates yet. Returns the number of phases changed. */
function applyExamplePhases(st){
  const t=todayDN(),rows=examplePhaseRows();let n=0;
  Object.entries(rows).forEach(([pid,list])=>{const p=st.projects.find(x=>x.id===pid&&x.example);if(!p)return;
    list.forEach(([phId,a,b,status])=>{if(!st.phases.some(x=>x.id===phId))return;const pp=ensurePP(pid,phId,st);if(pp.start||pp.end)return;if(a!=null){pp.start=dn2iso(t+a);pp.end=dn2iso(t+b)}pp.status=status;n++})});
  st.deliverables.forEach(d=>{const p=st.projects.find(x=>x.id===d.projectId);if(!p||!p.example||d.milestoneId)return;const ph=st.phases.find(x=>x.id===d.phaseId);const m=ph&&ph.milestones.find(x=>x.name.toLowerCase()===d.name.toLowerCase());if(m){d.milestoneId=m.id;d.milestoneRev=m.updatedAt}});
  return n;
}
function seed(){
  const ex=exampleData();const phases=defaultPhases();
  const st={version:4,branding:defaultBranding(),company:defaultCompany(),views:[],favorites:[],people:ex.people,phases,services:defaultServices(),projects:ex.projects,deliverables:ex.deliverables.map(d=>({...d,milestoneId:null,milestoneRev:null,checks:{}})),tasks:[],projectPhases:[],defaults:{phaseIds:phases.map(p=>p.id)}};
  st.tasks=exampleTasks(st);
  st.projects.forEach(p=>st.defaults.phaseIds.forEach((id,i)=>ensurePP(p.id,id,st)));
  applyExamplePhases(st);normRes(st,{});ensureProjSeq(st);
  return st;
}
function normalize(d){
  const now=new Date().toISOString(),hadPP=Array.isArray(d.projectPhases);
  const o={version:4,views:[],favorites:[],people:arr(d.people).filter(p=>p&&p.id&&p.name),phases:arr(d.phases).filter(p=>p&&p.id),projects:arr(d.projects).filter(p=>p&&p.id),deliverables:arr(d.deliverables).filter(x=>x&&x.id),
    services:Array.isArray(d.services)?d.services.filter(x=>x&&x.id&&x.name).map(x=>({id:x.id,name:String(x.name)})):defaultServices(),tasks:arr(d.tasks).filter(t=>t&&t.id),projectPhases:arr(d.projectPhases).filter(x=>x&&x.id),defaults:{phaseIds:[]}};
  if(!o.phases.length)o.phases=defaultPhases();
  o.phases.forEach((p,i)=>{p.name=String(p.name||'Phase');if(!/^#[0-9a-f]{6}$/i.test(p.color||''))p.color=COLORS[i%COLORS.length];p.description=String(p.description||'');p.completion=String(p.completion||'');p.active=p.active!==false;
    p.milestones=arr(p.milestones).filter(m=>m&&m.id).map(m=>({id:m.id,name:String(m.name||'Milestone'),target:(m.target===''||m.target==null||isNaN(+m.target))?null:Math.max(0,Math.min(100,Math.round(+m.target))),description:String(m.description||''),outputs:String(m.outputs||''),checklist:arr(m.checklist).filter(c=>c&&c.id).map(c=>({id:c.id,text:String(c.text||'')})),updatedAt:m.updatedAt||now}))});
  if(!hadPP){ // migration from v1/v2: old deliverable template becomes standard milestones; add the agreed examples if missing
    arr(d.template).forEach(t=>{const p=o.phases.find(x=>x.id===t.phaseId);if(p&&t.name&&!p.milestones.some(m=>m.name.toLowerCase()===String(t.name).toLowerCase()))p.milestones.push(mkMs(String(t.name),pctFromName(t.name)))});
    [['ph-dd','50% DD',50],['ph-dd','100% DD',100],['ph-ti','70% Tender',70],['ph-ti','100% Tender',100]].forEach(([id,n,tg])=>{const p=o.phases.find(x=>x.id===id);if(p&&!p.milestones.some(m=>m.name.toLowerCase()===n.toLowerCase()))p.milestones.push(mkMs(n,tg))});
  }
  const phs=new Set(o.phases.map(p=>p.id));
  o.projects.forEach(p=>{p.name=String(p.name||'Untitled');p.code=String(p.code||'—');p.client=p.client||'';p.description=p.description||'';p.notes=p.notes||'';p.links=arr(p.links);if(!P_STAT.includes(p.status))p.status='Not started';p.archived=!!p.archived;p.example=!!p.example;{const sv=new Set(o.services.map(x=>x.id));p.serviceIds=[...new Set(arr(p.serviceIds).filter(id=>sv.has(id)))]}});
  const pids=new Set(o.projects.map(p=>p.id));
  o.deliverables=o.deliverables.filter(x=>pids.has(x.projectId));
  o.deliverables.forEach(x=>{x.name=String(x.name||'Deliverable');if(!D_STAT.includes(x.status))x.status='Planned';x.start=isoOK(x.start)?x.start:null;x.due=isoOK(x.due)?x.due:null;x.ownerId=x.ownerId||null;x.notes=x.notes||'';x.seq=x.seq||0;if(x.start&&x.due&&x.start>x.due)x.start=null;
    if(!phs.has(x.phaseId))x.phaseId=o.phases[0].id;
    const ph=o.phases.find(p=>p.id===x.phaseId);x.milestoneId=ph.milestones.some(m=>m.id===x.milestoneId)?x.milestoneId:null;x.milestoneRev=x.milestoneId?(x.milestoneRev||ph.milestones.find(m=>m.id===x.milestoneId).updatedAt):null;
    const c={};if(x.checks&&typeof x.checks==='object')Object.keys(x.checks).forEach(k=>{if(x.checks[k]===true)c[k]=true});x.checks=c});
  const dmap=new Map(o.deliverables.map(x=>[x.id,x])),pe=new Set(o.people.map(p=>p.id)),svs=new Set(o.services.map(x=>x.id));
  o.tasks=o.tasks.filter(t=>pids.has(t.projectId));
  o.tasks.forEach(t=>{
    t.name=String(t.name||'Untitled task');const dv=t.deliverableId&&dmap.get(t.deliverableId);t.deliverableId=dv&&dv.projectId===t.projectId?dv.id:null;
    t.phaseId=t.deliverableId?null:(phs.has(t.phaseId)?t.phaseId:null);t.assignedToId=pe.has(t.assignedToId)?t.assignedToId:null;t.serviceId=svs.has(t.serviceId)?t.serviceId:null;
    if(!T_STAT.includes(t.status))t.status='To Do';if(!PRIOS.includes(t.priority))t.priority='Normal';if(!SOURCES.includes(t.source))t.source='Planned';
    t.due=isoOK(t.due)?t.due:null;t.notes=String(t.notes||'');t.links=arr(t.links).filter(l=>l&&typeof l==='object').map(l=>({label:String(l.label||''),url:String(l.url||'')}));
    t.createdAt=t.createdAt||now;t.updatedAt=t.updatedAt||t.createdAt;t.completedAt=t.status==='Done'?(t.completedAt||t.updatedAt):null;t.seq=t.seq||0});
  o.defaults.phaseIds=d.defaults&&Array.isArray(d.defaults.phaseIds)?d.defaults.phaseIds.filter((id,i,a)=>phs.has(id)&&a.indexOf(id)===i):o.phases.filter(p=>p.active).map(p=>p.id);
  const seen=new Set();
  o.projectPhases=o.projectPhases.filter(x=>{const k=x.projectId+'|'+x.phaseId;if(!pids.has(x.projectId)||!phs.has(x.phaseId)||seen.has(k))return false;seen.add(k);return true});
  o.projectPhases.forEach((x,i)=>{x.start=isoOK(x.start)?x.start:null;x.end=isoOK(x.end)?x.end:null;if(x.start&&x.end&&x.start>x.end)x.end=null;if(!PP_STAT.includes(x.status))x.status='Not started';x.notes=String(x.notes||'');x.order=typeof x.order==='number'?x.order:i});
  if(!hadPP)o.projects.forEach(p=>o.defaults.phaseIds.forEach(id=>ensurePP(p.id,id,o)));
  // every deliverable and phase-linked task needs its project phase instance (created without dates)
  o.deliverables.forEach(x=>ensurePP(x.projectId,x.phaseId,o));
  o.tasks.forEach(t=>{if(t.phaseId)ensurePP(t.projectId,t.phaseId,o)});
  ensureProjSeq(o);normViews(o,d);normBrand(o,d);normRes(o,d);normRoles(o,d);normWF(o,d);
  return o;
}
function relIssues(d){
  const out=[],P=new Map(arr(d.projects).filter(p=>p&&p.id).map(p=>[p.id,p])),D=new Map(arr(d.deliverables).filter(x=>x&&x.id).map(x=>[x.id,x]));
  const pe=new Set(arr(d.people).map(p=>p&&p.id)),ph=new Set(arr(d.phases).map(p=>p&&p.id)),sv=new Set((Array.isArray(d.services)?d.services:defaultServices()).map(s=>s&&s.id));
  const nm=x=>`“${String(x.name||x.id||'unnamed').slice(0,60)}”`;
  arr(d.deliverables).forEach(x=>{if(!x)return;if(!P.has(x.projectId))out.push(`Deliverable ${nm(x)} belongs to a project that isn't in the backup. It will be skipped.`);else if(x.phaseId&&!ph.has(x.phaseId))out.push(`Deliverable ${nm(x)} uses a phase that isn't in the backup. It will move to the first phase.`)});
  arr(d.projectPhases).forEach(x=>{if(!x)return;if(!P.has(x.projectId))out.push('A project phase belongs to a project that isn’t in the backup. It will be skipped.');else if(!ph.has(x.phaseId))out.push(`A phase of project ${P.get(x.projectId).code||''} uses a phase definition that isn’t in the backup. It will be skipped.`)});
  arr(d.tasks).forEach(t=>{
    if(!t||!t.id){out.push('A task without an id will be skipped.');return}
    if(!P.has(t.projectId)){out.push(`Task ${nm(t)} belongs to a project that isn't in the backup. It will be skipped.`);return}
    if(t.deliverableId){const x=D.get(t.deliverableId);if(!x||x.projectId!==t.projectId)out.push(`Task ${nm(t)} links to a deliverable that isn't in its project. It will become a general task.`)}
    if(t.assignedToId&&!pe.has(t.assignedToId))out.push(`Task ${nm(t)} is assigned to a person who isn't in the backup. It will be unassigned.`);
    if(t.phaseId&&!t.deliverableId&&!ph.has(t.phaseId))out.push(`Task ${nm(t)} uses a phase that isn't in the backup. Its phase will be cleared.`);
    if(t.serviceId&&!sv.has(t.serviceId))out.push(`Task ${nm(t)} uses a discipline that isn't in the backup. It will be cleared.`);
  });
  const V=new Set();arr(d.views).forEach(v=>{if(!v||!v.id){out.push('A saved view without an id will be skipped.');return}V.add(v.id);if(v.projectId&&!P.has(v.projectId)){V.delete(v.id);out.push(`Saved view ${nm(v)} belongs to a project that isn't in the backup. It will be skipped.`)}});
  arr(d.favorites).forEach(f=>{if(!f||!V.has(f.viewId))out.push('A favorite points to a saved view that isn’t in the backup. It will be removed from Favorites.')});
  const pe2=new Set(arr(d.people).map(p=>p&&p.id));const badA=arr(d.assignments).filter(a=>!a||!P.has(a.projectId)||!pe2.has(a.personId)).length;
  if(badA)out.push(`${plural(badA,'resource assignment')} refer${badA===1?'s':''} to a project or person that isn’t in the backup and will be skipped.`);
  const badH=arr(d.assignments).filter(a=>a&&!(+a.hours>=0&&+a.hours<=168)).length;if(badH)out.push(`${plural(badH,'resource assignment')} with invalid hours will be skipped.`);
  return out;
}
// One place for task changes: keeps completedAt and the deliverable / phase links consistent.
function setTaskField(t,f,v){
  /* a Decision / QA is completed with its answer */
  if(f==='status'&&v==='Done'&&t.status!=='Done'&&typeof wfStep==='function'&&t.wfStepId){const s=wfStep(t.wfStepId);if(s&&wfIsDec(s)&&!t.wfAnswer&&wfIsInt(t)){toast(`“${s.name}” needs an answer (Yes or No) before it can be completed.`,'err');return false}}
  if(f==='status'){if(v==='Done'&&t.status!=='Done')t.completedAt=new Date().toISOString();else if(v!=='Done')t.completedAt=null}
  if(f==='status'&&v==='Done'&&t.status!=='Done'&&typeof wfOnDone==='function'&&t.wfStepId)setTimeout(()=>wfOnDone(t),0);   // rework with a review return: asked once
  if(f==='deliverableId'){v=v||null;if(v){const d=deliv(v);if(!d||d.projectId!==t.projectId)return false;t.phaseId=null}else if(t.deliverableId){t.phaseId=deliv(t.deliverableId)?.phaseId||null}}
  if(f==='phaseId'&&v&&(t.deliverableId||!ppFor(t.projectId,v)))return false;
  if(f==='projectId'&&v!==t.projectId){if(t.deliverableId)t.phaseId=deliv(t.deliverableId)?.phaseId||null;t.deliverableId=null;if(t.phaseId&&!ppFor(v,t.phaseId))t.phaseId=null}
  t[f]=v;t.updatedAt=new Date().toISOString();return true;
}


/* ===== app/05-data-views.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- v4 data: saved task views and favorites (configuration only) ---------- */
function normViews(o,d){
  const pids=new Set(o.projects.map(p=>p.id)),seen=new Set(),now=new Date().toISOString();
  o.views=arr(d.views).filter(v=>v&&v.id&&typeof v==='object'&&!seen.has(v.id)&&seen.add(v.id)).filter(v=>!v.projectId||pids.has(v.projectId)).map(v=>{const pid=v.projectId||null;
    return {id:String(v.id),name:String(v.name||'Untitled view').trim().slice(0,80)||'Untitled view',projectId:pid,...normCfg(v,pid),createdAt:v.createdAt||now,updatedAt:v.updatedAt||v.createdAt||now}});
  const vids=new Set(o.views.map(v=>v.id)),fs=new Set();
  o.favorites=arr(d.favorites).filter(f=>f&&vids.has(f.viewId)&&!fs.has(f.viewId)&&fs.add(f.viewId)).map(f=>({id:String(f.id||uid('fav')),viewId:f.viewId}));
}
/* deliverable order inside a phase: target % ascending, then the configured milestone order, then additional deliverables by date and name.
   Milestones without a target keep their configured position (they take the target of the milestone before them). Names are never parsed for %. */
function msRank(phaseId,msId){
  const g=phase(phaseId);if(!g||!msId)return null;let last=-1,i=0;
  for(const m of g.milestones){if(m.target!=null)last=m.target;if(m.id===msId)return [last,i];i++}
  return null;
}
function delivCmp(a,b){
  const pa=phIdxId(a.phaseId),pb=phIdxId(b.phaseId);if(pa!==pb)return pa-pb;
  const ra=msRank(a.phaseId,a.milestoneId),rb=msRank(b.phaseId,b.milestoneId);
  if(ra&&!rb)return -1;if(rb&&!ra)return 1;
  if(ra&&rb){if(ra[0]!==rb[0])return ra[0]-rb[0];if(ra[1]!==rb[1])return ra[1]-rb[1]}
  const da=a.due?iso2dn(a.due):Infinity,db=b.due?iso2dn(b.due):Infinity;if(da!==db)return da-db;
  const n=String(a.name).localeCompare(String(b.name),undefined,{numeric:true,sensitivity:'base'});if(n)return n;
  return (a.seq||0)-(b.seq||0);
}
function sortDelivs(list){return list.slice().sort(delivCmp)}

/* ===== app/06-data-resources.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- v6 data: resource planning (planned hours per project, person and week) ---------- */
const DEF_TEAMS=()=>['Facilities','Fitout','Construction'].map(n=>({id:'tm-'+n.toLowerCase(),name:n}));
function perthToday(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Perth',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}catch(e){return dn2iso(todayDN())}}
const weekOf=iso=>{const n=iso2dn(iso);return dn2iso(n-dowMon(n))};
const thisWeek=()=>weekOf(perthToday());
const r2=n=>Math.round(n*100)/100;
const okHours=h=>typeof h==='number'&&isFinite(h)&&h>=0&&h<=168;
function normRes(o,d){
  const now=new Date().toISOString(),hadRes=Array.isArray(d.assignments);
  o.projectTeams=Array.isArray(d.projectTeams)?d.projectTeams.filter(x=>x&&x.id&&x.name).map(x=>({id:String(x.id),name:String(x.name).slice(0,60)})):DEF_TEAMS();
  if(!hadRes&&!o.services.some(s=>s.name.toLowerCase()==='fire'))o.services.push({id:o.services.some(s=>s.id==='sv-fire')?uid('sv'):'sv-fire',name:'Fire'});
  const svs=new Set(o.services.map(s=>s.id)),tms=new Set(o.projectTeams.map(t=>t.id));
  const exD={'pe-sm':['sv-electrical',30],'pe-jo':['sv-electrical',38],'pe-lc':['sv-mechanical',38],'pe-dr':['sv-hydraulics',null]};
  o.people.forEach(pe=>{const fresh=!('active' in pe);
    if(fresh&&pe.example&&exD[pe.id]){pe.disciplineId=exD[pe.id][0];pe.capacity=exD[pe.id][1]}
    pe.disciplineId=svs.has(pe.disciplineId)?pe.disciplineId:null;
    const c=pe.capacity===''||pe.capacity==null?null:+pe.capacity;pe.capacity=okHours(c)?r2(c):null;pe.active=pe.active!==false});
  const exT={'px-rmc':'tm-facilities','px-fft':'tm-construction','px-jps':'tm-facilities','px-klw':'tm-construction','px-nof':'tm-fitout'};
  o.projects.forEach(p=>{if(!hadRes&&p.example&&!p.teamId&&exT[p.id])p.teamId=exT[p.id];p.teamId=tms.has(p.teamId)?p.teamId:null});
  const pids=new Set(o.projects.map(p=>p.id)),pes=new Set(o.people.map(p=>p.id)),byKey=new Map();
  arr(d.assignments).forEach(a=>{if(!a||!pids.has(a.projectId)||!pes.has(a.personId)||!isOK(a.weekStart))return;const h=+a.hours;if(!okHours(h))return;
    const x={id:String(a.id||uid('as')),projectId:a.projectId,personId:a.personId,weekStart:weekOf(a.weekStart),hours:r2(h),note:String(a.note||'').slice(0,500),createdAt:a.createdAt||now,updatedAt:a.updatedAt||a.createdAt||now};
    const k=x.projectId+'|'+x.personId+'|'+x.weekStart,prev=byKey.get(k);if(!prev||String(prev.updatedAt)<=String(x.updatedAt))byKey.set(k,x)});
  o.assignments=[...byKey.values()];
  const byCap=new Map();
  arr(d.capacityOverrides).forEach(c=>{if(!c||!pes.has(c.personId)||!isOK(c.weekStart))return;const h=+c.hours;if(!okHours(h))return;
    const x={id:String(c.id||uid('cw')),personId:c.personId,weekStart:weekOf(c.weekStart),hours:r2(h),note:String(c.note||'').slice(0,200),updatedAt:c.updatedAt||now};byCap.set(x.personId+'|'+x.weekStart,x)});
  o.capacityOverrides=[...byCap.values()];
  const m=d.resMeeting&&typeof d.resMeeting==='object'?d.resMeeting:{};
  o.resMeeting={added:arr(m.added).filter(id=>pids.has(id)),hidden:arr(m.hidden).filter(id=>pids.has(id))};
}
function isOK(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)}

/* hidden project number: creation order, the default order everywhere unless a sort is chosen */
const nextProjSeq=()=>S.projects.reduce((m,p)=>Math.max(m,+p.seq||0),0)+1;
function ensureProjSeq(st){
  const ok=p=>Number.isInteger(p.seq)&&p.seq>0,used=new Set();let max=0;
  st.projects.forEach(p=>{if(ok(p)&&!used.has(p.seq)){used.add(p.seq);max=Math.max(max,p.seq)}else p.seq=null});
  st.projects.map((p,i)=>({p,i})).filter(x=>x.p.seq==null).sort((a,b)=>String(a.p.createdAt||'').localeCompare(String(b.p.createdAt||''))||a.i-b.i).forEach(x=>{x.p.seq=++max});
}

// default project order everywhere: creation order (hidden project number), then code
const codeSort=(a,b)=>((a.seq||0)-(b.seq||0))||String(a.code).localeCompare(String(b.code),undefined,{numeric:true});
const missingExampleTasks=()=>exampleTasks(S).filter(t=>!S.tasks.some(x=>x.id===t.id));
const slug=s=>String(s).toLowerCase().replace(/[^a-z]+/g,'-');
const fmtShort=n=>{const[,m,d]=ymd(n);return `${String(d).padStart(2,'0')} ${MON[m]}`};
const peopleOpts=sel=>S.people.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<option value="${p.id}"${p.id===sel?' selected':''}>${esc(p.name)}</option>`).join('');
const opts=(list,v)=>list.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
const phaseOpts=v=>S.phases.map(p=>`<option value="${p.id}"${p.id===v?' selected':''}>${esc(p.name)}</option>`).join('');
function activeFilterCount(){const f=prefs.filters;return [f.q.trim(),f.pm,f.status,f.phase,f.from||f.to].filter(Boolean).length}
function renderProjects(){
  const tab=prefs.projTab,q=prefs.projQ.trim().toLowerCase();
  const act=S.projects.filter(p=>!p.archived),arc=S.projects.filter(p=>p.archived);
  let list=(tab==='archived'?arc:act).filter(p=>!q||p.name.toLowerCase().includes(q)||p.code.toLowerCase().includes(q)||(p.client||'').toLowerCase().includes(q));
  list.sort(codeSort);
  let h=`<div class="pagehead"><h1>Projects</h1><span class="spacer"></span><input class="in" type="search" id="proj-q" placeholder="Search name, code or client" aria-label="Search projects" value="${esc(prefs.projQ)}" autocomplete="off" style="max-width:280px"><button class="btn primary" data-act="new-project">+ New project</button></div>`;
  h+=`<div class="tabs" role="tablist"><button role="tab" data-act="proj-tab" data-v="active" aria-selected="${tab!=='archived'}">Active (${act.length})</button><button role="tab" data-act="proj-tab" data-v="archived" aria-selected="${tab==='archived'}">Archived (${arc.length})</button></div>`;
  if(!list.length){
    h+=tab==='archived'?`<div class="empty"><h2>No archived projects</h2><p>Archive a finished project to keep it out of the Overview without deleting it.</p></div>`
      :q?`<div class="empty"><h2>No projects match “${esc(prefs.projQ)}”</h2></div>`
      :`<div class="empty"><h2>No projects yet</h2><p>Only a name and a code are needed to start.</p><div class="row"><button class="btn primary" data-act="new-project">+ New project</button></div></div>`;
    return h;
  }
  h+=`<div class="twrap"><table class="tbl edit"><thead><tr><th>Project</th><th>Client</th><th>PM</th><th>Status</th><th class="num">Delivered</th><th class="num">Open tasks</th><th>Next due</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>`;
  list.forEach(p=>{const ds=delivsOf(p.id),np=nextPending(ds),over=ds.filter(isOverdue).length;
    h+=`<tr><td><div class="tblname" style="padding-left:6px"><div class="pcell"><span class="code">${esc(p.code)}</span><button class="linkbtn" data-act="open-project" data-id="${p.id}">${esc(p.name)}</button></div>${p.example?'<span class="ex">Example</span>':''}</div></td>
      <td><input id="pl-${p.id}-client" data-ent="p" data-id="${p.id}" data-f="client" value="${esc(p.client)}" placeholder="—" aria-label="Client"></td>
      <td>${personPicker('pl-'+p.id+'-pm',p.pmId,`data-ent="p" data-id="${p.id}" data-f="pmId" aria-label="PM"`)}</td>
      <td><select id="pl-${p.id}-st" data-ent="p" data-id="${p.id}" data-f="status" aria-label="Status">${opts(P_STAT,p.status)}</select></td>
      <td class="num">${ds.filter(d=>d.status==='Delivered').length} / ${ds.length}${over?` <span class="chip c-d">! ${over}</span>`:''}</td>
      <td class="num nowrap">${taskCountCell(p.id)}</td>
      <td class="nowrap">${np?`${fmt(np.due)} <span class="muted">· ${esc(np.name)}</span>`:'<span class="muted">—</span>'}</td>
      <td class="act">${tab==='archived'?`<button class="btn sm" data-act="restore-project" data-id="${p.id}">Restore</button> <button class="btn sm ghost danger-t" data-act="delete-project" data-id="${p.id}">Delete</button>`:`<button class="btn sm" data-act="open-project" data-id="${p.id}">Open</button> <button class="btn sm ghost" data-act="panel-project" data-id="${p.id}">Details</button> <button class="btn sm ghost" data-act="dup-project" data-id="${p.id}">Duplicate</button> <button class="btn sm ghost" data-act="archive-project" data-id="${p.id}">Archive</button>`}</td></tr>`});
  h+=`</tbody></table></div>`;
  return h;
}
async function deleteDeliverable(id){
  const d=deliv(id);if(!d)return;const ts=delivTasks(id),code=esc(project(d.projectId)?.code||'');let choice='none';
  if(ts.length){
    choice=await choiceBox('Delete deliverable?',`<p>“${esc(d.name)}” has ${plural(ts.length,'linked task')}. Keep them as general tasks of ${code}, or delete them together with the deliverable? This can't be undone.</p>`,[{v:'keep',l:`Delete, keep ${plural(ts.length,'task')}`,c:'primary'},{v:'all',l:'Delete deliverable and tasks',c:'danger'}]);
    if(!choice)return;
  }else if(!await confirmBox('Delete deliverable?',`“${esc(d.name)}” will be removed from ${code}. This can't be undone.`))return;
  const now=new Date().toISOString();
  if(choice==='keep')ts.forEach(t=>{t.phaseId=d.phaseId||null;t.deliverableId=null;t.updatedAt=now});
  if(choice==='all'){const k=new Set(ts.map(t=>t.id));S.tasks=S.tasks.filter(t=>!k.has(t.id))}
  S.deliverables=S.deliverables.filter(x=>x.id!==id);if(ui.panel&&ui.panel.type==='deliv'&&ui.panel.id===id)ui.panel=ui.panelStack.pop()||null;save();closeModal(true);render();
  toast(choice==='keep'?`Deliverable deleted · ${plural(ts.length,'task')} kept as general tasks`:choice==='all'?`Deliverable and ${plural(ts.length,'task')} deleted`:'Deliverable deleted');
}
async function deleteProject(id){
  const p=project(id);if(!p)return;const n=delivsOf(id).length,nt=tasksOf(id).length;
  const ok=await confirmBox(`Delete ${esc(p.code)}?`,`“${esc(p.name)}” with its ${plural(n,'deliverable')} and ${plural(nt,'task')} will be permanently deleted${(k=>k?`, with ${plural(k,'planned-hours entry','planned-hours entries')} in Resources`:'')(S.assignments.filter(a=>a.projectId===id).length)}${viewsFor(id).length?`, together with its ${plural(viewsFor(id).length,'saved view')}${S.favorites.some(f=>viewsFor(id).some(v=>v.id===f.viewId))?' and their Favorites shortcuts':''}`:''}. To keep it for reference, archive it instead.`,'Delete project');
  if(!ok)return;S.projects=S.projects.filter(x=>x.id!==id);S.deliverables=S.deliverables.filter(d=>d.projectId!==id);S.projectPhases=S.projectPhases.filter(x=>x.projectId!==id);deleteViews(viewsFor(id).map(v=>v.id));delete prefs.activeView[id];S.assignments=S.assignments.filter(a=>a.projectId!==id);S.resMeeting.added=S.resMeeting.added.filter(x=>x!==id);S.resMeeting.hidden=S.resMeeting.hidden.filter(x=>x!==id);if(prefs.resF.project===id)prefs.resF.project='';S.tasks=S.tasks.filter(t=>t.projectId!==id);delete prefs.expanded[id];if(prefs.tf.project===id)prefs.tf.project='';savePrefs();save();toast('Project deleted');if(ui.panel){ui.panel=null;ui.panelStack=[]}
  if(ui.view==='project'&&ui.pid===id)go('projects');else render();
}
async function removeExamples(){
  const ex=S.projects.filter(p=>p.example);if(!ex.length)return;
  const ok=await confirmBox('Remove example data?',`${plural(ex.length,'example project')} and their phases, deliverables, tasks and saved views will be removed. Your own projects are not affected.`,'Remove examples');
  if(!ok)return;
  const ids=new Set(ex.map(p=>p.id));S.projects=S.projects.filter(p=>!ids.has(p.id));S.deliverables=S.deliverables.filter(d=>!ids.has(d.projectId));S.projectPhases=S.projectPhases.filter(x=>!ids.has(x.projectId));deleteViews(S.views.filter(v=>ids.has(v.projectId)).map(v=>v.id));S.assignments=S.assignments.filter(a=>!ids.has(a.projectId));['added','hidden'].forEach(k=>S.resMeeting[k]=S.resMeeting[k].filter(x=>!ids.has(x)));savePrefs();S.tasks=S.tasks.filter(t=>!ids.has(t.projectId));
  S.people=S.people.filter(pe=>!pe.example||S.assignments.some(a=>a.personId===pe.id)||S.projects.some(p=>p.pmId===pe.id)||S.deliverables.some(d=>d.ownerId===pe.id)||S.tasks.some(t=>t.assignedToId===pe.id));
  if(prefs.tf.project&&!project(prefs.tf.project))prefs.tf.project='';['pm','assignee'].forEach(k=>{if(prefs.tf[k]&&prefs.tf[k]!=='__none'&&!person(prefs.tf[k]))prefs.tf[k]=''});
  if(prefs.filters.pm&&!person(prefs.filters.pm)){prefs.filters.pm='';savePrefs()}
  save();render();toast('Example data removed');
}
function loadExamples(){
  const ex=exampleData();
  ex.people.forEach(pe=>{if(!person(pe.id))S.people.push(pe)});
  ex.projects.forEach(p=>{if(!project(p.id)){if(codeTaken(p.code))p.code=p.code+'-EX';S.projects.push(p)}});
  ex.deliverables.forEach(d=>{if(!S.deliverables.some(x=>x.id===d.id))S.deliverables.push(d)});
  S.deliverables.forEach(d=>{if(!('checks' in d)){d.milestoneId=null;d.milestoneRev=null;d.checks={}}});S.projects.filter(p=>p.example).forEach(p=>S.defaults.phaseIds.forEach(id=>{if(phase(id))ensurePP(p.id,id)}));S.deliverables.forEach(d=>{if(!phase(d.phaseId))d.phaseId=S.phases[0].id;ensurePP(d.projectId,d.phaseId)});applyExamplePhases(S);ensureProjSeq(S);
  S.tasks.push(...missingExampleTasks());
  if(!S.workflow||!S.workflow.steps.length){S.workflow=null;S.workflowDraft=null;wfBoot()}   // desktop: the demo workflow is example data too
  save();render();toast('Example projects loaded');
}
function exportData(){
  const json=JSON.stringify({app:'alphazeta-project-planner',version:4,exportedAt:new Date().toISOString(),data:S},null,2);
  const name=`${(appName().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'flowlace')}-backup-${dn2iso(todayDN())}.json`;
  try{const blob=new Blob([json],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}catch(e){}
  openModal(`<div class="m-head"><div><div class="eyebrow">Backup</div><h2>Backup ready</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
    <p>If your browser downloaded <span class="mono">${name}</span>, you're done. Some embedded views block downloads: in that case copy the text below and save it in a file ending in <span class="mono">.json</span>.</p>
    <textarea class="in code-area" id="exp-txt" readonly rows="10">${esc(json)}</textarea>
    <div class="m-actions"><button class="btn" data-act="copy-export">Copy backup text</button><button class="btn primary" data-act="modal-close">Done</button></div>`,{focus:'[data-act=copy-export]'});
}
async function importText(text){
  let obj;try{obj=JSON.parse(text)}catch(e){toast('That file isn’t a valid backup (it is not JSON).','err');return false}
  const d=obj&&obj.data?obj.data:obj;
  if(!d||!Array.isArray(d.projects)||!Array.isArray(d.deliverables)||!Array.isArray(d.phases)){toast('That file doesn’t look like a planner backup: projects, deliverables or phases are missing.','err');return false}
  if(d.tasks!=null&&!Array.isArray(d.tasks)){toast('That backup has an invalid task list, so it wasn’t imported.','err');return false}
  const nt=arr(d.tasks).length,iss=relIssues(d);
  const summary=`The backup has ${plural(d.projects.length,'project')}, ${plural(d.deliverables.length,'deliverable')} and ${nt?plural(nt,'task'):'no tasks'}${obj.exportedAt?`, exported ${fmt(String(obj.exportedAt).slice(0,10))}`:''}.${d.tasks==null?' It was made before tasks existed, so it loads with an empty task list.':''}${Array.isArray(d.views)?(d.views.length?` It includes ${plural(d.views.length,'saved view')} and ${plural(arr(d.favorites).length,'favorite')}.`:''):' It was made before saved views existed, so it loads with no views or favorites.'} Everything currently in this browser will be replaced.`;
  let ok;
  if(iss.length)ok=await choiceBox('This backup has broken links',`<p>${summary}</p><p style="margin-top:10px"><b>${plural(iss.length,'problem')} found:</b></p><ul class="isslist">${iss.slice(0,12).map(x=>`<li>${esc(x)}</li>`).join('')}${iss.length>12?`<li>…and ${iss.length-12} more</li>`:''}</ul><p>Import with these repairs, or cancel and fix the file first.</p>`,[{v:'yes',l:'Import with repairs',c:'danger'}]);
  else ok=await confirmBox('Replace current data?',summary+' Export a backup first if you might need it.','Replace data');
  if(!ok)return false;
  S=normalize(d);ui.panel=null;ui.panelStack=[];prefs.drafts={};prefs.activeView={};prefs.filters={q:'',pm:'',status:'',phase:'',from:'',to:''};prefs.tf=TF0();prefs.ptf=PTF0();ui.sel.clear();savePrefs();save();render();
  toast(`Backup imported${S.tasks.length?` · ${plural(S.tasks.length,'task')}`:''}`);return true;
}
function rangeText(d){return d.start?`${fmt(d.start)} → ${fmt(d.due)}`:`due ${fmt(d.due)}`}
function confirmBox(title,msg,ok='Delete'){
  return new Promise(res=>{
    if(confirmResolve){const r=confirmResolve;confirmResolve=null;r(false)}
    openModal(`<div class="m-head"><div><h2>${title}</h2></div></div><p>${msg}</p><div class="m-actions"><button class="btn ghost" data-act="cf-no">Cancel</button><button class="btn ${ok==='Delete'||ok.startsWith('Delete')||ok.startsWith('Remove')||ok.startsWith('Replace')?'danger':'primary'}" data-act="cf-yes">${ok}</button></div>`,{focus:'[data-act=cf-no]'});
    confirmResolve=res;
  });
}
function choiceBox(title,msg,buttons){
  return new Promise(res=>{
    if(confirmResolve){const r=confirmResolve;confirmResolve=null;r(false)}
    openModal(`<div class="m-head"><div><h2>${title}</h2></div></div><div class="cmsg">${msg}</div><div class="m-actions"><button class="btn ghost" data-act="cf-no">Cancel</button>${buttons.map(b=>`<button class="btn ${b.c||''}" data-act="cf-choice" data-v="${b.v}">${b.l}</button>`).join('')}</div>`,{focus:'[data-act=cf-no]'});
    confirmResolve=res;
  });
}
function setErr(form,name,msg){
  const el=form.elements[name];const box=(el&&el.closest('.fld,.fl'))?.querySelector('.err');
  if(box)box.textContent=msg||'';if(el&&el.setAttribute)el.setAttribute('aria-invalid',msg?'true':'false');
  if(msg&&el&&el.focus)el.focus();
}
function exampleTasks(st){
  const t=todayDN(),D=n=>n==null?null:dn2iso(t+n);
  const rows=[
   ['px-rmc','100% DD','Update lighting layout','pe-lc','In progress','High',6,'sv-electrical','Planned'],
   ['px-rmc','100% DD','Review circuits','pe-jo','To Do','Normal',12,'sv-electrical','Planned'],
   ['px-rmc','100% DD','Complete QA','pe-sm','To Do','Normal',22,'sv-coordination','Planned'],
   ['px-rmc',null,'Request updated architectural model','pe-sm','Waiting information','High',-2,'sv-coordination','Incoming Info','ph-dd'],
   ['px-rmc','50% DD','Resolve duct clash at level 2','pe-dr','QA','Normal',-1,'sv-mechanical','Coordination Issue'],
   ['px-rmc','Fee proposal','Issue fee proposal','pe-sm','Done','Normal',-96,'sv-other','Planned'],
   ['px-fft','50% DD','Stormwater pipe sizing','','To Do','High',3,'sv-hydraulics','Planned'],
   ['px-fft','100% DD','Update wharf sections after geotech report','pe-jo','Waiting information','Normal',null,'sv-other','Design Change'],
   ['px-fft',null,'Coordinate canopy loads with architect','pe-lc','In progress','Low',9,'sv-coordination','Planned','ph-dd'],
   ['px-jps','Sketch','Revise classroom lighting after client markups','pe-lc','In progress','Normal',5,'sv-electrical','Rework'],
   ['px-jps','Sketch','Fix switchboard schedule error','pe-dr','To Do','High',-4,'sv-electrical','Error'],
   ['px-klw',null,'Confirm land title transfer date','pe-dr','Waiting information','Low',null,'sv-other','Delay','ph-sd']];
  const out=[];
  rows.forEach((r,i)=>{
    const p=st.projects.find(x=>x.id===r[0]&&x.example);if(!p)return;let did=null;
    if(r[1]){const d=st.deliverables.find(x=>x.projectId===p.id&&x.name===r[1]);if(!d)return;did=d.id}
    const tk=newTask({projectId:p.id,deliverableId:did,name:r[2],assignedToId:st.people.some(x=>x.id===r[3])?r[3]:null,status:r[4],priority:r[5],due:D(r[6]),serviceId:st.services.some(x=>x.id===r[7])?r[7]:null,source:r[8],phaseId:r[9]&&st.phases.some(x=>x.id===r[9])?r[9]:null});
    tk.id='tx'+(i+1);if(r[4]==='Done')tk.completedAt=dn2iso(t-95)+'T09:00:00.000Z';out.push(tk);
  });
  return out;
}
function applyBulk(f,v){
  if(!v)return;const ids=[...ui.sel].filter(i=>ui.visible.includes(i));let n=0;
  ids.forEach(i=>{const t=S.tasks.find(x=>x.id===i);if(!t)return;const val=f==='assignedToId'?(v==='__none'?null:v):v;if(t[f]!==val){setTaskField(t,f,val);n++}});
  save();render();toast(n?`${plural(n,'task')} updated`:'No changes needed');
}
async function bulkDelete(){
  const ids=[...ui.sel].filter(i=>ui.visible.includes(i));if(!ids.length)return;
  if(!await confirmBox(`Delete ${plural(ids.length,'task')}?`,`The selected ${plural(ids.length,'task')} will be removed. This can't be undone.`))return;
  const s=new Set(ids);S.tasks=S.tasks.filter(t=>!s.has(t.id));ids.forEach(i=>ui.sel.delete(i));save();render();toast(`${plural(ids.length,'task')} deleted`);
}
function ppClose(pp){const sel=pp.querySelector('select');pp.querySelector('.pp-new').hidden=true;sel.hidden=false;sel.focus()}
function ppAdd(pp){
  const i=pp.querySelector('.pp-new input');const name=i.value.trim().replace(/\s+/g,' ');
  if(!name){i.setAttribute('aria-invalid','true');i.placeholder='Type a name first';i.focus();return}
  let pe=S.people.find(x=>x.name.toLowerCase()===name.toLowerCase());
  if(!pe){pe={id:uid('pe'),name,active:true,roleIds:[]};S.people.push(pe);save();toast(`${name} added to People`)}
  const sel=pp.querySelector('select');
  if(![...sel.options].some(o=>o.value===pe.id)){const o=document.createElement('option');o.value=pe.id;o.textContent=pe.name;sel.insertBefore(o,sel.querySelector('option[value="__new"]'))}
  sel.value=pe.id;sel.dataset.prev=pe.id;pp.querySelector('.pp-new').hidden=true;sel.hidden=false;sel.focus();
  sel.dispatchEvent(new Event('change',{bubbles:true}));
}
function personPicker(id,value,attrs,inheritName,cls){
  let o=inheritName!==undefined?`<option value="">Project PM${inheritName?` (${esc(inheritName)})`:''}</option>`:`<option value="">Unassigned</option>`;
  o+=S.people.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<option value="${p.id}"${p.id===value?' selected':''}>${esc(p.name)}</option>`).join('');
  o+=`<option value="__new">+ Add person…</option>`;
  return `<span class="pp"><select id="${id}" class="person-select ${cls||''}" data-prev="${esc(value||'')}" ${attrs||''}>${o}</select><span class="pp-new" hidden><input type="text" placeholder="Full name" aria-label="New person name" maxlength="60"><button type="button" class="btn sm primary" data-act="pp-add">Add</button><button type="button" class="btn sm ghost" data-act="pp-cancel">Cancel</button></span></span>`;
}
function dateField(id,val,attrs,clearable){
  return `<span class="dwrap"><span class="dfield${val?'':' is-empty'}"><span class="dtxt" aria-hidden="true">${val?fmt(val):'Add date'}</span><input type="date" id="${id}" value="${val||''}" ${attrs||''}></span>${clearable&&val?`<button type="button" class="dclr" data-act="dclear" aria-label="Clear date" title="Clear date">×</button>`:''}</span>`;
}
function pChip(s){const c={'Not started':'n','In progress':'a','On hold':'w','Completed':'o'}[s]||'n';return `<span class="chip c-${c}">${esc(s)}</span>`}
function personUse(u){const a=[];if(u.pm)a.push(`PM on ${u.pm}`);if(u.own)a.push(`owns ${plural(u.own,'deliverable')}`);if(u.tk)a.push(plural(u.tk,'task'));return a.length?a.join(' · '):'Not assigned'}
function delivOpts(pid,sel){return sortDelivs(delivsOf(pid)).map(d=>`<option value="${d.id}"${d.id===sel?' selected':''}>${esc(d.name)}${d.status==='Delivered'?' (delivered)':''}</option>`).join('')}
function filteredTasks(o={}){
  const f=prefs.tf,q=f.q.trim().toLowerCase(),t=todayDN(),wk0=t-dowMon(t),wk1=wk0+6;
  const from=f.from?iso2dn(f.from):null,to=f.to?iso2dn(f.to):null;
  return S.tasks.filter(tk=>{
    const p=project(tk.projectId);if(!p)return false;
    if(p.archived&&!f.archived)return false;
    if(q&&!(tk.name+' '+p.name+' '+p.code).toLowerCase().includes(q))return false;
    if(f.project&&tk.projectId!==f.project)return false;
    if(f.pm&&p.pmId!==f.pm)return false;
    if(!o.ignoreAssignee&&f.assignee&&(f.assignee==='__none'?tk.assignedToId:tk.assignedToId!==f.assignee))return false;
    if(f.status){if(tk.status!==f.status)return false}else if(!f.showDone&&tk.status==='Done')return false;
    if(f.priority&&tk.priority!==f.priority)return false;
    if(f.phase&&taskPhaseId(tk)!==f.phase)return false;
    if(f.service&&tk.serviceId!==f.service)return false;
    if(f.source&&tk.source!==f.source)return false;
    const x=tk.due?iso2dn(tk.due):null;
    if(from!=null||to!=null){if(x==null)return false;if(from!=null&&x<from)return false;if(to!=null&&x>to)return false}
    if(f.qOver&&!isTaskOverdue(tk))return false;
    if(f.qWait&&tk.status!=='Waiting information')return false;
    if(f.qWeek&&(x==null||tk.status==='Done'||x<wk0||x>wk1))return false;
    if(f.qUnas&&tk.assignedToId)return false;
    if(f.qNoDue&&x!=null)return false;
    return true});
}
function tfCount(){const f=prefs.tf;return [f.q.trim(),f.project,f.pm,f.assignee,f.status,f.priority,f.phase,f.service,f.source,f.from||f.to,f.qOver,f.qWait,f.qWeek,f.qUnas,f.qNoDue,f.showDone,f.archived].filter(Boolean).length}
function openWarnText(d,status){const open=delivTasks(d.id).filter(taskOpen).length;return status==='Delivered'&&open?`${plural(open,'linked task')} still open. Marking the deliverable Delivered doesn’t close them.`:''}
function taskCountCell(pid){const ts=tasksOf(pid).filter(taskOpen),o=ts.filter(isTaskOverdue).length;return ts.length?`<button class="linkbtn" data-act="project-tasks" data-id="${pid}" title="Open this project’s tasks">${ts.length}</button>${o?` <span class="chip c-d">! ${o}</span>`:''}`:'<span class="muted">0</span>'}
const LOGO_LIGHT='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAiTUlEQVR42u19e5AlV3nf7zunu+8daZEWBYFkhINNyoCEeImVgCTE5RBhHGRiqFlSGGMeQY4Q0s7srqxAoO5eLJDQah4rITlskGIoU4QdCgzEgTIPobhiLYUohwADDhZl8ZCCETHosXNvd5/zyx/9Oud0z+5Iu8CM1F/V7N6507f73PN95zvf9/seB+ipp5566qmnnnrqqaeeeuqpp5566qmnnnrqqaeeeuqpp5566qmnnnrqqaeeeuqpp5566mnLkzxqvudoJI8aro7H9tEtAKORAqCwukqsrJhH8eLmo0cASMG+fRrjcd76265d2zEYbBtk2XAKAFMAWhOYAlEkADAo3wYA5JqDyAimwFRrQufFRJpI6tdRJJhOi/uIKKC8Z+5cW95xAGA6GADGCLRm/X+eE5GRQfUcl4yR+jnlmKDz4rNRJMg1B5hiCmCgNaekhYgaYIjp8jXf2agQyCNC0g8dUti5s17p8ZVXPstk2YtIvkDIs6HkDJDbAMQgASm/NgERAcWZB5KAQEAhUFxLEkDB6OJ1dS3K96X4CAgIyzkv7ikCIUERCCAsPi/lGAhrASXFR6p7iwCEQESgANjyOWzu2owVEBGCIEFARwrGfM6m6atw440P1s95RArA7KyuVfxll52uhvGrYfEaCM5DnAhoQWsLRpH1NEj4rQsme4IRzhnDX6S5TghCicMaQSAk7SkvP0+wvrrhv3iPaV4ISBaS5j6uuoYESSMzMxpH1l5jl5c/hNEo6tSKJUVblvmHDmns3Glw8cUnRdu376I1l1HrMyEWMDmRTTNAIIQCKRDxJ7SeN0IYcrbNdQmvKBcyROr16AkPfZ4XegWAqhhV/C7SMK+5uBQsd6G7QimFnvEGVY1NKQMSiKKTNjKN0ZZU+aORYOdOo+fmfoOROsBIPYNpDqRpVuzHokhEUk6eeNwUj8fNJFeT2jCnW09Kx5vNvVn9K1IyrmBkrdXpCEOlebztutJE5b2qbap8p6VQWO0N9Rsaxmib53cBAFZX+UgSgIL547FVu3e/jQpXQUQ4nWYANEQiBNu5AKCvdb3V463EDWyS0rUxOBqkzVg49kaxkptxMNjaG4EMn1UpfKkG72whlTaS4lfFNJsC+FsAwNlnP2IEoGa+3r37IIfJmzCZmnKJROEmLd6CF3+ipdHl0mEni7cZiK/ShZWR1tom2CEgjVnBWhKlFJTWNlBLRzne4FGVgDTblkAczQOAiCKFaXYntp/63RITOKoAqC3EfI3x2Mre3bdwZvAmTCZp+f1Vp40rvqHmMcfT8RJo8UIqpNv8C96SdbQDHUmTYEhsX09He5Sai669SOeWnpZwTUgAIpZRBAi+iPE4x2gUHcsN3BoCUDA/l91z18hg8HpM1lKIxKwXOsNN0WcUfc+stsqatRkwl76BxdASZPCH8j6FFV4PwVv9LYUujb1XXkFXKwSPlw6vpLi2vHuhRhSyDFTqwxvZ/7eGG1i6enp+/pWcGXwUaZqBjEJ+ux6cHPPrBia6OP+XgkFPBuituk4j0DX8RZrxhPepDDpWYtGo+8ZDLN09KdlL31MlO+0RgyjWzNKv8JTtF2wUElabfOUrnH02cfnlT6DC+5Blthhzs0bCRS71xh7uBWivWtdlc7cEOqtcOuz9QAbqZ3M94CDcXkLIQGpvssIAxDVOxDdOpBsJJZUSKlyN8djinHM2tLg3twCsrgrGYytK/RGGw38E0jRjbixqCfjn7QKemyU1E+AKigSSFGgMevu4tNRNDdw4t3MZWyl48SRIamFjtZeL+HuAFGCglOMVF3eohiAAaHPESYzJ5PNYOPAxjEYeMro1BaBC+fbufaZo9XpMpwZk5HpeRIcmp2stV1qdJUrbtTKdhWIdA01JNyYkDlbTARaJBCggHYGkp6o8gZPKnQvNfhc5FEewapgZlkopGvMALS95qNv6pjcCxWS7kcQRSbsO64NVz/UNnFIQSPrqtQP69RjbAafXq56Bid4aBX2tIMFYPAhIHN9+nb3EwQ7Kh1voSDM3b8D1138bs7PqkRAOLuZkfv40RfNtRNFjYS2rWScDyJ2+F+cudbqudetLiw/VSts+XBfzCawQugCPCLptRvEZiPYO1GAQHWAF6RqAFiKgjrSsrc3bG25YPhbuv3U0wGikAUBZ+xIMh6eB1kApT1gpIR7qagbfSqNjXUvtja/jw4fxIB5FE9cSJ11eefFgaTlvASbhKiAHemLbonTMgxxaa2qtZZJd+nCZv3kF4JxziunQ6iWiFCGKLm/FhVwRuPgBSCPKMaTER+j8GJDDVseNW8fkbv1NKsRRXBXOTuNSwtvU6G4Y7/ViQxTQALRIBjHI76vp2m/Z65duerjM39w4wGik1P0//arE0TNorAGpXKtepIH66ETPKIEh5mLzDPQt2AoOtXBdtvW0hwuE0TwJn9uhkRwBcb9HIMXVhyxESMtYkhhIMyvEB810+lbcdNP/PR7mb85YwGhUGDH33nsGBvGTaWyR7VNOUsXkFv4u0tgGhB/hYc01U/OuYliVKyCqAYJcVIYhI6X09+m/X99T/M+HcYQWgoFg66oGTg2lgChWEIFMJg8yzT+hRS3niwtfrj2l42D+5g4GDQZPALgN1tpimVSrlbWqRbDtiwRi0fiBBiIRkkSBFjC28aeNbea8EgJLZ0VvVEk6KiMM8Xbdo9ZKBJSqNVQd6DHGIDd3g/w6lPoLmww+iWuu+U5eMf7QIQuR48533HwCsLoqABCJPMYqBRjDxhELmC+utdwFBROwMEiSCNPp33My/a8ivF0MH4SihmlULJQlrNKIAOQAjAG0BhQJawVUhAgNKQCUBgBrCa0Ll6u6nhREYkArsJXhalTxeSuwUhi0igIDQAMwUNCwsEJrLbXW9+ciP4RS38N1Cw962MjZZxPjsdm4YG5VDWBTgSTd64zhtqkcZJCu5WQRJxHT7OMczlyKd7/7Hp6g4f0sU43zcEssvqDFeHzCH7tpBYBWCSIfBxcPa4UfxHElggBpDeIkQprdysXFVwIgRqMI55xDrKwAs7PFPVZWXPSxee29D2AF/u8I3tsQuul8pnrtPNK7X7HSWYI69mc1z5tWACRRJGEbBMSz+NC9QVeGmyUsleT5xGpzSc1812Ba6eDeyjocXTnG7xullY7XK7/Yed60UDCNRBJFCtYqEoqkgkChSPJUhcXGQs0TOcgcpIW1BGkkSRSN/Qz2H/ibE2EtP1LpF6sBSMHOnQqzs8A3vlEs33vuEVx8sTJ5/m0FfhtK/YpYZgCKnHyhAAogFUQ0tNYQpSEEcgNkmYVIBhElwO0EBGefLR176sM1Ulmr5w1U3vQCEDJ8ZUXhG98QjMd5meFo1lG937XAr2E0OgWAxZEjgpNOYvm/YDIRGDODiT1DqexpBP6ZCF8Erc9FpE/CYACk00kLvj+Re+rsrMbsLLBzp92qwvDzQQJnZ3W5x/pW7N69Z0TkP6bIWTTmiRCeSnIbyKTc4nMAVomIrSyC0hIUHd8HxbttzjsxHH4LV1/9QwDAlVf+ssqy10PL8y3Tt+C6G+6s6gIAMJ6ff5ZRfDYya8r3CUW2tIIIYUUVOHL5bCATre81wPdA3oWlpbX6+qJOYcsJgvzMGe8yfc+ex2uRfw6Rf0naC2DNU0SpU4tERjfRgv7vpUcXZHqW7qIFsoyA3EXI/1QiHzdPetJ/w65d01rlr64KVlYM5uf/iVL834iTGUcrNZNRoXpKFaVcdHL0bWOPIs9zKPmeiLqdgk9Ygz/HQumvh9/5USkA/iSI3rPntyzwarH2QiTJ4xApwORAbkBrLQArSjH081v5fXTi54XPX/0aQWtBJUjT9Cei9J+JtTflCyVsOhpFOHLkV5TJvgWBKZ+iSiSODSTseBcFREwf0mUB01bPI4AsvxNK/7HN85uwtLSGQ7MaO7eGEMgJv9/srMLKisFopNSRI68CzRy0Ph8iYJoVoUylWFj0FJap83QjcPTrJP3F6hZf1FB9ifZXVyCSOAZzY0B8mCL7cN11dwKAmt/1WsTRB2CsASgQJe2EEA9qdKqL3Dw9KWyJQkvESBIgz78uuZ0zi4ufL2Mam95Q1Cd01a+uWqyuUu/d+2LJ0j9FpHYBeCLzPBdrrQgAJQqAKuNg0plEEbChei1VpK+SClXlyxURYgJKRJSIkMbksEZJkjxLrP19+acvvI9/dfuXefhLX5Xzn/9dRPp3agZWgQEvJKxqIRMnjdsZWRk8gIKIhTEGSp0JkdfKC15gePXVt2E0UrjttkeBBqhAll27tutB/C4Ab6YAzLIMECWq0O9+EgSdtKpyZTsROQYpfBLU53lxgWp78CqvPWQ1RpyAk+kHeMopF2M8TtX8/BsRR++HyQ0IoZKy6iqo3q1VlANFo0n8qmOUxccKgRrOaEmn/9nsX7i43A43rXGoTxTzo8sv34Ek/nPE8UuRZqaI4qlIqqUt3t5dzrE4+bF+OoSL9rYFQRAUyte1/tJOCVcgydxkmBmep448+HSe+8w/44033iEX7PgedPRvAJpaBQSwsl+2JXDikj7zq7YCIoDJMwyH52PHjjPx/ps/hdEowm232UeeAJTMV/OXv4Zx9DGKOhN5lkGgpeya4WSvNgyUhuXS7Op+CXaYfQuvbM5XC07enys6dBN8RDRyk8lgcC60eirOetInefMtd8gFO+5GFL3c2c9Du9OpymlSj5tizUr+6nx+AaCRZZkMhxfIjvPXeM01f1lukXzkCEDN/PnLEScHQUZCa0Qk8vLYIa2UZnpKXKp1WjNNwiYLdSJIIUh+0k2H7VApHTdFnOX3NXkmw+Ez1cknP5VnnfVx3nzLHbLj/HsQx79dwMpsOMuwJMvtLAKvXqhOCW+EU8EYA61frM+/4DP25pu/vxmFQB/nyt+DwWAJeZ6VX1q3rQu2DCjxqniwTgl2yTQ25qI4WZESVPYKnF4NXqjYL/QUiKYxOYbJM7Ht5KfgrCd9grfccofs2PFDiaOLYEuAqJUG6mcftco+W11HylFEUURrnscLX3IzTj+duO22LS4AFfPf8pbXYWZ4E/IsI0uVL+tVUsAtYPSZHMhLmBgpHlcdTkNq9SwhE0QcHKGpp3LsDMU8z2QweA62bftVXHjhJ/ie93xZzr/gR4iji8AydazUBK6dUjG/6fgh7TzA5msWWmA480Q5sva3vPrqr242e+CheQElwBPt2vUiG+vPsehkpSRM2UaY396ZW+nU30lzZTCiVp+cyv9306YrSz0wAFnbGIFSaAaQYTBMZJp+0CwsvA4A1e65S5EM3ossy0Grwj2mtk+8lDG3nr9VfmQQRRpp+nX7mFOfi/E+E1QR/kJJPYSVr7CyYjE3d6bV6hDAWEpqNc6qWqMwSNaqSrRCkahr+Nl2ljoMPjf/vq63qBNBENTbS7uuq9mOYqTTDDOD1+o987cAELu4fCOm6WWIowiirDsoetUhPnQdarj6OkIjzy2i6Nzo/vufDwjr2MiWEoAiV48KvAVx9ARYFv14XMY4iFo9/VWHNfiGmbuRVzn1Alm/JUs912FNACHBPl/15qltCDglXO3OTxEnkwwzM6/TV+x5HwDYpaX3Ik3nEMcRpU5KcbRZuzRNwkJCP+nXQkcwsC8DAC88vSVsgEOHNMZjo3bvugTDmV1lM6aoYoY4lr0gTNSUxqpnU0BRoXriWm/iQX7+Eq+rbav9n769IA0jXF+92sPhGp2ttG4omDzHcLhD7XjeWbz98Kd4++EvyfN23CdJ8lJYaxqTRJymTfDtE6c2wG3qUIQUlIKxMQ4ffv9mMgT1hlT/pZcS9977SxLrj8KaAQkl0ig8Xx1LqxJSJMAApN2cx2VYW83S88Er96zDbXeAJKlBmqC429NSzppWkuc5BsMdeN6Os3D48Kd4+PBhOf/8BzBIfrPwDiBu2VAzXn/rogd6OeartSfjhS+8GbfffgSkYDzeAlvA6qpAhJJE70aSnAZbxmXpM9mfA6nr5kV1+Hlu7jxd311849DLsQ/bsTRbAmpN1Kw+hgalhOrb9yrK50dIp5nMDP6d3jNfbQcLSPPdiJMIAtvZcTLcEdxikVL90RgC3A7yTADAvn2bYhtQG7D6LXbvfo5o9XtIMwMRLe4ES+D91F1VpaO/njSFN+Em71bqoPXSr5tvQb5tnoYIQDPGQjO0W8lIVV0UcTrNOBherHfP/zEA2IWFJaTTvYjjqEQM6Rah+ALXeDYBzmFFRwKlHuvYVFvCCKS2Zi+SgYKIZRm6rQ0yusi4rxFaTO7S/kVY1QBlYqcgLzOBcikCOcUPndflj0j1I6bqllSXAHoo0ToNhOp+O+L1jRIgYjrNOBz+e5mff28hBEsLmKRXIKqEoFRDXqu3oArIBb9EWPQE5mAzAUHqGG6fwdzcr1LrVyBNCVK7dppj5jRZ215fPEdN+12UKnYYiNJIkghJEhc/gxiDQYzhsPg/qV4n5c/Q+VtS/B9HUZEpTCMInX3BOrtBGfX1I5K1hJaaQGYGl8r8/PUAYJeXr8M0vRJxEoHWgpZ1S7eWsdM2TEgW1USbiKJjCIfVWr+RSTREmmZHu14cptfNWavOmC00hxZaaehIIUvv4iT/EiB3lwokApFDiYW1ACUqO2YbCFRpgtuyiE5BJIbl00TkX2CQREgzI2TgUzqaoCPRxMUMXJxCIBGm00wGyWWY3wUuHbjcLi9fq+bmgCR+D7M0FylyG8L7d81OgUGqTSUActS/jUaxuu+nq9DqKYWaLnPxW/u1eA2RXT/Z7XxdXmkQxxGM/T4U/qMdnvwxjMcPHPc32bv3DKF9p8Txm5Bntn64BxwJOpr+eaqBjlpnhVuQOZIk5jRd4tLSbgBQ87uuwGBwLfI8L1PUW/tIDXwUCtBSKU1jL8Ti4mc3S+7g0TQA8Q//cD6S6ClFtotWRV/0KupFz532NGBXZKSoxDVI4gjGfsXm5uVYWvpBHV+45x7Baadtk+nkOlHq2YBtsoCp3NbZqojaCQGqsqr3xyA/Zb+xepk69+zPUqmPgCSsLRzWen9yszr8fgEFs+mgkg40LRIhSzMMknkpNMFuu3Rgv5rfBQxnrkU6zUDq5ou7N/Y9HW6yLeCoRqAo9ZuIY0ApW698cl0d0kZxPejVIo4UrP2e5ZGXYWnpB7j44ri+w8GDmcrTV8sp294AwXMRx+dhkJyHJHkukug8xNFzEUfPRRI/u3gvPg9J/BzE0XOQ6BdjmBxQ5z7j/5icfy0mf3khsGJh2WQKsoFt2dXEA1hfU9RCMJiXXbv2Fy7igf2YrL0DcRIDYmA79P96zZ62hACI/XVY20ZkvS6XErhfpTvl1sqzgcPE4g9wXdnZ4uDBzJsia88osok4YW4M8twgNwbGlj/G0BgDYwysqd9DbnJMJlMo+WWl8Fdm26mfRp6+DnEcQcQUw5FWU0bPM3H68InXZcRDNyJkWSYnz+yV3XPXlkJwFbL0HYijGKABSYYti9w4RBSprSEAe/Y8HqJ+DcbU163j2bV7IoQvi0pdzTT7tFlY+PS6bU2KhgcaIlqIIuGy+h9UZfC1ea8wClX5mQR5PsVgeLp64KeX2YXlD2CSvg1xHMOt5vYSB9pfqNU32AlulSIfMU0zGQ6vkLlSCBaWrkI6fTuSJIbACEDpXPHcOhogsvbpEHkcirx98UIuDL05oqstj9MQWUALBewHIFUTqBYZ+svTQ/vQ3aY32LOKFaieitFI2aWlqzmd7kcSxyCztrx1sYTwvVa2mrkIGSFNMzlpeIXMzV0DAHbxwLswzUaI47ioO1iX7JYQAKvUU6G1FAOWdU/QYAgHtq8zEscKaX6HWVz8YnXax7qjkfaRDHVQZ72qcH/fFpAxxmOL0Sjh4vIfcm1yEMNBgqr3glN5JB2wYyO7DLY2J57BUhOcNHOl7Jm/uoSN38lJ+s7SJsjD6SGw6XCAdQWAxjzZw3iDnD6yDXy1T8kozSwdiYhcWxaDrr/tMOwAgeA4D7e/LtoNnZr7FAO55x5idlZz6cAfcG3toxgkMci8Q1V5OQSUtqQz7NtWnP0SMZ1mMhz+B9kz/y4A4PLyiJO1qwqtY/OOhn9bxAYQPKFId2ofqCC1oQSs22at+EyGwSDG2uRzZmHho2W1zPp1+g7CDnGzfKt2yo69zkDQ6GXsF2r2zDOLUu7RSPExd/8uJumtklRCQPekLR8vgoty+plEdCvECtdRczrNJEneJvPz7yyE4Pp3cDJ9F5IkAZnD0ji5hltEABRO9iao66g1x7Imwi65zDBIEkzSu2ya/v6GmhppsvN8jdAyY4DuuW3aitOfmk9UfXPHK6nNzSuYTr+GKIphaVzrlU6/3yClpfEIwuKhMuQphGaaZjKI31ELwdLy2znNrsVwmECrCINBIsZaWPttAMc8y+cXDwQRSXV2icg6lmyQZFc2ybSgBYYzCdL0m9aY38GNN95d9/87atipOlfRX92djaHob0sNfNMh1+OxxeysxoEDP7FvfvNFakZ9EVo/uajyVVq8vczJGZAQE2jgXtYZxywOniQ0syyT4eAd2LNnO629kktLV8r85V+Dii4DTQxgAcvL3ymPcrEnLDWsyTCyD6VR9LGQwPuLwxCZ+0Gc4NiKAhqsVm6MKFagBbN0hWuTS3DjjT/eEPMrxW1t2fVFWjCyG82TIBWtyiBmUdPXXl0rKwazsxo33XSX3XPZv1Y2uQ1aPw7Wmvro1w6rv9OdCxpHluHvoko5S3NJksskzX4dV1yxbCeTD+GGxT8NBPJn166m6SHI4xIAbfF+Wv4uhoMhs7zogRemWFfJGFoXa2+aZjD5rUK7ZK9b+kwdVdyoVLoHPEqzCjtP4nBcRQnyBUl2r6yiajnCeLyq5ucvspF8DkpOQgE6q9o5qHeadk1D3dLfsRZ9H4ka6TSn1ueKkptVHC1gz/wqID+hNZHAae4oYuHWL8Gy6QRflp6o6u0SXyMESlyDLCXtDwTqyzbKPodrb/g+RDbcp2BdAciXl/9S7979EgKXgzgNWaYgCiUwBBaDsACO2Dz/voi+w+b5F3HgwDcdxvMhqSSlAKXakLoL1DAoJPMSSuTYrnZ5mlY+Hh/Wc5e9AsngUwQ1rKW4mz1sR51hUDu6Tjt5EdFirYE1FoLtiKIXFi5nhK5TjSQIpjR5Fo6zLf75NF5+DIvFqXL8hPPzHyb5R1hevmcjQhAdbTUakc8D+PyGFm/1ourI8bCaGlr/lCXnWBR/h+6qMnDXoTq60JVCYMbjv1Bzc7+HQfwRWJuXwSVxhcnLcWBzXl/YVr59uAyqTmYWxti2z9y4zZTguJiu42e7wKpGglgCVNtlMLhE8vy3ZW7utWZ5+QvHEoLoKIGAJn/90IpddzRFbpt6uEZIawug7ezR7+I33hGtAZP8JXVsIbDj8SG1Z2474uR9RTEIVb0B1dxVgd1bhA/dMvHw9LJmvGWxqHscLEIvBl6qYSX1FHZEVtvBRqd8ziJLcyr1RCTRf9fz8y81S0u3Hk0Ijt4lrPqQHA1/BU8cvKka28LJ7Q690DBqJz58hzKAhYcgBAfV7l2nYzC8qkh8YdQ+Y7CpcGarVggeqkjvJDK/gFGcY+lQR6WdFvju73ROjqR0xxP8QzAFgliszan1gIIP4/LLn4XHPvZHDysa+HMnoeMG+uG0sHdDZw1Zoxc3LpCVECweeBen06sxGMYVZNw6jazzNFLpjiuJn6Xc8C44PtY55tY9eLKBv5wMaPjJJu3wey2MGsakmBk+QSL19qNp5c3XKVRcBL6uz2xvn1WuWYeh9pBpPDYYjSIuLr+Nk8l/wnAYAyVkLC66LAEaxKBjPdvSQrdAhVgvUTVMnveOGGBoX4h/tFy1DQTaXdKUoPxb7Nnz+C2iAYRQTpGxknVhfl8LBEJQZBo/JOsD47HB7Kzm4tIlMp18RGZmYgAZLNF19KC7+sWpg/DwAycpgCGDGJxF4QKsgbvrH40gfhiu1TC7NomF1lqJ9eOUtRduFQ2gvJy66hAFJxNJguPh4Rlh9ep6ON+LOHTIYjRS5uRTXsPJ9JNVBFHclRieDONuC0Rnv4M6MTbYJ7zgZtdhp1W4Ijiuhp29x3xJKdFTlvvqs7eGANiuGWFnKJr09/0aLmZYO/4QNVC5Jdgf3fsqTKe3YjiIQZvBhYcZOP7uEWMMGRKcT+jmNqxTWVQJeitzKdjtGRZOOeMQNxFRqdO3hgDULbnas8IAEq6cKr+/Yz2paw97DEUegeADH5jY+x54GaaT2zAYJHVCSSu66y99toJWnSlSwVeUoAy+nZMoTj2iVOYPwmOm2BS6+MtmbavYAOKd10PfPxaGc+cWe7rHvuLvjmschRAoHDx4xKr7LkKafhYzwyahpOsUSZddR8lcoqff2R1g8+KqdGtim2xs52Fcd8mUlxlz51axAcSHdhngHlxnbsuVZ6mZZbBQtwPAcTVkqoRg/y332zS/CNPpx1AYhnm7jek6x9J3vZT1bNeO4+O8Egyiu1+VdDymdi008txYkVu3iA1gO3PO3ZC/tLp1sMriNUhigcm/hm3b/rpsTW9OiCa44YapvW7xlZxMljEYxEW3UxqEvQ26HDkJs+l97rMFeUp3mMOHvULRb4VOQBrEiQC8HUtLX9kaAqCq1q0dVt96Z7s2DQUJpUUo12I8zrFv34mJtY/HFqRgNFLcvzCPtekbIfo+JIOoTC+z6AKLnDp1CSqTPDsQHZYe6SWl1mmI4ldhM7zGlavSQBKo0dFCw5vMCAxKa1u2jJMe5i02m2E4iLk2+YJdXPzQMVPPHo53MB4Ts7PaLi7eEuXmAuT55wttoDRoDQgThAY6dmQH4urMpGP3mcGuXUnf25RWgxwUR+jMnBRzOtlvFha+cLTEk02mAZT1Us3CYiS3mUPjD2aMk4TT7C4Crz1R5+l14gQrKwaHDul0cfFb9trrXowsfQOM+RtJBhHiKCrnMy+qlGnd0UsFaLA+BtxvhFCeay+NqUMBKCIsQUSKlD+glyBZ6gJDMhdRmoNBwgeP3Mjl6//Q6VW8JWIBGiyqa4IlQccGLIJPghwEMTNMkOffZJr+Kywt/QCjkRxXRPJYtHOnKc8dEnvtwn+xhs+hyV+P3PwPATJJBjGSQQQdaShVFLDYKsIpTbELy7mvop9keRhWVfBSF70U1wqrs44U4XweUBClECeRDAYxgB/IdPImLi29pe7sdpTA8uY4Nq4sFFGU/0WlNKzVxZkCZfV+mBMWRUAUaaxNcq5NDtLYt+L663/ykLKPjtcuAFAcDLG0ZoE/AfAnyVt3Py1Pp78h1r6IxNNBngFyG8AEsAIo8YAqEcDaqgrVNr5urQEV3FhzudiL5PryQtKIUj9mblZF+HFr+GEsLf+/jc7F5jk9vEwkkbN+ab8o/UZYM0R1DkD5VQvNryYQ+TtCPhtZ+8Fsaemr9ed/HszvmsNDh1TneUG7dm0HeQpEZhJjBAmAFEi1JgAk2kiKBAlSwOj6sykAGCNIkvKXtPiobq5B8VoNyHx6yil/j/H4vvpvD6H0fHMeH//mN5+BOD4VZHUur0BrIooEWj+A/fvvqSd7M/Xjr46kW13lz732v3r2vn1mowmhm1MANrqSq9TqX8yq3/j8jkY/+zk+jqNpNqcGIGXdNmr79rFJGe6pp5566qmnnnrqqaeeeuqpp5566qmnnnrqqaeeeuqpp5566qmnnnrqqaeeeuqpp5566qmnnnp6tNP/B0+1n/sXUGuCAAAAAElFTkSuQmCC';
const LOGO_DARK='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAOcElEQVR42u2de6wcVR3HPzO794KIUhAsRIP4CA8DAhoRyYgTRBgRJIIR5VFetlgqyLtaaTDQWmwhFMOjFKiUQIpIUFFkAi0ddLQqEMUSwNQSy1MRtPLq4+7O+Mf5nd7T6e7efczeztx7vslmk93ZnZnz+57f6/x+Z8DCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCovRwxsNN+nHojJd7BYi8IBnXrPbj0PXjsOrHYWUcj4EzrjSA3HAl8oJag+8mANsD2xofpy3GIDU+TzPHZn+XAm6TYxuNd2q8Z8/TSDbZ63Ay16G/S/R1RF7wrB6TyAvSMU0AEbwbeUHd+Gx/4FDg08BHgV2FAANtjEPa5DMt6LQJWZwOCUCT/zKPdVp8Z35mntcFlgInAG8JIZqSoFpy4VdE8HU/DncBTgROBj4xyuROCzSZ6sBRwLGRF9zpx2EVqI05Amjh+3G4HfBt4BxgN0MgQ8aMcEaJBEUhAMB27RxcLaHgHcAR4R8GXAvsK18PicDdsmu3HlCR15p2iOmWVPiJH4czxNbtK4JPROgu4xfaT9kA/L0dAlRLKvyFwGRD3VWxMAmwGnhuzGgAI8RL/DhcJMLfKLbdtXLfBJ0AiiIvqPlxWB0pDCzLzKnIDV0JnC7CH7Dybjqhl7TrmDolmP3a2z8euEfsvVX5jb3/CvA48CmJ/5N2GVNU4btA6sfhROAmjGyXRdNcxBwRvNOJyigqHLmZK4D3CMstAbZETUzissgL7vXjcLPMaClNgKH6PyZqzTp8rR2/dcDHJfxz2l0RLMOAXiA2P7Gybqj2E7H9Z0ResAq1LtL2WDkFnf1O5AWpH4c7AauAHSlWvr1IM78CnB95wXwJ+2rdhA2FC/vk/UhgJ7H9Vvib23yd8p3WrfCLnAdIDQKkFGehpQjq3hGH7wVgSuQFD3Qr/KI7gS7wBCrXPx69/9RQ9SnDia8EuB34buQF/+xF+IXUABLCJKgijj1yJGpaIlPiGGZQE/8t4BfA/MgLHjUipVovJypyRm0iqoonyUFodcq3UlgHXgKeBB4E7jNKvSpA0m6sXzYCaGG/y5i5Tg7CfwW4C1ghs6mSUbGp8VlWc2Rr+NyMXc5ev9Y0jjGL0ybf6e/N63gD+BfwfOQFb5m5ESDNQ/Bl0AB5qGpdI/Az8ZZfLpsjIL6Qm9eMH08E0DN/OXC85BWqJYooUpntCX1MglULPgDJCGGg0+K3LrAemKqF36vDNBZRLfi1uRlPuBlJEuM4bWcHgDDygr/l4S1bAvTHvpkO1aZGCLF7q+T1QYaLPdOMY1UxXqbd18evyLaFGTa1J9Us6jm1BOhO4E7kBTUZwGaOzXPAnn4cvtsIBc0mDAd4h+QL9gY8VDPIfgyXRK8X9b/p/HnaVKP1LCkrGaqjJPgKgG7iMD7fFfgA8H7gfcAOEvsPyiG1jPBNTfG6xMmrgeWRF9wl/7k7qmzsYOB+7RAaC0z7AwcY4ZjZ9dPIjzDPPQS8CjwPrIm8YF3mHktHBKffgs+0bL0X+AzwOVTZ0odF6Hk4jGuA30nI96vICzYYKl/3EXwE+Ktojl5QExKsQGXn7tfxevaexyUBzEEQtX8Uqm3rCGDnBrF60mV4pk1CNXMva4GfAzcYadOq+BPPyOzPNnU2G5dG31Uyx6wGbpTzrSsTCZycBb+pUVNm3gnAecBBmdljqte88vxmuFg1cgFLgO9HXrBarnESsJjGGblOk0zal9ALNU8C50VesEzXMxbdJDh9mvWHo+r4DjaEboZpo5FD0FWyLvA/YEbkBTfI9Z0OLMqBBFkyaCLMjLxgVhlI4OQk/KrU7U8AZgNnG05Tr2FXr6gZglmMWkPf6MfhmcAtOZIANq/SuTnygilFdw7dHIX/SXGKzpZBrVGMFThdT7gROBW404/DgcgLbgXOFGF164M0Gk9HzjXZj8MFohULu1OJm5PwTwYekXh8yEjSFEnTDYhgvgLc4cfhYOQFi4ApQpK8Ko/Mc53lx+ElMkaFJIGTg/DPRbVom3a3yBiSPMPdwInisE5BNZ7kaQ7MEq5DIi/4UxGjA7dH4V8owtft2WXYlGlArverwGIRykJgas7mwDH8gQVFXYl0exD+acBVMpgVylVtUxUVfRJwm5ShLQCmGT5DHsKqiC90IPB16W4u1AKc06HwdbfOoajNGZxRDO36aQ5uB06TVPE04DoRXB73ps3ik6jOnXqRIgK3A+G7QOLH4W5iPwdytJdb2xxMAhbJesH1qP2G8tIE2qzsBxwsJKuUjgCofHoqCZSJhrdfdlTlXk4TR5DIC65DZTDzIoHODxydZ/5l1AhgqP6pQMDY69HXJJjsx+HNQoJr2bwvMc1hnH3DLJTDB9DpTNQWbCuBCUVjcY7QWcNbIi+YLPd/oTi7vfgEeu3jv8CekRe82s4unkXRAPpCf4Dq00sYu316WhN8w49DbQ6uzkET6JqCCQzvZViIMXRHUv3i+B0InFKSRE9eJJjix+GNQoJrgIt6JIGeODuWhgBy86ncvEt/ypMThtcOun3Vc06yaBJ804/D6wxNcHEPJNDHb1OKRJDeZsSPww8Bx9G8c6ZbmKnjqtjebl960aneBxJM8+PwR0KCq4DpXZKg2QbRW13dtSJHglox2zZnz1+njV1UKdcfUfV9+ppqhrYxizu0E5YYjtUAahHqs3Jsnvl8TYJz/Dgk8oJzIy+YK0WmP+zSMSwNAep+HA6iqno6zRmMlBmrovrbvwfcG3nBm73+qRSYXo7aRFITJG8S1CIvuEBIkAJzuyCBWwoCSMbqIFThZl79+Vr4j6O2M39RhKdr+raXkOsAtnxIg5PRTGZN32vAL1EZvIeAn7DlAxnyIMH5ogkuiLxgnmiCuQyvhzhjSQMgSR+tsnslgP6P54GjZXODAZlBRF4w5MfhicAZXf7/4cCFqIrjY4H7yC+fnyVBPfKCi4UE26DK3zohQfGdwEzmysnxfGcZO1sMZZIhu4qWWC/v7b5qqB2ydwd+DzyASu1Wc44QNAku8uNwrhB3FjBTfJF2zuWWggBSw79nThetvf0HRtjTRh+nHcR2XxXUqt4GYBfgnMgLFgMzDMHkHR1cnCHBpR2QoBQaYB9UDX8emT/9+3lSOt5pt28n95MCe0kYOweYx/CqXz9IcKWQYDZwWRuES8pCgL2MkKvX2e8CjwER0qXTx3tygAEpvhiMvOASYKFoiFofSDDdj8M5QoLLJRLRvk1adCewFQH2yDHh4wBzxd67bWiKPM4JaqPpSuQFZ6F2Gh/oEwm+48fhbCHBZcCsJiQY6f4LRYCJOfz/kAzEUuAeUcu1USBAYgx4KiuaJ6F2C8mbBBW5zxl+HF4uJJiJ6o/QWqduJKhKQ4B35iD8Qcn0nTrKWbLUyGck8r4RldJembNj6BgkmGmQ4FLJEQyKphgUYq4qkilolQcYpLsFj8T4/dPAlyMveMnY/2/UkyTiD1QiL1jrx+Ex4ovswfCWq3mTYAIwPfKC6X4crpQE1QBwdeQFz0riK8mxNExrzqTT5wa3IsAb8se1DmbcgKFVforan+e1NoWfJ9IGJKgLCdb4cfhFVCPLzuSX5dRdyjURuO/H4XzgzsgL7shcS9+2q+m0Fa0VAW4Ru7lth2p/OXBN5AWhXFAnws/LB6g00QR1yUE8JZpgKWo3kTyfRKJLwfcDbgWu9uPwKVTLejVjeswQu51Hz2ZT27oN7UXgUWBp5AUvaCK0E221Wgv4rR+HRwLnoiqB3CbO1tuohZ3HUE+reloLnuFtzgoD42laf/Dj8DjUGkKFfLejr4igE1QV0CGjdHtr/ThcAlwRecHL7ZCg2kKVOJEXLAOWdaiC3FGI9duNAkYiwYN+HJ6CWjzKc91AO9h64arfk0BrjQmoDqcv+XE4KfKCh0ciwUirgZU2BtQMbZIeZ3xeg+90oAnuFqftpj6QwHQQR4v4NdR+S7/24/ALkRcsb0WC6giDVG+TfaV8nItBgoXy9PFZlLvk3THyHNsAS2RTrH93kwfYGkhznAmdkmA2MKcPiaKtgYo4hxOBS1tpZfsULgUdHcwAFowREuhu5K/Jyq7VAK38HSFBJfKCqeIU5r2CuDXMQSK5jiPKQgB3a/2PkCCRKOZkVEXRYMk1gc4rHDDeTEBXmsTIntVRxbDLx4gm2GW8mYB1PUQGieQx1qO6eR8RTVBmEqwrCwHyir//0WN4mEgK+23gGFSlcZnNwerxQgCdcFnRq0YxSPCGkOBeWlf6FDUcrIspG/MmQBdcrAT+LKnsek6aYEPkBccD8xle8Sz6XsB6PFag+jBKQYCkR/Lo0rO81vk1CRwhwvmoVrnX2bKFrYjeP8BlrZaGx4oJ0KVnD6N2AnXzXHOXAdT1hYtQW90vk3NqNVuUcnC9HjAAzNMLQs0Oro4BDWCWnk3q14VlkkXPAIfLptPTURXU5vWYTzUxid3JtvTtTphGj5itANdHXnCJLhApiwaoZGZS2uSVGM6YLj37vPQaOv2sQdBb4YuP8WPUHoCnA78xNFGVzZtbzPF2abyBttvFy/ydbrF/EZgcecG39M5urUxAUTSAvsC/MNwZNFIJta68WYh6kPLa0So90+cQbbAOuA214eTewGGoZxftg2p104/AcZpoAqeF9nPZsqw86/PUUc2xT6GelrIk8oL/tDsWhWlk1IUkqE4evSdBo0FbL3H+Q8DtkRc8oX+/NaqPjAdhbTHTpM7g3ahH1DRS9yM9maRVlKQnSA14JfKC143ztr0ncSE7WaXXfwdjVpgt4m8CL+vBLtJ+/MYj6dLRrogyzt3RTqROAYXf1kzWpdVFqzlsoB1G5Qkp3U4Ap4QDlxpeuYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYXFOMf/AVjXkF+T05yeAAAAAElFTkSuQmCC';

/* ===== app/07-ui-helpers.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- UI helpers ---------- */
const TGLYPH={'To Do':'○','In progress':'→','Waiting information':'◷','QA':'◇','Done':'✓'};
const DGLYPH={'Planned':'○','In progress':'→','Waiting information':'◷','Delivered':'✓'};
const RANGES={'3w':{days:21,step:7,label:'3 weeks'},'6w':{days:42,step:14,label:'6 weeks'},'3m':{days:91,step:28,label:'3 months'}};
const initials=n=>String(n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('');
const shortName=n=>{const p=String(n||'').trim().split(/\s+/);return p.length>1?`${p[0]} ${p[p.length-1][0]}.`:String(n||'')};
const peopleSorted=()=>S.people.slice().sort((a,b)=>a.name.localeCompare(b.name));
const statusOpts=(list,v,gl)=>list.map(x=>`<option value="${esc(x)}"${x===v?' selected':''}>${gl[x]?gl[x]+' ':''}${esc(x)}</option>`).join('');
const dd2=n=>{const[,m,d]=ymd(n);return `${String(d).padStart(2,'0')} ${MON[m]}`};
const hhmm=d=>`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
const activeProjects=()=>S.projects.filter(p=>!p.archived).sort(codeSort);
function projOpts(sel,list){return (list||activeProjects()).map(p=>`<option value="${p.id}"${p.id===sel?' selected':''}>${esc(p.code)} · ${esc(p.name)}</option>`).join('')}
function taskStatusChip(s){return `<span class="chip ${s==='Done'?'c-o':s==='Waiting information'?'c-w':s==='In progress'||s==='QA'?'c-a':'c-n'}">${TGLYPH[s]} ${esc(s)}</span>`}
function dlStatusChip(d){
  if(isOverdue(d))return `<span class="chip c-d">! Overdue</span>`;
  if(d.status==='Delivered')return `<span class="chip c-o">✓ Delivered</span>`;
  if(!d.due)return `<span class="chip c-u">No due date</span>`;
  if(d.status==='Waiting information')return `<span class="chip c-w">◷ Waiting info</span>`;
  if(d.status==='In progress')return `<span class="chip c-a">→ In progress</span>`;
  return `<span class="chip c-n">○ Planned</span>`;
}
function taskCompletion(d){const ts=delivTasks(d.id);if(!ts.length)return 'No tasks';const done=ts.filter(t=>t.status==='Done').length;return `${done} of ${plural(ts.length,'task')} done`}

/* toasts with optional Undo */
function toast(msg,kind,undo){
  const box=document.getElementById('toasts');const el=document.createElement('div');el.className='toast'+(kind==='err'?' err':'');el.setAttribute('role',kind==='err'?'alert':'status');
  const sp=document.createElement('span');sp.textContent=msg;el.appendChild(sp);
  if(undo){const b=document.createElement('button');b.type='button';b.textContent='Undo';b.addEventListener('click',()=>{el.remove();undo();toast('Change undone')});el.appendChild(b)}
  box.appendChild(el);setTimeout(()=>el.remove(),undo?8000:kind==='err'?4800:2600);while(box.children.length>3)box.firstChild.remove();
}
function snapshot(objs){
  const c=objs.filter(Boolean).map(o=>[o,JSON.parse(JSON.stringify(o))]);
  return ()=>{c.forEach(([o,v])=>{Object.keys(o).forEach(k=>delete o[k]);Object.assign(o,v)});save();render()};
}
/* save indicator (header + panel) */
let saveTimer=null;
function saveText(){return !storageOK?'Not saved: export a backup':lastSaved?`Saved ${hhmm(lastSaved)}`:'Saved'}
function saveIndHTML(id){return `<span class="save-ind${storageOK?'':' bad'}" id="${id||'save-ind'}" title="Stored in this browser on this computer only"><span>${saveText()}${id?'':' · this browser only'}</span></span>`}
function setSaveInd(){
  ['save-ind','pn-save'].forEach(id=>{const el=document.getElementById(id);if(el&&storageOK){el.className='save-ind saving';el.firstElementChild.textContent='Saving…'}});
  clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{['save-ind','pn-save'].forEach(id=>{const el=document.getElementById(id);if(el)el.outerHTML=saveIndHTML(id==='pn-save'?'pn-save':'')})},380);
}
function fieldError(el,msg){
  el.setAttribute('aria-invalid','true');
  const host=el.closest('.fld')||el.closest('td')||el.parentElement;let er=host.querySelector(':scope > .ferr');
  if(!er){er=document.createElement('em');er.className='ferr';host.appendChild(er)}
  er.textContent=msg;er.id=er.id||'er-'+(el.id||Math.random().toString(36).slice(2));el.setAttribute('aria-describedby',er.id);
}
function clearFieldError(el){el.removeAttribute('aria-invalid');const host=el.closest('.fld')||el.closest('td')||el.parentElement;const er=host&&host.querySelector(':scope > .ferr');if(er)er.remove()}

function menuHTML(key,items){
  return `<div class="menu-wrap"><button class="btn sm more-btn" data-act="menu" aria-haspopup="true" aria-expanded="false" aria-label="More actions">More ${ICON.chev}</button><div class="menu" role="menu" hidden>${items.map(i=>`<button role="menuitem" class="${i.cls||''}" data-act="${i.act}" data-id="${i.id||''}">${i.label}</button>`).join('')}</div></div>`;
}


/* ===== app/08-timeline.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- timeline window ---------- */
function win(){const r=RANGES[prefs.range]||RANGES['3w'];const s=ui.winStart;return {s,e:s+r.days-1,days:r.days,step:r.step}}
const pctOf=(n,w)=>(n-w.s)/w.days*100;
function trackW(){
  const m=document.getElementById('main');const ws=document.getElementById('ws');
  const lw=parseFloat(getComputedStyle(ws||document.documentElement).getPropertyValue('--labelw'))||300;
  return Math.max(470,((m?m.clientWidth:innerWidth)-34)-lw);
}
function winControls(noLegend){
  const w=win();
  return `<div class="seg" role="group" aria-label="Window length">${Object.entries(RANGES).map(([k,r])=>`<button data-act="range" data-v="${k}" aria-pressed="${prefs.range===k}">${r.label}</button>`).join('')}</div>
   <button class="btn sm" data-act="win" data-d="-1" aria-label="Previous ${w.step} days">‹ Previous</button><button class="btn sm" data-act="win-today">Today</button><button class="btn sm" data-act="win" data-d="1" aria-label="Next ${w.step} days">Next ›</button>
   <span class="rng">${fmtDN(w.s)} – ${fmtDN(w.e)}</span>${noLegend?'':legendCtl()}`;
}
function scaleHTML(w){
  let t1='',t2='',ov='';const t=todayDN(),p=n=>pctOf(n,w),wd=100/w.days;
  const dayCells=w.days<=42&&trackW()/w.days>=17,pxW=trackW()/w.days*7;
  if(dayCells){
    for(let n=w.s-dowMon(w.s);n<=w.e;n+=7){const a=Math.max(n,w.s),b=Math.min(n+6,w.e),span=b-a+1;
      t1+=`<div class="sc1" style="left:${p(a)}%;width:${span*wd}%" title="Week ${isoWeek(n)}, starting ${fmtDN(n)}"><span class="w">W${isoWeek(n)}</span>${span>=3?dd2(n):''}</div>`;
      if(a>w.s)ov+=`<div class="gl strong" style="left:${p(a)}%"></div>`}
    for(let n=w.s;n<=w.e;n++){const dw=dowMon(n),we=dw>=5,[,,dd]=ymd(n);
      t2+=`<div class="sc2${we?' we':''}${n===t?' today':''}" style="left:${p(n)}%;width:${wd}%" title="${fmtDN(n)}">${w.days<=21?`<i>${'MTWTFSS'[dw]}</i>`:''}${dd}</div>`;
      if(we)ov+=`<div class="wkd" style="left:${p(n)}%;width:${wd}%"></div>`;else if(w.days<=21&&n>w.s&&dw!==0)ov+=`<div class="gl" style="left:${p(n)}%"></div>`}
  }else{
    if(w.days<=42)for(let n=w.s;n<=w.e;n++){if(dowMon(n)>=5)ov+=`<div class="wkd" style="left:${p(n)}%;width:${wd}%"></div>`}
    for(let m=monthStart(w.s);m<=w.e;m=nextMonth(m)){const a=Math.max(m,w.s),b=Math.min(nextMonth(m)-1,w.e),[y,mo]=ymd(m);
      t1+=`<div class="sc1" style="left:${p(a)}%;width:${(b-a+1)*wd}%">${MON[mo]} ${y}</div>`;if(a>w.s)ov+=`<div class="gl strong" style="left:${p(a)}%"></div>`}
    for(let n=w.s-dowMon(w.s);n<=w.e;n+=7){const a=Math.max(n,w.s),b=Math.min(n+6,w.e);const isT=t>=n&&t<=n+6;
      t2+=`<div class="sc2 wk${isT?' today':''}" style="left:${p(a)}%;width:${(b-a+1)*wd}%" title="Week ${isoWeek(n)}, starting ${fmtDN(n)}">${pxW>=44?`<i>W${isoWeek(n)}</i>${b-a>=3?dd2(n):''}`:pxW>=20&&b-a>=3?ymd(n)[2]:''}</div>`;if(a>w.s)ov+=`<div class="gl" style="left:${p(a)}%"></div>`}
  }
  if(t>=w.s&&t<=w.e)ov+=`<div class="todayline" style="left:${p(t)+wd/2}%" title="Today"></div>`;
  return {t1,t2,ov};
}
function delivAria(d){const p=project(d.projectId),o=isOverdue(d);return `${d.name}, ${p?p.code:''}, ${phName(d.phaseId)}, due ${fmt(d.due)}${d.start?`, starts ${fmt(d.start)}`:''}, responsible ${pname(ownerId(d))}, ${d.status}${o?', overdue':''}. Enter opens details; arrow keys move it by a day.`}
function markerHTML(d,w,y,small){
  const n=iso2dn(d.due),over=isOverdue(d),done=d.status==='Delivered',wait=d.status==='Waiting information'&&!over;
  const sel=ui.panel&&ui.panel.type==='deliv'&&ui.panel.id===d.id;
  return `<div class="mk${small?' small':''}${over?' over':''}${done?' done':''}${wait?' wait':''}${sel?' sel':''}" id="mk-${d.id}" role="button" tabindex="0" data-did="${d.id}" data-kind="ms" style="left:${pctOf(n,w)+50/w.days}%;top:${y}px;--c:${phColor(d.phaseId)}" aria-label="${esc(delivAria(d))}"><span class="dia"></span>${over?'<span class="sym over" aria-hidden="true">!</span>':done?'<span class="sym done" aria-hidden="true">✓</span>':''}</div>`;
}
/* deliverable diamonds in one lane centred at y; close dates stack (max 3), more become a counter */
function markersHTML(ds,w,cy){
  const items=ds.filter(d=>d.due&&iso2dn(d.due)>=w.s&&iso2dn(d.due)<=w.e).sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:phIdx(a)-phIdx(b));
  const ppd=trackW()/w.days,gap=Math.max(1,Math.ceil(19/ppd));const groups=[];
  items.forEach(d=>{const n=iso2dn(d.due),g=groups[groups.length-1];if(g&&n-g.s<gap)g.items.push(d);else groups.push({s:n,items:[d]})});
  return groups.map(g=>{
    const k=g.items.length;
    if(k===1)return markerHTML(g.items[0],w,cy,false);
    if(k<=3){const offs=k===2?[-6,6]:[-9,0,9];return g.items.map((d,i)=>markerHTML(d,w,cy+offs[i],true)).join('')}
    const anyO=g.items.some(isOverdue),last=iso2dn(g.items[k-1].due);
    return `<button class="cl${anyO?' over':''}" data-act="cluster" data-ids="${g.items.map(d=>d.id).join(',')}" style="left:${pctOf(g.s,w)+50/w.days}%;top:${cy}px" aria-label="${k} deliverables ${g.s===last?`due ${fmtDN(g.s)}`:`due ${fmtDN(g.s)} to ${fmtDN(last)}`}${anyO?', some overdue':''}. Open the list." title="${esc(g.items.map(d=>`${d.name} · ${fmt(d.due)}`).join('\n'))}"><span class="dots">${g.items.slice(0,3).map(d=>`<i style="--c:${phColor(d.phaseId)}"></i>`).join('')}</span>${anyO?'!':''}${k}</button>`;
  }).join('');
}
function edgesHTML(ds,w,pid,y){
  const before=ds.filter(d=>d.due&&d.status!=='Delivered'&&iso2dn(d.due)<w.s),after=ds.filter(d=>d.due&&d.status!=='Delivered'&&iso2dn(d.due)>w.e);
  const bo=before.filter(isOverdue).length;let h='';
  if(before.length)h+=`<button class="edge corner l${bo?' bad':''}" style="top:${y}px" data-act="edge" data-pid="${pid}" data-side="before" aria-label="${plural(before.length,'pending deliverable')} before this window${bo?`, ${bo} overdue`:''}">‹ ${bo?'! ':''}${before.length}</button>`;
  if(after.length)h+=`<button class="edge corner r" style="top:${y}px" data-act="edge" data-pid="${pid}" data-side="after" aria-label="${plural(after.length,'pending deliverable')} after this window">${after.length} ›</button>`;
  return h;
}
/* phase bars */
function ppAria(pp,cl,cr){const p=project(pp.projectId),late=ppLate(pp);return `${ppName(pp)} phase, ${p?p.code:''}, ${fmt(pp.start)} to ${fmt(pp.end)}, ${pp.status}${late?', past its end date':''}${cl?', started before this window':''}${cr?', continues after this window':''}. Enter opens the phase; arrow keys move it by a day.`}
function phaseLanes(ps,w){
  // One lane per visible phase, always in the global order from Settings (Fee, Sketch, DD, Tender, Construction…),
  // even when phases don't overlap. Dates are never changed.
  const items=ps.filter(pp=>ppScheduled(pp)&&pp.status!=='Not applicable').map(pp=>({pp,s:iso2dn(pp.start),e:iso2dn(pp.end)})).filter(x=>x.e>=w.s&&x.s<=w.e).sort((a,b)=>(phIdxId(a.pp.phaseId)-phIdxId(b.pp.phaseId))||(a.s-b.s));
  items.forEach((x,i)=>x.lane=i);
  return {items,n:items.length};
}
function phaseBarHTML(x,w,top,h){
  const pp=x.pp,a=Math.max(x.s,w.s),b=Math.min(x.e,w.e),cl=x.s<w.s,cr=x.e>w.e,late=ppLate(pp),st=pp.status;
  const sel=ui.panel&&ui.panel.type==='pphase'&&ui.panel.id===pp.id;
  const cls=`pb${cl?' xl':''}${cr?' xr':''}${st==='Completed'?' done':''}${st==='On hold'?' hold':''}${st==='Not started'?' ns':''}${late?' late':''}${sel?' sel':''}`;
  const tag=late?'<b class="pt late">!</b>':st==='Completed'?'<b class="pt">✓</b>':st==='On hold'?'<b class="pt">‖</b>':'';
  return `<div class="${cls}" id="pb-${pp.id}" role="button" tabindex="0" data-ppid="${pp.id}" data-kind="phase" style="left:${pctOf(a,w)}%;width:${(b-a+1)/w.days*100}%;top:${top}px;height:${h}px;--c:${phColor(pp.phaseId)}" aria-label="${esc(ppAria(pp,cl,cr))}">${cl?'<span class="cont l" aria-hidden="true">‹</span>':'<span class="h hl" title="Drag to change the start date"></span>'}<span class="pbl">${tag}${esc(ppName(pp))}</span>${cr?'<span class="cont r" aria-hidden="true">›</span>':'<span class="h hr" title="Drag to change the end date"></span>'}</div>`;
}
const LANE_H=15,LANE_GAP=3,MS_H=26,BAND_MS=22;
/* project label: days to the next pending deadline (real next deliverable, even if filters hide it); Perth calendar */
function rowSub(p){
  const np=nextPending(delivsOf(p.id));if(!np)return '<span class="dl none">No upcoming deadline</span>';
  const t=iso2dn(perthToday()),d=iso2dn(np.due),n=d-t,wk=iso2dn(thisWeek()),inWk=d>=wk&&d<=wk+6;
  const txt=n<0?`${plural(-n,'day')} overdue`:n===0?'Due today':n===1?'Due tomorrow':`Due in ${n} days`;
  return `<span class="dl${n<0?' over':n<=1?' soon':''}" title="${esc(np.name)} · ${fmt(np.due)}">${n<0?'<span aria-hidden="true">! </span>':''}${txt}</span>${inWk?'<span class="wkchip">This week</span>':''}`;
}
function projRowHTML(p,ds,ps,w){
  const exp=!!prefs.expanded[p.id],sel=ui.panel&&ui.panel.type==='project'&&ui.panel.id===p.id;
  // Each phase gets its own band: the bar, then that phase's deliverables directly underneath it.
  const {items}=phaseLanes(ps,w),inWin=d=>d.due&&iso2dn(d.due)>=w.s&&iso2dn(d.due)<=w.e;
  const phIds=[...new Set([...items.map(x=>x.pp.phaseId),...ds.filter(inWin).map(d=>d.phaseId)])].sort((a,b)=>phIdxId(a)-phIdxId(b));
  let y=6,track='',lastMid=null;
  phIds.forEach(ph=>{const bar=items.find(x=>x.pp.phaseId===ph),md=ds.filter(d=>d.phaseId===ph&&inWin(d));
    if(bar){track+=phaseBarHTML(bar,w,y,LANE_H);y+=LANE_H+(md.length?0:LANE_GAP+1)}
    if(md.length){const cy=y+BAND_MS/2;track+=markersHTML(md,w,cy);lastMid=cy;y+=BAND_MS+LANE_GAP}});
  const hasEdges=ds.some(d=>d.due&&d.status!=='Delivered'&&(iso2dn(d.due)<w.s||iso2dn(d.due)>w.e));
  if(hasEdges&&lastMid==null){lastMid=y+BAND_MS/2;y+=BAND_MS+LANE_GAP}
  const H=Math.max(48,y+3);if(lastMid==null)lastMid=H/2;
  track+=edgesHTML(ds,w,p.id,lastMid-8);
  return `<div class="tl-row${sel?' sel':''}" data-pid="${p.id}"><div class="tl-label"><div class="tl-l1"><button class="tgl" data-act="expand" data-id="${p.id}" aria-expanded="${exp}" aria-label="${exp?'Hide':'Show'} phases of ${esc(p.name)}">${ICON.chev}</button><div class="tl-id"><button class="tl-name" id="pr-${p.id}" data-act="panel-project" data-id="${p.id}" title="${esc(p.code)} · ${esc(p.name)}"><span class="code">${esc(p.code)}</span><span class="nm">${esc(p.name)}</span></button><div class="tl-sub">${rowSub(p)}</div></div></div></div>
   <div class="tl-track" style="min-height:${H}px">${track}</div></div>`;
}
function phaseRowHTML(pp,w,ds){
  const g=phase(pp.phaseId),sel=ui.panel&&ui.panel.type==='pphase'&&ui.panel.id===pp.id,late=ppLate(pp),na=pp.status==='Not applicable';
  let bar='';
  if(na)bar=`<span class="pb-note">Not applicable</span>`;
  else if(!ppScheduled(pp))bar=`<button class="unsch" data-act="panel-pphase" data-id="${pp.id}">Unscheduled · set dates</button>`;
  else{const s=iso2dn(pp.start),e=iso2dn(pp.end);
    if(e<w.s)bar=`<button class="edge l${late?' bad':''}" style="top:6px" data-act="panel-pphase" data-id="${pp.id}">‹ ended ${dd2(e)}</button>`;
    else if(s>w.e)bar=`<button class="edge r" style="top:6px" data-act="panel-pphase" data-id="${pp.id}">starts ${dd2(s)} ›</button>`;
    else bar=phaseBarHTML({pp,s,e},w,6,LANE_H)}
  const out=ds.filter(outOfPhase).length;
  const st=late?'<span class="chip c-d">! Late</span>':pp.status==='Completed'?'<span class="chip c-o">✓</span>':pp.status==='On hold'?'<span class="chip c-w">‖ On hold</span>':'';
  return `<div class="tl-row sub${sel?' sel':''}${na?' na':''}"><div class="tl-label"><div class="tl-dl"><span class="sw" style="--c:${g.color}"></span><button class="plainbtn" data-act="panel-pphase" data-id="${pp.id}" title="${esc(g.name)} · ${esc(pp.status)}">${esc(g.name)}</button>${st}${out?`<span class="chip c-w" title="${plural(out,'deliverable')} outside the phase dates">${out} outside</span>`:''}</div></div>
   <div class="tl-track" style="height:${6+LANE_H+MS_H+2}px">${bar}${edgesHTML(ds,w,pp.projectId+'" data-phase="'+pp.phaseId,6+LANE_H+5)}${markersHTML(ds,w,6+LANE_H+MS_H/2)}</div></div>`;
}
function timelineHTML(rows,{single=false}={}){
  const w=win(),{t1,t2,ov}=scaleHTML(w);let body='';
  rows.forEach(({p,ds,ps})=>{
    if(!single)body+=projRowHTML(p,ds,ps,w);
    if(single||prefs.expanded[p.id]){const list=single?ppOf(p.id):ps;list.forEach(pp=>{body+=phaseRowHTML(pp,w,ds.filter(d=>d.phaseId===pp.phaseId))});if(!list.length)body+=`<div class="tl-row sub"><div class="tl-label"><span class="tl-dl muted">No phases in this project</span></div><div class="tl-track"></div></div>`}
  });
  return `<div class="tlx"><div class="tl${single?' single':''}" data-ws="${w.s}" data-days="${w.days}"><div class="tl-head"><div class="tl-corner">${single?'Phase':'Project'}</div><div class="tl-scale" aria-hidden="true"><div class="tier">${t1}</div><div class="tier t2">${t2}</div></div></div><div class="tl-body"><div class="tl-ov">${ov}</div>${body}</div></div></div>`;
}
function legendHTML(){
  return `<div class="legend" aria-label="Legend">${S.phases.filter(p=>p.active||S.projectPhases.some(x=>x.phaseId===p.id)).map(p=>`<span><i class="lg-bar" style="--c:${p.color}"></i>${esc(p.name)}</span>`).join('')}<span class="lg-sep"></span><span><i class="lg-bar done" style="--c:var(--muted)"></i>✓ Completed</span><span><i class="lg-bar hold" style="--c:var(--muted)"></i>‖ On hold</span><span><i class="lg-ic over">!</i>Late / overdue</span><span>‹ › continues outside the window</span><span class="lg-sep"></span><span><i class="dia-sw" style="--c:var(--muted)"></i>Deliverable</span><span><i class="lg-ic done">✓</i>Delivered</span><span class="lg-sep"></span><span>Drag a bar to move a phase, its ends to change dates; drag a diamond to change a due date. Or select it and use ← →.</span></div>`;
}

/* tooltip: tied to the element that opened it */
let tipOwner=null;
function tipAllowed(el){const m=document.getElementById('main');return !!(el&&el.isConnected&&m&&m.contains(el)&&!modalRoot.innerHTML&&!document.hidden)}
function showTip(el,s,e){
  if(!tipAllowed(el)){hideTip();return}
  let html='';
  if(el.dataset.kind==='phase'){const pp=pphase(el.dataset.ppid);if(!pp){hideTip();return}const p=project(pp.projectId);
    const sd=s!==undefined&&s!==null?s:iso2dn(pp.start),ed=e!==undefined?e:iso2dn(pp.end),late=!['Completed','Not applicable'].includes(pp.status)&&ed<todayDN();
    const ds=ppDelivs(pp),out=ds.filter(d=>d.due&&(iso2dn(d.due)>ed||iso2dn(d.start||d.due)<sd)).length;
    html=`<b>${esc(ppName(pp))}</b><span class="tm">${esc(p?.code||'')} · ${esc(p?.name||'')}</span><span>${fmtDN(sd)} → ${fmtDN(ed)} · ${ed-sd+1} days</span><span>${PPGLYPH[pp.status]} ${esc(pp.status)}${late?' · <span class="tw">! Past end date</span>':''}</span><span class="tm">${plural(ds.length,'deliverable')}${out?` · ${out} outside these dates`:''}</span>`;
  }else{const d=deliv(el.dataset.did);if(!d){hideTip();return}const p=project(d.projectId);
    const sd=s!==undefined?s:(d.start?iso2dn(d.start):null),ed=e!==undefined?e:iso2dn(d.due);const over=d.status!=='Delivered'&&ed<todayDN();
    html=`<b>${esc(d.name)}</b><span class="tm">${esc(p?.code||'')} · ${esc(phName(d.phaseId))}</span><span>${sd!=null?`${fmtDN(sd)} → ${fmtDN(ed)}`:`Due ${fmtDN(ed)}`}</span><span>${esc(pname(ownerId(d)))} · ${esc(d.status)}${over?' · <span class="tw">! Overdue</span>':''}</span>`}
  if(drag&&drag.moved)html+='<span class="tm">Release to save</span>';
  tip.innerHTML=html;tipOwner=el;tip.hidden=false;
  const r=el.getBoundingClientRect(),tw=tip.offsetWidth,th=tip.offsetHeight;
  let x=Math.min(Math.max(8,r.left-10),innerWidth-tw-8),y=r.bottom+8;if(y+th>innerHeight-8)y=r.top-th-8;tip.style.left=x+'px';tip.style.top=y+'px';
  requestAnimationFrame(watchTip);
}
function watchTip(){if(tip.hidden)return;if(!tipAllowed(tipOwner)){hideTip();return}requestAnimationFrame(watchTip)}
function hideTip(){tip.hidden=true;tipOwner=null}


/* ===== app/09-overview.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- Overview ---------- */
function filtered(){
  const f=prefs.filters,q=f.q.trim().toLowerCase(),from=f.from?iso2dn(f.from):null,to=f.to?iso2dn(f.to):null,dFilter=!!(f.phase||f.from||f.to);
  const rows=[];
  for(const p of S.projects){
    if(p.archived)continue;
    if(q&&!(p.name.toLowerCase().includes(q)||p.code.toLowerCase().includes(q)))continue;
    if(f.pm&&p.pmId!==f.pm)continue;
    if(f.status&&p.status!==f.status)continue;
    const ds=delivsOf(p.id).filter(d=>{
      if(f.phase&&d.phaseId!==f.phase)return false;
      if(from!=null||to!=null){if(!d.due)return false;const e=iso2dn(d.due),s=d.start?iso2dn(d.start):e;if(from!=null&&e<from)return false;if(to!=null&&s>to)return false}
      return true});
    const ps=ppOf(p.id).filter(pp=>{
      if(f.phase&&pp.phaseId!==f.phase)return false;
      if(from!=null||to!=null){if(!ppScheduled(pp))return false;if(from!=null&&iso2dn(pp.end)<from)return false;if(to!=null&&iso2dn(pp.start)>to)return false}
      return true});
    if(dFilter&&!ds.length&&!ps.length)continue;
    rows.push({p,ds,ps});
  }
  rows.sort((a,b)=>codeSort(a.p,b.p));
  return rows;
}
function overviewSets(rows){
  const t=todayDN(),all=rows.flatMap(r=>r.ds);
  return {
    inprog:rows.filter(r=>r.p.status==='In progress').map(r=>r.p),
    due21:all.filter(d=>d.due&&d.status!=='Delivered'&&iso2dn(d.due)>=t&&iso2dn(d.due)<=t+21),
    over:all.filter(isOverdue),
    late:rows.flatMap(r=>r.ps).filter(ppLate),
    wait:all.filter(d=>d.status!=='Delivered'&&delivTasks(d.id).some(x=>x.status==='Waiting information')),
    all};
}
function overviewFilters(){
  const f=prefs.filters,nf=activeFilterCount(),on=v=>v?' on':'';
  return `<div class="filters" role="search" aria-label="Project filters">
    <input class="in q${on(f.q.trim())}" type="search" id="f-q" data-filter="q" placeholder="Search project name or code" aria-label="Search projects" value="${esc(f.q)}" autocomplete="off">
    <select class="in${on(f.pm)}" id="f-pm" data-filter="pm" aria-label="Project PM"><option value="">All PMs</option>${peopleOpts(f.pm)}</select>
    <select class="in${on(f.status)}" id="f-status" data-filter="status" aria-label="Project status"><option value="">All project statuses</option>${opts(P_STAT,f.status)}</select>
    <select class="in${on(f.phase)}" id="f-phase" data-filter="phase" aria-label="Phase"><option value="">All phases</option>${phaseOpts(f.phase)}</select>
    <span class="flabel${f.from?' fon':''}">From ${dateField('f-from',f.from,'data-filter="from" aria-label="From date"',true)}</span>
    <span class="flabel${f.to?' fon':''}">To ${dateField('f-to',f.to,'data-filter="to" aria-label="To date"',true)}</span>
    ${f.from&&f.to&&f.from>f.to?'<p class="warnline">The From date is after the To date, so nothing can match.</p>':''}
  </div>`;
}
function renderOverview(){
  const rows=filtered(),nf=activeFilterCount(),k=overviewSets(rows),t=todayDN(),act=S.projects.filter(p=>!p.archived);
  let h=`<div class="pagehead"><h1>Overview</h1><span class="eyebrow">${fmtDN(t)}</span><span class="spacer"></span><div class="seg" role="group" aria-label="Overview layout"><button data-act="ov-mode" data-v="timeline" aria-pressed="${prefs.ovMode!=='table'&&prefs.ovMode!=='calendar'}">Timeline</button><button data-act="ov-mode" data-v="table" aria-pressed="${prefs.ovMode==='table'}">Table</button><button data-act="ov-mode" data-v="calendar" aria-pressed="${prefs.ovMode==='calendar'}">Calendar</button></div></div>`;
  const ks=(key,n,label,sub,alert)=>`<button class="ks${alert&&n?' alert':''}" data-act="kpi" data-k="${key}" aria-pressed="${!!(ui.panel&&ui.panel.type==='list'&&ui.panel.kpi===key)}"><span class="n">${n}</span><span class="l"><b>${label}</b><span>${sub}</span></span></button>`;
  h+=`<div class="kstrip" aria-label="Summary">${ks('inprog',k.inprog.length,'Projects in progress',nf?'matching filters':'active projects')}${ks('due21',k.due21.length,'Due in next 21 days',`to ${fmtDN(t+21)}`)}${ks('over',k.over.length,'Overdue deliverables','past due, not delivered',true)}${ks('late',k.late.length,'Late phases','end date passed, not Completed',true)}</div>`;
  if(S.projects.some(p=>p.example))h+=`<p class="notice"><span class="ex">Example</span> Sample projects are loaded so you can try the planner. <button class="linkbtn" data-act="remove-examples">Remove example data</button></p>`;
  if(!act.length){h+=`<div class="empty"><h2>No projects yet</h2><p>Create a project; its default phases are added automatically and it appears here.</p><div class="row"><button class="btn primary" data-act="new-project">+ New project</button>${S.projects.length?'':'<button class="btn" data-act="load-examples">Load example projects</button>'}</div></div>`;return h}
  // shared header for Timeline and Table: time controls first, then the Filters toggle
  const tl=prefs.ovMode!=='table'&&prefs.ovMode!=='calendar',cal=prefs.ovMode==='calendar',fo=fOpen('overview');
  h+=`<div class="toolbar ovbar">${cal?'':winControls(!tl)}${filtersToggle('overview',nf,'clear-filters')}${ovSortCtl()}<span class="spacer"></span>${tl&&rows.length?'<button class="btn sm ghost" data-act="expand-all">Show all phases</button><button class="btn sm ghost" data-act="collapse-all">Collapse all</button>':''}</div>`;
  if(fo)h+=`<div id="fp-overview" class="ovfilters">${overviewFilters()}</div>`;
  if(!rows.length){h+=`<div class="empty"><h2>No results for these filters</h2><p>${plural(act.length,'active project')} exist, but none match. Try another PM, status or phase.</p><div class="row"><button class="btn" data-act="clear-filters">Clear filters</button></div></div>`;return h}
  if(cal)return h+overviewCalendar(rows);
  if(prefs.ovMode!=='table')h+=timelineHTML(ovSortRows(rows));else return h+overviewTable(rows);
  return h;
}
function overviewTable(rows){
  const data=rows.map(({p,ds,ps})=>{const np=nextPending(ds),ts=tasksOf(p.id).filter(taskOpen),t=todayDN();
    const now=ps.filter(pp=>pp.status==='In progress'||(ppScheduled(pp)&&pp.status!=='Completed'&&pp.status!=='Not applicable'&&iso2dn(pp.start)<=t&&iso2dn(pp.end)>=t));
    return{p,ds,ps,np,now,lateP:ps.filter(ppLate).length,over:ds.filter(isOverdue).length,open:ts.length,late:ts.filter(isTaskOverdue).length,wait:ts.filter(x=>x.status==='Waiting information').length}});
  const{k,dir}=prefs.sort;const order=new Map(ovSortRows(rows).map((r,i)=>[r.p.id,i]));data.sort((a,b)=>order.get(a.p.id)-order.get(b.p.id));
  const th=(key,l,cls='')=>`<th class="${cls}" aria-sort="${k===key?(dir>0?'ascending':'descending'):'none'}"><button data-act="sort" data-k="${key}">${l}${k===key?(dir>0?' ↑':' ↓'):''}</button></th>`;
  return `<div class="twrap"><table class="tbl"><thead><tr>${th('code','Project')}${th('pm','PM')}${th('status','Status')}<th>Current phase</th><th>Next pending deliverable</th>${th('due','Due')}${th('over','Overdue','num')}${th('tasks','Open tasks','num')}<th class="num">Waiting info</th></tr></thead><tbody>${data.map(r=>`<tr class="${ui.panel&&ui.panel.type==='project'&&ui.panel.id===r.p.id?'sel':''}">
    <td><div class="pcell"><span class="code">${esc(r.p.code)}${r.p.example?' · example':''}</span><button class="plainbtn" data-act="panel-project" data-id="${r.p.id}"><b>${esc(r.p.name)}</b></button></div></td>
    <td class="nowrap">${esc(pname(r.p.pmId))}</td><td>${pChip(r.p.status)}</td>
    <td>${r.now.length?r.now.map(pp=>`<button class="plainbtn nowrap" data-act="panel-pphase" data-id="${pp.id}"><span class="sw" style="--c:${phColor(pp.phaseId)}"></span> ${esc(ppName(pp))}</button>${ppLate(pp)?' <span class="chip c-d">! late</span>':''}`).join('<br>'):'<span class="muted">—</span>'}${!r.now.length&&r.lateP?` <span class="chip c-d">! ${plural(r.lateP,'late phase')}</span>`:''}</td>
    <td>${r.np?`<span class="dia-sw" style="--c:${phColor(r.np.phaseId)}"></span> <button class="plainbtn" data-act="panel-deliv" data-id="${r.np.id}">${esc(r.np.name)}</button> <span class="muted">· ${esc(taskCompletion(r.np))}</span>`:`<span class="muted">${r.ds.length?'Nothing pending with a date':'No deliverables'}</span>`}</td>
    <td class="nowrap">${r.np?`${fmt(r.np.due)}${isOverdue(r.np)?` <span class="chip c-d">! ${rel(r.np.due)}</span>`:` <span class="muted">${rel(r.np.due)}</span>`}`:'—'}</td>
    <td class="num">${r.over?`<span class="chip c-d">! ${r.over}</span>`:'0'}</td>
    <td class="num nowrap">${r.open?`<button class="linkbtn" data-act="project-tasks" data-id="${r.p.id}">${r.open}</button>${r.late?` <span class="od">(${r.late} late)</span>`:''}`:'0'}</td>
    <td class="num">${r.wait?`<span class="chip c-w">◷ ${r.wait}</span>`:'0'}</td></tr>`).join('')}</tbody></table></div>`;
}


/* ===== app/10-project-page.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- Project page ---------- */
function renderProject(){
  const p=project(ui.pid);
  if(!p)return `<div class="empty"><h2>Project not found</h2><p>It may have been deleted.</p><div class="row"><button class="btn" data-act="go-list">All projects</button></div></div>`;
  const ds=delivsOf(p.id),ts=tasksOf(p.id),pps=ppOf(p.id),np=nextPending(ds),overD=ds.filter(isOverdue),openT=ts.filter(taskOpen),lateT=openT.filter(isTaskOverdue),waitT=openT.filter(t=>t.status==='Waiting information'),lateP=pps.filter(ppLate),unsP=pps.filter(pp=>!ppScheduled(pp)&&pp.status!=='Not applicable');
  let h=p.archived?`<div class="archived-bar"><b>This project is archived.</b> It’s hidden from the Overview. <button class="btn sm" data-act="restore-project" data-id="${p.id}">Restore</button></div>`:'';
  h+=`<div class="phd"><div class="t"><div class="crumb"><button class="linkbtn" data-act="go-list">All projects</button> /</div><h1 id="proj-h1" tabindex="-1"><span class="code">${esc(p.code)}</span>${esc(p.name)} ${p.example?'<span class="ex">Example</span>':''}</h1>
    <div class="meta">${pChip(p.status)}<span><span class="k">PM</span> ${p.pmId?`<b>${esc(pname(p.pmId))}</b>`:'<span class="muted">Not set</span>'}</span>${p.client?`<span><span class="k">Client</span> ${esc(p.client)}</span>`:''}${(p.serviceIds||[]).length?`<span class="phd-svc"><span class="k">Services</span> ${esc(svcText(p))}</span>`:''}
    <span class="phd-next"><span class="k">Next delivery</span> ${np?`<button class="plainbtn" data-act="panel-deliv" data-id="${np.id}"><b>${esc(np.name)}</b></button> · ${fmt(np.due)} · ${rowSub(p)}`:'<span class="muted">No upcoming deadline</span>'}</span>
    ${lateP.length?`<button class="chip c-d" data-act="ptab" data-v="phases">! ${plural(lateP.length,'late phase')}</button>`:''}
    ${unsP.length?`<button class="chip c-u" data-act="ptab" data-v="phases">${plural(unsP.length,'phase')} without dates</button>`:''}
    ${overD.length?`<button class="chip c-d" data-act="ptab" data-v="deliverables">! ${plural(overD.length,'overdue deliverable')}</button>`:''}
    ${openT.length?`<button class="chip ${lateT.length?'c-d':'c-n'}" data-act="ptab" data-v="tasks">${lateT.length?'! ':''}${plural(openT.length,'open task')}${lateT.length?`, ${lateT.length} late`:''}</button>`:''}
    ${waitT.length?`<button class="chip c-w" data-act="ptab" data-v="tasks">◷ ${waitT.length} waiting information</button>`:''}</div></div>
    <div class="acts"><button class="btn" data-act="panel-project-details" data-id="${p.id}">Edit details</button><button class="btn" data-act="add-deliv" data-pid="${p.id}">+ Add deliverable</button><button class="btn primary" data-act="add-task-page" data-pid="${p.id}">+ Add task</button>${menuHTML('proj',[{act:'dup-project',id:p.id,label:'Duplicate project…'},p.archived?{act:'restore-project',id:p.id,label:'Restore project'}:{act:'archive-project',id:p.id,label:'Archive project'},{act:'delete-project',id:p.id,label:'Delete project…',cls:'danger-t'}])}</div></div>`;
  const tab=ui.ptab;
  h+=`<div class="tabs" role="tablist">${[['summary','Summary',''],['phases','Phases',pps.filter(pp=>pp.status!=='Not applicable').length],['deliverables','Deliverables',ds.length],['tasks','Tasks',openT.length?`${openT.length} open`:''],['workflow','Workflow',(w=>w.total?`${w.done}/${w.total}`:'')(wfProjPhases(p.id).map(x=>wfProgress(p.id,x)).reduce((a,b)=>({done:a.done+b.done,total:a.total+b.total}),{done:0,total:0}))]].map(([v,l,c])=>`<button role="tab" data-act="ptab" data-v="${v}" aria-selected="${tab===v}">${l}${c!==''?`<span class="cnt">${c}</span>`:''}</button>`).join('')}</div>`;
  if(tab==='phases')h+=projectPhasesTab(p,pps);
  else if(tab==='deliverables')h+=projectDeliverables(p,ds);
  else if(tab==='tasks')h+=tasksSection({pid:p.id});
  else if(tab==='workflow')h+=projectWorkflow(p);
  else h+=projectSummary(p,ds,ts);
  return h;
}
function projectSummary(p,ds,ts){
  const openT=ts.filter(taskOpen),t=todayDN();
  let h=`<div class="toolbar">${winControls()}</div>`;
  h+=ppOf(p.id).length?timelineHTML([{p,ds,ps:ppOf(p.id)}],{single:true}):`<div class="empty"><p>This project has no phases yet.</p><div class="row"><button class="btn" data-act="ptab" data-v="phases">Add phases</button></div></div>`;
  const up=ds.filter(d=>d.due&&d.status!=='Delivered').sort((a,b)=>a.due<b.due?-1:1).slice(0,6),nod=ds.filter(d=>!d.due&&d.status!=='Delivered').length;
  const att=sortTasks(openT.filter(x=>isTaskOverdue(x)||x.status==='Waiting information'||(x.due&&iso2dn(x.due)<=t+7))).slice(0,7);
  h+=`<div class="sgrid2"><section class="card-sec"><div class="h"><h3>Upcoming deliverables</h3><button class="linkbtn" data-act="ptab" data-v="deliverables">All ${ds.length}</button></div>
    ${up.length?`<ul class="mini-list">${up.map(d=>`<li><span class="dia-sw" style="--c:${phColor(d.phaseId)}"></span><button class="plainbtn grow" data-act="panel-deliv" data-id="${d.id}">${esc(d.name)}</button><span class="num">${fmt(d.due)}</span>${dlStatusChip(d)}${outOfPhase(d)?'<span class="chip c-w">Outside phase dates</span>':''}<span class="meta">Task completion: ${taskCompletion(d)}</span></li>`).join('')}</ul>`:'<p class="muted">Nothing pending with a due date.</p>'}
    ${nod?`<p class="hint">${plural(nod,'deliverable')} without a due date. <button class="linkbtn" data-act="ptab" data-v="deliverables">Schedule</button></p>`:''}</section>
    <section class="card-sec"><div class="h"><h3>Tasks needing attention</h3><button class="linkbtn" data-act="ptab" data-v="tasks">All tasks</button></div>
    <div class="tcomp"><span><b>${openT.length}</b> open</span><span class="${openT.some(isTaskOverdue)?'od':''}">${openT.filter(isTaskOverdue).length} overdue</span><span>${openT.filter(x=>x.status==='Waiting information').length} waiting information</span><span>${openT.filter(x=>!x.assignedToId).length} unassigned</span></div>
    ${att.length?`<ul class="mini-list">${att.map(x=>`<li><span title="${esc(x.status)}">${TGLYPH[x.status]}</span><button class="plainbtn grow" data-act="panel-task" data-id="${x.id}">${esc(x.name)}</button><span class="meta">${esc(x.assignedToId?shortName(pname(x.assignedToId)):'Unassigned')}</span>${x.due?`<span class="${isTaskOverdue(x)?'od':'meta'}">${isTaskOverdue(x)?'! ':''}${fmt(x.due)}</span>`:''}${x.status==='Waiting information'?'<span class="chip c-w">◷ Waiting</span>':''}</li>`).join('')}</ul>`:`<p class="muted">${ts.length?'Nothing overdue, waiting or due in the next 7 days.':'No tasks yet.'}</p>`}</section></div>`;
  h+=projResourcesHTML(p,false);
  h+=`<div class="sgrid2"><section class="card-sec"><div class="h"><h3>Scope</h3><button class="linkbtn" data-act="panel-project" data-id="${p.id}">Edit</button></div><p>${p.description?esc(p.description):'<span class="muted">No scope written yet.</span>'}</p></section>
    <div style="display:flex;flex-direction:column;gap:10px"><details class="sec"><summary>Notes${p.notes?'':' <span class="muted">(empty)</span>'}</summary><div><textarea class="in" id="ps-notes" data-ent="p" data-id="${p.id}" data-f="notes" rows="5" placeholder="Meeting outcomes, contacts, constraints…">${esc(p.notes)}</textarea></div></details>
    <details class="sec"><summary>Links <span class="muted">(${p.links.length})</span></summary><div>${linksEditor(p)}</div></details></div></div>`;
  return h;
}
function linksEditor(p){
  return `<div class="links">${p.links.map((l,i)=>`<div class="link-row"><input class="in lbl-in" id="lk-${p.id}-${i}-l" data-ent="link" data-id="${p.id}" data-i="${i}" data-f="label" value="${esc(l.label)}" placeholder="Label" aria-label="Link label"><input class="in" id="lk-${p.id}-${i}-u" data-ent="link" data-id="${p.id}" data-i="${i}" data-f="url" value="${esc(l.url)}" placeholder="https:// or folder path" aria-label="Link address">${/^https?:/i.test(l.url)?`<a class="iconbtn" href="${esc(l.url)}" target="_blank" rel="noopener" title="Open link" aria-label="Open ${esc(l.label||l.url)}">${ICON.open}</a>`:'<span class="iconbtn" aria-hidden="true"></span>'}<button class="iconbtn del" data-act="del-link" data-pid="${p.id}" data-i="${i}" aria-label="Remove link" title="Remove link">${ICON.del}</button></div>`).join('')}${p.links.length?'':'<p class="hint">Add folders, documents or platforms such as Revizto or ACC.</p>'}<button class="btn sm" data-act="add-link" data-pid="${p.id}" style="align-self:flex-start">+ Add link</button></div>`;
}
function projectPhasesTab(p,pps){
  const avail=S.phases.filter(g=>g.active&&!pps.some(pp=>pp.phaseId===g.id));
  let h=`<div class="toolbar">${avail.length?`<label class="flabel">Add phase <select class="in" id="pp-add-sel" data-pid="${p.id}" style="width:auto"><option value="">Choose from the catalogue…</option>${avail.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select></label>`:'<span class="muted">All active phases are in this project.</span>'}<button class="btn sm" data-act="apply-tpl" data-pid="${p.id}">Add standard milestones…</button><span class="spacer"></span><span class="hint">Phases come from Settings → Phases &amp; milestones. Dates are never filled in automatically.</span></div>`;
  if(!pps.length)return h+`<div class="empty"><h2>No phases yet</h2><p>Add phases from the catalogue above.</p></div>`;
  h+=`<div class="twrap"><table class="tbl edit"><thead><tr><th>Phase</th><th>Start</th><th>End</th><th>Status</th><th>Deliverables</th><th>Notes</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>`;
  pps.forEach(pp=>{const g=phase(pp.phaseId),ds=ppDelivs(pp),out=ds.filter(outOfPhase).length,late=ppLate(pp),sg=ui.suggest&&ui.suggest[pp.id],sel=ui.panel&&ui.panel.type==='pphase'&&ui.panel.id===pp.id;
    h+=`<tr class="${late?'r-over':''}${sel?' sel':''}"><td style="min-width:200px"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span class="sw" style="--c:${g.color}"></span><button class="plainbtn" data-act="panel-pphase" data-id="${pp.id}"><b>${esc(g.name)}</b></button>${!g.active?'<span class="chip c-n">Inactive in catalogue</span>':''}${late?'<span class="chip c-d">! Late</span>':''}${!ppScheduled(pp)&&pp.status!=='Not applicable'?'<span class="chip c-u">Unscheduled</span>':''}</div></td>
      <td>${dateField('pp-'+pp.id+'-s',pp.start,`data-ent="pp" data-id="${pp.id}" data-f="start" aria-label="${esc(g.name)} start"${pp.end?` max="${pp.end}"`:''}`,true)}</td>
      <td>${dateField('pp-'+pp.id+'-e',pp.end,`data-ent="pp" data-id="${pp.id}" data-f="end" aria-label="${esc(g.name)} end"${pp.start?` min="${pp.start}"`:''}`,true)}</td>
      <td style="min-width:160px"><select id="pp-${pp.id}-st" data-ent="pp" data-id="${pp.id}" data-f="status" aria-label="${esc(g.name)} status">${statusOpts(PP_STAT,pp.status,PPGLYPH)}</select></td>
      <td class="nowrap">${ds.length}${out?` <span class="chip c-w" title="Deliverables due outside the phase dates">${out} outside dates</span>`:''}</td>
      <td style="min-width:160px"><input id="pp-${pp.id}-n" data-ent="pp" data-id="${pp.id}" data-f="notes" value="${esc(pp.notes)}" placeholder="—" aria-label="${esc(g.name)} notes"></td>
      <td class="act"><button class="btn sm ghost" data-act="pp-suggest" data-id="${pp.id}">Suggest dates</button><button class="openb" data-act="panel-pphase" data-id="${pp.id}" aria-label="Open ${esc(g.name)}">${ICON.open} Open</button></td></tr>`;
    if(sg)h+=`<tr class="sugrow"><td colspan="7">${sg.none?'No deliverable in this phase has a due date, so there is nothing to suggest from.':`Suggested from ${plural(sg.n,'deliverable')}: <b>${fmt(sg.start)} – ${fmt(sg.end)}</b>. Nothing changes until you apply it.`} ${sg.none?'':`<button class="btn sm primary" data-act="pp-apply" data-id="${pp.id}">Apply these dates</button>`}<button class="btn sm ghost" data-act="pp-dismiss" data-id="${pp.id}">Dismiss</button></td></tr>`});
  return h+`</tbody></table></div><p class="hint" style="margin-top:6px">Phases may overlap. A phase only becomes Completed when you set that status.</p>`;
}
function projectDeliverables(p,ds){
  const pm=person(p.pmId),list=sortDelivs(ds);
  let h=`<div class="toolbar"><button class="btn primary sm" data-act="add-deliv" data-pid="${p.id}">+ Add deliverable</button><button class="btn sm" data-act="apply-tpl" data-pid="${p.id}">Add standard milestones…</button><span class="tsep"></span><label class="chk"><input type="checkbox" id="dl-tl" data-pref="delivTimeline"${prefs.delivTimeline?' checked':''}> Show timeline</label>${prefs.delivTimeline&&ppOf(p.id).length?winControls():''}</div>`;
  if(prefs.delivTimeline&&ppOf(p.id).length)h+=timelineHTML([{p,ds,ps:ppOf(p.id)}],{single:true})+'<div style="height:10px"></div>';
  if(!ds.length)return h+`<div class="empty"><h2>No deliverables yet</h2><p>Add standard milestones of the project’s phases, or add deliverables one by one.</p><div class="row"><button class="btn primary" data-act="apply-tpl" data-pid="${p.id}">Add standard milestones…</button><button class="btn" data-act="add-deliv" data-pid="${p.id}">+ Add deliverable</button></div></div>`;
  h+=`<div class="twrap"><table class="tbl edit"><thead><tr><th>Name</th><th>Phase</th><th>Standard milestone</th><th>Start <span style="text-transform:none;font-weight:400">(optional)</span></th><th>Due</th><th>Responsible</th><th>Status</th><th>Tasks</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>`;
  list.forEach(d=>{const o=isOverdue(d),sel=ui.panel&&ui.panel.type==='deliv'&&ui.panel.id===d.id,ts=delivTasks(d.id),open=ts.filter(taskOpen).length,oop=outOfPhase(d),chg=msChanged(d);
    h+=`<tr class="${o?'r-over':''}${sel?' sel':''}"><td style="min-width:160px"><input id="d-${d.id}-name" data-ent="d" data-id="${d.id}" data-f="name" value="${esc(d.name)}" aria-label="Deliverable name"></td>
    <td><div style="display:flex;align-items:center;gap:4px"><span class="dia-sw" style="--c:${phColor(d.phaseId)}"></span><select id="d-${d.id}-ph" data-ent="d" data-id="${d.id}" data-f="phaseId" aria-label="Phase" style="min-width:150px">${ppPhaseOpts(p.id,d.phaseId)}</select></div></td>
    <td style="min-width:150px"><select id="d-${d.id}-ms" data-ent="d" data-id="${d.id}" data-f="milestoneId" aria-label="Standard milestone"><option value="">Additional deliverable</option>${msOpts(d.phaseId,d.milestoneId)}</select>${chg?'<div class="cell-sub"><span class="chip c-w" title="The standard milestone definition changed after this deliverable was linked or reviewed">Criteria changed</span></div>':''}</td>
    <td>${dateField('d-'+d.id+'-s',d.start,`data-ent="d" data-id="${d.id}" data-f="start" aria-label="Start date"${d.due?` max="${d.due}"`:''}`,true)}</td>
    <td>${dateField('d-'+d.id+'-e',d.due,`data-ent="d" data-id="${d.id}" data-f="due" aria-label="Due date"${d.start?` min="${d.start}"`:''}`,true)}${oop?`<div class="cell-sub"><button class="chip c-w" data-act="panel-deliv" data-id="${d.id}" title="Open to fix the date or extend the phase">Outside phase dates</button></div>`:''}</td>
    <td style="min-width:160px">${personPicker('d-'+d.id+'-o',d.ownerId,`data-ent="d" data-id="${d.id}" data-f="ownerId" aria-label="Responsible"`,pm?.name||'')}</td>
    <td style="min-width:160px"><select id="d-${d.id}-st" data-ent="d" data-id="${d.id}" data-f="status" aria-label="Status">${statusOpts(D_STAT,d.status,DGLYPH)}</select>${o?'<div class="cell-sub"><span class="chip c-d">! Overdue</span></div>':!d.due?'<div class="cell-sub"><span class="chip c-u">No due date</span></div>':''}</td>
    <td class="nowrap"><span class="muted">${ts.length?`${ts.length-open} of ${ts.length} done`:'No tasks'}</span>${d.status==='Delivered'&&open?` <span class="chip c-w" title="Delivered while tasks are still open">${open} open</span>`:''}</td>
    <td class="act"><button class="openb" data-act="panel-deliv" data-id="${d.id}" aria-label="Open ${esc(d.name)}">${ICON.open} Open</button><button class="iconbtn del" data-act="del-deliv" data-id="${d.id}" aria-label="Delete ${esc(d.name)}" title="Delete">${ICON.del}</button></td></tr>`});
  return h+`</tbody></table></div><p class="hint" style="margin-top:6px">Changes save when you leave a field. Phases list only the phases of this project; add more on the Phases tab.</p>`;
}


/* ===== app/11-task-views.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- saved task views: configuration only, never copies of tasks ---------- */
const FIELDS={
  text:{label:'Task or project name',ops:['contains','not_contains'],val:'text'},
  project:{label:'Project',ops:['is','isnot'],val:'project',globalOnly:true},
  pm:{label:'Project PM',ops:['is','isnot'],val:'person'},
  assignee:{label:'Assignee',ops:['is','isnot','set','empty'],val:'person'},
  status:{label:'Status',ops:['is','isnot'],val:'status'},
  priority:{label:'Priority',ops:['is','isnot'],val:'priority'},
  phase:{label:'Phase',ops:['is','isnot'],val:'phase'},
  deliverable:{label:'Deliverable',ops:['is','isnot','set','empty'],val:'deliverable'},
  service:{label:'Discipline',ops:['is','isnot','set','empty'],val:'service'},
  source:{label:'Source',ops:['is','isnot'],val:'source'},
  due:{label:'Due date',ops:['overdue','today','this_week','next_7','next_30','before','after','on','empty','set'],val:'date'}};
const OPL={is:'is',isnot:'is not',set:'is set',empty:'is empty',contains:'contains',not_contains:'does not contain',overdue:'is overdue',today:'is today',this_week:'is this week (Mon–Sun)',next_7:'is in the next 7 days',next_30:'is in the next 30 days',before:'is before',after:'is after',on:'is on'};
const OPL_F={assignee:{set:'is assigned',empty:'is unassigned'},deliverable:{set:'is linked',empty:'is general (none)'},service:{set:'is set',empty:'is not set'},due:{empty:'is not set',set:'is set'}};
const opLabel=(f,o)=>(OPL_F[f]&&OPL_F[f][o])||OPL[o];
const NOVAL=['set','empty','overdue','today','this_week','next_7','next_30'];
const SORTF={due:'Due date',priority:'Priority',status:'Status',name:'Task name',project:'Project',assignee:'Assignee',phase:'Phase',deliverable:'Deliverable',service:'Discipline',source:'Source',updated:'Last updated',created:'Created'};
const COL2SORT={project:'project',deliverable:'deliverable',assignee:'assignee',status:'status',due:'due',priority:'priority',phase:'phase',service:'service',source:'source',updated:'updated',created:'created'};
const TCOLS={project:'Project',deliverable:'Deliverable',assignee:'Assignee',status:'Status',due:'Due',priority:'Priority',phase:'Phase',service:'Discipline',source:'Source',updated:'Updated',created:'Created'};
const GROUPS={status:'Status',assignee:'Assignee',project:'Project',phase:'Phase',deliverable:'Deliverable',none:'No grouping'};
const LAYOUTS={table:'Table',board:'Board',list:'List',calendar:'Calendar'};
const clone=o=>JSON.parse(JSON.stringify(o));
function defaultCfg(pid){return {layout:'table',filters:{mode:'simple',join:'and',groups:[{join:'and',rules:[]}]},sort:[{field:'due',dir:'asc'},{field:'priority',dir:'desc'}],group:pid?'deliverable':'status',columns:pid?['deliverable','assignee','status','due']:['project','deliverable','assignee','status','due'],showDone:false,includeArchived:false,tgroup:'none'}}
const CFG_KEYS=['layout','filters','sort','group','columns','showDone','includeArchived','tgroup'];
const cfgOf=v=>{const o={};CFG_KEYS.forEach(k=>{if(v[k]!==undefined)o[k]=clone(v[k])});return o};
function normCfg(c,pid){
  const d=defaultCfg(pid),o={};
  o.layout=LAYOUTS[c.layout]?c.layout:d.layout;
  const f=c.filters&&typeof c.filters==='object'?c.filters:d.filters;
  o.filters={mode:f.mode==='advanced'?'advanced':'simple',join:f.join==='or'?'or':'and',groups:arr(f.groups).filter(g=>g&&typeof g==='object').map(g=>({join:g.join==='or'?'or':'and',rules:arr(g.rules).filter(r=>r&&FIELDS[r.field]&&FIELDS[r.field].ops.includes(r.op)&&!(pid&&r.field==='project')).map(r=>({field:r.field,op:r.op,value:r.value==null?'':String(r.value)}))}))};
  if(!o.filters.groups.length)o.filters.groups=[{join:'and',rules:[]}];
  o.sort=arr(c.sort).filter(s=>s&&SORTF[s.field]&&!(pid&&s.field==='project')).map(s=>({field:s.field,dir:s.dir==='desc'?'desc':'asc'}));
  o.group=GROUPS[c.group]&&!(pid&&c.group==='project')?c.group:d.group;
  o.columns=arr(c.columns).filter((x,i,a)=>TCOLS[x]&&a.indexOf(x)===i&&!(pid&&x==='project'));
  if(!Array.isArray(c.columns))o.columns=d.columns;
  o.showDone=!!c.showDone;o.includeArchived=!pid&&!!c.includeArchived;
  // v1.8: grouping in the Table layout (older views have none: shown ungrouped, as before)
  o.tgroup=GROUPS[c.tgroup]&&!(pid&&c.tgroup==='project')?c.tgroup:'none';
  return o;
}
/* evaluation (relative dates are recalculated every time) */
const incomplete=r=>!NOVAL.includes(r.op)&&(r.value==null||String(r.value).trim()==='');
function ruleMatch(t,r){
  if(incomplete(r))return true; // a rule still being written doesn't hide anything
  const p=project(t.projectId),v=r.value,today=todayDN();
  const isop=(x)=>r.op==='is'?x===v:r.op==='isnot'?x!==v:r.op==='set'?!!x:r.op==='empty'?!x:true;
  switch(r.field){
    case 'text':{const hay=(t.name+' '+(p?p.name+' '+p.code:'')).toLowerCase(),q=String(v).toLowerCase().trim();if(!q)return true;return r.op==='contains'?hay.includes(q):!hay.includes(q)}
    case 'project':return isop(t.projectId);
    case 'pm':return isop(p?p.pmId:null);
    case 'assignee':return isop(t.assignedToId||null);
    case 'status':return isop(t.status);
    case 'priority':return isop(t.priority);
    case 'source':return isop(t.source);
    case 'phase':return isop(taskPhaseId(t));
    case 'deliverable':return isop(t.deliverableId||null);
    case 'service':return isop(t.serviceId||null);
    case 'due':{const x=t.due?iso2dn(t.due):null,wk0=today-dowMon(today);
      switch(r.op){case 'empty':return x==null;case 'set':return x!=null;case 'overdue':return x!=null&&x<today&&t.status!=='Done';case 'today':return x===today;case 'this_week':return x!=null&&x>=wk0&&x<=wk0+6;case 'next_7':return x!=null&&x>=today&&x<=today+7;case 'next_30':return x!=null&&x>=today&&x<=today+30;
        case 'before':return x!=null&&!!v&&x<iso2dn(v);case 'after':return x!=null&&!!v&&x>iso2dn(v);case 'on':return x!=null&&!!v&&x===iso2dn(v)}return true}
  }
  return true;
}
function cfgMatch(t,cfg){
  const gs=cfg.filters.groups.filter(g=>g.rules.length);if(!gs.length)return true;
  const gm=g=>g.join==='or'?g.rules.some(r=>ruleMatch(t,r)):g.rules.every(r=>ruleMatch(t,r));
  return cfg.filters.join==='or'?gs.some(gm):gs.every(gm);
}
const allRules=cfg=>(cfg.filters?cfg.filters.groups:[]).flatMap(g=>g.rules);
function evalView(cfg,pid){
  const doneAsked=allRules(cfg).some(r=>r.field==='status'&&r.op==='is'&&r.value==='Done');
  let list=(pid?tasksOf(pid):S.tasks.filter(t=>{const p=project(t.projectId);return p&&(cfg.includeArchived||!p.archived)}));
  list=list.filter(t=>(cfg.showDone||doneAsked||t.status!=='Done')&&cfgMatch(t,cfg));
  return sortByCfg(list,cfg);
}
function sortByCfg(list,cfg){
  const pr={High:2,Normal:1,Low:0};
  const key=(t,f)=>{switch(f){case 'due':return t.due?iso2dn(t.due):null;case 'priority':return pr[t.priority]??1;case 'status':return T_STAT.indexOf(t.status);case 'name':return t.name.toLowerCase();case 'project':return project(t.projectId)?.code||null;
    case 'assignee':return t.assignedToId?pname(t.assignedToId).toLowerCase():null;case 'phase':{const ph=taskPhaseId(t);return ph?phIdxId(ph):null}case 'deliverable':return t.deliverableId?(deliv(t.deliverableId)?.name||'').toLowerCase():null;case 'service':return service(t.serviceId)?service(t.serviceId).name.toLowerCase():null;case 'source':{const i=SOURCES.indexOf(t.source);return i<0?null:i}case 'updated':return t.updatedAt||null;case 'created':return t.createdAt||null}return 0};
  // no sort levels = creation order (task seq, then created time)
  const sorts=cfg.sort;
  return list.slice().sort((a,b)=>{for(const s of sorts){const x=key(a,s.field),y=key(b,s.field);if(x===y)continue;if(x==null)return 1;if(y==null)return -1;const c=typeof x==='string'&&typeof y==='string'?x.localeCompare(y,undefined,{numeric:true,sensitivity:'base'}):(x<y?-1:1);if(!c)continue;return s.dir==='desc'?-c:c}return ((a.seq||0)-(b.seq||0))||String(a.createdAt||'').localeCompare(String(b.createdAt||''))});
}
/* human summary of filters */
function valueLabel(r){
  const v=r.value;switch(FIELDS[r.field].val){
    case 'person':return pname(v)==='Unassigned'&&!person(v)?'(deleted person)':pname(v);
    case 'project':{const p=project(v);return p?p.code:'(deleted project)'}
    case 'phase':return phase(v)?phase(v).name:'(deleted phase)';
    case 'deliverable':{const d=deliv(v);return d?d.name:'(deleted deliverable)'}
    case 'service':return service(v)?service(v).name:'(deleted discipline)';
    case 'date':return v?fmt(v):'(no date)';
    case 'text':return `“${v}”`;
    default:return v}
}
function ruleText(r){return `${FIELDS[r.field].label} ${opLabel(r.field,r.op)}${NOVAL.includes(r.op)?'':incomplete(r)?' (no value yet)':' '+valueLabel(r)}`}
function cfgSummary(cfg){
  const gs=cfg.filters.groups.filter(g=>g.rules.length);let s;
  if(!gs.length)s='No filters';
  else if(gs.length===1)s=gs[0].rules.map(ruleText).join(gs[0].join==='or'?' or ':' · ');
  else s=gs.map(g=>'('+g.rules.map(ruleText).join(g.join==='or'?' or ':' and ')+')').join(cfg.filters.join==='or'?' or ':' and ');
  return s+(cfg.showDone?' · Done shown':'')+(cfg.layout==='table'&&cfg.tgroup&&cfg.tgroup!=='none'?` · grouped by ${GROUPS[cfg.tgroup].toLowerCase()}`:'');
}
/* references to deleted items: flagged, never removed silently */
function cfgIssues(cfg,pid){
  const out=[];
  allRules(cfg).forEach(r=>{const v=r.value;if(NOVAL.includes(r.op)||r.field==='text'||r.field==='due'||incomplete(r))return;
    const k=FIELDS[r.field].val;
    if(k==='person'&&!person(v))out.push(`${FIELDS[r.field].label} filter refers to a person who was removed`);
    if(k==='project'&&!project(v))out.push('Project filter refers to a project that was deleted');
    if(k==='phase'&&!phase(v))out.push('Phase filter refers to a phase that was deleted');
    if(k==='deliverable'&&(!deliv(v)||(pid&&deliv(v).projectId!==pid)))out.push('Deliverable filter refers to a deliverable that was deleted');
    if(k==='service'&&!service(v))out.push('Discipline filter refers to a discipline that was deleted')});
  return out;
}
/* scope + active view + temporary (unsaved) changes */
const scopeKeyOf=pid=>pid||'global';
const allKey=pid=>pid?'all:'+pid:'all';
const viewsFor=pid=>S.views.filter(v=>(v.projectId||null)===(pid||null));
const viewById=id=>S.views.find(v=>v.id===id);
function ctxOf(pid){
  const sk=scopeKeyOf(pid);let vid=prefs.activeView[sk]||'all';
  let view=vid==='all'?null:viewById(vid);if(vid!=='all'&&(!view||(view.projectId||null)!==(pid||null))){vid='all';view=null;prefs.activeView[sk]='all'}
  const key=view?view.id:allKey(pid),base=view?cfgOf(view):defaultCfg(pid);
  const draft=prefs.drafts[key];const cfg=draft?normCfg(draft,pid):clone(base);
  const dirty=!!draft&&cfgKey(draft,pid)!==cfgKey(base,pid);
  return {pid,sk,vid,view,key,base,cfg,dirty};
}
// switching between the simple and advanced editor is not a change to the view
const cfgKey=(c,pid)=>{const n=normCfg(c,pid);n.filters.mode='';return JSON.stringify(n)};
function setCfg(pid,fn,noRender){const c=ctxOf(pid);const d=clone(c.cfg);fn(d);const n=normCfg(d,pid);if(JSON.stringify(n)===JSON.stringify(normCfg(c.base,pid)))delete prefs.drafts[c.key];else prefs.drafts[c.key]=n;savePrefs();if(!noRender)render()}
const curPid=()=>ui.view==='project'?ui.pid:null;
const advShown=c=>c.cfg.filters.mode==='advanced'||!simpleCompatible(c.cfg)||cfgIssues(c.cfg,c.pid).length>0;
function deleteViews(ids){const k=new Set(ids);S.views=S.views.filter(v=>!k.has(v.id));S.favorites=S.favorites.filter(f=>!k.has(f.viewId));
  ids.forEach(id=>delete prefs.drafts[id]);Object.keys(prefs.activeView).forEach(sk=>{if(k.has(prefs.activeView[sk]))prefs.activeView[sk]='all'})}
function viewRefs(kind,id){return S.views.filter(v=>allRules(v).some(r=>FIELDS[r.field].val===kind&&r.value===id&&!NOVAL.includes(r.op)))}
function simpleRule(cfg,field){return cfg.filters.groups[0]?.rules.find(r=>r.field===field)||null}
function simpleValue(cfg,field){const r=simpleRule(cfg,field);if(!r)return '';
  if(field==='assignee'||field==='deliverable'||field==='service'){if(r.op==='set')return '__set';if(r.op==='empty')return '__empty'}
  if(field==='status'&&r.op==='isnot'&&r.value==='Done')return '__open';
  if(field==='due')return r.op;
  return r.value}
function setSimple(cfg,field,val){
  const g=cfg.filters.groups[0]||(cfg.filters.groups[0]={join:'and',rules:[]});g.rules=g.rules.filter(r=>r.field!==field);if(!val)return;
  let r;if(field==='text')r={field,op:'contains',value:val};
  else if(val==='__set')r={field,op:'set',value:''};else if(val==='__empty')r={field,op:'empty',value:''};
  else if(field==='status'&&val==='__open')r={field,op:'isnot',value:'Done'};
  else if(field==='due')r={field,op:val,value:''};
  else r={field,op:'is',value:val};
  g.rules.push(r);
}
/* the simple editor can show a filter set when it is one AND group with at most one supported rule per field */
function simpleCompatible(cfg){
  const gs=cfg.filters.groups.filter(g=>g.rules.length);if(gs.length>1)return false;if(!gs.length)return true;const g=gs[0];
  if(g.join==='or'&&g.rules.length>1)return false;const seen=new Set();
  return g.rules.every(r=>{if(seen.has(r.field))return false;seen.add(r.field);
    if(r.field==='text')return r.op==='contains';if(r.field==='due')return ['overdue','today','this_week','next_7','next_30','empty','set'].includes(r.op);
    if(r.field==='status')return r.op==='is'||(r.op==='isnot'&&r.value==='Done');
    if(['assignee','deliverable','service'].includes(r.field))return ['is','set','empty'].includes(r.op);return r.op==='is'});
}
function viewIssuesById(v){return cfgIssues(cfgOf(v),v.projectId||null)}


/* ===== app/12-tasks.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- Tasks (rendered from the active view) ---------- */
function renderTasksPage(){
  const c=ctxOf(null),list=evalView(c.cfg,null),open=list.filter(taskOpen),adv=advShown(c);
  let h=`<div class="pagehead"><h1>Tasks</h1><span class="eyebrow">${c.cfg.includeArchived?'Active and archived projects':'All active projects'}</span><span class="spacer"></span><button class="btn primary" data-act="new-task">+ New task</button></div>`;
  const sv=f=>simpleValue(c.cfg,f);
  const ks=(key,n,label,sub,pressed,alert)=>`<button class="ks${alert&&n?' alert':''}" ${adv||!key?'data-act="noop" aria-disabled="true"':`data-act="tchip" data-k="${key}" aria-pressed="${pressed}"`}><span class="n">${n}</span><span class="l"><b>${label}</b><span>${sub}</span></span></button>`;
  h+=`<div class="kstrip" aria-label="Summary of this view">${ks('',open.length,'Open tasks','in this view')}${ks('over',open.filter(isTaskOverdue).length,'Overdue','past due, not done',sv('due')==='overdue',true)}${ks('wait',open.filter(t=>t.status==='Waiting information').length,'Waiting information','blocked by input',sv('status')==='Waiting information')}${ks('unas',open.filter(t=>!t.assignedToId).length,'Unassigned','open, nobody assigned',sv('assignee')==='__empty')}</div>`;
  return h+tasksSection(null);
}
function viewTabs(c){
  const vs=viewsFor(c.pid),fav=id=>S.favorites.some(f=>f.viewId===id);
  let h=`<div class="vtabs" role="tablist" aria-label="Saved views"><button role="tab" class="vtab" data-act="view-select" data-id="all" aria-selected="${c.vid==='all'}">All tasks</button>`;
  vs.forEach(v=>{const iss=viewIssuesById(v).length;h+=`<button role="tab" class="vtab" data-act="view-select" data-id="${v.id}" aria-selected="${c.vid===v.id}" title="${esc(cfgSummary(cfgOf(v)))} · Right-click (or press Delete) for options" aria-keyshortcuts="Delete">${fav(v.id)?'<span class="favmark" aria-label="Favorite">★</span>':''}${esc(v.name)}<span class="lt">${LAYOUTS[v.layout]}</span>${iss?'<span class="chip c-w">Review</span>':''}</button>`});
  h+=`<button class="vtab add" data-act="view-new" data-pid="${c.pid||''}">+ New view</button><span class="spacer"></span>`;
  if(c.view){const f=fav(c.view.id);h+=`<button class="btn sm ghost star" data-act="view-star" data-id="${c.view.id}" aria-pressed="${f}" aria-label="${f?'Remove from Favorites':'Add to Favorites'}" title="${f?'Remove from Favorites':'Add to Favorites'}">${f?'★':'☆'} ${f?'Favorite':'Add to Favorites'}</button>${menuHTML('view',[{act:'view-rename',id:c.view.id,label:'Rename…'},{act:'view-dup',id:c.view.id,label:'Duplicate…'},{act:'view-del',id:c.view.id,label:'Delete view…',cls:'danger-t'}])}`}
  return h+'</div>';
}
function tasksSection(sc){
  const pid=sc&&sc.pid||null,c=ctxOf(pid),cfg=c.cfg,list=evalView(cfg,pid);ui.visible=list.map(t=>t.id);
  const scopeAll=pid?tasksOf(pid):S.tasks.filter(t=>{const p=project(t.projectId);return p&&(cfg.includeArchived||!p.archived)});
  let h=viewTabs(c);
  if(c.dirty)h+=`<div class="dirty" role="status"><span class="chip c-w">Unsaved changes</span><span class="muted">${c.view?`to “${esc(c.view.name)}”`:'to All tasks'}</span>${c.view?'<button class="btn sm primary" data-act="view-save">Save view</button>':''}<button class="btn sm" data-act="view-saveas" data-pid="${pid||''}">Save as new view</button><button class="btn sm ghost" data-act="view-reset">Reset changes</button></div>`;
  const grpOpts=Object.entries(GROUPS).filter(([k])=>!(pid&&k==='project')&&!(cfg.layout==='board'&&k==='none'));
  const grp=cfg.layout==='board'&&cfg.group==='none'?'status':cfg.group;
  h+=`<div class="toolbar tb-meta"><div class="seg" role="group" aria-label="Layout">${Object.entries(LAYOUTS).map(([k,l])=>`<button data-act="cfg-layout" data-v="${k}" aria-pressed="${cfg.layout===k}">${l}</button>`).join('')}</div>
   ${cfg.layout==='board'||cfg.layout==='list'?`<label class="flabel">Group by <select class="in" id="cfg-group-${pid||'g'}" data-cfg="group" style="width:auto">${grpOpts.map(([k,l])=>`<option value="${k}"${grp===k?' selected':''}>${l}</option>`).join('')}</select></label>`:cfg.layout==='table'?`<label class="flabel">Group by <select class="in" id="cfg-tgroup-${pid||'g'}" data-cfg="tgroup" style="width:auto">${Object.entries(GROUPS).filter(([k])=>!(pid&&k==='project')).map(([k,l])=>`<option value="${k}"${cfg.tgroup===k?' selected':''}>${l}</option>`).join('')}</select></label>`:''}
   <button class="btn sm" data-act="cfg-open" data-v="sort" aria-expanded="${ui.cfgOpen==='sort'}">Sort${cfg.sort.length?` · ${cfg.sort.map(s=>SORTF[s.field]).join(', ')}`:''}</button>
   <button class="btn sm" data-act="cfg-open" data-v="fields" aria-expanded="${ui.cfgOpen==='fields'}">Fields (${cfg.columns.length})</button>
   <label class="chk"><input type="checkbox" id="cfg-done-${pid||'g'}" data-cfg="showDone"${cfg.showDone?' checked':''}> Show done</label>
   ${pid?'':`<label class="chk"><input type="checkbox" id="cfg-arch" data-cfg="includeArchived"${cfg.includeArchived?' checked':''}> Include archived projects</label>`}
   ${filtersToggle('tasks',allRules(cfg).length,'cfg-clear-filters')}${tableMeta('tk',plural(list.length,'task'),cfg.layout==='table')}</div>`;
  if(fOpen('tasks'))h+=`<div id="fp-tasks">${filterBar(c)}</div>`;
  if(ui.cfgOpen==='sort')h+=sortPanel(c);
  if(ui.cfgOpen==='fields')h+=fieldsPanel(c);
  const iss=cfgIssues(cfg,pid);
  if(iss.length)h+=`<div class="pn-warn" role="status" style="margin-bottom:8px"><span><b>This view needs review.</b> ${esc([...new Set(iss)].join('; '))}. The filter is kept as it was, so results may be empty until you change it.</span><button class="btn sm" data-act="cfg-edit-filters">Edit filters</button></div>`;
  if(cfg.layout==='table')h+=bulkBarHTML(ui.visible);
  if(cfg.layout==='calendar')return h+`<div class="lgroup"><div class="lh">${newTaskForm(c,'tnew-name')}</div></div>`+(list.length||!scopeAll.length?'':`<p class="hint" style="margin:4px 0 8px">No tasks match this view. <button class="linkbtn" data-act="cfg-edit-filters">Edit filters</button></p>`)+tasksCalendar(list,c);
  if(!list.length){
    const none=!scopeAll.length;
    const body=none?`<div class="empty" style="margin-top:8px"><h2>No tasks yet</h2><p>Type a task name in the row above and press Enter. You can add several in a row.</p></div>`
      :`<div class="empty" style="margin-top:8px"><h2>No tasks match this view</h2><p>Filters: ${esc(cfgSummary(cfg))}</p><div class="row"><button class="btn" data-act="cfg-edit-filters">Edit filters</button>${c.dirty?'<button class="btn ghost" data-act="view-reset">Reset changes</button>':''}</div></div>`;
    if(cfg.layout==='board')return h+taskBoard([],c)+body;
    return h+(cfg.layout==='table'?taskTable([],c):taskList([],c))+body;
  }
  if(cfg.layout==='board')return h+taskBoard(list,c);
  if(cfg.layout==='list')return h+taskList(list,c);
  return h+taskTable(list,c);
}
function filterBar(c){
  const cfg=c.cfg,pid=c.pid,sid=f=>`sf-${f}-${pid||'g'}`;
  if(advShown(c)){
    if(ui.advOpen&&ui.advOpen[c.key])return advEditor(c);
    const n=allRules(cfg).length;
    return `<div class="filters advsum" role="search" aria-label="Filters"><span class="pill-on">Advanced filters</span><span class="advtxt" title="${esc(cfgSummary(cfg))}">${esc(cfgSummary(cfg))}</span>${impossibleGroup(cfg)?'<span class="chip c-w" title="A group requires one field to have several values at once (AND). Edit filters to switch it to OR.">Matches nothing</span>':''}<button class="btn sm" data-act="adv-edit" aria-expanded="false">Edit filters</button>${n?'<button class="btn sm ghost" data-act="cfg-clear-filters">Clear filters</button>':''}${simpleCompatible(cfg)&&!cfgIssues(cfg,pid).length?'<button class="btn sm ghost" data-act="adv-off">Use simple filters</button>':''}</div>`}
  const v=f=>simpleValue(cfg,f),on=f=>v(f)?' on':'';
  const n=allRules(cfg).length,moreN=['pm','priority','phase','deliverable','service','source'].filter(f=>v(f)).length;
  const delivList=pid?sortDelivs(delivsOf(pid)):(v('project')?sortDelivs(delivsOf(v('project'))):[]);
  let h=`<div class="filters" role="search" aria-label="Filters">
    <input class="in q${on('text')}" type="search" id="${sid('text')}" data-sf="text" placeholder="Search task${pid?'':', project name or code'}" aria-label="Search" value="${esc(v('text'))}" autocomplete="off">
    ${pid?'':`<select class="in${on('project')}" id="${sid('project')}" data-sf="project" aria-label="Project"><option value="">All projects</option>${projOpts(v('project'),S.projects.slice().sort(codeSort))}</select>`}
    <select class="in${on('assignee')}" id="${sid('assignee')}" data-sf="assignee" aria-label="Assignee"><option value="">Any assignee</option><option value="__set"${v('assignee')==='__set'?' selected':''}>Assigned</option><option value="__empty"${v('assignee')==='__empty'?' selected':''}>Unassigned</option>${peopleOpts(v('assignee'))}</select>
    <select class="in${on('status')}" id="${sid('status')}" data-sf="status" aria-label="Status"><option value="">Any status</option><option value="__open"${v('status')==='__open'?' selected':''}>Not done</option>${statusOpts(T_STAT,v('status'),TGLYPH)}</select>
    <select class="in${on('due')}" id="${sid('due')}" data-sf="due" aria-label="Due date"><option value="">Any due date</option>${[['overdue','Overdue'],['today','Due today'],['this_week','Due this week (Mon–Sun)'],['next_7','Next 7 days'],['next_30','Next 30 days'],['empty','No due date'],['set','Has a due date']].map(([k,l])=>`<option value="${k}"${v('due')===k?' selected':''}>${l}</option>`).join('')}</select>
    <button class="btn sm" data-act="more-sf" aria-expanded="${!!ui.moreSF}">More filters${moreN?` (${moreN})`:''}</button>
    <button class="btn sm ghost" data-act="adv-on">Advanced (AND / OR)</button>
    ${n?`<span class="pill-on">${plural(n,'filter')}</span><button class="btn sm" data-act="cfg-clear-filters">Clear filters</button>`:''}</div>`;
  if(ui.moreSF)h+=`<div class="filters" aria-label="More filters">
    <select class="in${on('pm')}" id="${sid('pm')}" data-sf="pm" aria-label="Project PM"><option value="">Any project PM</option>${peopleOpts(v('pm'))}</select>
    <select class="in${on('priority')}" id="${sid('priority')}" data-sf="priority" aria-label="Priority"><option value="">Any priority</option>${opts(PRIOS,v('priority'))}</select>
    <select class="in${on('phase')}" id="${sid('phase')}" data-sf="phase" aria-label="Phase"><option value="">Any phase</option>${pid?ppPhaseOpts(pid,v('phase')):phaseOpts(v('phase'))}</select>
    ${delivList.length?`<select class="in${on('deliverable')}" id="${sid('deliverable')}" data-sf="deliverable" aria-label="Deliverable"><option value="">Any deliverable</option><option value="__empty"${v('deliverable')==='__empty'?' selected':''}>General (no deliverable)</option>${delivList.map(d=>`<option value="${d.id}"${d.id===v('deliverable')?' selected':''}>${esc(d.name)}</option>`).join('')}</select>`:`<select class="in${on('deliverable')}" id="${sid('deliverable')}" data-sf="deliverable" aria-label="Deliverable"><option value="">Any deliverable</option><option value="__set"${v('deliverable')==='__set'?' selected':''}>Linked to a deliverable</option><option value="__empty"${v('deliverable')==='__empty'?' selected':''}>General (no deliverable)</option></select>`}
    <select class="in${on('service')}" id="${sid('service')}" data-sf="service" aria-label="Discipline"><option value="">Any discipline</option><option value="__empty"${v('service')==='__empty'?' selected':''}>No discipline</option>${S.services.map(s=>`<option value="${s.id}"${s.id===v('service')?' selected':''}>${esc(s.name)}</option>`).join('')}</select>
    <select class="in${on('source')}" id="${sid('source')}" data-sf="source" aria-label="Source"><option value="">Any source</option>${opts(SOURCES,v('source'))}</select>
    ${pid||v('project')?'':'<span class="hint">Choose a project to filter by a specific deliverable.</span>'}</div>`;
  return h;
}
function valueControl(r,c,gi,ri){
  const k=FIELDS[r.field].val,id=`ar-${c.pid||'g'}-${gi}-${ri}`,at=`id="${id}-v" class="in" data-rule="value" data-g="${gi}" data-r="${ri}" aria-label="Value"`;
  if(NOVAL.includes(r.op))return '';
  const sel=(inner)=>`<select ${at}><option value="">Choose…</option>${inner}</select>`;
  switch(k){
    case 'text':return `<input ${at} value="${esc(r.value)}" placeholder="Text">`;
    case 'person':return sel(peopleOpts(r.value)+(r.value&&!person(r.value)?`<option value="${esc(r.value)}" selected>(deleted person)</option>`:''));
    case 'project':return sel(projOpts(r.value,S.projects.slice().sort(codeSort))+(r.value&&!project(r.value)?`<option value="${esc(r.value)}" selected>(deleted project)</option>`:''));
    case 'status':return sel(statusOpts(T_STAT,r.value,TGLYPH));
    case 'priority':return sel(opts(PRIOS,r.value));
    case 'source':return sel(opts(SOURCES,r.value));
    case 'phase':return sel(phaseOpts(r.value)+(r.value&&!phase(r.value)?`<option value="${esc(r.value)}" selected>(deleted phase)</option>`:''));
    case 'service':return sel(S.services.map(s=>`<option value="${s.id}"${s.id===r.value?' selected':''}>${esc(s.name)}</option>`).join('')+(r.value&&!service(r.value)?`<option value="${esc(r.value)}" selected>(deleted discipline)</option>`:''));
    case 'deliverable':{const ds=c.pid?sortDelivs(delivsOf(c.pid)):S.deliverables.slice().sort((a,b)=>codeSort(project(a.projectId),project(b.projectId))||sortDelivs([a,b])[0]===a?-1:1);
      return sel(ds.map(d=>`<option value="${d.id}"${d.id===r.value?' selected':''}>${c.pid?'':esc(project(d.projectId).code)+' · '}${esc(d.name)}</option>`).join('')+(r.value&&!deliv(r.value)?`<option value="${esc(r.value)}" selected>(deleted deliverable)</option>`:''))}
    case 'date':return dateField(id+'-v',r.value,`data-rule="value" data-g="${gi}" data-r="${ri}" aria-label="Date"`,false);
  }
  return '';
}
function advEditor(c){
  const cfg=c.cfg,f=cfg.filters,ok=simpleCompatible(cfg),flds=Object.entries(FIELDS).filter(([k,x])=>!(c.pid&&x.globalOnly));
  let h=`<div class="adv" aria-label="Advanced filters"><div class="adv-h">Show tasks that match <select class="in" id="adv-join-${c.pid||'g'}" data-adv="join" aria-label="Combine groups" style="width:auto"><option value="and"${f.join==='and'?' selected':''}>all groups (AND)</option><option value="or"${f.join==='or'?' selected':''}>any group (OR)</option></select><span class="spacer"></span>${ok?'<button class="btn sm ghost" data-act="adv-off">Use simple filters</button>':''}<button class="btn sm primary" data-act="adv-close" aria-label="Close the filter editor (filters stay applied)">Done</button></div>`;
  f.groups.forEach((g,gi)=>{
    h+=`<div class="agroup"><div class="ag-h"><b>Group ${gi+1}</b> match <select class="in" id="adv-gj-${c.pid||'g'}-${gi}" data-adv="gjoin" data-g="${gi}" aria-label="Combine rules in group ${gi+1}" style="width:auto"><option value="and"${g.join==='and'?' selected':''}>all rules (AND)</option><option value="or"${g.join==='or'?' selected':''}>any rule (OR)</option></select><span class="spacer"></span>${f.groups.length>1?`<button class="btn sm ghost danger-t" data-act="group-del" data-g="${gi}">Remove group</button>`:''}</div>`;
    g.rules.forEach((r,ri)=>{const id=`ar-${c.pid||'g'}-${gi}-${ri}`;
      h+=`<div class="arule"><select class="in" id="${id}-f" data-rule="field" data-g="${gi}" data-r="${ri}" aria-label="Field">${flds.map(([k,x])=>`<option value="${k}"${k===r.field?' selected':''}>${x.label}</option>`).join('')}</select><select class="in" id="${id}-o" data-rule="op" data-g="${gi}" data-r="${ri}" aria-label="Condition">${FIELDS[r.field].ops.map(o=>`<option value="${o}"${o===r.op?' selected':''}>${opLabel(r.field,o)}</option>`).join('')}</select>${valueControl(r,c,gi,ri)}<button class="iconbtn del" data-act="rule-del" data-g="${gi}" data-r="${ri}" aria-label="Remove rule">${ICON.del}</button></div>`});
    if(!g.rules.length)h+='<p class="hint">No rules yet: this group matches every task.</p>';
    {const isF=g.rules.filter(r=>r.op==='is'&&!incomplete(r)).map(r=>r.field),dup=isF.find((f,i)=>isF.indexOf(f)!==i);
     if(g.join==='and'&&dup)h+=`<div class="pn-warn" role="status"><span>A task has only one ${esc(FIELDS[dup].label.toLowerCase())}, so “${esc(FIELDS[dup].label)} is …” rules joined with AND can never all be true and this group matches nothing.</span><button class="btn sm" data-act="gjoin-or" data-g="${gi}">Match any rule (OR)</button></div>`}
    h+=`<button class="btn sm" data-act="rule-add" data-g="${gi}">+ Add rule</button></div>`});
  return h+`<button class="btn sm" data-act="group-add">+ Add group</button><p class="hint">Relative dates such as “this week” are recalculated every time the view opens. “Done” closes the editor; the filters stay applied.</p></div>`;
}
function sortPanel(c){
  const cfg=c.cfg,fl=Object.entries(SORTF).filter(([k])=>!(c.pid&&k==='project'));
  return `<div class="cfgbox" aria-label="Sort"><b>Sort by</b>${cfg.sort.map((s,i)=>`<div class="arule"><span class="muted" style="min-width:52px">${i?'then by':'first'}</span><select class="in" id="srt-${c.pid||'g'}-${i}" data-sort="field" data-i="${i}" aria-label="Sort field ${i+1}" style="width:auto">${fl.map(([k,l])=>`<option value="${k}"${k===s.field?' selected':''}>${l}</option>`).join('')}</select><button class="btn sm" data-act="sort-dir" data-i="${i}" aria-label="Direction">${s.dir==='asc'?'↑ Ascending':'↓ Descending'}</button><button class="iconbtn" data-act="sort-move" data-i="${i}" data-d="-1"${i?'':' disabled'} aria-label="Move up">${ICON.up}</button><button class="iconbtn del" data-act="sort-del" data-i="${i}" aria-label="Remove sort level">${ICON.del}</button></div>`).join('')||'<p class="hint">No sort levels: tasks keep the order they were created in.</p>'}<button class="btn sm" data-act="sort-add">+ Add sort level</button></div>`;
}
function fieldsPanel(c){
  const cfg=c.cfg,avail=Object.keys(TCOLS).filter(k=>!(c.pid&&k==='project')),shown=cfg.columns,hidden=avail.filter(k=>!shown.includes(k));
  return `<div class="cfgbox" aria-label="Fields"><b>Fields shown</b> <span class="hint">Task name is always first. The same fields appear in Table columns, Board cards and List rows.</span>
    <div class="slist">${shown.map((k,i)=>`<div class="srow"><label class="chk grow"><input type="checkbox" id="col-${c.pid||'g'}-${k}" data-col="${k}" checked> ${TCOLS[k]}</label><button class="iconbtn" data-act="col-move" data-id="${k}" data-d="-1"${i?'':' disabled'} aria-label="Move ${TCOLS[k]} left">${ICON.up}</button><button class="iconbtn" data-act="col-move" data-id="${k}" data-d="1"${i<shown.length-1?'':' disabled'} aria-label="Move ${TCOLS[k]} right">${ICON.down}</button></div>`).join('')}
    ${hidden.map(k=>`<div class="srow"><label class="chk grow muted"><input type="checkbox" id="col-${c.pid||'g'}-${k}" data-col="${k}"> ${TCOLS[k]}</label></div>`).join('')}</div></div>`;
}
function defaultNewProject(){
  // prefer a project the current view can show (project / PM filters), then the last one used
  const c=ctxOf(null),list=[...new Set([ui.addProj,...allRules(c.cfg).filter(r=>r.field==='project'&&r.op==='is').map(r=>r.value),...activeProjects().map(p=>p.id)])].filter(id=>project(id)&&!project(id).archived);
  const ok=id=>{const b={id:'_new',name:'',projectId:id,deliverableId:null,status:'To Do',priority:'Normal',source:'Planned',serviceId:null,phaseId:null,due:null,assignedToId:project(id).pmId};return fitsCfg(b,c.cfg)||!!viewDefaults(b,new Set(),c.cfg)};
  return list.find(ok)||list[0]||'';
}
function newTaskForm(c,id){
  const pid=c.pid||defaultNewProject();
  if(!c.pid&&!pid)return `<span class="muted">Create a project first to add tasks.</span>`;
  return `<form class="nr" data-form="tnew" data-pid="${c.pid||''}"><input class="in nm" name="name" id="${id}" placeholder="+ New task: type a name and press Enter" maxlength="160" autocomplete="off" aria-label="New task name">${!c.pid?`<select class="in" name="projectId" id="${id}-proj" aria-label="Project for the new task" style="max-width:240px">${projOpts(pid)}</select>`:`<select class="in" name="deliverableId" id="${id}-deliv" aria-label="Deliverable for the new task" style="max-width:220px"><option value="">General project task</option>${delivOpts(pid,ui.qaDeliv&&deliv(ui.qaDeliv)?.projectId===pid?ui.qaDeliv:'')}</select>`}<button class="btn sm">Add</button></form>`;
}
function cellHTML(t,k,c){
  const p=project(t.projectId),d=t.deliverableId?deliv(t.deliverableId):null,over=isTaskOverdue(t),late=taskLate(t),ph=taskPhaseId(t);
  switch(k){
    case 'project':return `<td style="min-width:150px"><div class="pcell"><span class="code">${esc(p.code)}${p.archived?' · archived':''}</span><button class="plainbtn" data-act="panel-project" data-id="${p.id}">${esc(p.name)}</button></div></td>`;
    case 'deliverable':return `<td style="min-width:130px">${c.pid?`<select id="t-${t.id}-d" data-ent="t" data-id="${t.id}" data-f="deliverableId" aria-label="Deliverable"><option value="">General</option>${delivOpts(t.projectId,t.deliverableId)}</select>`:(d?`<button class="plainbtn" data-act="panel-deliv" data-id="${d.id}"><span class="dia-sw" style="--c:${phColor(d.phaseId)}"></span> ${esc(d.name)}</button>`:'<span class="muted">General</span>')}</td>`;
    case 'assignee':return `<td style="min-width:150px">${personPicker('t-'+t.id+'-a',t.assignedToId,`data-ent="t" data-id="${t.id}" data-f="assignedToId" aria-label="Assignee"`)}</td>`;
    case 'status':return `<td style="min-width:160px"><select class="st-pill" data-st="${esc(t.status)}" id="t-${t.id}-st" data-ent="t" data-id="${t.id}" data-f="status" aria-label="Status">${statusOpts(T_STAT,t.status,TGLYPH)}</select></td>`;
    case 'due':return `<td class="${over?'is-over':''}"><div class="due-c">${dateField('t-'+t.id+'-due',t.due,`data-ent="t" data-id="${t.id}" data-f="due" aria-label="Due date"`,true)}${over?'<span class="chip c-d od-b" title="Overdue: past due, not done">! <span class="od-t">Overdue</span></span>':''}${late?`<span class="chip c-w od-b" title="Later than the deliverable due date (${fmt(d.due)})">⚠ <span class="od-t">After deliverable</span></span>`:''}</div></td>`;
    case 'priority':return `<td><select id="t-${t.id}-pr" data-ent="t" data-id="${t.id}" data-f="priority" aria-label="Priority" style="min-width:90px">${opts(PRIOS,t.priority)}</select></td>`;
    case 'phase':return `<td style="min-width:150px">${t.deliverableId?`<span class="muted" title="From the deliverable">${ph?`<span class="sw" style="--c:${phColor(ph)}"></span> `:''}${esc(phName(ph))}</span>`:`<select id="t-${t.id}-ph" data-ent="t" data-id="${t.id}" data-f="phaseId" aria-label="Phase"><option value="">General (no phase)</option>${ppPhaseOpts(t.projectId,t.phaseId)}</select>`}</td>`;
    case 'service':return `<td style="min-width:120px"><select id="t-${t.id}-sv" data-ent="t" data-id="${t.id}" data-f="serviceId" aria-label="Discipline"><option value="">—</option>${S.services.map(s=>`<option value="${s.id}"${s.id===t.serviceId?' selected':''}>${esc(s.name)}</option>`).join('')}</select></td>`;
    case 'source':return `<td style="min-width:140px"><select id="t-${t.id}-so" data-ent="t" data-id="${t.id}" data-f="source" aria-label="Source">${opts(SOURCES,t.source)}</select></td>`;
    case 'updated':return `<td class="nowrap muted">${fmt((t.updatedAt||'').slice(0,10))}</td>`;
    case 'created':return `<td class="nowrap muted">${fmt((t.createdAt||'').slice(0,10))}</td>`;
  }
  return '<td></td>';
}
function metaText(t,k){
  const p=project(t.projectId),d=t.deliverableId?deliv(t.deliverableId):null,over=isTaskOverdue(t),ph=taskPhaseId(t);
  switch(k){
    case 'project':return `<span><span class="mono">${esc(p.code)}</span> ${esc(p.name)}</span>`;
    case 'deliverable':return d?`<span><span class="dia-sw" style="--c:${phColor(d.phaseId)}"></span> ${esc(d.name)}</span>`:'<span>General</span>';
    case 'assignee':return `<span class="${t.assignedToId?'':'muted'}">${esc(t.assignedToId?shortName(pname(t.assignedToId)):'Unassigned')}</span>`;
    case 'status':return `<span>${TGLYPH[t.status]} ${esc(t.status)}</span>`;
    case 'due':return t.due?`<span class="${over?'od':''}">${over?'! ':''}${fmt(t.due)}</span>`:'';
    case 'priority':return t.priority!=='Normal'?`<span class="${t.priority==='High'?'od':''}">${t.priority==='High'?'▲ ':''}${esc(t.priority)}</span>`:'';
    case 'phase':return ph?`<span><span class="sw" style="--c:${phColor(ph)}"></span> ${esc(phName(ph))}</span>`:'';
    case 'service':return service(t.serviceId)?`<span>${esc(service(t.serviceId).name)}</span>`:'';
    case 'source':return t.source!=='Planned'?`<span>${esc(t.source)}</span>`:'';
    case 'updated':return `<span>Updated ${fmt((t.updatedAt||'').slice(0,10))}</span>`;
    case 'created':return `<span>Created ${fmt((t.createdAt||'').slice(0,10))}</span>`;
  }
  return '';
}
function taskTable(list,c){
  const full=list;list=tkGroupOrder(full,c);
  const cols=c.cfg.columns,ids=list.map(t=>t.id),all=ids.length&&ids.every(i=>ui.sel.has(i));
  const srt=c.cfg.sort,hs=(f,l,cl)=>{const i=srt.findIndex(s=>s.field===f),s=srt[i];return `<th class="${cl||''}" aria-sort="${i===0?(s.dir==='desc'?'descending':'ascending'):'none'}"><button class="thsort${i===0?' on':''}" id="tsort-${f}" data-act="tsort" data-f="${f}" title="Sort by ${esc(l)}${i===0?' (click to reverse)':''}">${l}<span class="sar" aria-hidden="true">${i===0?(s.dir==='desc'?'↓':'↑'):i>0?`<sup>${i+1}</sup>`:'↕'}</span></button></th>`};
  const tw=tsCfg('tk').name.wrap;if(tw)setTimeout(tkGrowAll,0);
  const rowOf=t=>{const sel=ui.panel&&ui.panel.type==='task'&&ui.panel.id===t.id;
    return `<tr data-trow="${t.id}" tabindex="0" class="trow${isTaskOverdue(t)?' r-over':''}${t.status==='Done'?' tr-done':''}${sel?' sel':''}"><td class="ck"><input type="checkbox" data-tsel="${t.id}"${ui.sel.has(t.id)?' checked':''} aria-label="Select ${esc(t.name)}"></td>
    <td class="tname c-name"><div class="nmrow">${t.priority==='High'?'<span class="prio-hi" title="High priority" aria-label="High priority">▲</span>':''}${tw?`<textarea class="tnm-wrap" rows="1" id="t-${t.id}-name" data-ent="t" data-id="${t.id}" data-f="name" maxlength="160" aria-label="Task name"${t.wfStepId?' readonly title="Workflow task: its name comes from Settings → Company workflow"':''}>${esc(t.name)}</textarea>`:`<input id="t-${t.id}-name" data-ent="t" data-id="${t.id}" data-f="name" value="${esc(t.name)}" aria-label="Task name"${t.wfStepId?' readonly title="Workflow task: its name comes from Settings → Company workflow"':''}>`}</div></td>${cols.map(k=>cellHTML(t,k,c).replace(/^<td( class="([^"]*)")?/,(m,a,cl)=>`<td class="${cl?cl+' ':''}c-${k}"`)).join('')}
    <td class="act c-open"><button class="openb" id="to-${t.id}" data-act="panel-task" data-id="${t.id}" aria-label="Open ${esc(t.name)}">${ICON.open} Open</button></td></tr>`};
  return `<div class="twrap tk-shell" id="tk-shell" style="${tsShellStyle('tk')}"><table class="tbl edit tt${tsWrapCls('tk')}" id="tk-table"><colgroup><col class="tk-ck"><col class="tk-name">${cols.map(k=>`<col class="tk-${k}">`).join('')}<col class="tk-open"></colgroup><thead><tr><th class="ck"><input type="checkbox" id="tsel-all" data-ids="${ids.join(',')}"${all?' checked':''} aria-label="Select all shown tasks"${ids.length?'':' disabled'}></th>${hs('name','Task','c-name')}${cols.map(k=>COL2SORT[k]?hs(COL2SORT[k],TCOLS[k],'c-'+k):`<th class="c-${k}">${TCOLS[k]}</th>`).join('')}<th class="act c-open"><span class="sr">Open</span></th></tr></thead>
  <tbody><tr class="newrow"><td></td><td colspan="${cols.length+2}">${newTaskForm(c,'tnew-name')}</td></tr>${tkRows(full,c,rowOf)}</tbody></table></div>`;
}
/* v1.8: Table grouping (Notion / Plane "Group by" in a table); collapsed groups are a personal preference per view */
function tkGroups(list,c){const g=c.cfg.tgroup;if(!g||g==='none'||c.cfg.layout!=='table')return null;return groupDefs(list,{...c,cfg:{...c.cfg,group:g}},false).map(d=>({...d,ts:list.filter(t=>groupVal(t,g)===d.v)})).filter(d=>d.ts.length)}
function tkGroupOrder(list,c){const gs=tkGroups(list,c);if(!gs)return list;const col=tgCollapsed(c);const out=gs.flatMap(d=>col.has(d.v)?[]:d.ts);ui.visible=out.map(t=>t.id);return out}
function tgCollapsed(c){const m=prefs.tgCol||{};return new Set(m[c.key+'|'+c.cfg.tgroup]||[])}
function tkRows(list,c,rowOf){
  const gs=tkGroups(list,c);if(!gs)return list.map(rowOf).join('');
  const col=tgCollapsed(c),span=c.cfg.columns.length+2;
  return gs.map(d=>{const shut=col.has(d.v),gid='tg-'+(d.v||'none').replace(/[^a-z0-9_-]/gi,'');
    return `<tr class="tgrp"><td class="ck"></td><td colspan="${span}"><button class="tg-btn" id="${gid}" data-act="tgrp-toggle" data-v="${esc(d.v)}" aria-expanded="${!shut}"><span class="car" aria-hidden="true">${SICON.caret}</span>${d.color?`<span class="sw" style="--c:${d.color}"></span>`:''}<span class="tg-l">${esc(d.label)}</span><span class="tg-n">${d.ts.length}</span></button></td></tr>${shut?'':d.ts.map(rowOf).join('')}`}).join('');
}
const GFIELD={status:'status',assignee:'assignedToId',project:'projectId',phase:'phaseId',deliverable:'deliverableId'};
function groupVal(t,g){return g==='status'?t.status:g==='assignee'?(t.assignedToId||''):g==='project'?t.projectId:g==='phase'?(taskPhaseId(t)||''):g==='deliverable'?(t.deliverableId||''):''}
function groupDefs(list,c,board){
  const g=c.cfg.group==='none'&&board?'status':c.cfg.group,pid=c.pid,has=v=>list.some(t=>groupVal(t,g)===v);
  if(g==='status')return T_STAT.filter(s=>s!=='Done'||c.cfg.showDone||has('Done')||!board).filter(s=>board||has(s)).map(s=>({v:s,label:`${TGLYPH[s]} ${s}`}));
  if(g==='assignee'){const ps=peopleSorted().filter(p=>board||has(p.id));return [...(board||has('')?[{v:'',label:'Unassigned'}]:[]),...ps.map(p=>({v:p.id,label:p.name,person:true}))]}
  if(g==='project'){const ids=new Set(list.map(t=>t.projectId));return S.projects.filter(p=>ids.has(p.id)).sort(codeSort).map(p=>({v:p.id,label:`${p.code} · ${p.name}`,proj:true}))}
  if(g==='phase'){const phs=pid?ppOf(pid).map(pp=>pp.phaseId):S.phases.filter(ph=>has(ph.id)||(board&&ph.active)).map(ph=>ph.id);return [...phs.filter(id=>board||has(id)).map(id=>({v:id,label:phName(id),color:phColor(id)})),...(has('')||board?[{v:'',label:'General (no phase)'}]:[])]}
  if(g==='deliverable'){const ds=pid?sortDelivs(delivsOf(pid)):sortDelivs(S.deliverables.filter(d=>has(d.id)));return [...ds.filter(d=>board||has(d.id)).map(d=>({v:d.id,label:pid?d.name:`${project(d.projectId).code} · ${d.name}`,color:phColor(d.phaseId),deliv:true})),...(has('')||board?[{v:'',label:'General (no deliverable)'}]:[])]}
  return [{v:'',label:'All tasks'}];
}
function taskBoard(list,c){
  const g=c.cfg.group==='none'?'status':c.cfg.group,cols=groupDefs(list,c,true),field=GFIELD[g];
  if(!cols.length)return `<div class="empty"><h2>No columns to show</h2></div>`;
  return `<div class="board-wrap"><div class="board">${cols.map(col=>{
    const ts=list.filter(t=>groupVal(t,g)===col.v),key=`${field}:${col.v}`,adding=ui.colAdd===key;
    const head=col.person?`<button class="plainbtn" data-act="person-filter" data-id="${col.v}" title="Show only ${esc(col.label)}">${esc(col.label)}</button>`:col.proj?`<button class="plainbtn" data-act="panel-project" data-id="${col.v}">${esc(col.label)}</button>`:col.deliv?`<button class="plainbtn" data-act="panel-deliv" data-id="${col.v}"><span class="dia-sw" style="--c:${col.color}"></span> ${esc(col.label)}</button>`:`${col.color?`<span class="sw" style="--c:${col.color}"></span>`:''}${esc(col.label)}`;
    const needProj=!c.pid&&!['projectId','deliverableId'].includes(field),dp=c.pid||(field==='projectId'?col.v:defaultNewProject());
    return `<section class="bcol" data-gfield="${field}" data-gval="${esc(col.v)}" aria-label="${esc(col.label)}"><div class="bh">${head}<span class="n">${ts.length}</span></div>${ts.map(t=>cardHTML(t,c,g)).join('')||'<p class="bempty">No tasks</p>'}
     ${adding?`<form class="badd" data-form="tcol" data-field="${field}" data-val="${esc(col.v)}" data-pid="${c.pid||''}"><input class="in" name="name" id="badd-name" placeholder="Task name, then Enter" maxlength="160" autocomplete="off" aria-label="New task name">${needProj?`<select class="in" name="projectId" aria-label="Project">${projOpts(dp)}</select>`:''}<div style="display:flex;gap:6px"><button class="btn sm primary">Add</button><button type="button" class="btn sm ghost" data-act="badd-cancel">Done</button></div></form>`:(!c.pid&&!activeProjects().length?'':`<button class="bplus" data-act="badd" data-k="${esc(key)}">+ Add task</button>`)}</section>`}).join('')}</div></div>`;
}
function moveSelect(t,g){
  const id=`cm-${t.id}`,lab=`aria-label="${GROUPS[g]} of ${esc(t.name)}"`;
  if(g==='assignee')return `<select class="csel" id="${id}" data-ent="t" data-id="${t.id}" data-f="assignedToId" ${lab}><option value="">Unassigned</option>${peopleOpts(t.assignedToId)}</select>`;
  if(g==='project')return `<select class="csel" id="${id}" data-ent="t" data-id="${t.id}" data-f="projectId" ${lab}>${projOpts(t.projectId,S.projects.filter(x=>!x.archived||x.id===t.projectId).sort(codeSort))}</select>`;
  if(g==='phase')return t.deliverableId?'':`<select class="csel" id="${id}" data-ent="t" data-id="${t.id}" data-f="phaseId" ${lab}><option value="">General (no phase)</option>${ppPhaseOpts(t.projectId,t.phaseId)}</select>`;
  if(g==='deliverable')return `<select class="csel" id="${id}" data-ent="t" data-id="${t.id}" data-f="deliverableId" ${lab}><option value="">General</option>${delivOpts(t.projectId,t.deliverableId)}</select>`;
  return `<select class="csel" id="${id}" data-ent="t" data-id="${t.id}" data-f="status" ${lab}>${statusOpts(T_STAT,t.status,TGLYPH)}</select>`;
}
function cardHTML(t,c,g){
  const over=isTaskOverdue(t),sel=ui.panel&&ui.panel.type==='task'&&ui.panel.id===t.id,skip={status:'status',assignee:'assignee',project:'project',phase:'phase',deliverable:'deliverable'}[g];
  const meta=c.cfg.columns.filter(k=>k!==skip).map(k=>metaText(t,k)).filter(Boolean).join('');
  return `<article class="card${over?' over':''}${t.status==='Done'?' done':''}${sel?' sel':''}" draggable="true" data-tid="${t.id}" tabindex="0" aria-label="${esc(t.name)}"><button class="cn" data-act="panel-task" data-id="${t.id}">${t.priority==='High'?'<span class="prio-hi" aria-label="High priority">▲</span> ':''}${esc(t.name)}</button>${meta?`<div class="cf">${meta}</div>`:''}${moveSelect(t,g)}</article>`;
}
function taskList(list,c){
  const g=c.cfg.group,defs=g==='none'?[{v:'',label:'All tasks'}]:groupDefs(list,c,false);
  let h=`<div class="lgroup"><div class="lh">${newTaskForm(c,'tnew-name')}</div></div>`;
  defs.forEach(d=>{const ts=g==='none'?list:list.filter(t=>groupVal(t,g)===d.v);if(!ts.length)return;
    const title=d.person?`<button class="plainbtn" data-act="person-filter" data-id="${d.v}" title="Show only ${esc(d.label)}">${esc(d.label)}</button>`:d.proj?`<button class="plainbtn" data-act="panel-project" data-id="${d.v}">${esc(d.label)}</button>`:d.deliv?`<button class="plainbtn" data-act="panel-deliv" data-id="${d.v}"><span class="dia-sw" style="--c:${d.color}"></span> ${esc(d.label)}</button>`:`${d.color?`<span class="sw" style="--c:${d.color}"></span>`:''}${esc(d.label)}`;
    h+=`<section class="lgroup"><div class="lh">${title}<span class="n">${ts.length}</span></div>${ts.map(t=>{const sel=ui.panel&&ui.panel.type==='task'&&ui.panel.id===t.id;
      const meta=c.cfg.columns.filter(k=>k!=='status'&&k!==g).map(k=>metaText(t,k)).filter(Boolean).join('');
      return `<div class="lrow${t.status==='Done'?' done':''}${sel?' sel':''}"><select class="st-sel" id="ls-${t.id}" data-ent="t" data-id="${t.id}" data-f="status" aria-label="Status of ${esc(t.name)}">${statusOpts(T_STAT,t.status,TGLYPH)}</select><div class="lname">${t.priority==='High'?'<span class="prio-hi" aria-label="High priority">▲</span>':''}<button class="plainbtn" data-act="panel-task" data-id="${t.id}">${esc(t.name)}</button></div><div class="lmeta">${meta}</div></div>`}).join('')}</section>`});
  return h;
}
function bulkBarHTML(vis){
  const n=vis.filter(i=>ui.sel.has(i)).length;if(!n)return '';
  return `<div class="bulk" role="region" aria-label="Bulk actions"><b>${plural(n,'task')} selected</b><select class="in" id="bulk-status" aria-label="Set status for selected tasks"><option value="">Set status…</option>${statusOpts(T_STAT,'',TGLYPH)}</select><select class="in" id="bulk-assign" aria-label="Assign selected tasks"><option value="">Assign to…</option><option value="__none">Unassigned</option>${peopleOpts('')}</select><button class="btn sm ghost danger-t" data-act="bulk-del">Delete…</button><button class="btn sm ghost" data-act="bulk-clear">Clear selection</button></div>`;
}
/* board moves keep project / phase / deliverable relations valid */
function moveTask(t,field,val){
  const undo=snapshot([t]);let note='';
  if(field==='projectId'){if(val===t.projectId)return;const had=!!t.deliverableId;setTaskField(t,'projectId',val);note=`Moved to ${project(val).code}${had?'. Its deliverable link was cleared; choose a deliverable from the new project if it applies':''}`;
    if(ui.panel&&ui.panel.type==='task'&&ui.panel.id===t.id&&had)ui.panelNote='Project changed, so the deliverable link was cleared. Choose a deliverable from this project if it applies.'}
  else if(field==='assignedToId'){val=val||null;if(val===(t.assignedToId||null))return;setTaskField(t,'assignedToId',val);note=`${t.name} → ${val?pname(val):'Unassigned'}`}
  else if(field==='phaseId'){val=val||null;if(val===(taskPhaseId(t)||null))return;
    if(t.deliverableId){toast(`“${t.name}” takes its phase from its deliverable (${deliv(t.deliverableId).name}). Change the deliverable instead.`,'err');render();return}
    if(val&&!ppFor(t.projectId,val)){toast(`${project(t.projectId).code} doesn’t use ${phName(val)}. Add the phase to the project first.`,'err');render();return}
    setTaskField(t,'phaseId',val);note=`${t.name} → ${val?phName(val):'General (no phase)'}`}
  else if(field==='deliverableId'){val=val||null;if(val===(t.deliverableId||null))return;
    if(val&&deliv(val).projectId!==t.projectId){toast(`That deliverable belongs to ${project(deliv(val).projectId).code}. Move the task to that project first.`,'err');render();return}
    setTaskField(t,'deliverableId',val);note=`${t.name} → ${val?deliv(val).name:'General'}`}
  else{if(val===t.status)return;setTaskField(t,'status',val);note=`${t.name}: ${TGLYPH[val]} ${val}`}
  save();render();toast(note,'',undo);
}

/* ---------- view dialogs ---------- */
function openViewDialog(mode,pid,vid){
  const v=vid?viewById(vid):null,c=ctxOf(pid||null);
  const title={new:'New view',saveas:'Save as new view',rename:'Rename view',dup:'Duplicate view'}[mode];
  const name=mode==='rename'?v.name:mode==='dup'?`${v.name} (copy)`:'';
  const p=pid?project(pid):null;
  openModal(`<form data-form="view-name" data-mode="${mode}" data-pid="${pid||''}" data-id="${vid||''}" novalidate><div class="m-head"><div><div class="eyebrow">${p?`<span class="mono">${esc(p.code)}</span> · ${esc(p.name)}`:'All projects'}</div><h2>${title}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
    <div class="fgrid"><label class="fld span2"><span class="lb">Name</span><input class="in" name="name" value="${esc(name)}" maxlength="80" placeholder="e.g. Ready to review" autocomplete="off"><em class="err"></em></label>
    ${mode==='new'||mode==='saveas'?`<label class="fld"><span class="lb">Layout</span><select class="in" name="layout">${Object.entries(LAYOUTS).map(([k,l])=>`<option value="${k}"${k===c.cfg.layout?' selected':''}>${l}</option>`).join('')}</select></label>`:''}
    ${mode==='new'?`<div class="fld"><span class="lb">Start from</span><label class="chk"><input type="radio" name="start" value="current" checked> Current filters, sort and fields</label><label class="chk"><input type="radio" name="start" value="blank"> A blank view</label></div>`:''}</div>
    ${mode==='saveas'||mode==='new'?`<p class="hint">Current filters: ${esc(cfgSummary(c.cfg))}.</p>`:''}
    <p class="hint">${p?'This view always shows only this project’s tasks.':'This view covers all projects.'} Views are personal: they are saved for you in this workspace and other users don’t see them.</p>
    <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">${mode==='rename'?'Rename':'Save view'}</button></div></form>`);
}

/* ---------- Favorites ---------- */
function renderFavorites(){
  let h=`<div class="pagehead"><h1>Favorites</h1><span class="spacer"></span></div><p class="note" style="margin-bottom:12px">Shortcuts to saved task views. Star a view in Tasks or in a project’s Tasks tab to add it here. Favorites are personal: they are saved for you in this workspace and other users don’t see them.</p>`;
  const favs=S.favorites.map(f=>({f,v:viewById(f.viewId)})).filter(x=>x.v);
  if(!favs.length)return h+`<div class="empty"><h2>No favorites yet</h2><p>Open Tasks, save a view, then select “Add to Favorites”.</p><div class="row"><button class="btn" data-act="nav" data-to="tasks">Open Tasks</button></div></div>`;
  h+=`<ol class="favlist">${favs.map(({f,v},i)=>{const p=v.projectId?project(v.projectId):null,iss=viewIssuesById(v),n=evalView(cfgOf(v),v.projectId||null).length;
    return `<li class="favrow"><span class="favstar" aria-hidden="true">★</span><div class="favmain"><button class="plainbtn favname" data-act="fav-open" data-id="${v.id}">${esc(v.name)}</button>
      <div class="favmeta"><span class="chip c-n">${LAYOUTS[v.layout]}</span><span>${p?`<span class="mono">${esc(p.code)}</span> ${esc(p.name)}${p.archived?' <span class="chip c-w">Archived project</span>':''}`:'All projects'}</span><span class="muted">${plural(n,'task')}</span>${iss.length?'<span class="chip c-w">Needs review</span>':''}</div>
      <div class="favsum">${esc(cfgSummary(cfgOf(v)))}</div></div>
      <div class="favacts"><button class="iconbtn" data-act="fav-move" data-id="${f.id}" data-d="-1"${i?'':' disabled'} aria-label="Move ${esc(v.name)} up">${ICON.up}</button><button class="iconbtn" data-act="fav-move" data-id="${f.id}" data-d="1"${i<favs.length-1?'':' disabled'} aria-label="Move ${esc(v.name)} down">${ICON.down}</button><button class="btn sm ghost" data-act="view-star" data-id="${v.id}" aria-label="Remove ${esc(v.name)} from Favorites">Remove</button></div></li>`}).join('')}</ol>`;
  return h;
}
function openView(vid){
  const v=viewById(vid);if(!v)return;
  if(v.projectId){prefs.activeView[v.projectId]=v.id;savePrefs();ui.panel=null;ui.panelStack=[];go('p-'+v.projectId,{tab:'tasks'})}
  else{prefs.activeView.global=v.id;savePrefs();go('tasks')}
}
/* legend popover (hidden by default; same content and colours as Settings) */
function legendCtl(){
  const items=S.phases.filter(p=>p.active||S.projectPhases.some(x=>x.phaseId===p.id));
  return `<div class="legend-wrap"><button class="btn sm" id="legend-btn" data-act="legend" aria-expanded="${!!ui.legendOpen}" aria-controls="legend-pop" aria-label="Legend: phase colours and status symbols">${ICON.info} Legend</button>
  <div class="legend-pop" id="legend-pop" role="dialog" aria-label="Timeline legend" tabindex="-1"${ui.legendOpen?'':' hidden'}><div class="lp-h"><b>Legend</b><button class="iconbtn" data-act="legend" aria-label="Close legend">✕</button></div>
   <h3>Phases</h3><ul>${items.map(p=>`<li><i class="lg-bar" style="--c:${p.color}"></i>${esc(p.name)}</li>`).join('')}</ul>
   <h3>Phase status</h3><ul><li><i class="lg-bar done" style="--c:var(--muted)"></i>✓ Completed</li><li><i class="lg-bar hold" style="--c:var(--muted)"></i>‖ On hold</li><li><i class="lg-ic over">!</i> Late: end date passed, not Completed</li><li><span class="mono">‹ ›</span> Continues outside the window</li></ul>
   <h3>Deliverables</h3><ul><li><i class="dia-sw" style="--c:var(--muted)"></i> Due date (colour of its phase)</li><li><i class="lg-ic done">✓</i> Delivered</li><li><i class="lg-ic over">!</i> Overdue</li><li><span class="cl" style="position:static;margin:0;display:inline-flex">4</span> Several deliverables close together</li></ul>
   <p class="hint">Drag a bar to move a phase, its ends to change dates; drag a diamond to change a due date. Or select one and use ← →.</p></div></div>`;
}
function setLegend(open){ui.legendOpen=open;document.querySelectorAll('.legend-pop').forEach(p=>{p.hidden=!open});document.querySelectorAll('[data-act=legend]#legend-btn').forEach(b=>b.setAttribute('aria-expanded',String(open)));if(open){const p=document.getElementById('legend-pop');if(p)p.focus()}}
function newTaskFocus(){
  const i=document.getElementById('tnew-name');if(i){i.focus();i.scrollIntoView({block:'center'});return}
  const c=document.querySelector('.bcol');if(c){ui.colAdd=`${c.dataset.gfield}:${c.dataset.gval}`;ui.focusAfter='badd-name';render()}
}
/* right-click (or the context-menu key / Shift+F10) on a saved view tab: rename, duplicate, favorite, delete */
let ctxFrom=null;
function ctxMenuEl(){let m=document.getElementById('ctxmenu');if(!m){m=document.createElement('div');m.id='ctxmenu';m.className='ctxm';m.setAttribute('role','menu');m.hidden=true;document.body.appendChild(m)}return m}
function closeCtx(focusBack){const m=document.getElementById('ctxmenu');if(!m||m.hidden)return false;m.hidden=true;if(focusBack&&ctxFrom&&document.contains(ctxFrom))ctxFrom.focus();return true}
function openCtx(t,x,y){
  const v=viewById(t.dataset.id);if(!v)return;hideMenus();ctxFrom=t;
  const fav=S.favorites.some(f=>f.viewId===v.id),m=ctxMenuEl();
  m.setAttribute('aria-label',`Actions for view ${v.name}`);
  m.innerHTML=`<div class="ctx-h">${esc(v.name)}</div><button role="menuitem" data-act="view-rename" data-id="${v.id}">Rename…</button><button role="menuitem" data-act="view-dup" data-id="${v.id}">Duplicate…</button><button role="menuitem" data-act="view-star" data-id="${v.id}">${fav?'Remove from Favorites':'Add to Favorites'}</button><button role="menuitem" class="danger-t" data-act="view-del" data-id="${v.id}">Delete view…</button>`;
  m.hidden=false;
  if(x==null){const r=t.getBoundingClientRect();x=r.left;y=r.bottom+4}
  const r=m.getBoundingClientRect();m.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+'px';m.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+'px';
  m.querySelector('button').focus();
}
document.addEventListener('contextmenu',e=>{
  const t=e.target.closest&&e.target.closest('.vtab[data-act=view-select]');
  if(!t||t.dataset.id==='all'||!viewById(t.dataset.id)){closeCtx();return}
  e.preventDefault();const kb=!e.clientX&&!e.clientY;openCtx(t,kb?null:e.clientX,kb?null:e.clientY);
});
document.addEventListener('keydown',e=>{
  const m=document.getElementById('ctxmenu');
  if(m&&!m.hidden&&m.contains(e.target)){
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const bs=[...m.querySelectorAll('button')],i=bs.indexOf(e.target);bs[(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length].focus()}
    else if(e.key==='Tab'){e.preventDefault();closeCtx(true)}
    return}
  const t=e.target.closest&&e.target.closest('.vtab[data-act=view-select]');
  if(t&&t.dataset.id!=='all'&&e.key==='Delete'){e.preventDefault();const b=document.createElement('button');b.dataset.act='view-del';b.dataset.id=t.dataset.id;b.hidden=true;document.body.appendChild(b);b.click();b.remove()}
});
document.addEventListener('scroll',()=>closeCtx(),true);
window.addEventListener('blur',()=>closeCtx());
/* New tasks created inside a filtered view get values that keep them visible in it.
   Fields the person chose explicitly (board column, deliverable picked in the form) are kept.
   Status: the least advanced status the view allows (To Do → In progress → Waiting → QA → Done). */
function fitsCfg(t,cfg){const doneAsked=allRules(cfg).some(r=>r.field==='status'&&r.op==='is'&&r.value==='Done');return (cfg.showDone||doneAsked||t.status!=='Done')&&cfgMatch(t,cfg)}
function viewDefaults(base,fixed,cfg){
  const rules=allRules(cfg).filter(r=>!incomplete(r));if(!rules.length)return null;
  const used=new Set(rules.map(r=>r.field)),is=f=>rules.filter(r=>r.field===f&&r.op==='is').map(r=>r.value);
  const cand={},add=(k,v)=>{(cand[k]=cand[k]||[]);if(!cand[k].includes(v))cand[k].push(v)};
  const today=todayDN();
  if(used.has('status')&&!fixed.has('status'))T_STAT.forEach(s=>add('status',s));
  if(used.has('assignee')&&!fixed.has('assignedToId')){is('assignee').filter(person).forEach(v=>add('assignedToId',v));add('assignedToId',base.assignedToId||null);peopleSorted().forEach(p=>add('assignedToId',p.id));add('assignedToId',null)}
  if(used.has('priority')&&!fixed.has('priority')){is('priority').forEach(v=>add('priority',v));['Normal','High','Low'].forEach(v=>add('priority',v))}
  if(used.has('source')&&!fixed.has('source')){is('source').forEach(v=>add('source',v));SOURCES.forEach(v=>add('source',v))}
  if(used.has('service')&&!fixed.has('serviceId')){is('service').filter(service).forEach(v=>add('serviceId',v));add('serviceId',null);S.services.forEach(s=>add('serviceId',s.id))}
  if(used.has('deliverable')&&!fixed.has('deliverableId')){const own=delivsOf(base.projectId);is('deliverable').filter(v=>own.some(d=>d.id===v)).forEach(v=>add('deliverableId',v));add('deliverableId',null);sortDelivs(own).forEach(d=>add('deliverableId',d.id))}
  if(used.has('phase')&&!fixed.has('phaseId')&&!base.deliverableId){const pps=ppOf(base.projectId).map(pp=>pp.phaseId);is('phase').filter(v=>pps.includes(v)).forEach(v=>add('phaseId',v));add('phaseId',null);pps.forEach(v=>add('phaseId',v))}
  if(used.has('due')&&!fixed.has('due')){rules.filter(r=>r.field==='due').forEach(r=>{const v=r.value?iso2dn(r.value):null;
      const x={overdue:today-1,today,this_week:today,next_7:today,next_30:today,set:today,before:v!=null?v-1:null,after:v!=null?v+1:null,on:v}[r.op];if(x!=null)add('due',dn2iso(x))});add('due',base.due||null)}
  const keys=Object.keys(cand);let tries=0,found=null;
  const walk=(i,t)=>{if(found||tries>4000)return;if(i===keys.length){tries++;if(fitsCfg(t,cfg))found=t;return}
    for(const v of cand[keys[i]]){walk(i+1,{...t,[keys[i]]:v});if(found)return}};
  walk(0,{...base});
  return found;
}
function impossibleGroup(cfg){return cfg.filters.groups.some(g=>{if(g.join!=='and')return false;const f=g.rules.filter(r=>r.op==='is'&&!incomplete(r)).map(r=>r.field);return f.some((x,i)=>f.indexOf(x)!==i)})}


/* ===== app/13-panel.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- side panel ---------- */
function panelKey(){return ui.panel?`${ui.panel.type}:${ui.panel.id||ui.panel.kpi||ui.panel.title}`:''}
function openPanel(type,id,o={}){
  const pn=document.getElementById('panel');
  if(ui.panel&&pn){const ae=document.activeElement;if(pn.contains(ae)&&ae.blur)ae.blur();if(pn.querySelector('[aria-invalid="true"]'))toast('A field in the previous item had an invalid value and was not saved.','err')}
  if(!ui.panel){const ae=document.activeElement;ui.panelOpener=ae&&ae.id?ae.id:null}
  if(o.push&&ui.panel)ui.panelStack.push(ui.panel);else if(!o.push)ui.panelStack=[];
  ui.panel={type,id,...(o.extra||{})};ui.panelNote='';
  render();
  const t=document.getElementById('pn-title');if(t&&!o.keepFocus)t.focus({preventScroll:true});
}
function closePanel(force){
  if(!ui.panel)return;const pn=document.getElementById('panel');
  if(!force&&pn){const ae=document.activeElement;if(pn.contains(ae)&&ae.blur)ae.blur();
    if(document.getElementById('panel').querySelector('[aria-invalid="true"]')){
      const body=document.getElementById('pn-body');if(body&&!document.getElementById('pn-warn'))body.insertAdjacentHTML('afterbegin',`<div class="pn-warn" id="pn-warn" role="alert"><span>A field has an invalid value and wasn’t saved. Everything else is saved.</span><button class="btn sm" data-act="panel-keep">Keep editing</button><button class="btn sm ghost" data-act="panel-force-close">Close without it</button></div>`);
      const w=document.querySelector('#pn-warn button');if(w)w.focus();return}}
  ui.panel=null;ui.panelStack=[];ui.panelNote='';render();
  const o=ui.panelOpener&&document.getElementById(ui.panelOpener);if(o)try{o.focus({preventScroll:true})}catch(e){}
}
function renderPanel(){
  const P=ui.panel;if(!P)return '';
  let kind='',title='',crumbs='',body='',menu='',ok=true;
  if(P.type==='project'){const p=project(P.id);if(!p)ok=false;else{kind='Project';title=`<span class="mono muted" style="font-size:14px">${esc(p.code)}</span> ${esc(p.name)}`;body=panelProject(p);
      menu=menuHTML('pn',[{act:'dup-project',id:p.id,label:'Duplicate project…'},p.archived?{act:'restore-project',id:p.id,label:'Restore project'}:{act:'archive-project',id:p.id,label:'Archive project'},{act:'delete-project',id:p.id,label:'Delete project…',cls:'danger-t'}])}}
  else if(P.type==='deliv'){const d=deliv(P.id);if(!d)ok=false;else{const p=project(d.projectId);kind=`<span class="dia-sw" style="--c:${phColor(d.phaseId)}"></span> Deliverable · ${esc(phName(d.phaseId))}`;title=esc(d.name);
      crumbs=`<button data-act="panel-project" data-id="${p.id}" data-push="1" title="Open project details">${esc(p.code)} · ${esc(p.name)}</button>`;body=panelDeliv(d)+wfDelivReqHTML(d);menu=menuHTML('pn',[{act:'del-deliv',id:d.id,label:'Delete deliverable…',cls:'danger-t'}])}}
  else if(P.type==='task'){const t=S.tasks.find(x=>x.id===P.id);if(!t)ok=false;else{const p=project(t.projectId),d=t.deliverableId?deliv(t.deliverableId):null;kind=`Task · ${TGLYPH[t.status]} ${esc(t.status)}`;title=esc(t.name);
      crumbs=`<button data-act="panel-project" data-id="${p.id}" data-push="1">${esc(p.code)} · ${esc(p.name)}</button>${d?`<span class="sepc">›</span><button data-act="panel-deliv" data-id="${d.id}" data-push="1">${esc(d.name)}</button>`:'<span class="sepc">›</span><span>General task</span>'}`;body=wfTaskInfoHTML(t)+panelTask(t);menu=menuHTML('pn',[{act:'del-task',id:t.id,label:'Delete task…',cls:'danger-t'}])}}
  else if(P.type==='pphase'){const pp=pphase(P.id);if(!pp)ok=false;else{const p=project(pp.projectId),g=phase(pp.phaseId);kind=`<span class="sw" style="--c:${g.color}"></span> Project phase · ${PPGLYPH[pp.status]} ${esc(pp.status)}`;title=esc(g.name);
      crumbs=`<button data-act="panel-project" data-id="${p.id}" data-push="1">${esc(p.code)} · ${esc(p.name)}</button>`;body=panelPPhase(pp);menu=menuHTML('pn',[{act:'pp-remove',id:pp.id,label:'Remove phase from project…',cls:'danger-t'}])}}
  else if(P.type==='list'){kind=P.kindLabel||'List';title=esc(P.title);body=panelList(P)}
  if(!ok){ui.panel=null;return ''}
  return `<div class="pn-head"><div class="pn-bar">${ui.panelStack.length?'<button class="btn sm ghost" data-act="panel-back">‹ Back</button>':''}<div class="crumbs">${crumbs}</div>${P.type==='task'?'<span id="pn-step-slot"></span>':''}${P.type!=='list'?saveIndHTML('pn-save'):''}${menu}<button class="pn-close" data-act="panel-close" aria-label="Close details panel (Escape)">✕ Close</button></div><div class="pn-kind">${kind}</div><h2 class="pn-title" id="pn-title" tabindex="-1">${title}</h2></div><div class="pn-body" id="pn-body">${ui.panelNote?`<div class="pn-warn" role="status">${esc(ui.panelNote)}</div>`:''}${body}</div>`;
}
function fld(label,inner,o={}){return `<div class="fld${o.span?' span2':''}"><span class="lb">${label}</span>${inner}</div>`}
function panelProject(p){
  const ds=delivsOf(p.id),up=ds.filter(d=>d.due&&d.status!=='Delivered').sort((a,b)=>a.due<b.due?-1:1).slice(0,5),ts=tasksOf(p.id),open=ts.filter(taskOpen);
  const att=sortTasks(open.filter(x=>isTaskOverdue(x)||x.status==='Waiting information')).slice(0,5);
  return `<div class="fgrid">
    ${fld('Project name',`<input class="in" id="pp-name" data-ent="p" data-id="${p.id}" data-f="name" value="${esc(p.name)}" maxlength="120">`,{span:1})}
    ${fld('Code',`<input class="in mono" id="pp-code" data-ent="p" data-id="${p.id}" data-f="code" value="${esc(p.code)}" maxlength="30">`)}
    ${fld('Status',`<select class="in" id="pp-status" data-ent="p" data-id="${p.id}" data-f="status">${opts(P_STAT,p.status)}</select>`)}
    ${fld('Project team <i>optional</i>',`<select class="in" id="pp-team" data-ent="p" data-id="${p.id}" data-f="teamId"><option value="">Not set</option>${S.projectTeams.map(t=>`<option value="${t.id}"${t.id===p.teamId?' selected':''}>${esc(t.name)}</option>`).join('')}</select>`)}
    ${fld('Client <i>optional</i>',`<input class="in" id="pp-client" data-ent="p" data-id="${p.id}" data-f="client" value="${esc(p.client)}" maxlength="120">`)}
    ${fld('PM / responsible',personPicker('pp-pm',p.pmId,`data-ent="p" data-id="${p.id}" data-f="pmId"`,undefined,'in'))}
    ${fld('Scope <i>optional</i>',`<textarea class="in" id="pp-desc" data-ent="p" data-id="${p.id}" data-f="description" rows="2" placeholder="Short description of the scope">${esc(p.description)}</textarea>`,{span:1})}
  </div>
  <section class="pn-sec"><div class="pn-sec-h"><h3>Upcoming deliverables</h3>${ds.length>5?`<button class="linkbtn" data-act="rs-delivs" data-id="${p.id}">All ${plural(ds.filter(d=>d.status!=='Delivered').length,'pending deliverable')}</button>`:`<span class="muted">${plural(ds.length,'deliverable')} in total</span>`}</div>
    ${up.length?`<ul class="mini-list">${up.map(d=>`<li><span class="dia-sw" style="--c:${phColor(d.phaseId)}"></span><button class="plainbtn grow" data-act="panel-deliv" data-id="${d.id}" data-push="1">${esc(d.name)}</button><span class="num">${fmt(d.due)}</span>${dlStatusChip(d)}<span class="meta">Task completion: ${taskCompletion(d)}</span></li>`).join('')}</ul>`:'<p class="muted">Nothing pending with a due date.</p>'}</section>
  <section class="pn-sec"><div class="pn-sec-h"><h3>Tasks</h3><span class="tcomp"><span>${open.length} open</span><span class="${open.some(isTaskOverdue)?'od':''}">${open.filter(isTaskOverdue).length} overdue</span><span>${open.filter(x=>x.status==='Waiting information').length} waiting</span></span></div>
    ${att.length?`<ul class="mini-list">${att.map(x=>`<li><span>${TGLYPH[x.status]}</span><button class="plainbtn grow" data-act="panel-task" data-id="${x.id}" data-push="1">${esc(x.name)}</button><span class="meta">${esc(x.assignedToId?shortName(pname(x.assignedToId)):'Unassigned')}</span>${x.due?`<span class="${isTaskOverdue(x)?'od':'meta'}">${isTaskOverdue(x)?'! ':''}${fmt(x.due)}</span>`:''}</li>`).join('')}</ul>`:`<p class="muted">${open.length?'Nothing overdue or waiting for information.':'No open tasks.'}</p>`}</section>
  ${projResourcesHTML(p,true)}
  <section class="pn-sec"><div class="pn-sec-h"><h3>Notes</h3></div><textarea class="in" id="pp-notes" data-ent="p" data-id="${p.id}" data-f="notes" rows="4" placeholder="Meeting outcomes, contacts, constraints…">${esc(p.notes)}</textarea></section>
  <section class="pn-sec"><div class="pn-sec-h"><h3>Links</h3></div>${linksEditor(p)}</section>
  <div class="pn-actions"><button class="btn primary" data-act="open-full" data-id="${p.id}">Open full project</button><button class="btn" data-act="open-full" data-id="${p.id}" data-tab="tasks">Open its tasks</button></div>`;
}
function panelDeliv(d){
  const p=project(d.projectId),pm=person(p.pmId),ts=sortTasks(delivTasks(d.id)),done=ts.filter(t=>t.status==='Done').length,warn=openWarnText(d,d.status);
  return `<div class="fgrid">
    ${fld('Name',`<input class="in" id="pd-name" data-ent="d" data-id="${d.id}" data-f="name" value="${esc(d.name)}" maxlength="120">`,{span:1})}
    ${fld('Phase',`<select class="in" id="pd-phase" data-ent="d" data-id="${d.id}" data-f="phaseId">${ppPhaseOpts(p.id,d.phaseId)}</select>`)}
    ${fld('Standard milestone',`<select class="in" id="pd-ms" data-ent="d" data-id="${d.id}" data-f="milestoneId"><option value="">Additional deliverable (not standard)</option>${msOpts(d.phaseId,d.milestoneId)}</select>`)}
    ${fld('Status',`<select class="in" id="pd-status" data-ent="d" data-id="${d.id}" data-f="status">${statusOpts(D_STAT,d.status,DGLYPH)}</select>`)}
    ${fld('Start date <i>optional</i>',dateField('pd-start',d.start,`data-ent="d" data-id="${d.id}" data-f="start"${d.due?` max="${d.due}"`:''}`,true))}
    ${fld('Due date',dateField('pd-due',d.due,`data-ent="d" data-id="${d.id}" data-f="due"${d.start?` min="${d.start}"`:''}`,true)+(isOverdue(d)?`<span class="od" style="font-size:12px">! Overdue · ${rel(d.due)}</span>`:''))}
    ${fld('Responsible',personPicker('pd-owner',d.ownerId,`data-ent="d" data-id="${d.id}" data-f="ownerId"`,pm?.name||'','in'),{span:1})}
    ${fld('Notes <i>optional</i>',`<textarea class="in" id="pd-notes" data-ent="d" data-id="${d.id}" data-f="notes" rows="2">${esc(d.notes)}</textarea>`,{span:1})}
  </div>
  ${warn?`<p class="warnt" style="font-size:12.5px">${esc(warn)}</p>`:''}
  ${outOfPhase(d)?(pp=>`<div class="pn-warn" role="status"><span>Due ${fmt(d.due)}${d.start?` (from ${fmt(d.start)})`:''} is outside the ${esc(ppName(pp))} dates (${fmt(pp.start)} – ${fmt(pp.end)}). Change the dates above, or extend the phase.</span><button class="btn sm" data-act="extend-phase" data-id="${d.id}">Extend phase to include it</button></div>`)(ppFor(d.projectId,d.phaseId)):''}
  ${delivRefHTML(d)}
  <p class="hint">Due date only → diamond. Start and due → bar in Periods view. No due date → listed as without a due date.</p>
  <section class="pn-sec"><div class="pn-sec-h"><h3>Tasks</h3><span class="tcomp">${ts.length?`<span>Task completion: ${done} of ${plural(ts.length,'task')} done</span><span class="tdots" aria-hidden="true">${ts.slice(0,30).map(t=>`<i class="${t.status==='Done'?'d':''}"></i>`).join('')}</span>`:'<span class="muted">No tasks</span>'}</span></div>
    ${ts.length?`<ul class="mini-list">${ts.map(t=>{const o=isTaskOverdue(t);return `<li class="${t.status==='Done'?'done':''}"><select class="st-sel" id="pdt-${t.id}" data-ent="t" data-id="${t.id}" data-f="status" aria-label="Status of ${esc(t.name)}">${statusOpts(T_STAT,t.status,TGLYPH)}</select><button class="plainbtn grow" data-act="panel-task" data-id="${t.id}" data-push="1">${esc(t.name)}</button><span class="meta">${esc(t.assignedToId?shortName(pname(t.assignedToId)):'Unassigned')}</span>${t.due?`<span class="${o?'od':'meta'}">${o?'! ':''}${fmt(t.due)}</span>`:''}</li>`}).join('')}</ul>`:''}
    <div class="quick"><input class="in" id="dq-name" data-did="${d.id}" placeholder="New task for this deliverable, then Enter" maxlength="160" autocomplete="off" aria-label="New task name"><button class="btn" data-act="dq-add" data-did="${d.id}">+ Add task</button></div>
    <p class="hint">New tasks go to ${esc(pname(ownerId(d)))} (responsible for this deliverable). Completing tasks never changes the deliverable status.</p></section>
  <div class="pn-actions"><button class="btn" data-act="panel-project" data-id="${p.id}" data-push="1">Project details</button><button class="btn" data-act="open-full" data-id="${p.id}">Open full project</button></div>`;
}
function panelTask(t){
  const p=project(t.projectId),d=t.deliverableId?deliv(t.deliverableId):null,ph=taskPhaseId(t),late=taskLate(t);
  const stamp=s=>s?new Date(s).toLocaleString('en-AU',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  return `<div class="fgrid">
    ${fld('Task',`<input class="in" id="pt-name" data-ent="t" data-id="${t.id}" data-f="name" value="${esc(t.name)}" maxlength="160"${t.wfStepId?' readonly title="From the Company workflow"':''}>`,{span:1})}
    ${fld('Status',`<select class="in" id="pt-status" data-ent="t" data-id="${t.id}" data-f="status">${statusOpts(T_STAT,t.status,TGLYPH)}</select>`)}
    ${fld('Assignee',personPicker('pt-assign',t.assignedToId,`data-ent="t" data-id="${t.id}" data-f="assignedToId"`,undefined,'in'))}
    ${fld('Due date <i>optional</i>',dateField('pt-due',t.due,`data-ent="t" data-id="${t.id}" data-f="due"`,true)+(isTaskOverdue(t)?`<span class="od" style="font-size:12px">! Overdue · ${rel(t.due)}</span>`:'')+(late?`<span class="warnt" style="font-size:12px">Later than the deliverable’s due date (${fmt(d.due)}). Saved anyway.</span>`:''))}
    ${fld('Priority',`<select class="in" id="pt-prio" data-ent="t" data-id="${t.id}" data-f="priority">${opts(PRIOS,t.priority)}</select>`)}
    ${fld('Project',`<select class="in" id="pt-proj" data-ent="t" data-id="${t.id}" data-f="projectId"${t.wfStepId?' disabled':''}>${projOpts(t.projectId,S.projects.filter(x=>!x.archived||x.id===t.projectId).sort(codeSort))}</select>`)}
    ${fld('Deliverable <i>optional</i>',`<select class="in" id="pt-deliv" data-ent="t" data-id="${t.id}" data-f="deliverableId"${t.wfStepId?' disabled title="Workflow tasks link to deliverables as requirements"':''}><option value="">General project task</option>${delivOpts(t.projectId,t.deliverableId)}</select>`)}
    ${fld(d?'Phase <i>(from deliverable)</i>':'Phase <i>optional</i>',`<select class="in" id="pt-phase" data-ent="t" data-id="${t.id}" data-f="phaseId"${d||t.wfStepId?' disabled':''}><option value="">General (no phase)</option>${ppPhaseOpts(t.projectId,ph)}</select>`)}
    ${fld('Discipline <i>optional</i>',`<select class="in" id="pt-svc" data-ent="t" data-id="${t.id}" data-f="serviceId"><option value="">—</option>${S.services.map(s=>`<option value="${s.id}"${s.id===t.serviceId?' selected':''}>${esc(s.name)}</option>`).join('')}</select>`)}
    ${fld('Source',`<select class="in" id="pt-src" data-ent="t" data-id="${t.id}" data-f="source">${opts(SOURCES,t.source)}</select>`)}
    ${fld('Notes <i>optional</i>',`<textarea class="in" id="pt-notes" data-ent="t" data-id="${t.id}" data-f="notes" rows="3">${esc(t.notes)}</textarea>`,{span:1})}
  </div>
  <section class="pn-sec"><div class="pn-sec-h"><h3>Links</h3></div><div class="links">${t.links.map((l,i)=>`<div class="link-row"><input class="in lbl-in" id="tl-${t.id}-${i}-l" data-ent="tlink" data-id="${t.id}" data-i="${i}" data-f="label" value="${esc(l.label)}" placeholder="Label" aria-label="Link label"><input class="in" id="tl-${t.id}-${i}-u" data-ent="tlink" data-id="${t.id}" data-i="${i}" data-f="url" value="${esc(l.url)}" placeholder="https:// or folder path" aria-label="Link address">${/^https?:/i.test(l.url)?`<a class="iconbtn" href="${esc(l.url)}" target="_blank" rel="noopener" title="Open link" aria-label="Open link">${ICON.open}</a>`:'<span class="iconbtn" aria-hidden="true"></span>'}<button class="iconbtn del" data-act="tlink-del" data-id="${t.id}" data-i="${i}" aria-label="Remove link">${ICON.del}</button></div>`).join('')}<button class="btn sm" data-act="tlink-add" data-id="${t.id}" style="align-self:flex-start">+ Add link</button></div></section>
  <p class="tmeta-line">Created ${stamp(t.createdAt)} · Updated ${stamp(t.updatedAt)}${t.completedAt?` · Completed ${stamp(t.completedAt)}`:''}</p>
  <div class="pn-actions">${d?`<button class="btn" data-act="panel-deliv" data-id="${d.id}" data-push="1">Deliverable details</button>`:''}<button class="btn" data-act="panel-project" data-id="${p.id}" data-push="1">Project details</button><button class="btn" data-act="open-full" data-id="${p.id}" data-tab="tasks">Open full project</button></div>`;
}
function panelList(P){
  if(P.listType==='phases'){const ps=P.ids.map(pphase).filter(Boolean);
    return `${P.note?`<p class="hint">${esc(P.note)}</p>`:''}${ps.length?`<ul class="mini-list">${ps.map(pp=>{const p=project(pp.projectId);return `<li><span class="sw" style="--c:${phColor(pp.phaseId)}"></span><button class="plainbtn grow" data-act="panel-pphase" data-id="${pp.id}" data-push="1">${esc(ppName(pp))}</button><button class="plainbtn meta" data-act="panel-project" data-id="${p.id}" data-push="1"><span class="mono">${esc(p.code)}</span> ${esc(p.name)}</button><span class="num">${ppScheduled(pp)?`${fmt(pp.start)} – ${fmt(pp.end)}`:'No dates'}</span>${ppLate(pp)?'<span class="chip c-d">! Late</span>':''}<span class="meta">${esc(pp.status)}</span></li>`}).join('')}</ul>`:'<p class="muted">Nothing to show.</p>'}`}
  if(P.listType==='projects'){const ps=P.ids.map(project).filter(Boolean);
    return `${P.note?`<p class="hint">${esc(P.note)}</p>`:''}${ps.length?`<ul class="mini-list">${ps.map(p=>{const np=nextPending(delivsOf(p.id));return `<li><button class="plainbtn grow" data-act="panel-project" data-id="${p.id}" data-push="1"><span class="mono muted">${esc(p.code)}</span> ${esc(p.name)}</button><span class="meta">${esc(pname(p.pmId))}</span><span class="meta">${np?`Next ${esc(np.name)} · ${fmt(np.due)}`:'Nothing pending'}</span></li>`}).join('')}</ul>`:'<p class="muted">Nothing to show.</p>'}`}
  const ds=P.ids.map(deliv).filter(Boolean).sort((a,b)=>(a.due||'9999')<(b.due||'9999')?-1:1);
  return `${P.note?`<p class="hint">${esc(P.note)}</p>`:''}${ds.length?`<ul class="mini-list">${ds.map(d=>{const p=project(d.projectId),w=delivTasks(d.id).filter(t=>t.status==='Waiting information').length;return `<li><span class="dia-sw" style="--c:${phColor(d.phaseId)}"></span><button class="plainbtn grow" data-act="panel-deliv" data-id="${d.id}" data-push="1">${esc(d.name)}</button><button class="plainbtn meta" data-act="panel-project" data-id="${p.id}" data-push="1"><span class="mono">${esc(p.code)}</span> ${esc(p.name)}</button><span class="num">${d.due?fmt(d.due):'No due date'}</span>${dlStatusChip(d)}${w?`<span class="chip c-w">◷ ${plural(w,'task')} waiting</span>`:''}</li>`}).join('')}</ul>`:'<p class="muted">Nothing to show for the current filters.</p>'}`;
}
function openList(title,ids,o={}){openPanel('list',null,{push:o.push,extra:{title,ids,note:o.note||'',kpi:o.kpi||null,listType:o.listType||'deliverables',kindLabel:o.kind||'Deliverables'}})}

/* ---------- other pages (adapted) ---------- */
function addDeliverable(pid,phaseId,openIt){
  const ds=sortDelivs(delivsOf(pid)),last=ds[ds.length-1],pps=ppOf(pid).filter(pp=>pp.status!=='Not applicable');
  const ph=phaseId||last?.phaseId||pps[0]?.phaseId||ppOf(pid)[0]?.phaseId||S.phases[0].id;ensurePP(pid,ph);
  const d={id:uid('d'),projectId:pid,name:'New deliverable',phaseId:ph,milestoneId:null,milestoneRev:null,checks:{},start:null,due:null,ownerId:null,status:'Planned',notes:'',seq:nextSeq()};
  S.deliverables.push(d);save();
  if(openIt){openPanel('deliv',d.id,{push:true});const n=document.getElementById('pd-name');if(n){n.focus();n.select()}toast('Deliverable added to '+phName(ph));return}
  if(ui.view!=='project'||ui.pid!==pid){ui.view='project';ui.pid=pid;try{history.pushState(null,'','#p-'+pid)}catch(e){}}
  ui.ptab='deliverables';ui.focusAfter=`d-${d.id}-name`;ui.selectFocus=true;render();toast('Deliverable added. Name it and set its due date.');
}
function addFromDeliv(did){
  const inp=document.getElementById('dq-name'),d=deliv(did);if(!inp||!d)return;const name=inp.value.trim();
  if(!name){fieldError(inp,'Type a task name first.');inp.focus();return}
  S.tasks.push(newTask({projectId:d.projectId,deliverableId:d.id,name,assignedToId:ownerId(d)}));save();ui.focusAfter='dq-name';render();toast(`Task added to ${d.name}`);
}
async function deleteTask(id){
  const t=S.tasks.find(x=>x.id===id);if(!t)return;
  if(!await confirmBox('Delete task?',`“${esc(t.name)}” will be removed. This can't be undone.`))return;
  S.tasks=S.tasks.filter(x=>x.id!==id);ui.sel.delete(id);if(ui.panel&&ui.panel.type==='task'&&ui.panel.id===id){ui.panel=ui.panelStack.pop()||null}save();render();toast('Task deleted');
}
function moveTask(t,field,val){
  const undo=snapshot([t]);let note='';
  if(field==='projectId'){if(val===t.projectId)return;const had=!!t.deliverableId;setTaskField(t,'projectId',val);note=`Moved to ${project(val).code}${had?'. Its deliverable link was cleared; choose a deliverable from the new project if it applies':''}`;
    if(ui.panel&&ui.panel.type==='task'&&ui.panel.id===t.id&&had)ui.panelNote='Project changed, so the deliverable link was cleared. Choose a deliverable from this project if it applies.'}
  else if(field==='assignedToId'){val=val||null;if(val===(t.assignedToId||null))return;setTaskField(t,'assignedToId',val);note=`${t.name} → ${val?pname(val):'Unassigned'}`}
  else{if(val===t.status)return;if(setTaskField(t,'status',val)===false){render();return}note=`${t.name}: ${TGLYPH[val]} ${val}`}
  save();render();toast(note,'',undo);
}


/* ===== app/14-render-routing.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- render ---------- */
function render(){
  if(!S)return;   // desktop: nothing to draw until a workspace is loaded
  const ae=document.activeElement,fid=ae&&ae.id&&app.contains(ae)?ae.id:null;let sel=null;
  try{if(fid&&typeof ae.selectionStart==='number')sel=[ae.selectionStart,ae.selectionEnd]}catch(e){}
  const main=document.getElementById('main'),pb=document.getElementById('pn-body');
  const ms=main.scrollTop,ps=pb?pb.scrollTop:0,pk=ui._pk,rw0=document.getElementById('rs-wrap'),rwS=rw0?[rw0.scrollLeft,rw0.scrollTop]:null;
  hideTip();ui.visible=[];ui.phOpen=ui.phOpen||new Set();for(const i of [...ui.sel])if(!S.tasks.some(t=>t.id===i))ui.sel.delete(i);
  const panelHTML=renderPanel();
  document.getElementById('ws').classList.toggle('has-panel',!!ui.panel);
  const pn=document.getElementById('panel');pn.hidden=!ui.panel;pn.innerHTML=panelHTML;
  renderShell();
  let inner;
  if(ui.view==='project')inner=renderProject();else if(ui.view==='projects')inner=renderProjects();else if(ui.view==='tasks')inner=renderTasksPage();else if(ui.view==='favorites')inner=renderFavorites();else if(ui.view==='resources')inner=renderResources();else if(ui.view==='settings')inner=renderSettings();else inner=renderOverview();
  main.innerHTML=(storageOK?'':`<div class="banner bad"><b>Browser storage is unavailable.</b> Changes will be lost when this page closes. Use Settings → Export backup to keep a copy.</div>`)+inner;
  {const sl=document.getElementById('pn-step-slot');if(sl)sl.outerHTML=panelStepHTML()}
  if(ui.resetScroll){main.scrollTop=0;ui.resetScroll=false}else{main.scrollTop=ms;const rw=document.getElementById('rs-wrap');if(rw&&rwS){rw.scrollLeft=rwS[0];rw.scrollTop=rwS[1]}}
  ui._pk=panelKey();const pb2=document.getElementById('pn-body');if(pb2&&pk===ui._pk)pb2.scrollTop=ps;
  const navTo=ui.navFocus;ui.navFocus=null;const target=ui.focusAfter||(navTo?null:fid);ui.focusAfter=null;
  if(navTo&&!target){const h=document.getElementById(navTo)||main;try{h.focus({preventScroll:true})}catch(e){}}
  if(target){const el=document.getElementById(target);if(el){try{el.focus({preventScroll:target===fid})}catch(e){el.focus()}if(sel&&target===fid){try{el.setSelectionRange(sel[0],sel[1])}catch(e){}}else if(el.select&&ui.selectFocus)el.select()}}
  ui.selectFocus=false;
  document.title=ui.view==='project'&&project(ui.pid)?`${project(ui.pid).code} · ${appName()}`:`${{overview:'Overview',projects:'Projects',tasks:'Tasks',favorites:'Favorites',resources:'Resources',settings:'Settings'}[ui.view]||'Overview'} · ${appName()}`;
}
/* ---------- routing ---------- */
function route(){
  const h=decodeURIComponent((location.hash||'').slice(1));
  if(h.startsWith('p-')){if(ui.pid!==h.slice(2))ui.ptab='summary';ui.view='project';ui.pid=h.slice(2)}
  else if(['projects','settings','tasks','favorites','resources'].includes(h))ui.view=h;else ui.view='overview';
  ui.legendOpen=false;ui.cfgOpen=null;ui.resetScroll=true;ui.navFocus=ui.view==='project'?'proj-h1':'main';render();
}
function go(h,o={}){
  ui.sel.clear();ui.colAdd=null;ui.legendOpen=false;ui.cfgOpen=null;
  if(h.startsWith('p-')){const id=h.slice(2);if(ui.pid!==id||!o.keepTab)ui.ptab=o.tab||'summary';ui.view='project';ui.pid=id}else ui.view=h;
  try{history.pushState(null,'','#'+h)}catch(e){}
  closeModal(true);hideTip();ui.resetScroll=true;ui.navFocus=ui.view==='project'?'proj-h1':'main';render();
}
window.addEventListener('popstate',route);


/* ===== app/14a-shell.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- shell: sidebar (modules, favorites, projects), header with breadcrumbs, quick search ----------
   Behaviour studied (not copied) from: notion-clone app/(main)/_components/navigation.tsx (collapse, width clamp,
   reset on double click), Plane apps/web/components/sidebar/resizable-sidebar.tsx (keyboard resize with arrows /
   Home / End, role="separator"), Notion help "Navigate with the sidebar" (Ctrl+\ toggles, Ctrl+K search). */
const SIDE_MIN=200,SIDE_MAX=360,SIDE_DEF=244,SIDE_KEY='flowlace-sidebar';
const SIDE_NARROW=900;   // below this width the sidebar is an overlay drawer
let sideSt=(()=>{try{const o=JSON.parse(localStorage.getItem(SIDE_KEY)||'{}');return {w:+o.w||SIDE_DEF,open:o.open!==false,fav:o.fav!==false,proj:o.proj!==false}}catch(e){return {w:SIDE_DEF,open:true,fav:true,proj:true}}})();
let sideDrawer=false;   // narrow window: drawer shown over the content
function saveSide(){try{localStorage.setItem(SIDE_KEY,JSON.stringify(sideSt))}catch(e){}}
const isNarrow=()=>window.innerWidth<SIDE_NARROW;
const clampW=w=>Math.max(SIDE_MIN,Math.min(SIDE_MAX,Math.round(w)));
const SICON={
  search:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m10.5 10.5 3.2 3.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  overview:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2 6.5h12M6 6.5v7" stroke="currentColor" stroke-width="1.4"/></svg>',
  projects:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4.5c0-.8.6-1.5 1.5-1.5h3l1.5 1.6h4.5c.8 0 1.5.7 1.5 1.5v6.4c0 .8-.7 1.5-1.5 1.5h-9c-.9 0-1.5-.7-1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  tasks:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="2.2" y="2.2" width="11.6" height="11.6" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="m5 8.2 2 2 4-4.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  resources:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="6" cy="5.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M1.8 13.5c.4-2.4 2.1-3.8 4.2-3.8s3.8 1.4 4.2 3.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M10.6 3.3a2.3 2.3 0 0 1 0 4.4M12 9.9c1.2.5 2 1.7 2.2 3.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  favorites:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m8 2.3 1.7 3.6 3.9.5-2.9 2.7.8 3.9L8 11.1 4.5 13l.8-3.9-2.9-2.7 3.9-.5z" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>',
  settings:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 1.8v1.8M8 12.4v1.8M1.8 8h1.8M12.4 8h1.8M3.6 3.6l1.3 1.3M11.1 11.1l1.3 1.3M3.6 12.4l1.3-1.3M11.1 4.9l1.3-1.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  side:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6.2 2.5v11" stroke="currentColor" stroke-width="1.4"/></svg>',
  collapse:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8.5 4 4.5 8l4 4M12.5 4l-4 4 4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  plus:'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2.5v9M2.5 7h9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  caret:'<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 2l4 3-4 3z" fill="currentColor"/></svg>',
  view:'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="1.8" y="2.5" width="10.4" height="9" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M1.8 5.5h10.4M5.3 5.5v6" stroke="currentColor" stroke-width="1.3"/></svg>',
  deliv:'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2 12 7 7 12 2 7z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>'};
const MODS=[['overview','Overview'],['projects','Projects'],['tasks','Tasks'],['resources','Resources'],['favorites','Favorites'],['settings','Settings']];
const PTAB_L={summary:'Summary',phases:'Phases',deliverables:'Deliverables',tasks:'Tasks',workflow:'Workflow'};
const STAB_L={phases:'Phases & milestones',defaults:'Project defaults',people:'People',workflow:'Company workflow',brand:'Company & appearance',data:'Workspace & account',users:'Users & Invitations',roles:'Roles & Permissions',platform:'Platform'};
const kbd=k=>`<kbd>${/Mac/.test(navigator.platform||'')?k.replace('Ctrl+','⌘'):k}</kbd>`;

function sideHTML(){
  const v=secOf(ui.view||'overview');
  const it=(id,l)=>`<button class="sd-item" data-act="nav" data-to="${id}"${v===id?' aria-current="page"':''}>${SICON[id]}<span>${l}</span></button>`;
  const favs=S.favorites.map(f=>viewById(f.viewId)).filter(Boolean);
  const curView=ui.view==='tasks'?ctxOf(null).vid:ui.view==='project'&&ui.ptab==='tasks'?ctxOf(ui.pid).vid:null;
  const projs=S.projects.filter(p=>!p.archived||p.id===ui.pid).slice().sort(codeSort);
  const sec=(key,label,open,body,extra='')=>`<section class="sd-sec" aria-label="${label}"><div class="sd-sh"><button class="sd-sh-t" data-act="side-sec" data-v="${key}" aria-expanded="${open}"><span class="car">${SICON.caret}</span>${label}</button>${extra}</div>${open?body:''}</section>`;
  return `<div class="sd-top">${brandHTML()}<button class="iconbtn sd-collapse" data-act="side-toggle" aria-label="Hide sidebar (Ctrl+\\)" title="Hide sidebar · Ctrl+\\">${SICON.collapse}</button></div>
  <button class="sd-item sd-search" data-act="qs-open" aria-keyshortcuts="Control+K">${SICON.search}<span>Search</span>${kbd('Ctrl+K')}</button>
  <nav class="nav sd-nav" aria-label="Main">${MODS.map(([id,l])=>it(id,l)).join('')}</nav>
  <div class="sd-scroll">
  ${sec('fav','Favorites',sideSt.fav,favs.length?`<ul class="sd-list">${favs.map(x=>{const p=x.projectId?project(x.projectId):null;return `<li><button class="sd-item sm" data-act="fav-open" data-id="${x.id}"${curView===x.id?' aria-current="true"':''} title="${esc(x.name)}${p?` · ${esc(p.code)}`:''}">${SICON.view}<span>${esc(x.name)}</span>${p?`<small class="mono">${esc(p.code)}</small>`:''}</button></li>`}).join('')}</ul>`:'<p class="sd-empty">Star a saved task view to pin it here.</p>')}
  ${sec('proj','Projects',sideSt.proj,projs.length?`<ul class="sd-list">${projs.map(p=>`<li><button class="sd-item sm" data-act="open-project" data-id="${p.id}"${ui.view==='project'&&ui.pid===p.id?' aria-current="page"':''} title="${esc(p.code)} · ${esc(p.name)}"><span class="sd-dot" style="--c:${p.status==='In progress'?'var(--ok)':p.status==='On hold'?'var(--warn)':'var(--line-2)'}" aria-hidden="true"></span><small class="mono">${esc(p.code)}</small><span>${esc(p.name)}</span></button></li>`).join('')}</ul>`:'<p class="sd-empty">No projects yet.</p>',`<button class="iconbtn sd-add" data-act="side-new-project" aria-label="New project" title="New project">${SICON.plus}</button>`)}
  </div>
  <div class="sd-foot">${saveIndHTML()}${themeBtn()}</div>
  <div class="sd-resize" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize sidebar" aria-valuemin="${SIDE_MIN}" aria-valuemax="${SIDE_MAX}" aria-valuenow="${sideSt.w}" title="Drag to resize · double-click to reset"></div>`;
}
function crumbsHTML(){
  const b=(l,attrs)=>`<button class="bc" ${attrs}>${l}</button>`,sep='<span class="bc-sep" aria-hidden="true">/</span>',cur=l=>`<span class="bc cur" aria-current="page">${l}</span>`;
  const parts=[];
  if(ui.view==='project'){const p=project(ui.pid);parts.push(b(`${SICON.projects}Projects`,'data-act="nav" data-to="projects"'));
    if(p){parts.push(ui.ptab&&ui.ptab!=='summary'?b(`<span class="mono">${esc(p.code)}</span> ${esc(p.name)}`,`data-act="ptab" data-v="summary"`):cur(`<span class="mono">${esc(p.code)}</span> ${esc(p.name)}`));
      if(ui.ptab&&ui.ptab!=='summary')parts.push(cur(PTAB_L[ui.ptab]||ui.ptab))}}
  else{const v=ui.view||'overview',l=(MODS.find(m=>m[0]===v)||MODS[0])[1];
    const sub=v==='tasks'?(c=>c.view?esc(c.view.name):'All tasks')(ctxOf(null)):v==='settings'?STAB_L[ui.stab||'phases']:'';
    parts.push(sub?b(`${SICON[v]}${l}`,`data-act="nav" data-to="${v}"`):cur(`${SICON[v]}${l}`));if(sub)parts.push(cur(sub))}
  return `<nav class="crumbs-top" aria-label="Breadcrumb">${parts.join(sep)}</nav>`;
}
function renderShell(){
  const side=document.getElementById('side'),top=document.getElementById('top');
  const narrow=isNarrow(),shown=narrow?sideDrawer:sideSt.open;
  app.classList.toggle('side-off',!shown);app.classList.toggle('side-drawer',narrow&&sideDrawer);
  app.style.setProperty('--sidew',sideSt.w+'px');
  side.innerHTML=sideHTML();side.toggleAttribute('inert',!shown);if(typeof companyBar==='function')companyBar();   /* web: company indicator / switcher */
  top.innerHTML=`${shown&&!narrow?'':`<button class="iconbtn side-open" data-act="side-toggle" aria-label="Show sidebar (Ctrl+\\)" title="Show sidebar · Ctrl+\\" aria-expanded="false">${SICON.side}</button>`}${crumbsHTML()}<span class="spacer"></span><button class="btn sm ghost top-search" data-act="qs-open" title="Search · Ctrl+K">${SICON.search}<span>Search</span></button>`;
}
function setSide(open){
  if(isNarrow()){sideDrawer=open}else{sideSt.open=open;saveSide()}
  renderShell();
  const f=open?document.querySelector('#side .sd-search'):document.querySelector('#top .side-open');if(f)f.focus({preventScroll:true});
}
window.addEventListener('resize',()=>{if(!S)return;const n=isNarrow();if(n!==app.classList.contains('was-narrow')){app.classList.toggle('was-narrow',n);sideDrawer=false;renderShell()}});

/* resize: pointer drag, keyboard (arrows ±10, Home / End) and double click to reset */
let sideDrag=null;
document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('.sd-resize');if(!h||e.button!==0)return;e.preventDefault();sideDrag={x:e.clientX,w:sideSt.w};h.setPointerCapture(e.pointerId);app.classList.add('side-resizing')});
document.addEventListener('pointermove',e=>{if(!sideDrag)return;sideSt.w=clampW(sideDrag.w+e.clientX-sideDrag.x);app.style.setProperty('--sidew',sideSt.w+'px');const h=document.querySelector('.sd-resize');if(h)h.setAttribute('aria-valuenow',sideSt.w)});
document.addEventListener('pointerup',()=>{if(!sideDrag)return;sideDrag=null;app.classList.remove('side-resizing');saveSide()});
document.addEventListener('dblclick',e=>{if(e.target.closest&&e.target.closest('.sd-resize')){sideSt.w=SIDE_DEF;saveSide();renderShell()}});
document.addEventListener('keydown',e=>{
  const h=e.target.classList&&e.target.classList.contains('sd-resize');
  if(h&&!e.altKey&&!e.ctrlKey&&!e.metaKey){const m={ArrowLeft:-10,ArrowRight:10}[e.key];
    if(m!=null||e.key==='Home'||e.key==='End'){e.preventDefault();sideSt.w=e.key==='Home'?SIDE_MIN:e.key==='End'?SIDE_MAX:clampW(sideSt.w+m);saveSide();app.style.setProperty('--sidew',sideSt.w+'px');e.target.setAttribute('aria-valuenow',sideSt.w)}return}
  if(!S||document.body.classList.contains('ms-start-open'))return;
  if(e.key==='Escape'&&isNarrow()&&sideDrawer&&!modalRoot.innerHTML){e.preventDefault();e.stopPropagation();setSide(false);return}
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key==='\\'){e.preventDefault();setSide(!(isNarrow()?sideDrawer:sideSt.open));return}
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&(e.key==='k'||e.key==='K')){e.preventDefault();if(document.getElementById('qs-in'))closeModal();else openQS();return}
},true);

/* ---------- quick search (Ctrl+K): modules, projects, saved views, deliverables and tasks ---------- */
let qsSel=0,qsItems=[];
const qsNorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function qsResults(q){
  const n=qsNorm(q).trim(),words=n.split(/\s+/).filter(Boolean),hit=s=>words.every(w=>qsNorm(s).includes(w));
  const out=[],add=(group,items,max)=>{items.slice(0,max).forEach(x=>out.push({group,...x}))};
  add('Go to',MODS.filter(m=>!n||hit(m[1])).map(([id,l])=>({icon:SICON[id],label:l,act:{a:'nav',to:id}})),n?6:6);
  if(!n){const recent=S.projects.filter(p=>!p.archived).sort(codeSort).slice(0,6);add('Projects',recent.map(p=>({icon:SICON.projects,label:`${p.code} · ${p.name}`,sub:p.client||'',act:{a:'project',id:p.id}})),6);return out}
  add('Projects',S.projects.filter(p=>hit(`${p.code} ${p.name} ${p.client||''}`)).sort(codeSort).map(p=>({icon:SICON.projects,label:`${p.code} · ${p.name}`,sub:[p.client,p.archived?'Archived':''].filter(Boolean).join(' · '),act:{a:'project',id:p.id}})),8);
  add('Saved views',S.views.filter(v=>hit(v.name)).map(v=>{const p=v.projectId?project(v.projectId):null;return {icon:SICON.view,label:v.name,sub:p?`${p.code} · Tasks`:'All projects · Tasks',act:{a:'view',id:v.id}}}),5);
  add('Deliverables',S.deliverables.filter(d=>{const p=project(d.projectId);return p&&hit(`${d.name} ${p.code} ${p.name}`)}).map(d=>{const p=project(d.projectId);return {icon:SICON.deliv,label:d.name,sub:`${p.code} · ${phName(d.phaseId)}${d.due?' · due '+fmt(d.due):''}`,act:{a:'deliv',id:d.id}}}),6);
  add('Tasks',S.tasks.filter(t=>{const p=project(t.projectId);return p&&hit(`${t.name} ${p.code} ${p.name}`)}).sort((a,b)=>(a.status==='Done')-(b.status==='Done')||String(a.due||'9').localeCompare(String(b.due||'9'))).map(t=>{const p=project(t.projectId);return {icon:SICON.tasks,label:t.name,sub:`${p.code} · ${TGLYPH[t.status]} ${t.status}${t.assignedToId?' · '+shortName(pname(t.assignedToId)):''}`,act:{a:'task',id:t.id},done:t.status==='Done'}}),12);
  return out;
}
function qsListHTML(){
  if(!qsItems.length)return `<p class="qs-none">No results. Try a project code, a task or a deliverable name.</p>`;
  let g='',h='';qsItems.forEach((x,i)=>{if(x.group!==g){g=x.group;h+=`<div class="qs-g" role="presentation">${esc(g)}</div>`}
    h+=`<div class="qs-it${i===qsSel?' on':''}${x.done?' done':''}" role="option" id="qs-o${i}" data-qi="${i}" aria-selected="${i===qsSel}">${x.icon}<span class="qs-l">${esc(x.label)}</span>${x.sub?`<span class="qs-s">${esc(x.sub)}</span>`:''}</div>`});
  return h;
}
function qsUpdate(){const inp=document.getElementById('qs-in');if(!inp)return;qsItems=qsResults(inp.value);qsSel=Math.min(qsSel,Math.max(0,qsItems.length-1));const l=document.getElementById('qs-list');l.innerHTML=qsListHTML();inp.setAttribute('aria-activedescendant',qsItems.length?'qs-o'+qsSel:'');const o=document.getElementById('qs-o'+qsSel);if(o)o.scrollIntoView({block:'nearest'})}
function openQS(){
  closeFloats();qsSel=0;qsItems=qsResults('');
  openModal(`<div class="qs"><div class="qs-bar">${SICON.search}<input id="qs-in" class="qs-input" type="text" placeholder="Search projects, tasks, deliverables and views…" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="qs-list" aria-autocomplete="list" aria-label="Search"><kbd>Esc</kbd></div><div class="qs-list" id="qs-list" role="listbox" aria-label="Results">${qsListHTML()}</div><div class="qs-foot"><span>${kbd('↑')}${kbd('↓')} move</span><span>${kbd('Enter')} open</span><span>${kbd('Ctrl+K')} close</span></div></div>`,{focus:'#qs-in'});
  modalRoot.querySelector('.modal').classList.add('qs-modal');
}
function qsGo(i){
  const x=qsItems[i];if(!x)return;closeModal(true);const a=x.act;
  if(a.a==='nav')navSection(a.to);
  else if(a.a==='project')go('p-'+a.id);
  else if(a.a==='view')openView(a.id);
  else if(a.a==='deliv'){const d=deliv(a.id);if(d){go('p-'+d.projectId,{tab:'deliverables'});openPanel('deliv',d.id)}}
  else if(a.a==='task'){const t=S.tasks.find(x=>x.id===a.id);if(t){if(ui.view!=='tasks'&&!(ui.view==='project'&&ui.pid===t.projectId))go('p-'+t.projectId,{tab:'tasks'});openPanel('task',t.id)}}
  if(isNarrow()&&sideDrawer){sideDrawer=false;renderShell()}
}
document.addEventListener('input',e=>{if(e.target.id==='qs-in'){qsSel=0;qsUpdate()}});
document.addEventListener('keydown',e=>{
  if(e.target.id!=='qs-in')return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!qsItems.length)return;qsSel=(qsSel+(e.key==='ArrowDown'?1:-1)+qsItems.length)%qsItems.length;qsUpdate()}
  else if(e.key==='Enter'){e.preventDefault();qsGo(qsSel)}
});
document.addEventListener('click',e=>{const o=e.target.closest&&e.target.closest('[data-qi]');if(o){e.preventDefault();e.stopPropagation();qsGo(+o.dataset.qi)}},true);
document.addEventListener('mousemove',e=>{const o=e.target.closest&&e.target.closest('[data-qi]');if(o&&+o.dataset.qi!==qsSel){qsSel=+o.dataset.qi;document.querySelectorAll('.qs-it').forEach(x=>{const on=+x.dataset.qi===qsSel;x.classList.toggle('on',on);x.setAttribute('aria-selected',on)});const i=document.getElementById('qs-in');if(i)i.setAttribute('aria-activedescendant','qs-o'+qsSel)}});

/* ---------- task panel: previous / next task of the list on screen (Notion side peek keeps the list) ---------- */
function panelSeq(){const P=ui.panel;if(!P||P.type!=='task')return null;const ids=(ui.visible||[]).filter(id=>S.tasks.some(t=>t.id===id));const i=ids.indexOf(P.id);return i<0?null:{ids,i}}
function panelStepHTML(){const q=panelSeq();if(!q||q.ids.length<2)return '';
  return `<div class="pn-step" role="group" aria-label="Move through the list"><button class="iconbtn" data-act="panel-step" data-d="-1" aria-label="Previous task (Alt+↑)" title="Previous task · Alt+↑"${q.i?'':' disabled'}>${ICON.up}</button><span class="pn-pos num">${q.i+1}/${q.ids.length}</span><button class="iconbtn" data-act="panel-step" data-d="1" aria-label="Next task (Alt+↓)" title="Next task · Alt+↓"${q.i<q.ids.length-1?'':' disabled'}>${ICON.down}</button></div>`}
function panelStep(d){const q=panelSeq();if(!q)return;const j=q.i+d;if(j<0||j>=q.ids.length)return;openPanel('task',q.ids[j]);
  const r=document.querySelector(`[data-trow="${q.ids[j]}"],[data-tid="${q.ids[j]}"]`);if(r&&r.scrollIntoView)r.scrollIntoView({block:'nearest'})}
document.addEventListener('keydown',e=>{if(!e.altKey||e.ctrlKey||e.metaKey||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'))return;if(!ui.panel||ui.panel.type!=='task'||modalRoot.innerHTML)return;
  const tg=e.target;if(tg&&tg.tagName==='SELECT')return;e.preventDefault();panelStep(e.key==='ArrowUp'?-1:1)});

/* ===== app/15-phase-panel.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- phase panel & milestone reference ---------- */
function panelPPhase(pp){
  const g=phase(pp.phaseId),p=project(pp.projectId),ds=sortDelivs(ppDelivs(pp)),late=ppLate(pp),sg=ui.suggest&&ui.suggest[pp.id],tks=ppTasks(pp);
  return `<div class="fgrid">
    ${fld('Start date',dateField('pph-s',pp.start,`data-ent="pp" data-id="${pp.id}" data-f="start"${pp.end?` max="${pp.end}"`:''}`,true))}
    ${fld('Planned end date',dateField('pph-e',pp.end,`data-ent="pp" data-id="${pp.id}" data-f="end"${pp.start?` min="${pp.start}"`:''}`,true))}
    ${fld('Status',`<select class="in" id="pph-st" data-ent="pp" data-id="${pp.id}" data-f="status">${statusOpts(PP_STAT,pp.status,PPGLYPH)}</select>`)}
    ${fld('Project',`<button class="plainbtn" data-act="panel-project" data-id="${p.id}" data-push="1" style="padding-top:6px"><span class="mono muted">${esc(p.code)}</span> ${esc(p.name)}</button>`)}
    ${fld('Notes <i>optional</i>',`<textarea class="in" id="pph-n" data-ent="pp" data-id="${pp.id}" data-f="notes" rows="2">${esc(pp.notes)}</textarea>`,{span:1})}
  </div>
  ${late?`<p class="od" style="font-size:12.5px">! The planned end date (${fmt(pp.end)}) has passed and the status isn’t Completed. Update the dates or the status.</p>`:''}
  ${!ppScheduled(pp)&&pp.status!=='Not applicable'?'<p class="warnt" style="font-size:12.5px">Unscheduled: set a start and an end date to show this phase as a bar.</p>':''}
  <div class="pn-sec"><div class="pn-sec-h"><h3>Suggest dates</h3><button class="btn sm" data-act="pp-suggest" data-id="${pp.id}">Suggest from deliverables</button></div>
    ${sg?`<div class="sugbox">${sg.none?'No deliverable in this phase has a due date, so there is nothing to suggest from.':`Suggested from ${plural(sg.n,'deliverable')}: <b>${fmt(sg.start)} – ${fmt(sg.end)}</b>. Nothing changes until you apply it.`}<div style="display:flex;gap:6px;margin-top:6px">${sg.none?'':`<button class="btn sm primary" data-act="pp-apply" data-id="${pp.id}">Apply these dates</button>`}<button class="btn sm ghost" data-act="pp-dismiss" data-id="${pp.id}">Dismiss</button></div></div>`:'<p class="hint">Proposes the period from the earliest start or due date to the latest due date of this phase’s deliverables. You decide whether to apply it.</p>'}</div>
  <section class="pn-sec"><div class="pn-sec-h"><h3>Deliverables in this phase</h3><button class="btn sm" data-act="add-deliv-phase" data-pid="${p.id}" data-phase="${pp.phaseId}">+ Add deliverable</button></div>
    ${ds.length?`<ul class="mini-list">${ds.map(d=>`<li><span class="dia-sw" style="--c:${g.color}"></span><button class="plainbtn grow" data-act="panel-deliv" data-id="${d.id}" data-push="1">${esc(d.name)}</button>${d.milestoneId?'<span class="chip c-n" title="Standard milestone">Standard</span>':''}<span class="num">${d.due?fmt(d.due):'No due date'}</span>${dlStatusChip(d)}${outOfPhase(d)?'<span class="chip c-w">Outside phase dates</span>':''}</li>`).join('')}</ul>`:'<p class="muted">No deliverables in this phase yet.</p>'}
    ${tks.length?`<p class="hint">${plural(tks.length,'general task')} linked directly to this phase.</p>`:''}</section>
  <section class="pn-sec"><div class="pn-sec-h"><h3>Phase definition</h3><button class="btn sm ghost" data-act="goto-def" data-id="${g.id}">Edit in Settings</button></div>
    <dl class="defl"><dt>Description and purpose</dt><dd>${g.description?esc(g.description):'<span class="muted">Not defined yet.</span>'}</dd><dt>Completion criteria</dt><dd>${g.completion?esc(g.completion):'<span class="muted">Not defined yet.</span>'}</dd><dt>Standard milestones</dt><dd>${g.milestones.length?g.milestones.map(m=>`${esc(m.name)}${m.target!=null?` <span class="muted">(${m.target}% target)</span>`:''}`).join(' · '):'<span class="muted">None defined.</span>'}</dd></dl>
    <p class="hint">Shared by every project. Changing it in Settings updates all projects.</p></section>
  <div class="pn-actions"><button class="btn" data-act="open-full" data-id="${p.id}" data-tab="phases">Open project phases</button></div>`;
}
function delivRefHTML(d){
  const f=findMs(d.milestoneId);if(!f)return '';const m=f.ms,chg=msChanged(d);
  const items=m.checklist,done=items.filter(c=>d.checks[c.id]).length;
  return `<section class="pn-sec msref"><div class="pn-sec-h"><h3>Standard milestone: ${esc(m.name)}</h3><button class="btn sm ghost" data-act="goto-def" data-id="${f.phase.id}">Definition</button></div>
    ${chg?`<div class="pn-warn" role="status"><span>The reference criteria for “${esc(m.name)}” changed on ${fmt(m.updatedAt.slice(0,10))}.${d.status==='Delivered'?' This deliverable stays Delivered.':''} Review the checklist below.</span><button class="btn sm" data-act="ms-review" data-id="${d.id}">Mark as reviewed</button></div>`:''}
    <dl class="defl">${m.target!=null?`<dt>Target development level</dt><dd><b>${m.target}%</b> <span class="muted">— an agreed level of design development, not time elapsed or tasks completed.</span></dd>`:''}<dt>Description</dt><dd>${m.description?esc(m.description):'<span class="muted">Not defined yet.</span>'}</dd><dt>Expected outputs</dt><dd>${m.outputs?esc(m.outputs):'<span class="muted">Not defined yet.</span>'}</dd></dl>
    <div class="pn-sec-h"><h3 style="font-size:11px">Criteria checklist</h3><span class="muted" style="font-size:12px">${items.length?`${done} of ${items.length} checked for this deliverable`:''}</span></div>
    ${items.length?`<ul class="checklist">${items.map(c=>`<li><label class="chk block"><input type="checkbox" id="dc-${d.id}-${c.id}" data-ent="dcheck" data-id="${d.id}" data-c="${c.id}"${d.checks[c.id]?' checked':''}> <span>${esc(c.text||'(empty criterion)')}</span></label></li>`).join('')}</ul>`:'<p class="hint">No criteria defined for this milestone yet. Add them in Settings → Phases &amp; milestones.</p>'}</section>`;
}


/* ===== app/16-settings.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- Settings ---------- */
function phaseUse(id){return {projects:new Set(S.projectPhases.filter(x=>x.phaseId===id).map(x=>x.projectId)).size,delivs:S.deliverables.filter(d=>d.phaseId===id).length,tasks:S.tasks.filter(t=>!t.deliverableId&&t.phaseId===id).length,def:S.defaults.phaseIds.includes(id)}}
function renderSettings(){
  const tab=ui.stab||'phases';
  let h=`<div class="pagehead"><h1>Settings</h1></div><div class="tabs" role="tablist">${[['phases','Phases & milestones'],['defaults','Project defaults'],['people','People'],['workflow','Company workflow'],['brand','Company & appearance'],['data','Data & backup']].map(([v,l])=>`<button role="tab" data-act="stab" data-v="${v}" aria-selected="${tab===v}">${esc(l)}</button>`).join('')}</div>`;
  if(tab==='defaults')return h+settingsDefaults();
  if(tab==='people')return h+settingsPeople();
  if(tab==='data')return h+settingsData();
  if(tab==='brand')return h+settingsBrand();
  if(tab==='workflow')return h+settingsWorkflow();
  return h+settingsPhases();
}
function settingsPhases(){
  let h=`<p class="note" style="margin-bottom:10px">Project phases are shared by every project. Edit them here: name, colour, order and availability update all projects immediately (the order is also the order in the Gantt). Open <b>Details &amp; milestones</b> for the description, completion criteria and standard milestones. A milestone’s <b>target %</b> is an agreed level of design development, not time elapsed or progress.</p>
  <div class="phhead" aria-hidden="true"><span>Order</span><span>Colour</span><span>Phase name</span><span>New projects</span><span>Used by</span><span></span></div>`;
  S.phases.forEach((g,i)=>{const u=phaseUse(g.id),open=ui.phOpen.has(g.id);
    h+=`<div class="phcard${open?' open':''}" data-ph="${g.id}"><div class="phrow">
      <div class="phord"><span class="num">${i+1}</span><button class="iconbtn" data-act="gph-move" data-id="${g.id}" data-d="-1"${i===0?' disabled':''} aria-label="Move ${esc(g.name)} up">${ICON.up}</button><button class="iconbtn" data-act="gph-move" data-id="${g.id}" data-d="1"${i===S.phases.length-1?' disabled':''} aria-label="Move ${esc(g.name)} down">${ICON.down}</button></div>
      <div class="phcol"><input type="color" id="gp-${g.id}-c" data-ent="gphase" data-id="${g.id}" data-f="color" value="${g.color}" aria-label="Colour picker for ${esc(g.name)}"><input class="in mono" id="gp-${g.id}-hex" data-ent="gphase" data-id="${g.id}" data-f="hex" value="${g.color.toUpperCase()}" maxlength="7" aria-label="HEX colour for ${esc(g.name)}"></div>
      <div class="fl phname"><input class="in" id="gp-${g.id}-n" data-ent="gphase" data-id="${g.id}" data-f="name" value="${esc(g.name)}" maxlength="60" aria-label="Phase name"><em class="err"></em></div>
      <label class="chk"><input type="checkbox" id="gp-${g.id}-a" data-ent="gphase" data-id="${g.id}" data-f="active"${g.active?' checked':''}> Available</label>
      <span class="meta">${plural(u.projects,'project')} · ${plural(u.delivs,'deliverable')}</span>
      <div class="phact"><button class="btn sm ghost" id="gp-${g.id}-t" data-act="ph-toggle" data-id="${g.id}" aria-expanded="${open}" aria-controls="gp-${g.id}-body">Details &amp; milestones (${g.milestones.length}) <span aria-hidden="true">${open?'▴':'▾'}</span></button><button class="iconbtn del" data-act="gph-del" data-id="${g.id}" aria-label="Delete ${esc(g.name)}" title="Delete phase">${ICON.del}</button></div></div>
    ${open?`<div class="phbody" id="gp-${g.id}-body"><div class="fgrid3">
      ${fld('Description and purpose',`<textarea class="in" id="gp-${g.id}-d" data-ent="gphase" data-id="${g.id}" data-f="description" rows="2" placeholder="Example (edit): What this phase is for and what it hands over to the next one.">${esc(g.description)}</textarea>`,{span:1})}
      ${fld('Completion criteria',`<textarea class="in" id="gp-${g.id}-cc" data-ent="gphase" data-id="${g.id}" data-f="completion" rows="2" placeholder="Example (edit): Agreed with the client; all deliverables issued; comments closed out.">${esc(g.completion)}</textarea>`,{span:1})}
    </div>
    <div class="pn-sec-h" style="margin-top:12px"><h3>Standard milestones</h3><button class="btn sm" data-act="ms-add" data-pid="${g.id}">+ Add standard milestone</button></div>
    ${g.milestones.length?g.milestones.map(m=>{const n=S.deliverables.filter(d=>d.milestoneId===m.id).length;return `<div class="msbox"><div class="fgrid3">
      ${fld('Milestone name',`<input class="in" id="ms-${m.id}-n" data-ent="ms" data-pid="${g.id}" data-id="${m.id}" data-f="name" value="${esc(m.name)}" maxlength="60">`)}
      ${fld('Target level % <i>optional</i>',`<input class="in" type="number" min="0" max="100" step="1" id="ms-${m.id}-t" data-ent="ms" data-pid="${g.id}" data-id="${m.id}" data-f="target" value="${m.target??''}" placeholder="e.g. 50" style="max-width:110px">`)}
      ${fld('Used by',`<span style="padding-top:6px">${plural(n,'deliverable')}</span>`)}
      ${fld('Description',`<textarea class="in" id="ms-${m.id}-d" data-ent="ms" data-pid="${g.id}" data-id="${m.id}" data-f="description" rows="2" placeholder="Example (edit): What this milestone means for the team and the client.">${esc(m.description)}</textarea>`,{span:1})}
      ${fld('Expected outputs',`<textarea class="in" id="ms-${m.id}-o" data-ent="ms" data-pid="${g.id}" data-id="${m.id}" data-f="outputs" rows="2" placeholder="Example (edit): Layouts, schedules and reports issued at this stage.">${esc(m.outputs)}</textarea>`,{span:1})}
    </div>
    <div class="pn-sec-h" style="margin-top:8px"><h3 style="font-size:11px">Criteria checklist</h3></div>
    <div class="clist">${m.checklist.map(c=>`<div class="srow"><input class="in grow" id="cl-${c.id}" data-ent="cli" data-pid="${g.id}" data-mid="${m.id}" data-id="${c.id}" value="${esc(c.text)}" placeholder="Criterion" aria-label="Criterion"><button class="iconbtn del" data-act="cli-del" data-pid="${g.id}" data-mid="${m.id}" data-id="${c.id}" aria-label="Remove criterion">${ICON.del}</button></div>`).join('')||'<p class="hint">No criteria yet. Example (edit to suit): “Lighting layouts coordinated with the architectural reflected ceiling plan”.</p>'}</div>
    <div class="data-actions" style="margin-top:6px"><button class="btn sm" data-act="cli-add" data-pid="${g.id}" data-mid="${m.id}">+ Add criterion</button><span class="spacer"></span>${(k=>`<button class="btn sm ghost" data-act="ms-move" data-pid="${g.id}" data-id="${m.id}" data-d="-1"${k===0?' disabled':''} aria-label="Move ${esc(m.name)} earlier in the order">Move up</button><button class="btn sm ghost" data-act="ms-move" data-pid="${g.id}" data-id="${m.id}" data-d="1"${k===g.milestones.length-1?' disabled':''} aria-label="Move ${esc(m.name)} later in the order">Move down</button>`)(g.milestones.indexOf(m))}<button class="btn sm ghost danger-t" data-act="ms-del" data-pid="${g.id}" data-id="${m.id}">Delete milestone</button></div></div>`}).join(''):'<p class="hint">No standard milestones. Deliverables in this phase will all be additional deliverables.</p>'}
    </div>`:''}</div>`});
  h+=`<form class="addrow" data-form="phase-add"><input class="in" name="name" id="ph-new" placeholder="New phase name" maxlength="60" aria-label="New phase name" style="max-width:320px"><button class="btn">Add phase</button></form><p class="hint" style="margin-top:6px">New phases can only be created here. Projects and deliverables select from this list.</p>`;
  return h;
}
function settingsDefaults(){
  const def=S.defaults.phaseIds.map(phase).filter(Boolean),others=S.phases.filter(g=>!S.defaults.phaseIds.includes(g.id));
  return `<div class="sgrid"><section class="panelbox"><h2>Phases added to new projects</h2><p class="note" style="margin:0 0 8px">Ticked phases are created in this order, without dates, when a project is created. You can add other phases to a project later.</p>
    <div class="slist">${def.map((g,i)=>`<div class="srow"><input type="checkbox" id="df-${g.id}" data-def="${g.id}" checked aria-label="Add ${esc(g.name)} to new projects"><span class="sw" style="--c:${g.color}"></span><span class="grow">${esc(g.name)}${g.active?'':' <span class="chip c-n">Inactive</span>'}</span><button class="iconbtn" data-act="def-move" data-id="${g.id}" data-d="-1"${i===0?' disabled':''} aria-label="Move up">${ICON.up}</button><button class="iconbtn" data-act="def-move" data-id="${g.id}" data-d="1"${i===def.length-1?' disabled':''} aria-label="Move down">${ICON.down}</button></div>`).join('')}
    ${others.map(g=>`<div class="srow"><input type="checkbox" id="df-${g.id}" data-def="${g.id}"${g.active?'':' disabled'} aria-label="Add ${esc(g.name)} to new projects"><span class="sw" style="--c:${g.color}"></span><span class="grow muted">${esc(g.name)}${g.active?'':' (inactive)'}</span></div>`).join('')}</div></section>
    <section class="panelbox"><h2>Disciplines</h2><p class="note" style="margin:0 0 8px">Used to tag tasks, as the services of each project (several per project) and as each person’s primary discipline (Resources groups people by it). Renaming one updates everything that uses it.</p><div class="slist">${S.services.length?S.services.map(sv=>{const n=S.tasks.filter(t=>t.serviceId===sv.id).length;return `<div class="srow"><input class="in grow" id="sv-${sv.id}" data-ent="service" data-id="${sv.id}" data-f="name" value="${esc(sv.name)}" aria-label="Discipline name"><span class="meta">${plural(n,'task')}${(k=>k?` · ${plural(k,'person','people')}`:'')(S.people.filter(pe=>pe.disciplineId===sv.id).length)}</span><button class="iconbtn del" data-act="service-del" data-id="${sv.id}" aria-label="Delete ${esc(sv.name)}" title="Delete">${ICON.del}</button></div>`}).join(''):'<p class="muted">No disciplines.</p>'}</div>
    <form class="addrow" data-form="service-add"><input class="in" name="name" id="sv-new" placeholder="New discipline, e.g. Fire" maxlength="60" aria-label="New discipline"><button class="btn">Add</button></form></section>
    <section class="panelbox"><h2>Project teams</h2><p class="note" style="margin:0 0 8px">A classification of projects (not of people). Shown and filterable in Resources.</p><div class="slist">${S.projectTeams.map(t=>{const n=S.projects.filter(p=>p.teamId===t.id).length;return `<div class="srow"><input class="in grow" id="tm-${t.id}" data-tm="${t.id}" value="${esc(t.name)}" maxlength="60" aria-label="Project team name"><span class="meta">${plural(n,'project')}</span><button class="iconbtn del" data-act="team-del" data-id="${t.id}" aria-label="Delete ${esc(t.name)}" title="Delete">${ICON.del}</button></div>`}).join('')||'<p class="muted">No project teams yet.</p>'}</div>
    <form class="addrow" data-form="team-add"><input class="in" name="name" id="tm-new" placeholder="New project team" maxlength="60" aria-label="New project team"><button class="btn">Add</button></form></section></div>`;
}
function settingsPeople(){
  const usedP=id=>({pm:S.projects.filter(p=>p.pmId===id).length,own:S.deliverables.filter(d=>d.ownerId===id).length,tk:S.tasks.filter(t=>t.assignedToId===id).length});
  const svo=sel=>`<option value="">Not set</option>${S.services.map(s=>`<option value="${s.id}"${s.id===sel?' selected':''}>${esc(s.name)}</option>`).join('')}`;
  return `<section class="panelbox"><h2>People</h2><p class="note" style="margin:0 0 8px">PMs, deliverable responsibles, task assignees and Resources columns come from this list. Weekly capacity is optional: until it is set, Resources shows “Capacity not set” and doesn’t calculate over- or under-allocation. Inactive people keep their history and are hidden in Resources unless you choose to show them.</p>
    ${S.people.length?`<div class="twrap"><table class="tbl edit ppl"><thead><tr><th>Name</th><th>Primary discipline</th><th>Roles</th><th>Weekly capacity (h)</th><th>Active</th><th>Used by</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>${peopleSorted().map(pe=>`<tr class="${pe.active===false?'inact':''}"><td style="min-width:180px"><input id="pe-${pe.id}" data-ent="person" data-id="${pe.id}" data-f="name" value="${esc(pe.name)}" aria-label="Name"></td>
      <td style="min-width:150px"><select id="pe-${pe.id}-d" data-pf="disciplineId" data-id="${pe.id}" aria-label="${esc(pe.name)} primary discipline">${svo(pe.disciplineId)}</select></td>
      <td style="min-width:170px">${rolePicker('data-perole',pe.id,pe.roleIds,esc(pe.name)+' roles')}</td>
      <td><div class="fl" style="min-width:110px"><input id="pe-${pe.id}-c" data-pf="capacity" data-id="${pe.id}" value="${pe.capacity!=null?fmtH(pe.capacity):''}" placeholder="Not set" inputmode="decimal" aria-label="${esc(pe.name)} weekly capacity in hours"><em class="err"></em></div></td>
      <td><label class="chk"><input type="checkbox" id="pe-${pe.id}-a" data-pf="active" data-id="${pe.id}"${pe.active!==false?' checked':''}> ${pe.active!==false?'Active':'Inactive'}</label></td>
      <td class="meta">${personUse(usedP(pe.id))}${(n=>n?` · planned in ${plural(n,'week')}`:'')(new Set(S.assignments.filter(a=>a.personId===pe.id).map(a=>a.weekStart)).size)}</td>
      <td class="act"><button class="iconbtn del" data-act="person-del" data-id="${pe.id}" aria-label="Remove ${esc(pe.name)}" title="Remove">${ICON.del}</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">No people yet.</p>'}
    <form class="addrow" data-form="person-add"><input class="in" name="name" id="pe-new" placeholder="Full name" maxlength="60" aria-label="New person"><button class="btn">Add person</button></form></section>${settingsRoles()}`;
}
function settingsData(){
  const ex=S.projects.filter(p=>p.example).length,exNoDates=S.projects.filter(p=>p.example).some(p=>ppOf(p.id).every(pp=>!pp.start&&!pp.end));
  return `<div class="sgrid"><section class="panelbox"><h2>Data &amp; backup</h2>
    <p class="note"><strong>Where your data lives:</strong> in this browser’s local storage, on this computer only. It stays when you close and reopen ${esc(appName())}, but it isn’t shared with colleagues or other devices, and clearing browser data deletes it. Export a backup regularly. Saved task views and Favorites are part of this data and are included in backups; on another computer they appear only after importing the same backup. They are not shared in real time.</p>
    <div class="data-actions"><button class="btn primary" data-act="export">Export backup</button><label class="btn" for="import-file" style="cursor:pointer">Import backup…</label><input type="file" id="import-file" accept=".json,application/json" hidden><button class="btn ghost" data-act="import-paste">Paste backup text</button></div>
    <p class="note" style="margin-top:10px">${S.projects.length} projects · ${S.projectPhases.length} project phases · ${S.deliverables.length} deliverables · ${S.tasks.length} tasks · ${S.people.length} people${lastSaved?` · last saved ${hhmm(lastSaved)}`:''}</p></section>
    <section class="panelbox"><h2>Example data</h2>${ex?`<p class="note">${plural(ex,'example project')} loaded, marked <span class="ex">Example</span>. Removing them also removes their phases, deliverables, tasks, and example people who aren’t used elsewhere.</p><div class="data-actions"><button class="btn" data-act="remove-examples">Remove example data</button>${missingExampleTasks().length?'<button class="btn ghost" data-act="add-example-tasks">Add example tasks</button>':''}${exNoDates?'<button class="btn ghost" data-act="ex-phases">Add example phase dates</button>':''}</div>`:`<p class="note">No example projects loaded.</p><div class="data-actions"><button class="btn" data-act="load-examples">Load example projects</button></div>`}
    <div class="data-actions" style="margin-top:14px;padding-top:10px;border-top:1px solid var(--line)"><button class="btn ghost danger-t" data-act="reset-all">Delete all data…</button></div></section></div>`;
}


/* ===== app/17-dialogs.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- dialogs: new project, standard milestones, duplicate ---------- */
function openNewProject(){
  const def=S.defaults.phaseIds.map(phase).filter(g=>g&&g.active);
  openModal(`<form data-form="new-project" novalidate><div class="m-head"><div><div class="eyebrow">New project</div><h2>Create a project</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
    <div class="fgrid">
      <label class="fld span2"><span class="lb">Project name</span><input class="in" name="name" maxlength="120" placeholder="e.g. Riverside Medical Centre" autocomplete="off"><em class="err"></em></label>
      <label class="fld"><span class="lb">Code / number</span><input class="in mono" name="code" maxlength="30" placeholder="e.g. AZ-2431" autocomplete="off"><em class="err"></em></label>
      <label class="fld"><span class="lb">Status</span><select class="in" name="status">${opts(P_STAT,'Not started')}</select></label>
      <label class="fld"><span class="lb">Client <i>optional</i></span><input class="in" name="client" maxlength="120"></label>
      <div class="fld"><span class="lb">PM / responsible <i>optional</i></span>${personPicker('np-pm','',`name="pmId"`,undefined,'in')}</div>
      <label class="fld"><span class="lb">Project team <i>optional</i></span><select class="in" name="teamId"><option value="">Not set</option>${S.projectTeams.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label>
      <div class="fld span2"><span class="lb" id="np-svc-lab">Services <i>optional</i></span>${svcPicker('np-svc',[],{form:true,labelledby:'np-svc-lab'})}</div>
    </div>
    <p class="hint">Phases added automatically, without dates: ${def.length?def.map(g=>`<span class="nowrap"><span class="sw" style="--c:${g.color}"></span> ${esc(g.name)}</span>`).join(', '):'none'}. Change this in Settings → Project defaults.</p>
    <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Create project</button></div></form>`);
}
function openTemplate(pid){
  const p=project(pid),pps=ppOf(pid).filter(pp=>pp.status!=='Not applicable'),existing=new Set(delivsOf(pid).filter(d=>d.milestoneId).map(d=>d.milestoneId));
  const rows=pps.flatMap(pp=>phase(pp.phaseId).milestones.map(m=>({pp,m})));
  if(!rows.length){openModal(`<div class="m-head"><div><h2>No standard milestones to add</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div><p>None of this project’s phases has standard milestones yet. Define them in Settings → Phases &amp; milestones, or add deliverables one by one.</p><div class="m-actions"><button class="btn" data-act="modal-close">Close</button><button class="btn primary" data-act="nav" data-to="settings">Open Settings</button></div>`);return}
  let i=0;
  openModal(`<form data-form="tpl-apply" data-pid="${pid}" novalidate><div class="m-head"><div><div class="eyebrow"><span class="mono">${esc(p.code)}</span> · ${esc(p.name)}</div><h2>Add standard milestones</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
    <p class="hint">Tick the milestones this project needs. Nothing is added unless you select it. Rename them if needed and enter the dates you know; leave the due date empty to keep one without a date.</p>
    <div class="twrap"><table class="tbl tpl-tbl"><thead><tr><th>Use</th><th>Deliverable name</th><th>Phase</th><th>Start</th><th>Due</th></tr></thead><tbody>
    ${rows.map(({pp,m})=>{const k=i++,dup=existing.has(m.id);return `<tr class="off" data-row="${k}"><td><input type="checkbox" name="use-${k}" aria-label="Use ${esc(m.name)}"><input type="hidden" name="ms-${k}" value="${m.id}"><input type="hidden" name="ph-${k}" value="${pp.phaseId}"></td><td><input class="in" name="name-${k}" value="${esc(m.name)}" maxlength="120" aria-label="Name">${dup?'<div class="hint">Already used in this project</div>':''}${m.target!=null?`<div class="hint">${m.target}% target level</div>`:''}</td><td class="nowrap"><span class="sw" style="--c:${phColor(pp.phaseId)}"></span> ${esc(ppName(pp))}</td><td>${dateField('tp-s-'+k,'',`name="s-${k}" aria-label="Start date"`)}</td><td>${dateField('tp-e-'+k,'',`name="e-${k}" aria-label="Due date"`)}</td></tr>`}).join('')}
    </tbody></table></div><p class="err" id="tpl-err" style="color:var(--danger)" hidden></p>
    <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary" id="tpl-submit">Add selected</button></div></form>`,{wide:true,focus:'input[type=checkbox]'});
  updateTplCount();
}
function updateTplCount(){const f=modalRoot.querySelector('form[data-form=tpl-apply]');if(!f)return;const n=[...f.querySelectorAll('input[type=checkbox]')].filter(c=>c.checked).length;const b=f.querySelector('#tpl-submit');b.textContent=n?`Add ${plural(n,'deliverable')}`:'Select at least one';b.disabled=!n}
function openDuplicate(id){
  const p=project(id);const n=delivsOf(id).length,nt=tasksOf(id).length,np=ppOf(id).length;
  openModal(`<form data-form="dup-project" data-id="${id}" novalidate><div class="m-head"><div><div class="eyebrow">Duplicate</div><h2>New project from ${esc(p.code)}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
    <div class="fgrid"><label class="fld span2"><span class="lb">Project name</span><input class="in" name="name" value="${esc(p.name)} (copy)" maxlength="120"><em class="err"></em></label>
    <label class="fld"><span class="lb">New code</span><input class="in mono" name="code" maxlength="30" placeholder="Must be unique"><em class="err"></em></label>
    <label class="fld"><span class="lb">Client</span><input class="in" name="client" value="${esc(p.client)}" maxlength="120"></label>
    <div class="fld span2"><span class="lb" id="dp-svc-lab">Services</span>${svcPicker('dp-svc',p.serviceIds||[],{form:true,labelledby:'dp-svc-lab'})}</div></div>
    <p class="hint">Its ${plural(np,'phase')} are always copied (Not applicable stays Not applicable).</p>
    <label class="chk block"><input type="checkbox" name="copyD" ${n?'checked':'disabled'}><span>Copy its ${plural(n,'deliverable')}<small>Names, phases, standard milestones, responsible and notes. Checklists start unchecked.</small></span></label>
    <label class="chk block"><input type="checkbox" name="copyDates"><span>Also copy dates<small>Off by default: phases and deliverables start without dates.</small></span></label>
    <label class="chk block"><input type="checkbox" name="copyStatus"><span>Also copy statuses<small>Off by default, so nothing starts as Delivered or Completed.</small></span></label>
    <label class="chk block"><input type="checkbox" name="copyTasks" ${nt?'':'disabled'}><span>Copy its ${plural(nt,'task')}<small>Off by default. Copies start as To Do with no due date.</small></span></label>
    <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Create copy</button></div></form>`,{focus:'input[name=code]'});
}


/* ===== app/18-brand.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- app identity (fixed: Flowlace), company details and logo, light / dark theme ---------- */
const APP_NAME='Flowlace';
const defaultBranding=()=>({appName:APP_NAME}); // kept for backup compatibility; the application name and logo can't be changed
const defaultCompany=()=>({name:(typeof SY!=='undefined'&&SY.company&&SY.company.name)||'My company',legalName:'',taxId:'',address:'',phone:'',email:'',website:'',notes:'',logo:null,logoDark:null});
const CO_FIELDS=[['name','Company name','e.g. Alphazeta Group',80],['legalName','Legal / registered name','e.g. Alphazeta Group Pty Ltd',120],['taxId','Business or tax number','e.g. ABN 12 345 678 901',40],['phone','Phone','+61 8 …',40],['email','Email','projects@company.com',120],['website','Website','https://…',160],['address','Address','Street, city, state, postcode, country',240]];
const okLogo=v=>typeof v==='string'&&/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,/.test(v)&&v.length<900000;
function normBrand(o,d){
  const b=d.branding&&typeof d.branding==='object'?d.branding:{},c=d.company&&typeof d.company==='object'?d.company:{};
  o.branding=defaultBranding();
  const dc=defaultCompany();o.company={};Object.keys(dc).forEach(k=>{if(k==='logo'||k==='logoDark')return;o.company[k]=k in c?String(c[k]||'').slice(0,k==='notes'?2000:240):dc[k]});
  // a logo uploaded in the earlier "application logo" setting becomes the company logo
  o.company.logo=okLogo(c.logo)?c.logo:okLogo(b.logo)?b.logo:null;
  o.company.logoDark=okLogo(c.logoDark)?c.logoDark:(!okLogo(c.logo)&&okLogo(b.logoDark))?b.logoDark:null;
}
const appName=()=>APP_NAME;
function companyLogoHTML(){
  const c=S.company;if(!c.logo&&!c.logoDark)return '';
  const l=c.logo||c.logoDark,d=c.logoDark;
  if(d&&c.logo)return `<img class="clogo lg-light" src="${l}" alt=""><img class="clogo lg-dark" src="${d}" alt="">`;
  return `<img class="clogo chip" src="${l}" alt="">`;
}
function brandHTML(){
  const co=S.company.name.trim(),cl=companyLogoHTML();
  return `<button class="brand" data-act="nav" data-to="overview" aria-label="${APP_NAME}${co?`, ${esc(co)}`:''}: go to Overview"><img class="logo lg-light" src="${LOGO_LIGHT}" alt=""><img class="logo lg-dark" src="${LOGO_DARK}" alt=""><span class="bname">${APP_NAME}</span>${co||cl?`<span class="bco" title="${esc(co)}">${cl}${co?`<span class="bcn">${esc(co)}</span>`:''}</span>`:''}</button>`;
}
/* theme: a personal preference (System / Light / Dark) */
function applyTheme(){const t=prefs.theme;if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme;
  const m=document.querySelector('meta[name=color-scheme]');if(m)m.content=t==='light'?'light':t==='dark'?'dark':'light dark'}
const isDark=()=>prefs.theme==='dark'||(prefs.theme!=='light'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
function themeBtn(){const d=isDark();return `<button class="iconbtn themeb" data-act="theme-toggle" aria-label="${d?'Switch to light mode':'Switch to dark mode'}" title="${d?'Light mode':'Dark mode'}">${d?ICON.sun:ICON.moon}</button>`}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(!prefs.theme||prefs.theme==='system')render()})}catch(e){}

function settingsBrand(){
  const c=S.company,th=prefs.theme||'system';
  const logoBox=(k,label,val,hint)=>`<div class="logo-row"><div class="logo-prev${k==='dark'?' dk':''}">${val?`<img src="${val}" alt="${esc(label)}">`:'<span class="muted" style="font-size:11px">No logo</span>'}</div>
    <div class="logo-meta"><b>${esc(label)}</b><span class="hint">${hint}</span>
    <div class="data-actions"><label class="btn sm" for="logo-file-${k}" style="cursor:pointer">${val?'Replace image…':'Upload image…'}</label><input type="file" id="logo-file-${k}" data-logo="${k}" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>${val?`<button class="btn sm ghost" data-act="logo-reset" data-k="${k}">Remove</button>`:''}</div></div></div>`;
  return `<div class="sgrid"><section class="panelbox"><h2>Company</h2><p class="note" style="margin:0 0 10px">The company whose projects are managed here. Its logo and name appear in the top bar next to ${APP_NAME}; all details are saved with the data and included in backups.</p>
    <div class="fgrid">${CO_FIELDS.map(([k,l,ph,max])=>fld(esc(l),`<input class="in" id="co-${k}" data-cf="${k}" value="${esc(c[k])}" maxlength="${max}" placeholder="${esc(ph)}"${k==='email'?' type="email"':k==='website'?' type="url"':''}><em class="err"></em>`,{span:k==='address'})).join('')}
    ${fld('Notes',`<textarea class="in" id="co-notes" data-cf="notes" rows="3" maxlength="2000" placeholder="Offices, standards, billing contacts…">${esc(c.notes)}</textarea>`,{span:1})}</div></section>
  <div style="display:flex;flex-direction:column;gap:14px"><section class="panelbox"><h2>Company logo</h2>
    ${logoBox('light','Company logo',c.logo,'Shown in the top bar beside the company name. Wide or square images work; shown about 22 px high.')}
    ${logoBox('dark','Company logo for dark mode',c.logoDark,c.logo?'Optional. Without it the logo sits on a light tile in dark mode.':'Optional.')}
    <p class="hint" style="margin-top:6px">Images are stored with the data (and in backups), resized to at most 256 px. The ${APP_NAME} name and logo are fixed.</p></section>
  <section class="panelbox"><h2>Appearance</h2>
    <div class="seg" role="group" aria-label="Theme">${[['system','System'],['light','Light'],['dark','Dark']].map(([v,l])=>`<button data-act="theme-set" data-v="${v}" aria-pressed="${th===v}">${l}</button>`).join('')}</div>
    <p class="hint" style="margin-top:8px">System follows your computer’s light or dark setting. The moon / sun button in the top bar switches quickly. This choice is saved in this browser only.</p></section></div></div>`;
}
function readLogo(file,cb){
  if(!file)return;if(!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)){toast('Use a PNG, JPG, WebP or SVG image.','err');return}
  if(file.size>3e6){toast('That image is larger than 3 MB. Use a smaller file.','err');return}
  const r=new FileReader();r.onerror=()=>toast('Could not read that image.','err');
  r.onload=()=>{const url=String(r.result);
    if(file.type==='image/svg+xml'){if(url.length>300000){toast('That SVG is too large (max 200 KB).','err');return}cb(url);return}
    const img=new Image();img.onload=()=>{const k=Math.min(1,256/Math.max(img.width,img.height)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(img.width*k));cv.height=Math.max(1,Math.round(img.height*k));cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);cb(cv.toDataURL('image/png'))};
    img.onerror=()=>toast('Could not read that image.','err');img.src=url};
  r.readAsDataURL(file);
}
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset.cf){const k=el.dataset.cf,v=el.value.trim();
    if(k==='email'&&v&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)){fieldError(el,'Check the email address.');return}
    if(k==='website'&&v&&!/^https?:\/\//i.test(v)){el.value='https://'+v}
    clearFieldError(el);const nv=k==='website'&&v&&!/^https?:\/\//i.test(v)?'https://'+v:v;if(S.company[k]===nv)return;S.company[k]=nv;save();if(k==='name')render();setSaveInd();return}
  if(el.dataset.logo){const k=el.dataset.logo,f=el.files&&el.files[0];el.value='';
    readLogo(f,url=>{if(k==='dark')S.company.logoDark=url;else S.company.logo=url;save();render();toast(k==='dark'?'Dark-mode company logo updated':'Company logo updated')});return}
});


/* ===== app/19-resources.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- Resources: planned hours per project, person and week ----------
   Columns come from People, cells from S.assignments (one record per project + person + week).
   Phase and Next delivery are read from the existing project phases and deliverables. */
const RF0=()=>({project:'',pm:'',team:'',phase:'',status:'',discipline:'',person:''});
const fmtH=n=>n==null?'':String(r2(n));
const team=id=>S.projectTeams.find(t=>t.id===id);
const resWeek=()=>{if(!ui.resWeek)ui.resWeek=prefs.resWeek&&isOK(prefs.resWeek)?weekOf(prefs.resWeek):thisWeek();return ui.resWeek};
function setResWeek(w){ui.resWeek=weekOf(w);prefs.resWeek=ui.resWeek;savePrefs()}
function weekLabel(w){const s=iso2dn(w),e=s+6,sd=new Date(s*DAY),ed=new Date(e*DAY),M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `Mon ${sd.getUTCDate()} ${M[sd.getUTCMonth()]} – Sun ${ed.getUTCDate()} ${M[ed.getUTCMonth()]} ${ed.getUTCFullYear()}`}
function isoWeekNo(w){const d=new Date(iso2dn(w)*DAY);d.setUTCDate(d.getUTCDate()+3);const y=new Date(Date.UTC(d.getUTCFullYear(),0,4));return 1+Math.round(((d-y)/864e5-3+((y.getUTCDay()+6)%7))/7)}
function asgFind(pid,peid,w){return S.assignments.find(a=>a.projectId===pid&&a.personId===peid&&a.weekStart===w)}
function setAsg(pid,peid,w,hours,note){
  const a=asgFind(pid,peid,w),now=new Date().toISOString();
  if(hours==null){if(a)S.assignments=S.assignments.filter(x=>x!==a);return null}
  if(a){a.hours=r2(hours);if(note!==undefined)a.note=note;a.updatedAt=now;return a}
  const x={id:uid('as'),projectId:pid,personId:peid,weekStart:w,hours:r2(hours),note:note||'',createdAt:now,updatedAt:now};S.assignments.push(x);return x;
}
const weekAsg=w=>S.assignments.filter(a=>a.weekStart===w);
const loadFor=(peid,w)=>r2(S.assignments.filter(a=>a.personId===peid&&a.weekStart===w).reduce((s,a)=>s+a.hours,0));
const projWeekTotal=(pid,w)=>r2(S.assignments.filter(a=>a.projectId===pid&&a.weekStart===w).reduce((s,a)=>s+a.hours,0));
function capFor(peid,w){const o=S.capacityOverrides.find(x=>x.personId===peid&&x.weekStart===w);const pe=person(peid),def=pe&&pe.capacity!=null?pe.capacity:null;
  return o?{h:o.hours,override:true,def,note:o.note}:{h:def,override:false,def}}
function capStatus(load,cap){
  if(cap==null)return {cls:'none',label:'Capacity not set',short:'—'};
  const d=r2(cap-load);if(d<0)return {cls:'over',label:`Overallocated +${fmtH(-d)} h`,short:`+${fmtH(-d)}`};
  if(d>0)return {cls:'rem',label:`Remaining ${fmtH(d)} h`,short:`${fmtH(d)} left`};return {cls:'full',label:'Fully allocated',short:'Full'}}
function parseHours(s){
  s=String(s).trim().replace(',','.');if(s==='')return {empty:true};
  if(/^-/.test(s))return {err:'Hours can’t be negative.'};
  if(!/^(\d+(\.\d*)?|\.\d+)$/.test(s))return {err:`“${s}” isn’t a number of hours.`};
  const n=+s;if(n>168)return {err:'A week has 168 hours; check this value.'};
  return {v:r2(n)};
}
/* phases and deliverables, read from the planning */
function weekPhases(pid,w){const ws=iso2dn(w),we=ws+6;return ppOf(pid).filter(pp=>ppScheduled(pp)&&pp.status!=='Not applicable'&&iso2dn(pp.start)<=we&&iso2dn(pp.end)>=ws)}
function nextDelivery(pid){const pend=delivsOf(pid).filter(d=>d.status!=='Delivered'),dated=pend.filter(d=>d.due).sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:delivCmp(a,b));return {next:dated[0]||null,pend,dated}}
function phaseCell(p,w){
  const ws=weekPhases(p.id,w);
  if(!ppOf(p.id).some(ppScheduled))return '<span class="muted">Phase dates not set</span>';
  if(!ws.length)return '<span class="muted">No phase this week</span>';
  return ws.map(pp=>`<button class="rph" data-act="panel-pphase" data-id="${pp.id}" title="${esc(ppName(pp))} · ${fmt(pp.start)} – ${fmt(pp.end)} · ${esc(pp.status)}"><span class="sw" style="--c:${phColor(pp.phaseId)}"></span>${esc(ppName(pp))}${ppLate(pp)?' <b class="od">!</b>':''}</button>`).join('');
}
function deliveryCell(p){
  const {next}=nextDelivery(p.id);if(!next)return '<span class="muted">—</span>';
  return `<button class="rdl" data-act="panel-deliv" data-id="${next.id}" title="Open ${esc(next.name)}"><span class="nm">${esc(next.name)}</span><span class="dt">${fmt(next.due)}</span></button>`;
}
/* header indicator: planned hours on ALL projects this week / weekly capacity */
function loadInd(peid,w){
  const pe=person(peid),l=loadFor(peid,w),c=capFor(peid,w),over=c.h!=null&&l>c.h;
  return `<button class="rload${over?' over':''}${c.override?' ovr':''}" id="rl-${peid}" data-act="rs-cap" data-id="${peid}" title="Planned hours this week on all projects / weekly capacity${c.override?' (changed for this week)':''}. Select to change this week’s capacity." aria-label="${esc(pe.name)}: ${fmtH(l)} planned hours of ${c.h!=null?fmtH(c.h)+' hours capacity':'capacity not set'}${over?', overallocated':''}. Change capacity for this week" aria-haspopup="dialog">${over?'<span class="ov-ic" aria-hidden="true">▲</span>':''}${fmtH(l)} / ${c.h!=null?fmtH(c.h):'—'} h${c.override?'<span aria-hidden="true">*</span>':''}</button>`;
}
/* which projects and people are in the meeting */
const projActive=p=>!p.archived&&p.status!=='Completed';
function resBaseProjects(w){const has=new Set(weekAsg(w).map(a=>a.projectId)),R=S.resMeeting;
  return S.projects.filter(p=>projActive(p)||has.has(p.id)||R.added.includes(p.id))}
function resRows(w){
  const f=prefs.resF,R=S.resMeeting;
  return resBaseProjects(w).filter(p=>!R.hidden.includes(p.id)).filter(p=>(!f.project||p.id===f.project)&&(!f.pm||p.pmId===f.pm)&&(!f.team||(f.team==='__none'?!p.teamId:p.teamId===f.team))&&(!f.status||p.status===f.status)&&(!f.phase||weekPhases(p.id,w).some(pp=>pp.phaseId===f.phase))).sort(codeSort).sort(resCmp(w));
}
/* column sorting (Team, Project, Phase, Next delivery, each person, Total). No sort = creation order. Empty values always last. */
const RS_NUM=k=>k==='total'||k.startsWith('p:');
function resCmp(w){
  const S_=prefs.resSort;if(!S_||!S_.k)return ()=>0;const k=S_.k,dir=S_.dir<0?-1:1;
  const tIdx=id=>{const i=S.projectTeams.findIndex(t=>t.id===id);return i<0?null:i};
  const val=p=>{switch(k){case 'team':return tIdx(p.teamId);case 'project':return p.code.toLowerCase();
    case 'phase':{const ps=weekPhases(p.id,w);return ps.length?phIdxId(ps[0].phaseId):null}
    case 'delivery':{const n=nextDelivery(p.id).next;return n?n.due:null}
    case 'total':{const t=projWeekTotal(p.id,w);return weekAsg(w).some(a=>a.projectId===p.id)?t:null}
    default:{const a=asgFind(p.id,k.slice(2),w);return a?a.hours:null}}};
  return (a,b)=>{const x=val(a),y=val(b);if(x===y)return 0;if(x==null)return 1;if(y==null)return -1;
    const c=typeof x==='string'?x.localeCompare(y,undefined,{numeric:true}):x-y;return c*dir};
}
function sortBtn(k,label,full){const S_=prefs.resSort||{},on=S_.k===k,d=on?(S_.dir<0?'descending':'ascending'):'none';
  return `<button class="rsort${on?' on':''}" id="rss-${esc(k.replace(':','-'))}" data-act="rs-sort" data-k="${esc(k)}" aria-label="Sort by ${esc(full||label)}${on?`, currently ${d}`:''}" title="Sort by ${esc(full||label)} (click again to reverse, a third time for creation order)">${label}<span class="sar" aria-hidden="true">${on?(S_.dir<0?'↓':'↑'):'↕'}</span></button>`}
function resPeople(w){
  const f=prefs.resF,has=new Set(weekAsg(w).map(a=>a.personId));
  return peopleSorted().filter(pe=>(pe.active!==false||prefs.resShowInactive)&&(!f.discipline||(pe.disciplineId||'__none')===f.discipline)&&(!f.person||pe.id===f.person));
}
function resGroups(people){
  const gs=S.services.map(s=>({id:s.id,name:s.name,people:people.filter(pe=>pe.disciplineId===s.id)})).filter(g=>g.people.length);
  const none=people.filter(pe=>!pe.disciplineId);if(none.length)gs.push({id:'__none',name:'Unassigned discipline',people:none});
  return gs;
}
const resFilterCount=()=>Object.values(prefs.resF).filter(Boolean).length;

function renderResources(){
  const w=resWeek(),mode=prefs.resMode==='person'?'person':'matrix';
  let h=`<div class="pagehead"><h1>Resources</h1><span class="eyebrow">Planned hours per week</span><span class="spacer"></span><div class="seg" role="group" aria-label="Layout"><button data-act="rs-mode" data-v="matrix" aria-pressed="${mode==='matrix'}">Weekly matrix</button><button data-act="rs-mode" data-v="person" aria-pressed="${mode==='person'}">By person</button></div></div>`;
  h+=`<div class="toolbar rs-week"><button class="btn sm" data-act="rs-week" data-d="-7" aria-label="Previous week">‹ Previous week</button><button class="btn sm" data-act="rs-week" data-d="0"${w===thisWeek()?' aria-current="date"':''}>This week</button><button class="btn sm" data-act="rs-week" data-d="7" aria-label="Next week">Next week ›</button>
    <label class="flabel">Week of <input class="in" type="date" id="rs-pick" value="${w}" aria-label="Choose a week (any day; it snaps to Monday)" style="width:auto"></label>
    <span class="rng"><b>W${isoWeekNo(w)}</b> · ${weekLabel(w)}${w===thisWeek()?' · <span class="chip c-n">This week</span>':''}</span>
    <span class="spacer"></span>${mode==='matrix'?`<button class="btn sm" data-act="rs-copy">Copy from previous week…</button>`:''}
    <button class="btn sm ghost" id="rs-undo" data-act="rs-undo"${ui.resUndo?'':' disabled'} title="${ui.resUndo?esc('Undo: '+ui.resUndo.label):'Nothing to undo'}">↶ Undo${ui.resUndo?`: ${esc(ui.resUndo.short)}`:''}</button>
    <span class="rs-status" id="rs-status" role="status" aria-live="polite">${ui.resStatus||''}</span>
    ${mode==='matrix'?'<button class="btn sm ghost" id="rs-tset-btn" data-act="rs-tset" aria-haspopup="dialog" aria-expanded="false" aria-controls="rs-tset">⚙ Table settings</button>':''}</div>`;
  h+=resFilterBar(w,mode);
  const people=resPeople(w);
  if(mode==='person')return h+resByPerson(people,w);
  return h+resMatrix(w,people);
}
function resFilterBar(w,mode){
  const f=prefs.resF,on=k=>f[k]?' on':'',sel=(k,label,inner)=>`<select class="in${on(k)}" id="rf-${k}" data-rf="${k}" aria-label="${label}"><option value="">${label}</option>${inner}</select>`;
  const o=(list,v)=>list.map(([id,n])=>`<option value="${esc(id)}"${id===v?' selected':''}>${esc(n)}</option>`).join('');
  const R=S.resMeeting,base=resBaseProjects(w),hidden=base.filter(p=>R.hidden.includes(p.id)),shown=new Set(resRows(w).map(p=>p.id));
  const hb=mode==='matrix'&&hidden.length?`<button class="btn sm ghost" data-act="rs-unhide-all" title="Projects hidden with × (their hours were kept)">Show ${plural(hidden.length,'hidden project')}</button>`:'';
  const bar=`<div class="toolbar rs-fbar">${filtersToggle('resources',resFilterCount(),'rs-clear',hb)}</div>`;
  if(!fOpen('resources'))return bar;
  return bar+`<div class="filters" id="fp-resources" role="search" aria-label="Resource filters">
    ${mode==='matrix'?sel('project','All projects',o(S.projects.slice().sort(codeSort).map(p=>[p.id,`${p.code} · ${p.name}`]),f.project)):''}
    ${mode==='matrix'?sel('pm','Any PM',o(peopleSorted().map(p=>[p.id,p.name]),f.pm)):''}
    ${mode==='matrix'?sel('team','Any project team',o([...S.projectTeams.map(t=>[t.id,t.name]),['__none','No team set']],f.team)):''}
    ${mode==='matrix'?sel('phase','Any phase this week',o(S.phases.map(g=>[g.id,g.name]),f.phase)):''}
    ${mode==='matrix'?sel('status','Any project status',o(P_STAT.map(s=>[s,s]),f.status)):''}
    ${sel('discipline','All disciplines',o([...S.services.map(s=>[s.id,s.name]),['__none','Unassigned discipline']],f.discipline))}
    ${sel('person','Everyone',o(peopleSorted().filter(p=>p.active!==false||prefs.resShowInactive).map(p=>[p.id,p.name]),f.person))}
    <label class="chk"><input type="checkbox" id="rs-inactive" data-rpref="resShowInactive"${prefs.resShowInactive?' checked':''}> Show inactive people</label></div>`;
}
function resMatrix(w,people){
  const rows=resRows(w),gs=resGroups(people),col=prefs.resCollapsed||{},map=new Map(weekAsg(w).map(a=>[a.projectId+'|'+a.personId,a]));
  const cols=[];gs.forEach(g=>{if(!col[g.id])g.people.forEach(pe=>cols.push(pe.id))});
  ui.resLayout={w,rows:rows.map(p=>p.id),cols,groups:gs.map(g=>({id:g.id,people:g.people.map(p=>p.id),collapsed:!!col[g.id]}))};
  if(!people.length)return `<div class="empty"><h2>No people to show</h2><p>Add people in Settings → People, or change the discipline and person filters.</p></div>`;
  const cg=`<colgroup><col class="kT"><col class="kP"><col class="kH"><col class="kD">${gs.map(g=>col[g.id]?'<col class="kG">':g.people.map(()=>'<col class="kC">').join('')).join('')}<col class="kTot"></colgroup>`;
  let h=`<div class="rs-shell" id="rs-shell" style="${resShellStyle()}"><div class="rs-wrap" id="rs-wrap"><table class="rs${resWrapCls()}" aria-label="Planned hours, week of ${fmt(w)}">${cg}<thead><tr class="r1">
    ${['team','project','phase','delivery'].map((k,i)=>{const L=['Team','Project','Phase this week','Next delivery'][i],c=['cT','cP','cH','cD'][i],S_=prefs.resSort||{};return `<th class="sl ${c}" rowspan="2" scope="col" aria-sort="${S_.k===k?(S_.dir<0?'descending':'ascending'):'none'}">${sortBtn(k,L)}</th>`}).join('')}`;
  gs.forEach(g=>{const c=!!col[g.id];h+=`<th class="gh${c?' col':''}" colspan="${c?1:g.people.length}" style="width:${c?'var(--rs-gcol)':`calc(${g.people.length} * var(--rs-col))`}" scope="colgroup"><button class="ghb" data-act="rs-group" data-id="${g.id}" aria-expanded="${!c}" title="${c?'Show':'Hide'} the ${esc(g.name)} columns (${plural(g.people.length,'person','people')})" aria-label="${c?'Show':'Hide'} the ${esc(g.name)} columns, ${plural(g.people.length,'person','people')}">${c?'▸':'▾'} ${esc(g.name)} <span class="muted">${g.people.length}</span></button></th>`});
  h+=`<th class="tot" rowspan="2" scope="col" aria-sort="${(prefs.resSort||{}).k==='total'?((prefs.resSort.dir<0)?'descending':'ascending'):'none'}">${sortBtn('total','Total','project total hours')}</th></tr><tr class="r2">`;
  gs.forEach(g=>{if(col[g.id])h+=`<th class="ph col" scope="col" title="${esc(g.name)}: ${plural(g.people.length,'person','people')} (sum of their hours)"><span class="muted">Σ ${g.people.length}</span></th>`;
    else g.people.forEach(pe=>{const c=capFor(pe.id,w);h+=`<th class="ph${pe.active===false?' inact':''}" scope="col" aria-sort="${(prefs.resSort||{}).k==='p:'+pe.id?(prefs.resSort.dir<0?'descending':'ascending'):'none'}" title="${esc(pe.name)}${pe.active===false?' (inactive)':''}">${sortBtn('p:'+pe.id,`<span class="pn" aria-hidden="true">${esc(shortName(pe.name))}</span>`,pe.name+' hours')}<span class="sr">${esc(pe.name)}${pe.active===false?' (inactive)':''}</span>${loadInd(pe.id,w)}</th>`})});
  h+=`</tr></thead><tbody>`;
  if(!rows.length)h+=`<tr><td class="sl cT empty-row" colspan="4"><span class="muted">No projects match these filters.</span></td><td colspan="${cols.length+gs.filter(g=>col[g.id]).length+1}"></td></tr>`;
  rows.forEach((p,ri)=>{const tm=team(p.teamId),sel=ui.panel&&ui.panel.type==='project'&&ui.panel.id===p.id;
    h+=`<tr class="${sel?'sel':''}"><td class="sl cT">${tm?esc(tm.name):'<span class="muted">—</span>'}</td><th class="sl cP" scope="row"><div class="rpc"><button class="plainbtn rpn" data-act="panel-project" data-id="${p.id}" title="Open ${esc(p.code)} · ${esc(p.name)}"><span class="code">${esc(p.code)}</span><span class="nm">${esc(p.name)}</span></button><button class="iconbtn rhide" data-act="rs-hide" data-id="${p.id}" aria-label="Hide ${esc(p.code)} from this view" title="Hide from this view (hours are kept)">×</button></div></th>
      <td class="sl cH">${phaseCell(p,w)}</td><td class="sl cD">${deliveryCell(p)}</td>`;
    let ci=0;
    gs.forEach(g=>{if(col[g.id]){const s=r2(g.people.reduce((t,pe)=>t+(map.get(p.id+'|'+pe.id)?.hours||0),0));h+=`<td class="rg num" id="rg-${p.id}-${g.id}">${s?fmtH(s):''}</td>`;return}
      g.people.forEach(pe=>{const a=map.get(p.id+'|'+pe.id);h+=`<td class="rc${a&&a.note?' hasnote':''}"><input class="rci" id="rc-${p.id}-${pe.id}" data-rp="${p.id}" data-rq="${pe.id}" data-r="${ri}" data-c="${ci}" value="${a?fmtH(a.hours):''}" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="${esc(pe.name)} on ${esc(p.code)}, planned hours" aria-keyshortcuts="Control+Enter"${a&&a.note?` title="Note: ${esc(a.note)}"`:''}><button type="button" class="rc-add" tabindex="-1" data-act="rs-cell-add" data-pid="${p.id}" data-pe="${pe.id}" title="Add task" aria-label="Add task for ${esc(pe.name)} on ${esc(p.code)}">+</button></td>`;ci++})});
    h+=`<td class="tot num" id="rt-${p.id}">${fmtH(projWeekTotal(p.id,w))||''}</td></tr>`});
  h+=`</tbody></table></div></div>`;
  return h;
}
/* after a cell edit: update totals in place so focus and typing flow aren't interrupted */
function resRefresh(){
  const L=ui.resLayout;if(!L||ui.view!=='resources')return;const w=L.w;
  L.groups.filter(g=>!g.collapsed).forEach(g=>g.people.forEach(peid=>{const b=document.getElementById('rl-'+peid);if(b)b.outerHTML=loadInd(peid,w)}));
  L.rows.forEach(pid=>{const c=document.getElementById('rt-'+pid);if(c)c.textContent=fmtH(projWeekTotal(pid,w))||'';
    L.groups.filter(g=>g.collapsed).forEach(g=>{const x=document.getElementById(`rg-${pid}-${g.id}`);if(x){const s=r2(g.people.reduce((t,pe)=>t+(asgFind(pid,pe,w)?.hours||0),0));x.textContent=s?fmtH(s):''}})});
}
function setResStatus(s,cls){ui.resStatus=`<span class="${cls||''}">${s}</span>`;const el=document.getElementById('rs-status');if(el)el.innerHTML=ui.resStatus}
function resSaved(){save(true);if(storageOK)setResStatus(`Saved ${hhmm(new Date())}`,'ok');else setResStatus('Save failed — export a backup','bad')}
function setResUndo(label,short,items){ui.resUndo={label,short,items};const b=document.getElementById('rs-undo');if(b){b.disabled=false;b.title='Undo: '+label;b.textContent='↶ Undo: '+short}}
/* snapshot of assignment / capacity records by key, so undo restores exactly what was there */
function snapCells(keys){return keys.map(k=>{const [pid,peid,w]=k.split('|');const a=asgFind(pid,peid,w);return {pid,peid,w,before:a?{...a}:null}})}
function restoreCells(items){items.forEach(({pid,peid,w,before})=>{S.assignments=S.assignments.filter(a=>!(a.projectId===pid&&a.personId===peid&&a.weekStart===w));if(before)S.assignments.push({...before})})}
function runResUndo(){const u=ui.resUndo;if(!u)return;ui.resUndo=null;
  if(u.items)restoreCells(u.items);if(u.caps)u.caps.forEach(({peid,w,before})=>{S.capacityOverrides=S.capacityOverrides.filter(c=>!(c.personId===peid&&c.weekStart===w));if(before)S.capacityOverrides.push({...before})});
  setResStatus('Saving…');resSaved();render();toast(`Undone: ${u.label}`)}

function commitCell(el){
  const pid=el.dataset.rp,peid=el.dataset.rq,w=ui.resLayout?ui.resLayout.w:resWeek(),r=parseHours(el.value),a=asgFind(pid,peid,w),prev=a?a.hours:null;
  if(r.err){el.classList.add('bad');el.setAttribute('aria-invalid','true');el.title=r.err;setResStatus(`Not saved: ${esc(r.err)}`,'bad');return false}
  el.classList.remove('bad');el.removeAttribute('aria-invalid');
  const nv=r.empty?null:r.v;if(nv===prev){el.value=fmtH(prev);return true}
  const items=snapCells([`${pid}|${peid}|${w}`]);setResStatus('Saving…');
  setAsg(pid,peid,w,nv);resSaved();el.value=fmtH(nv);
  const p=project(pid),pe=person(peid),lbl=`${shortName(pe.name)} · ${p.code}: ${prev==null?'empty':fmtH(prev)+' h'} → ${nv==null?'empty':fmtH(nv)+' h'}`;
  setResUndo(lbl,`${shortName(pe.name)} ${p.code}`,items);resRefresh();return true;
}
function setWeekCap(peid,raw){
  const w=ui.resLayout?ui.resLayout.w:resWeek(),r=parseHours(raw),pe=person(peid),o=S.capacityOverrides.find(c=>c.personId===peid&&c.weekStart===w);
  if(r.err)return r.err;
  const nv=r.empty?null:r.v,target=nv==null||nv===pe.capacity?null:nv,cur=o?o.hours:null;
  if(cur===target)return '';
  const before=o?{...o}:null;S.capacityOverrides=S.capacityOverrides.filter(c=>c!==o);
  if(target!=null)S.capacityOverrides.push({id:uid('cw'),personId:peid,weekStart:w,hours:target,note:'',updatedAt:new Date().toISOString()});
  const after=S.capacityOverrides.find(c=>c.personId===peid&&c.weekStart===w);
  setResStatus('Saving…');resSaved();ui.resUndo={label:`${pe.name} capacity this week`,short:`${shortName(pe.name)} capacity`,caps:[{peid,w,before}]};
  closeCapPop();ui.focusAfter='rl-'+peid;render();
  toast(after?`${pe.name}: ${fmtH(after.hours)} h this week only (usual ${pe.capacity!=null?fmtH(pe.capacity)+' h':'not set'})`:`${pe.name}: back to the usual capacity (${pe.capacity!=null?fmtH(pe.capacity)+' h':'not set'})`,'',runResUndo);
  return '';
}
let capFrom=null;
function closeCapPop(back){const m=document.getElementById('rs-cappop');if(!m||m.hidden)return false;m.hidden=true;if(back&&capFrom&&document.contains(capFrom))capFrom.focus();return true}
function openCapPop(peid,btn){
  const w=ui.resLayout?ui.resLayout.w:resWeek(),pe=person(peid),c=capFor(peid,w),l=loadFor(peid,w),st=capStatus(l,c.h);capFrom=btn;
  let m=document.getElementById('rs-cappop');if(!m){m=document.createElement('div');m.id='rs-cappop';m.className='cappop';m.setAttribute('role','dialog');document.body.appendChild(m)}
  m.setAttribute('aria-label',`${pe.name}: capacity for the week of ${fmt(w)}`);
  m.innerHTML=`<form data-form="rs-cap" data-id="${peid}" novalidate><div class="cp-h"><b>${esc(pe.name)}</b><button type="button" class="iconbtn" data-act="rs-cap-close" aria-label="Close">✕</button></div>
    <div class="cp-row"><span>Planned this week</span><b class="num">${fmtH(l)} h</b></div><p class="hint" style="margin:-2px 0 4px">All projects, including hidden or filtered ones.</p>
    <div class="cp-row"><span>Usual capacity</span><span class="num">${c.def!=null?fmtH(c.def)+' h':'Not set'}</span></div>
    <label class="cp-in"><span>Capacity for the week of ${fmt(w)}</span><input class="in" name="cap" id="cp-in" value="${c.h!=null?fmtH(c.h):''}" inputmode="decimal" autocomplete="off" placeholder="${c.def!=null?fmtH(c.def):'Not set'}"><em class="err"></em></label>
    <div class="cp-row"><span class="rs-st ${st.cls}">${esc(st.label)}</span></div>
    <div class="cp-act">${c.override?'<button type="button" class="btn sm ghost" data-act="rs-cap-reset">Reset to usual</button>':''}<span class="spacer"></span><button type="button" class="btn sm ghost" data-act="rs-cap-close">Cancel</button><button class="btn sm primary">Save for this week</button></div>
    <p class="hint">Changes this week only (for leave or reduced availability). The usual capacity is set in Settings → People.</p></form>`;
  m.hidden=false;const r=btn.getBoundingClientRect(),mr=m.getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(r.left+r.width/2-mr.width/2,innerWidth-mr.width-8))+'px';
  m.style.top=(r.bottom+6+mr.height>innerHeight-8?Math.max(8,r.top-6-mr.height):r.bottom+6)+'px';
  const i=m.querySelector('#cp-in');i.focus();i.select();
}
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.form!=='rs-cap')return;e.preventDefault();e.stopImmediatePropagation();
  const err=setWeekCap(f.dataset.id,f.elements.cap.value);if(err){const i=f.elements.cap;i.setAttribute('aria-invalid','true');f.querySelector('.err').textContent=err;i.focus();return}closeCapPop(true)},true);
document.addEventListener('mousedown',e=>{const m=document.getElementById('rs-cappop');if(m&&!m.hidden&&!m.contains(e.target)&&!e.target.closest('[data-act=rs-cap]'))closeCapPop()},true);
document.addEventListener('keydown',e=>{const m=document.getElementById('rs-cappop');if(e.key==='Escape'&&m&&!m.hidden){e.preventDefault();e.stopImmediatePropagation();closeCapPop(true)}},true);
document.addEventListener('scroll',e=>{const m=document.getElementById('rs-cappop');if(m&&!m.hidden&&!m.contains(e.target))closeCapPop()},true);
function moveCell(el,dr){const r=+el.dataset.r+dr,c=el.dataset.c,n=document.querySelector(`.rci[data-r="${r}"][data-c="${c}"]`);if(n){n.focus();n.select()}}
document.addEventListener('focusin',e=>{const el=e.target;if(el.classList&&el.classList.contains('rci')){el.dataset.orig=el.value;try{el.select()}catch(x){}}});
document.addEventListener('keydown',e=>{
  const el=e.target;if(!el.classList||!el.classList.contains('rci'))return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();el.value=el.dataset.orig??el.value;el.classList.remove('bad');el.select();return}
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();const b=el.parentElement.querySelector('.rc-add');if(b)rsCellAdd(b);return}
  if(e.key==='Enter'){e.preventDefault();if(commitCell(el))moveCell(el,e.shiftKey?-1:1);return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(commitCell(el))moveCell(el,e.key==='ArrowDown'?1:-1)}
},true);
document.addEventListener('change',e=>{const el=e.target;if(!el.classList)return;
  if(el.classList.contains('rci')){commitCell(el);return}
  if(el.dataset.rf){prefs.resF[el.dataset.rf]=el.value;savePrefs();render();return}
  if(el.dataset.tm){const t=team(el.dataset.tm),v=el.value.trim();if(!t)return;if(!v){fieldError(el,'A project team needs a name.');return}if(S.projectTeams.some(x=>x.id!==t.id&&x.name.toLowerCase()===v.toLowerCase())){fieldError(el,`${v} already exists.`);return}clearFieldError(el);if(t.name===v)return;t.name=v.slice(0,60);save();render();toast('Project team renamed in every project');return}
  if(el.dataset.rpref){prefs[el.dataset.rpref]=el.checked;savePrefs();render();return}
  if(el.id==='rs-pick'&&el.value){setResWeek(el.value);render();return}
  if(el.dataset.anote){const [pid,peid]=el.dataset.anote.split('|'),w=resWeek(),a=asgFind(pid,peid,w);if(!a)return;const v=el.value.trim().slice(0,500);if(a.note===v)return;a.note=v;a.updatedAt=new Date().toISOString();save();setSaveInd();return}
  if(el.dataset.pf){const pe=person(el.dataset.id);if(!pe)return;const k=el.dataset.pf;
    if(k==='capacity'){const r=parseHours(el.value);if(r.err){fieldError(el,r.err);return}clearFieldError(el);pe.capacity=r.empty?null:r.v;save();setSaveInd();toast(`${pe.name}: usual capacity ${pe.capacity!=null?fmtH(pe.capacity)+' h a week':'not set'}`);return}
    if(k==='active'){pe.active=el.checked;save();render();toast(`${pe.name} is ${pe.active?'active':'inactive'}${pe.active?'':'. Their past hours are kept; Resources hides them unless “Show inactive people” is ticked.'}`);return}
    if(k==='disciplineId'){pe.disciplineId=el.value||null;save();render();return}}
});
/* paste a block from Excel: preview first */
document.addEventListener('paste',e=>{
  const el=e.target;if(!el.classList||!el.classList.contains('rci'))return;
  const txt=(e.clipboardData||window.clipboardData).getData('text/plain')||'';const t=txt.replace(/\r/g,'').replace(/\n+$/,'');
  if(!/[\t\n]/.test(t))return; // a single value pastes normally
  e.preventDefault();openPastePreview(t.split('\n').map(l=>l.split('\t')),+el.dataset.r,+el.dataset.c);
});
function openPastePreview(grid,r0,c0){
  const L=ui.resLayout,w=L.w,cells=[],bad=[],outside=[];let blanks=0;
  grid.forEach((row,i)=>row.forEach((raw,j)=>{const r=r0+i,c=c0+j,v=raw.trim();
    if(r>=L.rows.length||c>=L.cols.length){if(v)outside.push(v);return}
    const pid=L.rows[r],peid=L.cols[c],p=parseHours(v),a=asgFind(pid,peid,w);
    if(p.empty){blanks++;cells.push({pid,peid,blank:true,old:a?a.hours:null});return}
    if(p.err){bad.push({pid,peid,raw:v,err:p.err});return}
    cells.push({pid,peid,v:p.v,old:a?a.hours:null})}));
  const rows=[...new Set(cells.concat(bad).map(x=>x.pid))],cols=[...new Set(cells.concat(bad).map(x=>x.peid))];
  ui.paste={w,cells,bad,outside};
  const cell=(pid,peid)=>{const b=bad.find(x=>x.pid===pid&&x.peid===peid);if(b)return `<td class="pv bad" title="${esc(b.err)}">✕ ${esc(b.raw)}</td>`;
    const x=cells.find(x=>x.pid===pid&&x.peid===peid);if(!x)return '<td></td>';
    if(x.blank)return `<td class="pv blank" data-blank="1">${x.old!=null?`${fmtH(x.old)} <span class="muted">(blank: keep)</span>`:'<span class="muted">blank</span>'}</td>`;
    return `<td class="pv${x.old===x.v?' same':x.old!=null?' chg':' new'}">${x.old!=null&&x.old!==x.v?`<s>${fmtH(x.old)}</s> → `:''}<b>${fmtH(x.v)}</b></td>`};
  const n=cells.filter(x=>!x.blank&&x.old!==x.v).length;
  openModal(`<form data-form="rs-paste" novalidate><div class="m-head"><div><div class="eyebrow">Resources · week of ${fmt(w)}</div><h2>Paste ${plural(cells.length+bad.length,'cell')} from Excel</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
    <div class="twrap pvwrap"><table class="tbl pvt"><thead><tr><th>Project</th>${cols.map(id=>`<th>${esc(shortName(pname(id)))}</th>`).join('')}</tr></thead><tbody>${rows.map(pid=>`<tr><th>${esc(project(pid).code)} <span class="muted">${esc(project(pid).name)}</span></th>${cols.map(peid=>cell(pid,peid)).join('')}</tr>`).join('')}</tbody></table></div>
    ${bad.length?`<div class="pn-warn" role="alert"><span><b>${plural(bad.length,'cell')} can’t be pasted</b> and will be left unchanged: ${bad.slice(0,6).map(b=>`${esc(project(b.pid).code)} / ${esc(shortName(pname(b.peid)))} “${esc(b.raw)}”`).join(', ')}${bad.length>6?'…':''}. Fix them in Excel and paste again, or apply the valid values.</span></div>`:''}
    ${outside.length?`<div class="pn-warn" role="alert"><span><b>${plural(outside.length,'value')} fall outside the table</b> (more rows or columns than shown) and won’t be pasted. Start the paste further up or left, or show more projects or people.</span></div>`:''}
    ${blanks?`<label class="chk"><input type="checkbox" name="clearBlanks"> Blank cells clear existing hours (${plural(cells.filter(x=>x.blank&&x.old!=null).length,'cell')} would be cleared). Unticked: blanks leave the cell as it is.</label>`:''}
    <p class="hint">${plural(n,'cell')} will change. Values replace what’s in the cell; they are never added together.</p>
    <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary"${n||blanks?'':' disabled'}>Apply ${bad.length?'valid values':'paste'}</button></div></form>`,{wide:true,focus:'button.primary'});
}
function applyPaste(clearBlanks){
  const P=ui.paste;if(!P)return;const w=P.w,ch=P.cells.filter(x=>x.blank?clearBlanks&&x.old!=null:x.old!==x.v);
  if(!ch.length){closeModal();return}
  const items=snapCells(ch.map(x=>`${x.pid}|${x.peid}|${w}`));ch.forEach(x=>setAsg(x.pid,x.peid,w,x.blank?null:x.v));
  setResStatus('Saving…');resSaved();setResUndo(`paste of ${plural(ch.length,'cell')}`,`paste (${ch.length})`,items);ui.paste=null;closeModal(true);render();
  toast(`${plural(ch.length,'cell')} updated${P.bad.length?` · ${plural(P.bad.length,'invalid cell')} left unchanged`:''}`,'',runResUndo);
}
/* copy last week's hours into this week: preview, keep existing values by default */
function openCopyWeek(){
  const w=resWeek(),pw=dn2iso(iso2dn(w)-7),src=weekAsg(pw);
  if(!src.length){toast(`No hours were planned in the week of ${fmt(pw)}, so there is nothing to copy.`,'err');return}
  const ps=[...new Set(src.map(a=>a.projectId))].map(project).sort(codeSort),pes=[...new Set(src.map(a=>a.personId))].map(person).sort((a,b)=>a.name.localeCompare(b.name));
  ui.copyW={w,pw};
  openModal(`<form data-form="rs-copy" novalidate><div class="m-head"><div><div class="eyebrow">Resources</div><h2>Copy hours from the week of ${fmt(pw)}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
    <p class="hint">Into the week of ${fmt(w)}. Nothing changes until you apply. Hours are never added together.</p>
    <div class="cw-grid"><fieldset><legend>Projects</legend>${ps.map(p=>`<label class="chk"><input type="checkbox" name="cp" value="${p.id}" checked> ${esc(p.code)} <span class="muted">${esc(p.name)}</span></label>`).join('')}</fieldset>
    <fieldset><legend>People</legend>${pes.map(pe=>`<label class="chk"><input type="checkbox" name="cq" value="${pe.id}" checked> ${esc(pe.name)}${pe.active===false?' <span class="muted">(inactive)</span>':''}</label>`).join('')}</fieldset></div>
    <fieldset class="cw-mode"><legend>When this week already has a value</legend><label class="chk"><input type="radio" name="mode" value="keep" checked> Keep this week’s value</label><label class="chk"><input type="radio" name="mode" value="replace"> Replace it with last week’s value</label></fieldset>
    <div id="cw-prev">${copyPreview(new Set(ps.map(p=>p.id)),new Set(pes.map(p=>p.id)),'keep')}</div>
    <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Apply</button></div></form>`,{wide:true});
}
function copyPlan(P,Q,mode){const {w,pw}=ui.copyW;return weekAsg(pw).filter(a=>P.has(a.projectId)&&Q.has(a.personId)).map(a=>{const cur=asgFind(a.projectId,a.personId,w);
  const act=!cur?'copy':cur.hours===a.hours?'same':mode==='replace'?'replace':'keep';return {a,cur,act}}).sort((x,y)=>codeSort(project(x.a.projectId),project(y.a.projectId))||pname(x.a.personId).localeCompare(pname(y.a.personId)))}
function copyPreview(P,Q,mode){
  const plan=copyPlan(P,Q,mode),n=plan.filter(x=>x.act==='copy'||x.act==='replace').length,k=plan.filter(x=>x.act==='keep').length;
  const L={copy:'Copy',same:'Already the same',keep:'Keep this week',replace:'Replace'};
  return `<p><b>${plural(n,'cell')}</b> will be set${k?` · ${plural(k,'existing value')} kept`:''}.</p><div class="twrap pvwrap"><table class="tbl pvt"><thead><tr><th>Project</th><th>Person</th><th>Last week</th><th>This week now</th><th>Result</th></tr></thead><tbody>${plan.map(x=>`<tr class="cw-${x.act}"><td>${esc(project(x.a.projectId).code)}</td><td>${esc(pname(x.a.personId))}</td><td class="num">${fmtH(x.a.hours)} h</td><td class="num">${x.cur?fmtH(x.cur.hours)+' h':'<span class="muted">empty</span>'}</td><td>${L[x.act]}${x.act==='replace'?` → ${fmtH(x.a.hours)} h`:x.act==='keep'?` (${fmtH(x.cur.hours)} h)`:''}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Nothing selected.</td></tr>'}</tbody></table></div>`;
}
function copyFormSets(f){return [new Set([...f.querySelectorAll('[name=cp]:checked')].map(x=>x.value)),new Set([...f.querySelectorAll('[name=cq]:checked')].map(x=>x.value)),f.querySelector('[name=mode]:checked').value]}
document.addEventListener('change',e=>{const f=e.target.closest&&e.target.closest('form[data-form=rs-copy]');if(!f)return;const [P,Q,m]=copyFormSets(f);document.getElementById('cw-prev').innerHTML=copyPreview(P,Q,m)});
function applyCopy(f){const [P,Q,m]=copyFormSets(f),{w}=ui.copyW,plan=copyPlan(P,Q,m).filter(x=>x.act==='copy'||x.act==='replace');
  if(!plan.length){closeModal();toast('Nothing to copy with these choices.');return}
  const items=snapCells(plan.map(x=>`${x.a.projectId}|${x.a.personId}|${w}`));plan.forEach(x=>setAsg(x.a.projectId,x.a.personId,w,x.a.hours,x.cur?undefined:x.a.note));
  setResStatus('Saving…');resSaved();setResUndo(`copy of ${plural(plan.length,'cell')} from the previous week`,`copy (${plan.length})`,items);closeModal(true);render();
  toast(`${plural(plan.length,'cell')} copied from the week of ${fmt(ui.copyW.pw)}`,'',runResUndo)}
/* By person: same records, grouped per person */
function resByPerson(people,w){
  const gs=resGroups(people);if(!gs.length)return `<div class="empty"><h2>No people to show</h2><p>Change the filters, or add people in Settings → People.</p></div>`;
  return `<p class="hint" style="margin-bottom:8px">Every project a person is planned on this week, including projects hidden from the matrix. Edit hours in the weekly matrix.</p>`+gs.map(g=>`<section class="rbp-g"><h2 class="rbp-h">${esc(g.name)}</h2><div class="rbp">${g.people.map(pe=>{
    const as=weekAsg(w).filter(a=>a.personId===pe.id).sort((a,b)=>codeSort(project(a.projectId),project(b.projectId))),load=loadFor(pe.id,w),c=capFor(pe.id,w),st=capStatus(load,c.h);
    return `<article class="rbp-c${pe.active===false?' inact':''}"><div class="rbp-t"><span class="av">${initials(pe.name)}</span><div><b>${esc(pe.name)}</b>${pe.active===false?' <span class="chip c-n">Inactive</span>':''}<div class="muted">${c.h!=null?`Capacity ${fmtH(c.h)} h${c.override?' this week':''}`:'Capacity not set'}</div></div><span class="spacer"></span><div class="rbp-load"><b class="num">${fmtH(load)} h</b><span class="rs-st ${st.cls}">${st.label}</span></div></div>
      ${c.h?`<div class="rbar" role="img" aria-label="${fmtH(load)} of ${fmtH(c.h)} hours"><i class="${st.cls}" style="width:${Math.min(100,load/c.h*100)}%"></i></div>`:''}
      ${as.length?`<ul class="mini-list">${as.map(a=>{const p=project(a.projectId),hid=S.resMeeting.hidden.includes(p.id);return `<li><button class="plainbtn grow" data-act="panel-project" data-id="${p.id}"><span class="mono">${esc(p.code)}</span> ${esc(p.name)}</button>${hid?'<span class="chip c-n">Hidden in matrix</span>':''}<span class="meta">${weekPhases(p.id,w).map(pp=>esc(ppName(pp))).join(', ')}</span>${a.note?`<span class="meta" title="${esc(a.note)}">✎</span>`:''}<span class="num"><b>${fmtH(a.hours)} h</b></span></li>`}).join('')}</ul>`:'<p class="muted">No hours planned this week.</p>'}</article>`}).join('')}</div></section>`).join('');
}
/* project page / panel: compact Resources section for the selected week */
function projResourcesHTML(p,inPanel){
  const w=resWeek(),as=weekAsg(w).filter(a=>a.projectId===p.id).sort((a,b)=>pname(a.personId).localeCompare(pname(b.personId))),tot=projWeekTotal(p.id,w);
  return `<section class="${inPanel?'pn-sec':'card-sec'} prs"><div class="${inPanel?'pn-sec-h':'h'}"><h3>Resources</h3><span class="prs-w"><button class="iconbtn" data-act="rs-week" data-d="-7" aria-label="Previous week">‹</button><span class="num">W${isoWeekNo(w)} · ${fmt(w)}</span><button class="iconbtn" data-act="rs-week" data-d="7" aria-label="Next week">›</button>${w!==thisWeek()?'<button class="linkbtn" data-act="rs-week" data-d="0">This week</button>':''}</span></div>
    ${as.length?`<ul class="mini-list">${as.map(a=>{const pe=person(a.personId),sn=S.services.find(s=>s.id===pe.disciplineId);return `<li><span class="grow">${esc(pe.name)}${sn?` <span class="meta">${esc(sn.name)}</span>`:''}</span>${inPanel?`<input class="in prs-note" id="an-${a.id}" data-anote="${p.id}|${pe.id}" value="${esc(a.note)}" placeholder="Note" maxlength="500" aria-label="Note for ${esc(pe.name)}">`:a.note?`<span class="meta" title="${esc(a.note)}">${esc(a.note.slice(0,40))}</span>`:''}<span class="num"><b>${fmtH(a.hours)} h</b></span></li>`}).join('')}<li class="prs-tot"><span class="grow"><b>Total planned</b></span><span class="num"><b>${fmtH(tot)} h</b></span></li></ul>`:`<p class="muted">No hours planned for this week.</p>`}
    <div class="row"><button class="btn sm" data-act="rs-open-project" data-id="${p.id}">Open in Resources</button><span class="hint">Planned hours, not task estimates.</span></div></section>`;
}


/* ===== app/20-filters-sorting.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- collapsible filter panels (Overview, Resources, Tasks, Projects) ---------- */
const FOPEN0={overview:false,resources:true,tasks:true,projects:true};
const fOpen=k=>{const o=prefs.fOpen||{};return k in o?!!o[k]:FOPEN0[k]};
function setFOpen(k,v){prefs.fOpen={...(prefs.fOpen||{}),[k]:!!v};savePrefs()}
function filtersToggle(sec,n,clearAct,extra=''){const o=fOpen(sec);
  return `<button class="btn sm ftog${n?' fon':''}" id="ft-${sec}" data-act="f-toggle" data-sec="${sec}" aria-expanded="${o}" aria-controls="fp-${sec}" title="${o?'Hide':'Show'} filters${n?` (${n} active)`:''}">Filters${n?` <span class="fcnt">${n}</span>`:''} <span aria-hidden="true">${o?'▴':'▾'}</span></button>${n?`<button class="btn sm ghost" data-act="${clearAct}">Clear filters</button>`:''}${extra}`}
/* generic comparator helpers: empty values last in both directions */
function cmpVals(x,y,dir){if(x===y)return 0;const ex=x==null||x==='',ey=y==null||y==='';if(ex&&ey)return 0;if(ex)return 1;if(ey)return -1;
  const c=typeof x==='string'&&typeof y==='string'?x.localeCompare(y,undefined,{numeric:true,sensitivity:'base'}):(x<y?-1:x>y?1:0);return dir<0?-c:c}
const natCode=(a,b)=>String(a.code).localeCompare(String(b.code),undefined,{numeric:true,sensitivity:'base'});
/* three-state header cycle: first click = default direction, second = reverse, third = off (creation order) */
function cycleSort(cur,k,firstDir=1){cur=cur||{};return cur.k!==k?{k,dir:firstDir}:cur.dir===firstDir?{k,dir:-firstDir}:{k:'',dir:1}}
function sortTh(act,k,label,cur,opts={}){const on=cur&&cur.k===k,d=on?(cur.dir<0?'descending':'ascending'):'none';
  return `<th class="${opts.cls||''}" aria-sort="${d}"><button class="thsort${on?' on':''}" id="${act}-${k}" data-act="${act}" data-k="${k}" title="Sort by ${esc(opts.full||label)}">${label}<span class="sar" aria-hidden="true">${on?(cur.dir<0?'↓':'↑'):'↕'}</span></button>${opts.after||''}</th>`}

/* ---------- Overview: one sort shared by Timeline and Table ---------- */
const OV_SORTS={'':'Creation order',code:'Project number',name:'Project name',due:'Next deadline',pm:'PM',status:'Status',over:'Overdue deliverables',tasks:'Open tasks'};
function ovSortRows(rows){
  const {k,dir}=prefs.sort||{};if(!k||!OV_SORTS[k])return rows.slice().sort((a,b)=>codeSort(a.p,b.p));
  const val=r=>{const p=r.p;switch(k){
    case 'code':return null;case 'name':return p.name.toLowerCase();
    case 'due':{const np=nextPending(delivsOf(p.id));return np?np.due:null}
    case 'pm':return p.pmId?pname(p.pmId).toLowerCase():null;case 'status':return P_STAT.indexOf(p.status);
    case 'over':return -delivsOf(p.id).filter(isOverdue).length;case 'tasks':return -tasksOf(p.id).filter(taskOpen).length}return 0};
  return rows.slice().sort((a,b)=>(k==='code'?(dir<0?-natCode(a.p,b.p):natCode(a.p,b.p)):cmpVals(val(a),val(b),dir))||codeSort(a.p,b.p));
}
function ovSortCtl(){const {k,dir}=prefs.sort||{};
  return `<label class="flabel ovsort">Sort <select class="in" id="ov-sort" aria-label="Sort projects" style="width:auto">${Object.entries(OV_SORTS).map(([v,l])=>`<option value="${v}"${(k||'')===v?' selected':''}>${l}</option>`).join('')}</select></label>${k?`<button class="btn sm ghost" id="ov-sort-dir" data-act="ov-sort-dir" aria-label="Sort direction: ${dir<0?'descending':'ascending'}" title="Reverse the order">${dir<0?'↓':'↑'}</button>`:''}`}

/* ---------- Projects page: filters + header sorting ---------- */
const PF0=()=>({pm:'',status:'',team:'',phase:''});
function projCurPhases(p){const t=todayDN();return ppOf(p.id).filter(pp=>pp.status!=='Not applicable'&&pp.status!=='Completed'&&(pp.status==='In progress'||(ppScheduled(pp)&&iso2dn(pp.start)<=t&&iso2dn(pp.end)>=t)))}
function projDelivered(p){const ds=delivsOf(p.id);return ds.length?ds.filter(d=>d.status==='Delivered').length/ds.length:null}
function renderProjects(){
  const tab=prefs.projTab,q=prefs.projQ.trim().toLowerCase(),F={...PF0(),...(prefs.projF||{})},sort=prefs.projSort&&prefs.projSort.k==='client'?{k:'services',dir:prefs.projSort.dir}:(prefs.projSort||{k:'',dir:1});
  const act=S.projects.filter(p=>!p.archived),arc=S.projects.filter(p=>p.archived);
  let list=(tab==='archived'?arc:act).filter(p=>(!q||p.name.toLowerCase().includes(q)||p.code.toLowerCase().includes(q)||(p.client||'').toLowerCase().includes(q)||svcText(p).toLowerCase().includes(q))
    &&(!F.pm||(F.pm==='__none'?!p.pmId:p.pmId===F.pm))&&(!F.status||p.status===F.status)&&(!F.team||(F.team==='__none'?!p.teamId:p.teamId===F.team))&&(!F.phase||projCurPhases(p).some(pp=>pp.phaseId===F.phase)));
  const val=p=>{switch(sort.k){case 'name':return p.name.toLowerCase();case 'services':return svcText(p).toLowerCase()||null;case 'pm':return p.pmId?pname(p.pmId).toLowerCase():null;
    case 'status':return P_STAT.indexOf(p.status);case 'delivered':return projDelivered(p);case 'tasks':return tasksOf(p.id).filter(taskOpen).length;case 'due':{const np=nextPending(delivsOf(p.id));return np?np.due:null}}return 0};
  list.sort((a,b)=>(sort.k==='code'?(sort.dir<0?-natCode(a,b):natCode(a,b)):sort.k?cmpVals(val(a),val(b),sort.dir):0)||codeSort(a,b));
  const n=[q,F.pm,F.status,F.team,F.phase].filter(Boolean).length,fo=fOpen('projects');
  let h=`<div class="pagehead"><h1>Projects</h1><span class="spacer"></span><button class="btn primary" data-act="new-project">+ New project</button></div>`;
  h+=`<div class="tabs" role="tablist"><button role="tab" data-act="proj-tab" data-v="active" aria-selected="${tab!=='archived'}">Active (${act.length})</button><button role="tab" data-act="proj-tab" data-v="archived" aria-selected="${tab==='archived'}">Archived (${arc.length})</button></div>`;
  h+=`<div class="toolbar tb-meta">${filtersToggle('projects',n,'pf-clear')}${tableMeta('pj',`${plural(list.length,'project')}${sort.k?` · sorted by ${{code:'number',name:'name',services:'services',pm:'PM',status:'status',delivered:'delivered',tasks:'open tasks',due:'next due'}[sort.k]}`:' · creation order'}`,true)}</div>`;
  if(fo){const on=v=>v?' on':'';
    h+=`<div class="filters" id="fp-projects" role="search" aria-label="Project filters"><input class="in q${on(q)}" type="search" id="proj-q" placeholder="Search name, code, client or service" aria-label="Search projects" value="${esc(prefs.projQ)}" autocomplete="off">
      <select class="in${on(F.pm)}" id="pf-pm" data-pf2="pm" aria-label="PM"><option value="">Any PM</option><option value="__none"${F.pm==='__none'?' selected':''}>No PM</option>${peopleOpts(F.pm)}</select>
      <select class="in${on(F.status)}" id="pf-status" data-pf2="status" aria-label="Status"><option value="">Any status</option>${opts(P_STAT,F.status)}</select>
      <select class="in${on(F.team)}" id="pf-team" data-pf2="team" aria-label="Project team"><option value="">Any project team</option>${S.projectTeams.map(t=>`<option value="${t.id}"${t.id===F.team?' selected':''}>${esc(t.name)}</option>`).join('')}<option value="__none"${F.team==='__none'?' selected':''}>No team set</option></select>
      <select class="in${on(F.phase)}" id="pf-phase" data-pf2="phase" aria-label="Current phase"><option value="">Any current phase</option>${S.phases.map(g=>`<option value="${g.id}"${g.id===F.phase?' selected':''}>${esc(g.name)}</option>`).join('')}</select>
      <span class="hint">Current phase = a phase in progress today (by its status or dates).</span></div>`}
  if(!list.length){
    h+=n?`<div class="empty"><h2>No projects match these filters</h2><div class="row"><button class="btn" data-act="pf-clear">Clear filters</button></div></div>`
      :tab==='archived'?`<div class="empty"><h2>No archived projects</h2><p>Archive a finished project to keep it out of the Overview without deleting it.</p></div>`
      :`<div class="empty"><h2>No projects yet</h2><p>Only a name and a code are needed to start.</p><div class="row"><button class="btn primary" data-act="new-project">+ New project</button></div></div>`;
    return h;
  }
  const th=(k,l,o)=>sortTh('psort',k,l,sort,o);
  const projTh=`<th class="c-proj" aria-sort="${sort.k==='code'||sort.k==='name'?(sort.dir<0?'descending':'ascending'):'none'}"><span class="thlab">Project</span> <span class="thpair" role="group" aria-label="Sort projects by"><button class="thsort${sort.k==='code'?' on':''}" id="psort-code" data-act="psort" data-k="code" title="Sort by project number (natural order: AZ-2 before AZ-10)">No.<span class="sar" aria-hidden="true">${sort.k==='code'?(sort.dir<0?'↓':'↑'):'↕'}</span></button><button class="thsort${sort.k==='name'?' on':''}" id="psort-name" data-act="psort" data-k="name" title="Sort by project name">Name<span class="sar" aria-hidden="true">${sort.k==='name'?(sort.dir<0?'↓':'↑'):'↕'}</span></button></span></th>`;
  h+=`<div class="twrap pj-shell" id="pj-shell" style="${projShellStyle()}"><table class="tbl edit pj${projWrapCls()}" id="pj-table"><colgroup>${PJCOLS.map(([k])=>`<col class="pk-${k}">`).join('')}</colgroup><thead><tr>${projTh}${th('services','Services',{cls:'c-svc',full:'services of the project; projects without services last'})}${th('pm','PM',{cls:'c-pm'})}${th('status','Status',{cls:'c-status'})}${th('delivered','Delivered',{cls:'num c-deliv',full:'share of deliverables delivered (delivered ÷ total); projects without deliverables last'})}${th('tasks','Open tasks',{cls:'num c-tasks'})}${th('due','Next due',{cls:'c-due',full:'next pending deliverable date; none last'})}<th class="act c-act"><span class="sr">Actions</span></th></tr></thead><tbody>`;
  list.forEach(p=>{const ds=delivsOf(p.id),np=nextPending(ds),over=ds.filter(isOverdue).length;
    const sel=ui.panel&&ui.panel.type==='project'&&ui.panel.id===p.id,st=svcText(p);
    h+=`<tr data-prow="${p.id}" class="prow${sel?' sel':''}" tabindex="0"${sel?' aria-current="true"':''}><td class="c-proj"><div class="tblname"><button class="plainbtn pcell popen" id="pn-open-${p.id}" data-act="panel-project" data-id="${p.id}" title="Open ${esc(p.code)} in the side panel"><span class="code">${esc(p.code)}</span><span class="pnm">${esc(p.name)}</span></button>${p.example?'<span class="ex">Example</span>':''}</div></td>
      <td class="c-svc"><span class="svc-t" id="ps-${p.id}"${st?` title="${esc(st)}"`:''}>${st?esc(st):'<span class="muted">—</span>'}</span></td>
      <td class="c-pm">${personPicker('pl-'+p.id+'-pm',p.pmId,`data-ent="p" data-id="${p.id}" data-f="pmId" aria-label="PM"`)}</td>
      <td class="c-status"><select id="pl-${p.id}-st" data-ent="p" data-id="${p.id}" data-f="status" aria-label="Status">${opts(P_STAT,p.status)}</select></td>
      <td class="num c-deliv">${ds.filter(d=>d.status==='Delivered').length} / ${ds.length}${over?` <span class="chip c-d">! ${over}</span>`:''}</td>
      <td class="num c-tasks">${taskCountCell(p.id)}</td>
      <td class="c-due">${np?`${fmt(np.due)} <span class="muted">· ${esc(np.name)}</span>`:'<span class="muted">—</span>'}</td>
      <td class="act c-act"><button class="iconbtn rowmore" id="pm-${p.id}" data-act="prow-menu" data-id="${p.id}" aria-haspopup="menu" aria-expanded="false" aria-label="Actions for ${esc(p.code)} ${esc(p.name)}" title="Actions">⋯</button></td></tr>`});
  return h+`</tbody></table></div><p class="hint" style="margin-top:6px">Delivered sorts by the share of deliverables delivered (delivered ÷ total). Projects without deliverables, services, PM or due date go last in both directions. Click a project to open it in the side panel; ⋯ has more actions.</p>`;
}

/* ---------- Resources: Table settings for the four descriptive columns ---------- */
const RCOLS=[['T','Team',90],['P','Project',200],['H','Phase this week',136],['D','Next delivery',104]];
function resColCfg(){const c=prefs.resCols||{},o={};RCOLS.forEach(([k,,w])=>{const x=c[k]||{};o[k]={w:Number.isFinite(+x.w)&&x.w>=50&&x.w<=480?Math.round(+x.w):w,wrap:x.wrap!==false}});return o}
function resShellStyle(){const c=resColCfg();return RCOLS.map(([k])=>`--w${k}:${c[k].w}px`).join(';')}
function resWrapCls(){const c=resColCfg();return RCOLS.filter(([k])=>!c[k].wrap).map(([k])=>' nw'+k).join('')}
function applyResCols(){const sh=document.getElementById('rs-shell'),t=document.querySelector('.rs');if(sh)sh.setAttribute('style',resShellStyle());if(t){RCOLS.forEach(([k])=>t.classList.remove('nw'+k));resWrapCls().trim().split(/\s+/).filter(Boolean).forEach(c=>t.classList.add(c))}}
let tsFrom=null;
function closeTS(back){const m=document.getElementById('rs-tset');if(!m||m.hidden)return false;m.hidden=true;const b=document.getElementById('rs-tset-btn');if(b)b.setAttribute('aria-expanded','false');if(back&&tsFrom&&document.contains(tsFrom))tsFrom.focus();return true}
function openTS(btn){
  tsFrom=btn;const c=resColCfg();let m=document.getElementById('rs-tset');
  if(!m){m=document.createElement('div');m.id='rs-tset';m.className='cappop tset';m.setAttribute('role','dialog');m.setAttribute('aria-label','Table settings');document.body.appendChild(m)}
  m.innerHTML=`<div class="cp-h"><b>Table settings</b><button type="button" class="iconbtn" data-act="rs-tset-close" aria-label="Close">✕</button></div>
    <p class="hint" style="margin:0 0 4px">Fixed columns. People, collapsed groups and Total keep their compact widths.</p>
    <div class="tsgrid"><span class="tsh">Column</span><span class="tsh">Width (px)</span><span class="tsh">Wrap text</span>
    ${RCOLS.map(([k,l,d])=>`<label for="ts-w-${k}">${l}</label><input class="in" type="number" id="ts-w-${k}" data-tsw="${k}" min="50" max="480" step="2" value="${c[k].w}" aria-label="${l} width in pixels (default ${d})"><label class="chk"><input type="checkbox" id="ts-r-${k}" data-tsr="${k}"${c[k].wrap?' checked':''} aria-label="${l}: wrap text"></label>`).join('')}</div>
    <div class="cp-act"><button type="button" class="btn sm ghost" data-act="rs-tset-reset">Reset defaults</button><span class="spacer"></span><button type="button" class="btn sm primary" data-act="rs-tset-close">Done</button></div>`;
  m.hidden=false;btn.setAttribute('aria-expanded','true');placePop(m,btn);
  m.querySelector('input').focus();
}
function setResCol(k,patch){const c=resColCfg();c[k]={...c[k],...patch};prefs.resCols=c;savePrefs();applyResCols()}
document.addEventListener('input',e=>{const el=e.target;if(!el.dataset)return;
  if(el.dataset.tsw){const v=+el.value;if(Number.isFinite(v)&&v>=50&&v<=480){el.removeAttribute('aria-invalid');setResCol(el.dataset.tsw,{w:Math.round(v)})}else el.setAttribute('aria-invalid','true')}});
document.addEventListener('change',e=>{const el=e.target;if(!el.dataset)return;
  if(el.dataset.tsw){const v=Math.max(50,Math.min(480,Math.round(+el.value||resColCfg()[el.dataset.tsw].w)));el.value=v;el.removeAttribute('aria-invalid');setResCol(el.dataset.tsw,{w:v});return}
  if(el.dataset.tsr){setResCol(el.dataset.tsr,{wrap:el.checked});return}
  if(el.dataset.pf2){prefs.projF={...PF0(),...(prefs.projF||{}),[el.dataset.pf2]:el.value};savePrefs();render();return}
  if(el.id==='ov-sort'){const k=el.value;prefs.sort={k,dir:k==='over'||k==='tasks'?1:1};savePrefs();render();return}
});
document.addEventListener('mousedown',e=>{const m=document.getElementById('rs-tset');if(m&&!m.hidden&&!m.contains(e.target)&&!e.target.closest('#rs-tset-btn'))closeTS()},true);
document.addEventListener('keydown',e=>{const m=document.getElementById('rs-tset');if(e.key==='Escape'&&m&&!m.hidden){e.preventDefault();e.stopImmediatePropagation();closeTS(true)}},true);


/* ===== app/21-calendar.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- Calendar (Overview deliverables, Tasks): day-based events, weeks start on Monday ----------
   Dates are day numbers (iso2dn / dn2iso, UTC-based), so no time-zone shifts. Separate state per key:
   'overview', 'tasks' (global) and 'p:<projectId>' (a project's Tasks tab). */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function calState(key){const c=(prefs.cal||{})[key]||{};return {mode:c.mode==='week'?'week':'month',date:isoOK(c.date)?c.date:dn2iso(todayDN())}}
function setCal(key,patch){prefs.cal={...(prefs.cal||{}),[key]:{...calState(key),...patch}};savePrefs()}
const calYmd=iso=>iso.split('-').map(Number);
const firstOfMonth=(y,m)=>iso2dn(`${y}-${String(m).padStart(2,'0')}-01`);
function calRange(st){
  const d=iso2dn(st.date);
  if(st.mode==='week'){const s=d-dowMon(d),e=s+6,a=calYmd(dn2iso(s)),b=calYmd(dn2iso(e));
    const t=a[1]===b[1]?`${a[2]} – ${b[2]} ${MON[b[1]-1]} ${b[0]}`:a[0]===b[0]?`${a[2]} ${MON[a[1]-1]} – ${b[2]} ${MON[b[1]-1]} ${b[0]}`:`${a[2]} ${MON[a[1]-1]} ${a[0]} – ${b[2]} ${MON[b[1]-1]} ${b[0]}`;
    return {s,e,gs:s,ge:e,title:`Week ${isoWeekNo(dn2iso(s))} · ${t}`,cur:null}}
  const [y,m]=calYmd(st.date),f=firstOfMonth(y,m),n=m===12?firstOfMonth(y+1,1):firstOfMonth(y,m+1),l=n-1;
  return {s:f,e:l,gs:f-dowMon(f),ge:l+(6-dowMon(l)),title:`${MONTHS[m-1]} ${y}`,cur:m};
}
function calShift(key,dir){const st=calState(key);
  if(st.mode==='week'){setCal(key,{date:dn2iso(iso2dn(st.date)+7*dir)});return}
  let [y,m]=calYmd(st.date);m+=dir;if(m<1){m=12;y--}if(m>12){m=1;y++}setCal(key,{date:`${y}-${String(m).padStart(2,'0')}-01`});
}
function calNav(key,label){const st=calState(key),r=calRange(st);
  return `<div class="calbar" role="group" aria-label="${esc(label)} calendar"><div class="seg" role="group" aria-label="Calendar range"><button data-act="cal-mode" data-key="${key}" data-v="week" aria-pressed="${st.mode==='week'}">Weekly</button><button data-act="cal-mode" data-key="${key}" data-v="month" aria-pressed="${st.mode==='month'}">Monthly</button></div>
    <button class="btn sm" id="cal-prev-${key.replace(':','-')}" data-act="cal-nav" data-key="${key}" data-d="-1" aria-label="Previous ${st.mode}">‹</button><button class="btn sm" data-act="cal-today" data-key="${key}">Today</button><button class="btn sm" id="cal-next-${key.replace(':','-')}" data-act="cal-nav" data-key="${key}" data-d="1" aria-label="Next ${st.mode}">›</button>
    <h2 class="caltitle" id="cal-title-${key.replace(':','-')}" aria-live="polite">${esc(r.title)}</h2></div>`}
/* events: [{date:'YYYY-MM-DD', html}] already in the wanted order for a day (stable) */
function calGrid(key,events){
  const st=calState(key),r=calRange(st),t=todayDN(),by=new Map(),LIM=st.mode==='week'?8:3;
  events.forEach(e=>{const d=iso2dn(e.date);if(d<r.gs||d>r.ge)return;if(!by.has(d))by.set(d,[]);by.get(d).push(e)});
  ui.calDays=ui.calDays||{};ui.calDays[key]=by;
  let h=`<div class="cal ${st.mode}" role="grid" aria-label="${esc(r.title)}"><div class="cal-hd" role="row">${DOW.map((d,i)=>`<div role="columnheader" class="${i>4?'we':''}">${d}</div>`).join('')}</div><div class="cal-body">`;
  for(let w=r.gs;w<=r.ge;w+=7){h+=`<div class="cal-wk" role="row">`;
    for(let d=w;d<w+7;d++){const iso=dn2iso(d),[y,m,dd]=calYmd(iso),evs=by.get(d)||[],out=st.mode==='month'&&m!==r.cur,more=evs.length-LIM;
      h+=`<div class="cal-day${out?' out':''}${d===t?' today':''}${dowMon(d)>4?' we':''}" role="gridcell" data-d="${iso}" aria-label="${DOW[dowMon(d)]} ${dd} ${MON[m-1]} ${y}: ${plural(evs.length,'item')}"><div class="cal-dn">${st.mode==='week'?`${DOW[dowMon(d)]} `:''}<b>${dd}</b>${dd===1||st.mode==='week'?` ${MON[m-1]}`:''}${d===t?' <span class="tday">Today</span>':''}</div>
        ${evs.slice(0,more>0?LIM-1:LIM).map(e=>e.html).join('')}${more>0?`<button class="cal-more" data-act="cal-more" data-key="${key}" data-d="${iso}" aria-haspopup="dialog">+ ${more+1} more</button>`:''}</div>`}
    h+='</div>'}
  return h+'</div></div>';
}
function calUndated(title,items,emptyMsg){
  return `<section class="cal-nd" aria-label="${esc(title)}"><h3>${esc(title)} <span class="muted">${items.length}</span></h3>${items.length?`<div class="cal-nd-list">${items.join('')}</div>`:`<p class="hint">${esc(emptyMsg)}</p>`}</section>`}
/* compact project summary: number + full name, status, PM, next delivery and days left */
function projStrip(p){const np=nextPending(delivsOf(p.id));
  return `<div class="pstrip"><button class="plainbtn pstrip-n" data-act="open-project" data-id="${p.id}"><span class="mono">${esc(p.code)}</span> <b>${esc(p.name)}</b></button>${pChip(p.status)}<span><span class="k">PM</span> ${p.pmId?esc(pname(p.pmId)):'<span class="muted">Not set</span>'}</span><span class="pstrip-next"><span class="k">Next</span> ${np?`<button class="plainbtn" data-act="panel-deliv" data-id="${np.id}">${esc(np.name)}</button> · ${fmt(np.due)} · ${rowSub(p)}`:'<span class="muted">No upcoming deadline</span>'}</span></div>`}
/* event chips */
function delivEvent(d){const p=project(d.projectId),o=isOverdue(d),done=d.status==='Delivered';
  return `<button class="cev${o?' over':''}${done?' done':''}" data-act="panel-deliv" data-id="${d.id}" style="--c:${phColor(d.phaseId)}" aria-label="${esc(p.code)} ${esc(p.name)}: ${esc(d.name)}, due ${fmt(d.due)}${o?', overdue':''}${done?', delivered':''}"><span class="cev-p"><span class="mono">${esc(p.code)}</span> ${esc(p.name)}</span><span class="cev-t">${o?'<i class="cev-ov" aria-hidden="true">!</i>':''}${done?'<i aria-hidden="true">✓ </i>':''}${esc(d.name)}</span></button>`}
function taskEvent(t,single){const p=project(t.projectId),o=isTaskOverdue(t),ph=taskPhaseId(t);
  return `<button class="cev tev${o?' over':''}${t.status==='Done'?' done':''}" data-act="panel-task" data-id="${t.id}" style="--c:${ph?phColor(ph):'var(--line-2)'}" aria-label="${single?'':`${esc(p.code)} ${esc(p.name)}: `}${esc(t.name)}${t.due?`, due ${fmt(t.due)}`:''}, ${esc(t.assignedToId?pname(t.assignedToId):'unassigned')}, ${esc(t.status)}${o?', overdue':''}">${single?'':`<span class="cev-p"><span class="mono">${esc(p.code)}</span> ${esc(p.name)}</span>`}<span class="cev-t">${o?'<i class="cev-ov" aria-hidden="true">!</i>':''}${esc(t.name)}</span><span class="cev-s">${esc(t.assignedToId?shortName(pname(t.assignedToId)):'Unassigned')} · ${TGLYPH[t.status]} ${esc(t.status)}</span></button>`}
/* Overview calendar: deliverables of the filtered projects; sort decides order inside a day */
function overviewCalendar(rows){
  const sorted=ovSortRows(rows),ev=[],nd=[];
  sorted.forEach(r=>sortDelivs(r.ds).forEach(d=>{if(d.due)ev.push({date:d.due,html:delivEvent(d)});else nd.push(delivEvent(d))}));
  let h=calNav('overview','Deliverables');
  if(sorted.length===1)h+=projStrip(sorted[0].p);
  return h+calGrid('overview',ev)+calUndated('Deliverables without a due date',nd,'Every deliverable shown has a due date.');
}
/* Tasks calendar: tasks of the active view (its filters and sort) */
function tasksCalendar(list,c){
  const key=c.pid?'p:'+c.pid:'tasks',pr=simpleRule(c.cfg,'project'),single=!!c.pid||(pr&&pr.op==='is'&&project(pr.value)&&!allRules(c.cfg).some(r=>r.field==='project'&&r!==pr));
  let h=calNav(key,'Tasks');
  if(!c.pid&&single)h+=projStrip(project(pr.value));
  const ev=[],nd=[];list.forEach(t=>{if(t.due)ev.push({date:t.due,html:taskEvent(t,single)});else nd.push(taskEvent(t,single))});
  return h+calGrid(key,ev)+calUndated('No due date',nd,'Every task in this view has a due date.');
}
/* "+ N more": list every item of that day in a popover */
let calFrom=null;
function closeCalPop(back){const m=document.getElementById('cal-pop');if(!m||m.hidden)return false;m.hidden=true;if(back&&calFrom&&document.contains(calFrom))calFrom.focus();return true}
function openCalPop(btn){
  calFrom=btn;const key=btn.dataset.key,iso=btn.dataset.d,evs=(ui.calDays&&ui.calDays[key]&&ui.calDays[key].get(iso2dn(iso)))||[],[y,m,d]=calYmd(iso);
  let p=document.getElementById('cal-pop');if(!p){p=document.createElement('div');p.id='cal-pop';p.className='cappop calpop';p.setAttribute('role','dialog');document.body.appendChild(p)}
  p.setAttribute('aria-label',`All items on ${d} ${MON[m-1]} ${y}`);
  p.innerHTML=`<div class="cp-h"><b>${DOW[dowMon(iso2dn(iso))]} ${d} ${MONTHS[m-1]} ${y}</b><button type="button" class="iconbtn" data-act="cal-pop-close" aria-label="Close">✕</button></div><div class="calpop-list">${evs.map(e=>e.html).join('')}</div>`;
  p.hidden=false;const r=btn.getBoundingClientRect(),pr=p.getBoundingClientRect();
  p.style.left=Math.max(8,Math.min(r.left,innerWidth-pr.width-8))+'px';p.style.top=Math.max(8,Math.min(r.bottom+4,innerHeight-pr.height-8))+'px';
  const f=p.querySelector('.cev');f&&f.focus();
}
document.addEventListener('mousedown',e=>{const m=document.getElementById('cal-pop');if(m&&!m.hidden&&!m.contains(e.target)&&!e.target.closest('[data-act=cal-more]'))closeCalPop()},true);
document.addEventListener('keydown',e=>{const m=document.getElementById('cal-pop');if(e.key==='Escape'&&m&&!m.hidden){e.preventDefault();e.stopImmediatePropagation();closeCalPop(true)}},true);


/* ===== app/22-navigation.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- navigation memory per main section ----------
   Hash = location (#overview, #tasks, #p-<id>/<tab>…). Each section remembers its last location, scroll positions and
   detail panel in prefs.nav, so a main-menu click goes back to where you were. Explicit links keep their own destination. */
const VIEWS=['overview','projects','tasks','resources','favorites','settings'],PTABS=['summary','phases','deliverables','tasks','workflow'];
const secOf=v=>v==='project'?'projects':v;
function curHash(){return ui.view==='project'?`p-${ui.pid}${ui.ptab&&ui.ptab!=='summary'?'/'+ui.ptab:''}`:ui.view}
function parseHash(h){h=String(h||'');if(h.startsWith('p-')){const [id,tab]=h.slice(2).split('/');return {view:'project',pid:id,tab:PTABS.includes(tab)?tab:'summary'}}return {view:VIEWS.includes(h)?h:'overview'}}
function validLoc(L){if(L.view==='project'&&!project(L.pid))return {view:'projects'};return L}
function panelOk(p){if(!p)return null;const ok={project:project,deliv:deliv,task:id=>S.tasks.find(t=>t.id===id),pphase:pphase}[p.type];return ok&&ok(p.id)?{type:p.type,id:p.id}:null}
function snapNav(){
  if(!ui.view)return;const m=document.getElementById('main'),rw=document.getElementById('rs-wrap'),tl=document.querySelector('#main .tlx'),tw=document.querySelector('#main .twrap');
  const n={hash:curHash(),main:m?m.scrollTop:0,rs:rw?[rw.scrollLeft,rw.scrollTop]:null,tlx:tl?tl.scrollLeft:0,tw:tw?tw.scrollLeft:0,panel:ui.panel&&ui.panel.type!=='list'?{type:ui.panel.type,id:ui.panel.id}:null};
  prefs.nav={...(prefs.nav||{}),[secOf(ui.view)]:n};prefs.navLast=secOf(ui.view);savePrefs();
}
function setLoc(L){L=validLoc(L);if(L.view==='project'){ui.view='project';ui.pid=L.pid;ui.ptab=L.tab||'summary'}else ui.view=L.view;return L}
function restoreScroll(n){if(!n)return;const m=document.getElementById('main');if(m)m.scrollTop=n.main||0;
  const rw=document.getElementById('rs-wrap');if(rw&&n.rs){rw.scrollLeft=n.rs[0];rw.scrollTop=n.rs[1]}
  const tl=document.querySelector('#main .tlx');if(tl&&n.tlx)tl.scrollLeft=n.tlx;const tw=document.querySelector('#main .twrap');if(tw&&n.tw)tw.scrollLeft=n.tw}
function closeFloats(){[closeCtx,closeCapPop,closeTS,closeCalPop,closeQT,closeRowMenu,closePJ,closeTK].forEach(f=>{try{f()}catch(e){}})}
function finishNav(restore){
  closeModal(true);hideTip();ui.legendOpen=false;ui.cfgOpen=null;ui.navFocus=ui.view==='project'?'proj-h1':'main';
  if(restore){ui.resetScroll=false;const m=document.getElementById('main');render();restoreScroll(restore);requestAnimationFrame(()=>restoreScroll(restore))}
  else{ui.resetScroll=true;render()}
}
/* explicit destination (links, project rows, tabs given by the caller) */
function go(h,o={}){
  snapNav();closeFloats();ui.sel.clear();ui.colAdd=null;
  const L=parseHash(h);if(L.view==='project'){if(o.tab)L.tab=o.tab;else if(o.keepTab&&ui.view==='project'&&ui.pid===L.pid)L.tab=ui.ptab;else if(!h.includes('/'))L.tab='summary'}
  setLoc(L);try{history.pushState(null,'','#'+curHash())}catch(e){}
  finishNav(null);
}
/* main menu: back to the section's last location (clicking the section you are already in goes to its start) */
function navSection(sec){
  const here=secOf(ui.view);snapNav();closeFloats();ui.sel.clear();ui.colAdd=null;
  const n=(prefs.nav||{})[sec];
  if(here===sec||!n){setLoc({view:sec});if(here!==sec||ui.view!==sec){ui.panel=null;ui.panelStack=[]}try{history.pushState(null,'','#'+curHash())}catch(e){}finishNav(null);return}
  const L=setLoc(parseHash(n.hash));const restoredPanel=L.view===parseHash(n.hash).view?panelOk(n.panel):null;
  ui.panel=restoredPanel;ui.panelStack=[];try{history.pushState(null,'','#'+curHash())}catch(e){}
  finishNav(L.view===parseHash(n.hash).view?n:null);
}
/* back / forward and first load */
function route(){
  const raw=decodeURIComponent((location.hash||'').slice(1));closeFloats();
  const first=!ui.booted;ui.booted=true;
  if(!raw&&first){const sec=prefs.navLast,n=sec&&(prefs.nav||{})[sec];
    if(n){const L=setLoc(parseHash(n.hash));ui.panel=panelOk(n.panel);ui.panelStack=[];try{history.replaceState(null,'','#'+curHash())}catch(e){}finishNav(L.view===parseHash(n.hash).view?n:null);return}}
  if(!first)snapNav();
  const L=setLoc(parseHash(raw)),n=(prefs.nav||{})[secOf(ui.view)];
  if(first&&n&&n.hash===curHash()){ui.panel=panelOk(n.panel);ui.panelStack=[];finishNav(n);return}
  finishNav(null);
}
window.addEventListener('pagehide',()=>{try{snapNav()}catch(e){}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){try{snapNav()}catch(e){}}});
function setPtab(v){ui.ptab=v;ui.legendOpen=false;ui.cfgOpen=null;ui.colAdd=null;try{history.pushState(null,'','#'+curHash())}catch(e){}snapNav();ui.resetScroll=true;render()}


/* ===== app/23-quick-task.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- Resources: quick task from the selected hours cell ---------- */
function rsSelValid(){const s=ui.rsSel;return s&&project(s.pid)&&person(s.peid)?s:null}
function rsCtxText(){const s=rsSelValid();if(!s)return 'Select an hours cell';const w=ui.resLayout?ui.resLayout.w:resWeek();return `${project(s.pid).code} · ${shortName(person(s.peid).name)} · Week ${isoWeekNo(w)}`}
function rsCtxUpdate(){const c=document.getElementById('rs-ctx'),b=document.getElementById('rs-addtask'),s=rsSelValid();if(c)c.textContent=rsCtxText();if(b){b.disabled=!s;b.title=s?`New task for ${rsCtxText()}`:'Select an hours cell first'}}
document.addEventListener('focusin',e=>{const el=e.target;if(el.classList&&el.classList.contains('rci')){ui.rsSel={pid:el.dataset.rp,peid:el.dataset.rq,cell:el.id};rsCtxUpdate()}});
let qtFrom=null,qtAdded=[];
function closeQT(back){const m=document.getElementById('rs-qt');if(!m||m.hidden)return false;m.hidden=true;const s=rsSelValid();if(back){const c=s&&document.getElementById(s.cell);(c||qtFrom)&&(c||qtFrom).focus()}return true}
function openQT(btn){
  const act=document.activeElement;if(act&&act.classList&&act.classList.contains('rci'))commitCell(act);
  const s=rsSelValid();if(!s){toast('Select an hours cell first (project row × person column).','err');return}
  qtFrom=btn;qtAdded=[];const p=project(s.pid),pe=person(s.peid),sv=pe.disciplineId&&service(pe.disciplineId);
  let m=document.getElementById('rs-qt');if(!m){m=document.createElement('div');m.id='rs-qt';m.className='cappop qtpop';m.setAttribute('role','dialog');document.body.appendChild(m)}
  m.setAttribute('aria-label',`New task for ${p.code}, ${pe.name}`);
  m.innerHTML=`<form data-form="rs-qt" data-pid="${p.id}" data-pe="${pe.id}" novalidate><div class="cp-h"><b>New task</b><button type="button" class="iconbtn" data-act="rs-qt-close" aria-label="Close">✕</button></div>
    <div class="qt-ctx"><span class="mono">${esc(p.code)}</span> ${esc(p.name)}<br><span class="muted">${esc(pe.name)} · Week ${isoWeekNo(ui.resLayout?ui.resLayout.w:resWeek())} (planning context only, not a due date)</span></div>
    <label class="cp-in"><span>Task name</span><input class="in" name="name" id="qt-name" maxlength="160" autocomplete="off" placeholder="Type a name and press Enter"><em class="err"></em></label>
    <p class="hint" style="margin:0">General project task · To Do · Normal · Planned${sv?` · ${esc(sv.name)}`:''} · assigned to ${esc(shortName(pe.name))}</p>
    <button type="button" class="linkbtn qt-mb" data-act="rs-qt-more" aria-expanded="false" aria-controls="qt-more">More options ▾</button>
    <div id="qt-more" class="qt-more" hidden>
      <label class="cp-in"><span>Due date <i>optional</i></span><input class="in" type="date" name="due" id="qt-due"></label>
      <label class="cp-in"><span>Deliverable <i>optional</i></span><select class="in" name="deliverableId" id="qt-deliv"><option value="">General (no deliverable)</option>${sortDelivs(delivsOf(p.id)).map(d=>`<option value="${d.id}">${esc(d.name)}${d.due?` · ${fmt(d.due)}`:''}</option>`).join('')}</select></label>
      <label class="cp-in"><span>Phase <i>optional</i></span><select class="in" name="phaseId" id="qt-phase"><option value="">General (no phase)</option>${ppPhaseOpts(p.id,'')}</select></label></div>
    <div class="cp-act"><span class="qt-done muted" id="qt-done" role="status" aria-live="polite"></span><span class="spacer"></span><button type="button" class="btn sm ghost" data-act="rs-qt-close">Done</button><button class="btn sm primary">Add task</button></div></form>`;
  m.hidden=false;const cell=document.getElementById(s.cell),r=(cell||btn).getBoundingClientRect(),mr=m.getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(r.right+6,innerWidth-mr.width-8))+'px';m.style.top=Math.max(8,Math.min(r.top,innerHeight-mr.height-8))+'px';
  m.querySelector('#qt-name').focus();
}
document.addEventListener('change',e=>{const el=e.target;if(el.id!=='qt-deliv')return;const ph=document.getElementById('qt-phase'),d=el.value?deliv(el.value):null;
  if(d){ph.value=d.phaseId;ph.disabled=true;ph.title='Taken from the deliverable'}else{ph.disabled=false;ph.title=''}});
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.form!=='rs-qt')return;e.preventDefault();e.stopImmediatePropagation();
  const F=f.elements,name=F.name.value.trim();if(!name){F.name.setAttribute('aria-invalid','true');f.querySelector('.err').textContent='Type a task name.';F.name.focus();return}
  F.name.removeAttribute('aria-invalid');f.querySelector('.err').textContent='';
  const pid=f.dataset.pid,pe=person(f.dataset.pe),did=F.deliverableId.value||null,d=did?deliv(did):null;
  if(d&&d.projectId!==pid)return;const ph=!d&&F.phaseId.value&&ppFor(pid,F.phaseId.value)?F.phaseId.value:null;
  const t=newTask({projectId:pid,name,assignedToId:pe.id,status:'To Do',priority:'Normal',source:'Planned',serviceId:pe.disciplineId&&service(pe.disciplineId)?pe.disciplineId:null,deliverableId:did,phaseId:ph,due:isoOK(F.due.value)?F.due.value:null});
  S.tasks.push(t);save(true);setSaveInd();qtAdded.push(t.id);
  document.getElementById('qt-done').textContent=`✓ ${plural(qtAdded.length,'task')} added · last: “${name}”`;
  toast(`Task “${name}” added to ${project(pid).code} for ${shortName(pe.name)}`,'',()=>{S.tasks=S.tasks.filter(x=>x.id!==t.id);save();render()});
  F.name.value='';F.name.focus();
},true);
document.addEventListener('mousedown',e=>{const m=document.getElementById('rs-qt');if(m&&!m.hidden&&!m.contains(e.target)&&!e.target.closest('#rs-addtask,.rc-add'))closeQT()},true);
document.addEventListener('keydown',e=>{const m=document.getElementById('rs-qt');if(e.key==='Escape'&&m&&!m.hidden&&m.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();closeQT(true)}},true);


/* ===== app/24-services-rowmenu.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- v15: project services, Projects row menu (⋯), project side panel, Resources cell “+” ---------- */
/* Services of a project = several ids of the disciplines catalogue (S.services), kept in catalogue order.
   Separate from each task's discipline (t.serviceId) and each person's primary discipline. */
function svcIds(p){const ids=new Set((p&&p.serviceIds)||[]);return S.services.filter(s=>ids.has(s.id)).map(s=>s.id)}
function svcNames(ids){const set=new Set(ids||[]);return S.services.filter(s=>set.has(s.id)).map(s=>s.name)}
function svcText(p){return svcNames((p&&p.serviceIds)||[]).join(', ')}
function svcPicker(id,sel,o={}){
  const ids=new Set(sel||[]),txt=svcNames(sel).join(', ');
  return `<div class="svc-dd" id="${id}"><button type="button" class="in svc-btn" id="${id}-b" data-act="svc-toggle" aria-haspopup="true" aria-expanded="false" aria-controls="${id}-l"${o.labelledby?` aria-labelledby="${o.labelledby} ${id}-b"`:' aria-label="Services"'}><span class="svc-v"${txt?` title="${esc(txt)}"`:''}>${txt?esc(txt):'—'}</span><span class="svc-c" aria-hidden="true">▾</span></button>
    ${o.form?`<input type="hidden" name="serviceIds" value="${[...ids].join(',')}">`:''}
    <div class="svc-list" id="${id}-l" role="group" aria-label="Services" hidden>${S.services.length?S.services.map(s=>`<label class="chk"><input type="checkbox" value="${s.id}" ${o.form?'data-svcf="1"':`data-svcp="${o.pid}"`}${ids.has(s.id)?' checked':''}><span>${esc(s.name)}</span></label>`).join(''):'<p class="hint">No disciplines yet. Add them in Settings → Disciplines.</p>'}
    <p class="hint svc-h">Choose any number. Esc or click outside to close.</p></div></div>`}
function svcFormVal(form){const h=form&&form.querySelector('input[name=serviceIds]');if(!h)return [];const set=new Set(h.value.split(',').filter(Boolean));return S.services.filter(s=>set.has(s.id)).map(s=>s.id)}
function svcClose(dd,back){if(!dd)return;const l=dd.querySelector('.svc-list'),b=dd.querySelector('.svc-btn');if(l&&!l.hidden){l.hidden=true;b&&b.setAttribute('aria-expanded','false');if(back&&b)b.focus()}}
function svcToggle(btn){const dd=btn.closest('.svc-dd'),l=dd.querySelector('.svc-list'),open=l.hidden;
  document.querySelectorAll('.svc-dd').forEach(x=>{if(x!==dd)svcClose(x)});
  l.hidden=!open;btn.setAttribute('aria-expanded',String(open));if(open){const c=l.querySelector('input');c&&c.focus()}}
document.addEventListener('change',e=>{const el=e.target;if(!el.dataset||!(el.dataset.svcf||el.dataset.svcp))return;
  const dd=el.closest('.svc-dd'),vals=[...dd.querySelectorAll('.svc-list input:checked')].map(x=>x.value),ids=S.services.filter(s=>vals.includes(s.id)).map(s=>s.id),txt=svcNames(ids).join(', ');
  const v=dd.querySelector('.svc-v');v.textContent=txt||'—';if(txt)v.title=txt;else v.removeAttribute('title');
  if(el.dataset.svcf){const h=dd.querySelector('input[name=serviceIds]');if(h)h.value=ids.join(',');return}
  const p=project(el.dataset.svcp);if(!p)return;p.serviceIds=ids;save(true);setSaveInd();
  const c=document.getElementById('ps-'+p.id);if(c){c.innerHTML=txt?esc(txt):'<span class="muted">—</span>';if(txt)c.title=txt;else c.removeAttribute('title')}
  const hs=document.querySelector('.phd-svc');if(hs&&ui.view==='project'&&ui.pid===p.id)hs.innerHTML=`<span class="k">Services</span> ${esc(txt)}`;
  const sv=document.getElementById('pp-sum-svc');if(sv)sv.innerHTML=txt?esc(txt):'<span class="muted">—</span>';
},true);
document.addEventListener('mousedown',e=>{document.querySelectorAll('.svc-dd').forEach(dd=>{if(!dd.contains(e.target))svcClose(dd)})},true);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const dd=e.target.closest&&e.target.closest('.svc-dd');if(dd&&!dd.querySelector('.svc-list').hidden){e.preventDefault();e.stopImmediatePropagation();svcClose(dd,true)}},true);

/* ---------- Projects list: one ⋯ button per row, actions in a floating menu ---------- */
let rmFrom=null,rmAt=0;
function rowMenuItems(p){return p.archived?[['panel-project','Open'],['panel-project-details','Details'],['restore-project','Restore'],['delete-project','Delete…','danger-t']]
  :[['panel-project','Open'],['panel-project-details','Details'],['dup-project','Duplicate…'],['archive-project','Archive']]}
function closeRowMenu(back){const m=document.getElementById('rowmenu');if(!m||m.hidden)return false;m.hidden=true;
  const b=rmFrom&&document.getElementById(rmFrom);if(b){b.setAttribute('aria-expanded','false');if(back)b.focus()}return true}
function openRowMenu(btn){
  const p=project(btn.dataset.id);if(!p)return;let m=document.getElementById('rowmenu');
  if(m&&!m.hidden&&rmFrom===btn.id){closeRowMenu(true);return}closeRowMenu();
  if(!m){m=document.createElement('div');m.id='rowmenu';m.className='menu rowmenu';m.setAttribute('role','menu');document.body.appendChild(m)}
  rmFrom=btn.id;m.setAttribute('aria-label',`Actions for ${p.code}`);
  m.innerHTML=rowMenuItems(p).map(([act,l,c])=>`<button role="menuitem" tabindex="-1" class="${c||''}" data-act="${act}" data-id="${p.id}">${l}</button>`).join('');
  m.hidden=false;rmAt=Date.now();btn.setAttribute('aria-expanded','true');
  const r=btn.getBoundingClientRect(),mr=m.getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(r.right-mr.width,innerWidth-mr.width-8))+'px';
  m.style.top=(r.bottom+4+mr.height>innerHeight-8?Math.max(8,r.top-4-mr.height):r.bottom+4)+'px';
  m.querySelector('button').focus();
}
document.addEventListener('click',e=>{const it=e.target.closest&&e.target.closest('#rowmenu [data-act]');if(!it)return;
  const b=rmFrom&&document.getElementById(rmFrom);if(b&&!ui.panel)b.focus({preventScroll:true});closeRowMenu()},true);
document.addEventListener('mousedown',e=>{const m=document.getElementById('rowmenu');if(m&&!m.hidden&&!m.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-act=prow-menu]')))closeRowMenu()},true);
document.addEventListener('keydown',e=>{const m=document.getElementById('rowmenu');if(!m||m.hidden)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeRowMenu(true);return}
  if(!m.contains(document.activeElement))return;const bs=[...m.querySelectorAll('button')],i=bs.indexOf(document.activeElement);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();bs[(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length].focus()}
  else if(e.key==='Home'||e.key==='End'){e.preventDefault();bs[e.key==='Home'?0:bs.length-1].focus()}
  else if(e.key==='Tab'){e.preventDefault();closeRowMenu(true)}},true);
document.addEventListener('scroll',e=>{const m=document.getElementById('rowmenu');if(m&&!m.hidden&&!m.contains(e.target)&&Date.now()-rmAt>300)closeRowMenu()},true);

/* ---------- project side panel: main information first, then sections, then editable details ---------- */
function projPanelDetails(id){
  const P=ui.panel;if(!P||P.type!=='project'||P.id!==id)openPanel('project',id,{keepFocus:true});
  const d=document.getElementById('pp-details'),b=document.getElementById('pn-body');
  if(d&&b){b.scrollTop=Math.max(0,d.offsetTop-b.offsetTop-6);const n=document.getElementById('pp-name');n&&n.focus({preventScroll:true})}
}
function panelProject(p){
  const ds=delivsOf(p.id),up=ds.filter(d=>d.due&&d.status!=='Delivered').sort((a,b)=>a.due<b.due?-1:1).slice(0,5),ts=tasksOf(p.id),open=ts.filter(taskOpen),np=nextPending(ds),tm=team(p.teamId),st=svcText(p);
  const att=sortTasks(open.filter(x=>isTaskOverdue(x)||x.status==='Waiting information')).slice(0,5),late=open.filter(isTaskOverdue).length,dl=ds.filter(d=>d.status==='Delivered').length,od=ds.filter(isOverdue).length;
  return `<section class="pp-sum" aria-label="Project summary">
    <div class="pp-meta">${pChip(p.status)}<span><span class="k">PM</span> ${p.pmId?`<b>${esc(pname(p.pmId))}</b>`:'<span class="muted">Not set</span>'}</span>${p.client?`<span><span class="k">Client</span> ${esc(p.client)}</span>`:''}${tm?`<span><span class="k">Team</span> ${esc(tm.name)}</span>`:''}</div>
    <div class="pp-line"><span class="k">Services</span> <span id="pp-sum-svc">${st?esc(st):'<span class="muted">—</span>'}</span></div>
    <div class="pp-line"><span class="k">Next delivery</span> ${np?`<button class="plainbtn" data-act="panel-deliv" data-id="${np.id}" data-push="1"><b>${esc(np.name)}</b></button> · ${fmt(np.due)} · ${rowSub(p)}`:'<span class="muted">No upcoming deadline</span>'}</div>
    <div class="pp-line pp-counts"><span>${dl} / ${plural(ds.length,'deliverable')} delivered${od?` · <span class="od">! ${od} overdue</span>`:''}</span><span>${plural(open.length,'open task')}${late?` · <span class="od">${late} late</span>`:''}</span></div>
    <div class="pp-acts"><button class="btn primary sm" data-act="open-full" data-id="${p.id}" title="Open the full project page">Open full project ↗</button><button class="btn sm" data-act="open-full" data-id="${p.id}" data-tab="phases">Phases</button><button class="btn sm" data-act="open-full" data-id="${p.id}" data-tab="deliverables">Deliverables</button><button class="btn sm" data-act="open-full" data-id="${p.id}" data-tab="tasks">Tasks</button><button class="btn sm ghost" data-act="pp-goto-details" data-id="${p.id}">Edit details ↓</button></div>
  </section>
  <section class="pn-sec"><div class="pn-sec-h"><h3>Upcoming deliverables</h3>${ds.length>5?`<button class="linkbtn" data-act="rs-delivs" data-id="${p.id}">All ${plural(ds.filter(d=>d.status!=='Delivered').length,'pending deliverable')}</button>`:`<span class="muted">${plural(ds.length,'deliverable')} in total</span>`}</div>
    ${up.length?`<ul class="mini-list">${up.map(d=>`<li><span class="dia-sw" style="--c:${phColor(d.phaseId)}"></span><button class="plainbtn grow" data-act="panel-deliv" data-id="${d.id}" data-push="1">${esc(d.name)}</button><span class="num">${fmt(d.due)}</span>${dlStatusChip(d)}<span class="meta">Task completion: ${taskCompletion(d)}</span></li>`).join('')}</ul>`:'<p class="muted">Nothing pending with a due date.</p>'}</section>
  <section class="pn-sec"><div class="pn-sec-h"><h3>Tasks</h3><span class="tcomp"><span>${open.length} open</span><span class="${late?'od':''}">${late} overdue</span><span>${open.filter(x=>x.status==='Waiting information').length} waiting</span></span></div>
    ${att.length?`<ul class="mini-list">${att.map(x=>`<li><span>${TGLYPH[x.status]}</span><button class="plainbtn grow" data-act="panel-task" data-id="${x.id}" data-push="1">${esc(x.name)}</button><span class="meta">${esc(x.assignedToId?shortName(pname(x.assignedToId)):'Unassigned')}</span>${x.due?`<span class="${isTaskOverdue(x)?'od':'meta'}">${isTaskOverdue(x)?'! ':''}${fmt(x.due)}</span>`:''}</li>`).join('')}</ul>`:`<p class="muted">${open.length?'Nothing overdue or waiting for information.':'No open tasks.'}</p>`}</section>
  ${projResourcesHTML(p,true)}
  <section class="pn-sec" id="pp-details" aria-labelledby="pp-details-h"><div class="pn-sec-h"><h3 id="pp-details-h">Details</h3><span class="muted">Changes save as you go</span></div>
  <div class="fgrid">
    ${fld('Project name',`<input class="in" id="pp-name" data-ent="p" data-id="${p.id}" data-f="name" value="${esc(p.name)}" maxlength="120">`,{span:1})}
    ${fld('Code',`<input class="in mono" id="pp-code" data-ent="p" data-id="${p.id}" data-f="code" value="${esc(p.code)}" maxlength="30">`)}
    ${fld('Status',`<select class="in" id="pp-status" data-ent="p" data-id="${p.id}" data-f="status">${opts(P_STAT,p.status)}</select>`)}
    ${fld('Project team <i>optional</i>',`<select class="in" id="pp-team" data-ent="p" data-id="${p.id}" data-f="teamId"><option value="">Not set</option>${S.projectTeams.map(t=>`<option value="${t.id}"${t.id===p.teamId?' selected':''}>${esc(t.name)}</option>`).join('')}</select>`)}
    ${fld('Client <i>optional</i>',`<input class="in" id="pp-client" data-ent="p" data-id="${p.id}" data-f="client" value="${esc(p.client)}" maxlength="120">`)}
    ${fld('PM / responsible',personPicker('pp-pm',p.pmId,`data-ent="p" data-id="${p.id}" data-f="pmId"`,undefined,'in'))}
    <div class="fld span2"><span class="lb" id="pp-svc-lab">Services <i>optional</i></span>${svcPicker('pp-svc',svcIds(p),{pid:p.id,labelledby:'pp-svc-lab'})}</div>
    ${fld('Scope <i>optional</i>',`<textarea class="in" id="pp-desc" data-ent="p" data-id="${p.id}" data-f="description" rows="2" placeholder="Short description of the scope">${esc(p.description)}</textarea>`,{span:1})}
  </div>
  <div class="pn-sec-h" style="margin-top:12px"><h3>Notes</h3></div><textarea class="in" id="pp-notes" data-ent="p" data-id="${p.id}" data-f="notes" rows="4" placeholder="Meeting outcomes, contacts, constraints…">${esc(p.notes)}</textarea>
  <div class="pn-sec-h" style="margin-top:12px"><h3>Links</h3></div>${linksEditor(p)}</section>`;
}

/* ---------- Resources: “+” inside each project × person hours cell ---------- */
function rsCellAdd(btn){
  const pid=btn.dataset.pid,peid=btn.dataset.pe;if(!project(pid)||!person(peid))return;
  ui.rsSel={pid,peid,cell:`rc-${pid}-${peid}`};openQT(btn);
}
/* keep the hours input focused while pressing “+”, so a pending edit is committed once, by openQT */
document.addEventListener('mousedown',e=>{if(e.target.closest&&e.target.closest('.rc-add'))e.preventDefault()},true);


/* ===== app/25-row-open-table-settings.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- v16: open a Projects / Tasks row by clicking its free space or informative text ---------- */
/* The rule: a click on a real control uses that control; anything else in the row opens the record in the side panel.
   Only the interactive element itself is excluded (never a whole cell), so free space around a field still opens the row. */
const ROW_CTL='input,select,textarea,button,a[href],label,option,[data-act],[contenteditable=""],[contenteditable="true"],[role=button],[role=menuitem],.dfield,.pp-new,.svc-dd';
let rowDown=null;
/* window capture runs before every document listener, so it sees popovers before their outside-click handlers close them */
window.addEventListener('mousedown',e=>{
  const tr=e.target.closest&&e.target.closest('tr[data-prow],tr[data-trow]');
  const float=!!document.querySelector('#rowmenu:not([hidden]),.svc-list:not([hidden]),.menu:not([hidden]),#ctxmenu:not([hidden]),#cal-pop:not([hidden]),#rs-qt:not([hidden]),#pj-tset:not([hidden]),.pp-new:not([hidden])');
  rowDown=tr&&e.button===0?{tr,x:e.clientX,y:e.clientY,ctl:!!e.target.closest(ROW_CTL),float,sel:selText()}:null;
},true);
function selText(){try{const s=getSelection();return s&&!s.isCollapsed?s.toString():''}catch(e){return ''}}
function rowRec(tr){return tr.dataset.prow?{type:'project',id:tr.dataset.prow}:{type:'task',id:tr.dataset.trow}}
function openRow(tr){
  const r=rowRec(tr);if(r.type==='project'?!project(r.id):!S.tasks.some(t=>t.id===r.id))return;
  /* a valid pending edit in the list is committed by its change event (fired on blur, before this click); an editor in the panel is committed by openPanel */
  const ae=document.activeElement;if(ae&&ae!==document.body&&ae.closest&&ae.closest('#main')&&ae.blur)ae.blur();
  const had=!!ui.panel;openPanel(r.type,r.id);
  if(!had)ui.panelOpener=r.type==='project'?'pn-open-'+r.id:'to-'+r.id;
}
/* mouseup (not click): when saving a pending edit re-renders the list between press and release, the browser may not fire a click at all */
document.addEventListener('mouseup',e=>{
  const d=rowDown;rowDown=null;if(!d||e.button!==0)return;
  if(d.ctl||d.float)return;                                    // the press began on a control, or closed an open menu / dropdown
  if(Math.abs(e.clientX-d.x)>4||Math.abs(e.clientY-d.y)>4)return; // a drag (for example to select text)
  const s=selText();if(s&&s!==d.sel)return;                    // text was selected
  let tr;
  if(document.contains(d.tr)){tr=e.target.closest&&e.target.closest('tr[data-prow],tr[data-trow]');if(tr!==d.tr||e.target.closest(ROW_CTL))return}
  else{/* the list re-rendered between press and release (a pending edit was saved): open the row that was pressed, found again by its id */
    const r=rowRec(d.tr);tr=document.querySelector(r.type==='project'?`tr[data-prow="${r.id}"]`:`tr[data-trow="${r.id}"]`);if(!tr)return}
  if(tr.dataset.prow&&ui.view!=='projects')return;
  /* the checkbox cell selects (a bigger target for the checkbox), it never opens */
  const ck=e.target.closest('td.ck');if(ck){const cb=ck.querySelector('input[type=checkbox]');if(cb)setTimeout(()=>cb.click(),0);return}
  openRow(tr);
});
/* Enter on a focused row (not inside one of its fields) opens it */
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.altKey||e.ctrlKey||e.metaKey)return;const tr=e.target;
  if(!tr.matches||!tr.matches('tr[data-prow],tr[data-trow]'))return;e.preventDefault();openRow(tr)});

/* ---------- Table settings (width + wrap per column) for Projects and Tasks — same look as Resources, independent preferences ---------- */
/* stable column ids. Projects: proj, svc, pm, status, deliv, tasks, due, act. Tasks: name + the TCOLS keys. */
const PJCOLS=[['proj','Project',260,true],['svc','Services',170,false],['pm','PM',150,false],['status','Status',128,false],['deliv','Delivered',96,false],['tasks','Open tasks',96,false],['due','Next due',190,false],['act','Actions',48,null]];
const TKDEF={name:['Task',280,false],project:['Project',200,true],deliverable:['Deliverable',170,true],assignee:['Assignee',150,false],status:['Status',150,false],due:['Due',150,true],priority:['Priority',100,false],phase:['Phase',160,true],service:['Discipline',130,false],source:['Source',130,false],updated:['Updated',110,false],created:['Created',110,false]};
const TKALL=Object.entries(TKDEF).map(([k,[l,w,wr]])=>[k,l,w,wr]);
const TS_MIN=36,TS_MAX=600;
const TSK={
  pj:{pref:'projCols',all:()=>PJCOLS,shown:()=>PJCOLS,shell:'pj-shell',table:'pj-table',v:'--pw-',label:'Projects table settings',hint:'Projects list. Changes apply immediately and are kept on this browser.'},
  tk:{pref:'taskCols',all:()=>TKALL,shown:()=>{const c=ctxOf(curPid()).cfg;return [TKALL[0],...c.columns.map(k=>TKALL.find(x=>x[0]===k)).filter(Boolean)]},shell:'tk-shell',table:'tk-table',v:'--tw-',label:'Tasks table settings',hint:'Task and the visible fields of this view (choose and order them in Fields). Kept on this browser for every task table.'}};
function tsCfg(key){const D=TSK[key],c=prefs[D.pref]||{},o={};D.all().forEach(([k,,w,wr])=>{const x=c[k]||{};o[k]={w:Number.isFinite(+x.w)&&x.w>=TS_MIN&&x.w<=TS_MAX?Math.round(+x.w):w,wrap:wr===null?false:(typeof x.wrap==='boolean'?x.wrap:wr)}});return o}
function tsShellStyle(key){const D=TSK[key],c=tsCfg(key);return D.all().map(([k])=>`${D.v}${k}:${c[k].w}px`).join(';')}
function tsWrapCls(key){const D=TSK[key],c=tsCfg(key);return D.all().filter(([k,,,wr])=>wr!==null&&!c[k].wrap).map(([k])=>' nw-'+k).join('')}
function tsApply(key){const D=TSK[key],sh=document.getElementById(D.shell),t=document.getElementById(D.table);if(sh)sh.setAttribute('style',tsShellStyle(key));
  if(t){D.all().forEach(([k])=>t.classList.remove('nw-'+k));tsWrapCls(key).trim().split(/\s+/).filter(Boolean).forEach(c=>t.classList.add(c))}}
const projShellStyle=()=>tsShellStyle('pj'),projWrapCls=()=>tsWrapCls('pj'),applyProjCols=()=>tsApply('pj');
const tsFromK={};
function closeTSK(key,back){const m=document.getElementById(key+'-tset');if(!m||m.hidden)return false;m.hidden=true;const b=document.getElementById(key+'-tset-btn');if(b)b.setAttribute('aria-expanded','false');if(back&&tsFromK[key]&&document.contains(tsFromK[key]))tsFromK[key].focus();return true}
const closePJ=b=>closeTSK('pj',b),closeTK=b=>closeTSK('tk',b);
/* floating panels open under their button, right-aligned with it, always inside the viewport */
function placePop(m,btn){const r=btn.getBoundingClientRect(),mr=m.getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(r.right-mr.width,innerWidth-mr.width-8))+'px';
  m.style.top=(r.bottom+6+mr.height>innerHeight-8?Math.max(8,r.top-6-mr.height):r.bottom+6)+'px'}
function openTSK(key,btn){
  const D=TSK[key];tsFromK[key]=btn;const c=tsCfg(key),id=key+'-tset';let m=document.getElementById(id);
  if(!m){m=document.createElement('div');m.id=id;m.className='cappop tset';m.setAttribute('role','dialog');document.body.appendChild(m)}
  m.setAttribute('aria-label',D.label);
  m.innerHTML=`<div class="cp-h"><b>Table settings</b><button type="button" class="iconbtn" data-act="${key}-tset-close" aria-label="Close">✕</button></div>
    <p class="hint" style="margin:0 0 4px">${D.hint}</p>
    <div class="tsgrid"><span class="tsh">Column</span><span class="tsh">Width (px)</span><span class="tsh">Wrap text</span>
    ${D.shown().map(([k,l,d,wr])=>`<label for="${key}-w-${k}">${l}</label><input class="in" type="number" id="${key}-w-${k}" data-tsk="${key}" data-tsw2="${k}" min="${TS_MIN}" max="${TS_MAX}" step="2" value="${c[k].w}" aria-label="${l} width in pixels (default ${d})"><label class="chk"${wr===null?' title="Not applicable to the actions menu"':''}><input type="checkbox" id="${key}-r-${k}" data-tsk="${key}" data-tsr2="${k}"${c[k].wrap?' checked':''}${wr===null?' disabled':''} aria-label="${l}: wrap text${wr===null?' (not applicable)':''}"></label>`).join('')}</div>
    <div class="cp-act"><button type="button" class="btn sm ghost" data-act="${key}-tset-reset">Reset defaults</button><span class="spacer"></span><button type="button" class="btn sm primary" data-act="${key}-tset-close">Done</button></div>`;
  m.hidden=false;btn.setAttribute('aria-expanded','true');placePop(m,btn);m.querySelector('input').focus();
}
const openPJ=b=>openTSK('pj',b),openTK=b=>openTSK('tk',b);
function tsToggle(key,btn){const m=document.getElementById(key+'-tset');if(m&&!m.hidden){closeTSK(key,true);return}openTSK(key,btn)}
function tsReset(key){prefs[TSK[key].pref]={};savePrefs();if(key==='tk')render();else tsApply(key);const b=document.getElementById(key+'-tset-btn');if(b)openTSK(key,b);toast(`${key==='pj'?'Projects':'Tasks'} table settings reset to defaults`)}
function setTSK(key,k,patch){const D=TSK[key],c=tsCfg(key);c[k]={...c[k],...patch};prefs[D.pref]=c;savePrefs();
  /* Task names switch between a one-line field and a wrapping text area, so that change re-renders; everything else is applied in place */
  if(key==='tk'&&k==='name'&&'wrap' in patch){render();const i=document.getElementById(`tk-r-name`);i&&i.focus()}else tsApply(key)}
document.addEventListener('input',e=>{const el=e.target;if(!el.dataset||!el.dataset.tsw2)return;const v=+el.value;
  if(Number.isFinite(v)&&v>=TS_MIN&&v<=TS_MAX){el.removeAttribute('aria-invalid');setTSK(el.dataset.tsk,el.dataset.tsw2,{w:Math.round(v)})}else el.setAttribute('aria-invalid','true')});
document.addEventListener('change',e=>{const el=e.target;if(!el.dataset)return;
  if(el.dataset.tsw2){const k=el.dataset.tsk,v=Math.max(TS_MIN,Math.min(TS_MAX,Math.round(+el.value||tsCfg(k)[el.dataset.tsw2].w)));el.value=v;el.removeAttribute('aria-invalid');setTSK(k,el.dataset.tsw2,{w:v});return}
  if(el.dataset.tsr2){setTSK(el.dataset.tsk,el.dataset.tsr2,{wrap:el.checked})}});
document.addEventListener('mousedown',e=>{['pj','tk'].forEach(k=>{const m=document.getElementById(k+'-tset');if(m&&!m.hidden&&!m.contains(e.target)&&!e.target.closest('#'+k+'-tset-btn'))closeTSK(k)})},true);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;for(const k of ['pj','tk']){const m=document.getElementById(k+'-tset');if(m&&!m.hidden){e.preventDefault();e.stopImmediatePropagation();closeTSK(k,true);return}}},true);
/* the toolbar block on the right: Table settings above the counter */
function tableMeta(key,count,show){return `<div class="tmeta">${show?`<button class="btn sm ghost" id="${key}-tset-btn" data-act="${key}-tset" aria-haspopup="dialog" aria-expanded="false" aria-controls="${key}-tset">⚙ Table settings</button>`:''}<span class="muted tcount">${count}</span></div>`}
/* wrapping task names: a text area that grows with its content (Enter saves, it never adds a line break) */
function tkGrow(el){el.style.height='auto';el.style.height=el.scrollHeight+'px'}
document.addEventListener('input',e=>{if(e.target.classList&&e.target.classList.contains('tnm-wrap'))tkGrow(e.target)});
document.addEventListener('keydown',e=>{const el=e.target;if(e.key==='Enter'&&el.classList&&el.classList.contains('tnm-wrap')){e.preventDefault();el.value=el.value.replace(/\s*\n\s*/g,' ');el.dispatchEvent(new Event('change',{bubbles:true}))}});
function tkGrowAll(){document.querySelectorAll('textarea.tnm-wrap').forEach(tkGrow)}

/* ======================= Workflow v2: company standard by phase + specialty, explicit import per project =======================
   S.workflow / S.workflowDraft = {version, appliedAt, demo, schema:2, steps:[step]}
   step  = {id (stable), phaseId, serviceId (specialty, from S.services; null = to classify), cat:'input'|'action'|'output', name, desc, deps:[stepId any phase/specialty], order, retired}
   project.wfScope  = {[phaseId]:{specs:[serviceId|'_none'], importedAt, v}}   which specialties we do internally in each configured phase
   project.wfDecide = {[stepId]:'internal'|'external'}                         decisions for requirements of phases not configured
   task.wfStepId + task.wfExecutionMode ('internal' | 'externalInput')         one record per project + step (shared by every consumer)
   task.wfConsultant, task.wfOutOfScope (history), task.wfReview + task.wfModeLog (change of source to review)
   deliverable.reqTaskIds = workflow tasks (internal or external inputs) a delivery needs */
const WF_COLS=[['input','Inputs'],['action','Actions'],['output','Outputs']];
const WF_CAT={input:'Input',action:'Action',output:'Output'};
const WF_SPEC_NAMES=['Electrical','Mechanical','Hydraulics','Fire','Coordination'];
/* activity type = shape and behaviour, independent of the category (where it belongs: Input / Action / Output) */
const WF_TYPES=[['normal','Standard'],['info','Information'],['document','Document'],['decision','Decision'],['qa','QA / Approval']];
const WF_TYPE=Object.fromEntries(WF_TYPES);
const wfType=s=>s&&WF_TYPE[s.type]?s.type:'normal';
const wfIsDec=s=>{const t=wfType(s);return t==='decision'||t==='qa'};
const WF_BR=[['yes','Yes'],['no','No']];   // stable branch ids; labels are display only
const WF_EMPTY={version:0,appliedAt:null,demo:false,schema:2,steps:[]};
const wfStd=()=>S.workflow||WF_EMPTY;
const wfEdit=()=>S.workflowDraft||wfStd();
const wfClone=x=>JSON.parse(JSON.stringify(x));
function wfDraft(){if(!S.workflowDraft)S.workflowDraft=wfClone(wfStd());return S.workflowDraft}
function wfDirty(){const d=S.workflowDraft,s=wfStd();return !!d&&(JSON.stringify(d.steps)!==JSON.stringify(s.steps)||JSON.stringify(d.layout||{})!==JSON.stringify(s.layout||{}))}
function wfStep(id,std){return (std||wfStd()).steps.find(s=>s.id===id)||null}
const wfSpecOf=s=>s&&s.serviceId||'_none';
function wfSpecName(id){return id==='_none'?'To classify':(service(id)?.name||'Unknown')}
/* specialties: the five workflow flows first, then any other discipline of the catalogue */
function wfSpecs(std){const all=S.services.map(s=>s.id),byN=n=>(S.services.find(s=>s.name.toLowerCase()===n.toLowerCase())||{}).id,co=byN('Coordination'),k=WF_SPEC_NAMES.filter(n=>n!=='Coordination').map(byN).filter(Boolean);
  /* Electrical, Mechanical, Hydraulics, Fire, any other specialty (in its order), and Coordination last: it involves all of them */
  const out=[...k,...all.filter(id=>!k.includes(id)&&id!==co),...(co?[co]:[])];if((std||wfEdit()).steps.some(s=>!s.retired&&!s.serviceId))out.push('_none');return out}
function wfPhaseSteps(std,phaseId,retired){return std.steps.filter(s=>s.phaseId===phaseId&&!!s.retired===!!retired).sort((a,b)=>WF_COLS.findIndex(c=>c[0]===a.cat)-WF_COLS.findIndex(c=>c[0]===b.cat)||a.order-b.order)}
function wfColSteps(std,phaseId,cat,specs){return std.steps.filter(s=>s.phaseId===phaseId&&!s.retired&&s.cat===cat&&(!specs||specs.includes(wfSpecOf(s)))).sort((a,b)=>a.order-b.order)}
function wfReaches(std,from,target,seen=new Set()){if(from===target)return true;if(seen.has(from))return false;seen.add(from);const s=wfStep(from,std);return !!s&&s.deps.some(d=>wfReaches(std,d,target,seen))}
function wfCycle(std,stepId,depId){return stepId===depId||wfReqReaches(std,depId,stepId)}
/* three kinds of connection:
   - normal dependency (deps): a requirement to run an activity; never circular;
   - conditional transition (Decision / QA outlet to an activity AFTER it): runs after that answer;
   - review return (a No outlet to earlier work, or a "return" link from rework back to earlier work): the work is
     repeated. Returns never count as requirements, so a loop never blocks the initial work. */
function wfIsBack(std,decId,tid){return wfReaches(std,decId,tid)}   // the decision already needs that activity: going there is a return
function wfReqPreds(std,s){const out=new Set(s.deps);(std||wfStd()).steps.forEach(d=>{if(d.retired||!wfIsDec(d)||!d.branches)return;['yes','no'].forEach(b=>{if(d.branches[b]===s.id&&!wfIsBack(std,d.id,s.id))out.add(d.id)})});return [...out]}
function wfReqReaches(std,from,target,seen=new Set()){if(from===target)return true;if(seen.has(from))return false;seen.add(from);const s=wfStep(from,std);return !!s&&wfReqPreds(std,s).some(d=>wfReqReaches(std,d,target,seen))}


/* ===== app/26-workflow-model.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- normalisation (load / import / migration) ---------- */
function wfNormStd(w,phaseIds,svIds){
  if(!w||typeof w!=='object'||!Array.isArray(w.steps))return null;
  const ids=new Set(),steps=[];
  w.steps.forEach((s,i)=>{if(!s||!s.id||ids.has(s.id)||!phaseIds.has(s.phaseId))return;ids.add(s.id);
    steps.push({id:String(s.id),phaseId:s.phaseId,serviceId:svIds.has(s.serviceId)?s.serviceId:null,cat:WF_CAT[s.cat]?s.cat:'action',name:String(s.name||'Untitled step').slice(0,160),desc:String(s.desc||''),deps:Array.isArray(s.deps)?s.deps.map(String):[],order:typeof s.order==='number'?s.order:i,retired:!!s.retired,createdAt:s.createdAt||null,roleIds:[...new Set(arr(s.roleIds).map(String))],
      ret:[...new Set(arr(s.ret).map(String))],type:WF_TYPE[s.type]?s.type:'normal',question:String(s.question||'').slice(0,300),branches:s.branches&&typeof s.branches==='object'?{yes:s.branches.yes?String(s.branches.yes):null,no:s.branches.no?String(s.branches.no):null}:{yes:null,no:null}})});
  const byId=new Map(steps.map(s=>[s.id,s]));
  /* links across phases and specialties are kept; only self links, duplicates, missing or retired steps go */
  steps.forEach(s=>{s.deps=[...new Set(s.deps)].filter(d=>d!==s.id&&byId.has(d)&&!byId.get(d).retired)});
  const legacy=(parseInt(w.schema)||0)<3;
  const std={version:Math.max(0,parseInt(w.version)||0),appliedAt:w.appliedAt||null,demo:!!w.demo,schema:3,demoV2:!!w.demoV2,steps,layout:wfLayoutsNorm(w.layout)};
  steps.forEach(s=>{s.deps=s.deps.filter(d=>!wfReaches({steps},d,s.id))}); // break any loop in a hand-edited backup
  wfBranchNorm(steps,legacy);
  return std;
}
function normWF(o,d){
  /* the five workflow specialties come from the disciplines catalogue; add the missing ones once (no duplicates by name) */
  WF_SPEC_NAMES.forEach(n=>{if(!o.services.some(s=>s.name.trim().toLowerCase()===n.toLowerCase())){let id='sv-'+n.toLowerCase();if(o.services.some(s=>s.id===id))id=uid('sv');o.services.push({id,name:n})}});
  const phs=new Set(o.phases.map(p=>p.id)),svs=new Set(o.services.map(s=>s.id));
  o.workflow=wfNormStd(d.workflow,phs,svs);o.workflowDraft=o.workflow?wfNormStd(d.workflowDraft,phs,svs):null;
  const tasksBy=new Map(o.tasks.map(t=>[t.id,t]));
  const seen=new Set();
  o.tasks.forEach(t=>{t.wfStepId=t.wfStepId?String(t.wfStepId):null;if(!t.wfStepId){delete t.wfExecutionMode;return}
    const k=t.projectId+'|'+t.wfStepId;if(seen.has(k)){t.wfStepId=null;delete t.wfExecutionMode;return}seen.add(k);
    t.wfExecutionMode=t.wfExecutionMode==='externalInput'?'externalInput':'internal';   // tasks generated before v2 are previously imported internal activities
    t.wfConsultant=String(t.wfConsultant||'');t.wfOutOfScope=!!t.wfOutOfScope;t.wfReview=!!t.wfReview;t.wfModeLog=arr(t.wfModeLog).filter(x=>x&&x.to);
    /* answer of a Decision / QA in this project (Pending = null) and its history */
    t.wfAnswer=t.wfAnswer==='yes'||t.wfAnswer==='no'?t.wfAnswer:null;t.wfAnswerLog=arr(t.wfAnswerLog).filter(x=>x&&x.at);
    /* review rounds: one task per activity; earlier completions and rounds are kept here */
    t.wfRound=Math.max(1,parseInt(t.wfRound)||1);t.wfAttempts=arr(t.wfAttempts).filter(x=>x&&x.at);t.wfRetFor=t.wfRetFor||null});
  o.deliverables.forEach(x=>{x.reqTaskIds=[...new Set(arr(x.reqTaskIds))].filter(id=>{const t=tasksBy.get(id);return t&&t.projectId===x.projectId})});
  const steps=new Map(((o.workflow||{}).steps||[]).map(s=>[s.id,s]));
  o.projects.forEach(p=>{p.wfVersion=parseInt(p.wfVersion)||0;
    const sc={};if(p.wfScope&&typeof p.wfScope==='object')Object.entries(p.wfScope).forEach(([ph,v])=>{if(phs.has(ph)&&v&&Array.isArray(v.specs))sc[ph]={specs:[...new Set(v.specs.filter(x=>x==='_none'||svs.has(x)))],importedAt:v.importedAt||null,v:parseInt(v.v)||0,migrated:!!v.migrated}});
    /* migration: phases whose tasks were generated automatically count as imported, with the specialties of those steps */
    o.tasks.filter(t=>t.projectId===p.id&&t.wfStepId&&t.wfExecutionMode==='internal'&&steps.has(t.wfStepId)).forEach(t=>{const s=steps.get(t.wfStepId);
      if(!sc[s.phaseId]||sc[s.phaseId].migrated){sc[s.phaseId]=sc[s.phaseId]||{specs:[],importedAt:null,v:p.wfVersion,migrated:true};const sp=s.serviceId||'_none';if(!sc[s.phaseId].specs.includes(sp))sc[s.phaseId].specs.push(sp)}});
    p.wfScope=sc;
    const dc={};if(p.wfDecide&&typeof p.wfDecide==='object')Object.entries(p.wfDecide).forEach(([k,v])=>{if(v==='internal'||v==='external')dc[k]=v});p.wfDecide=dc;
    p.wfLayout=wfLayoutsNorm(p.wfLayout);   // visual adjustments of this project (never change the standard)
    const pes=new Set(o.people.map(x=>x.id)),rm={};if(p.wfRoleMap&&typeof p.wfRoleMap==='object')Object.entries(p.wfRoleMap).forEach(([k,v])=>{if(/^[^|]+\|[^|]+$/.test(k)&&pes.has(v))rm[k]=v});p.wfRoleMap=rm});
}

/* Decision / QA outlets: { yes: stepId | null, no: stepId | null } (stable ids; labels are display only), and review
   returns: ret = [stepId] (after this rework, the earlier activity is done again). Outlets are NOT dependencies: the
   target's "Depends on" keeps only its real requirements. Data from 1.6 (schema < 3) mirrored each outlet in the target's
   deps; that copy is removed once, the outlet stays. Nothing valid is dropped: loops through a decision are kept. */
function wfBranchNorm(steps,legacy){const by=new Map(steps.map(s=>[s.id,s]));
  steps.forEach(s=>{const b=s.branches||{},out={yes:null,no:null};
    if(wfIsDec(s))WF_BR.forEach(([k])=>{const t=b[k]&&by.get(b[k]);if(!t||t.id===s.id||t.retired)return;if(k==='no'&&out.yes===t.id)return;out[k]=t.id;
      if(legacy)t.deps=t.deps.filter(x=>x!==s.id)});
    s.branches=out;s.ret=(s.ret||[]).filter(id=>{const t=by.get(id);return t&&t.id!==s.id&&!t.retired})})}
/* conditional transitions that lead FORWARD to a step: [{d: decision step, b: 'yes'|'no'}] (returns excluded) */
function wfCondIn(stepId,std){std=std||wfStd();return std.steps.filter(d=>!d.retired&&wfIsDec(d)&&d.branches&&(d.branches.yes===stepId||d.branches.no===stepId)).map(d=>({d,b:d.branches.yes===stepId?'yes':'no'})).filter(x=>!wfIsBack(std,x.d.id,stepId))}
/* every conditional / return link INTO a step, for drawing: [{from, b: 'yes'|'no'|'ret', back}] */
function wfLinksIn(stepId,std){std=std||wfStd();const out=[];
  std.steps.forEach(d=>{if(d.retired)return;if(wfIsDec(d)&&d.branches)WF_BR.forEach(([b])=>{if(d.branches[b]===stepId)out.push({from:d.id,b,back:wfIsBack(std,d.id,stepId)})});
    if((d.ret||[]).includes(stepId))out.push({from:d.id,b:'ret',back:true})});return out}
/* does an answer lead back into a new review round (its outlet goes back, or its path reaches a review return to work
   before the decision)? Then the decision is asked again and the other outlet is still pending, not discarded. */
function wfBranchLoops(std,d,b){std=std||wfStd();const t=d&&d.branches&&d.branches[b];if(!t)return false;if(wfIsBack(std,d.id,t))return true;
  return std.steps.some(r=>!r.retired&&(r.ret||[]).length&&(r.id===t||wfReqReaches(std,r.id,t))&&r.ret.some(x=>x===d.id||wfReqReaches(std,d.id,x)))}
/* the work repeated by a return to `target` decided at `point` (a QA / Decision, or the rework that returns):
   what needs `target` and is needed by `point` — never earlier work, other branches or unrelated activities */
function wfLoopScope(std,target,point,inclPoint){std=std||wfStd();return std.steps.filter(x=>!x.retired&&(x.id===target||wfReqReaches(std,x.id,target))&&((inclPoint&&x.id===point)||(x.id!==point&&wfReqReaches(std,point,x.id)))).map(x=>x.id)}
const wfBranchOf=(d,stepId)=>d&&d.branches?(d.branches.yes===stepId?'yes':d.branches.no===stepId?'no':null):null;

/* ---------- refresh (never creates anything): definitions of the standard flow into the existing records ---------- */
function wfTaskName(s,mode){return mode==='externalInput'?'External input: '+s.name:s.name}
function wfSyncProject(p){
  const std=S.workflow;if(!std||!p)return {added:0,updated:0};const now=new Date().toISOString();let updated=0;
  S.tasks.forEach(t=>{if(t.projectId!==p.id||!t.wfStepId)return;const s=wfStep(t.wfStepId);if(!s||s.retired)return;
    const nm=wfTaskName(s,t.wfExecutionMode);if(t.name!==nm){t.name=nm;t.updatedAt=now;updated++}});
  return {added:0,updated};
}
function wfApply(){
  const dr=wfDraft(),ids=new Map(dr.steps.map(s=>[s.id,s]));
  dr.steps.forEach(s=>{s.deps=[...new Set(s.deps)].filter(d=>d!==s.id&&ids.has(d)&&!ids.get(d).retired)});
  for(const s of dr.steps)for(const d of wfReqPreds(dr,s))if(wfReqReaches(dr,d,s.id)){toast(`“${s.name}” is part of a circular requirement. Remove one “Depends on” link first (loops through a Decision / QA or a review return are fine).`,'err');return}
  const std={...wfClone(dr),version:(wfStd().version||0)+1,appliedAt:new Date().toISOString(),schema:3};
  S.workflow=std;S.workflowDraft=null;let u=0,n=0;
  S.projects.filter(p=>!p.archived).forEach(p=>{u+=wfSyncProject(p).updated;if(Object.keys(p.wfScope||{}).length&&wfChanges(p).total)n++});
  save();render();toast(`Standard v${std.version} published. No activities were imported${u?`; ${plural(u,'existing task')} renamed`:''}.${n?` ${plural(n,'project')} can review and import the changes from their Workflow tab.`:''}`);
}

/* ---------- import plan: what a selection of phases + internal specialties means for a project ---------- */
function wfPlan(p,sel,dec){
  const act=wfStd().steps.filter(s=>!s.retired),by=new Map(act.map(s=>[s.id,s]));
  const scope=wfClone(p.wfScope||{});Object.entries(sel||{}).forEach(([ph,specs])=>{scope[ph]={...(scope[ph]||{}),specs:[...specs]}});
  const decide={...(p.wfDecide||{})};Object.entries(dec||{}).forEach(([k,v])=>{if(v==='internal'||v==='external')decide[k]=v;else delete decide[k]});
  const mode=s=>scope[s.phaseId]?(scope[s.phaseId].specs.includes(wfSpecOf(s))?'internal':'external'):(decide[s.id]||'unresolved');
  const internal=new Set(act.filter(s=>mode(s)==='internal').map(s=>s.id));
  const ext=new Map(),unres=new Map(),add=(m,k,c)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(c)};
  internal.forEach(id=>by.get(id).deps.forEach(d=>{const ds=by.get(d);if(!ds||internal.has(d))return;add(mode(ds)==='unresolved'?unres:ext,d,id)}));
  const tk=new Map(S.tasks.filter(t=>t.projectId===p.id&&t.wfStepId).map(t=>[t.wfStepId,t]));
  const R={scope,decide,newInt:[],keepInt:[],backInt:[],toInt:[],newExt:[],keepExt:[],toExt:[],leaving:[],unres:[...unres].map(([id,c])=>({s:by.get(id),consumers:c.map(x=>by.get(x))}))};
  internal.forEach(id=>{const t=tk.get(id),s=by.get(id);if(!t)R.newInt.push(s);else if(t.wfExecutionMode==='externalInput')R.toInt.push({s,t});else if(t.wfOutOfScope)R.backInt.push({s,t});else R.keepInt.push({s,t})});
  ext.forEach((c,id)=>{const t=tk.get(id),s=by.get(id),consumers=c.map(x=>by.get(x));if(!t)R.newExt.push({s,consumers});else if(t.wfExecutionMode==='internal')R.toExt.push({s,t,consumers});else R.keepExt.push({s,t,consumers})});
  tk.forEach((t,id)=>{const s=by.get(id);if(!s||t.wfExecutionMode!=='internal'||t.wfOutOfScope||internal.has(id)||ext.has(id))return;R.leaving.push({s,t})});
  R.total=R.newInt.length+R.newExt.length+R.toInt.length+R.toExt.length+R.backInt.length+R.leaving.length;
  return R;
}
/* changes the published standard brings to a project's current scope (nothing is created until it is imported) */
function wfChanges(p){const R=wfPlan(p,{},{});return {...R,total:R.newInt.length+R.newExt.length+R.toInt.length+R.toExt.length+R.backInt.length+R.leaving.length}}
function wfApplyPlan(p,R,selPhases){
  const now=new Date().toISOString(),log=(t,from,to)=>{t.wfModeLog=[...(t.wfModeLog||[]),{at:now,from,to}];t.wfReview=true};
  const phaseFor=(s,consumers)=>ppFor(p.id,s.phaseId)?s.phaseId:((consumers||[]).map(c=>c.phaseId).find(ph=>ppFor(p.id,ph))||null);
  const mk=(s,mode,consumers)=>{const t=newTask({projectId:p.id,name:wfTaskName(s,mode),phaseId:phaseFor(s,consumers),status:'To Do',priority:'Normal',source:'Planned'});
    t.assignedToId=null;t.due=null;t.wfStepId=s.id;t.wfExecutionMode=mode;t.wfConsultant='';t.wfOutOfScope=false;t.wfReview=false;t.wfModeLog=[];t.wfAnswer=null;t.wfAnswerLog=[];t.wfRound=1;t.wfAttempts=[];S.tasks.push(t);return t};
  R.newInt.forEach(s=>mk(s,'internal'));
  R.newExt.forEach(x=>mk(x.s,'externalInput',x.consumers));
  R.toInt.forEach(({s,t})=>{log(t,'externalInput','internal');t.wfExecutionMode='internal';t.wfOutOfScope=false;t.name=wfTaskName(s,'internal');t.updatedAt=now});
  R.toExt.forEach(({s,t})=>{log(t,'internal','externalInput');t.wfExecutionMode='externalInput';t.wfOutOfScope=false;t.name=wfTaskName(s,'externalInput');t.updatedAt=now});
  R.backInt.forEach(({t})=>{t.wfOutOfScope=false;t.updatedAt=now});
  R.leaving.forEach(({t})=>{t.wfOutOfScope=true;t.updatedAt=now});
  const v=wfStd().version;p.wfScope=R.scope;(selPhases||[]).forEach(ph=>{if(p.wfScope[ph])p.wfScope[ph]={...p.wfScope[ph],importedAt:now,v,migrated:false}});
  p.wfDecide=R.decide;p.wfVersion=v;
}

/* ---------- execution helpers (always read from the real tasks) ---------- */
function wfTask(pid,stepId){return S.tasks.find(t=>t.projectId===pid&&t.wfStepId===stepId)||null}
const wfIsInt=t=>t&&t.wfExecutionMode!=='externalInput';
const wfLive=t=>{const s=t&&wfStep(t.wfStepId);return !!s&&!s.retired&&!t.wfOutOfScope};
function wfModeFor(p,s){const sc=(p.wfScope||{})[s.phaseId];return sc?(sc.specs.includes(wfSpecOf(s))?'internal':'external'):((p.wfDecide||{})[s.id]||'unresolved')}
/* state of one requirement of a project activity */
function wfDepState(pid,ds){
  const t=wfTask(pid,ds.id),p=project(pid);
  if(t)return {s:ds,t,kind:wfIsInt(t)?'internal':'external',ok:t.status==='Done'};
  const m=wfModeFor(p,ds);return {s:ds,t:null,kind:m==='internal'?'notImported':m==='external'?'externalMissing':'unresolved',ok:false};
}
/* paths of a project after its answers: a step is OFF the chosen path when every conditional link that leads to it was
   answered the other way (or comes from a step that is off the path), or when everything it depends on is off the path.
   Off-path steps never block, are not counted as pending work and are not marked done; their data is kept. */
function wfOffPath(pid,stepId,memo){memo=memo||{};if(stepId in memo)return memo[stepId];memo[stepId]=false;
  const s=wfStep(stepId);if(!s||s.retired)return false;const cin=wfCondIn(stepId);let off=false;
  if(cin.length)off=cin.every(({d,b})=>{if(wfOffPath(pid,d.id,memo))return true;const a=wfAnswer(pid,d.id);return !!a&&a!==b&&!wfBranchLoops(null,d,a)});
  else{const ds=s.deps.map(d=>wfStep(d)).filter(x=>x&&!x.retired);off=ds.length>0&&ds.every(x=>wfOffPath(pid,x.id,memo))}
  return memo[stepId]=off}
function wfAnswer(pid,stepId){const t=wfTask(pid,stepId);return t?t.wfAnswer||null:null}
const wfOffTask=(t,memo)=>!!(t&&t.wfStepId&&wfOffPath(t.projectId,t.wfStepId,memo));
function wfAvail(t){
  const s=t&&t.wfStepId&&wfStep(t.wfStepId);if(!s)return null;const memo={};
  if(wfOffTask(t,memo))return {k:'skip',label:'Not on the chosen path',miss:[]};
  if(!wfIsInt(t))return t.status==='Done'?{k:'received',label:'Received & validated',miss:[]}:{k:'awaiting',label:t.status==='To Do'?'Not requested yet':'Awaiting external input',miss:[]};
  /* requirements: what is off the path does not count; a conditional link is met by the answer that leads here */
  const miss=s.retired?[]:[...s.deps.map(d=>wfStep(d)).filter(x=>x&&!x.retired&&!wfOffPath(t.projectId,x.id,memo)).map(x=>wfDepState(t.projectId,x)),
    ...wfCondIn(s.id).filter(({d})=>!wfOffPath(t.projectId,d.id,memo)).map(({d,b})=>wfAnswer(t.projectId,d.id)===b?{s:d,ok:true}:{s:d,t:wfTask(t.projectId,d.id),kind:'decision',ok:false})].filter(x=>!x.ok);
  if(t.status==='Done')return {k:'done',label:'Completed',miss,warn:miss.length?`Completed while requirements are pending: ${wfMissText(miss)}`:''};
  if(t.status!=='To Do')return {k:'doing',label:'In progress',miss,warn:miss.length?`Started before ${miss.map(x=>x.s.name).join(', ')}`:''};
  return miss.length?{k:'blocked',label:'Waiting for requirements',miss}:{k:'ready',label:'Available to start',miss};
}
const WF_MISS={decision:'answer pending',internal:'internal, not done',external:'external input not received',notImported:'internal requirement not imported',externalMissing:'external input not set up',unresolved:'source pending resolution'};
function wfMissText(m){return m.map(x=>`${x.s.name} (${WF_MISS[x.kind]})`).join(', ')}
function wfAvailChip(a){if(!a)return '';const ic={done:'✓',doing:'◐',ready:'▶',blocked:'⏸',received:'✓',awaiting:'⇢',skip:'⤳'}[a.k];
  return `<span class="wfa wfa-${a.k}" title="${esc(a.k==='blocked'?'Waiting for '+wfMissText(a.miss):a.warn||a.label)}">${ic} ${a.label}</span>`}
function wfReqOf(t){return S.deliverables.filter(d=>(d.reqTaskIds||[]).includes(t.id))}
function wfReqMet(d){const memo={},all=(d.reqTaskIds||[]).map(id=>S.tasks.find(t=>t.id===id)).filter(Boolean),ts=all.filter(t=>!wfOffTask(t,memo));return {done:ts.filter(t=>t.status==='Done').length,total:ts.length,ts,off:all.length-ts.length}}
function wfBar(done,total){const pc=total?Math.round(done/total*100):0;return `<span class="wfbar" role="img" aria-label="${done} of ${total} done"><i style="width:${pc}%"></i></span>`}
function wfConsumers(t){const s=wfStep(t.wfStepId);if(!s)return [];return S.tasks.filter(x=>x.projectId===t.projectId&&x.wfStepId&&wfIsInt(x)&&wfLive(x)&&(wfStep(x.wfStepId)?.deps||[]).includes(s.id))}
/* internal production of a phase (external consultants' design is never counted as ours) */
function wfIntTasks(pid,ph,specs){return S.tasks.filter(t=>t.projectId===pid&&t.wfStepId&&wfIsInt(t)&&wfLive(t)&&wfStep(t.wfStepId).phaseId===ph&&(!specs||specs.includes(wfSpecOf(wfStep(t.wfStepId)))))}
function wfExtTasks(pid,ph){const ints=wfIntTasks(pid,ph),need=new Set(ints.flatMap(t=>wfStep(t.wfStepId).deps));return S.tasks.filter(t=>t.projectId===pid&&t.wfStepId&&!wfIsInt(t)&&need.has(t.wfStepId))}
function wfProgress(pid,ph,specs){const memo={},ts=wfIntTasks(pid,ph,specs).filter(t=>!wfOffTask(t,memo));return {done:ts.filter(t=>t.status==='Done').length,total:ts.length}}
function wfStdPhases(pid){const used=new Set(wfStd().steps.filter(s=>!s.retired).map(s=>s.phaseId));return ppOf(pid).filter(pp=>pp.status!=='Not applicable'&&used.has(pp.phaseId)).map(pp=>pp.phaseId)}
function wfProjPhases(pid){const p=project(pid);return wfStdPhases(pid).filter(ph=>(p.wfScope||{})[ph])}


/* ===== app/26a-roles.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- roles: what kind of work a person does (assignment only — never access permissions) ----------
   S.roles = [{id, name, active, createdAt}]        global catalogue, editable in Settings → People
   person.roleIds = [roleId…]                         several roles per person; the specialty stays person.disciplineId
   step.roleIds = [roleId…]                           responsible role(s) expected by the company standard
   project.wfRoleMap = {"<specialtyId>|<roleId>": personId}   who fills that role in this project */
const DEF_ROLES=()=>[['ro-pm','Project Manager'],['ro-eng','Engineer'],['ro-seng','Senior Engineer'],['ro-bimc','BIM Coordinator'],['ro-bimm','BIM Modeler'],['ro-dft','Drafter'],['ro-qa','Reviewer / QA']].map(([id,name])=>({id,name,active:true,createdAt:null}));
function normRoles(o,d){
  const seen=new Set();
  /* a workspace stores the catalogue as records: an empty list only means it was never saved → defaults */
  o.roles=Array.isArray(d.roles)&&d.roles.length?d.roles.filter(r=>r&&r.id&&String(r.name||'').trim()&&!seen.has(r.id)&&seen.add(r.id)).map(r=>({id:String(r.id),name:String(r.name).trim().slice(0,60),active:r.active!==false,createdAt:r.createdAt||null})):DEF_ROLES();
  const ids=new Set(o.roles.map(r=>r.id));
  /* references to a deactivated role are kept (history); only unknown ids are dropped */
  o.people.forEach(pe=>{pe.roleIds=[...new Set(arr(pe.roleIds).map(String))].filter(id=>ids.has(id))});
}
const role=id=>S.roles.find(r=>r.id===id)||null;
const roleName=id=>(role(id)||{}).name||'Unknown role';
const activeRoles=()=>S.roles.filter(r=>r.active);
const rolesSorted=list=>[...list].sort((a,b)=>S.roles.findIndex(r=>r.id===a)-S.roles.findIndex(r=>r.id===b));
function roleChips(ids,cls){return rolesSorted(ids||[]).map(id=>`<span class="chip rolec${role(id)&&!role(id).active?' inact':''}${cls?' '+cls:''}" title="${role(id)&&!role(id).active?'Inactive role':'Role'}">${esc(roleName(id))}</span>`).join(' ')}
/* a checkbox list as a compact drop-down (people table, workflow step) */
function rolePicker(attr,owner,sel,label){
  const set=new Set(sel||[]),list=S.roles.filter(r=>r.active||set.has(r.id));
  return `<details class="rolepick"><summary aria-label="${esc(label)}">${set.size?roleChips([...set]):'<span class="muted">No role</span>'}</summary><div class="rolepick-m" role="group" aria-label="${esc(label)}">${list.map(r=>`<label class="chk"><input type="checkbox" ${attr}="${owner}" value="${r.id}"${set.has(r.id)?' checked':''}><span>${esc(r.name)}${r.active?'':' <small class="muted">(inactive)</small>'}</span></label>`).join('')||'<span class="muted">No roles in the catalogue.</span>'}</div></details>`;
}

/* ---------- Settings → People: roles catalogue ---------- */
function settingsRoles(){
  const used=id=>S.people.filter(pe=>(pe.roleIds||[]).includes(id)).length,inStd=id=>wfEdit().steps.filter(s=>!s.retired&&(s.roleIds||[]).includes(id)).length;
  return `<section class="panelbox"><h2>Roles</h2><p class="note" style="margin:0 0 8px">Roles describe the kind of work a person does (for example Electrical + Engineer). The Company workflow uses them to propose responsibles; the person is chosen in each project. They are not access permissions. A deactivated role keeps its references and history but can’t be chosen for new assignments.</p>
    <div class="twrap"><table class="tbl edit roles"><thead><tr><th>Role</th><th>Active</th><th>Used by</th></tr></thead><tbody>${S.roles.map(r=>`<tr class="${r.active?'':'inact'}"><td style="min-width:200px"><input id="ro-${r.id}" data-role="${r.id}" data-f="name" value="${esc(r.name)}" maxlength="60" aria-label="Role name"></td>
      <td><label class="chk"><input type="checkbox" id="ro-${r.id}-a" data-role="${r.id}" data-f="active"${r.active?' checked':''}> ${r.active?'Active':'Inactive'}</label></td>
      <td class="meta">${[used(r.id)&&plural(used(r.id),'person','people'),inStd(r.id)&&plural(inStd(r.id),'workflow step')].filter(Boolean).join(' · ')||'—'}</td></tr>`).join('')}</tbody></table></div>
    <form class="addrow" data-form="role-add"><input class="in" name="name" id="ro-new" placeholder="New role, e.g. Graduate Engineer" maxlength="60" aria-label="New role"><button class="btn">Add role</button></form></section>`;
}
document.addEventListener('change',e=>{const el=e.target;if(!el.dataset)return;
  if(el.dataset.role){const r=role(el.dataset.role);if(!r)return;
    if(el.dataset.f==='name'){const v=el.value.trim().slice(0,60);if(!v){fieldError(el,'A role needs a name.');el.value=r.name;return}
      if(S.roles.some(x=>x!==r&&x.name.toLowerCase()===v.toLowerCase())){fieldError(el,'That role already exists.');el.value=r.name;return}clearFieldError(el);if(v===r.name)return;r.name=v;save();render();return}
    if(el.dataset.f==='active'){r.active=el.checked;save();render();toast(r.active?`“${r.name}” is active again`:`“${r.name}” deactivated. People and workflow steps keep it; it can’t be chosen for new assignments.`);return}}
  if(el.dataset.perole){const pe=person(el.dataset.perole);if(!pe)return;const set=new Set(pe.roleIds||[]);el.checked?set.add(el.value):set.delete(el.value);pe.roleIds=rolesSorted([...set]);save();setSaveInd();
    /* update only this picker's summary: the page is not redrawn, so focus, the open list and other fields stay as they are */
    const d=el.closest('details.rolepick'),sm=d&&d.querySelector('summary');if(sm)sm.innerHTML=pe.roleIds.length?roleChips(pe.roleIds):'<span class="muted">No role</span>';
    document.querySelectorAll('table.roles tr').forEach(tr=>{const i=tr.querySelector('[data-role][data-f=name]');if(!i)return;const id=i.dataset.role,c=tr.querySelector('td.meta');if(c){const u=S.people.filter(x=>(x.roleIds||[]).includes(id)).length,w=wfEdit().steps.filter(x=>!x.retired&&(x.roleIds||[]).includes(id)).length;c.textContent=[u&&plural(u,'person','people'),w&&plural(w,'workflow step')].filter(Boolean).join(' · ')||'—'}});return}
  if(el.dataset.wfrole){const dr=wfDraft(),s=wfStep(el.dataset.wfrole,dr);if(!s)return;const set=new Set(s.roleIds||[]);el.checked?set.add(el.value):set.delete(el.value);s.roleIds=rolesSorted([...set]);save(true);setSaveInd();render();
    const c=document.querySelector(`[data-wfrole="${s.id}"][value="${el.value}"]`);if(c){c.closest('details').open=true;c.focus({preventScroll:true})}return}
  if(el.dataset.wfmap){const p=project(el.dataset.pid);if(!p)return;p.wfRoleMap={...(p.wfRoleMap||{})};if(el.value)p.wfRoleMap[el.dataset.wfmap]=el.value;else delete p.wfRoleMap[el.dataset.wfmap];p.updatedAt=new Date().toISOString();save();render();
    const c=document.querySelector(`[data-wfmap="${el.dataset.wfmap}"]`);if(c){const d=c.closest('details');if(d)d.open=true;c.focus({preventScroll:true})}return}
},true);
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.form!=='role-add')return;e.preventDefault();e.stopImmediatePropagation();
  const v=f.elements.name.value.trim().slice(0,60);if(!v){fieldError(f.elements.name,'Type a name first.');return}
  if(S.roles.some(r=>r.name.toLowerCase()===v.toLowerCase())){fieldError(f.elements.name,'That role already exists.');return}
  S.roles.push({id:uid('ro'),name:v,active:true,createdAt:new Date().toISOString()});ui.focusAfter='ro-new';save();render();toast(`Role “${v}” added`)},true);

/* ---------- who should do a workflow activity in a project ----------
   1. the project's mapping for (specialty, role), in the order of the step's roles;
   2. otherwise active people of that specialty with one of the roles: one → proposed, several → choose, none → unassigned + reason.
   External inputs are never proposed: their design belongs to a consultant (the follow-up person is chosen by hand). */
function wfPropose(p,s,mode){
  const roles=(s.roleIds||[]).filter(id=>role(id)),spec=s.serviceId,specN=spec?wfSpecName(spec):'this specialty';
  const people=S.people.filter(pe=>pe.active!==false);
  if(mode==='externalInput')return {pid:null,cands:[],via:'external',reason:'External input: designed by a consultant; choose the internal follow-up by hand'};
  if(!roles.length)return {pid:null,cands:[],via:'norole',reason:'No responsible role in the standard'};
  const map=p.wfRoleMap||{};
  for(const r of roles){const id=map[(spec||'_none')+'|'+r],pe=id&&person(id);if(pe&&pe.active!==false)return {pid:pe.id,cands:[pe],via:'map',role:r,reason:`Project mapping: ${specN} / ${roleName(r)}`}}
  const act=roles.filter(r=>role(r).active),cands=people.filter(pe=>pe.disciplineId===spec&&(pe.roleIds||[]).some(r=>act.includes(r)));
  const rl=act.map(roleName).join(' or ')||roles.map(roleName).join(' or ');
  if(cands.length===1)return {pid:cands[0].id,cands,via:'unique',reason:`Only active ${specN} person with role ${rl}`};
  if(cands.length>1)return {pid:null,cands,via:'choose',reason:`${cands.length} active ${specN} people with role ${rl}: choose one`};
  return {pid:null,cands:[],via:'none',reason:!act.length?`The role${roles.length>1?'s':''} ${roles.map(roleName).join(', ')} ${roles.length>1?'are':'is'} inactive`:`No active ${specN} person with role ${rl}`};
}
/* person selector for a proposal: matching people first, then everyone else (explicit manual choice) */
function wfProposeSelect(attr,key,pr,cur){
  const others=S.people.filter(pe=>pe.active!==false&&!pr.cands.includes(pe)).sort((a,b)=>a.name.localeCompare(b.name));
  const o=pe=>`<option value="${pe.id}"${cur===pe.id?' selected':''}>${esc(pe.name)}</option>`;
  return `<select class="in sm wi-as" ${attr}="${key}" aria-label="Responsible">${`<option value=""${!cur?' selected':''}>${pr.via==='choose'?'Choose…':'Unassigned'}</option>`}${pr.cands.length?`<optgroup label="Matching specialty and role">${pr.cands.map(o).join('')}</optgroup>`:''}${others.length?`<optgroup label="Other people (manual)">${others.map(o).join('')}</optgroup>`:''}</select>`;
}
function wfProposeNote(pr,cur){
  const cls=pr.via==='map'||pr.via==='unique'?'ok':pr.via==='choose'?'warnt':'muted';
  const manual=cur&&cur!==pr.pid&&!(pr.via==='choose'&&pr.cands.some(c=>c.id===cur));
  return `<small class="${manual?'muted':cls} wi-why">${manual?'Manual choice':esc(pr.reason)}</small>`;
}
/* project mapping editor: specialty × role pairs the imported activities need */
function wfRoleMapHTML(p){
  const ts=S.tasks.filter(t=>t.projectId===p.id&&t.wfStepId&&wfIsInt(t)&&wfLive(t)),pairs=new Map();
  ts.forEach(t=>{const s=wfStep(t.wfStepId);(s.roleIds||[]).filter(r=>role(r)).forEach(r=>{const k=(s.serviceId||'_none')+'|'+r;if(!pairs.has(k))pairs.set(k,{spec:s.serviceId||'_none',r})})});
  const order=wfSpecs(),list=[...pairs.entries()].sort((a,b)=>order.indexOf(a[1].spec)-order.indexOf(b[1].spec)||S.roles.findIndex(r=>r.id===a[1].r)-S.roles.findIndex(r=>r.id===b[1].r));
  const map=p.wfRoleMap||{},open=ui.wfMapOpen===p.id;
  if(!list.length)return `<details class="wfmap"${open?' open':''} data-wfmapd="${p.id}"><summary><b>Responsibles by role</b> <span class="muted">— no imported activity has a responsible role yet (Settings → Company workflow → step → Responsible role(s))</span></summary></details>`;
  const set=list.filter(([k])=>map[k]).length;
  return `<details class="wfmap"${open?' open':''} data-wfmapd="${p.id}"><summary><b>Responsibles by role</b> <span class="muted">${set}/${list.length} mapped · used by Import activities and Assign by role</span></summary>
    <table class="tbl wfmap-t"><thead><tr><th>Specialty</th><th>Role</th><th>Person in this project</th><th>Candidates</th></tr></thead><tbody>${list.map(([k,x])=>{const c=S.people.filter(pe=>pe.active!==false&&pe.disciplineId===(x.spec==='_none'?null:x.spec)&&(pe.roleIds||[]).includes(x.r));
      return `<tr><td>${esc(wfSpecName(x.spec))}</td><td>${roleChips([x.r])}</td><td><select class="in sm" data-wfmap="${k}" data-pid="${p.id}" aria-label="${esc(wfSpecName(x.spec)+' / '+roleName(x.r))}"><option value="">By role (automatic)</option>${S.people.filter(pe=>pe.active!==false||map[k]===pe.id).sort((a,b)=>(c.includes(b)-c.includes(a))||a.name.localeCompare(b.name)).map(pe=>`<option value="${pe.id}"${map[k]===pe.id?' selected':''}>${esc(pe.name)}${c.includes(pe)?' ★':''}</option>`).join('')}</select></td><td class="muted">${c.length?c.map(pe=>esc(pe.name)).join(', '):'none'}</td></tr>`}).join('')}</tbody></table>
    <p class="hint" style="margin:6px 0 0">★ = active person of that specialty with that role. The mapping only proposes; existing assignments are never changed.</p></details>`;
}
document.addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.wfmapd){ui.wfMapOpen=d.open?d.dataset.wfmapd:null}},true);

/* ---------- Assign by role: fills only activities that are still unassigned, after a preview ---------- */
function openAssignByRole(pid){
  const p=project(pid);if(!p)return;
  const ts=S.tasks.filter(t=>t.projectId===pid&&t.wfStepId&&wfIsInt(t)&&wfLive(t)&&!t.assignedToId&&t.status!=='Done');
  ui.abr={pid,sel:{}};ts.forEach(t=>{const pr=wfPropose(p,wfStep(t.wfStepId),'internal');ui.abr.sel[t.id]=pr.pid||''});
  openModal(`<form data-form="wf-abr" id="abr"><div class="m-head"><div><div class="eyebrow"><span class="mono">${esc(p.code)}</span> · ${esc(p.name)}</div><h2>Assign by role</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div><div id="abr-body">${abrBody()}</div></form>`,{wide:true,focus:'#abr-body select'});
}
function abrBody(){
  const a=ui.abr,p=project(a.pid),ids=Object.keys(a.sel),ts=ids.map(id=>S.tasks.find(t=>t.id===id)).filter(Boolean);
  if(!ts.length)return `<p>Every imported internal activity that is not done already has a responsible. Nothing to assign.</p><div class="m-actions"><button type="button" class="btn primary" data-act="modal-close">Close</button></div>`;
  const n=ids.filter(id=>a.sel[id]).length;
  return `<p class="hint" style="margin-top:0">Only activities <b>without a responsible</b> are listed; assigned ones are never changed. Proposals use this project’s role mapping first, then active people of the activity’s specialty with one of its roles.</p>
    <table class="tbl wi-as-t"><thead><tr><th>Activity</th><th>Specialty</th><th>Role(s)</th><th>Responsible</th></tr></thead><tbody>${ts.map(t=>{const s=wfStep(t.wfStepId),pr=wfPropose(p,s,'internal');
      return `<tr><td><b>${esc(s.name)}</b> <small class="muted">${esc(phName(s.phaseId))}</small></td><td>${esc(wfSpecName(wfSpecOf(s)))}</td><td>${roleChips(s.roleIds)||'<span class="muted">—</span>'}</td><td>${wfProposeSelect('data-abr',t.id,pr,a.sel[t.id])} ${wfProposeNote(pr,a.sel[t.id])}</td></tr>`}).join('')}</tbody></table>
    <div class="m-actions"><span class="muted" style="margin-right:auto">${plural(n,'activity','activities')} will be assigned${ts.length-n?` · ${ts.length-n} stay unassigned`:''}</span><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary" id="abr-ok"${n?'':' disabled'}>Assign</button></div>`;
}
document.addEventListener('change',e=>{const el=e.target;if(!el.dataset||!el.dataset.abr||!ui.abr)return;ui.abr.sel[el.dataset.abr]=el.value;const b=document.getElementById('abr-body');if(b){const sc=b.scrollTop;b.innerHTML=abrBody();b.scrollTop=sc;const f=document.querySelector(`[data-abr="${el.dataset.abr}"]`);f&&f.focus({preventScroll:true})}},true);
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.form!=='wf-abr')return;e.preventDefault();e.stopImmediatePropagation();
  const a=ui.abr,now=new Date().toISOString();let n=0;
  Object.entries(a.sel).forEach(([id,pe])=>{const t=S.tasks.find(x=>x.id===id);if(!t||!pe||t.assignedToId||!person(pe))return;t.assignedToId=pe;t.updatedAt=now;n++});
  save();closeModal(true);render();toast(n?`${plural(n,'activity','activities')} assigned. Existing assignments were not changed.`:'Nothing was assigned')},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wfabr]');if(!b)return;e.preventDefault();openAssignByRole(b.dataset.wfabr)});

/* ===== app/27-workflow-ui.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* the diagram itself (geometry, layout and editing) is in 27a-workflow-layout.js */
/* what a block shows: category, activity type and specialty; Decision / QA keep their outlets (and what is missing) */
const WF_TSHORT={normal:'',info:'Information',decision:'Decision',qa:'QA',document:'Document'};
/* what an activity needs to be drawn with: its requirements and the outlets / returns that lead to it */
const wfNeeds=(s,ed)=>[...new Set([...s.deps,...wfLinksIn(s.id,ed).map(l=>l.from)])];
function wfKind(s){const t=wfType(s);return t==='decision'||t==='qa'?(t==='qa'?'Approval':'Decision'):`${WF_CAT[s.cat]}${t==='document'?' · Document':t==='info'?' · Information':''} · ${wfSpecName(wfSpecOf(s))}`}
function wfPend(s){if(!wfIsDec(s))return '';const b=s.branches||{};return !b.yes&&!b.no?'Yes and No outlets not set':!b.yes?'Yes outlet not set':!b.no?'No outlet not set':''}
function wfStdNode(s,extra,ed){const rl=(s.roleIds||[]).filter(r=>role(r)).map(roleName);return {id:s.id,cat:s.cat,type:wfType(s),br:wfIsDec(s)?s.branches:null,cin:wfLinksIn(s.id,ed||wfEdit()),lane:wfSpecOf(s),name:s.name,kind:wfKind(s),
  title:wfIsDec(s)&&s.question?`${s.name} — ${s.question}`:'',sub:rl.length?'Role: '+rl.join(' or '):'No responsible role',pend:wfPend(s),deps:s.deps,cls:s.serviceId?'':'unclassified',...(extra||{})}}
/* ----- Responsible filter (v1.9; replaces the activity-type filter) -----
   What the cards show decides what is filtered: the Company workflow works with ROLES (step.roleIds, "Role: …"),
   a project with PEOPLE (task.assignedToId). "_none" = Unassigned. Several = OR; with phase and specialty = AND. */
const wfStepResp=s=>(s.roleIds||[]).filter(r=>role(r));
const wfInResp=(tokens,sel)=>!sel||(tokens.length?tokens.some(t=>sel.includes(t)):sel.includes('_none'));
const wfInRespStd=(s,sel)=>wfInResp(wfStepResp(s),sel);
const wfInRespTask=(t,sel)=>wfInResp(t&&t.assignedToId?[t.assignedToId]:[],sel);
/* options: who is responsible for something in the view (plus what is already selected), then Unassigned */
function wfRespOpts(kind,list,cur){const ids=[...new Set([...list,...(cur||[]).filter(x=>x!=='_none'&&(kind==='role'?role(x):person(x)))])];
  const name=id=>kind==='role'?roleName(id):pname(id);
  return [...ids.sort((a,b)=>name(a).localeCompare(name(b))).map(id=>({id,label:name(id)})),{id:'_none',label:'Unassigned'}]}
/* few options: chips like Specialties; many: a compact selector with search (multi-select, stays open) */
function wfRespPicker(act,cur,opts,pid,kind){const all=!cur||!cur.length,sc=pid||'std',data=`data-act="${act}"${pid?` data-pid="${pid}"`:''}`;
  const lab=`<span class="muted" title="${kind==='role'?'Roles of the Company workflow (as on the cards)':'People assigned to the project’s tasks (as on the cards)'}">Responsible</span>`;
  if(opts.length<=6)return `<div class="wfspec wfresp" role="group" aria-label="Responsible">${lab}<button class="chip wfsc" ${data} data-v="_all" aria-pressed="${all}">All</button>${opts.map(o=>`<button class="chip wfsc${o.id==='_none'?' none':''}" ${data} data-v="${esc(o.id)}" aria-pressed="${!all&&cur.includes(o.id)}">${esc(o.label)}</button>`).join('')}</div>`;
  const open=ui.wfRespOpen===sc,q=ui.wfRespQ||'',sel=all?[]:opts.filter(o=>cur.includes(o.id)),txt=all?'All':sel.length<=2?sel.map(o=>o.label).join(', '):`${sel[0].label} +${sel.length-1}`;
  return `<div class="wfspec wfresp" role="group" aria-label="Responsible">${lab}<div class="wfrp"><button type="button" class="chip wfsc wfrp-btn${all?'':' on'}" data-act="wf-resp-open" data-sc="${sc}" aria-haspopup="true" aria-expanded="${open}" aria-controls="wfrp-${sc}">${esc(txt)} ▾</button>${all?'':`<button type="button" class="chip wfsc wfrp-x" ${data} data-v="_all" title="Clear the responsible filter" aria-label="Clear the responsible filter">×</button>`}
    <div class="wfrp-pop" id="wfrp-${sc}" role="group" aria-label="Choose responsibles"${open?'':' hidden'}><input class="in wfrp-q" id="wfrp-q-${sc}" type="search" placeholder="Search ${kind==='role'?'roles':'people'}…" value="${esc(q)}" autocomplete="off" aria-label="Search responsibles"><div class="wfrp-list">
    <button type="button" class="wfrp-o" role="menuitemcheckbox" ${data} data-v="_all" aria-checked="${all}">All</button>${opts.map(o=>`<button type="button" class="wfrp-o${o.id==='_none'?' none':''}" role="menuitemcheckbox" ${data} data-v="${esc(o.id)}" data-q="${esc(o.label.toLowerCase())}" aria-checked="${!all&&cur.includes(o.id)}"${q&&o.id!=='_none'&&!o.label.toLowerCase().includes(q.toLowerCase())?' hidden':''}>${esc(o.label)}</button>`).join('')}</div></div></div></div>`}
const wfRespEmpty=(act,pid)=>`No activities for the selected responsible in this view. <button class="btn sm" data-act="${act}"${pid?` data-pid="${pid}"`:''} data-v="_all">Clear responsible filter</button>`;
/* Settings: nodes of the standard for a phase and some specialties, plus references to what they need outside the view */
function wfStdNodes(ed,ph,specs,resp){
  const inView=s=>s.phaseId===ph&&!s.retired&&(!specs||specs.includes(wfSpecOf(s)))&&wfInRespStd(s,resp);
  const vis=ed.steps.filter(inView),ids=new Set(vis.map(s=>s.id)),out=[],extL=new Set();
  vis.forEach(s=>out.push(wfStdNode(s,null,ed)));
  vis.forEach(s=>wfNeeds(s,ed).forEach(d=>{if(ids.has(d))return;const x=wfStep(d,ed);if(!x||x.retired)return;ids.add(d);const other=x.phaseId!==ph,lane=other?'_ref':wfSpecOf(x);if(!other)extL.add(lane);
    out.push({id:x.id,cat:x.cat,type:wfType(x),br:wfIsDec(x)?x.branches:null,lane,name:x.name,kind:`${other?'From '+phName(x.phaseId)+' · ':'Reference · '}${wfSpecName(wfSpecOf(x))}`,deps:[],ref:true,cls:'ref'})}));
  return {nodes:out,extL};
}
/* All phases: every activity once, in its phase; what it needs outside the specialty filter is drawn in its own phase */
function wfStdNodesAll(ed,phs,specs,resp){
  const inPh=new Set(phs),inView=s=>!s.retired&&inPh.has(s.phaseId)&&(!specs||specs.includes(wfSpecOf(s)))&&wfInRespStd(s,resp);
  const vis=ed.steps.filter(inView),ids=new Set(vis.map(s=>s.id)),out=[],extL=new Set();
  vis.forEach(s=>out.push(wfStdNode(s,{ph:s.phaseId},ed)));
  vis.forEach(s=>wfNeeds(s,ed).forEach(d=>{if(ids.has(d))return;const x=wfStep(d,ed);if(!x||x.retired||!inPh.has(x.phaseId))return;ids.add(d);const lane=wfSpecOf(x);extL.add(lane);
    out.push({id:x.id,ph:x.phaseId,cat:x.cat,type:wfType(x),br:wfIsDec(x)?x.branches:null,lane,name:x.name,kind:`Reference · ${wfSpecName(lane)}`,deps:[],ref:true,cls:'ref'})}));
  return {nodes:out,extL};
}
/* phases in the company's order that have something to show */
const wfPhOrder=ids=>{const set=new Set(ids);return S.phases.map(g=>g.id).filter(id=>set.has(id))};
function wfPhaseTabs(cur,list,act,label,pid){return `<div class="wfph" role="tablist" aria-label="${label}">${list.map(([id,extra,lab])=>`<button role="tab" data-act="${act}" data-v="${id}"${pid?` data-pid="${pid}"`:''} aria-selected="${cur===id}">${id==='_all'?'':`<span class="sw" style="--c:${phColor(id)}"></span>`}${esc(lab||phName(id))}${extra||''}</button>`).join('')}</div>`}
function wfSpecChips(act,cur,list,pid){const all=!cur||!cur.length;
  return `<div class="wfspec" role="group" aria-label="Specialties"><span class="muted">Specialties</span><button class="chip wfsc" data-act="${act}" data-v="_all"${pid?` data-pid="${pid}"`:''} aria-pressed="${all}">All</button>${list.map(id=>`<button class="chip wfsc" data-act="${act}" data-v="${id}"${pid?` data-pid="${pid}"`:''} aria-pressed="${!all&&cur.includes(id)}">${esc(wfSpecName(id))}</button>`).join('')}</div>`}
/* a small picture of the shape of a type (in the chips, selectors and the editor) */
function wfShapeIcon(type,cat,big){const sh=wfShapeOf({type,cat:cat||'action'}),w=big?60:18,h=big?26:10;
  return `<svg class="wfshi t-${type} sh-${sh} c-${cat||'action'}" width="${w}" height="${h}" viewBox="0 0 ${WFL.W} ${WFL.H}" preserveAspectRatio="none" aria-hidden="true"><path d="${wfShapePath(sh)}"/></svg>`}
function wfToggleSpec(cur,v,list){if(v==='_all')return [];const c=new Set(cur&&cur.length?cur:[]);c.has(v)?c.delete(v):c.add(v);const out=list.filter(x=>c.has(x));return out.length===list.length?[]:out}

/* ---------- Settings → Company workflow ---------- */
function settingsWorkflow(){
  const std=wfStd(),ed=wfEdit(),dirty=wfDirty();
  const phases=S.phases.filter(g=>g.active||ed.steps.some(s=>s.phaseId===g.id&&!s.retired));
  let ph=prefs.wfSetPhase==='_all'||(prefs.wfSetPhase&&phase(prefs.wfSetPhase))?prefs.wfSetPhase:(phases.find(g=>ed.steps.some(s=>s.phaseId===g.id&&!s.retired))||phases[0]||{}).id;
  if(!ph)return '<p class="muted">Add a phase first.</p>';
  const all=ph==='_all',allPh=wfPhOrder(ed.steps.filter(s=>!s.retired).map(s=>s.phaseId)),viewPh=all?allPh:[ph];
  const specList=wfSpecs(ed),specs=(prefs.wfSetSpecs||[]).filter(x=>specList.includes(x)),flt=specs.length?specs:null;
  const rOpts=wfRespOpts('role',[...new Set(ed.steps.filter(s=>!s.retired&&viewPh.includes(s.phaseId)).flatMap(wfStepResp))],prefs.wfSetResp),rs=(prefs.wfSetResp||[]).filter(x=>rOpts.some(o=>o.id===x)),tflt=rs.length?rs:null;
  const retired=viewPh.flatMap(x=>wfPhaseSteps(ed,x,true)),unc=ed.steps.filter(s=>!s.retired&&!s.serviceId).length;
  let h=`<div class="wfhead"><div><h2 style="margin:0">Company workflow ${std.demo?'<span class="chip c-w" title="Example steps to try the tool. Not Alphazeta’s real procedure.">Demo</span>':''}</h2>
    <p class="note" style="margin:4px 0 0">The global standard, by phase and specialty. Projects <b>import</b> the activities they need (Workflow tab → Import activities) and execute them; nothing is created automatically. Its structure is edited only here.</p></div>
    <div class="wfapply"><span class="muted">${std.version?`Published: v${std.version}${std.appliedAt?' · '+fmt(std.appliedAt.slice(0,10)):''}`:'Not published yet'}</span>${dirty?'<span class="chip c-w">Unsaved changes</span><button class="btn sm ghost" data-act="wf-discard">Discard</button>':''}<button class="btn sm primary" data-act="wf-save" title="Publish the standard. Projects are not changed: they review and import what they need.">Save and publish</button></div></div>`;
  if(unc)h+=`<div class="pn-warn" role="status" style="margin-bottom:8px"><span><b>${plural(unc,'step')} to classify.</b> Steps from the first version have no specialty. Choose one in each step (▾ → Specialty); projects keep their tasks.</span></div>`;
  const head=wfPhaseTabs(ph,[['_all',`<span class="cnt">${ed.steps.filter(s=>!s.retired&&allPh.includes(s.phaseId)).length}</span>`,'All phases'],...phases.map(g=>[g.id,`<span class="cnt">${ed.steps.filter(s=>s.phaseId===g.id&&!s.retired).length}</span>`])],'wf-sphase','Phase')
    +wfSpecChips('wf-sspec',specs,specList.filter(id=>ed.steps.some(s=>viewPh.includes(s.phaseId)&&!s.retired&&wfSpecOf(s)===id)||id!=='_none'))+wfRespPicker('wf-sresp',rs,rOpts,null,'role');
  h+=head;
  if(ui.wfSel&&!wfStep(ui.wfSel,ed))ui.wfSel=null;
  const g=all?wfStdNodesAll(ed,allPh,flt,tflt):wfStdNodes(ed,ph,flt,tflt);
  h+=wfDiagram(g.nodes,{mode:'std',std:ed,extLanes:g.extL,phases:all?wfPhOrder(g.nodes.map(n=>n.ph)):null,fsHead:head,ctx:{scope:'std',key:wfViewKey(all?'_global':ph,flt,null,tflt)},empty:tflt?wfRespEmpty('wf-sresp'):all?'No steps in the Company workflow yet.':'No steps for this phase and specialty yet. Add inputs, actions and outputs in the matrix below.'});
  h+=`<p class="hint" style="margin:4px 0 10px">Arrows come from “Depends on”, also between specialties and phases. Requirements outside the selected specialties or phase are drawn as dashed reference nodes. Columns are independent lists: the same row is not a connection.</p>`;
  const addSpec=flt&&flt.length===1?flt[0]:'';
  /* All phases: the cards of each column grouped by phase (↑ ↓ order inside the phase); a new step asks for its phase */
  const addPh=all?(phases.find(g=>g.active)||phases[0]||{}).id:ph;
  h+=`<div class="wfm">${WF_COLS.map(([cat,lab])=>{const groups=viewPh.map(x=>[x,wfColSteps(ed,x,cat,flt).filter(s=>wfInRespStd(s,tflt))]),n=groups.reduce((a,[,c])=>a+c.length,0);return `<section class="wfcol c-${cat}" aria-label="${lab}"><h3>${lab} <span class="muted">${n}</span></h3>
    ${groups.map(([x,col])=>(all&&col.length?`<div class="wfcol-ph"><span class="sw" style="--c:${phColor(x)}"></span>${esc(phName(x))}</div>`:'')+col.map((s,i)=>wfStdCard(s,ed,i,col.length,col)).join('')).join('')}
    <form class="wfadd" data-form="wf-add" data-cat="${cat}" data-ph="${all?'':ph}">${all?`<select class="in" name="ph" id="wf-add-${cat}-ph" aria-label="Phase of the new ${WF_CAT[cat].toLowerCase()}">${phases.map(g=>`<option value="${g.id}"${g.id===addPh?' selected':''}>${esc(g.name)}</option>`).join('')}</select>`:''}<select class="in wfadd-t" name="type" id="wf-add-${cat}-t" aria-label="Activity type of the new ${WF_CAT[cat].toLowerCase()}">${WF_TYPES.map(([k,l])=>`<option value="${k}"${k==='normal'?' selected':''}>${esc(l)}</option>`).join('')}</select><input class="in" name="name" id="wf-add-${cat}" placeholder="+ Add ${WF_CAT[cat].toLowerCase()}: name, then Enter" maxlength="160" autocomplete="off" aria-label="New ${WF_CAT[cat].toLowerCase()} name"><select class="in" name="spec" id="wf-add-${cat}-sp" aria-label="Specialty of the new ${WF_CAT[cat].toLowerCase()}">${wfSpecs(ed).filter(x=>x!=='_none').map(id=>`<option value="${id}"${id===addSpec?' selected':''}>${esc(wfSpecName(id))}</option>`).join('')}</select></form></section>`}).join('')}</div>`;
  if(retired.length)h+=`<details class="wfret"><summary>Retired steps (${retired.length}) · kept as history in projects</summary>${retired.map(s=>`<div class="wfret-r"><span class="chip">${WF_CAT[s.cat]}</span> ${esc(s.name)} <span class="muted">${esc(wfSpecName(wfSpecOf(s)))}</span> <button class="btn sm ghost" data-act="wf-restore" data-id="${s.id}">Restore</button></div>`).join('')}</details>`;
  return h;
}
function wfStdCard(s,ed,i,n){
  /* compact by default: name and description; specialty, roles, dependencies and the rest under "Show details" */
  const open=ui.wfExp&&ui.wfExp.has(s.id),sel=ui.wfSel===s.id,used=wfStd().steps.some(x=>x.id===s.id);
  return `<div class="wfc${sel?' sel':''}${open?' open':''}" id="wfc-${s.id}" data-wfc="${s.id}">
    <div class="wfc-h">${wfType(s)!=='normal'||s.cat!=='action'?`<span class="wfc-ty" title="${esc(WF_TYPE[wfType(s)])}">${wfShapeIcon(wfType(s),s.cat)}</span>`:''}<input class="in wfc-n" id="wfs-${s.id}-n" data-wfs="${s.id}" data-f="name" value="${esc(s.name)}" maxlength="160" aria-label="Step name"><span class="wfc-ord" aria-label="Order"><button class="iconbtn" data-act="wf-move" data-id="${s.id}" data-d="-1" aria-label="Move up"${i?'':' disabled'}>↑</button><button class="iconbtn" data-act="wf-move" data-id="${s.id}" data-d="1" aria-label="Move down"${i<n-1?'':' disabled'}>↓</button></span></div>
    ${s.desc&&!open?`<div class="wfc-desc">${esc(s.desc)}</div>`:''}
    <div class="wfc-tg"><button type="button" class="linkbtn wfc-more" data-act="wf-exp" data-id="${s.id}" aria-expanded="${!!open}" aria-controls="wfc-x-${s.id}">${open?'Hide details':'Show details'}</button></div>
    ${open?`<div class="wfc-x" id="wfc-x-${s.id}">${wfStepFields(s,ed,'wfs')}</div>`:''}</div>`;
}
/* the editable fields of a step: used by the matrix card and by the floating editor of the diagram */
function wfStepFields(s,ed,pf){const used=wfStd().steps.some(x=>x.id===s.id),ty=wfType(s);
  const opts=cur=>{const list=ed.steps.filter(x=>!x.retired&&x.id!==s.id).sort((a,b)=>(a.phaseId===s.phaseId?0:1)-(b.phaseId===s.phaseId?0:1)||S.phases.findIndex(g=>g.id===a.phaseId)-S.phases.findIndex(g=>g.id===b.phaseId)||a.order-b.order);
    return `<option value=""${cur?'':' selected'}>— not set —</option><option value="_new">＋ New activity…</option>${list.map(x=>`<option value="${x.id}"${cur===x.id?' selected':''}>${esc(x.name)} · ${esc(phName(x.phaseId))}</option>`).join('')}`};
  return `<div class="wfc-2"><label class="cp-in"><span>Activity type</span><select class="in" id="${pf}-${s.id}-ty" data-wfs="${s.id}" data-f="type">${WF_TYPES.map(([k,l])=>`<option value="${k}"${k===ty?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
      <div class="cp-in wfty-prev"><span>Shape</span>${wfShapeIcon(ty,s.cat,true)}<small class="hint">${ty==='decision'?'Decision: amber rhombus with Yes / No':ty==='qa'?'QA / Approval: violet rhombus, label QA, Yes / No':ty==='document'?'Document: wavy bottom edge, '+WF_CAT[s.cat].toLowerCase()+' colour':ty==='info'?'Information: parallelogram, '+WF_CAT[s.cat].toLowerCase()+' colour':'Standard: rectangle, '+WF_CAT[s.cat].toLowerCase()+' colour'}</small></div></div>
      ${wfIsDec(s)?`<label class="cp-in"><span>${ty==='qa'?'Approval question':'Question'}</span><input class="in" id="${pf}-${s.id}-q" data-wfs="${s.id}" data-f="question" maxlength="300" value="${esc(s.question||'')}" placeholder="${ty==='qa'?'QA: Is the drawing package approved?':'Is emergency power needed?'}"></label>
      <div class="wfc-2 wfbr">${WF_BR.map(([k,l])=>`<label class="cp-in br-${k}"><span>${l} →</span><select class="in" id="${pf}-${s.id}-br-${k}" data-wfbr="${k}" data-id="${s.id}">${opts((s.branches||{})[k])}</select></label>`).join('')}</div>
      ${ty==='qa'?'<small class="hint">Write the review criteria in the description; the reviewer is the responsible role below. An outlet to earlier work is a review return: that work is done again.</small>':''}`:''}
      ${(s.ret||[]).length?`<div class="cp-in"><span>Review return — after this, the work goes back to</span><div class="wfret-l">${s.ret.map(id=>{const x=wfStep(id,ed);return x?`<span class="chip">↺ ${esc(x.name)} <button type="button" class="x" data-wfretrm="${s.id}" data-v="${id}" aria-label="Remove the return to ${esc(x.name)}">×</button></span>`:''}).join('')}</div></div>`:''}
      <label class="cp-in"><span>Description / instructions</span><textarea class="in" rows="2" id="${pf}-${s.id}-d" data-wfs="${s.id}" data-f="desc">${esc(s.desc)}</textarea></label>
      <div class="wfc-2"><label class="cp-in"><span>Specialty</span><select class="in" id="${pf}-${s.id}-s" data-wfs="${s.id}" data-f="serviceId">${s.serviceId?'':'<option value="" selected>To classify</option>'}${wfSpecs(ed).filter(x=>x!=='_none').map(id=>`<option value="${id}"${id===s.serviceId?' selected':''}>${esc(wfSpecName(id))}</option>`).join('')}</select></label>
      <label class="cp-in"><span>Category</span><select class="in" id="${pf}-${s.id}-c" data-wfs="${s.id}" data-f="cat">${WF_COLS.map(([k])=>`<option value="${k}"${k===s.cat?' selected':''}>${WF_CAT[k]}</option>`).join('')}</select></label></div>
      <div class="cp-in"><span>Responsible role(s)</span>${rolePicker('data-wfrole',s.id,s.roleIds,'Responsible roles of '+esc(s.name))}<small class="hint">Expected role; the person is resolved in each project (mapping or people with this specialty and role).</small></div>
      ${wfDepPicker(s,ed)}
      <div class="row"><span class="muted" style="font-size:11.5px">Step id: ${esc(s.id)}</span><span class="spacer"></span><button class="btn sm ghost danger-t" data-act="wf-retire" data-id="${s.id}">${used?'Retire step…':'Remove step'}</button></div>`}
function wfMutate(fn){const dr=wfDraft();fn(dr);save(true);setSaveInd();wfRerender()}   // the view keeps its scroll
function wfAddStep(cat,ph,name,spec,type){
  /* one new activity in the data; in each saved view that shows it only its block is placed, in a free slot (near the
     visible area of the current view); nothing else moves and Auto layout is not run */
  const hint=wfViewHint(),cx=wfCurCtx();let id=null;
  wfMutate(dr=>{const col=wfColSteps(dr,ph,cat),st={id:uid('ws'),phaseId:ph,serviceId:service(spec)?spec:null,cat,name,desc:'',deps:[],order:0,retired:false,createdAt:new Date().toISOString(),roleIds:[],type:WF_TYPE[type]?type:'normal',question:'',branches:{yes:null,no:null}};id=st.id;
    if(cx&&cx.scope==='std'&&cx.derived&&cx.own){dr.layout={...(dr.layout||{}),[cx.key]:wfClone(cx.own)}}   // the filtered view being looked at keeps what it shows
    st.order=col.length?Math.max(...col.map(x=>x.order))+1:0;dr.steps.push(st);wfInsertInLayout(dr,st,hint)});
  /* placed outside what is visible: offer to locate it (the view itself does not jump) */
  if(id&&document.getElementById('wfn-'+id)&&!wfInView(id)){ui.wfLocate=id;wfRerender()}
}
async function wfRetire(id){
  const dr=wfDraft(),s=wfStep(id,dr);if(!s)return;const used=wfStd().steps.some(x=>x.id===id);
  const ts=S.tasks.filter(t=>t.wfStepId===id),done=ts.filter(t=>t.status==='Done').length,dependents=dr.steps.filter(x=>x.deps.includes(id));
  if(used&&!await confirmBox('Retire step?',`“${esc(s.name)}” leaves the active standard when you publish. ${ts.length?`Its ${plural(ts.length,'project task')} (${done} done) are kept as history, with their assignees, dates and notes.`:''}${dependents.length?` ${plural(dependents.length,'step')} that depend on it lose that link.`:''}`,'Retire'))return;
  wfMutate(d=>{if(used){wfStep(id,d).retired=true}else d.steps=d.steps.filter(x=>x.id!==id);d.steps.forEach(x=>{x.deps=x.deps.filter(z=>z!==id);x.ret=(x.ret||[]).filter(z=>z!==id);if(x.branches)WF_BR.forEach(([k])=>{if(x.branches[k]===id)x.branches[k]=null})});wfForget(d,id)});
  if(ui.wfSel===id)ui.wfSel=null;toast(used?`“${s.name}” will be retired when you publish`:`“${s.name}” removed`);
}

/* ---------- Project → Workflow tab ---------- */
function wfProjNodes(p,ph,specs,resp){
  const tasks=S.tasks.filter(t=>t.projectId===p.id&&t.wfStepId&&wfLive(t)),inPh=s=>ph==='_all'||s.phaseId===ph,inSp=s=>!specs||specs.includes(wfSpecOf(s));
  const intV=tasks.filter(t=>wfIsInt(t)&&inPh(wfStep(t.wfStepId))&&inSp(wfStep(t.wfStepId))&&wfInRespTask(t,resp));
  const out=[],ids=new Set(),extL=new Set(),who=t=>t.assignedToId?shortName(pname(t.assignedToId)):'Unassigned';
  const node=(s,t,ref)=>{const a=t?wfAvail(t):null,ext=t&&!wfIsInt(t);
    return {id:s.id,ph:s.phaseId,tid:t&&t.id,type:wfType(s),br:wfIsDec(s)?s.branches:null,ans:wfIsDec(s)&&t&&!ext?t.wfAnswer||null:undefined,cat:ext?'input':s.cat,lane:wfSpecOf(s),name:s.name,deps:ext||ref?[]:s.deps,cin:ext||ref?[]:wfLinksIn(s.id),
      kind:ext?`External input · ${wfSpecName(wfSpecOf(s))}`:`${WF_CAT[s.cat]} · ${a?a.k==='done'?'✓ Done':a.k==='doing'?t.status:a.k==='ready'?'Available':'Waiting':''}`,
      sub:ext?`${t.wfConsultant||'Consultant not set'} · ${t.status==='Done'?'✓ received':'follow-up '+who(t)}`:`${(t&&t.wfRound>1)?'Round '+t.wfRound+' · ':''}${who(t)}${t.due?' · '+fmt(t.due):''}`,
      cls:`${ext?'ext':''} ${a?'a-'+a.k:''} ${ref?'ref':''}`.trim(),title:s.name+(ext?' — information from '+wfSpecName(wfSpecOf(s)):'')}};
  intV.forEach(t=>{const s=wfStep(t.wfStepId);ids.add(s.id);out.push(node(s,t,false))});
  /* everything those activities need is drawn, also when it is outside the filter: the filter never hides a constraint */
  intV.forEach(t=>wfNeeds(wfStep(t.wfStepId),wfStd()).forEach(d=>{if(ids.has(d))return;const ds=wfStep(d);if(!ds||ds.retired)return;ids.add(d);const st=wfDepState(p.id,ds),other=ph!=='_all'&&ds.phaseId!==ph;
    if(st.t){const n=node(ds,st.t,!wfIsInt(st.t)?false:true);if(other){n.lane='_ref';n.kind=`From ${phName(ds.phaseId)} · `+n.kind}if(wfIsInt(st.t))n.cls+=' ref';out.push(n)}
    else out.push({id:ds.id,ph:ds.phaseId,type:wfType(ds),br:wfIsDec(ds)?ds.branches:null,cat:ds.cat,lane:other?'_ref':wfSpecOf(ds),name:ds.name,deps:[],kind:st.kind==='notImported'?'Internal · not imported':st.kind==='unresolved'?'Source to resolve':'External · not set up',sub:`${wfSpecName(wfSpecOf(ds))}${ds.phaseId!==ph?' · '+phName(ds.phaseId):''}`,cls:'ref '+(st.kind==='notImported'?'notimp':st.kind==='unresolved'?'unres':'extmiss')});
    if(!other&&!(specs||[]).includes(wfSpecOf(ds))&&specs)extL.add(wfSpecOf(ds))}));
  return {nodes:out,extL,intV};
}
function projectWorkflow(p){
  const r=wfSyncProject(p);if(r.updated)save(true);   // refresh names only: opening Workflow never creates tasks
  const phs=wfStdPhases(p.id),sc=p.wfScope||{};
  let h=`<div class="wfbar-top"><div><b>Workflow</b> <span class="muted">${wfStd().demo?'<span class="chip c-w">Demo standard</span> ':''}v${wfStd().version}${p.wfVersion?` · imported with v${p.wfVersion}`:''}</span></div><span class="spacer"></span><button class="btn" data-wfabr="${p.id}" title="Propose responsibles for imported activities that are still unassigned">Assign by role…</button><button class="btn primary" data-act="wf-import" data-pid="${p.id}">Import activities…</button></div>`;
  if(!phs.length)return h+`<div class="empty"><h2>No workflow for this project’s phases</h2><p>The Company workflow defines activities per phase and specialty. ${wfStd().steps.some(s=>!s.retired)?'None of its phases is used by this project.':'It has no steps yet.'}</p><div class="row"><button class="btn" data-act="wf-goto-settings">Open Company workflow</button></div></div>`;
  const ch=Object.keys(sc).length?wfChanges(p):null;
  if(ch&&(ch.newInt.length||ch.newExt.length||ch.toInt.length||ch.toExt.length))h+=`<div class="pn-warn" role="status"><span><b>The standard has changes for this project:</b> ${[ch.newInt.length&&plural(ch.newInt.length,'new activity','new activities'),ch.newExt.length&&plural(ch.newExt.length,'new external input'),(ch.toInt.length+ch.toExt.length)&&plural(ch.toInt.length+ch.toExt.length,'change of source')].filter(Boolean).join(', ')}. Nothing was added automatically.</span><button class="btn sm" data-act="wf-import" data-pid="${p.id}">Review and import…</button></div>`;
  if(ch&&ch.unres.length)h+=`<div class="pn-warn" role="status"><span><b>${plural(ch.unres.length,'requirement')} pending resolution:</b> ${ch.unres.map(u=>`${esc(u.s.name)} <small>(${esc(phName(u.s.phaseId))} · ${esc(wfSpecName(wfSpecOf(u.s)))})</small>`).join(', ')}. Decide whether each is done internally or received externally.</span><button class="btn sm" data-act="wf-import" data-pid="${p.id}">Resolve…</button></div>`;
  prefs.wfPhase=prefs.wfPhase||{};prefs.wfSpecs=prefs.wfSpecs||{};
  const ph=prefs.wfPhase[p.id]==='_all'||phs.includes(prefs.wfPhase[p.id])?prefs.wfPhase[p.id]:(phs.find(x=>sc[x])||phs[0]);
  const specList=wfSpecs(),specs=(prefs.wfSpecs[p.id]||[]).filter(x=>specList.includes(x)),flt=specs.length?specs:null;
  const pOpts=wfRespOpts('person',[...new Set(S.tasks.filter(t=>t.projectId===p.id&&t.wfStepId&&wfLive(t)&&wfIsInt(t)&&t.assignedToId&&(ph==='_all'||(wfStep(t.wfStepId)||{}).phaseId===ph)).map(t=>t.assignedToId))],(prefs.wfResp||{})[p.id]),rs=((prefs.wfResp||{})[p.id]||[]).filter(x=>pOpts.some(o=>o.id===x)),tflt=rs.length?rs:null;
  /* summary: internal production and external inputs, separately */
  h+=`<div class="wfsum"><div class="wfph" role="tablist" aria-label="Phase"><button role="tab" data-act="wf-pphase" data-pid="${p.id}" data-v="_all" aria-selected="${ph==='_all'}">All phases</button>${phs.map(id=>{if(!sc[id])return `<button role="tab" data-act="wf-pphase" data-pid="${p.id}" data-v="${id}" aria-selected="${ph===id}" class="notimp"><span class="sw" style="--c:${phColor(id)}"></span>${esc(phName(id))} <span class="chip">Not imported</span></button>`;
    const g=wfProgress(p.id,id),xp=wfExtTasks(p.id,id).filter(t=>t.status!=='Done').length;return `<button role="tab" data-act="wf-pphase" data-pid="${p.id}" data-v="${id}" aria-selected="${ph===id}"><span class="sw" style="--c:${phColor(id)}"></span>${esc(phName(id))} <span class="num" title="Internal activities completed">${g.done}/${g.total}</span>${wfBar(g.done,g.total)}${xp?`<span class="chip c-w" title="External inputs not yet received">⇢ ${xp}</span>`:''}</button>`}).join('')}</div>
    ${wfSpecChips('wf-pspec',specs,specList.filter(x=>x!=='_none'||wfStd().steps.some(s=>!s.retired&&!s.serviceId)),p.id)}${wfRespPicker('wf-presp',rs,pOpts,p.id,'person')}</div>`;
  if(ph!=='_all'&&!sc[ph]){
    const n=wfStd().steps.filter(s=>!s.retired&&s.phaseId===ph).length;
    return h+`<div class="empty"><h2>${esc(phName(ph))}: not imported</h2><p>The standard has ${plural(n,'activity','activities')} for this phase. Import only the specialties you do internally; the rest become external inputs where needed.</p><div class="row"><button class="btn primary" data-act="wf-import" data-pid="${p.id}" data-ph="${ph}">Import activities for ${esc(phName(ph))}…</button></div></div>`;
  }
  if(ph!=='_all')h+=`<p class="muted wfscope">Internal in ${esc(phName(ph))}: ${sc[ph].specs.map(x=>`<span class="chip">${esc(wfSpecName(x))}</span>`).join(' ')||'none'} · other specialties are external</p>`;
  const G=wfProjNodes(p,ph,flt,tflt),xs=[...new Set(G.intV.flatMap(t=>wfStep(t.wfStepId).deps))].map(d=>wfTask(p.id,d)).filter(t=>t&&!wfIsInt(t));
  /* activities off the chosen path (after a Decision / QA answer) are not pending work and are not counted */
  const offM={},offN=G.intV.filter(t=>wfOffTask(t,offM)).length,intT=G.intV.filter(t=>!wfOffTask(t,offM)),dn=intT.filter(t=>t.status==='Done').length,xpend=xs.filter(t=>t.status!=='Done').length;
  h+=`<div class="wfstats"><span><b>Internal activities</b> ${dn}/${intT.length} completed ${wfBar(dn,intT.length)}${offN?` <span class="muted">· ${offN} not on the chosen path</span>`:''}</span><span><b>External inputs</b> ${xs.length-xpend}/${xs.length} received${xpend?` · <span class="warnt">${xpend} pending</span>`:''}</span><span class="muted">External consultants’ design is not counted as our production.</span></div>`;
  h+=`<div class="wflegend" aria-label="Legend"><span class="wfa wfa-done">✓ Completed</span><span class="wfa wfa-doing">◐ In progress</span><span class="wfa wfa-ready">▶ Available</span><span class="wfa wfa-blocked">⏸ Waiting for requirements</span><span class="wfa wfa-awaiting">⇢ External input</span><span class="wfa wfa-notimp">○ Internal requirement not imported</span><span class="muted">Requirements warn; they never block editing or change a status.</span></div>`;
  h+=wfRoleMapHTML(p);
  const fsHead=`<div class="wfph" role="tablist" aria-label="Phase"><button role="tab" data-act="wf-pphase" data-pid="${p.id}" data-v="_all" aria-selected="${ph==='_all'}">All phases</button>${phs.map(id=>`<button role="tab" data-act="wf-pphase" data-pid="${p.id}" data-v="${id}" aria-selected="${ph===id}"${sc[id]?'':' class="notimp"'}><span class="sw" style="--c:${phColor(id)}"></span>${esc(phName(id))}</button>`).join('')}</div>${wfSpecChips('wf-pspec',specs,specList.filter(x=>x!=='_none'||wfStd().steps.some(s=>!s.retired&&!s.serviceId)),p.id)}${wfRespPicker('wf-presp',rs,pOpts,p.id,'person')}`;
  h+=wfDiagram(G.nodes,{mode:'proj',extLanes:G.extL,phases:ph==='_all'?wfPhOrder(G.nodes.map(n=>n.ph)):null,fsHead,ctx:{scope:'proj',pid:p.id,key:wfViewKey(ph==='_all'?'_global':ph,flt,null,tflt)},empty:tflt?wfRespEmpty('wf-presp',p.id):'No imported activities for this selection.'});
  const shown=[...intT,...xs];
  h+=`<div class="wfm">${WF_COLS.map(([cat,lab])=>{const col=shown.filter(t=>wfIsInt(t)?wfStep(t.wfStepId).cat===cat:cat==='input').sort((a,b)=>(wfIsInt(a)?0:1)-(wfIsInt(b)?0:1)||wfSpecs().indexOf(wfSpecOf(wfStep(a.wfStepId)))-wfSpecs().indexOf(wfSpecOf(wfStep(b.wfStepId)))||wfStep(a.wfStepId).order-wfStep(b.wfStepId).order);
    return `<section class="wfcol c-${cat}" aria-label="${lab}"><h3>${lab} <span class="muted">${col.filter(t=>t.status==='Done').length}/${col.length}</span></h3>${col.map(t=>wfExecCard(t,p)).join('')||'<p class="muted" style="margin:6px 2px">None</p>'}</section>`}).join('')}</div>`;
  /* deliverables of this phase: requirement compliance is separate from progress and from delivery status */
  const ds=sortDelivs(delivsOf(p.id).filter(d=>ph==='_all'||d.phaseId===ph));
  if(ds.length)h+=`<section class="wfdl"><h3>Deliverables${ph==='_all'?'':' of '+esc(phName(ph))}</h3><p class="hint" style="margin:0 0 6px">Requirements = the workflow tasks and external inputs a delivery needs. Meeting them never sets the deliverable to Delivered.</p>${ds.map(d=>{const m=wfReqMet(d),x=m.ts.filter(t=>!wfIsInt(t)&&t.status!=='Done').length;return `<div class="wfdl-r"><button class="plainbtn" data-act="panel-deliv" data-id="${d.id}"><span class="dia-sw" style="--c:${phColor(d.phaseId)}"></span> <b>${esc(d.name)}</b></button><span class="muted">${d.due?fmt(d.due):'No date'}</span><span>${m.total?`Requirements ${m.done}/${m.total} met ${wfBar(m.done,m.total)}${x?` <span class="chip c-w">⇢ ${x} external pending</span>`:''}`:'<span class="muted">No requirements linked</span>'}</span>${d.wfRework?`<span class="chip c-w" title="It relied on work that is being redone after a review (${esc(fmt(d.wfRework.at.slice(0,10)))})">↺ Review after rework <button type="button" class="x" data-wfdrw="${d.id}" aria-label="Mark ${esc(d.name)} as reviewed">×</button></span>`:''}${dlStatusChip(d)}<button class="btn sm ghost" data-act="panel-deliv" data-id="${d.id}">Requirements…</button></div>`}).join('')}</section>`;
  const mine=tasksOf(p.id),inPh=t=>ph==='_all'||taskPhaseId(t)===ph;
  const extra=mine.filter(t=>!t.wfStepId&&inPh(t)).length,hist=mine.filter(t=>t.wfStepId&&!wfLive(t)&&inPh(t)),rev=mine.filter(t=>t.wfReview);
  if(rev.length)h+=`<section class="wfdl"><h3>Changes of source to review</h3>${rev.map(t=>{const l=(t.wfModeLog||[]).slice(-1)[0];return `<div class="wfdl-r"><button class="plainbtn" data-act="panel-task" data-id="${t.id}"><b>${esc(t.name)}</b></button><span class="muted">${l?`${l.from==='externalInput'?'External input':'Internal'} → ${l.to==='externalInput'?'External input':'Internal'} · ${fmt(l.at.slice(0,10))}`:''}</span><span class="muted">Status, notes, links and evidence kept</span><button class="btn sm ghost" data-act="wf-reviewed" data-id="${t.id}">Mark reviewed</button></div>`}).join('')}</section>`;
  h+=`<p class="hint" style="margin-top:10px">${extra?`${plural(extra,'additional project task')} ${extra===1?'is':'are'} not part of the standard and not counted. `:''}${hist.length?`History (out of scope or retired, not counted): ${hist.map(t=>`<button class="linkbtn" data-act="panel-task" data-id="${t.id}">${esc(t.name)}</button>`).join(', ')}.`:''}</p>`;
  return h;
}
function wfExecCard(t,p){
  const s=wfStep(t.wfStepId),a=wfAvail(t),req=wfReqOf(t),ext=!wfIsInt(t),sel=ui.wfSel===s.id,cons=ext?wfConsumers(t):[],open=ui.wfExpT&&ui.wfExpT.has(t.id);
  return `<div class="wfc wfx a-${a.k}${ext?' ext':''}${sel?' sel':''}${open?' open':''}" id="wfc-${s.id}" data-wfc="${s.id}">
    <div class="wfx-h"><input type="checkbox" data-wfdone="${t.id}"${t.status==='Done'?' checked':''} aria-label="${ext?'Received and validated':'Completed'}: ${esc(t.name)}"><button class="plainbtn wfx-n" data-act="panel-task" data-id="${t.id}" data-wfsel="${s.id}">${ext?`<span class="wfx-ext">External input</span> ${esc(s.name)}`:esc(t.name)}</button></div>
    ${s.desc?`<div class="wfc-desc">${esc(s.desc)}</div>`:''}
    ${wfIsDec(s)&&!ext?wfAnswerHTML(t,s):''}
    ${!ext&&(s.ret||[]).length&&t.status==='Done'?`<div class="row"><button type="button" class="btn sm" data-wfsendback="${t.id}" title="Repeat the earlier work and the review (a new round)">↺ Send back for review…</button></div>`:''}
    <div class="wfx-m">${ext?'<span class="muted">Follow-up</span>':''}${personPicker('wfa-'+t.id,t.assignedToId,`data-ent="t" data-id="${t.id}" data-f="assignedToId" aria-label="${ext?'Internal follow-up':'Assignee'} of ${esc(t.name)}"`)}<span class="wfx-st">${TGLYPH[t.status]} ${esc(t.status)}</span></div>
    <div class="wfc-tg"><button type="button" class="linkbtn wfc-more" data-wfexpt="${t.id}" aria-expanded="${!!open}">${open?'Hide details':'Show details'}</button></div>
    ${open?`<div class="wfc-x"><div class="wfx-a"><span class="chip wfspec-c">${esc(wfSpecName(wfSpecOf(s)))}</span>${!ext&&(s.roleIds||[]).length?roleChips(s.roleIds):''} ${wfAvailChip(a)}${a.k==='blocked'?`<span class="muted"> · needs ${esc(wfMissText(a.miss))}</span>`:a.warn?`<span class="warnt"> · ${esc(a.warn)}</span>`:''}${t.due?`<span class="muted"> · ${ext?'required':'due'} ${fmt(t.due)}</span>`:''}${ext?`<span class="muted"> · ${t.wfConsultant?esc(t.wfConsultant):'consultant not set'} · needed by ${cons.length?cons.map(c=>esc(wfStep(c.wfStepId).name)).join(', '):'no current activity'}</span>`:''}</div>
    ${req.length?`<div class="wfx-r">${req.map(d=>`<button class="chip" data-act="panel-deliv" data-id="${d.id}" title="Required by ${esc(d.name)}">${esc(d.name)}</button>`).join('')}</div>`:''}<div class="row"><button class="btn sm ghost" data-wfgoto="${s.id}">Edit in Company workflow</button></div></div>`:''}</div>`;
}

/* the answer of a Decision / QA in this project: Pending, Yes or No (the standard defines question and outlets) */
function wfAnswerHTML(t,s){const a=t.wfAnswer||'pending',tg=id=>{const x=id&&wfStep(id);return x?esc(x.name):'not set'};
  const log=(t.wfAnswerLog||[]).filter(x=>x.to),hist=log.length?`<div class="wfans-h">${log.map(x=>`<span class="chip ans-${x.to}" title="${esc(fmt(x.at.slice(0,10)))}${x.note?' — '+esc(x.note):''}">R${x.round||1}: ${x.to==='yes'?'Yes':'No'}${x.note?' ✎':''}</span>`).join(' ')}</div>`:'';
  return `<div class="wfans${wfType(s)==='qa'?' qa':''}" role="group" aria-label="Answer of ${esc(s.name)}"><span class="wfans-q">${wfType(s)==='qa'?'<b class="qa-tag">QA</b> ':''}${esc(s.question||'Answer')}${(t.wfRound||1)>1?` <span class="muted">· round ${t.wfRound}</span>`:''}</span>
    ${[['pending','Pending'],['yes','Yes'],['no','No']].map(([k,l])=>`<button type="button" class="btn sm ans-${k}${a===k?' on':''}" data-wfans="${k}" data-tid="${t.id}" aria-pressed="${a===k}" title="${k==='yes'?'Continues with: '+tg(s.branches.yes):k==='no'?'Continues with: '+tg(s.branches.no):'No answer yet: what follows waits'}">${l}</button>`).join('')}${hist}</div>`}
/* ---------- Import activities (explicit, incremental) ---------- */
function openWfImport(pid,ph){
  const p=project(pid);if(!p)return;const phs=wfStdPhases(pid),sv=new Set(p.serviceIds||[]);
  const sel={};phs.forEach(id=>{const avail=wfSpecs().filter(x=>wfStd().steps.some(s=>!s.retired&&s.phaseId===id&&wfSpecOf(s)===x)),sc=(p.wfScope||{})[id];
    sel[id]={on:id===ph,specs:new Set(sc?sc.specs:avail.filter(x=>sv.has(x))),avail,suggested:!sc&&avail.some(x=>sv.has(x))}});
  ui.wi={pid,sel,dec:{},as:{}};
  openModal(`<form data-form="wf-import" data-pid="${pid}" id="wi" novalidate><div class="m-head"><div><div class="eyebrow"><span class="mono">${esc(p.code)}</span> · ${esc(p.name)}</div><h2>Import activities</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div><div id="wi-body">${wfImportBody()}</div></form>`,{wide:true,focus:'#wi-body input'});
}
function wfImportSel(){const w=ui.wi,o={};Object.entries(w.sel).forEach(([ph,v])=>{if(v.on)o[ph]=[...v.specs]});return o}
function wfImportBody(){
  const w=ui.wi,p=project(w.pid),R=wfPlan(p,wfImportSel(),w.dec),sc=p.wfScope||{};
  const row=(x,tag)=>`<li><span class="chip wfspec-c">${esc(wfSpecName(wfSpecOf(x.s||x)))}</span> <span>${esc((x.s||x).name)}</span> <small class="muted">${esc(phName((x.s||x).phaseId))} · ${WF_CAT[(x.s||x).cat]}</small>${tag||''}${x.consumers?` <small class="muted">· needed by ${x.consumers.map(c=>esc(c.name)).join(', ')}</small>`:''}</li>`;
  let h=`<p class="hint" style="margin-top:0">Choose the phases to import or update and, for each one, the specialties you do <b>internally</b>. Each phase is configured on its own. Requirements from specialties you don’t do become external inputs (one per piece of information, shared by every activity that needs it). Nothing existing is deleted or reset.</p>
  <div class="wi-ph">${Object.entries(w.sel).map(([ph,v])=>`<div class="wi-row${v.on?' on':''}"><label class="chk wi-pn"><input type="checkbox" data-wiph="${ph}"${v.on?' checked':''}><span><span class="sw" style="--c:${phColor(ph)}"></span> <b>${esc(phName(ph))}</b> <small class="muted">${sc[ph]?`imported · internal: ${sc[ph].specs.map(wfSpecName).join(', ')||'none'}`:'not imported'}</small></span></label>
    <div class="wi-sp" role="group" aria-label="Internal specialties for ${esc(phName(ph))}">${v.avail.map(x=>`<label class="chk"><input type="checkbox" data-wisp="${ph}" value="${x}"${v.specs.has(x)?' checked':''}${v.on?'':' disabled'}><span>${esc(wfSpecName(x))}</span></label>`).join('')}${v.suggested&&!sc[ph]?'<small class="muted">pre-selected from the project’s Services</small>':''}</div></div>`).join('')}</div>`;
  const any=Object.values(w.sel).some(v=>v.on)||Object.keys(w.dec).length||R.unres.length;
  h+=`<div class="wi-prev" aria-live="polite"><h3>Preview</h3>`;
  if(!any)h+=`<p class="muted">Select a phase to see what will be imported.</p>`;
  else{
    const sec=(title,list,cls,fn,note)=>list.length?`<section class="wi-s ${cls}"><h4>${title} <span class="muted">${list.length}</span></h4>${note?`<p class="hint" style="margin:0 0 4px">${note}</p>`:''}<ul>${list.map(fn).join('')}</ul></section>`:'';
    h+=sec('New internal activities',R.newInt,'new',x=>{const pr=wfPropose(p,x,'internal'),cur=w.as[x.id]!==undefined?w.as[x.id]:(pr.pid||'');
      return row(x).slice(0,-5)+`<span class="wi-resp">${(x.roleIds||[]).length?roleChips(x.roleIds):'<span class="muted">no role</span>'} → ${wfProposeSelect('data-wias',x.id,pr,cur)} ${wfProposeNote(pr,cur)}</span></li>`},'Responsible proposed from this project’s role mapping, then from active people with the activity’s specialty and role. You can change it or leave it unassigned.');
    h+=sec('External inputs required',[...R.newExt.map(x=>({...x,tag:' <span class="chip c-w">new</span>'})),...R.keepExt.map(x=>({...x,tag:' <span class="chip">existing, kept</span>'}))],'ext',x=>row(x,x.tag),'Information from specialties outside your internal scope. Their design activities are not imported.');
    h+=sec('Change of source (kept: status, notes, links, evidence)',[...R.toInt.map(x=>({...x,tag:' <span class="chip c-a">external → internal</span>'})),...R.toExt.map(x=>({...x,tag:' <span class="chip c-w">internal → external input</span>'}))],'chg',x=>row(x,x.tag),'The same record is reused and flagged for review.');
    h+=sec('Back in scope',R.backInt,'keep',x=>row(x));
    h+=sec('Leaving the internal scope (kept as history)',R.leaving,'leave',x=>row(x,` <span class="muted">· ${esc(x.t.status)}</span>`));
    h+=sec('Already imported (unchanged)',R.keepInt,'keep',x=>row(x),'Assignees, dates, statuses and evidence stay as they are.');
    /* requirements from phases that are not configured: pending ones and the ones already decided can always be (re)decided here */
    const decided=Object.keys(R.decide).map(id=>wfStep(id)).filter(s=>s&&!s.retired&&!R.scope[s.phaseId]),ext=new Map([...R.newExt,...R.keepExt,...R.toExt].map(x=>[x.s.id,x.consumers]));
    const rows=[...R.unres.map(u=>({s:u.s,consumers:u.consumers,v:'later'})),...decided.filter(s=>!R.unres.some(u=>u.s.id===s.id)).map(s=>({s,consumers:ext.get(s.id),v:R.decide[s.id]}))];
    h+=rows.length?`<section class="wi-s unres"><h4>Requirements from phases not configured <span class="muted">${R.unres.length?`${R.unres.length} pending resolution`:'all decided'}</span></h4><p class="hint" style="margin:0 0 4px">Required from a phase that isn’t configured for this project. Choose where each comes from; nothing is decided silently. “Pending resolution” stays visible in the project until you decide.</p><ul>${rows.map(u=>`<li>${row({s:u.s,consumers:u.consumers}).slice(4,-5)}${u.v==='later'?' <span class="chip c-d">Pending resolution</span>':''}<span class="wi-dec">${[['internal','Import internal activity'],['external','External input'],['later','Decide later']].map(([k,l])=>`<label class="chk"><input type="radio" name="dec-${u.s.id}" data-widec="${u.s.id}" value="${k}"${(w.dec[u.s.id]||u.v)===k?' checked':''}><span>${l}</span></label>`).join('')}</span></li>`).join('')}</ul></section>`:'';
  }
  const n=R.newInt.length+R.newExt.length,c=R.toInt.length+R.toExt.length+R.backInt.length+R.leaving.length;
  h+=`</div><div class="m-actions"><span class="muted" style="margin-right:auto">${n?`${plural(R.newInt.length,'activity','activities')} and ${plural(R.newExt.length,'external input')} will be created`:'No new records'}${c?` · ${plural(c,'change')}`:''}</span><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary" id="wi-ok"${any?'':' disabled'}>Import</button></div>`;
  return h;
}
function wfImportRefresh(focusSel){const b=document.getElementById('wi-body');if(!b)return;const sc=b.scrollTop;b.innerHTML=wfImportBody();b.scrollTop=sc;const f=focusSel&&document.querySelector(focusSel);f&&f.focus({preventScroll:true})}
document.addEventListener('change',e=>{const el=e.target;if(!el.closest||!el.closest('#wi')||!ui.wi)return;const w=ui.wi;
  if(el.dataset.wiph){w.sel[el.dataset.wiph].on=el.checked;wfImportRefresh(`[data-wiph="${el.dataset.wiph}"]`);return}
  if(el.dataset.wisp){const v=w.sel[el.dataset.wisp];el.checked?v.specs.add(el.value):v.specs.delete(el.value);v.suggested=false;wfImportRefresh(`[data-wisp="${el.dataset.wisp}"][value="${el.value}"]`);return}
  if(el.dataset.wias){w.as[el.dataset.wias]=el.value;wfImportRefresh(`[data-wias="${el.dataset.wias}"]`);return}
  if(el.dataset.widec){w.dec[el.dataset.widec]=el.value;wfImportRefresh(`[data-widec="${el.dataset.widec}"][value="${el.value}"]`);return}
},true);
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.form!=='wf-import')return;e.preventDefault();e.stopImmediatePropagation();
  const w=ui.wi,p=project(w.pid);if(!p)return;const sel=wfImportSel(),R=wfPlan(p,sel,w.dec);
  const asg={};R.newInt.forEach(s=>{const pr=wfPropose(p,s,'internal'),v=w.as[s.id]!==undefined?w.as[s.id]:(pr.pid||'');if(v&&person(v))asg[s.id]=v});
  wfApplyPlan(p,R,Object.keys(sel));
  R.newInt.forEach(s=>{const t=wfTask(p.id,s.id);if(t&&!t.assignedToId&&asg[s.id])t.assignedToId=asg[s.id]});
  save();closeModal(true);
  if(Object.keys(sel).length===1){prefs.wfPhase={...(prefs.wfPhase||{}),[p.id]:Object.keys(sel)[0]};savePrefs()}
  render();toast(`Imported: ${plural(R.newInt.length,'activity','activities')}, ${plural(R.newExt.length,'external input')}${R.toInt.length+R.toExt.length?`, ${plural(R.toInt.length+R.toExt.length,'change of source')} to review`:''}${R.leaving.length?`, ${R.leaving.length} kept as history`:''}. Existing work was kept.`)},true);


/* ===== app/27a-workflow-layout.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- workflow diagram: layout (presentation only — the logic stays in steps and "Depends on") ----------
   A layout belongs to a VIEW (a phase id, or "_all" for All phases in a project) and never holds structure:
     n: { <stepId>: { x, dy } }      x in diagram pixels; dy relative to the top of the block's lane. A reference
                                     from another phase is a visual instance of that view only.
     l: { <laneKey>: { h } }         lane heights when last arranged (minimum; the content always fits)
     z: { 1: x, 2: x }               where the Actions / Outputs zones started when last arranged (minimum)
     e: { "<from>><to>": { a:{side,t}, b:{side,t}, s:[…] } | { auto:true } }
                                     anchors of the arrow on its source (a) and target (b): side r|l|t|b and a
                                     relative position 0…1 along it; s = the editable orthogonal route (below)
     auto: true                      project only: ignore the standard's layout for this view
   Company workflow: std.layout[view] (draft → publish). Project: project.wfLayout[view] over the published one.
   Route s: alternating coordinates after the stub that leaves the source: the first one is an x when the arrow
   leaves sideways (r/l) and a y when it leaves from the top or bottom. y values are stored relative to a lane
   ({l,dy,y}) so routes follow their lanes. The route always ends with a stub that enters the target through its
   anchor, so the arrow keeps its direction. Layouts saved by Flowlace 1.1 (no anchors) mean the same thing. */
const WFL={W:196,H:84,GX:58,GY:12,LW:116,P:10,PT:30,PH:26,TOP:10,BOT:18,GAP:24,STUB:16,PAD:56,ZG:84,PG:112,ZMIN:40,ZFIT:64,PFIT:88,SNAP:6};
/* space between two zones (adjustable by dragging the zone boundary; stored per view as zg) */
const wfZG=(lay,z)=>{const v=lay&&lay.zg&&lay.zg[z];return typeof v==='number'&&v>=WFL.ZMIN?v:WFL.ZG};
/* the space before zone z, after a block of zone zn: what the user set by dragging that boundary, else the default
   (zones of a phase are numbered 0 Inputs, 1 Actions, 2 Outputs; in All phases phase i uses 3i, 3i+1, 3i+2) */
const wfZGap=(lay,z,zn)=>{const v=lay&&lay.zg&&lay.zg[z];if(typeof v==='number'&&v>=WFL.ZMIN)return v;return Math.floor(z/3)!==Math.floor(zn/3)?WFL.PG:WFL.ZG};
/* zoom of each view (a phase, All phases, a project's view) is kept apart */
const WFZ_MIN=0.25,WFZ_MAX=1.5;
const wfZoomOf=id=>{const m=prefs.wfZooms||{},z=+(id&&m[id]!=null?m[id]:prefs.wfZoom);return z>=WFZ_MIN&&z<=WFZ_MAX?z:1};
const wfZoom=()=>wfZoomOf(ui.wfDia&&ui.wfDia.id);
const WF_SIDES=['r','l','t','b'];
const wfNum=v=>typeof v==='number'&&isFinite(v)?Math.round(v*10)/10:null;
function wfSegsNorm(s){
  if(!Array.isArray(s)||!s.length||s.length>61)return null;const out=[];let prev=null;
  for(const v of s){const t=typeof v==='number'?'x':v&&typeof v==='object'?'y':null;if(!t||t===prev)return null;prev=t;
    if(t==='x'){const x=wfNum(v);if(x==null)return null;out.push(x)}else{const yy=wfNum(v.y);if(yy==null)return null;out.push({l:typeof v.l==='string'?v.l.slice(0,80):null,dy:wfNum(v.dy),y:yy})}}
  return out;
}
const wfAnchorNorm=a=>a&&WF_SIDES.includes(a.side)&&typeof a.t==='number'&&isFinite(a.t)?{side:a.side,t:Math.max(0,Math.min(1,Math.round(a.t*1000)/1000))}:null;
function wfLayNorm(v){
  if(!v||typeof v!=='object')return null;const o={n:{},l:{},e:{}};if(v.auto)o.auto=true;
  Object.entries(v.n||{}).forEach(([id,p])=>{const x=wfNum(p&&p.x),dy=wfNum(p&&p.dy);if(x!=null&&dy!=null&&id.length<=120)o.n[id]={x:Math.max(0,x),dy:Math.max(0,dy)}});
  Object.entries(v.l||{}).forEach(([l,p])=>{const h=wfNum(p&&p.h);if(h!=null&&h>0&&h<20000)o.l[l]={h}});
  const zk=k=>/^[1-9][0-9]?$/.test(k);   // 1–2 in a phase; up to 3 per phase in All phases
  if(v.zg&&typeof v.zg==='object'){const z={};Object.keys(v.zg).filter(zk).forEach(k=>{const x=wfNum(v.zg[k]);if(x!=null&&x>=WFL.ZMIN&&x<5000)z[k]=x});if(Object.keys(z).length)o.zg=z}
  if(v.z&&typeof v.z==='object'){const z={};Object.keys(v.z).filter(zk).forEach(k=>{const x=wfNum(v.z[k]);if(x!=null&&x>0)z[k]=x});if(Object.keys(z).length)o.z=z}
  Object.entries(v.e||{}).forEach(([k,p])=>{if(!/^[^>]{1,120}>[^>]{1,120}$/.test(k)||!p)return;if(p.auto){o.e[k]={auto:true};return}
    const x={},s=wfSegsNorm(p.s),a=wfAnchorNorm(p.a),b=wfAnchorNorm(p.b);if(s)x.s=s;if(a)x.a=a;if(b)x.b=b;if(s&&Array.isArray(p.f)&&p.f.length===4&&p.f.every(v=>typeof v==='number'&&isFinite(v)))x.f=p.f.map(Math.round);if(Object.keys(x).length)o.e[k]=x});
  return o.auto||o.z||o.zg||Object.keys(o.n).length||Object.keys(o.l).length||Object.keys(o.e).length?o:null;
}
function wfLayoutsNorm(x){const o={};if(!x||typeof x!=='object')return o;Object.entries(x).forEach(([k,v])=>{if(k.length<=600&&!/[<>"]/.test(k)){const n=wfLayNorm(v);if(n)o[k]=n}});return o}
/* ----- one layout per view: phase (or _global for All phases) + the selected specialties, in a fixed order -----
   "ph-sd" = all specialties; "ph-sd~sv-electrical+sv-hydraulics" = Electrical + Hydraulics, whatever the click order */
/* "...^decision+qa" = activity types shown (the type filter), also in a fixed order */
/* "...@ro-eng+_none" = responsibles shown (v1.9: roles in the Company workflow, people in a project); a filtered view
   keeps its own layout like the others. "^…" keys (the activity-type filter of 1.6–1.8) stay stored, unused. */
const wfViewKey=(base,specs,types,resp)=>base+(specs&&specs.length?'~'+[...new Set(specs)].sort().join('+'):'')+(types&&types.length?'^'+[...new Set(types)].sort().join('+'):'')+(resp&&resp.length?'@'+[...new Set(resp)].sort().join('+'):'');
const wfKeyBase=k=>String(k).split(/[~^@]/)[0];
const wfKeySpecs=k=>{const m=String(k).match(/~([^^@]*)/);return m?m[1].split('+').filter(Boolean):null};
const wfKeyTypes=k=>{const m=String(k).match(/\^([^@]*)/);return m?m[1].split('+').filter(Boolean):null};
const wfKeyResp=k=>{const m=String(k).match(/@(.*)$/);return m?m[1].split('+').filter(Boolean):null};
const wfFiltered=k=>/[~^@]/.test(String(k));

/* ----- which layout a diagram uses, and who may change it ----- */
const wfCanEditStd=()=>typeof SY==='undefined'||can('workflows.layout');   /* web: permission of the role in this company */
function wfLayCtx(c){
  if(!c)return null;
  /* a filtered view never saved yet starts from the visible part of the all-specialties view (see wfDeriveFor) */
  const dv=k=>{const d=ui.wfDerived&&ui.wfDerived[k];return d?d.lay:null};
  if(c.scope==='std'){const ed=wfEdit(),own=(ed.layout||{})[c.key]||null,id='std::'+c.key;
    return {...c,base:null,own:own||dv(id),derived:!own&&!!dv(id),canEdit:wfCanEditStd(),canLink:wfCanEditStd(),pub:(wfStd().layout||{})[c.key]||null}}
  const p=project(c.pid),own=((p&&p.wfLayout)||{})[c.key]||null,base=(wfStd().layout||{})[c.key]||null,id='proj:'+c.pid+':'+c.key;
  return {...c,base,own:own||(base?null:dv(id)),derived:!own&&!base&&!!dv(id),canEdit:!!p&&wfCanEditStd()&&canProj(p.id),canLink:false};
}
const wfCtxId=cx=>cx.scope+':'+(cx.pid||'')+':'+cx.key;
function wfLayEff(cx){
  const b=cx.own&&cx.own.auto?null:cx.base,w=cx.own||{},m=(a,c)=>({...(a||{}),...(c||{})});
  const e=m(b&&b.e,w.e);Object.keys(e).forEach(k=>{if(e[k]&&e[k].auto)delete e[k]});
  return {n:m(b&&b.n,w.n),l:m(b&&b.l,w.l),z:m(b&&b.z,w.z),zg:m(b&&b.zg,w.zg),e};
}
/* zones: Inputs → Actions → Outputs; references from other phases share the Inputs zone */
const wfZone=n=>n.lane==='_ref'?0:n.cat==='input'?0:n.cat==='action'?1:2;

/* ----- geometry ----- */
function wfGeom(nodes,o,lay){
  const {W,H,GX,GY,LW,P,TOP,BOT}=WFL,PT=WFL.PT+(o.phases?WFL.PH:0),X0=LW+P,ids=new Set(nodes.map(n=>n.id)),by=new Map(nodes.map(n=>[n.id,n]));
  /* All phases: one column of zones per phase, in the company's phase order */
  const pz=n=>o.phases?Math.max(0,o.phases.indexOf(n.ph)):0,nz=o.phases?o.phases.length*3:3;
  const deps=n=>[...new Set([...(n.deps||[]),...(n.cin||[]).filter(l=>!l.back).map(l=>l.from)])].filter(d=>ids.has(d)),Z=new Map(nodes.map(n=>[n.id,pz(n)*3+wfZone(n)]));
  const conflict=(d,n)=>Z.get(d)>Z.get(n);
  /* sub-column inside a zone: after its predecessors of the same zone */
  const sub=new Map(),sb=(n,stack=new Set())=>{if(sub.has(n.id))return sub.get(n.id);if(stack.has(n.id))return 0;stack.add(n.id);const ds=deps(n).filter(d=>Z.get(d)===Z.get(n.id));const r=ds.length?Math.max(...ds.map(d=>sb(by.get(d),stack)+1)):0;stack.delete(n.id);sub.set(n.id,r);return r};
  nodes.forEach(n=>sb(n));
  const order=wfSpecs(o.std).concat(['_ref']),lanes=[...new Set(nodes.map(n=>n.lane))].sort((a,b)=>order.indexOf(a)-order.indexOf(b));
  const rel=new Map(),placed=new Map(lanes.map(l=>[l,[]]));
  const hit=(a,b)=>a.x<b.x+W+8&&b.x<a.x+W+8&&a.dy<b.dy+H+GY&&b.dy<a.dy+H+GY;
  nodes.forEach(n=>{const m=lay.n[n.id];if(m){const r={x:Math.max(X0,m.x),dy:Math.max(TOP,m.dy),manual:true};rel.set(n.id,r);placed.get(n.lane).push(r)}});
  const auto=nodes.filter(n=>!rel.has(n.id)).map((n,i)=>({n,i})).sort((a,b)=>Z.get(a.n.id)-Z.get(b.n.id)||sub.get(a.n.id)-sub.get(b.n.id)||lanes.indexOf(a.n.lane)-lanes.indexOf(b.n.lane)||a.i-b.i).map(x=>x.n);
  const zoneStart=z=>{let s=z===0?X0:Math.max(X0,(lay.z&&lay.z[z])||0);nodes.forEach(n=>{const zn=Z.get(n.id);if(zn<z&&rel.has(n.id))s=Math.max(s,rel.get(n.id).x+W+wfZGap(lay,z,zn))});return s};
  /* an arranged view (blocks placed by the user): an activity without a place gets a FREE SLOT in its lane and zone;
     nothing else moves. Only a view without any arrangement is laid out automatically (as Auto layout does). */
  if(rel.size)auto.forEach(n=>{const p=wfSlot(n,{nodes,Z,rel,placed,lay,deps,conflict,zoneStart,hit});rel.set(n.id,p);placed.get(n.lane).push(p)});
  else auto.forEach(n=>{const z=Z.get(n.id);let x=zoneStart(z);
    deps(n).forEach(d=>{if(!conflict(d,n.id)&&rel.has(d))x=Math.max(x,rel.get(d).x+W+GX)});
    const ys=deps(n).filter(d=>rel.has(d)&&by.get(d).lane===n.lane).map(d=>rel.get(d).dy),p={x,dy:ys.length?Math.max(TOP,Math.round(ys.reduce((a,c)=>a+c,0)/ys.length)):TOP};
    let g=0;const pl=placed.get(n.lane);while(pl.some(q=>hit(p,q))&&g++<200)p.dy+=H+GY;if(p.dy!==TOP&&!ys.length){p.dy=TOP;g=0;while(pl.some(q=>hit(p,q))&&g++<200)p.dy+=H+GY}
    rel.set(n.id,p);pl.push(p)});
  /* the zones of a phase are common to every visible lane: Inputs → Actions → Outputs. When the positions kept for this
     view leave a zone starting before the previous one ends (inherited coordinates, a lane that needs more room), that
     zone and the following ones move right by the minimum needed — inside each zone, relative positions and every
     vertical position stay. So no boundary crosses a card and no card is half outside its zone. */
  const zsh=new Map();
  for(let z=1;z<nz;z++){let pm=-Infinity,mn=Infinity;nodes.forEach(n=>{const zn=Z.get(n.id),r=rel.get(n.id);if(zn<z)pm=Math.max(pm,r.x+W);else if(zn===z)mn=Math.min(mn,r.x)});
    if(pm>-Infinity&&mn<Infinity&&mn<pm+WFL.ZMIN){const d=Math.round(pm+WFL.ZMIN-mn);nodes.forEach(n=>{if(Z.get(n.id)>=z){rel.get(n.id).x+=d;zsh.set(n.id,(zsh.get(n.id)||0)+d)}})}}
  const bands=lanes.map(l=>{const ln=nodes.filter(n=>n.lane===l),content=Math.max(H,...ln.map(n=>rel.get(n.id).dy+H))+BOT;return {l,content,h:Math.max(content,(lay.l[l]&&lay.l[l].h)||0)}});
  let y=PT;bands.forEach(b=>{b.y=y;y+=b.h+GY});
  const bandOf=new Map(bands.map(b=>[b.l,b])),pos=new Map();
  nodes.forEach(n=>{const r=rel.get(n.id),b=bandOf.get(n.lane);pos.set(n.id,{x:r.x,y:b.y+r.dy,dy:r.dy,manual:!!r.manual})});
  /* zones as they are now (for the Outputs separator, insertion and dragging) */
  const zr=Array.from({length:nz},(_,z)=>z).map(z=>{const xs=nodes.filter(n=>Z.get(n.id)===z).map(n=>pos.get(n.id).x);return xs.length?{min:Math.min(...xs),max:Math.max(...xs)+W}:null});
  const prevMax=z=>{let m=null;for(let k=0;k<z;k++)if(zr[k])m=Math.max(m==null?-Infinity:m,zr[k].max);return m};
  const zb={};for(let z=1;z<nz;z++){const pm=prevMax(z);if(zr[z]&&pm!=null)zb[z]=Math.round((pm+zr[z].min)/2)}
  const sep=!o.phases&&zb[2]!=null?zb[2]:null;
  /* edges: anchors, then routes */
  /* Decision / QA outlets: the link to the Yes / No target carries its branch (and, in a project, whether it was taken) */
  /* arrows: normal dependencies, then Decision / QA outlets and review returns (a return goes back: it is drawn around) */
  const edges=[],seenK=new Set(),push=(d,n,l)=>{const k=d+'>'+n.id;if(seenK.has(k))return;seenK.add(k);const c=lay.e[k]||{},br=l?l.b:null,ans=by.get(d).ans,back=!!(l&&l.back);
    edges.push({k,a:d,b:n.id,cross:by.get(d).lane!==n.lane,ref:!!by.get(d).ref,conflict:!back&&conflict(d,n.id),sa:c.a||null,sb:c.b||null,man:c.s||null,fp:c.f||null,branch:br,back,taken:(br==='yes'||br==='no')&&ans?ans===br:null})};
  nodes.forEach(n=>{(n.deps||[]).filter(d=>ids.has(d)).forEach(d=>push(d,n,null));(n.cin||[]).filter(l=>ids.has(l.from)).forEach(l=>push(l.from,n,l))});
  const cy=id=>pos.get(id).y+H/2,outs=new Map(),ins=new Map();
  /* every arrow keeps its slot on the side, so adjusting one arrow never shifts the automatic ones */
  edges.forEach(e=>{(outs.get(e.a)||outs.set(e.a,[]).get(e.a)).push(e);(ins.get(e.b)||ins.set(e.b,[]).get(e.b)).push(e)});
  const spread=(list,e,other)=>{const s=[...list].sort((p,q)=>cy(p[other])-cy(q[other])||(p[other]<q[other]?-1:1)),i=s.indexOf(e),n=s.length;return n===1?.5:(14+(H-28)*i/(n-1))/H};
  const rects=nodes.map(n=>({id:n.id,...pos.get(n.id)})),usedV=[],usedH=[];
  /* an arrow without a stored anchor never lands on the anchor kept by another arrow on the same side of a card */
  const freeT=(id,side,t,self)=>{const used=[];edges.forEach(x=>{if(x===self)return;if(x.a===id&&x.sa&&x.sa.side===side)used.push(x.sa.t);if(x.b===id&&x.sb&&x.sb.side===side)used.push(x.sb.t)});
    if(!used.length||used.every(u=>Math.abs(u-t)>=0.08))return t;let best=t,bd=Infinity;const lo=14/H,hi=1-14/H;
    for(let k=0;k<=24;k++){const c=lo+(hi-lo)*k/24;if(used.some(u=>Math.abs(u-c)<0.08))continue;const dd=Math.abs(c-t);if(dd<bd){bd=dd;best=c}}return best};
  const yRes=v=>{if(typeof v==='number')return v;const b=v.l&&bandOf.get(v.l);return b&&v.dy!=null?b.y+v.dy:v.y};
  const sortE=[...edges].sort((p,q)=>pos.get(p.a).x-pos.get(q.a).x||cy(p.a)-cy(q.a)||cy(p.b)-cy(q.b));
  sortE.forEach(e=>{const A=pos.get(e.a),B=pos.get(e.b);
    e.A=e.sa||(e.back?{side:'b',t:e.branch==='ret'?0.62:0.5}:e.branch==='yes'?{side:'r',t:0.5}:e.branch==='no'?{side:'b',t:0.5}:{side:'r',t:spread(outs.get(e.a),e,'b')});
    e.B=e.sb||(e.back?{side:'b',t:0.38}:{side:'l',t:spread(ins.get(e.b),e,'a')});
    if(!e.sa)e.A={...e.A,t:freeT(e.a,e.A.side,e.A.t,e)};if(!e.sb)e.B={...e.B,t:freeT(e.b,e.B.side,e.B.t,e)};
    const S=wfAnchorPt(A,e.A,0,wfShapeOf(by.get(e.a))),E=wfAnchorPt(B,e.B,2,wfShapeOf(by.get(e.b))),S0=wfOut(S,e.A.side),E0=wfOut(E,e.B.side,true),hz=e.A.side==='r'||e.A.side==='l';
    let coords,manual=false;
    const auto=()=>wfAutoRoute(S0,E0,hz,e.B.side==='r'||e.B.side==='l',rects,[e.a,e.b],bands,usedV,usedH);
    if(e.man&&e.man.length&&(typeof e.man[0]==='number')===hz){const sh=(zsh.get(e.a)||0)===(zsh.get(e.b)||0)?zsh.get(e.a)||0:0;coords=e.man.map((v,i)=>typeof v==='number'?v+(((i%2===0)===hz)?sh:0):yRes(v));manual=true;
      /* a stored (rounded) coordinate at the level of an end takes that level exactly: no micro step at the ends */
      coords=coords.map((v,i)=>{const isX=(i%2===0)===hz;for(const P of [S0,E0]){const w=isX?P.x:P.y;if(Math.abs(v-w)<0.75)return w}return v});
      /* a manual route that now crosses a block (its blocks moved) is recalculated; its anchors are kept */
      const ra=rel.get(e.a),rb=rel.get(e.b),same=e.fp&&e.fp[0]===Math.round(ra.x)&&e.fp[1]===Math.round(ra.dy)&&e.fp[2]===Math.round(rb.x)&&e.fp[3]===Math.round(rb.dy);
      if(!same&&wfCrosses(wfRoutePts(S,S0,coords,E0,E,hz).pts,rects,[e.a,e.b])){const c2=auto();if(!wfCrosses(wfRoutePts(S,S0,c2,E0,E,hz).pts,rects,[e.a,e.b])){coords=c2;e.adapted=true}}}
    else coords=auto();
    const r=wfRoutePts(S,S0,coords,E0,E,hz);
    r.pts.forEach((p,j)=>{if(j<1||j>=r.pts.length-2)return;const q=r.pts[j+1];if(p[0]===q[0])usedV.push({x:p[0],lo:Math.min(p[1],q[1]),hi:Math.max(p[1],q[1])});else usedH.push({y:p[1],lo:Math.min(p[0],q[0]),hi:Math.max(p[0],q[0])})});
    Object.assign(e,{S,E,S0,E0,hz,coords,pts:r.pts,ctrl:r.ctrl,manual})});
  /* the drawing's real extent: blocks, arrows and their bends (a bend dragged below the last lane is not cut) */
  const wd=Math.max(X0+W+P,...rects.map(r=>r.x+W),...edges.flatMap(e=>e.pts.map(p=>p[0])))+WFL.PAD,ht=Math.max(y-GY+P,...edges.flatMap(e=>e.pts.map(p=>p[1]+P+8)));
  return {pos,bands,bandOf,edges,wd:Math.round(wd),ht:Math.round(ht),by,Z,zr,zb,sep,nz,phases:o.phases||null,conflicts:edges.filter(e=>e.conflict)};
}
function wfSlot(n,c){
  const {W,H,GX,GY,GAP,TOP,BOT,LW,P}=WFL,{nodes,Z,rel,placed,lay,deps,conflict,zoneStart,hit}=c,z=Z.get(n.id),pl=placed.get(n.lane);
  /* where it may go: after the earlier zones and what it needs; before the later zones and what needs it */
  let lo=zoneStart(z),hi=Infinity;
  deps(n).forEach(d=>{if(!conflict(d,n.id)&&rel.has(d))lo=Math.max(lo,rel.get(d).x+W+GAP)});
  nodes.forEach(m=>{const q=rel.get(m.id);if(!q||m.id===n.id)return;const zm=Z.get(m.id);
    if(zm>z)hi=Math.min(hi,q.x-wfZGap(lay,zm,z)-W);
    if((m.deps||[]).includes(n.id)&&zm>=z)hi=Math.min(hi,q.x-W-GAP)});
  const laneH=Math.max(H+BOT,(lay.l[n.lane]&&lay.l[n.lane].h)||0,...pl.map(q=>q.dy+H+BOT));
  const xs=new Set([lo]),ys=new Set([TOP]);
  rel.forEach((q,id)=>{if(Z.get(id)===z){xs.add(q.x);xs.add(q.x+W+GX)}});
  pl.forEach(q=>{ys.add(q.dy);ys.add(q.dy+H+GY)});
  const hint=lay.hint&&lay.hint.id===n.id?lay.hint:null,ref=deps(n).filter(d=>rel.has(d)&&c.nodes.find(m=>m.id===d&&m.lane===n.lane)).map(d=>rel.get(d).dy);
  const prefDy=ref.length?ref.reduce((a,b)=>a+b,0)/ref.length:TOP;
  let best=null;
  for(const x0 of xs)for(const dy of ys){const x=Math.round(x0);if(x<LW+P)continue;
    const inZone=x>=lo-0.5&&(x<=hi+0.5||hi<lo);if(!inZone)continue;if(hi<lo&&x!==Math.round(lo))continue;
    const p={x,dy:Math.round(dy)};if(pl.some(q=>hit(p,q)))continue;
    /* no growth of the lane = no other block moves on screen; otherwise the smallest growth */
    const grow=Math.max(0,p.dy+H+BOT-laneH);let sc=(grow?100000+grow*10:0)+(x-lo)+Math.abs(p.dy-prefDy)*0.6;
    if(hint){const by=hint.bandY&&hint.bandY[n.lane],ay=by!=null?by+p.dy:null,vis=x>=hint.x0&&x+W<=hint.x1&&(ay==null||(ay>=hint.y0&&ay+H<=hint.y1));if(!vis)sc+=20000}
    if(!best||sc<best.sc)best={sc,p}}
  if(best)return best.p;
  /* nothing free in the candidates: below the lowest block of its lane */
  return {x:Math.round(Math.max(lo,LW+P)),dy:Math.max(TOP,...pl.map(q=>q.dy+H+GY))};
}
function wfCrosses(pts,rects,skip){const {W,H}=WFL;for(let j=1;j<pts.length-2;j++){const a=pts[j],b=pts[j+1],lx=Math.min(a[0],b[0]),hx=Math.max(a[0],b[0]),ly=Math.min(a[1],b[1]),hy=Math.max(a[1],b[1]);
  if(rects.some(r=>!skip.includes(r.id)&&hx>r.x+2&&lx<r.x+W-2&&hy>r.y+2&&ly<r.y+H-2))return true}return false}
/* a point on a side of a block; mode 2 = the arrow tip (2 px outside) */
/* the outline of each shape: arrows start and end ON it (rhombus sides, slanted parallelogram sides, wavy document bottom) */
const WF_SK=14;
/* the shape comes ONLY from the activity type chosen (never from the category, a name or being a requirement) */
/* the wavy bottom of a document card: y of the drawn curve at a given x (same Béziers as wfShapePath) */
function wfDocWaveY(x){const {W,H}=WFL,segs=[[[W-1,H-10],[W*0.75,H-22],[W*0.6,H+4],[W/2,H-8]],[[W/2,H-8],[W*0.38,H-18],[W*0.2,H+2],[1,H-6]]];
  const bz=(P,u,i)=>(1-u)**3*P[0][i]+3*(1-u)**2*u*P[1][i]+3*(1-u)*u*u*P[2][i]+u**3*P[3][i];
  const P=x>=W/2?segs[0]:segs[1];x=Math.max(1,Math.min(W-1,x));let lo=0,hi=1;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(bz(P,m,0)>x)lo=m;else hi=m}return bz(P,(lo+hi)/2,1)}
function wfShapeOf(n){const t=(n&&n.type)||'normal';return t==='decision'||t==='qa'?'diamond':t==='document'?'doc':t==='info'?'para':'rect'}
function wfShapePath(sh){const {W,H}=WFL,k=WF_SK;return sh==='diamond'?`M${W/2},1 L${W-1},${H/2} L${W/2},${H-1} L1,${H/2} Z`:sh==='para'?`M${k},1 L${W-1},1 L${W-k},${H-1} L1,${H-1} Z`:sh==='doc'?`M1,1 L${W-1},1 L${W-1},${H-10} C${W*0.75},${H-22} ${W*0.6},${H+4} ${W/2},${H-8} C${W*0.38},${H-18} ${W*0.2},${H+2} 1,${H-6} Z`:`M1,1 H${W-1} V${H-1} H1 Z`}
function wfAnchorPt(p,a,off,sh){const {W,H}=WFL,t=a.t,hw=W/2,hh=H/2;
  if(sh==='diamond')switch(a.side){case 'l':{const y=t*H;return {x:p.x+hw*Math.abs(y-hh)/hh-off,y:p.y+y}}case 'r':{const y=t*H;return {x:p.x+W-hw*Math.abs(y-hh)/hh+off,y:p.y+y}}
    case 't':{const x=t*W;return {x:p.x+x,y:p.y+hh*Math.abs(x-hw)/hw-off}}default:{const x=t*W;return {x:p.x+x,y:p.y+H-hh*Math.abs(x-hw)/hw+off}}}
  if(sh==='para'){if(a.side==='l')return {x:p.x+WF_SK*(1-t)-off,y:p.y+t*H};if(a.side==='r')return {x:p.x+W-WF_SK*t+off,y:p.y+t*H}}
  if(sh==='doc'&&a.side==='b')return {x:p.x+t*W,y:p.y+wfDocWaveY(t*W)+off};
  switch(a.side){case 'l':return {x:p.x-off,y:p.y+t*H};case 't':return {x:p.x+t*W,y:p.y-off};case 'b':return {x:p.x+t*W,y:p.y+H+off};default:return {x:p.x+W+off,y:p.y+t*H}}}
function wfOut(P,side,end){const s=WFL.STUB,o=side==='l'?{x:P.x-s,y:P.y,dx:1,dy:0}:side==='t'?{x:P.x,y:P.y-s,dx:0,dy:1}:side==='b'?{x:P.x,y:P.y+s,dx:0,dy:-1}:{x:P.x+s,y:P.y,dx:-1,dy:0};if(!end){o.dx=-o.dx;o.dy=-o.dy}return o}
/* points of a route; ctrl[j] = index of the coordinate that places segment j (only those can be dragged) */
function wfRoutePts(S,S0,coords,E0,E,hz){
  const pts=[[S.x,S.y],[S0.x,S0.y]],ctrl=[];let cx=S0.x,cy=S0.y,h=hz;
  coords.forEach((v,i)=>{if(h)cx=v;else cy=v;pts.push([cx,cy]);ctrl[pts.length-1]=i;h=!h});
  if(h){pts.push([E0.x,cy]);pts.push([E0.x,E0.y])}else{pts.push([cx,E0.y]);pts.push([E0.x,E0.y])}
  pts.push([E.x,E.y]);return {pts,ctrl};
}
/* automatic orthogonal route: a few candidate shapes, the one that crosses no block and shares the least wins */
function wfAutoRoute(S0,E0,hz,ez,rects,skip,bands,usedV,usedH){
  const {W,H,GY}=WFL,rng=(a,b,step)=>{const lo=Math.min(a,b),hi=Math.max(a,b),mid=Math.round((lo+hi)/2),o=[mid];for(let d=step;d<=hi-lo;d+=step){if(mid-d>=lo)o.push(mid-d);if(mid+d<=hi)o.push(mid+d)}return o.slice(0,24)};
  const cand=[[]],xs=rng(S0.x,E0.x,8),ys=rng(S0.y,E0.y,8);
  const chY=[...new Set([...bands.flatMap(b=>[b.y-GY/2,b.y+b.h+GY/2]),...ys,Math.max(S0.y,E0.y)+H/2+8,Math.min(S0.y,E0.y)-H/2-8])];
  const chX=[...new Set([...xs,Math.max(S0.x,E0.x)+24,Math.min(S0.x,E0.x)-24])];
  if(hz){xs.forEach(x=>cand.push([x]));chY.forEach(y=>cand.push([S0.x,y]));chY.forEach(y=>cand.push([S0.x,y,E0.x]));chY.forEach(y=>chX.slice(0,6).forEach(x=>cand.push([x,y])))}
  else{ys.forEach(y=>cand.push([y]));chX.forEach(x=>cand.push([S0.y,x]));chX.forEach(x=>cand.push([S0.y,x,E0.y]));chY.forEach(y=>chX.slice(0,6).concat(chX.slice(-2)).forEach(x=>cand.push([y,x])))}
  const cross=(a,b)=>rects.filter(r=>{const lx=Math.min(a[0],b[0]),hx=Math.max(a[0],b[0]),ly=Math.min(a[1],b[1]),hy=Math.max(a[1],b[1]);return hx>r.x+2&&lx<r.x+W-2&&hy>r.y+2&&ly<r.y+H-2}).length;
  let best=null,bs=Infinity;
  for(const c of cand){const {pts}=wfRoutePts(S0,S0,c,E0,E0,hz);let sc=0,bends=0,len=0;
    for(let j=1;j<pts.length-1;j++){const a=pts[j],b=pts[j+1];if(a[0]===b[0]&&a[1]===b[1])continue;len+=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);bends++;
      sc+=cross(a,b)*1000;
      if(a[0]===b[0])sc+=usedV.filter(u=>Math.abs(u.x-a[0])<6&&Math.max(a[1],b[1])>u.lo+2&&Math.min(a[1],b[1])<u.hi-2).length*160;
      else sc+=usedH.filter(u=>Math.abs(u.y-a[1])<6&&Math.max(a[0],b[0])>u.lo+2&&Math.min(a[0],b[0])<u.hi-2).length*120}
    /* prefer approaching the target's entry point in the direction the arrow will keep */
    const q=pts.filter((v,i)=>i===0||v[0]!==pts[i-1][0]||v[1]!==pts[i-1][1]);
    if(q.length>1){const a=q[q.length-2],t=q[q.length-1];if(ez?(a[1]===t[1]&&Math.sign(t[0]-a[0])===-E0.dx):(a[0]===t[0]&&Math.sign(t[1]-a[1])===-E0.dy))sc+=600;
      const f=q[1];if(hz?(f[1]===S0.y&&Math.sign(f[0]-S0.x)===-S0.dx):(f[0]===S0.x&&Math.sign(f[1]-S0.y)===-S0.dy))sc+=600}
    sc+=len+bends*18;if(sc<bs){bs=sc;best=c}}
  return best||[];
}
const wfPathD=(pts,round)=>{const p=pts.filter((q,i)=>i===0||q[0]!==pts[i-1][0]||q[1]!==pts[i-1][1]);if(!round||p.length<3)return 'M'+p.map(q=>Math.round(q[0])+','+Math.round(q[1])).join(' L');
  let d='M'+p[0].map(Math.round).join(',');for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1],r=Math.min(7,Math.hypot(b[0]-a[0],b[1]-a[1])/2,Math.hypot(c[0]-b[0],c[1]-b[1])/2),u=[(a[0]-b[0]),(a[1]-b[1])],v=[(c[0]-b[0]),(c[1]-b[1])],lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1;
    d+=` L${Math.round(b[0]+u[0]/lu*r)},${Math.round(b[1]+u[1]/lu*r)} Q${Math.round(b[0])},${Math.round(b[1])} ${Math.round(b[0]+v[0]/lv*r)},${Math.round(b[1]+v[1]/lv*r)}`}
  return d+` L${p[p.length-1].map(Math.round).join(',')}`};
/* a y position stored relative to the lane it falls in */
function wfYObj(yy,G){const b=G.bands.find(b=>yy>=b.y-WFL.GY&&yy<=b.y+b.h+WFL.GY)||G.bands.reduce((m,b)=>!m||Math.abs(b.y-yy)<Math.abs(m.y-yy)?b:m,null);return b?{l:b.l,dy:Math.round(yy-b.y),y:Math.round(yy)}:{l:null,dy:null,y:Math.round(yy)}}
const wfCoordsStore=(e,coords,G)=>coords.map((v,i)=>((i%2===0)===e.hz)?Math.round(v):wfYObj(v,G));
/* where the two blocks were when the route was placed: a route is only re-routed if they moved since */
function wfFP(e,G,own){const p=id=>own&&own.n&&own.n[id]?own.n[id]:G.pos.get(id),a=p(e.a),b=p(e.b);return [Math.round(a.x),Math.round(a.dy),Math.round(b.x),Math.round(b.dy)]}

/* ----- rendering ----- */
function wfDiagram(nodes,o){
  if(!nodes.length){ui.wfDia=o.ctx?{nodes:[],o,cx:wfLayCtx(o.ctx),id:wfCtxId(wfLayCtx(o.ctx)),G:null}:null;return `<div class="wfdia${ui.wfFs?' fs':''}" data-wfdia>${ui.wfFs&&o.fsHead?`<div class="wffs-head">${o.fsHead}</div>`:''}${o.ctx?wfLayBar(wfLayCtx(o.ctx),null):''}<div class="wfd-empty">${o.empty||'Nothing to show for this selection.'}</div></div>`}
  wfDeriveFor(nodes,o);
  const cx=wfLayCtx(o.ctx),lay=cx?wfLayEff(cx):{n:{},l:{},z:{},e:{}},G=wfGeom(nodes,o,lay);
  ui.wfDia={nodes,o,cx,id:cx?wfCtxId(cx):null,G};
  if(ui.wfEdge&&!G.edges.some(e=>e.k===ui.wfEdge))ui.wfEdge=null;
  if(ui.wfMenu&&!G.pos.has(ui.wfMenu))ui.wfMenu=null;
  ui.wfMulti=(ui.wfMulti||[]).filter(id=>G.pos.has(id));
  const {W,H,LW}=WFL,sel=ui.wfSel,lab=l=>l==='_ref'?'Other phases':wfSpecName(l),can=!!(cx&&cx.canEdit),editing=!!(can&&ui.wfLayEdit),z=wfZoom();
  const bandH=G.bands.map(b=>`<div class="wfl" data-lane="${esc(b.l)}" style="top:${b.y}px;height:${b.h}px;width:${G.wd}px"><span class="wfl-n" style="width:${LW-14}px">${esc(lab(b.l))}${o.extLanes&&o.extLanes.has(b.l)?'<small>external / reference</small>':''}${b.l==='_ref'?'<small>references · Inputs zone</small>':''}</span></div>`).join('');
  const ms=new Set(ui.wfMulti),ref0=ui.wfMulti[0],conn=ui.wfConn&&ui.wfConn.from;
  const nodesH=nodes.map(n=>{const {x,y}=G.pos.get(n.id),sh=wfShapeOf(n),ty=n.type||'normal';return `<button class="wfn c-${n.cat} sh-${sh} t-${ty}${n.cls?' '+n.cls:''}${sel===n.id?' sel':''}${ms.has(n.id)?' multi':''}${ref0===n.id&&ms.size>1?' mref':''}${conn===n.id?' conn-from':''}" id="wfn-${n.id}" data-act="wf-node" data-id="${n.id}"${n.tid?` data-tid="${n.tid}"`:''} style="left:${x}px;top:${y}px;width:${W}px;height:${H}px" aria-pressed="${sel===n.id}" title="${esc(n.title||n.name)}${can?' — drag to arrange':''}">
    ${sh!=='rect'?`<svg class="wfn-sh" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${wfShapePath(sh)}"/></svg>`:''}${ty==='qa'?'<span class="wfn-qa">QA</span>':''}<span class="wfn-k">${esc(n.kind)}</span><span class="wfn-n">${esc(n.name)}</span>${n.sub?`<span class="wfn-s">${esc(n.sub)}</span>`:''}${n.pend?`<span class="wfn-pend" title="${esc(n.pend)}">⚠ ${esc(n.pend)}</span>`:''}${n.ans!==undefined&&(ty==='decision'||ty==='qa')?`<span class="wfn-ans a-${n.ans||'pending'}">${n.ans==='yes'?'Yes':n.ans==='no'?'No':'Pending'}</span>`:''}${ref0===n.id&&ms.size>1?'<span class="wfn-ref">Reference</span>':''}${editing&&cx.canLink?`<span class="wfconn" data-wfconn="${n.id}" title="Drag to another activity: it will depend on this one"></span>`:''}</button>`}).join('');
  const mk=(id,c)=>`<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="${c}"/></marker>`;
  /* a small menu next to the selected block (Company workflow): edit it without leaving the diagram */
  let menu='';if(ui.wfMenu&&cx&&cx.scope==='std'){const q=G.pos.get(ui.wfMenu),right=q.x+W+190<G.wd||q.x<200;menu=`<div class="wfmenu" role="menu" aria-label="Activity" style="left:${right?q.x+W+8:q.x-188}px;top:${q.y}px">${cx.canLink?`<button type="button" role="menuitem" data-wflay="menu-prereq">Add prerequisites…</button>`:''}${cx.canLink&&(['decision','qa'].includes((G.by.get(ui.wfMenu)||{}).type))?`<button type="button" role="menuitem" data-wflay="menu-yes">Set Yes outlet…</button><button type="button" role="menuitem" data-wflay="menu-no">Set No outlet…</button>`:''}<button type="button" role="menuitem" data-wflay="menu-details">Show details…</button><button type="button" role="menuitem" class="muted" data-wflay="menu-close">Close</button></div>`}
  const out=`<div class="wfdia${ui.wfFs?' fs':''}" data-wfdia>${ui.wfFs&&o.fsHead?`<div class="wffs-head">${o.fsHead}</div>`:''}${cx?wfLayBar(cx,G):''}<div class="wfd-wrap${editing?' editing':''}${can?' can-arrange':''}${ui.wfConn||ui.wfRecon?' connecting':''}" role="group" aria-label="Workflow diagram" data-wfctx="${esc(ui.wfDia.id||'')}"><div class="wfd-zoom" style="width:${Math.ceil(G.wd*z)}px;height:${Math.ceil(G.ht*z)}px"><div class="wfd${G.phases?' glob':''}" style="width:${G.wd}px;height:${G.ht}px;transform:scale(${z})">${wfZonesHTML(G,cx,editing)}${bandH}<svg class="wfsvg" width="${G.wd}" height="${G.ht}"><defs>${mk('wfarrow','wfe-h')}${mk('wfarrowh','wfe-hh')}${mk('wfarrowx','wfe-hx')}${mk('wfarrowc','wfe-hc')}${mk('wfarrowy','wfe-hy')}${mk('wfarrown','wfe-hn')}${mk('wfarrowr','wfe-hr')}</defs><g class="wfe-g">${wfEdgesSVG(G,can)}</g><g class="wfe-tmp"></g></svg>${nodesH}${wfHdLayer(G)}<div class="wfguides"></div><div class="wfgrpbox">${wfGroupHTML(G)}</div>${menu}</div></div></div>
    <div class="wfkey" aria-hidden="true"><span><i class="k-n"></i> same specialty</span><span><i class="k-x"></i> between specialties</span><span><i class="k-r"></i> reference outside this view</span>${G.conflicts.length?'<span><i class="k-c"></i> order to review</span>':''}${can?'<span>Click a line to adjust it · drag blocks to arrange them · <b>Edit layout</b> for zones, alignment and connections.</span>':''}</div></div>`;
  /* the view never jumps: the diagram keeps its scroll after any redraw; the floating editor follows the data */
  const key=ui.wfDia.id;Promise.resolve().then(()=>{wfFill();const w=document.querySelector('.wfd-wrap');if(!w)return;
    if(ui.wfRO)ui.wfRO.disconnect();if(typeof ResizeObserver!=='undefined'){ui.wfRO=new ResizeObserver(()=>wfFill());ui.wfRO.observe(w)}
    const sc=(ui.wfScroll&&ui.wfScroll[key])||(prefs.wfViews||{})[key];if(sc){w.scrollLeft=sc.l;w.scrollTop=sc.t}});
  setTimeout(wfFloatRefresh,0);
  return out;
}
/* a temporary selection of several activities: an outline around the set and how many there are (no grouping is saved) */
function wfGroupHTML(G){const ids=(ui.wfMulti||[]).filter(id=>G.pos.has(id));if(ids.length<2)return '';const {W,H}=WFL,ps=ids.map(id=>G.pos.get(id));
  const x0=Math.min(...ps.map(p=>p.x))-8,y0=Math.min(...ps.map(p=>p.y))-8,x1=Math.max(...ps.map(p=>p.x+W))+8,y1=Math.max(...ps.map(p=>p.y+H))+8;
  return `<div class="wfgrp" style="left:${x0}px;top:${y0}px;width:${x1-x0}px;height:${y1-y0}px"><span>${ids.length} activities selected</span></div>`}
/* zones: headers, boundaries (draggable in Edit layout) and a light background; the Outputs boundary is the dotted separator */
function wfZonesHTML(G,cx,editing){
  if(prefs.wfZones===false)return '';
  const glob=!!G.phases,phN=!glob&&cx&&cx.key&&!/^_/.test(cx.key)?phName(wfKeyBase(cx.key)):'',X0=WFL.LW;
  const zName=z=>['Inputs','Actions','Outputs'][z%3]+(z%3===2&&phN?' — '+esc(phN):'');
  const present=[];for(let z=0;z<G.nz;z++)if(G.zr[z])present.push(z);if(!present.length)return '';
  const start=z=>z===present[0]?X0:G.zb[z],end=z=>{const nx=present.find(k=>k>z);return nx!=null?G.zb[nx]:G.wd};
  const firstOfPhase=z=>!present.some(k=>k<z&&Math.floor(k/3)===Math.floor(z/3));
  /* in All phases the first zone of each phase also names the phase: the zone headers stay visible while scrolling */
  let h=present.map((z,i)=>`<div class="wfz z${z%3}${i===present.length-1?' last':''}" data-z="${z}" style="left:${start(z)}px;width:${Math.max(0,end(z)-start(z))}px;height:${G.ht}px" aria-hidden="true"><span class="wfz-h">${zName(z)}${glob&&firstOfPhase(z)?` <span class="wfz-p" style="--c:${phColor(G.phases[Math.floor(z/3)])}">· ${esc(phName(G.phases[Math.floor(z/3)]))}</span>`:''}</span></div>`).join('');
  /* All phases: a header with the name and colour of each phase over its zones; a solid line between phases */
  if(glob){const ph=[...new Set(present.map(z=>Math.floor(z/3)))];
    h+=ph.map((pi,i)=>{const z0=present.find(z=>Math.floor(z/3)===pi),nx=ph[i+1]!=null?present.find(z=>Math.floor(z/3)===ph[i+1]):null,l=start(z0),r=nx!=null?G.zb[nx]:G.wd,id=G.phases[pi];
      return `<div class="wfphz${nx==null?' last':''}" data-ph="${esc(id)}" style="left:${l}px;width:${Math.max(0,r-l)}px;--c:${phColor(id)}"><b><span class="sw"></span>${esc(phName(id))}</b></div>`}).join('')}
  h+=present.filter(z=>G.zb[z]!=null&&z!==present[0]).map(z=>{const kind=glob&&firstOfPhase(z)?'ph':z%3===2?'out':'',what=kind==='ph'?`${esc(phName(G.phases[Math.floor(z/3)]))} and the phase before it`:z%3===1?'Inputs and Actions':'Actions and Outputs';
    return `<div class="wfzb${kind?' '+kind:''}" data-zb="${z}" style="left:${G.zb[z]}px;height:${G.ht}px${kind==='ph'?`;--c:${phColor(G.phases[Math.floor(z/3)])}`:''}"${editing?` title="Drag to change the space between ${what}"`:' aria-hidden="true"'}></div>`}).join('');
  return h;
}
/* the canvas covers the whole visible area (no white strip when the content is smaller than the window or zoomed out),
   while the scrollable area follows the real content: activities, arrows, bends, headers and boundaries */
function wfFill(){
  const D=ui.wfDia,wr=document.querySelector('.wfd-wrap'),d=wr&&wr.querySelector('.wfd'),zm=d&&d.parentElement;if(!D||!D.G||!d||!zm)return;
  const G=D.G,z=wfZoom(),cw=wr.clientWidth,ch=wr.clientHeight,Wv=Math.max(G.wd,Math.floor(cw/z)),Hv=ui.wfFs?Math.max(G.ht,Math.floor(ch/z)):G.ht;
  d.style.width=Wv+'px';d.style.height=Hv+'px';
  zm.style.width=(G.wd*z>cw?Math.ceil(G.wd*z):Math.floor(Wv*z))+'px';zm.style.height=(G.ht*z>ch||!ui.wfFs?Math.ceil(G.ht*z):Math.floor(Hv*z))+'px';
  const svg=d.querySelector('svg.wfsvg');if(svg){svg.setAttribute('width',Wv);svg.setAttribute('height',Hv)}
  d.querySelectorAll('.wfl').forEach(el=>{el.style.width=Wv+'px'});
  d.querySelectorAll('.wfz,.wfzb').forEach(el=>{el.style.height=Hv+'px'});
  d.querySelectorAll('.wfz.last,.wfphz.last').forEach(el=>{el.style.width=Math.max(0,Wv-parseFloat(el.style.left))+'px'});
}
window.addEventListener('resize',()=>wfFill());
/* where the handle of a segment goes: its middle, or the point of the segment farthest from the arrow ends so both stay grabbable */
function wfHandleAt(x1,y1,x2,y2,S,E){const d=(x,y)=>Math.min(Math.hypot(x-S.x,y-S.y),Math.hypot(x-E.x,y-E.y));let best=null;
  for(const f of [0.5,0.35,0.65,0.2,0.8,0.08,0.92]){const x=Math.round(x1+(x2-x1)*f),y=Math.round(y1+(y2-y1)*f),v=d(x,y);if(v>=13)return [x,y];if(!best||v>best[2])best=[x,y,v]}return [best[0],best[1]]}
function wfEdgesSVG(G,can,tmp){
  const sel=ui.wfSel,round=!!prefs.wfRound,picked=ui.wfEdge;let paths='',hits='',hd='';
  let labels='';const offB=new Set(G.edges.filter(e=>e.taken===false).map(e=>e.b));
  G.edges.forEach(e=>{const on=picked===e.k,hot=!picked&&sel&&(sel===e.a||sel===e.b),d=wfPathD(e.pts,round),br=(e.branch?` br br-${e.branch}${e.taken===true?' b-on':e.taken===false?' b-off':''}`:'')+(e.back?' back':'');
    paths+=`<path class="wfe${e.cross?' x':''}${e.ref?' r':''}${e.conflict?' conf':''}${hot?' hot':''}${on?' on':''}${picked&&!on?' dim':''}${e.manual?' man':''}${br}${!e.branch&&offB.has(e.a)?' b-off':''}" data-k="${esc(e.k)}" d="${d}" marker-end="url(#wfarrow${on||hot?'h':e.branch==='yes'?'y':e.branch==='no'?'n':e.branch==='ret'?'r':e.conflict?'c':e.cross?'x':''})"/>`;
    /* the Yes / No label stays next to its branch, just after the outlet (it follows the route when it is edited) */
    if(e.branch){const a=e.pts[1],b=e.pts[2]||a,dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]),lx=a[0]+(dx?dx*6:4),ly=a[1]+(dy?dy*6:-12),t=e.branch==='yes'?'Yes':e.branch==='no'?'No':'↺ Return',w=t.length*7+10;
      labels+=`<g class="wfbl br-${e.branch}${e.taken===true?' b-on':e.taken===false?' b-off':''}" data-k="${esc(e.k)}" aria-hidden="true"><rect x="${Math.round(lx-(dx<0?w:0))}" y="${Math.round(ly-(dy<0?14:0))}" width="${w}" height="14" rx="3"/><text x="${Math.round(lx-(dx<0?w:0)+w/2)}" y="${Math.round(ly-(dy<0?14:0)+10.5)}">${t}</text></g>`}
    if(can)hits+=`<path class="wfe-hit" data-wfe="${esc(e.k)}" d="${wfPathD(e.pts,false)}"><title>${esc((G.by.get(e.a)||{}).name+' → '+(G.by.get(e.b)||{}).name)}${e.conflict?' — order to review: an earlier zone depends on a later one':''}</title></path>`;
    if(on&&can){for(let j=1;j<=e.pts.length-3;j++){const [x1,y1]=e.pts[j],[x2,y2]=e.pts[j+1],vert=x1===x2;if(x1===x2&&y1===y2)continue;const [hx,hy]=wfHandleAt(x1,y1,x2,y2,e.S,e.E);const ss=ui.wfSegSel&&ui.wfSegSel.k===e.k&&ui.wfSegSel.j===j;hd+=`<rect class="wfh${vert?' v':' h'}${ss?' sel':''}" data-wfseg="${j}" x="${hx-6}" y="${hy-6}" width="12" height="12" rx="2"><title>Drag to move this ${vert?'vertical segment left or right':'horizontal segment up or down'} (it snaps to the other lines and blocks) · click to select it for Remove bend · double-click to remove the bend</title></rect>`}
      if(ui.wfBendAt&&ui.wfBendAt.k===e.k){const n=wfNearOnRoute(e.pts.slice(1,-1),ui.wfBendAt);if(n)hd+=`<circle class="wfbp" cx="${Math.round(n.q[0])}" cy="${Math.round(n.q[1])}" r="4.5"><title>Add bend here (Add bend in the bar)</title></circle>`}
      const R=Math.max(9,Math.round(12/wfZoom())),end=(w,P,tt)=>`<g class="wfend${w==='b'?' b':''}" data-wfend="${w}"><circle class="wfend-hit" cx="${Math.round(P.x)}" cy="${Math.round(P.y)}" r="${R}"/><circle class="wfend-dot" cx="${Math.round(P.x)}" cy="${Math.round(P.y)}" r="6"/><title>${tt}</title></g>`;
      hd+=end('a',e.S,'Start of the arrow: drag along the block’s sides (top, bottom, left, right); it snaps to the other end and to the lines')+end('b',e.E,'End of the arrow: drag along the block’s sides; it snaps to the other end and to the lines')}});
  ui.wfHdHTML=can?hd:'';   // drawn in the layer above the cards (wfHdLayer)
  return paths+labels+(can?`<g class="wfe-hits">${hits}</g>`:'')+(tmp||'');
}
/* compact bar above the diagram */
function wfLayBar(cx,G){
  if(!cx)return '';const h=wfHist(cx),ed=cx.canEdit,has=!!G;
  const state=cx.scope==='std'?(cx.own?(JSON.stringify(cx.own)===JSON.stringify(cx.pub||null)?'Arranged layout (published)':'Arranged layout — publish to share it with projects'):'Automatic layout')
    :(cx.own?(cx.own.auto?'Automatic layout for this project (standard layout ignored)':'Standard layout + this project’s adjustments'):cx.base?'Standard layout':'Automatic layout');
  const b=(k,l,dis,t,cls)=>`<button type="button" class="btn sm${cls||' ghost'}" data-wflay="${k}"${dis?' disabled':''} title="${esc(t)}">${l}</button>`;
  const multi=ui.wfMulti||[],selId=ui.wfSel&&G&&G.pos.has(ui.wfSel)?ui.wfSel:null,selStep=selId&&G.by.get(selId),z=wfZoom();
  const E=ui.wfEdge&&G?G.edges.find(e=>e.k===ui.wfEdge):null;
  let ctx='';
  if(ui.wfRecon&&E)ctx=`<span class="wflay-e">Reconnect the <b>${ui.wfRecon.which==='a'?'source':'target'}</b> of <b>${esc(G.by.get(E.a).name)} → ${esc(G.by.get(E.b).name)}</b>: click the new ${ui.wfRecon.which==='a'?'activity that provides it':'activity that needs it'}</span>${b('recon-cancel','Cancel',false,'Keep the connection as it is')}`;
  else if(ui.wfConn)ctx=`<span class="wflay-e">${ui.wfConn.from?`<b>${esc((G&&G.by.get(ui.wfConn.from)||{}).name||'')}</b> → now click the activity that <b>depends on it</b>`:'Click the activity that <b>provides</b> the requirement (A), then the one that depends on it (B). A → B means B depends on A.'}</span>${b('conn-cancel','Cancel',false,'Leave connection mode')}`;
  else if(ui.wfBrPick&&G&&G.by.get(ui.wfBrPick.id))ctx=`<span class="wflay-e">Click the activity that follows <b>${ui.wfBrPick.b==='yes'?'Yes':'No'}</b> of <b>${esc(G.by.get(ui.wfBrPick.id).name)}</b></span>${b('brpick-cancel','Cancel',false,'Keep the outlet as it is')}`;
  else if(multi.length>1){const r=G&&G.by.get(multi[0]);ctx=`<span class="wflay-e"><b>${multi.length} activities selected</b> · drag one to move them together · reference for aligning: <b>${esc(r?r.name:'')}</b></span>${b('align-x','Align columns',!ed,'Same x as the reference (any specialty)')}${b('align-y','Align rows',!ed,'Same y as the reference (only blocks of its specialty)')}${b('dist-x','Distribute ↔',!ed||multi.length<3,'Equal horizontal spacing')}${b('dist-y','Distribute ↕',!ed||multi.length<3,'Equal vertical spacing inside each specialty')}${b('multi-clear','Clear selection',false,'Deselect')}`}
  else if(E){const bOk=!!(ui.wfBendAt&&ui.wfBendAt.k===E.k),sOk=!!(ui.wfSegSel&&ui.wfSegSel.k===E.k);ctx=`<span class="wflay-e"><b>${esc(G.by.get(E.a).name)} → ${esc(G.by.get(E.b).name)}</b> · drag a segment (it snaps; lines in line merge) or an end · ${bOk?'Add bend at the marked point':sOk?'segment selected':'click a point of the line, then Add bend'}</span>${b('bend-add','Add bend',!ed||!bOk,'Insert a detour at the point you clicked on the line (also: double-click the line)')}${b('bend-rm','Remove bend',!ed||!sOk,'Remove the selected segment (click its square handle) and join its neighbours, if the route stays valid')}${b('route-reset','Reset selected route',!ed,'Back to the automatic route and connection points for this arrow only')}${cx.scope==='std'&&cx.canLink&&(E.branch==='yes'||E.branch==='no')?b('br-clear',`Clear ${E.branch==='yes'?'Yes':'No'} outlet`,!ed,'The outlet stays unset (the activities stay)'):''}${cx.scope==='std'&&cx.canLink&&E.branch==='ret'?b('ret-del','Remove return',!ed,'The rework no longer goes back'):''}${E.branch?'':`${cx.scope==='std'&&cx.canLink&&!G.by.get(E.a).ref?b('recon-a','Reconnect source…',!ed,'Choose another activity that provides this requirement'):''}${cx.scope==='std'&&cx.canLink?b('recon-b','Reconnect target…',!ed,'Choose another activity that needs this requirement'):''}`}`}
  else if(selStep&&cx.scope==='std'&&cx.canLink&&!selStep.ref)ctx=`<span class="wflay-e"><b>${esc(selStep.name)}</b></span>${b('prereq','Add prerequisites…',false,'Choose what this activity needs, also from other phases')}`;
  else if(selStep&&cx.scope==='proj')ctx=`<span class="wflay-e"><b>${esc(selStep.name)}</b></span>${b('goto-std','Edit in Company workflow',false,'Dependencies are defined in the company standard')}`;
  else if(ui.wfLocate&&G&&G.pos.has(ui.wfLocate))ctx=`<span class="wflay-e"><b>${esc(G.by.get(ui.wfLocate).name)}</b> was added outside the visible area · nothing else moved</span>${b('locate','Locate new activity',false,'Scroll to the new activity and select it')}`;
  const anyRoute=!!(cx.own&&cx.own.e&&Object.keys(cx.own.e).length)||(cx.scope==='proj'&&cx.base&&cx.base.e&&Object.keys(cx.base.e).length&&!(cx.own&&cx.own.auto));
  return `<div class="wflay-bar" role="toolbar" aria-label="Diagram layout">
    <button type="button" class="btn sm${ui.wfLayEdit?' primary':''}" data-wflay="edit" aria-pressed="${!!ui.wfLayEdit}"${ed&&has?'':' disabled'} title="Zone boundaries, multiple selection, alignment and connection points">Edit layout</button>
    ${b('undo','↶ Undo',!ed||!h.u.length,'Undo the last change of this diagram')}${b('redo','↷ Redo',!ed||!h.r.length,'Redo')}<span class="tsep" aria-hidden="true"></span>
    ${b('auto','Auto layout',!ed||!has,'Arrange this view automatically: Inputs → Actions → Outputs. Adjusted arrows keep their settings when they still fit')}
    ${b('reset','Reset layout',!ed||!cx.own,cx.scope==='std'?'Back to the published layout of this phase':'Back to the standard’s layout (removes this project’s adjustments)')}
    ${b('routes-reset','Reset all routes',!ed||!anyRoute,'Every arrow of this view back to its automatic route and connection points')}
    ${b('fit','Fit zones to content',!ed||!has,'Remove excess empty space between and inside the zones, keeping the order')}<span class="tsep" aria-hidden="true"></span>
    <span class="wftool" role="group" aria-label="Tool"><button type="button" class="btn sm${prefs.wfTool!=='pan'?' primary':' ghost'}" data-wflay="tool-select" aria-pressed="${prefs.wfTool!=='pan'}" title="Select: click activities (Shift / Ctrl to add) or drag a rectangle on empty space">Select</button><button type="button" class="btn sm${prefs.wfTool==='pan'?' primary':' ghost'}" data-wflay="tool-pan" aria-pressed="${prefs.wfTool==='pan'}" title="Pan: drag to move around (or hold Space with any tool)">Pan</button></span>
    <label class="chk wflay-rnd" title="When dragging, the activities that follow it move too (highlighted before you drag)"><input type="checkbox" data-wflay-succ${prefs.wfMoveSucc?' checked':''}${ed?'':' disabled'}> Move with successors</label>
    ${cx.scope==='std'&&cx.canLink?`<button type="button" class="btn sm${ui.wfConn?' primary':' ghost'}" data-wflay="conn" aria-pressed="${!!ui.wfConn}"${has?'':' disabled'} title="Add a dependency: A → B (B depends on A)">Connect</button>`:''}
    ${b('zones',prefs.wfZones===false?'Show zones':'Hide zones',!has,'Headers and boundaries of the Inputs, Actions and Outputs zones')}
    <label class="chk wflay-rnd" title="Rounded corners on the arrows (visual only)"><input type="checkbox" data-wflay-round${prefs.wfRound?' checked':''}> Rounded</label><span class="tsep" aria-hidden="true"></span>
    <span class="wfzoom" role="group" aria-label="Zoom">${b('zoom-out','−',!has||z<=WFZ_MIN,'Zoom out')}${b('zoom-reset',Math.round(z*100)+'%',!has,'Back to 100%')}${b('zoom-in','+',!has||z>=WFZ_MAX,'Zoom in')}${b('fit-view','Fit to view',!has,'Show the whole flow in the visible area (positions are not changed)')}</span>
    <button type="button" class="btn sm${ui.wfFs?' primary':' ghost'}" data-wflay="fs" aria-pressed="${!!ui.wfFs}" title="${ui.wfFs?'Back to the normal view (Esc)':'Use the whole window for the diagram'}">${ui.wfFs?'⛶ Exit full screen':'⛶ Full screen'}</button>
    <span class="spacer"></span>${G&&G.conflicts.length?`<span class="chip c-w" title="${esc(G.conflicts.map(e=>`${G.by.get(e.a).name} (${WF_CAT[G.by.get(e.a).cat]||'Reference'}) → ${G.by.get(e.b).name} (${WF_CAT[G.by.get(e.b).cat]})`).join('\n'))}">⚠ ${plural(G.conflicts.length,'order conflict')} to review</span>`:''}
    <div class="wflay-ctx">${ctx||`<span class="wflay-e muted">${ed?'Click a line to adjust it · click an activity for its menu · drag blocks to arrange':'Click an activity to see it'}</span>`}<span class="muted wflay-st">${esc(state)}${ed?'':' · read-only'}</span></div></div>`;
}

/* ----- history: one entry per operation. Layout (blocks, lanes, zones, routes, anchors) and, in the Company
   workflow, the dependencies changed from the diagram (Connect, Reconnect, prerequisites) are restored together ----- */
function wfHist(cx){ui.wfHistS=ui.wfHistS||{};const k=wfCtxId(cx);return ui.wfHistS[k]||(ui.wfHistS[k]={u:[],r:[]})}
const wfDepsMap=()=>Object.fromEntries(wfEdit().steps.map(s=>[s.id,s.deps.slice()]));
function wfSnapshot(cx){return JSON.stringify({l:cx.own||null,d:cx.scope==='std'?wfDepsMap():null})}
function wfHistPush(cx){const h=wfHist(cx);h.u.push(wfSnapshot(cx));if(h.u.length>60)h.u.shift();h.r=[]}
/* before a dependency change made from a Company workflow view (the current one, or the step's phase) */
function wfHistDeps(ph){const D=ui.wfDia;let cx=D&&D.cx&&D.cx.scope==='std'?wfLayCtx(D.o.ctx):null;if(!cx)cx=wfLayCtx({scope:'std',key:ph});wfHistPush(cx);wfKeepLayout()}
/* v1.10 — editing dependencies keeps the drawing. Before Add prerequisites, Connect, Reconnect, an outlet or a removal
   changes the dependencies, what the views show is written into their layouts: every block, lane height, zone start,
   arrow anchor and route, keyed by step id and by "from>to" (never by array position). The change then only adds or
   removes its own arrow (routed in the free space, with a free slot on each card); nothing is laid out again.
   Auto layout and the reset buttons still recalculate when the user asks for them. */
function wfFreezeView(L,G){
  L.n=L.n||{};L.l=L.l||{};L.e=L.e||{};
  G.pos.forEach((q,id)=>{L.n[id]={x:Math.round(q.x),dy:Math.round(q.dy)}});
  G.bands.forEach(b=>{L.l[b.l]={h:Math.round(b.h)}});
  const z={...(L.z||{})};for(let k=1;k<G.nz;k++)if(G.zr[k])z[k]=Math.round(G.zr[k].min);L.z=z;
  G.edges.forEach(e=>{if(!e.coords)return;const c=L.e[e.k]||{};L.e[e.k]={...c,a:e.A,b:e.B,s:wfCoordsStore(e,e.coords.length?e.coords:[e.hz?e.E0.x:e.E0.y],G),f:wfFP(e,G)}});
  return L}
function wfKeepLayout(){
  const dr=wfDraft();if(!dr)return;dr.layout={...(dr.layout||{})};const D=ui.wfDia,cx=D&&D.cx&&D.cx.scope==='std'?wfLayCtx(D.o.ctx):null;
  /* the view on screen, exactly as drawn (also a view that was still automatic, or derived from its base) */
  if(cx&&D.G){const L=wfFreezeView(wfOwnCopy(cx),D.G);dr.layout[cx.key]=wfLayNorm(L)}
  /* the other arranged views of the standard keep their drawing too */
  const phs=wfPhOrder(dr.steps.filter(x=>!x.retired).map(x=>x.phaseId));
  Object.keys(dr.layout).forEach(k=>{if(cx&&k===cx.key)return;const L=dr.layout[k];if(!L||!L.n||!Object.keys(L.n).length)return;
    const base=wfKeyBase(k),sp=wfKeySpecs(k),rk=wfKeyResp(k);if(base!=='_global'&&!S.phases.some(g=>g.id===base))return;
    try{const g=base==='_global'?wfStdNodesAll(dr,phs,sp,rk):wfStdNodes(dr,base,sp,rk);if(!g.nodes.length)return;
      const o={mode:'std',std:dr,phases:base==='_global'?wfPhOrder(g.nodes.map(n=>n.ph)):null};
      const G=wfGeom(g.nodes,o,{n:L.n,l:L.l||{},z:L.z||{},zg:L.zg||{},e:L.e||{}});dr.layout[k]=wfLayNorm(wfFreezeView(wfClone(L),G))}catch(_){}});
}
function wfLayWrite(cx,own){
  const now=new Date().toISOString();
  if(cx.scope==='std'){const dr=wfDraft();dr.layout={...(dr.layout||{})};if(own)dr.layout[cx.key]=own;else delete dr.layout[cx.key];save(true);setSaveInd()}
  else{const p=project(cx.pid);if(!p)return;p.wfLayout={...(p.wfLayout||{})};if(own)p.wfLayout[cx.key]=own;else delete p.wfLayout[cx.key];p.updatedAt=now;save()}
  wfRerender();
}
function wfLayCommit(cx,own){wfHistPush(cx);wfLayWrite(cx,own&&wfLayNorm(own))}
function wfRestore(cx,snap){const o=JSON.parse(snap);
  if(o.d&&cx.scope==='std'){const dr=wfDraft();dr.steps.forEach(s=>{if(Array.isArray(o.d[s.id]))s.deps=o.d[s.id].filter(id=>dr.steps.some(x=>x.id===id))})}
  wfLayWrite(cx,o.l)}
function wfRerender(){const wrap=document.querySelector('.wfd-wrap'),sl=wrap&&wrap.scrollLeft,st=wrap&&wrap.scrollTop,m=document.getElementById('main'),ms=m&&m.scrollTop,ws=window.scrollY;render();const w2=document.querySelector('.wfd-wrap');if(w2&&wrap){w2.scrollLeft=sl;w2.scrollTop=st}if(m)m.scrollTop=ms;if(window.scrollY!==ws)window.scrollTo(window.scrollX,ws)}
const wfOwnCopy=cx=>{const o=cx.own?wfClone(cx.own):{n:{},l:{},e:{}};o.n=o.n||{};o.l=o.l||{};o.e=o.e||{};return o};
/* once the user arranges something, every visible block keeps its current place, so nothing else jumps */
function wfFreeze(own,G,nodes){nodes.forEach(n=>{const p=G.pos.get(n.id);own.n[n.id]={x:Math.round(p.x),dy:Math.round(p.dy)}})}
/* lanes and zones as the content needs them now (stored with the operation) */
function wfDims(own,nodes,o,cx){const G=wfGeom(nodes,o,wfLayEff({...cx,own:{...own,l:{},z:{}}}));G.bands.forEach(b=>{own.l[b.l]={h:b.content}});const z={};for(let k=1;k<G.nz;k++)if(G.zr[k])z[k]=G.zr[k].min;own.z=z;
  /* a zone space the user widened shrinks when blocks are moved closer: it never keeps an empty band as a barrier */
  if(own.zg)for(const k of Object.keys(own.zg)){const zz=+k;if(!G.zr[zz])continue;let pm=-Infinity;for(let j=0;j<zz;j++)if(G.zr[j])pm=Math.max(pm,G.zr[j].max);if(pm>-Infinity){const gap=Math.round(G.zr[zz].min-pm);if(gap<own.zg[k])own.zg[k]=Math.max(WFL.ZMIN,gap)}}
  return G}
const wfCurCtx=()=>{const D=ui.wfDia;return D&&D.cx?wfLayCtx(D.o.ctx):null};
document.addEventListener('scroll',e=>{const w=e.target;if(w&&w.classList&&w.classList.contains('wfd-wrap')&&w.dataset.wfctx){ui.wfScroll=ui.wfScroll||{};ui.wfScroll[w.dataset.wfctx]={l:w.scrollLeft,t:w.scrollTop}}},true);

/* ----- the bar ----- */
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('[data-wflay-round]')){prefs.wfRound=e.target.checked;savePrefs();wfRerender()}
  if(e.target.matches&&e.target.matches('[data-wflay-succ]')){prefs.wfMoveSucc=e.target.checked;savePrefs();wfRerender()}},true);
function wfSetZoom(z,at){const w=document.querySelector('.wfd-wrap'),old=wfZoom(),k=ui.wfDia&&ui.wfDia.id;z=Math.max(WFZ_MIN,Math.min(WFZ_MAX,Math.round(z*100)/100));if(z===old||!k)return;
  /* the point in the middle of the view stays in the middle (or the top-left corner, for Fit to view) */
  const cxs=w?(w.scrollLeft+w.clientWidth/2)/old:0,cys=w?(w.scrollTop+w.clientHeight/2)/old:0;prefs.wfZooms={...(prefs.wfZooms||{}),[k]:z};savePrefs();
  if(w){ui.wfScroll=ui.wfScroll||{};ui.wfScroll[k]=at||{l:Math.max(0,cxs*z-w.clientWidth/2),t:Math.max(0,cys*z-w.clientHeight/2)}}
  wfRerender();const w2=document.querySelector('.wfd-wrap');if(w2&&ui.wfScroll[k]){w2.scrollLeft=ui.wfScroll[k].l;w2.scrollTop=ui.wfScroll[k].t}}
const wfZoomStep=(z,d)=>{const q=Math.round(z*10)/10;return d>0?(q>z+0.001?q:q+0.1):(q<z-0.001?q:q-0.1)};
/* Fit to view: only the display changes (positions and routes are kept) */
function wfFitView(){const D=ui.wfDia,w=document.querySelector('.wfd-wrap');if(!D||!D.G||!w)return;
  const cs=getComputedStyle(w),mh=parseFloat(cs.maxHeight),aw=w.clientWidth,ah=ui.wfFs?w.clientHeight:(isFinite(mh)?mh:w.clientHeight)-2;
  const z=Math.floor(Math.min(aw/D.G.wd,ah/D.G.ht,1.5)*100)/100;wfSetZoom(Math.max(WFZ_MIN,z),{l:0,t:0});
  if(z<WFZ_MIN)toast(`Shown at ${Math.round(WFZ_MIN*100)}%: the whole flow does not fit at a readable size. Scroll to see the rest.`)}
/* Full screen: the diagram takes the whole window (navigation, headers and the matrix are hidden; the data is unchanged) */
function wfFullScreen(on){const w=document.querySelector('.wfd-wrap'),k=ui.wfDia&&ui.wfDia.id;if(w&&k){ui.wfScroll=ui.wfScroll||{};ui.wfScroll[k]={l:w.scrollLeft,t:w.scrollTop}}
  ui.wfFs=!!on;wfRerender();
  const b=document.querySelector('[data-wflay=fs]');b&&b.focus({preventScroll:true});wfFloatPlace&&wfFloatPlace()}
document.addEventListener('scroll',e=>{const w=e.target;if(!(w&&w.classList&&w.classList.contains('wfd-wrap')&&w.dataset.wfctx))return;
  /* each view keeps its own scroll, also after restarting */
  const id=w.dataset.wfctx;clearTimeout(ui.wfViewT);ui.wfViewT=setTimeout(()=>{prefs.wfViews={...(prefs.wfViews||{}),[id]:{l:Math.round(w.scrollLeft),t:Math.round(w.scrollTop)}};savePrefs()},400)},true);
document.addEventListener('click',e=>{const bt=e.target.closest&&e.target.closest('[data-wflay]');if(!bt||bt.disabled||bt.tagName==='INPUT'||bt.tagName==='LABEL')return;
  e.preventDefault();e.stopImmediatePropagation();
  wfLineMenuClose();
  const cx=wfCurCtx(),k=bt.dataset.wflay;if(!cx)return;
  if(k==='conn-cancel'){ui.wfConn=null;wfRerender();return}
  if(k==='recon-cancel'){ui.wfRecon=null;wfRerender();return}
  if(k==='multi-clear'){ui.wfMulti=[];wfRerender();return}
  if(k==='zones'){prefs.wfZones=prefs.wfZones===false;savePrefs();wfRerender();return}
  if(k==='fs'){wfFullScreen(!ui.wfFs);return}
  if(k==='tool-select'||k==='tool-pan'){prefs.wfTool=k==='tool-pan'?'pan':'select';savePrefs();wfRerender();return}
  if(k==='brpick-cancel'){ui.wfBrPick=null;wfRerender();return}
  if((k==='br-clear'||k==='ret-del')&&ui.wfEdge){const [a,b2]=ui.wfEdge.split('>'),dr=wfEdit(),A=wfStep(a,dr);if(!A)return;wfHistDeps(A.phaseId);
    wfMutate(x=>{const s=wfStep(a,x);if(k==='ret-del')s.ret=(s.ret||[]).filter(y=>y!==b2);else WF_BR.forEach(([q])=>{if(s.branches&&s.branches[q]===b2)s.branches[q]=null})});ui.wfEdge=null;wfRerender();toast(k==='ret-del'?'Return removed.':'Outlet cleared.');return}
  if(k==='menu-yes'||k==='menu-no'){ui.wfBrPick={id:ui.wfMenu,b:k==='menu-yes'?'yes':'no'};ui.wfMenu=null;wfRerender();return}
  if(k==='locate'){wfLocate(ui.wfLocate);return}
  if(k==='fit-view'){wfFitView();return}
  if(k==='zoom-in'||k==='zoom-out'||k==='zoom-reset'){wfSetZoom(k==='zoom-reset'?1:wfZoomStep(wfZoom(),k==='zoom-in'?1:-1));const x=document.querySelector(`[data-wflay=${k}]`);x&&!x.disabled&&x.focus({preventScroll:true});return}
  if(k==='menu-close'){ui.wfMenu=null;wfRerender();const n=document.getElementById('wfn-'+ui.wfSel);n&&n.focus({preventScroll:true});return}
  if(k==='menu-prereq'||k==='prereq'){const id=k==='prereq'?ui.wfSel:ui.wfMenu;ui.wfMenu=null;wfRerender();wfFloatOpen('pre',id);return}
  if(k==='menu-details'){const id=ui.wfMenu;ui.wfMenu=null;wfRerender();wfFloatOpen('det',id);return}
  if(k==='goto-std'){const s=wfStep(ui.wfSel);if(!s)return;prefs.wfSetPhase=s.phaseId;prefs.wfSetSpecs=[];ui.stab='workflow';prefs.stab='workflow';ui.wfExp=ui.wfExp||new Set();ui.wfExp.add(s.id);savePrefs();go('settings');setTimeout(()=>{const c=document.getElementById('wfc-'+s.id);c&&c.scrollIntoView({block:'center'})},60);return}
  if(!cx.canEdit)return;
  if(k==='edit'){ui.wfLayEdit=!ui.wfLayEdit;if(!ui.wfLayEdit)ui.wfMulti=[];wfRerender();const x=document.querySelector('[data-wflay=edit]');x&&x.focus({preventScroll:true});return}
  if(k==='conn'){ui.wfConn=ui.wfConn?null:{from:null};ui.wfEdge=null;ui.wfRecon=null;ui.wfMenu=null;wfRerender();return}
  if(k==='recon-a'||k==='recon-b'){ui.wfRecon={k:ui.wfEdge,which:k==='recon-a'?'a':'b'};ui.wfConn=null;wfRerender();return}
  if(k==='undo'||k==='redo'){ui.wfSegSel=null;ui.wfBendAt=null;const h=wfHist(cx),from=k==='undo'?h.u:h.r,to=k==='undo'?h.r:h.u;if(!from.length)return;to.push(wfSnapshot(cx));wfRestore(cx,from.pop());const x=document.querySelector(`[data-wflay=${k}]`);x&&!x.disabled&&x.focus({preventScroll:true});return}
  if(k==='auto'){const keep=cx.own&&cx.own.e&&Object.keys(cx.own.e).length?wfClone(cx.own.e):{};wfLayCommit(cx,cx.scope==='std'&&!wfFiltered(cx.key)?(Object.keys(keep).length?{n:{},l:{},e:keep}:null):{auto:true,n:{},l:{},e:keep});toast('Automatic layout: Inputs → Actions → Outputs. Adjusted arrows keep their connection points and routes where they still fit.');return}
  if(k==='reset'){wfLayCommit(cx,cx.scope==='std'?(cx.pub?wfClone(cx.pub):null):null);toast(cx.scope==='std'?'Layout of this phase back to the published one. Activities and dependencies are unchanged.':'Back to the standard’s layout. Activities and dependencies are unchanged.');return}
  if(k==='bend-add'&&ui.wfEdge){wfBendAdd(cx,ui.wfBendAt);return}
  if(k==='bend-rm'&&ui.wfEdge&&ui.wfSegSel){wfBendRemove(cx,ui.wfSegSel.j);return}
  if(k==='route-reset'&&ui.wfEdge){const own=wfOwnCopy(cx),key=ui.wfEdge;if(cx.scope==='proj'&&cx.base&&cx.base.e&&cx.base.e[key]&&!(cx.own&&cx.own.auto))own.e[key]={auto:true};else delete own.e[key];wfLayCommit(cx,own);return}
  if(k==='routes-reset'){const own=wfOwnCopy(cx);own.e={};if(cx.scope==='proj'&&cx.base&&cx.base.e&&!(cx.own&&cx.own.auto))Object.keys(cx.base.e).forEach(x=>{own.e[x]={auto:true}});wfLayCommit(cx,own);toast('All arrows of this view use their automatic routes again. Dependencies and block positions are unchanged.');return}
  if(k==='fit'){wfFitZones(cx);return}
  if(['align-x','align-y','dist-x','dist-y'].includes(k)){wfAlign(cx,k);return}
},true);

/* ----- pointer interactions, confined to the diagram -----
   One gesture at a time. It starts only inside .wfd, ends on release, and is cancelled (with the previous state
   restored) when the button is no longer pressed, on Escape, pointercancel, lost capture, window blur or when the
   page changes — so a press that started on a block can never take over a later click elsewhere. Pointer
   distances are divided by the zoom so every control works at any zoom level. */
let wfPtr=null;
function wfCancelPtr(restore){const p=wfPtr;if(!p)return;wfPtr=null;document.body.classList.remove('wf-dragging');
  try{if(p.capEl&&p.capEl.hasPointerCapture&&p.capEl.hasPointerCapture(p.pointerId))p.capEl.releasePointerCapture(p.pointerId)}catch(_){}
  document.querySelectorAll('.wfrect').forEach(x=>x.remove());
  if(p.moved&&restore&&document.querySelector('.wfd')){if(p.kind==='node')wfRerender();else wfRepaint(null)}}
function wfPtrLive(p){return ui.wfDia&&ui.wfDia.id===p.ctxId&&document.querySelector('.wfd')}
/* point in diagram coordinates */
function wfLocal(ev){const r=document.querySelector('.wfd').getBoundingClientRect(),z=wfZoom();return {x:(ev.clientX-r.left)/z,y:(ev.clientY-r.top)/z}}
document.addEventListener('pointerdown',e=>{
  const box=e.target.closest&&e.target.closest('.wfd');
  ui.wfSuppress=0;                                       // a new press: the next click is a real one
  if(wfPtr)wfCancelPtr(true);
  if(!box||e.button!==0)return;
  const cx=wfCurCtx();if(!cx||!cx.canEdit)return;
  const t=e.target,end=t.closest('.wfend'),seg=t.closest('.wfh'),con=t.closest('.wfconn'),hitE=t.closest('.wfe-hit'),n=t.closest('.wfn'),zb=t.closest('.wfzb'),mn=t.closest('.wfmenu');
  if(mn)return;
  const base={x0:e.clientX,y0:e.clientY,cx,ctxId:wfCtxId(cx),moved:false,pointerId:e.pointerId,box};
  if(ui.wfSpace){const wr=box.closest('.wfd-wrap');e.preventDefault();wfPtr={...base,kind:'pan',wr,sl:wr.scrollLeft,st:wr.scrollTop};wr.classList.add('panning');return}   // Space held: always pan
  if(end&&ui.wfEdge){e.preventDefault();wfPtr={...base,kind:'end',which:end.dataset.wfend};return}
  if(seg&&ui.wfEdge){e.preventDefault();wfPtr={...base,kind:'seg',j:+seg.dataset.wfseg};return}
  if(con&&cx.canLink){e.preventDefault();e.stopPropagation();wfPtr={...base,kind:'conn',from:con.dataset.wfconn};return}
  if(zb&&ui.wfLayEdit){e.preventDefault();wfPtr={...base,kind:'zone',z:+zb.dataset.zb};return}
  if(hitE){e.preventDefault();
    /* several lines under the pointer: each click selects the next one */
    const under=[...new Set(document.elementsFromPoint(e.clientX,e.clientY).filter(x=>x.classList&&x.classList.contains('wfe-hit')).map(x=>x.dataset.wfe))];
    const i=under.indexOf(ui.wfEdge),next=under.length>1&&i>=0?under[(i+1)%under.length]:hitE.dataset.wfe;
    const L0=wfLocal(e);
    if(ui.wfEdge!==next){ui.wfEdge=next;ui.wfMulti=[];ui.wfMenu=null;ui.wfRecon=null;ui.wfSegSel=null;ui.wfBendAt={k:next,x:L0.x,y:L0.y};wfRepaint(null)}
    else{ui.wfBendAt={k:next,x:L0.x,y:L0.y};ui.wfSegSel=null;document.querySelectorAll('.wfh.sel').forEach(x=>x.classList.remove('sel'));   // the point for Add bend; the diagram stays as it is
      const E=ui.wfDia&&ui.wfDia.G&&ui.wfDia.G.edges.find(x=>x.k===next),hd=document.querySelector('.wfe-hd');if(E&&hd){hd.querySelectorAll('.wfbp').forEach(x=>x.remove());const n=wfNearOnRoute(E.pts.slice(1,-1),ui.wfBendAt);if(n)hd.insertAdjacentHTML('beforeend',`<circle class="wfbp" cx="${Math.round(n.q[0])}" cy="${Math.round(n.q[1])}" r="4.5"></circle>`)}wfBarRefresh()}
    if(under.length>1)toast(`${under.length} connections here — click again to select the next one`);
    return}
  const wr=box.closest('.wfd-wrap');
  /* Pan: the Pan tool on empty canvas, or Space held anywhere */
  if(ui.wfSpace||(prefs.wfTool==='pan'&&!n)){e.preventDefault();wfPtr={...base,kind:'pan',wr,sl:wr.scrollLeft,st:wr.scrollTop};wr.classList.add('panning');return}
  if(n&&!ui.wfConn&&!ui.wfRecon&&!ui.wfBrPick){wfPtr={...base,kind:'node',id:n.dataset.id,el:n};return}
  /* Select tool on empty canvas: a rectangle selects the visible activities it touches (Shift / Ctrl adds) */
  if(!n){const L=wfLocal(e);wfPtr={...base,kind:'rect',lx:L.x,ly:L.y,add:e.shiftKey||e.ctrlKey||e.metaKey};
    if(ui.wfEdge||ui.wfMenu){ui.wfEdge=null;ui.wfRecon=null;ui.wfMenu=null;wfRepaint(null);const m=document.querySelector('.wfmenu');m&&m.remove()}}
},true);
/* Space + drag pans the canvas (not while typing) */
document.addEventListener('keydown',e=>{if(e.code!=='Space'||e.repeat||!document.querySelector('.wfd'))return;const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  /* over the diagram (or with the focus in it / its bar) Space means "pan", never "press the focused button" */
  if(!document.querySelector('.wfd-wrap:hover')&&!(t&&t.closest&&t.closest('.wfdia,[data-wfdia]'))&&t!==document.body)return;e.preventDefault();ui.wfSpace=true;const w=document.querySelector('.wfd-wrap');w&&w.classList.add('pan-ready')},true);
document.addEventListener('keyup',e=>{if(e.code!=='Space'||!ui.wfSpace)return;e.preventDefault();ui.wfSpace=false;document.querySelectorAll('.wfd-wrap.pan-ready').forEach(x=>x.classList.remove('pan-ready'))},true);
window.addEventListener('blur',()=>{ui.wfSpace=false});
/* "Move with successors": before dragging, what would move is highlighted (selected / added automatically) */
document.addEventListener('pointerover',e=>{if(!prefs.wfMoveSucc||wfPtr)return;const n=e.target.closest&&e.target.closest('.wfd .wfn');if(!n||!ui.wfDia||!ui.wfDia.G)return;
  document.querySelectorAll('.wfn.mv-sel,.wfn.mv-auto').forEach(x=>x.classList.remove('mv-sel','mv-auto'));const {set,auto}=wfMoveSet(n.dataset.id,ui.wfDia.G);
  set.forEach(id=>{const el=document.getElementById('wfn-'+id);el&&el.classList.add(auto.has(id)?'mv-auto':'mv-sel')})},true);
document.addEventListener('pointerout',e=>{const n=e.target.closest&&e.target.closest('.wfd .wfn');if(n&&!wfPtr)document.querySelectorAll('.wfn.mv-sel,.wfn.mv-auto').forEach(x=>x.classList.remove('mv-sel','mv-auto'))},true);
document.addEventListener('pointermove',e=>{const p=wfPtr;if(!p)return;
  if(!(e.buttons&1)){wfCancelPtr(true);return}            // released outside the window: never resume later
  if(!wfPtrLive(p)){wfCancelPtr(false);return}
  const z=wfZoom(),dx=(e.clientX-p.x0)/z,dy=(e.clientY-p.y0)/z;
  if(p.kind==='pan'){p.moved=true;p.wr.scrollLeft=p.sl-(e.clientX-p.x0);p.wr.scrollTop=p.st-(e.clientY-p.y0);e.preventDefault();return}
  if(!p.moved){if(Math.abs(e.clientX-p.x0)<5&&Math.abs(e.clientY-p.y0)<5)return;p.moved=true;document.body.classList.add('wf-dragging');
    p.capEl=p.box;try{p.box.setPointerCapture(p.pointerId)}catch(_){}
    if(p.kind==='node'){ui.wfMenu=null;const m=document.querySelector('.wfmenu');m&&m.remove();wfDragStart(p)}
    if(p.kind==='zone')wfZoneStart(p)}
  e.preventDefault();
  if(p.kind==='node'){const r=wfDragOwn(p,dx,dy,false);p.last=r;wfRepaint(r.own,p,r.guides)}
  else if(p.kind==='seg'){const own=wfSegOwn(p,dx,dy);p.last={own};wfRepaint(own,p,p.guides)}
  else if(p.kind==='end'){const r=wfEndOwn(p,e);p.last=r;wfRepaint(r?r.own:null,p,r&&r.g,r&&r.hl)}
  else if(p.kind==='zone'){const own=wfZoneOwn(p,dx,false);wfRepaint(own,p)}
  else if(p.kind==='conn')wfConnPreview(p,e);
  else if(p.kind==='rect'){const L=wfLocal(e),b=p.box;let r=b.querySelector('.wfrect');if(!r){r=document.createElement('div');r.className='wfrect';b.appendChild(r)}
    const x=Math.min(L.x,p.lx),y=Math.min(L.y,p.ly);Object.assign(r.style,{left:x+'px',top:y+'px',width:Math.abs(L.x-p.lx)+'px',height:Math.abs(L.y-p.ly)+'px'});p.lx1=L.x;p.ly1=L.y}
},true);
document.addEventListener('pointerup',e=>{const p=wfPtr;if(!p)return;wfPtr=null;document.body.classList.remove('wf-dragging');
  try{if(p.capEl&&p.capEl.hasPointerCapture(p.pointerId))p.capEl.releasePointerCapture(p.pointerId)}catch(_){}
  if(p.kind==='pan'){p.wr.classList.remove('panning');if(p.moved)ui.wfSuppress=Date.now();return}
  if(p.kind==='rect'){document.querySelectorAll('.wfrect').forEach(x=>x.remove());
    if(!p.moved){if(!p.add&&((ui.wfMulti||[]).length||ui.wfSel)){ui.wfMulti=[];ui.wfSel=null;wfRerender()}return}   // a click on empty canvas: nothing selected
    ui.wfSuppress=Date.now();const G=ui.wfDia&&ui.wfDia.G;if(!G)return;const {W,H}=WFL,x0=Math.min(p.lx,p.lx1),x1=Math.max(p.lx,p.lx1),y0=Math.min(p.ly,p.ly1),y1=Math.max(p.ly,p.ly1);
    const hit=[...G.pos.entries()].filter(([,q])=>q.x<x1&&q.x+W>x0&&q.y<y1&&q.y+H>y0).map(([id])=>id);
    ui.wfMulti=p.add?[...new Set([...(ui.wfMulti||[]),...hit])]:hit;ui.wfSel=ui.wfMulti.length===1?ui.wfMulti[0]:null;ui.wfMenu=null;ui.wfEdge=null;wfRerender();return}
  if(p.kind==='seg'&&!p.moved){ui.wfSegSel={k:ui.wfEdge,j:p.j};ui.wfBendAt=null;document.querySelectorAll('.wfh.sel,.wfbp').forEach(x=>x.classList.contains('wfbp')?x.remove():x.classList.remove('sel'));const h=document.querySelector(`.wfh[data-wfseg="${p.j}"]`);h&&h.classList.add('sel');wfBarRefresh();return}
  if(!p.moved)return;                                    // a click: selection / opening work as before
  ui.wfSuppress=Date.now();
  if(!wfPtrLive(p))return;
  const z=wfZoom(),dx=(e.clientX-p.x0)/z,dy=(e.clientY-p.y0)/z;
  if(p.kind==='node'){const r=wfDragOwn(p,dx,dy,true);wfLayCommit(p.cx,r.own)}
  else if(p.kind==='seg'){const own=wfSegOwn(p,dx,dy);ui.wfSegSel=null;ui.wfBendAt=null;wfLayCommit(p.cx,own)}
  else if(p.kind==='zone')wfLayCommit(p.cx,wfZoneOwn(p,dx,true));
  else if(p.kind==='end'){const r=wfEndOwn(p,e);if(r&&r.ok)wfLayCommit(p.cx,r.own);else{wfRepaint(null);toast('The arrow end stays where it was: drop it on a side of its own block.')}}
  else if(p.kind==='conn'){const tg=document.elementFromPoint(e.clientX,e.clientY),n=tg&&tg.closest&&tg.closest('.wfd .wfn');const tmp=document.querySelector('.wfe-tmp');if(tmp)tmp.innerHTML='';if(n&&n.dataset.id!==p.from)wfAskLink(p.from,n.dataset.id)}
},true);
const wfCancelAll=()=>wfCancelPtr(true);
document.addEventListener('pointercancel',wfCancelAll,true);
document.addEventListener('lostpointercapture',e=>{if(wfPtr&&wfPtr.capEl===e.target&&wfPtr.moved)wfCancelPtr(true)},true);
window.addEventListener('blur',wfCancelAll);window.addEventListener('hashchange',()=>{wfCancelAll();wfFloatClose(true);ui.wfFs=false});document.addEventListener('visibilitychange',wfCancelAll);
/* a drag never counts as a click; Shift/Ctrl+click selects several blocks; clicks in connection modes build A → B */
document.addEventListener('click',e=>{
  const inD=e.target.closest&&e.target.closest('.wfd');
  if(ui.wfSuppress&&Date.now()-ui.wfSuppress<400&&(inD||!e.target.isConnected)){ui.wfSuppress=0;e.stopImmediatePropagation();e.preventDefault();return}
  const n=inD&&e.target.closest('.wfn');if(!n)return;const cx=wfCurCtx();if(!cx)return;
  if(ui.wfRecon){e.stopImmediatePropagation();e.preventDefault();wfAskReconnect(n.dataset.id);return}
  if(ui.wfConn){e.stopImmediatePropagation();e.preventDefault();const id=n.dataset.id;
    if(!ui.wfConn.from){ui.wfConn.from=id;wfRerender()}else if(id===ui.wfConn.from){ui.wfConn.from=null;wfRerender()}else wfAskLink(ui.wfConn.from,id);return}
  if(ui.wfBrPick){e.stopImmediatePropagation();e.preventDefault();const r=ui.wfBrPick;ui.wfBrPick=null;wfPickBranch(r.id,r.b,n.dataset.id);return}
  if(cx.canEdit&&(e.shiftKey||e.ctrlKey||e.metaKey)){e.stopImmediatePropagation();e.preventDefault();const id=n.dataset.id;let m=ui.wfMulti||[];if(!m.length&&ui.wfSel&&ui.wfSel!==id&&ui.wfDia.G.pos.has(ui.wfSel))m=[ui.wfSel];
    ui.wfMulti=m.includes(id)?m.filter(x=>x!==id):[...m,id];ui.wfSel=ui.wfMulti.length===1?ui.wfMulti[0]:null;ui.wfEdge=null;ui.wfMenu=null;wfRerender();return}
  ui.wfMulti=[];
  /* Company workflow: select the block and offer a small menu next to it (the view does not move) */
  if(cx.scope==='std'){e.stopImmediatePropagation();e.preventDefault();const id=n.dataset.id;ui.wfSel=id;ui.wfEdge=null;ui.wfMenu=id;if(ui.wfLocate===id)ui.wfLocate=null;wfRerender();
    const b=document.querySelector('.wfmenu button');b&&b.focus({preventScroll:true});return}
},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(wfPtr&&wfPtr.moved){e.preventDefault();e.stopImmediatePropagation();wfCancelPtr(true);return}
    const mr=document.getElementById('modal-root');if(mr&&mr.innerHTML)return;   // a dialog closes first
    if(ui.wfFloat){e.preventDefault();e.stopImmediatePropagation();wfFloatClose();return}
    if(ui.wfMenu){e.preventDefault();ui.wfMenu=null;wfRerender();const n=document.getElementById('wfn-'+ui.wfSel);n&&n.focus({preventScroll:true});return}
    if(ui.wfRecon){e.preventDefault();ui.wfRecon=null;wfRerender();return}
    if(ui.wfBrPick){e.preventDefault();ui.wfBrPick=null;wfRerender();return}
    if(ui.wfConn){e.preventDefault();ui.wfConn=null;wfRerender();return}
    if(ui.wfEdge||(ui.wfMulti||[]).length){ui.wfEdge=null;ui.wfMulti=[];wfRerender();return}
    /* last: leave full screen (an open dialog, side panel or menu closes first) */
    if(ui.wfFs&&!ui.panel&&!ui.legendOpen&&!document.querySelector('.ctxm:not([hidden]),.menu:not([hidden])')){e.preventDefault();e.stopImmediatePropagation();wfFullScreen(false);return}}
  /* keyboard: Alt + arrows moves the focused block (same rules as dragging) */
  const n=e.target.closest&&e.target.closest('.wfd .wfn');if(!n||!e.altKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  const cx=wfCurCtx();if(!cx||!cx.canEdit)return;e.preventDefault();
  const p={kind:'node',id:n.dataset.id,cx,el:n,ctxId:wfCtxId(cx),noSnap:true};wfDragStart(p);const st=e.shiftKey?48:12;
  const r=wfDragOwn(p,e.key==='ArrowLeft'?-st:e.key==='ArrowRight'?st:0,e.key==='ArrowUp'?-st:e.key==='ArrowDown'?st:0,true);wfLayCommit(cx,r.own);
  const f=document.getElementById('wfn-'+p.id);f&&f.focus({preventScroll:true});
},true);

/* ----- zone boundaries: drag to change the space between zones (later zones move; vertical positions kept) ----- */
function wfZoneStart(p){const D=ui.wfDia,lay=wfLayEff(p.cx),G=wfGeom(D.nodes,D.o,lay),z=p.z;
  let prev=-Infinity,minZ=Infinity;D.nodes.forEach(n=>{const k=G.Z.get(n.id),q=G.pos.get(n.id);if(k<z)prev=Math.max(prev,q.x+WFL.W);else minZ=Math.min(minZ,q.x)});
  Object.assign(p,{G0:G,prev,minZ,bx:G.zb[z],lo:prev+WFL.ZMIN-minZ})}
function wfZoneOwn(p,dx,final){const D=ui.wfDia,G=p.G0,own=wfOwnCopy(p.cx),d=Math.round(Math.max(p.lo,dx));wfFreeze(own,G,D.nodes);
  D.nodes.forEach(n=>{if(G.Z.get(n.id)>=p.z)own.n[n.id].x+=d});
  own.zg={...(own.zg||{})};own.zg[p.z]=Math.round(p.minZ+d-p.prev);
  G.edges.forEach(e=>{if(!e.manual)return;const za=G.Z.get(e.a),zb=G.Z.get(e.b);if(za>=p.z||zb>=p.z)own.e[e.k]={...(own.e[e.k]||{}),s:wfCoordsStore(e,e.coords.map((v,i)=>((i%2===0)===e.hz)&&v>=p.bx?v+d:v),G),f:wfFP(e,G,own)}});
  if(final)wfDims(own,D.nodes,D.o,p.cx);return own}
/* Fit zones to content: empty vertical bands wider than needed shrink (order, lanes and vertical positions kept) */
function wfFitZones(cx){
  const D=ui.wfDia,own=wfCompact(D.nodes,D.o,wfLayEff(cx),wfOwnCopy(cx),cx);
  wfLayCommit(cx,own);toast('Zones fitted to their content. Order, specialties and dependencies are unchanged.');
}
/* remove empty vertical bands (between and inside zones), keeping order, lanes and vertical positions */
function wfCompact(nodes,o,lay,own,cx){
  const G=wfGeom(nodes,o,lay),{W,GX,ZFIT,LW,P}=WFL;wfFreeze(own,G,nodes);const D={nodes,o};
  const items=D.nodes.map(n=>({id:n.id,x:G.pos.get(n.id).x,z:G.Z.get(n.id)})).sort((a,b)=>a.x-b.x);
  const cl=[];items.forEach(it=>{const c=cl[cl.length-1];if(c&&it.x<c.end)c.end=Math.max(c.end,it.x+W),c.ids.push(it.id),c.z=Math.max(c.z,it.z);else cl.push({start:it.x,end:it.x+W,ids:[it.id],z:it.z,z0:it.z})});
  let shift=0;const shifts=[];cl.forEach((c,i)=>{const gap=i===0?c.start-(LW+P):c.start-cl[i-1].end,target=i===0?0:(Math.floor(c.z0/3)>Math.floor(cl[i-1].z/3)?WFL.PFIT:c.z0>cl[i-1].z?ZFIT:GX);shift+=Math.max(0,gap-target);shifts.push({from:c.start,shift})});
  const sh=x=>{let s=0;for(const v of shifts){if(x>=v.from-0.5)s=v.shift;else break}return s};
  cl.forEach((c,i)=>c.ids.forEach(id=>{own.n[id].x=Math.round(own.n[id].x-shifts[i].shift)}));
  G.edges.forEach(e=>{if(!e.manual)return;own.e[e.k]={...(own.e[e.k]||{}),s:wfCoordsStore(e,e.coords.map((v,i)=>((i%2===0)===e.hz)?v-sh(v):v),G),f:wfFP(e,G,own)}});
  own.zg={};const Gn=wfDims(own,D.nodes,D.o,cx);for(let z=1;z<Gn.nz;z++){if(Gn.zr[z]){let pm=-Infinity;for(let k=0;k<z;k++)if(Gn.zr[k])pm=Math.max(pm,Gn.zr[k].max);if(pm>-Infinity)own.zg[z]=Math.max(WFL.ZMIN,Math.round(Gn.zr[z].min-pm))}}
  return own;
}
/* the first layout of a filtered view: the visible blocks where the all-specialties view has them, without the
   space the hidden ones used; nothing is saved until it is changed, and the all-specialties view is never touched */
function wfDeriveFor(nodes,o){
  const c=o.ctx;if(!c||!wfFiltered(c.key))return;const id=c.scope==='std'?'std::'+c.key:'proj:'+c.pid+':'+c.key;
  const has=c.scope==='std'?!!(wfEdit().layout||{})[c.key]:!!((project(c.pid)||{}).wfLayout||{})[c.key]||!!(wfStd().layout||{})[c.key];
  ui.wfDerived=ui.wfDerived||{};if(has){delete ui.wfDerived[id];return}
  const full=wfLayCtx({...c,key:wfKeyBase(c.key)}),src=full?wfLayEff(full):null,ids=new Set(nodes.map(n=>n.id));
  const sig=JSON.stringify([src,[...ids]]);if(ui.wfDerived[id]&&ui.wfDerived[id].sig===sig)return;
  const lay={n:{},l:{},e:{}};if(src){Object.entries(src.n||{}).forEach(([k,p])=>{if(ids.has(k))lay.n[k]={...p}});Object.entries(src.e||{}).forEach(([k,v])=>{const [a,b]=k.split('>');if(ids.has(a)&&ids.has(b)&&v&&!v.auto)lay.e[k]=wfClone(v)})}
  if(!Object.keys(lay.n).length){ui.wfDerived[id]={sig,lay:null};return}
  ui.wfDerived[id]={sig,lay:wfCompact(nodes,o,lay,wfClone(lay),{scope:'std',key:c.key,own:lay})};
}

/* ----- moving blocks ----- */
/* what a drag moves: the grabbed activity, or the whole selection when it is part of it, plus (only with the
   "Move with successors" option) what follows it. Dependencies never limit the move: the arrows adapt. */
function wfMoveSet(id,G){const sel=(ui.wfMulti||[]).filter(x=>G.pos.has(x)),set=new Set(sel.length>1&&sel.includes(id)?sel:[id]),auto=new Set();
  if(prefs.wfMoveSucc){const q=[...set];while(q.length){const a=q.shift();G.edges.forEach(e=>{if(e.a===a&&!set.has(e.b)&&!auto.has(e.b)){auto.add(e.b);q.push(e.b)}})}}
  return {set:new Set([...set,...auto]),auto}}
function wfDragStart(p){
  const D=ui.wfDia,cx=p.cx,lay=wfLayEff(cx),G=wfGeom(D.nodes,D.o,lay),me=G.pos.get(p.id),{W}=WFL;p.lay=lay;
  const {set,auto}=wfMoveSet(p.id,G);
  /* the only limits: the left edge of the canvas and the zones (a block never enters an earlier zone, minimum space);
     the zone that stops the move is shown while dragging */
  let lo=WFL.LW+WFL.P-Math.min(...[...set].map(id=>G.pos.get(id).x)),limZ=null;
  set.forEach(id=>{const z=G.Z.get(id);if(!z)return;let m=-Infinity;D.nodes.forEach(n=>{const zn=G.Z.get(n.id);if(!set.has(n.id)&&zn<z)m=Math.max(m,G.pos.get(n.id).x+W+WFL.ZMIN)});if(m>-Infinity&&m-G.pos.get(id).x>lo){lo=m-G.pos.get(id).x;limZ=z}});
  /* vertical: every member keeps the same offset; none goes above the top of its lane */
  const dyLo=Math.max(...[...set].map(id=>WFL.TOP-G.pos.get(id).dy));
  const gap0={};for(let z=1;z<G.nz;z++){if(!G.zr[z])continue;let pm=-Infinity;for(let k=0;k<z;k++)if(G.zr[k])pm=Math.max(pm,G.zr[k].max);if(pm>-Infinity)gap0[z]=G.zr[z].min-pm}
  Object.assign(p,{G0:G,set,auto,lo:Math.min(lo,0),hi:Infinity,limZ,dyLo:Math.min(dyLo,0),me,snap:{},gap0});
  set.forEach(id=>{const el=document.getElementById('wfn-'+id);el&&el.classList.add('dragging')});
}
/* alignment guides: edges and centres of the other visible blocks (x: any lane; y: same lane) */
function wfSnap(p,dx,dy){
  const {W,H,SNAP}=WFL,G=p.G0,me=p.me,lane=G.by.get(p.id).lane,out={dx,dy,g:[]};if(p.noSnap)return out;
  const others=[...G.pos.entries()].filter(([id])=>!p.set.has(id));
  const pick=(mine,refs,cur)=>{let best=null,keep=null;for(const r of refs)for(const m of mine){const d=r.v-m.v,ad=Math.abs(d);
      if(cur&&cur.v===r.v&&cur.k===m.k&&ad<=SNAP+3)keep={d,v:r.v,k:m.k,id:r.id};if(ad<=SNAP&&(!best||ad<Math.abs(best.d)))best={d,v:r.v,k:m.k,id:r.id}}
    /* stay on the current guide unless another one is clearly closer: no jumping between near references */
    return keep&&(!best||Math.abs(best.d)>Math.abs(keep.d)-2)?keep:best};
  const nx=me.x+dx,ny=me.dy+dy;
  const xr=others.flatMap(([id,q])=>[{v:q.x,id},{v:q.x+W/2,id},{v:q.x+W,id}]),xm=[{v:nx,k:'l'},{v:nx+W/2,k:'c'},{v:nx+W,k:'r'}];
  const bx=pick(xm,xr,p.snap.x);if(bx){out.dx=dx+bx.d;p.snap.x=bx;const q=G.pos.get(bx.id);out.g.push({axis:'x',v:bx.v,a:Math.min(q.y,me.y+dy),b:Math.max(q.y+H,me.y+dy+H)})}else p.snap.x=null;
  const yr=others.filter(([id])=>G.by.get(id).lane===lane).flatMap(([id,q])=>[{v:q.dy,id},{v:q.dy+H/2,id},{v:q.dy+H,id}]),ym=[{v:ny,k:'t'},{v:ny+H/2,k:'m'},{v:ny+H,k:'b'}];
  const by=pick(ym,yr,p.snap.y);if(by){out.dy=dy+by.d;p.snap.y=by;const q=G.pos.get(by.id);out.g.push({axis:'y',v:by.v,lane,a:Math.min(q.x,me.x+out.dx),b:Math.max(q.x+W,me.x+out.dx+W)})}else p.snap.y=null;
  return out;
}
function wfDragOwn(p,dx0,dy0,final){
  const D=ui.wfDia,own=wfOwnCopy(p.cx),G=p.G0,{W,H,GY}=WFL;
  wfFreeze(own,G,D.nodes);
  const s=wfSnap(p,dx0,dy0);
  const ddx=Math.round(Math.max(p.lo,Math.min(p.hi,s.dx))),ddy=Math.round(Math.max(p.dyLo,s.dy));p.limitOn=p.limZ!=null&&s.dx<p.lo-1;
  const moved=new Map();p.set.forEach(id=>{const q=G.pos.get(id);own.n[id].x=Math.round(q.x+ddx);own.n[id].dy=Math.round(q.dy+ddy);moved.set(id,{dx:ddx,dy:ddy})});
  /* zones follow the content: a later zone moves right when an earlier one needs the space (shown while dragging) */
  for(let z=1;z<G.nz;z++){let need=-Infinity,minZ=Infinity;D.nodes.forEach(n=>{const zz=G.Z.get(n.id),q=own.n[n.id];if(zz<z)need=Math.max(need,q.x+W+Math.min(wfZGap(p.lay,z,zz),p.gap0[z]==null?Infinity:Math.max(WFL.ZMIN,p.gap0[z])));else if(zz===z&&!p.set.has(n.id))minZ=Math.min(minZ,q.x)});
    if(need>-Infinity&&minZ<Infinity&&minZ<need){const d=Math.round(need-minZ);D.nodes.forEach(n=>{if(G.Z.get(n.id)>=z&&!p.set.has(n.id)){own.n[n.id].x+=d;const m=moved.get(n.id)||{dx:0,dy:0};moved.set(n.id,{dx:m.dx+d,dy:m.dy})}})}}
  /* routes between blocks that moved together keep their shape (bends move with them) */
  G.edges.forEach(e=>{if(!e.manual)return;const a=moved.get(e.a),b=moved.get(e.b);if(a&&b&&a.dx===b.dx&&a.dy===b.dy&&(a.dx||a.dy))own.e[e.k]={...(own.e[e.k]||{}),s:wfCoordsStore(e,e.coords.map((v,i)=>((i%2===0)===e.hz)?v+a.dx:v+a.dy),G),f:wfFP(e,G,own)}});
  /* real overlaps: shown in the preview; when dropped, only the moved blocks step down below the one they cover */
  const lane=id=>G.by.get(id).lane,hit=(a,b)=>Math.abs(own.n[a].x-own.n[b].x)<W+8&&Math.abs(own.n[a].dy-own.n[b].dy)<H+GY;
  p.overlap=[];p.set.forEach(id=>D.nodes.forEach(n=>{if(!p.set.has(n.id)&&lane(n.id)===lane(id)&&hit(id,n.id))p.overlap.push(id,n.id)}));
  if(final){
    /* one block: it steps down below what it covers; a selection steps down together, keeping its distribution */
    const need=id=>{const a={...own.n[id]},d0=a.dy;let g=0,c;while(g++<100&&(c=D.nodes.find(n=>!p.set.has(n.id)&&lane(n.id)===lane(id)&&Math.abs(own.n[n.id].x-a.x)<W+8&&Math.abs(own.n[n.id].dy-a.dy)<H+GY)))a.dy=own.n[c.id].dy+H+GY;return a.dy-d0};
    let sh=0;for(let g=0;g<20;g++){const m=Math.max(0,...[...p.set].map(need));if(!m)break;sh+=m;p.set.forEach(id=>{own.n[id].dy+=m})}
    wfDims(own,D.nodes,D.o,p.cx);
  }
  return {own,guides:s.g};
}

/* ----- editing a route: segments and ends ----- */
function wfEdgeNow(cx){const D=ui.wfDia,G=wfGeom(D.nodes,D.o,wfLayEff(cx));return {G,e:G.edges.find(x=>x.k===ui.wfEdge)}}
function wfSegOwn(p,dx,dy){
  if(!p.base){const {G,e}=wfEdgeNow(p.cx);if(!e)return wfOwnCopy(p.cx);let c=wfFullCoords(e),ci=wfCtrlOf(e,c,p.j);
    /* the first move after the start: two coordinates are added so that move gets its own line */
    if(p.j===1){c=[e.hz?e.S0.x:e.S0.y,e.hz?e.S0.y:e.S0.x,...c];ci=1}
    p.base={G,e,c,ci,snap:null}}
  const {G,e,c}=p.base,s=c.slice(),i=p.base.ci;if(i==null)return wfOwnCopy(p.cx);
  const isX=(i%2===0)===e.hz,sn=wfSegSnap(p,isX,s[i]+(isX?dx:dy));s[i]=Math.round(sn.v);p.guides=sn.g;
  /* bends that are no longer needed go away (two lines in line become one); the drag always starts from the
     route as it was, so the simplification never jumps while dragging and is the same when dropped */
  const own=wfOwnCopy(p.cx);own.e[ui.wfEdge]={...(own.e[ui.wfEdge]||{}),a:e.A,b:e.B,s:wfCoordsStore(e,wfRouteSimplify(e,s),G),f:wfFP(e,G)};return own;
}
/* ----- v1.9: segments snap like blocks; routes stay simple; bends are added and removed explicitly ----- */
const wfEq=(a,b)=>Math.abs(a-b)<0.5;
/* a polyline from the start (S0) to the end (E0) of the route, both kept: no repeated points, no zero-length
   segments and no point in the middle of a straight line */
function wfPolyNorm(M){
  const q=[];M.forEach(p=>{const l=q[q.length-1];if(!l||!(wfEq(p[0],l[0])&&wfEq(p[1],l[1])))q.push([p[0],p[1]])});
  for(let g=0;g<200;g++){let ch=false;
    for(let i=1;i<q.length-1;i++){const a=q[i-1],b=q[i],c=q[i+1];if((wfEq(a[0],b[0])&&wfEq(b[0],c[0]))||(wfEq(a[1],b[1])&&wfEq(b[1],c[1]))){q.splice(i,1);ch=true;break}}
    for(let i=1;!ch&&i<q.length;i++)if(wfEq(q[i][0],q[i-1][0])&&wfEq(q[i][1],q[i-1][1])){q.splice(i===q.length-1?i-1:i,1);ch=true}
    if(!ch||q.length<3)break}
  return q;
}
/* the stored form of a polyline: alternating coordinates after the start, the first on the axis of the start */
function wfPolyCoords(q,hz){const out=[];let cur=q[0],h=hz;
  for(let k=1;k<q.length;k++){const p=q[k],horiz=wfEq(p[1],cur[1]);if(horiz!==h){out.push(h?cur[0]:cur[1]);h=!h}out.push(h?p[0]:p[1]);h=!h;cur=p}
  return out.map(v=>Math.round(v))}
const wfCanon=(e,c)=>wfPolyNorm(wfRoutePts(e.S,e.S0,c,e.E0,e.E,e.hz).pts.slice(1,-1));
/* the same drawing with the fewest coordinates: the manual detours that are still needed are kept as they are */
function wfRouteSimplify(e,coords){
  const key=x=>JSON.stringify(wfCanon(e,x).map(p=>p.map(Math.round)));let c=wfPolyCoords(wfCanon(e,coords),e.hz);const k0=key(c);
  while(c.length&&key(c.slice(0,-1))===k0)c=c.slice(0,-1);
  return c}
/* what a dragged segment snaps to: the other segments and the ends of the same arrow first (aligning them removes
   the bend between them), then the edges and centres of the blocks and the segments of other arrows (only visual:
   two arrows are never joined). Tolerance in screen pixels, so it feels the same at every zoom. */
function wfSegSnap(p,isX,v){
  const {e,G}=p.base,z=wfZoom(),tol=WFL.SNAP/z,keepTol=(WFL.SNAP+1)/z,ax=isX?0:1,oa=1-ax,P=e.pts,{W,H}=WFL;
  const segs=pts=>pts.slice(0,-1).map((a,j)=>[a,pts[j+1],j]).filter(([a,b])=>wfEq(a[ax],b[ax])&&!wfEq(a[oa],b[oa]));
  const mine=p.j===1?[P[1],P[2]]:[P[p.j],P[p.j+1]],mlo=Math.min(mine[0][oa],mine[1][oa]),mhi=Math.max(mine[0][oa],mine[1][oa]);
  const refs=[];
  segs(P).forEach(([a,b,j])=>{if(j!==p.j)refs.push({v:a[ax],lo:Math.min(a[oa],b[oa]),hi:Math.max(a[oa],b[oa]),own:true})});
  [e.S0,e.E0].forEach(q=>refs.push({v:isX?q.x:q.y,lo:isX?q.y:q.x,hi:isX?q.y:q.x,own:true}));
  G.pos.forEach(q=>(isX?[q.x,q.x+W/2,q.x+W]:[q.y,q.y+H/2,q.y+H]).forEach(r=>refs.push({v:r,lo:isX?q.y:q.x,hi:isX?q.y+H:q.x+W})));
  G.edges.forEach(o=>{if(o.k!==e.k)segs(o.pts.slice(1,-1)).forEach(([a,b])=>refs.push({v:a[ax],lo:Math.min(a[oa],b[oa]),hi:Math.max(a[oa],b[oa])}))});
  let best=null;const cur=p.base.snap;
  /* the same arrow first: when one of its lines is within reach it wins (that is what removes bends) */
  for(const own of [true,false]){for(const r of refs){if(!!r.own!==own)continue;const d=Math.abs(r.v-v);if(d>tol)continue;if(!best||d<best.sc)best={...r,sc:d}}if(best)break}
  /* stay on the current reference unless another one is clearly closer: no jumping between near lines */
  if(cur&&Math.abs(cur.v-v)<=keepTol&&(!best||(cur.own&&!best.own)||(!!best.own===!!cur.own&&Math.abs(best.v-v)>Math.abs(cur.v-v)-2/z)))best=cur;
  p.base.snap=best;if(!best)return {v,g:[]};
  const a=Math.min(mlo,best.lo),b=Math.max(mhi,best.hi);
  return {v:best.v,g:[{axis:isX?'x':'y',abs:true,seg:true,v:best.v,a,b}]};
}
/* the point of the arrow nearest to a click, and the segment it is on (in the S0 … E0 polyline) */
function wfNearOnRoute(M,at){let best=null;
  for(let j=0;j<M.length-1;j++){const a=M[j],b=M[j+1];if(wfEq(a[0],b[0])&&wfEq(a[1],b[1]))continue;const v=wfEq(a[0],b[0]),ax=v?1:0,lo=Math.min(a[ax],b[ax]),hi=Math.max(a[ax],b[ax]),t=Math.max(lo,Math.min(hi,ax?at.y:at.x)),q=v?[a[0],t]:[t,a[1]],d=Math.hypot(q[0]-at.x,q[1]-at.y);
    if(!best||d<best.d)best={j,q,d}}
  return best}
/* Add bend: a detour (two new lines and a parallel one) at the clicked point; it goes to the side that crosses no
   block and every new line gets its own handle. No diagonals; the ends stay on their blocks. */
function wfBendAdd(cx,at){
  const {G,e:E}=wfEdgeNow(cx);if(!E||!at)return false;const M=E.pts.slice(1,-1),hit=wfNearOnRoute(M,at);if(!hit){toast('Click a point on the selected line first.');return false}
  const a=M[hit.j],b=M[hit.j+1],v=wfEq(a[0],b[0]),ax=v?1:0,sg=Math.sign(b[ax]-a[ax])||1,len=Math.abs(b[ax]-a[ax]);
  let m=hit.q[ax],half=Math.min(36,Math.abs(m-a[ax])-6,Math.abs(b[ax]-m)-6);
  if(half<10){m=(a[ax]+b[ax])/2;half=Math.min(36,len/2-6)}
  if(half<10){toast('This part of the line is too short for a bend: pick a longer part or drag it longer first.');return false}
  const pt=(along,off)=>v?[a[0]+off,along]:[along,a[1]+off];
  const build=off=>[...M.slice(0,hit.j+1),pt(m-sg*half,0),pt(m-sg*half,off),pt(m+sg*half,off),pt(m+sg*half,0),...M.slice(hit.j+1)];
  const rects=[...G.pos.entries()].map(([id,q])=>({id,...q}));let poly=null,off0=32;
  for(const off of [32,-32,56,-56,88,-88,124,-124,164,-164,208,-208]){const q=build(off);if(!wfCrosses([E.S,...q,E.E],rects,[E.a,E.b])){poly=q;off0=off;break}}
  if(!poly)poly=build(off0);
  const c=wfRouteSimplify(E,wfPolyCoords(wfPolyNorm(poly),E.hz)),np=wfRoutePts(E.S,E.S0,c,E.E0,E.E,E.hz).pts,p2=pt(m-sg*half,off0),p3=pt(m+sg*half,off0);
  const j=np.findIndex((q,i)=>i<np.length-1&&wfEq(q[0],p2[0])&&wfEq(q[1],p2[1])&&wfEq(np[i+1][0],p3[0])&&wfEq(np[i+1][1],p3[1]));
  ui.wfBendAt=null;ui.wfSegSel=j>0?{k:E.k,j}:null;
  const own=wfOwnCopy(cx);own.e[ui.wfEdge]={...(own.e[ui.wfEdge]||{}),a:E.A,b:E.B,s:wfCoordsStore(E,c,G),f:wfFP(E,G)};wfLayCommit(cx,own);return true;
}
/* Remove bend: the selected line goes away and its neighbours are joined, when the route stays valid */
function wfBendRemove(cx,j){
  const {G,e:E}=wfEdgeNow(cx);if(!E)return false;const c=wfFullCoords(E),i=j===1?null:wfCtrlOf(E,c,j);
  if(i==null||c.length<2){toast('There is no bend to remove there.');return false}
  const n=c.slice();if(i+1<n.length)n.splice(i,2);else n.splice(i-1,2);
  const s=wfRouteSimplify(E,n),rects=[...G.pos.entries()].map(([id,q])=>({id,...q}));
  if(wfCrosses(wfRoutePts(E.S,E.S0,s,E.E0,E.E,E.hz).pts,rects,[E.a,E.b])&&!wfCrosses(E.pts,rects,[E.a,E.b])){toast('Removing this bend would take the line across a block. Move the segment instead.');return false}
  if(JSON.stringify(wfCanon(E,s))===JSON.stringify(wfCanon(E,wfFullCoords(E)))){toast('There is no bend to remove there.');return false}
  ui.wfSegSel=null;ui.wfBendAt=null;
  const own=wfOwnCopy(cx);own.e[ui.wfEdge]={...(own.e[ui.wfEdge]||{}),a:E.A,b:E.B,s:wfCoordsStore(E,s,G),f:wfFP(E,G)};wfLayCommit(cx,own);return true;
}
/* segment handles, the Add bend point and the two ends sit ABOVE the cards: an end inside a card (the wavy bottom of a
   document) or on its border can always be clicked; elsewhere the layer lets the clicks through to the cards */
function wfHdLayer(G){return `<svg class="wfsvg wfsvg-top" width="${G.wd}" height="${G.ht}" aria-hidden="false"><g class="wfe-hd">${ui.wfHdHTML||''}</g></svg>`}
/* only the bar is redrawn (the diagram keeps its elements, so a double-click still reaches them) */
function wfBarRefresh(){const D=ui.wfDia;if(!D||!D.G)return;const cx=wfLayCtx(D.o.ctx),bar=document.querySelector('.wflay-bar');if(cx&&bar){const t=document.createElement('div');t.innerHTML=wfLayBar(cx,D.G);bar.replaceWith(t.firstElementChild)}}
/* the route with its finishing moves written out, so every middle segment is controlled by one coordinate */
function wfFullCoords(e){const p=e.pts,c=[];let h=e.hz;for(let j=2;j<p.length-2;j++){c.push(h?p[j][0]:p[j][1]);h=!h}return c}
function wfCtrlOf(e,c,j){/* segment j starts at point j; with full coords point j (j≥2) comes from coordinate j-2 */return j>=2&&j-2<c.length?j-2:null}
/* an end of the arrow moves along the sides of its own block; the route is recomputed for the new direction */
function wfEndOwn(p,ev){
  if(!p.base){const {G,e}=wfEdgeNow(p.cx);if(!e)return null;p.base={G,e,snap:null}}
  const {G,e}=p.base,mine=p.which==='a',id=mine?e.a:e.b,q=G.pos.get(id),L=wfLocal(ev),x=L.x,y=L.y,{W,H}=WFL,sh=wfShapeOf(G.by.get(id)),z=wfZoom();
  const far=x<q.x-48||x>q.x+W+48||y<q.y-48||y>q.y+H+48;
  const d={l:Math.abs(x-q.x),r:Math.abs(x-q.x-W),t:Math.abs(y-q.y),b:Math.abs(y-q.y-H)},side=Object.keys(d).sort((a,b)=>d[a]-d[b])[0];
  let t=side==='l'||side==='r'?Math.max(0,Math.min(1,(y-q.y)/H)):Math.max(0,Math.min(1,(x-q.x)/W));
  /* snapping (v1.10): along its side the end aligns with the other end (a straight arrow) or with the lines of the
     route that run the same way (the bend between them goes away). Screen-pixel tolerance; the end stays on the
     card's outline (also on the wavy bottom of a document) and the card does not move. */
  const along=side==='l'||side==='r'?1:0,ptAt=tt=>{const P=wfAnchorPt(q,{side,t:tt},0,sh);return [P.x,P.y]},v=ptAt(t)[along],tol=WFL.SNAP/z,keep=(WFL.SNAP+1)/z;
  const other=mine?e.E:e.S,oSide=(mine?e.B:e.A).side,refs=[];
  if((oSide==='l'||oSide==='r')===(along===1))refs.push({v:along?other.y:other.x,from:along?other.x:other.y,straight:true});
  e.pts.slice(1,-1).forEach((P,j,M)=>{const Q=M[j+1];if(!Q||j===0||j===M.length-2)return;if(Math.abs(P[along]-Q[along])<0.5&&Math.abs(P[1-along]-Q[1-along])>=0.5)refs.push({v:P[along],from:(P[1-along]+Q[1-along])/2})});
  let best=null;refs.forEach(r=>{const dd=Math.abs(r.v-v);if(dd<=tol&&(!best||dd<best.d-(r.straight?0.01:0)))best={...r,d:dd}});
  const cur=p.base.snap;if(cur&&cur.side===side&&Math.abs(cur.v-v)<=keep&&(!best||Math.abs(best.v-v)>=Math.abs(cur.v-v)))best=cur;
  let snapped=null;
  if(best){/* the t that puts the end exactly on that line (the outline may be curved: solved numerically) */
    let lo=0,hi=1;const f=tt=>ptAt(tt)[along],up=f(1)>=f(0);
    if(best.v>=Math.min(f(0),f(1))-0.01&&best.v<=Math.max(f(0),f(1))+0.01){for(let k=0;k<40;k++){const m=(lo+hi)/2;if((f(m)<best.v)===up)lo=m;else hi=m}t=(lo+hi)/2;snapped={...best,side}}}
  p.base.snap=snapped;
  const own=wfOwnCopy(p.cx),old=own.e[ui.wfEdge]||{},a={side,t:snapped?t:Math.round(t*1000)/1000};
  const nx={a:mine?a:(old.a||e.A),b:!mine?a:(old.b||e.B)};
  const sameSide=(mine?e.A:e.B).side===side;
  const P0=wfAnchorPt(q,a,mine?0:2,sh),O0=wfOut(P0,side,!mine),e2={...e,S:mine?P0:e.S,S0:mine?O0:e.S0,E:mine?e.E:P0,E0:mine?e.E0:O0,hz:mine?(side==='l'||side==='r'):e.hz};
  if(snapped&&snapped.straight){nx.s=wfCoordsStore(e2,[e2.hz?e2.E0.x:e2.E0.y],G);nx.f=wfFP(e,G)}   // both ends at the same height (or x): one straight line
  else if(sameSide&&e.manual){/* the same side: the manual route is kept, only its first / last line follows the end */
    nx.s=wfCoordsStore(e2,wfRouteSimplify(e2,wfFullCoords(e)),G);nx.f=wfFP(e,G)}
  own.e[ui.wfEdge]=nx;   // otherwise a new direction gets a new automatic route
  const hl=side==='l'?[q.x,q.y,q.x,q.y+H]:side==='r'?[q.x+W,q.y,q.x+W,q.y+H]:side==='t'?[q.x,q.y,q.x+W,q.y]:[q.x,q.y+H,q.x+W,q.y+H];
  const P=ptAt(t),g=snapped?[{axis:along?'y':'x',abs:true,seg:true,v:snapped.v,a:Math.min(P[1-along],snapped.from),b:Math.max(P[1-along],snapped.from)}]:[];
  return {own,ok:!far,hl,g};
}
document.addEventListener('dblclick',e=>{if(!(e.target.closest&&e.target.closest('.wfd')))return;const cx=wfCurCtx();if(!cx||!cx.canEdit)return;
  const h=e.target.closest('.wfh'),hitE=e.target.closest('.wfe-hit');if(!h&&!hitE)return;e.preventDefault();
  if(h){wfBendRemove(cx,+h.dataset.wfseg);return}
  /* where several lines overlap, quick clicks choose the line (each click selects the next): no bend is added there */
  const under=[...new Set(document.elementsFromPoint(e.clientX,e.clientY).filter(x=>x.classList&&x.classList.contains('wfe-hit')).map(x=>x.dataset.wfe))];
  if(under.length>1){toast('Several lines pass here: select the one you want, click its point and use Add bend.');return}
  ui.wfEdge=hitE.dataset.wfe;wfBendAdd(cx,wfLocal(e));   // double-click on the line = Add bend at that point
},true);

/* ----- live preview: positions, lanes, separator, arrows and guides are updated in place ----- */
function wfRepaint(own,p,guides,hl){
  const D=ui.wfDia;if(!D)return;const cx=wfLayCtx(D.o.ctx);if(!cx)return;
  const G=wfGeom(D.nodes,D.o,wfLayEff(own?{...cx,own}:cx)),box=document.querySelector('.wfd');if(!box)return;
  box.style.width=G.wd+'px';box.style.height=G.ht+'px';const zm=box.parentElement;if(zm&&zm.classList.contains('wfd-zoom')){zm.style.width=Math.ceil(G.wd*wfZoom())+'px';zm.style.height=Math.ceil(G.ht*wfZoom())+'px'}
  box.querySelectorAll('.wfz,.wfzb').forEach(x=>x.remove());box.insertAdjacentHTML('afterbegin',wfZonesHTML(G,cx,!!(cx.canEdit&&ui.wfLayEdit)));const svg=box.querySelector('svg.wfsvg');if(svg){svg.setAttribute('width',G.wd);svg.setAttribute('height',G.ht)}
  G.bands.forEach(b=>{const el=box.querySelector(`.wfl[data-lane="${CSS.escape(b.l)}"]`);if(el){el.style.top=b.y+'px';el.style.height=b.h+'px';el.style.width=G.wd+'px'}});
  D.nodes.forEach(n=>{const el=document.getElementById('wfn-'+n.id),q=G.pos.get(n.id);if(el){el.style.left=q.x+'px';el.style.top=q.y+'px'}});
  const tmp=hl?`<line class="wfside" x1="${hl[0]}" y1="${hl[1]}" x2="${hl[2]}" y2="${hl[3]}"/>`:'';
  const g=box.querySelector('.wfe-g');if(g)g.innerHTML=wfEdgesSVG(G,!!cx.canEdit,tmp);{const top=box.querySelector('svg.wfsvg-top');if(top)top.outerHTML=wfHdLayer(G)}
  box.querySelectorAll('.wfzb.limit').forEach(x=>x.classList.remove('limit'));box.querySelectorAll('.wfn.overlap').forEach(x=>x.classList.remove('overlap'));
  if(p&&p.kind==='node'){if(p.limitOn){const zb=box.querySelector(`.wfzb[data-zb="${p.limZ}"]`);if(zb){zb.classList.add('limit');zb.dataset.why=`${['Inputs','Actions','Outputs'][(p.limZ-1)%3]} end here`}}
    (p.overlap||[]).forEach(id=>{const el=document.getElementById('wfn-'+id);el&&el.classList.add('overlap')})}
  const gb=box.querySelector('.wfgrpbox');if(gb)gb.innerHTML=wfGroupHTML(G);
  const gl=box.querySelector('.wfguides');if(gl)gl.innerHTML=(guides||[]).map(x=>x.abs&&x.axis==='y'?`<i class="wfg h${x.seg?' seg':''}" style="top:${Math.round(x.v)}px;left:${Math.round(x.a)-8}px;width:${Math.round(x.b-x.a)+16}px"></i>`:x.axis==='x'?`<i class="wfg v${x.seg?' seg':''}" style="left:${Math.round(x.v)}px;top:${Math.round(x.a)-8}px;height:${Math.round(x.b-x.a)+16}px"></i>`:(()=>{const b=G.bandOf.get(x.lane);return b?`<i class="wfg h" style="top:${Math.round(b.y+x.v)}px;left:${Math.round(x.a)-8}px;width:${Math.round(x.b-x.a)+16}px"></i>`:''})()).join('');
  const bar=document.querySelector('.wflay-bar');if(bar&&!p){const t=document.createElement('div');t.innerHTML=wfLayBar(cx,G);bar.replaceWith(t.firstElementChild)}
  D.G=G;wfFill();
}

/* ----- alignment of several blocks (Edit layout + Shift/Ctrl+click); the first one selected stays fixed ----- */
function wfAlign(cx,k){
  const D=ui.wfDia,G=wfGeom(D.nodes,D.o,wfLayEff(cx)),ids=(ui.wfMulti||[]).filter(id=>G.pos.has(id));if(ids.length<2)return;
  const {W,H,GY,GAP}=WFL,lay=wfLayEff(cx),own=wfOwnCopy(cx);wfFreeze(own,G,D.nodes);const ref=G.pos.get(ids[0]),lane=id=>G.by.get(id).lane;let skipped=[];
  const okX=(id,x)=>{const edges=G.edges.filter(e=>!e.conflict&&(e.a===id||e.b===id));for(const e of edges){if(e.b===id&&x<own.n[e.a].x+W+GAP)return 'a requirement would be after it';if(e.a===id&&own.n[e.b].x<x+W+GAP)return 'an activity that needs it would be before it'}
    const z=G.Z.get(id);for(const n of D.nodes){if(n.id===id)continue;const zz=G.Z.get(n.id),q=own.n[n.id];if(zz<z&&x<q.x+W+WFL.ZMIN)return 'it would enter an earlier zone';if(zz>z&&x+W+WFL.ZMIN>q.x)return 'it would enter a later zone'}
    for(const n of D.nodes){if(n.id!==id&&lane(n.id)===lane(id)&&Math.abs(own.n[n.id].x-x)<W+8&&Math.abs(own.n[n.id].dy-own.n[id].dy)<H+GY)return 'it would overlap another block'}return null};
  const okY=(id,dy)=>{if(lane(id)!==lane(ids[0]))return 'rows are shared only inside the same specialty';for(const n of D.nodes){if(n.id!==id&&lane(n.id)===lane(id)&&Math.abs(own.n[n.id].x-own.n[id].x)<W+8&&Math.abs(own.n[n.id].dy-dy)<H+GY)return 'it would overlap another block'}return null};
  const tryX=(id,x)=>{const r=okX(id,Math.round(x));if(r)skipped.push(`${G.by.get(id).name}: ${r}`);else own.n[id].x=Math.round(x)};
  const tryY=(id,dy)=>{const r=okY(id,Math.round(dy));if(r)skipped.push(`${G.by.get(id).name}: ${r}`);else own.n[id].dy=Math.round(dy)};
  if(k==='align-x')ids.slice(1).forEach(id=>tryX(id,ref.x));
  if(k==='align-y')ids.slice(1).forEach(id=>tryY(id,ref.dy));
  if(k==='dist-x'){const s=[...ids].sort((a,b)=>G.pos.get(a).x-G.pos.get(b).x),a=G.pos.get(s[0]).x,b=G.pos.get(s[s.length-1]).x;s.slice(1,-1).forEach((id,i)=>tryX(id,a+(b-a)*(i+1)/(s.length-1)))}
  if(k==='dist-y'){const byL=new Map();ids.forEach(id=>(byL.get(lane(id))||byL.set(lane(id),[]).get(lane(id))).push(id));byL.forEach(list=>{if(list.length<3)return;const s=[...list].sort((a,b)=>G.pos.get(a).dy-G.pos.get(b).dy),a=G.pos.get(s[0]).dy,b=G.pos.get(s[s.length-1]).dy;s.slice(1,-1).forEach((id,i)=>{own.n[id].dy=Math.round(a+(b-a)*(i+1)/(s.length-1))})})}
  wfDims(own,D.nodes,D.o,cx);wfLayCommit(cx,own);
  toast(skipped.length?`Aligned. Not moved: ${skipped.slice(0,3).join('; ')}${skipped.length>3?'…':''}`:'Aligned.',skipped.length?'err':undefined);
}

/* ----- adding a dependency from the diagram (A → B: B depends on A) ----- */
function wfConnPreview(p,ev){const L=wfLocal(ev),D=ui.wfDia,G=wfGeom(D.nodes,D.o,wfLayEff(p.cx)),a=G.pos.get(p.from);if(!a)return;
  const x1=a.x+WFL.W,y1=a.y+WFL.H/2,x2=L.x,y2=L.y,t=document.querySelector('.wfe-tmp');if(t)t.innerHTML=`<path class="wfe on tmp" d="M${x1},${y1} L${x2},${y2}" marker-end="url(#wfarrowh)"/>`}
function wfLinkProblem(ed,a,b){const A=wfStep(a,ed),B=wfStep(b,ed);if(!A||!B)return 'Only activities of the Company workflow can be connected here.';
  if(a===b)return 'An activity can’t depend on itself.';if(B.deps.includes(a))return `“${B.name}” already depends on “${A.name}”.`;
  if(wfCycle(ed,b,a))return `Not possible: “${A.name}” already depends on “${B.name}” (directly or through other activities), so this link would create a loop.`;return null}
async function wfAskLink(a,b){
  const ed=wfEdit(),A=wfStep(a,ed),B=wfStep(b,ed),prob=wfLinkProblem(ed,a,b);ui.wfConn=null;
  if(prob&&A&&B&&a!==b&&!B.deps.includes(a)&&wfCycle(ed,b,a)&&!wfIsDec(A)){
    /* "B depends on A" would be circular: it can be a REVIEW RETURN instead (after A, B is done again) */
    const v=await choiceBox('Add a review return?',`“${esc(B.name)}” already comes before “${esc(A.name)}”, so it can’t also depend on it.<br>Do you mean that after <b>${esc(A.name)}</b> the work goes <b>back</b> to <b>${esc(B.name)}</b> (it is repeated)? A return never blocks the first time.`,[{v:'ret',l:'Add review return',c:'primary'}]);
    if(v!=='ret'){wfRerender();return}wfHistDeps(A.phaseId);wfMutate(dr=>{const x=wfStep(a,dr);if(x&&!(x.ret||[]).includes(b))x.ret=[...(x.ret||[]),b]});toast(`Review return: after “${A.name}”, “${B.name}” is done again.`);return}
  if(prob){wfRerender();toast(prob,'err');return}
  if(wfIsDec(A)&&!B.deps.includes(a)){const v=await choiceBox(`Connect from ${WF_TYPE[wfType(A)]}`,`<b>${esc(A.name)}</b> → <b>${esc(B.name)}</b><br>Should “${esc(B.name)}” follow the <b>Yes</b> or the <b>No</b> answer? A plain dependency is needed whatever the answer.`,[{v:'yes',l:'Yes outlet',c:'primary'},{v:'no',l:'No outlet',c:'primary'},{v:'dep',l:'Plain dependency'}]);
    if(!v){wfRerender();return}if(v!=='dep'){wfPickBranch(a,v,b);return}}
  const ok=await confirmBox('Add this dependency?',`<b>${esc(A.name)}</b> → <b>${esc(B.name)}</b><br>“${esc(B.name)}” will <b>depend on</b> “${esc(A.name)}” (it needs it first). ${A.phaseId!==B.phaseId?`The requirement comes from ${esc(phName(A.phaseId))}. `:''}This changes the Company workflow draft; publish to share it.`,'Add dependency');
  if(!ok){wfRerender();return}
  wfHistDeps(B.phaseId);wfMutate(dr=>{const s=wfStep(b,dr);if(s&&!s.deps.includes(a)&&!wfCycle(dr,b,a))s.deps.push(a)});
  toast(`“${B.name}” now depends on “${A.name}”`);
}
/* ----- Decision / QA outlets ----- */
function wfBranchProblem(dr,decId,b,tid){const d=wfStep(decId,dr),T=wfStep(tid,dr);if(!d||!T)return 'Only activities of the Company workflow can be connected here.';
  if(tid===decId)return 'An activity can’t follow its own answer.';const o=b==='yes'?'no':'yes';if(d.branches&&d.branches[o]===tid)return `“${T.name}” is already the ${o==='yes'?'Yes':'No'} outlet of “${d.name}”. Yes and No lead to different activities.`;
  /* an outlet back to earlier work is a review return (allowed); only a circular REQUIREMENT through other decisions is refused */
  if(!wfIsBack(dr,decId,tid)&&wfReqReaches(dr,decId,tid))return `Not possible: “${d.name}” already needs “${T.name}” through another decision, so this outlet would make a circular requirement.`;return null}
/* sets one outlet; the previous target stops following that answer (its link was the conditional one) */
function wfSetBranch(dr,decId,b,tid){const d=wfStep(decId,dr);if(!d)return null;d.branches=d.branches||{yes:null,no:null};const old=d.branches[b];let note='';
  if(old&&old!==tid){const O=wfStep(old,dr);if(O)note=`“${O.name}” no longer follows ${b==='yes'?'Yes':'No'}.`}
  d.branches[b]=tid||null;if(tid){const T=wfStep(tid,dr);if(T&&wfIsBack(dr,decId,tid))note=(note?note+' ':'')+`It is a review return: “${T.name}” and the work after it are done again when the answer is ${b==='yes'?'Yes':'No'}.`}return note}
function wfPickBranch(decId,b,tid){const dr=wfEdit(),prob=wfBranchProblem(dr,decId,b,tid);if(prob){wfRerender();toast(prob+' The outlet was not changed.','err');return}
  const d=wfStep(decId,dr),T=wfStep(tid,dr);wfHistDeps(d.phaseId);let note='';wfMutate(x=>{note=wfSetBranch(x,decId,b,tid)});toast(`${b==='yes'?'Yes':'No'} of “${d.name}” → “${T.name}”. ${note}`)}
/* Reconnect: the same arrow gets another source or target; checked before anything changes */
async function wfAskReconnect(id){
  const r=ui.wfRecon;ui.wfRecon=null;if(!r){wfRerender();return}const [a,b]=r.k.split('>'),ed=wfEdit(),na=r.which==='a'?id:a,nb=r.which==='b'?id:b;
  if(na===a&&nb===b){wfRerender();toast('That is the same connection: nothing changed.');return}
  const A=wfStep(na,ed),B=wfStep(nb,ed),prob=wfLinkProblem(ed,na,nb);
  if(prob){wfRerender();toast(prob+' The connection was not changed.','err');return}
  const ok=await confirmBox('Reconnect this arrow?',`<b>${esc(wfStep(a,ed).name)}</b> → <b>${esc(wfStep(b,ed).name)}</b> becomes <b>${esc(A.name)}</b> → <b>${esc(B.name)}</b>.<br>“${esc(B.name)}” will depend on “${esc(A.name)}”${nb===b?' instead of “'+esc(wfStep(a,ed).name)+'”':''}. This changes the Company workflow draft.`,'Reconnect');
  if(!ok){wfRerender();return}
  wfHistDeps(B.phaseId);
  wfMutate(dr=>{const old=wfStep(b,dr);if(old)old.deps=old.deps.filter(x=>x!==a);const s=wfStep(nb,dr);if(s&&!s.deps.includes(na))s.deps.push(na);
    Object.values(dr.layout||{}).forEach(L=>{if(L&&L.e&&L.e[r.k]){const v=L.e[r.k];delete L.e[r.k];const keep={};if(r.which==='a'&&v.b)keep.b=v.b;if(r.which==='b'&&v.a)keep.a=v.a;if(Object.keys(keep).length)L.e[na+'>'+nb]=keep}})});
  ui.wfEdge=na+'>'+nb;wfRerender();toast(`Reconnected: “${B.name}” depends on “${A.name}”.`);
}
/* (until 1.9: a new dependency moved the dependent block and its successors right. Since 1.10 editing dependencies never
   moves blocks — an order to review is shown instead. Kept for reference, not called.) */
function wfFixOrder(dr,ph){
  /* every view of that phase (all specialties and each filter) and every All phases view follows the same rule */
  if(!wfFiltered(ph)&&ph!=='_global'){Object.keys(dr.layout||{}).filter(k=>k!==ph&&(wfKeyBase(k)===ph||wfKeyBase(k)==='_global')).forEach(k=>wfFixOrder(dr,k))}
  const L=dr.layout&&dr.layout[ph];if(!L||!L.n)return;const glob=wfKeyBase(ph)==='_global';ph=wfKeyBase(ph);const {W,GAP}=WFL,steps=dr.steps.filter(s=>!s.retired),cz=s=>s.cat==='input'?0:s.cat==='action'?1:2,pi=id=>Math.max(0,S.phases.findIndex(g=>g.id===id));
  const zone=glob?s=>pi(s.phaseId)*3+cz(s):s=>s.phaseId!==ph?0:cz(s);
  for(let g=0;g<50;g++){let changed=false;
    steps.forEach(s=>{const q=L.n[s.id];if(!q)return;s.deps.forEach(d=>{const ds=wfStep(d,dr),pq=L.n[d];if(!ds||!pq||zone(ds)>zone(s))return;const need=pq.x+W+GAP;
      if(q.x<need){const dx=need-q.x,mv=new Set([s.id]),st=[s.id];while(st.length){const x=st.pop();steps.forEach(y=>{if(y.deps.includes(x)&&!mv.has(y.id)&&L.n[y.id]&&L.n[y.id].x>=q.x){mv.add(y.id);st.push(y.id)}})}
        mv.forEach(id=>{L.n[id].x+=dx});changed=true}})});
    if(!changed)break}
}
/* a new (or moved to another lane / zone) activity: in every SAVED view that shows it, only that block is placed, in a free
   slot of its lane and zone (wfSlot); the other blocks, lanes, zone spaces and routes stay as they are. Views whose
   filters exclude it are not touched; views without a saved layout simply show it. hint = visible area of the current view */
function wfPlaceInViews(dr,s,hint){
  const phs=wfPhOrder(dr.steps.filter(x=>!x.retired).map(x=>x.phaseId));
  Object.keys(dr.layout||{}).forEach(k=>{const base=wfKeyBase(k),sp=wfKeySpecs(k),ty=wfKeyTypes(k),rk=wfKeyResp(k),L=dr.layout[k];
    if(base!==s.phaseId&&base!=='_global')return;if(sp&&!sp.includes(wfSpecOf(s)))return;if(ty&&!ty.includes(wfType(s)))return;if(rk&&!wfInRespStd(s,rk))return;if(!L||!L.n||!Object.keys(L.n).length)return;
    delete L.n[s.id];
    const g=base==='_global'?wfStdNodesAll(dr,phs,sp,rk):wfStdNodes(dr,base,sp,rk);if(!g.nodes.some(n=>n.id===s.id))return;
    const o={mode:'std',std:dr,phases:base==='_global'?wfPhOrder(g.nodes.map(n=>n.ph)):null};
    const G=wfGeom(g.nodes,o,{n:L.n,l:L.l||{},z:L.z||{},zg:L.zg||{},e:L.e||{},hint:hint&&hint.key===k?{...hint,id:s.id}:null}),q=G.pos.get(s.id);
    if(q)L.n[s.id]={x:Math.round(q.x),dy:Math.round(q.dy)}});
}
/* the visible part of the current diagram, in diagram coordinates (for placing a new activity where the user looks) */
function wfViewHint(){const D=ui.wfDia,w=document.querySelector('.wfd-wrap');if(!D||!D.G||!w||!D.cx)return null;const z=wfZoom();
  return {key:D.cx.key,x0:w.scrollLeft/z,x1:(w.scrollLeft+w.clientWidth)/z,y0:w.scrollTop/z,y1:(w.scrollTop+w.clientHeight)/z,bandY:Object.fromEntries(D.G.bands.map(b=>[b.l,b.y]))}}
/* is a block inside the visible part of the diagram (its own scroll area, whatever the page scroll) */
function wfInView(id){const n=document.getElementById('wfn-'+id),w=document.querySelector('.wfd-wrap');if(!n||!w)return false;const z=wfZoom(),x=parseFloat(n.style.left)*z,y=parseFloat(n.style.top)*z;
  return x+WFL.W*z>w.scrollLeft&&x<w.scrollLeft+w.clientWidth&&y+WFL.H*z>w.scrollTop&&y<w.scrollTop+w.clientHeight}
function wfInsertInLayout(dr,s,hint){wfPlaceInViews(dr,s,hint)}
/* an activity that leaves its lane or zone, or the standard: its old place no longer applies in any view */
function wfForget(dr,id,keepEdges){Object.values(dr.layout||{}).forEach(L=>{if(!L)return;if(L.n)delete L.n[id];if(!keepEdges&&L.e)Object.keys(L.e).forEach(k=>{const [a,b]=k.split('>');if(a===id||b===id)delete L.e[k]})})}
/* "Locate new activity": the new block is outside the visible area */
function wfLocate(id){ui.wfLocate=null;ui.wfSel=id;ui.wfMenu=null;wfRerender();
  const n=document.getElementById('wfn-'+id),w=document.querySelector('.wfd-wrap'),k=ui.wfDia&&ui.wfDia.id;if(!n||!w)return;
  const z=wfZoom(),l=Math.max(0,parseFloat(n.style.left)*z-w.clientWidth/2+WFL.W*z/2),t=Math.max(0,parseFloat(n.style.top)*z-w.clientHeight/2);
  w.scrollLeft=l;w.scrollTop=t;if(k){ui.wfScroll=ui.wfScroll||{};ui.wfScroll[k]={l:w.scrollLeft,t:w.scrollTop}}
  n.scrollIntoView({block:'nearest',inline:'nearest'});n.classList.add('flash');n.focus({preventScroll:true});setTimeout(()=>n.classList.remove('flash'),1600)}
/* several arrows close together: the one under the pointer is highlighted */
document.addEventListener('pointerover',e=>{const h=e.target.closest&&e.target.closest('.wfe-hit');if(!h)return;const k=h.dataset.wfe;document.querySelectorAll('.wfe.hov').forEach(x=>x.classList.remove('hov'));const p=document.querySelector(`path.wfe[data-k="${CSS.escape(k)}"]`);p&&p.classList.add('hov')},true);
document.addEventListener('pointerout',e=>{if(e.target.closest&&e.target.closest('.wfe-hit'))document.querySelectorAll('.wfe.hov').forEach(x=>x.classList.remove('hov'))},true);
/* ----- v1.10: right-click on a line = its context menu (Add bend at that point, Remove bend there, Reset route) ----- */
function wfLineMenuClose(){document.querySelectorAll('.wfline-menu').forEach(m=>m.remove())}
document.addEventListener('contextmenu',e=>{const hit=e.target.closest&&e.target.closest('.wfe-hit,.wfh');if(!hit||!hit.closest('.wfd'))return;const cx=wfCurCtx();if(!cx||!cx.canEdit)return;e.preventDefault();e.stopPropagation();
  wfLineMenuClose();const L=wfLocal(e),k=hit.classList.contains('wfh')?ui.wfEdge:hit.dataset.wfe;if(!k)return;
  ui.wfEdge=k;ui.wfMulti=[];ui.wfMenu=null;ui.wfRecon=null;
  const E=wfEdgeNow(cx).e;if(!E)return;const n=wfNearOnRoute(E.pts.slice(1,-1),L),j=hit.classList.contains('wfh')?+hit.dataset.wfseg:n?n.j+1:null;
  const c=wfFullCoords(E),i=j&&j!==1?wfCtrlOf(E,c,j):null,canRm=i!=null&&c.length>=2;
  ui.wfBendAt={k,x:L.x,y:L.y};ui.wfSegSel=canRm?{k,j}:null;wfRepaint(null);
  const box=document.querySelector('.wfd');if(!box)return;
  box.insertAdjacentHTML('beforeend',`<div class="wfmenu wfline-menu" role="menu" aria-label="Connection" style="left:${Math.round(L.x+6)}px;top:${Math.round(L.y+6)}px">
    <button type="button" role="menuitem" data-wflay="bend-add">Add bend</button>
    <button type="button" role="menuitem" data-wflay="bend-rm"${canRm?'':' disabled title="No bend here that can be removed"'}>Remove bend</button>
    <button type="button" role="menuitem" data-wflay="route-reset"${E.manual?'':' disabled'}>Reset route</button></div>`);
  const f=box.querySelector('.wfline-menu button:not([disabled])');f&&f.focus({preventScroll:true})},true);
document.addEventListener('keydown',e=>{const m=document.querySelector('.wfline-menu');if(!m)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();wfLineMenuClose();return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){const bs=[...m.querySelectorAll('button:not([disabled])')],i=bs.indexOf(document.activeElement);if(!bs.length)return;e.preventDefault();bs[(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length].focus()}},true);
document.addEventListener('pointerdown',e=>{if(!(e.target.closest&&e.target.closest('.wfline-menu')))wfLineMenuClose()},true);

/* ===== app/27b-dep-picker.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- "Depends on" picker: search + Type / Service / Phase filters, selected ones kept apart ----------
   Used in the step details (Company workflow matrix) and in "Add prerequisite…" from the diagram. Filters combine
   with AND; the options of one filter with OR. Filters only change what is listed: they never remove a selection.
   The selection is the step's deps array in the draft — the same data the diagram and the matrix show. */
function wfDPState(id,ph){ui.wfDF=ui.wfDF||{};return ui.wfDF[id]||(ui.wfDF[id]={q:'',types:[],atypes:[],svcs:[],phases:[ph]})}
function wfDPResults(s,ed){
  const st=wfDPState(s.id,s.phaseId),q=st.q.trim().toLowerCase(),order=wfSpecs(ed);
  return ed.steps.filter(x=>!x.retired&&(!q||(x.name+' '+(x.desc||'')).toLowerCase().includes(q))&&(!st.types.length||st.types.includes(x.cat))&&(!(st.atypes||[]).length||st.atypes.includes(wfType(x)))&&(!st.svcs.length||st.svcs.includes(wfSpecOf(x)))&&(!st.phases.length||st.phases.includes(x.phaseId)))
    .sort((a,b)=>S.phases.findIndex(p=>p.id===a.phaseId)-S.phases.findIndex(p=>p.id===b.phaseId)||order.indexOf(wfSpecOf(a))-order.indexOf(wfSpecOf(b))||WF_COLS.findIndex(c=>c[0]===a.cat)-WF_COLS.findIndex(c=>c[0]===b.cat)||a.order-b.order);
}
function wfDPWhy(s,x,ed){if(x.id===s.id)return 'An activity can’t depend on itself';if(!s.deps.includes(x.id)&&wfCycle(ed,s.id,x.id))return `Not possible: “${x.name}” already depends on “${s.name}” (a circular requirement, a loop — to send work back for review, use Connect: review return)`;return ''}
const wfDPMeta=x=>`${WF_CAT[x.cat]}${wfType(x)!=='normal'?' · '+WF_TYPE[wfType(x)]:''} · ${esc(wfSpecName(wfSpecOf(x)))} · ${esc(phName(x.phaseId))}`;
function wfDPList(s,ed){
  const res=wfDPResults(s,ed);
  return `<p class="wfdp-n muted" aria-live="polite">${plural(res.length,'result')}</p><div class="wfdp-list" role="group" aria-label="Activities ${esc(s.name)} can depend on">${res.length?res.map(x=>{const on=s.deps.includes(x.id),why=wfDPWhy(s,x,ed);
    return `<label class="chk wfdp-r${why?' dis':''}" title="${esc(why)}"><input type="checkbox" data-wfdep="${s.id}" value="${x.id}"${on?' checked':''}${why?' disabled':''}><span><b>${esc(x.name)}</b> <small>${wfDPMeta(x)}</small>${why?`<small class="wfdp-why">${esc(why)}</small>`:''}</span></label>`}).join(''):'<p class="muted wfdp-none">No activities match these filters.</p>'}</div>`;
}
function wfDepPicker(s,ed){
  const st=wfDPState(s.id,s.phaseId),sel=s.deps.map(d=>wfStep(d,ed)).filter(Boolean);
  const chip=(k,v,l,on)=>`<button type="button" class="chip wfdp-c" data-wfdf="${k}" data-sid="${s.id}" data-v="${v}" aria-pressed="${on}">${esc(l)}</button>`;
  const phs=S.phases.filter(g=>g.active||ed.steps.some(x=>x.phaseId===g.id&&!x.retired));
  return `<div class="wfdp" id="wfdp-${s.id}">
    <div class="wfdp-sel"><span class="wfdp-l">Depends on <span class="muted">${sel.length}</span></span>${sel.length?sel.map(d=>`<span class="chip wfdp-s${d.phaseId!==s.phaseId?' other':''}" title="${wfDPMeta(d)}">${esc(d.name)} <small>${WF_CAT[d.cat]} · ${esc(wfSpecName(wfSpecOf(d)))}${d.phaseId!==s.phaseId?' · '+esc(phName(d.phaseId)):''}</small><button type="button" class="x" data-wfdrm="${s.id}" data-v="${d.id}" aria-label="Remove ${esc(d.name)}">×</button></span>`).join(''):'<span class="muted">No dependencies</span>'}</div>
    <div class="wfdp-f"><input class="in sm" type="search" data-wfdq="${s.id}" value="${esc(st.q)}" placeholder="Search name or description" aria-label="Search activities">
      <div class="wfdp-g" role="group" aria-label="Category"><span>Category</span>${WF_COLS.map(([k])=>chip('types',k,WF_CAT[k],st.types.includes(k))).join('')}</div>
      <div class="wfdp-g" role="group" aria-label="Activity type"><span>Activity type</span>${WF_TYPES.map(([k,l])=>chip('atypes',k,l,(st.atypes||[]).includes(k))).join('')}</div>
      <div class="wfdp-g" role="group" aria-label="Service"><span>Service</span>${wfSpecs(ed).map(id=>chip('svcs',id,wfSpecName(id),st.svcs.includes(id))).join('')}</div>
      <div class="wfdp-g" role="group" aria-label="Phase"><span>Phase</span>${chip('phases','_all','All phases',!st.phases.length)}${phs.map(g=>chip('phases',g.id,g.name,st.phases.includes(g.id))).join('')}</div>
      <button type="button" class="btn sm ghost" data-wfdclr="${s.id}">Clear filters</button></div>
    <div class="wfdp-res">${wfDPList(s,ed)}</div></div>`;
}
function wfDPRefresh(id,focus){const ed=wfEdit(),s=wfStep(id,ed);if(!s)return;document.querySelectorAll(`#wfdp-${CSS.escape(id)}`).forEach(el=>{el.outerHTML=wfDepPicker(s,ed)});if(focus){const f=document.querySelector(focus);f&&f.focus({preventScroll:true})}}
document.addEventListener('input',e=>{const el=e.target;if(!el.dataset||!el.dataset.wfdq)return;const s=wfStep(el.dataset.wfdq,wfEdit());if(!s)return;
  wfDPState(s.id,s.phaseId).q=el.value;const box=el.closest('.wfdp');if(box){const r=box.querySelector('.wfdp-res');if(r)r.innerHTML=wfDPList(s,wfEdit())}},true);
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-wfdf],[data-wfdclr],[data-wfdrm]');if(!t)return;e.preventDefault();e.stopPropagation();
  if(t.dataset.wfdrm){const dr=wfDraft(),s=wfStep(t.dataset.wfdrm,dr);if(!s)return;const v=t.dataset.v;wfHistDeps(s.phaseId);wfMutate(d=>{s.deps=s.deps.filter(x=>x!==v);wfUnbranch(d,v,s.id)});wfPrereqRefresh();return}
  const id=t.dataset.wfdclr||t.dataset.sid,s=wfStep(id,wfEdit());if(!s)return;const st=wfDPState(id,s.phaseId);
  if(t.dataset.wfdclr){st.q='';st.types=[];st.atypes=[];st.svcs=[];st.phases=[];wfDPRefresh(id,`[data-wfdq="${id}"]`);return}
  const k=t.dataset.wfdf,v=t.dataset.v;
  if(k==='phases'&&v==='_all')st.phases=[];else{const a=new Set(st[k]||[]);a.has(v)?a.delete(v):a.add(v);st[k]=[...a]}
  wfDPRefresh(id,`[data-wfdf="${k}"][data-sid="${id}"][data-v="${v}"]`)},true);

/* ---------- floating editor next to a block: "Add prerequisites" and "Show details" ----------
   Fixed on the screen beside the block, with its own scroll. Opening, editing and closing it never scrolls the
   page or the diagram; changes go through the same handlers as the matrix, so both stay in sync. */
function openWfPrereq(id){wfFloatOpen('pre',id)}
function wfPrereqRefresh(){wfFloatRefresh()}
function wfFloatInner(){const f=ui.wfFloat,ed=wfEdit(),s=f&&wfStep(f.id,ed);if(!s)return '';
  if(f.kind==='pre')return `<p class="hint" style="margin:0 0 6px">Tick what this activity needs first, also from other phases. A → B means B depends on A. Changes go to the Company workflow draft.</p>${wfDepPicker(s,ed)}`;
  return `<label class="cp-in"><span>Name</span><input class="in" id="wff-${s.id}-n" data-wfs="${s.id}" data-f="name" value="${esc(s.name)}" maxlength="160"></label>${wfStepFields(s,ed,'wff')}`}
function wfFloatOpen(kind,id){
  const ed=wfEdit(),s=wfStep(id,ed);if(!s)return;wfFloatClose(true);ui.wfFloat={kind,id};ui.wfSel=id;
  const el=document.createElement('div');el.id='wffloat';el.className='wffloat';el.setAttribute('role','dialog');el.setAttribute('aria-label',kind==='pre'?'Prerequisites':'Activity details');
  el.innerHTML=`<div class="wff-h"><div><div class="eyebrow">${esc(phName(s.phaseId))} · ${esc(wfSpecName(wfSpecOf(s)))} · ${WF_CAT[s.cat]}</div><b>${kind==='pre'?'Prerequisites of “'+esc(s.name)+'”':esc(s.name)}</b></div><button type="button" class="x" data-wff-close aria-label="Close">×</button></div><div class="wff-b">${wfFloatInner()}</div><div class="wff-f"><button type="button" class="btn sm primary" data-wff-close>Done</button></div>`;
  document.body.appendChild(el);wfFloatPlace();setTimeout(wfFloatPlace,0);
  const f=el.querySelector(kind==='pre'?'[data-wfdq]':'input[data-f=name]');f&&f.focus({preventScroll:true});
}
function wfFloatPlace(){const el=document.getElementById('wffloat');if(!el||!ui.wfFloat)return;const n=document.getElementById('wfn-'+ui.wfFloat.id);let W=Math.min(460,innerWidth-24);
  /* beside the block (never over it): the side with room, narrower if needed, else below or above it */
  const r=n?n.getBoundingClientRect():{left:innerWidth/2,right:innerWidth/2,top:120,bottom:120},roomR=innerWidth-8-(r.right+12),roomL=r.left-20;let left,top;
  const fitH=()=>Math.min(el.offsetHeight||560,innerHeight-80);
  if(roomR>=W||roomL>=W||Math.max(roomR,roomL)>=320){el.style.maxHeight='';if(roomR<W&&roomL<W)W=Math.max(roomR,roomL);el.style.width=W+'px';left=roomR>=W?r.right+12:r.left-12-W;
    const h=fitH();top=Math.max(64,Math.min(r.top,innerHeight-h-12))}
  else{el.style.width=W+'px';const h=fitH();left=Math.max(8,Math.min(r.left,innerWidth-W-8));top=innerHeight-(r.bottom+12)>=Math.min(h,320)||r.top-12<h?r.bottom+12:r.top-12-h;
    el.style.maxHeight=Math.max(200,top>=r.bottom?innerHeight-top-12:r.top-12-Math.max(64,top))+'px';top=Math.max(64,top)}
  el.style.left=Math.round(left)+'px';el.style.top=Math.round(top)+'px'}
/* the editor stays beside its block while the page or the diagram scrolls */
let wfFloatRaf=0;document.addEventListener('scroll',()=>{if(!ui.wfFloat||wfFloatRaf)return;wfFloatRaf=requestAnimationFrame(()=>{wfFloatRaf=0;wfFloatPlace()})},true);
window.addEventListener('resize',()=>{if(ui.wfFloat)wfFloatPlace()});
function wfFloatRefresh(){const el=document.getElementById('wffloat');if(!el||!ui.wfFloat)return;if(!wfStep(ui.wfFloat.id,wfEdit())){wfFloatClose(true);return}wfFloatPlace();
  const a=document.activeElement,aid=a&&el.contains(a)&&a.id?a.id:null,sel=a&&typeof a.selectionStart==='number'?[a.selectionStart,a.selectionEnd]:null,b=el.querySelector('.wff-b'),st=b.scrollTop,lst=el.querySelector('.wfdp-list'),ls=lst&&lst.scrollTop;
  b.innerHTML=wfFloatInner();b.scrollTop=st;const l2=el.querySelector('.wfdp-list');if(l2&&ls)l2.scrollTop=ls;
  if(aid){const f=document.getElementById(aid);if(f){f.focus({preventScroll:true});try{if(sel)f.setSelectionRange(sel[0],sel[1])}catch(_){}}}}
function wfFloatClose(silent){const el=document.getElementById('wffloat');const id=ui.wfFloat&&ui.wfFloat.id;ui.wfFloat=null;if(el)el.remove();
  if(!silent&&id){const n=document.getElementById('wfn-'+id);n&&n.focus({preventScroll:true})}}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-wff-close]')){e.preventDefault();wfFloatClose()}},true);

/* project cards: details per card; "Edit in Company workflow" opens the activity in the standard */
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-wfexpt],[data-wfgoto]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
  if(t.dataset.wfexpt){const id=t.dataset.wfexpt;ui.wfExpT=ui.wfExpT||new Set();ui.wfExpT.has(id)?ui.wfExpT.delete(id):ui.wfExpT.add(id);render();const b=document.querySelector(`[data-wfexpt="${id}"]`);b&&b.focus({preventScroll:true});return}
  const s=wfStep(t.dataset.wfgoto);if(!s)return;prefs.wfSetPhase=s.phaseId;prefs.wfSetSpecs=[];ui.stab='workflow';prefs.stab='workflow';ui.wfSel=s.id;ui.wfExp=ui.wfExp||new Set();ui.wfExp.add(s.id);savePrefs();go('settings');
  setTimeout(()=>{const c=document.getElementById('wfc-'+s.id);c&&c.scrollIntoView({block:'center'})},60)},true);

/* ===== app/28-workflow-panels.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- side panels ---------- */
function wfTaskInfoHTML(t){
  if(!t.wfStepId)return '';const s=wfStep(t.wfStepId),a=wfAvail(t),req=wfReqOf(t),ext=!wfIsInt(t);
  if(!s)return `<div class="wfinfo"><b>Workflow step no longer in the standard.</b> This task is kept as history.</div>`;
  const flags=`${s.retired?' <span class="chip c-w">Retired step (history)</span>':''}${t.wfOutOfScope?' <span class="chip c-w">Out of internal scope (history)</span>':''}${t.wfReview?' <span class="chip c-w">Source changed — review</span>':''}`;
  if(ext){const cons=wfConsumers(t);
    return `<div class="wfinfo ext"><div class="wfinfo-h"><span class="chip c-w">External input</span> <b>${esc(s.name)}</b> · from ${esc(wfSpecName(wfSpecOf(s)))}${flags}<span class="spacer"></span><button class="linkbtn" data-act="open-full" data-id="${t.projectId}" data-tab="workflow">Open project workflow</button></div>
      ${s.desc?`<p class="wfinfo-d">${esc(s.desc)}</p>`:''}
      <label class="cp-in"><span>Consultant / supplier <i>optional</i></span><input class="in" id="pt-wfcons" data-wfcons="${t.id}" value="${esc(t.wfConsultant||'')}" maxlength="120" placeholder="e.g. Example Mechanical Consultants"></label>
      <div class="wfinfo-r"><span class="muted">Needed by</span> ${cons.length?cons.map(c=>`<button class="chip" data-act="panel-task" data-id="${c.id}" data-push="1">${esc(c.name)}</button>`).join(' '):'<span class="muted">no current activity</span>'}</div>
      <div class="wfinfo-r"><span class="muted">Required by</span> ${req.length?req.map(d=>`<button class="chip" data-act="panel-deliv" data-id="${d.id}" data-push="1">${esc(d.name)}</button>`).join(' '):'<span class="muted">no deliverable</span>'}</div>
      <p class="hint" style="margin:4px 0 0"><b>Assignee</b> = internal follow-up (not responsible for the external design) · <b>Due date</b> = date required · <b>Done</b> = information received and validated (requesting it is not enough). Use notes and links for the evidence.</p></div>`}
  return `<div class="wfinfo"><div class="wfinfo-h"><span class="chip">${WF_CAT[s.cat]}</span> <b>Company workflow</b> · ${esc(phName(s.phaseId))} · ${esc(wfSpecName(wfSpecOf(s)))}${flags}<span class="spacer"></span><button class="linkbtn" data-act="open-full" data-id="${t.projectId}" data-tab="workflow">Open project workflow</button></div>
    ${s.desc?`<p class="wfinfo-d">${esc(s.desc)}</p>`:''}
    <div class="wfinfo-r"><span class="muted">Requirements</span> ${s.deps.length?s.deps.map(d=>{const x=wfStep(d);if(!x)return '';const st=wfDepState(t.projectId,x);return `<button class="chip${st.ok?' c-o':st.kind==='external'?' c-w':''}" ${st.t?`data-act="panel-task" data-id="${st.t.id}" data-push="1"`:''} title="${esc(WF_MISS[st.kind]||'')}">${st.ok?'✓ ':''}${st.kind==='external'||st.kind==='externalMissing'?'External input: ':''}${esc(x.name)}${st.ok?'':` <small>· ${esc(st.kind==='internal'?'not done':st.kind==='external'?'not received':WF_MISS[st.kind])}</small>`}</button>`}).join(' '):'<span class="muted">none</span>'}</div>
    ${wfIsDec(s)?wfAnswerHTML(t,s):''}
    ${a?`<div class="wfinfo-r"><span class="muted">Availability</span> ${wfAvailChip(a)}${a.warn?` <span class="warnt">${esc(a.warn)}</span>`:''}</div>`:''}
    <div class="wfinfo-r"><span class="muted">Required by</span> ${req.length?req.map(d=>`<button class="chip" data-act="panel-deliv" data-id="${d.id}" data-push="1">${esc(d.name)}</button>`).join(' '):'<span class="muted">no deliverable</span>'}</div>
    <p class="hint" style="margin:4px 0 0">Name, instructions, specialty and dependencies come from Settings → Company workflow. Completing this task never marks its external inputs as received.</p></div>`;
}
function wfDelivReqHTML(d){
  const m=wfReqMet(d),p=project(d.projectId),edit=ui.reqEdit===d.id,pool=S.tasks.filter(t=>t.projectId===d.projectId&&t.wfStepId&&(wfLive(t)||(d.reqTaskIds||[]).includes(t.id)));
  const phs=[...new Set([d.phaseId,...pool.map(t=>wfStep(t.wfStepId)?.phaseId).filter(Boolean)])];
  return `<section class="pn-sec" id="wfreq"><div class="pn-sec-h"><h3>Workflow requirements</h3><span class="tcomp">${m.total?`<span>${m.done} of ${m.total} met</span>${wfBar(m.done,m.total)}`:'<span class="muted">None linked</span>'}</span></div>
    ${m.total?`<ul class="mini-list">${m.ts.map(t=>{const a=wfAvail(t);return `<li class="${t.status==='Done'?'done':''}"><span>${TGLYPH[t.status]}</span><button class="plainbtn grow" data-act="panel-task" data-id="${t.id}" data-push="1">${esc(t.name)}</button><span class="meta">${esc(t.assignedToId?shortName(pname(t.assignedToId)):'Unassigned')}</span>${a?wfAvailChip(a):''}</li>`}).join('')}</ul>`:''}
    <p class="hint">Delivery status (${esc(d.status)}) is set by you: meeting every requirement, or receiving its external inputs, doesn’t mark it Delivered. A task can be required by several deliverables without being duplicated.</p>
    ${pool.length?`<button class="btn sm" data-act="wf-req-edit" data-id="${d.id}" aria-expanded="${edit}">${edit?'Done choosing':'Choose required tasks…'}</button>
    ${edit?`<div class="wfreq-ed">${phs.map(ph=>{const ts=pool.filter(t=>wfStep(t.wfStepId)?.phaseId===ph);return ts.length?`<fieldset><legend><span class="sw" style="--c:${phColor(ph)}"></span> ${esc(phName(ph))}</legend>${ts.map(t=>{const s=wfStep(t.wfStepId);return `<label class="chk"><input type="checkbox" data-dreq="${d.id}" value="${t.id}"${(d.reqTaskIds||[]).includes(t.id)?' checked':''}><span>${esc(t.name)} <small>${wfIsInt(t)?WF_CAT[s.cat]:'External input'} · ${esc(wfSpecName(wfSpecOf(s)))}${t.status==='Done'?' · ✓ done':''}</small></span></label>`}).join('')}</fieldset>`:''}).join('')}</div>`:''}`:`<p class="muted">This project has no workflow tasks yet. ${p?`<button class="linkbtn" data-act="wf-import" data-pid="${p.id}">Import activities…</button>`:''}</p>`}</section>`;
}


/* ===== app/29-workflow-events.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- events ---------- */
document.addEventListener('change',e=>{const el=e.target;if(!el.dataset)return;
  if(el.dataset.wfs){const dr=wfDraft(),s=wfStep(el.dataset.wfs,dr);if(!s)return;const f=el.dataset.f;
    if(f==='name'){const v=el.value.trim();if(!v){fieldError(el,'A step needs a name.');el.value=s.name;return}clearFieldError(el);if(v===s.name)return;wfMutate(()=>{s.name=v.slice(0,160)});return}
    if(f==='question'){s.question=el.value.trim().slice(0,300);save(true);setSaveInd();wfRerender();return}
    if(f==='type'){wfChangeType(s.id,el.value,el);return}
    if(f==='desc'){s.desc=el.value;save(true);setSaveInd();
      /* the floating editor and the matrix card show the same activity: keep both in step without re-rendering (focus and scroll stay) */
      const card=document.getElementById('wfc-'+s.id),cd=card&&card.querySelector('.wfc-desc');if(cd){if(s.desc)cd.textContent=s.desc;else cd.remove()}else if(card&&s.desc&&!card.classList.contains('open')){const h=card.querySelector('.wfc-h');h&&h.insertAdjacentHTML('afterend',`<div class="wfc-desc">${esc(s.desc)}</div>`)}
      document.querySelectorAll(`[data-wfs="${CSS.escape(s.id)}"][data-f=desc]`).forEach(x=>{if(x!==el)x.value=s.desc});return}
    if(f==='serviceId'){if(!service(el.value))return;wfMutate(d=>{s.serviceId=el.value;wfForget(d,s.id,true);wfPlaceInViews(d,s)});const c=document.getElementById(`wfs-${s.id}-s`);c&&c.focus({preventScroll:true});return}
    if(f==='cat'){wfMutate(d=>{const col=wfColSteps(d,s.phaseId,el.value);s.cat=el.value;s.order=col.length?Math.max(...col.map(x=>x.order))+1:0;
      /* a new category means a new zone: its manual place (if any) is recalculated there */
      wfForget(d,s.id,true);wfPlaceInViews(d,s)});return}}
  if(el.dataset.wfbr){const dr=wfDraft(),d=wfStep(el.dataset.id,dr),b=el.dataset.wfbr,v=el.value;if(!d)return;
    if(v==='_new'){el.value=(d.branches||{})[b]||'';wfNewBranchTarget(d.id,b);return}
    if(!v){wfHistDeps(d.phaseId);let note='';wfMutate(x=>{note=wfSetBranch(x,d.id,b,null)});toast(`${b==='yes'?'Yes':'No'} outlet of “${d.name}” is not set. ${note}`);return}
    wfPickBranch(d.id,b,v);return}
  if(el.dataset.wfdep){const dr=wfDraft(),s=wfStep(el.dataset.wfdep,dr),dep=el.value;if(!s)return;
    if(el.checked){const why=wfLinkProblem(dr,dep,s.id);if(why){el.checked=false;toast(why,'err');return}wfHistDeps(s.phaseId);wfMutate(()=>{s.deps.push(dep)})}
    else{wfHistDeps(s.phaseId);wfMutate(d=>{s.deps=s.deps.filter(x=>x!==dep);wfUnbranch(d,dep,s.id)})}
    wfPrereqRefresh();
    const c=document.querySelector(`#wffloat [data-wfdep="${s.id}"][value="${dep}"]`)||document.querySelector(`[data-wfdep="${s.id}"][value="${dep}"]`);c&&c.focus({preventScroll:true});return}
  if(el.dataset.wfdone){const t=S.tasks.find(x=>x.id===el.dataset.wfdone);if(!t)return;ui.focusAfter=null;moveTask(t,'status',el.checked?'Done':'To Do');const c=document.querySelector(`[data-wfdone="${t.id}"]`);c&&c.focus({preventScroll:true});return}
  if(el.dataset.wfcons){const t=S.tasks.find(x=>x.id===el.dataset.wfcons);if(!t)return;t.wfConsultant=el.value.trim().slice(0,120);t.updatedAt=new Date().toISOString();save();setSaveInd();return}
  if(el.dataset.dreq){const d=deliv(el.dataset.dreq),t=S.tasks.find(x=>x.id===el.value);if(!d||!t||t.projectId!==d.projectId)return;
    const set=new Set(d.reqTaskIds||[]);el.checked?set.add(t.id):set.delete(t.id);d.reqTaskIds=[...set];save();render();const c=document.querySelector(`[data-dreq="${d.id}"][value="${t.id}"]`);c&&c.focus({preventScroll:true});return}
},true);
/* workflow tasks: name, project, deliverable link and phase come from the standard */
document.addEventListener('change',e=>{const el=e.target;if(!el.dataset||el.dataset.ent!=='t')return;const f=el.dataset.f;if(!['name','projectId','deliverableId','phaseId'].includes(f))return;
  const t=S.tasks.find(x=>x.id===el.dataset.id);if(!t||!t.wfStepId)return;e.stopImmediatePropagation();
  el.value=f==='name'?t.name:(t[f]||'');toast(f==='name'?'Workflow task names come from Settings → Company workflow.':f==='deliverableId'?'Link workflow tasks to deliverables as requirements (in the deliverable panel), so one task can serve several deliveries.':'Workflow tasks stay in their project and phase.','err')},true);
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.form!=='wf-add')return;e.preventDefault();e.stopImmediatePropagation();
  const v=f.elements.name.value.trim();if(!v){fieldError(f.elements.name,'Type a name first.');return}ui.focusAfter=f.elements.name.id;const ph=f.dataset.ph||(f.elements.ph&&f.elements.ph.value);if(!phase(ph))return;wfAddStep(f.dataset.cat,ph,v.slice(0,160),f.elements.spec.value,f.elements.type?f.elements.type.value:'normal')},true);
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-wfc]');if(!c||e.target.closest('input,select,textarea,[data-act]:not([data-wfsel])'))return;
  const id=c.dataset.wfc;if(ui.wfSel===id&&!e.target.closest('[data-wfsel]'))return;wfSelect(id)});
function wfSelect(id){ui.wfSel=id;
  document.querySelectorAll('.wfn.sel,.wfc.sel').forEach(x=>x.classList.remove('sel'));document.querySelectorAll('.wfn[aria-pressed="true"]').forEach(x=>x.setAttribute('aria-pressed','false'));
  const n=document.getElementById('wfn-'+id),c=document.getElementById('wfc-'+id);if(n){n.classList.add('sel');n.setAttribute('aria-pressed','true')}if(c)c.classList.add('sel');
  document.querySelectorAll('.wfe.hot').forEach(p=>p.classList.remove('hot'));
  const wrap=document.querySelector('.wfd-wrap');if(wrap){const sl=wrap.scrollLeft,st=wrap.scrollTop,m=document.getElementById('main'),ms=m&&m.scrollTop;render();const w2=document.querySelector('.wfd-wrap');if(w2){w2.scrollLeft=sl;w2.scrollTop=st}if(m)m.scrollTop=ms}
}
function wfAct(act,a){
  const id=a.dataset.id;
  switch(act){
    case 'wf-sphase':prefs.wfSetPhase=a.dataset.v;ui.wfSel=null;ui.wfLocate=null;savePrefs();render();return true;
    case 'wf-sspec':prefs.wfSetSpecs=wfToggleSpec(prefs.wfSetSpecs,a.dataset.v,wfSpecs());savePrefs();render();{const b=document.querySelector(`[data-act=wf-sspec][data-v="${a.dataset.v}"]`);b&&b.focus({preventScroll:true})}return true;
    case 'wf-pphase':prefs.wfPhase={...(prefs.wfPhase||{}),[a.dataset.pid]:a.dataset.v};ui.wfSel=null;savePrefs();render();return true;
    case 'wf-sresp':case 'wf-presp':{const std=act==='wf-sresp',ed=wfEdit();
      const opts=std?wfRespOpts('role',[...new Set(ed.steps.filter(x=>!x.retired).flatMap(wfStepResp))],prefs.wfSetResp).map(o=>o.id):[...new Set([...(S.tasks.filter(t=>t.projectId===a.dataset.pid&&t.assignedToId).map(t=>t.assignedToId)),...((prefs.wfResp||{})[a.dataset.pid]||[]),a.dataset.v].filter(x=>x&&x!=='_all'&&x!=='_none')),'_none'];
      if(!opts.includes(a.dataset.v)&&a.dataset.v!=='_all')opts.push(a.dataset.v);
      if(std)prefs.wfSetResp=wfToggleSpec(prefs.wfSetResp,a.dataset.v,opts);else prefs.wfResp={...(prefs.wfResp||{}),[a.dataset.pid]:wfToggleSpec((prefs.wfResp||{})[a.dataset.pid],a.dataset.v,opts)};
      const inPop=!!a.closest('.wfrp-pop');if(!inPop&&!a.closest('.wfrp'))ui.wfRespOpen=null;ui.wfSel=null;savePrefs();render();
      {const b=document.querySelector(`${inPop?'.wfrp-pop ':'.wfresp '}[data-act=${act}][data-v="${CSS.escape(a.dataset.v)}"]`)||document.querySelector('.wfrp-btn')||document.querySelector(`[data-act=${act}][data-v=_all]`);b&&b.focus({preventScroll:true})}return true}
    case 'wf-resp-open':{const sc=a.dataset.sc;ui.wfRespOpen=ui.wfRespOpen===sc?null:sc;const pop=document.getElementById('wfrp-'+sc);if(pop){pop.hidden=ui.wfRespOpen!==sc;a.setAttribute('aria-expanded',String(!pop.hidden));if(!pop.hidden){const q=pop.querySelector('.wfrp-q');q&&q.focus()}}return true}
    case 'wf-pspec':prefs.wfSpecs={...(prefs.wfSpecs||{}),[a.dataset.pid]:wfToggleSpec((prefs.wfSpecs||{})[a.dataset.pid],a.dataset.v,wfSpecs())};savePrefs();render();{const b=document.querySelector(`[data-act=wf-pspec][data-v="${a.dataset.v}"]`);b&&b.focus({preventScroll:true})}return true;
    case 'wf-node':{if(ui.view==='project'&&a.dataset.tid){ui.wfSel=id;openPanel('task',a.dataset.tid);return true}if(ui.view==='project'){toast('This requirement has no record in the project yet. Use Import activities to bring it in or mark it as an external input.');return true}wfSelect(id);return true}   // selecting never scrolls to the matrix
    case 'wf-sel':{const s=wfStep(id,wfEdit());if(s&&ui.view==='settings'&&prefs.wfSetPhase!=='_all'&&s.phaseId!==prefs.wfSetPhase){prefs.wfSetPhase=s.phaseId;savePrefs()}wfSelect(id);return true}
    case 'wf-exp':ui.wfExp=ui.wfExp||new Set();ui.wfExp.has(id)?ui.wfExp.delete(id):ui.wfExp.add(id);ui.wfSel=id;render();{const b=document.querySelector(`[data-act=wf-exp][data-id="${id}"]`);b&&b.focus({preventScroll:true})}return true;
    case 'wf-move':{const dr=wfDraft(),s=wfStep(id,dr);if(!s)return true;const col=wfColSteps(dr,s.phaseId,s.cat),i=col.indexOf(s),j=i+(+a.dataset.d);if(j<0||j>=col.length)return true;
      col.splice(i,1);col.splice(j,0,s);col.forEach((x,k)=>x.order=k);save(true);setSaveInd();render();const b=document.querySelector(`[data-act=wf-move][data-id="${id}"][data-d="${a.dataset.d}"]:not([disabled])`)||document.querySelector(`[data-act=wf-move][data-id="${id}"]:not([disabled])`);b&&b.focus({preventScroll:true});return true}
    case 'wf-retire':wfRetire(id);return true;
    case 'wf-restore':wfMutate(dr=>{const s=wfStep(id,dr);if(s){s.retired=false;const col=wfColSteps(dr,s.phaseId,s.cat).filter(x=>x!==s);s.order=col.length?Math.max(...col.map(x=>x.order))+1:0}});toast('Step restored. Publish, then projects can import it again (their existing tasks are reused).');return true;
    case 'wf-save':wfApply();return true;
    case 'wf-discard':S.workflowDraft=null;ui.wfSel=null;save();render();toast('Changes discarded');return true;
    case 'wf-goto-settings':ui.stab='workflow';prefs.stab='workflow';savePrefs();go('settings');return true;
    case 'wf-req-edit':ui.reqEdit=ui.reqEdit===id?null:id;render();{const b=document.querySelector(`[data-act=wf-req-edit][data-id="${id}"]`);b&&b.focus({preventScroll:true})}return true;
    case 'wf-import':openWfImport(a.dataset.pid,a.dataset.ph||((prefs.wfPhase||{})[a.dataset.pid]!=='_all'?(prefs.wfPhase||{})[a.dataset.pid]:null));return true;
    case 'wf-reviewed':{const t=S.tasks.find(x=>x.id===id);if(t){t.wfReview=false;save();render();toast('Marked as reviewed. The change stays in the task history.')}return true}
  }
  return false;
}


/* ---------- Activity type, outlets and answers ---------- */
/* removing a dependency that was a Decision / QA outlet also clears that outlet (said, never silent) */
function wfUnbranch(dr,decId,tid){const d=wfStep(decId,dr);if(!d||!d.branches)return;WF_BR.forEach(([k,l])=>{if(d.branches[k]===tid){d.branches[k]=null;toast(`The ${l} outlet of “${d.name}” is not set any more.`)}})}
/* a new type keeps id, name, description, category, phase, specialty, dependencies, roles, tasks and layout; leaving
   Decision / QA with outlets set asks what to do with those links before saving */
async function wfChangeType(id,v,el){const dr=wfDraft(),s=wfStep(id,dr);if(!s||!WF_TYPE[v]||v===wfType(s))return;
  const was=wfIsDec(s),will=v==='decision'||v==='qa',b=s.branches||{},tg=[b.yes,b.no].filter(Boolean).map(x=>wfStep(x,dr)).filter(Boolean);
  let mode='keep';
  if(was&&!will&&tg.length){mode=await choiceBox('Change the activity type?',`“${esc(s.name)}” has outlets: ${tg.map(x=>`<b>${esc(x.name)}</b> (${b.yes===x.id?'Yes':'No'})`).join(', ')}.<br>A ${esc(WF_TYPE[v])} has no Yes / No. Keep those activities as normal dependencies (they will always be needed), or remove the links?`,[{v:'keep',l:'Keep as dependencies',c:'primary'},{v:'drop',l:'Remove the links'}]);
    if(!mode){if(el)el.value=wfType(s);return}}
  wfHistDeps(s.phaseId);
  let skipped=[];wfMutate(d=>{const x=wfStep(id,d);if(!will){if(mode==='keep')tg.forEach(t=>{const y=wfStep(t.id,d);if(!y||y.deps.includes(id))return;if(wfReqReaches(d,id,y.id)){skipped.push(y.name);return}y.deps.push(id)});x.branches={yes:null,no:null}}else x.branches=x.branches||{yes:null,no:null};x.type=v});
  if(skipped.length)toast(`Not kept as dependencies (they come before it, so it would be circular): ${skipped.join(', ')}.`,'err');
  toast(`“${s.name}” is now ${WF_TYPE[v]}.${was&&!will&&tg.length?(mode==='keep'?' Its outlets are now normal dependencies.':' Its outlet links were removed.'):''}${will&&!was?' Set its Yes and No outlets.':''}`);
  const f=document.getElementById(el&&el.id);f&&f.focus({preventScroll:true})}
/* an outlet to a new activity: asked explicitly (nothing empty is created) */
function wfNewBranchTarget(decId,b){const d=wfStep(decId,wfEdit());if(!d)return;
  openModal(`<form data-form="wf-newbr" data-dec="${d.id}" data-b="${b}"><div class="m-head"><div><div class="eyebrow">${esc(d.name)}</div><h2>New activity for “${b==='yes'?'Yes':'No'}”</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
    <label class="cp-in"><span>Name</span><input class="in" name="name" maxlength="160" required placeholder="${b==='yes'?'e.g. Size emergency power supply':'e.g. Continue with normal supply'}"></label>
    <div class="wfc-2"><label class="cp-in"><span>Category</span><select class="in" name="cat">${WF_COLS.map(([k])=>`<option value="${k}"${k==='action'?' selected':''}>${WF_CAT[k]}</option>`).join('')}</select></label>
    <label class="cp-in"><span>Activity type</span><select class="in" name="type">${WF_TYPES.map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join('')}</select></label></div>
    <label class="cp-in"><span>Specialty</span><select class="in" name="spec">${wfSpecs(wfEdit()).filter(x=>x!=='_none').map(x=>`<option value="${x}"${x===d.serviceId?' selected':''}>${esc(wfSpecName(x))}</option>`).join('')}</select></label>
    <p class="hint">It goes in ${esc(phName(d.phaseId))}, after “${esc(d.name)}”, and follows its ${b==='yes'?'Yes':'No'} answer.</p>
    <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Create and connect</button></div></form>`,{focus:'input[name=name]'})}
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.form!=='wf-newbr')return;e.preventDefault();e.stopImmediatePropagation();
  const name=f.elements.name.value.trim();if(!name){fieldError(f.elements.name,'Type a name first.');return}const decId=f.dataset.dec,b=f.dataset.b,dr=wfEdit(),d=wfStep(decId,dr);if(!d)return;
  closeModal(true);const hint=wfViewHint(),cx=wfCurCtx();wfHistDeps(d.phaseId);let id=null;
  wfMutate(x=>{const cat=f.elements.cat.value,col=wfColSteps(x,d.phaseId,cat),st={id:uid('ws'),phaseId:d.phaseId,serviceId:service(f.elements.spec.value)?f.elements.spec.value:null,cat,name:name.slice(0,160),desc:'',deps:[],order:col.length?Math.max(...col.map(y=>y.order))+1:0,retired:false,createdAt:new Date().toISOString(),roleIds:[],type:WF_TYPE[f.elements.type.value]?f.elements.type.value:'normal',question:'',branches:{yes:null,no:null}};
    id=st.id;x.steps.push(st);if(cx&&cx.scope==='std'&&cx.derived&&cx.own){x.layout={...(x.layout||{}),[cx.key]:wfClone(cx.own)}}wfSetBranch(x,decId,b,st.id);wfInsertInLayout(x,st,hint)});
  toast(`“${name}” created: ${b==='yes'?'Yes':'No'} of “${d.name}”.`);if(id&&document.getElementById('wfn-'+id)&&!wfInView(id)){ui.wfLocate=id;wfRerender()}},true);
/* a project answer: Pending / Yes / No. Changing it shows what changes path; nothing done, assigned or logged is lost */
function wfOffSet(pid){const memo={};return new Set(S.tasks.filter(t=>t.projectId===pid&&t.wfStepId&&wfLive(t)&&wfOffTask(t,memo)).map(t=>t.id))}
/* ---------- review rounds (per project; one task per activity, rounds and earlier completions kept on it) ---------- */
const wfWho=()=>typeof SY!=='undefined'&&SY.user?SY.user.id||null:null;
function wfReopen(t,why){const now=new Date().toISOString();t.wfAttempts=[...(t.wfAttempts||[]),{at:now,round:t.wfRound||1,status:t.status,completedAt:t.completedAt||null,answer:t.wfAnswer||null,why,by:wfWho()}];
  t.status='To Do';t.completedAt=null;t.wfRound=(t.wfRound||1)+1;if(t.wfAnswer)t.wfAnswer=null;t.updatedAt=now}
/* which work is repeated: proposed from the connections (between the return target and the review point), adjustable */
function wfScopeBox(title,msg,tasks,note){return new Promise(res=>{if(confirmResolve){const r=confirmResolve;confirmResolve=null;r(false)}
  openModal(`<div class="m-head"><div><h2>${title}</h2></div></div><div class="cmsg">${msg}</div>
    ${tasks.length?`<fieldset class="wfscope"><legend>Work to do again (one more round each; history, people and hours are kept)</legend>${tasks.map(t=>`<label class="chk"><input type="checkbox" data-wfscope value="${t.id}" checked> <span>${esc(t.name)} <small class="muted">${esc(t.status)}${t.assignedToId?' · '+esc(pname(t.assignedToId)):''}${t.wfRound>1?' · round '+t.wfRound:''}</small></span></label>`).join('')}</fieldset>`:''}
    ${note?`<label class="cp-in"><span>Review comments <i>optional</i></span><textarea class="in" rows="2" name="wfscope-note" placeholder="What needs to change"></textarea></label>`:''}
    <div class="m-actions"><button class="btn ghost" data-act="cf-no">Cancel</button><button class="btn primary" data-wfscope-ok>Start the new round</button></div>`,{focus:'[data-wfscope-ok]'});
  confirmResolve=r=>res(r||null)})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wfscope-ok]');if(!b)return;e.preventDefault();const m=b.closest('.modal');
  const ids=[...m.querySelectorAll('[data-wfscope]:checked')].map(x=>x.value),n=m.querySelector('[name=wfscope-note]'),r=confirmResolve;confirmResolve=null;modalRoot.innerHTML='';r&&r({ids,note:n?n.value.trim():''})},true);
/* deliverables that relied on an earlier approval: flagged for review (their data and versions are kept) */
function wfFlagDelivs(pid,taskIds,src){const now=new Date().toISOString(),hit=S.deliverables.filter(d=>d.projectId===pid&&(d.reqTaskIds||[]).some(id=>taskIds.includes(id)));
  hit.forEach(d=>{d.wfRework={at:now,by:src};d.updatedAt=now});return hit}
const wfTasksOf=(pid,ids)=>ids.map(id=>wfTask(pid,id)).filter(x=>x&&wfIsInt(x)&&wfLive(x));
/* a project answer: Pending / Yes / No. A No (or Yes) that goes back to earlier work starts a review round */
async function wfSetAnswer(tid,v){const t=S.tasks.find(x=>x.id===tid);if(!t)return;const s=wfStep(t.wfStepId);if(!s||!wfIsDec(s))return;const nv=v==='yes'||v==='no'?v:null;if((t.wfAnswer||null)===nv)return;
  const std=wfStd(),tgt=nv&&s.branches?s.branches[nv]:null,old=t.wfAnswer||null,now=new Date().toISOString(),label=nv==='yes'?'Yes':nv==='no'?'No':'Pending';
  if(tgt&&wfIsBack(std,s.id,tgt)){
    const T=wfStep(tgt),scope=wfTasksOf(t.projectId,wfLoopScope(std,tgt,s.id,false)),ds=S.deliverables.filter(d=>d.projectId===t.projectId&&(d.reqTaskIds||[]).some(id=>scope.some(x=>x.id===id)||id===t.id));
    const r=await wfScopeBox(`${wfType(s)==='qa'?'QA':'Decision'}: ${label} — back to “${esc(T.name)}”`,`“${esc(s.name)}” is answered <b>${label}</b> in round ${t.wfRound||1}. The work from “${esc(T.name)}” up to this review is done again; then this review starts again as <b>Pending</b>. What is approved is not continued yet.${ds.length?`<br><b>Deliverables to review</b> (they relied on this work): ${ds.map(d=>esc(d.name)).join(', ')}.`:''}`,scope,true);
    if(!r)return;
    t.wfAnswerLog=[...(t.wfAnswerLog||[]),{at:now,from:old,to:nv,round:t.wfRound||1,note:r.note||'',back:tgt,by:wfWho()}];t.wfAnswer=nv;
    const sel=scope.filter(x=>r.ids.includes(x.id));sel.forEach(x=>wfReopen(x,`${s.name}: ${label} (round ${t.wfRound||1})`));
    wfReopen(t,`${label} — new review round`);const fl=wfFlagDelivs(t.projectId,[...sel.map(x=>x.id),t.id],t.id);
    save();render();toast(`${s.name}: ${label}. ${plural(sel.length,'activity','activities')} to do again; the review is Pending for round ${t.wfRound}.${fl.length?` ${plural(fl.length,'deliverable')} to review.`:''}`);return}
  /* forward: the chosen path continues; a target done in an earlier round is worked again (a new round needs new work) */
  const before=wfOffSet(t.projectId);t.wfAnswer=nv;const after=wfOffSet(t.projectId);t.wfAnswer=old;
  const leave=[...after].filter(x=>!before.has(x)).map(x=>S.tasks.find(y=>y.id===x)),back=[...before].filter(x=>!after.has(x)).map(x=>S.tasks.find(y=>y.id===x));
  const tt=tgt&&wfTask(t.projectId,tgt),again=tt&&wfIsInt(tt)&&tt.status==='Done'&&(t.wfRound||1)>1?tt:null;
  const nm=x=>`<li>${esc(x.name)}${x.status!=='To Do'?` <span class="muted">(${esc(x.status)}${x.assignedToId?' · '+esc(pname(x.assignedToId)):''})</span>`:''}</li>`;
  if((old&&(leave.length||back.length))||again){const ok=await confirmBox(old?'Change the answer?':'Record the answer?',`“${esc(s.name)}”: ${old?(old==='yes'?'Yes':'No')+' → ':''}${label}.${leave.length?`<br><b>Leave the chosen path</b> (kept as they are, not counted as pending):<ul class="mini-list">${leave.map(nm).join('')}</ul>`:''}${back.length?`<b>Back on the path</b>:<ul class="mini-list">${back.map(nm).join('')}</ul>`:''}${again?`<b>Done again in this round</b>:<ul class="mini-list">${nm(again)}</ul>`:''}Work done, responsibles and history are kept.`,old?'Change answer':'Record answer');if(!ok)return}
  t.wfAnswerLog=[...(t.wfAnswerLog||[]),{at:now,from:old,to:nv,round:t.wfRound||1,by:wfWho()}];t.wfAnswer=nv;t.updatedAt=now;
  if(again)wfReopen(again,`${s.name}: ${label} (round ${t.wfRound})`);
  if(!nv&&t.status==='Done'){t.status='In progress';t.completedAt=null;toast(`“${s.name}” is back in progress: a Decision / QA is completed with its answer.`)}
  save();render();toast(`${s.name}: ${label}${leave.length?` · ${plural(leave.length,'activity','activities')} not on the chosen path`:''}`)}
/* rework with a review return, once done: the earlier work and the review are repeated (asked once per completion) */
async function wfOnDone(t,force){if(!t||t.status!=='Done'||!t.wfStepId||!wfIsInt(t))return;const s=wfStep(t.wfStepId);if(!s||!(s.ret||[]).length)return;if(!force&&t.wfRetFor&&t.wfRetFor===t.completedAt)return;
  const std=wfStd(),ids=[...new Set(s.ret.flatMap(r=>wfLoopScope(std,r,s.id,false)))],scope=wfTasksOf(t.projectId,ids);
  const names=s.ret.map(r=>wfStep(r)).filter(Boolean).map(x=>`“${esc(x.name)}”`).join(', ');
  const r=await wfScopeBox(`Back to ${names}?`,`“${esc(s.name)}” is done. Its review return sends the work back to ${names}; the review after it starts again as <b>Pending</b>.`,scope,false);
  t.wfRetFor=t.completedAt;if(!r){save();render();toast('Not sent back. You can do it later from the activity (“Send back for review…”).');return}
  const sel=scope.filter(x=>r.ids.includes(x.id));sel.forEach(x=>wfReopen(x,`Return from ${s.name}`));const fl=wfFlagDelivs(t.projectId,sel.map(x=>x.id),t.id);
  save();render();toast(`${plural(sel.length,'activity','activities')} to do again after “${s.name}”.${fl.length?` ${plural(fl.length,'deliverable')} to review.`:''}`)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wfsendback],[data-wfretrm],[data-wfdrw]');if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.dataset.wfsendback){const t=S.tasks.find(x=>x.id===b.dataset.wfsendback);if(t){t.wfRetFor=null;wfOnDone(t,true)}return}
  if(b.dataset.wfdrw){const d=deliv(b.dataset.wfdrw);if(d){delete d.wfRework;d.updatedAt=new Date().toISOString();save();render()}return}
  const dr=wfDraft(),x=wfStep(b.dataset.wfretrm,dr);if(!x)return;wfHistDeps(x.phaseId);wfMutate(()=>{x.ret=(x.ret||[]).filter(y=>y!==b.dataset.v)});toast('Return removed.')},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wfans]');if(!b)return;e.preventDefault();e.stopPropagation();wfSetAnswer(b.dataset.tid,b.dataset.wfans)},true);
/* Responsible selector: the search filters the list in place; Esc or a click outside closes it */
document.addEventListener('input',e=>{const q=e.target.closest&&e.target.closest('.wfrp-q');if(!q)return;ui.wfRespQ=q.value;const v=q.value.trim().toLowerCase();
  q.closest('.wfrp-pop').querySelectorAll('.wfrp-o[data-q]').forEach(o=>{o.hidden=!!v&&!o.classList.contains('none')&&!o.dataset.q.includes(v)})});
function wfRespClose(focus){const sc=ui.wfRespOpen;if(!sc)return false;ui.wfRespOpen=null;const pop=document.getElementById('wfrp-'+sc);if(pop)pop.hidden=true;const b=document.querySelector(`.wfrp-btn[data-sc="${sc}"]`);if(b){b.setAttribute('aria-expanded','false');if(focus)b.focus({preventScroll:true})}return true}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ui.wfRespOpen&&e.target.closest&&e.target.closest('.wfrp')){e.preventDefault();e.stopPropagation();wfRespClose(true)}},true);
document.addEventListener('pointerdown',e=>{if(ui.wfRespOpen&&!(e.target.closest&&e.target.closest('.wfrp')))wfRespClose(false)},true);

/* ===== app/30-workflow-demo.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- Demo standards (example steps, clearly marked) ---------- */
function wfDemo(){
  const now=new Date().toISOString(),st=(id,phaseId,cat,name,desc,deps,order)=>({id,phaseId,serviceId:null,cat,name,desc,deps,order,retired:false,createdAt:now});
  return {version:1,appliedAt:now,demo:true,steps:[
    st('ws-dd-in-a','ph-dd','input','Input A','Example input: information received before design work starts (e.g. client brief).',[],0),
    st('ws-dd-in-b','ph-dd','input','Input B','Example input: a second input that Action A also needs (e.g. architectural model).',[],1),
    st('ws-dd-ac-a','ph-dd','action','Action A','Example action that needs both inputs.',['ws-dd-in-a','ws-dd-in-b'],0),
    st('ws-dd-ac-b','ph-dd','action','Action B','Example action enabled by Action A. Runs in parallel with Action C.',['ws-dd-ac-a'],1),
    st('ws-dd-ac-c','ph-dd','action','Action C','Example action enabled by Action A. Runs in parallel with Action B.',['ws-dd-ac-a'],2),
    st('ws-dd-out-a','ph-dd','output','Output A','Example output that needs Action B and Action C.',['ws-dd-ac-b','ws-dd-ac-c'],0),
    st('ws-ti-in-a','ph-ti','input','Tender input','Example input for the tender phase.',[],0),
    st('ws-ti-ac-a','ph-ti','action','Tender action','Example action of the tender phase.',['ws-ti-in-a'],0),
    st('ws-ti-out-a','ph-ti','output','Tender output','Example output of the tender phase.',['ws-ti-ac-a'],0)]};
}
/* v2 demo: Fee and Schematic by specialty, with links between specialties and one between phases */
function wfDemo2(){
  const sv=n=>(S.services.find(s=>s.name.toLowerCase()===n.toLowerCase())||{}).id||null,E=sv('Electrical'),M=sv('Mechanical'),Hy=sv('Hydraulics'),C=sv('Coordination'),F=sv('Fire'),now=new Date().toISOString();
  let o=0;const st=(id,phaseId,serviceId,cat,name,desc,deps)=>({id,phaseId,serviceId,cat,name,desc:'Demo: '+desc,deps,order:o++,retired:false,createdAt:now});
  return [
    st('wd-fee-co-in','ph-fee',C,'input','Client brief and scope request','the request for proposal from the client.',[]),
    st('wd-fee-el-out','ph-fee',E,'output','Electrical scope and fee estimate','electrical hours and scope for the proposal.',['wd-fee-co-in']),
    st('wd-fee-me-out','ph-fee',M,'output','Mechanical scope and fee estimate','mechanical hours and scope for the proposal.',['wd-fee-co-in']),
    st('wd-fee-hy-out','ph-fee',Hy,'output','Hydraulics scope and fee estimate','hydraulic hours and scope for the proposal.',['wd-fee-co-in']),
    st('wd-fee-fi-out','ph-fee',F,'output','Fire scope and fee estimate','fire services hours and scope for the proposal.',['wd-fee-co-in']),
    st('wd-fee-co-ac','ph-fee',C,'action','Assemble fee proposal','combine the estimates of every specialty.',['wd-fee-el-out','wd-fee-me-out','wd-fee-hy-out','wd-fee-fi-out']),
    st('wd-fee-co-out','ph-fee',C,'output','Fee proposal issued','proposal sent to the client.',['wd-fee-co-ac']),
    st('wd-sd-co-in','ph-sd',C,'input','Architect schematic layouts','layouts received from the architect.',[]),
    st('wd-sd-me-ac','ph-sd',M,'action','Mechanical schematic design','plant strategy and system sizing.',['wd-sd-co-in']),
    st('wd-sd-me-out','ph-sd',M,'output','Mechanical equipment loads','electrical loads of the mechanical plant (needed by Electrical).',['wd-sd-me-ac']),
    st('wd-sd-el-ac1','ph-sd',E,'action','Electrical load estimate','maximum demand, using the mechanical loads.',['wd-sd-co-in','wd-sd-me-out','wd-fee-el-out']),
    st('wd-sd-el-ac2','ph-sd',E,'action','Switchboard and riser schematic','board locations and risers, also using the mechanical loads.',['wd-sd-me-out','wd-sd-el-ac1']),
    st('wd-sd-el-out','ph-sd',E,'output','Electrical schematic report','electrical schematic design report.',['wd-sd-el-ac2']),
    st('wd-sd-hy-ac','ph-sd',Hy,'action','Hydraulic schematic design','water, sewer and storm strategy.',['wd-sd-co-in']),
    st('wd-sd-hy-out','ph-sd',Hy,'output','Hydraulic services schematic','hydraulic schematic (needed by Fire for water supply).',['wd-sd-hy-ac']),
    st('wd-sd-fi-ac','ph-sd',F,'action','Fire services strategy','fire water and detection strategy, from the hydraulic schematic.',['wd-sd-hy-out']),
    st('wd-sd-fi-out','ph-sd',F,'output','Fire schematic report','fire services schematic report.',['wd-sd-fi-ac']),
    st('wd-sd-co-ac','ph-sd',C,'action','Schematic services coordination','coordinate the electrical and mechanical outputs.',['wd-sd-el-out','wd-sd-me-out']),
    st('wd-sd-co-out','ph-sd',C,'output','Schematic design report issued','combined services report.',['wd-sd-co-ac'])];
}
function wfBoot(){
  let ch=false;
  if(!S.workflow&&phase('ph-dd')){
    /* first version (kept so earlier data looks the same): demo applied to the two example projects */
    S.workflow=wfDemo();S.workflowDraft=null;const demo=['px-rmc','px-fft'].map(project).filter(p=>p&&!p.archived);
    demo.forEach(p=>{ensurePP(p.id,'ph-dd');wfStd().steps.forEach(s=>{if(!ppFor(p.id,s.phaseId)||wfTask(p.id,s.id))return;const t=newTask({projectId:p.id,name:s.name,phaseId:s.phaseId,status:'To Do',source:'Planned'});t.assignedToId=null;t.wfStepId=s.id;t.wfExecutionMode='internal';S.tasks.push(t)});
      p.wfScope={};[...new Set(wfStd().steps.map(s=>s.phaseId))].filter(ph=>ppFor(p.id,ph)).forEach(ph=>p.wfScope[ph]={specs:['_none'],importedAt:null,v:1,migrated:true})});
    const exec={'px-rmc':{'ws-dd-in-a':['pe-sm','Done'],'ws-dd-in-b':['pe-jo','Done'],'ws-dd-ac-a':['pe-lc','In progress'],'ws-dd-ac-b':['pe-lc','To Do']},'px-fft':{'ws-dd-in-a':['pe-jo','Done'],'ws-dd-in-b':['pe-dr','Waiting information'],'ws-dd-ac-a':['pe-jo','To Do']}};
    demo.forEach(p=>{Object.entries(exec[p.id]||{}).forEach(([sid,[pe,st]])=>{const t=wfTask(p.id,sid);if(!t)return;if(person(pe))t.assignedToId=pe;setTaskField(t,'status',st);t.status=st});
      const dd=delivsOf(p.id).filter(d=>d.phaseId==='ph-dd'),mk=(name,off)=>{let d=dd.find(x=>x.name===name);if(!d){const base=dd.map(x=>x.due).filter(Boolean).sort().pop();d={id:uid('d'),projectId:p.id,name,phaseId:'ph-dd',milestoneId:null,milestoneRev:null,checks:{},start:null,due:base?dn2iso(iso2dn(base)+off):null,ownerId:null,status:'Planned',notes:'Demo deliverable for the workflow example.',seq:nextSeq(),reqTaskIds:[]};S.deliverables.push(d)}return d};
      const d70=mk('70% DD',-14),d100=mk('100% DD',21),T=sid=>wfTask(p.id,sid)?.id;
      d70.reqTaskIds=['ws-dd-in-a','ws-dd-in-b','ws-dd-ac-a'].map(T).filter(Boolean);d100.reqTaskIds=['ws-dd-in-a','ws-dd-in-b','ws-dd-ac-a','ws-dd-ac-b','ws-dd-ac-c','ws-dd-out-a'].map(T).filter(Boolean)});
    ch=true;
  }
  /* v2: specialties. Earlier tasks were already migrated by normWF (internal, previously imported, steps “to classify”). Add the specialty demo once. */
  if(S.workflow&&S.workflow.demo&&!S.workflow.demoV2&&phase('ph-fee')&&phase('ph-sd')){
    const have=new Set(S.workflow.steps.map(s=>s.id)),add=wfDemo2().filter(s=>!have.has(s.id));
    S.workflow.steps.push(...add);S.workflow.demoV2=true;S.workflow.version=(S.workflow.version||0)+1;S.workflow.appliedAt=new Date().toISOString();
    if(S.workflowDraft){S.workflowDraft.steps.push(...wfClone(add).filter(s=>!S.workflowDraft.steps.some(x=>x.id===s.id)));S.workflowDraft.demoV2=true}
    /* demo execution on the Joondalup example: Fee with the five specialties internal, Schematic with Electrical and Hydraulics internal */
    const p=project('px-jps');
    if(p&&!p.archived&&!Object.keys(p.wfScope||{}).length){
      ensurePP(p.id,'ph-fee');ensurePP(p.id,'ph-sd');
      const all=wfSpecs(S.workflow).filter(x=>x!=='_none'&&S.workflow.steps.some(s=>s.phaseId==='ph-fee'&&s.serviceId===x)),sv=n=>(S.services.find(s=>s.name===n)||{}).id;
      let R=wfPlan(p,{'ph-fee':all},{});wfApplyPlan(p,R,['ph-fee']);
      R=wfPlan(p,{'ph-sd':[sv('Electrical'),sv('Hydraulics')]},{});wfApplyPlan(p,R,['ph-sd']);
      const set=(sid,pe,stt,extra)=>{const t=wfTask(p.id,sid);if(!t)return;if(pe&&person(pe))t.assignedToId=pe;setTaskField(t,'status',stt);t.status=stt;Object.assign(t,extra||{})};
      set('wd-fee-co-in','pe-lc','Done');set('wd-fee-el-out','pe-jo','Done');set('wd-fee-me-out','pe-sm','Done');set('wd-fee-hy-out','pe-lc','In progress');
      set('wd-sd-me-out','pe-jo','In progress',{wfConsultant:'Example Mechanical Consultants (demo)',due:dn2iso(todayDN()+7),notes:'Demo: requested by email; waiting for the equipment schedule.'});
      set('wd-sd-co-in','pe-lc','Done',{wfConsultant:'Example Architects (demo)'});
      set('wd-sd-hy-ac','pe-lc','In progress');
    }
    ch=true;
  }
  if(ch)save(true);
}
/* duplicating a project: its imported scope is copied only with its tasks; requirements never point to the source project's tasks */
function wfAfterDup(p,src,copied){
  p.wfScope={};p.wfDecide={};p.wfVersion=0;
  if(copied){p.wfScope=wfClone(src.wfScope||{});p.wfDecide=wfClone(src.wfDecide||{});p.wfVersion=src.wfVersion||0;
    const mine=S.tasks.filter(t=>t.projectId===p.id);
    tasksOf(src.id).filter(t=>t.wfStepId).forEach(st=>{const c=mine.find(t=>!t.wfStepId&&t.name===st.name);if(c){c.wfStepId=st.wfStepId;c.wfExecutionMode=st.wfExecutionMode;c.wfConsultant=st.wfConsultant||'';c.wfOutOfScope=!!st.wfOutOfScope;c.wfReview=false;c.wfModeLog=[]}})}
  delivsOf(p.id).forEach(d=>{d.reqTaskIds=(d.reqTaskIds||[]).map(id=>{const st=S.tasks.find(t=>t.id===id);return copied&&st&&st.wfStepId?(wfTask(p.id,st.wfStepId)||{}).id:null}).filter(Boolean)});
}


/* ===== app/31-modal.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- modal (short operations and confirmations only) ---------- */
let lastFocus=null,confirmResolve=null;
function openModal(html,{wide=false,focus=null}={}){
  hideTip();if(!modalRoot.innerHTML)lastFocus=document.activeElement;
  modalRoot.innerHTML=`<div class="mb" data-act="modal-bg"><div class="modal${wide?' wide':''}" role="dialog" aria-modal="true">${html}</div></div>`;
  const m=modalRoot.querySelector('.modal');const f=focus?m.querySelector(focus):m.querySelector('input:not([type=hidden]):not([type=checkbox]),select,textarea,button.primary');
  if(f){f.focus();if(f.select&&f.type==='text')f.select()}
}
function closeModal(silent){
  hideTip();if(!modalRoot.innerHTML)return;modalRoot.innerHTML='';
  if(confirmResolve){const r=confirmResolve;confirmResolve=null;r(false)}
  if(!silent&&lastFocus&&document.contains(lastFocus))try{lastFocus.focus()}catch(e){}
}
function hideMenus(except){document.querySelectorAll('.menu').forEach(m=>{if(m!==except){m.hidden=true;const b=m.previousElementSibling;if(b)b.setAttribute('aria-expanded','false')}})}


/* ===== app/32-events.js ===== */
/* Flowlace UI module (part of the renderer IIFE; concatenated in file-name order by scripts/build-renderer.js). */
/* ---------- events ---------- */
document.addEventListener('click',async e=>{
  const di=e.target.closest('.dfield input');if(di){try{di.showPicker&&di.showPicker()}catch(err){}}
  const a=e.target.closest('[data-act]');
  if(!e.target.closest('.menu-wrap'))hideMenus();
  if(ui.legendOpen&&!e.target.closest('.legend-wrap'))setLegend(false);
  closeCtx();if(e.target.closest&&e.target.closest('#cal-pop .cev'))closeCalPop();
  if(!a)return;
  const act=a.dataset.act,id=a.dataset.id,push=a.dataset.push==='1';
  switch(act){
    case 'menu':{const m=a.nextElementSibling;const open=m.hidden;hideMenus(m);m.hidden=!open;a.setAttribute('aria-expanded',String(open));if(open){const b=m.querySelector('button');b&&b.focus()}return}
    case 'modal-bg':if(e.target===a)closeModal();return;
    case 'modal-close':closeModal();return;
    case 'cf-yes':{const r=confirmResolve;confirmResolve=null;modalRoot.innerHTML='';r&&r(true);return}
    case 'cf-no':closeModal();return;
    case 'cf-choice':{const r=confirmResolve;confirmResolve=null;modalRoot.innerHTML='';r&&r(a.dataset.v);return}
    case 'nav':if(isNarrow())sideDrawer=false;navSection(a.dataset.to);return;
    case 'side-toggle':setSide(!(isNarrow()?sideDrawer:sideSt.open));return;
    case 'side-close':setSide(false);return;
    case 'side-sec':sideSt[a.dataset.v]=!sideSt[a.dataset.v];saveSide();renderShell();{const b=document.querySelector(`[data-act=side-sec][data-v=${a.dataset.v}]`);b&&b.focus()}return;
    case 'qs-open':openQS();return;
    case 'side-new-project':if(isNarrow())setSide(false);openNewProject();return;
    case 'panel-step':panelStep(+a.dataset.d);return;
    case 'tgrp-toggle':{const c=ctxOf(curPid()),k=c.key+'|'+c.cfg.tgroup,set=tgCollapsed(c),v=a.dataset.v;set.has(v)?set.delete(v):set.add(v);prefs.tgCol={...(prefs.tgCol||{}),[k]:[...set]};savePrefs();ui.focusAfter=a.id;render();return}
    case 'go-list':go('projects');return;
    case 'new-project':openNewProject();return;
    case 'open-project':if(isNarrow())sideDrawer=false;go('p-'+id);return;
    case 'open-full':{const tab=a.dataset.tab;ui.panel=null;ui.panelStack=[];go('p-'+id,{tab:tab||'summary'});return}
    case 'ptab':setPtab(a.dataset.v);return;
    case 'panel-project':openPanel('project',id,{push});return;
    case 'panel-deliv':openPanel('deliv',id,{push});return;
    case 'panel-task':openPanel('task',id,{push});return;
    case 'panel-pphase':openPanel('pphase',id,{push});return;
    case 'stab':ui.stab=a.dataset.v;prefs.stab=ui.stab;savePrefs();render();return;
    case 'pp-suggest':{const pp=pphase(id);if(!pp)return;ui.suggest=ui.suggest||{};ui.suggest[id]=suggestDates(pp)||{none:true};render();return}
    case 'pp-apply':{const pp=pphase(id),s=ui.suggest&&ui.suggest[id];if(!pp||!s||s.none)return;const undo=snapshot([pp]);pp.start=s.start;pp.end=s.end;delete ui.suggest[id];save();render();toast(phaseMoveMsg(pp),'',undo);return}
    case 'pp-dismiss':if(ui.suggest)delete ui.suggest[id];render();return;
    case 'pp-remove':{hideMenus();const pp=pphase(id);if(!pp)return;if(ppDelivs(pp).length||ppTasks(pp).length){toast('This phase still has deliverables or tasks. Move them to another phase first, or set the phase to Not applicable.','err');return}
      if(!await confirmBox('Remove phase from project?',`${esc(ppName(pp))} will be removed from ${esc(project(pp.projectId).code)}. The global phase definition is not affected.`,'Remove'))return;
      S.projectPhases=S.projectPhases.filter(x=>x.id!==id);if(ui.panel&&ui.panel.id===id){ui.panel=ui.panelStack.pop()||null}save();render();toast('Phase removed from the project');return}
    case 'add-deliv-phase':addDeliverable(a.dataset.pid,a.dataset.phase,true);return;
    case 'extend-phase':{const d=deliv(id),pp=d&&ppFor(d.projectId,d.phaseId);if(!pp||!d.due)return;const undo=snapshot([pp]);const s=d.start||d.due;if(s<pp.start)pp.start=s;if(d.due>pp.end)pp.end=d.due;save();render();toast(`${ppName(pp)} now runs ${fmt(pp.start)} – ${fmt(pp.end)}`,'',undo);return}
    case 'ms-review':{const d=deliv(id),f=d&&findMs(d.milestoneId);if(f){d.milestoneRev=f.ms.updatedAt;save();render();toast('Marked as reviewed')}return}
    case 'goto-def':{ui.stab='phases';ui.phOpen.add(id);ui.panel=null;ui.panelStack=[];go('settings');const el=document.querySelector(`.phcard[data-ph="${id}"]`);if(el){el.scrollIntoView({block:'start'});const b=el.querySelector('[data-act=ph-toggle]');b&&b.focus()}return}
    case 'gph-move':{const i=S.phases.findIndex(x=>x.id===id),j=i+(+a.dataset.d);if(j<0||j>=S.phases.length)return;[S.phases[i],S.phases[j]]=[S.phases[j],S.phases[i]];save();render();{const b=document.querySelector(`[data-act=gph-move][data-id="${id}"][data-d="${a.dataset.d}"]:not([disabled])`)||document.querySelector(`[data-act=gph-move][data-id="${id}"]:not([disabled])`);b&&b.focus()}toast(`${phName(id)} moved to position ${j+1}. The Gantt and project lists follow this order.`);return}
    case 'gph-del':{const g=phase(id),u=phaseUse(id);
      if(u.projects||u.delivs||u.tasks){const parts=[u.projects&&plural(u.projects,'project'),u.delivs&&plural(u.delivs,'deliverable'),u.tasks&&plural(u.tasks,'general task')].filter(Boolean);toast(`“${g.name}” is used by ${parts.join(', ')}. Untick “Available for new projects” to retire it, or move those items first.`,'err');return}
      if(S.phases.length<=1){toast('Keep at least one phase.','err');return}
      {const vr=viewRefs('phase',id);if(!await confirmBox('Delete phase?',`“${esc(g.name)}” isn't used by any project and will be removed from the catalogue, with its standard milestones.${vr.length?` ${plural(vr.length,'saved view')} filter by this phase; they keep the filter and will be marked “Needs review”.`:''}`))return}
      S.phases=S.phases.filter(x=>x.id!==id);S.defaults.phaseIds=S.defaults.phaseIds.filter(x=>x!==id);if(prefs.filters.phase===id)prefs.filters.phase='';if(prefs.tf.phase===id)prefs.tf.phase='';savePrefs();save();render();toast('Phase deleted');return}
    case 'ms-add':{const g=phase(a.dataset.pid);const m=mkMs('New milestone',null);g.milestones.push(m);ui.phOpen.add(g.id);save();ui.focusAfter=`ms-${m.id}-n`;ui.selectFocus=true;render();return}
    case 'ms-del':{const g=phase(a.dataset.pid),m=g&&g.milestones.find(x=>x.id===id);if(!m)return;const n=S.deliverables.filter(d=>d.milestoneId===id).length;
      if(n){toast(`“${m.name}” is used by ${plural(n,'deliverable')}. Link them to another milestone or mark them as additional deliverables first.`,'err');return}
      if(!await confirmBox('Delete standard milestone?',`“${esc(m.name)}” and its criteria will be removed from ${esc(g.name)}.`))return;
      g.milestones=g.milestones.filter(x=>x.id!==id);save();render();toast('Milestone deleted');return}
    case 'cli-add':{const g=phase(a.dataset.pid),m=g&&g.milestones.find(x=>x.id===a.dataset.mid);if(!m)return;const c={id:uid('cl'),text:''};m.checklist.push(c);m.updatedAt=new Date().toISOString();save();ui.focusAfter='cl-'+c.id;render();return}
    case 'cli-del':{const g=phase(a.dataset.pid),m=g&&g.milestones.find(x=>x.id===a.dataset.mid);if(!m)return;m.checklist=m.checklist.filter(x=>x.id!==id);m.updatedAt=new Date().toISOString();save();render();toast('Criterion removed');return}
    case 'def-move':{const L=S.defaults.phaseIds,i=L.indexOf(id),j=i+(+a.dataset.d);if(i<0||j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];save();render();return}
    case 'ex-phases':{const n=applyExamplePhases(S);save();render();toast(n?`Example dates added to ${plural(n,'phase')} of example projects`:'Nothing to add');return}
    case 'panel-close':closePanel();return;
    case 'panel-force-close':closePanel(true);return;
    case 'panel-keep':{const w=document.getElementById('pn-warn');if(w)w.remove();const f=document.querySelector('#panel [aria-invalid="true"]');if(f)f.focus();return}
    case 'panel-back':{const prev=ui.panelStack.pop();if(prev){ui.panel=prev;ui.panelNote='';render()}return}
    case 'ov-mode':prefs.ovMode=a.dataset.v;savePrefs();render();return;
    case 'tl-mode':prefs.tlMode=a.dataset.v;savePrefs();render();return;
    case 'range':prefs.range=a.dataset.v;savePrefs();render();return;
    case 'win':ui.winStart+=(+a.dataset.d)*win().step;render();return;
    case 'win-today':ui.winStart=todayDN();render();return;
    case 'expand':prefs.expanded[id]=!prefs.expanded[id];savePrefs();render();{const b=document.querySelector(`[data-act=expand][data-id="${id}"]`);b&&b.focus()}return;
    case 'expand-all':filtered().forEach(r=>prefs.expanded[r.p.id]=true);savePrefs();render();return;
    case 'collapse-all':prefs.expanded={};savePrefs();render();return;
    case 'kpi':{const k=overviewSets(filtered()),key=a.dataset.k,nf=activeFilterCount(),sc=nf?'Follows the Overview filters. ':'';
      if(key==='inprog')openList('Projects in progress',k.inprog.map(p=>p.id),{kpi:key,listType:'projects',kind:'Projects',note:sc});
      else if(key==='due21')openList('Due in the next 21 days',k.due21.map(d=>d.id),{kpi:key,note:sc+`Pending deliverables due ${fmtDN(todayDN())} – ${fmtDN(todayDN()+21)}.`});
      else if(key==='over')openList('Overdue deliverables',k.over.map(d=>d.id),{kpi:key,note:sc+'Due date has passed and the status is not Delivered.'});
      else if(key==='late')openList('Late phases',k.late.map(pp=>pp.id),{kpi:key,listType:'phases',kind:'Phases',note:sc+'End date has passed and the status is not Completed or Not applicable.'});
      else openList('Waiting information',k.wait.map(d=>d.id),{kpi:key,note:sc+'Pending deliverables with at least one task in Waiting information.'});
      return}
    case 'outside':{const w=win(),all=filtered().flatMap(r=>r.ds),k=a.dataset.k;
      if(k==='before')openList(`Pending before ${fmtDN(w.s)}`,all.filter(d=>d.due&&d.status!=='Delivered'&&iso2dn(d.due)<w.s).map(d=>d.id),{note:'Not delivered and due before the visible window.'});
      else if(k==='after')openList(`Due after ${fmtDN(w.e)}`,all.filter(d=>d.due&&d.status!=='Delivered'&&iso2dn(d.due)>w.e).map(d=>d.id),{note:'Pending deliverables after the visible window.'});
      else if(k==='unsph')openList('Phases without dates',filtered().flatMap(r=>r.ps).filter(pp=>!ppScheduled(pp)&&pp.status!=='Not applicable').map(pp=>pp.id),{listType:'phases',kind:'Phases',note:'Set a start and end date to show them as bars. No dates are invented.'});
      else openList('Without a due date',all.filter(d=>!d.due&&d.status!=='Delivered').map(d=>d.id),{note:'Add a due date to place them on the timeline.'});return}
    case 'edge':{const w=win(),p=project(a.dataset.pid),ds=(filtered().find(r=>r.p.id===p.id)||{ds:delivsOf(p.id)}).ds.filter(d=>!a.dataset.phase||d.phaseId===a.dataset.phase);
      const before=a.dataset.side==='before';openList(`${p.code} · ${before?'before':'after'} this window`,ds.filter(d=>d.due&&d.status!=='Delivered'&&(before?iso2dn(d.due)<w.s:iso2dn(d.due)>w.e)).map(d=>d.id),{note:`${p.name}: pending deliverables ${before?'before':'after'} ${fmtDN(before?w.s:w.e)}.`});return}
    case 'cluster':{const ids=a.dataset.ids.split(','),ds=ids.map(deliv).filter(Boolean),p=project(ds[0].projectId);openList(`${p.code} · ${ds.length} deliverables close together`,ids,{note:'These dates are close together on the timeline. Their dates are unchanged; select one to open it.'});return}
    case 'clear-filters':prefs.filters={q:'',pm:'',status:'',phase:'',from:'',to:''};savePrefs();render();toast('Filters cleared');return;
    case 'sort':{const k=a.dataset.k,o=prefs.sort;prefs.sort=o.k!==k?{k,dir:1}:o.dir>0?{k,dir:-1}:{k:'',dir:1};savePrefs();render();{const b=document.querySelector(`[data-act=sort][data-k="${k}"]`);b&&b.focus()}return}
    case 'proj-tab':prefs.projTab=a.dataset.v;savePrefs();render();return;
    case 'add-deliv':addDeliverable(a.dataset.pid);return;
    case 'apply-tpl':openTemplate(a.dataset.pid);return;
    case 'del-deliv':hideMenus();deleteDeliverable(id);return;
    case 'add-task-page':ui.colAdd=null;setPtab('tasks');newTaskFocus();return;
    case 'new-task':newTaskFocus();return;
    case 'project-tasks':ui.panel=null;ui.panelStack=[];go('p-'+id,{tab:'tasks'});return;
    case 'person-filter':{
      if(ui.view==='project'||ui.view==='tasks'){const pid=curPid();setCfg(pid,x=>setSimple(x,'assignee',simpleValue(x,'assignee')===id||id===''?'':id));return}
      prefs.activeView.global='all';setCfg(null,x=>setSimple(x,'assignee',id),true);go('tasks');return}
    case 'tchip':{const m={over:['due','overdue'],wait:['status','Waiting information'],unas:['assignee','__empty']}[a.dataset.k];if(!m)return;setCfg(curPid(),x=>setSimple(x,m[0],simpleValue(x,m[0])===m[1]?'':m[1]));return}
    case 'noop':return;
    /* saved views */
    case 'view-select':{const pid=curPid();prefs.activeView[scopeKeyOf(pid)]=id;ui.sel.clear();ui.colAdd=null;ui.cfgOpen=null;savePrefs();render();const b=document.querySelector(`.vtab[data-id="${id}"]`);b&&b.focus();return}
    case 'view-new':openViewDialog('new',a.dataset.pid||null);return;
    case 'view-saveas':openViewDialog('saveas',a.dataset.pid||null);return;
    case 'view-rename':case 'view-dup':{hideMenus();const v=viewById(id);if(v)openViewDialog(act==='view-rename'?'rename':'dup',v.projectId||null,id);return}
    case 'view-del':{hideMenus();const v=viewById(id);if(!v)return;const fi=S.favorites.findIndex(f=>f.viewId===id),fav=fi>=0?S.favorites[fi]:null,vi=S.views.indexOf(v),n=evalView(cfgOf(v),v.projectId||null).length;
      if(!await confirmBox('Delete view?',`“${esc(v.name)}” will be deleted${fav?' and removed from Favorites':''}. Only the view’s settings are removed: its ${plural(n,'task')} and all other tasks stay exactly as they are.`,'Delete view'))return;
      deleteViews([id]);savePrefs();save();render();
      toast(`View “${v.name}” deleted · no tasks were changed`,'',()=>{S.views.splice(Math.min(vi,S.views.length),0,v);if(fav)S.favorites.splice(Math.min(fi,S.favorites.length),0,fav);save();render()});return}
    case 'view-star':{const v=viewById(id);if(!v)return;const i=S.favorites.findIndex(f=>f.viewId===id);
      if(i>=0){const f=S.favorites[i];S.favorites.splice(i,1);save();render();toast(`“${v.name}” removed from Favorites`,'',()=>{S.favorites.splice(i,0,f);save();render()})}
      else{S.favorites.push({id:uid('fav'),viewId:id});save();render();toast(`“${v.name}” added to Favorites`)}
      const b=document.querySelector(`[data-act=view-star][data-id="${id}"]`);b&&b.focus();return}
    case 'view-save':{const pid=curPid(),c=ctxOf(pid);if(!c.view)return;if(ui.advOpen)delete ui.advOpen[c.key];Object.assign(c.view,normCfg(c.cfg,pid),{updatedAt:new Date().toISOString()});delete prefs.drafts[c.key];savePrefs();save();render();toast(`“${c.view.name}” saved`);return}
    case 'view-reset':{const c=ctxOf(curPid());delete prefs.drafts[c.key];ui.colAdd=null;savePrefs();render();toast(`Changes discarded · ${c.view?`“${c.view.name}”`:'All tasks'} is back to its saved settings`);return}
    case 'cfg-layout':ui.colAdd=null;setCfg(curPid(),x=>{x.layout=a.dataset.v});return;
    case 'cfg-open':ui.cfgOpen=ui.cfgOpen===a.dataset.v?null:a.dataset.v;render();return;
    case 'cfg-clear-filters':setCfg(curPid(),x=>{x.filters={mode:x.filters.mode,join:'and',groups:[{join:'and',rules:[]}]}});toast('Filters cleared. Use Reset changes to bring them back.');return;
    case 'cfg-edit-filters':{const c=ctxOf(curPid());ui.cfgOpen=null;setFOpen('tasks',true);if(!advShown(c))ui.moreSF=true;else{ui.advOpen=ui.advOpen||{};ui.advOpen[c.key]=true}render();const f=document.querySelector('.adv select,.adv input,.filters input,.filters select');if(f){f.focus();f.scrollIntoView({block:'center'})}return}
    case 'more-sf':ui.moreSF=!ui.moreSF;render();return;
    case 'adv-on':{const c=ctxOf(curPid());ui.advOpen=ui.advOpen||{};ui.advOpen[c.key]=true;setCfg(c.pid,x=>{x.filters.mode='advanced'});return}
    case 'adv-edit':{const c=ctxOf(curPid());setFOpen('tasks',true);ui.advOpen=ui.advOpen||{};ui.advOpen[c.key]=true;ui.focusAfter=`adv-join-${c.pid||'g'}`;render();return}
    case 'adv-close':{const c=ctxOf(curPid());if(ui.advOpen)delete ui.advOpen[c.key];render();const b=document.querySelector('[data-act=adv-edit]');b&&b.focus();return}
    case 'adv-off':setCfg(curPid(),x=>{x.filters.mode='simple'});return;
    case 'rule-add':{const gi=+a.dataset.g;let ri=0;setCfg(curPid(),x=>{const g=x.filters.groups[gi];if(!g)return;g.rules.push({field:'status',op:'is',value:''});ri=g.rules.length-1},true);ui.focusAfter=`ar-${curPid()||'g'}-${gi}-${ri}-f`;render();return}
    case 'rule-del':setCfg(curPid(),x=>{const g=x.filters.groups[+a.dataset.g];if(g)g.rules.splice(+a.dataset.r,1)});return;
    case 'group-add':setCfg(curPid(),x=>{x.filters.groups.push({join:'and',rules:[{field:'status',op:'is',value:''}]})});return;
    case 'group-del':setCfg(curPid(),x=>{x.filters.groups.splice(+a.dataset.g,1);if(!x.filters.groups.length)x.filters.groups=[{join:'and',rules:[]}]});return;
    case 'sort-dir':setCfg(curPid(),x=>{const s=x.sort[+a.dataset.i];if(s)s.dir=s.dir==='asc'?'desc':'asc'});return;
    case 'sort-move':setCfg(curPid(),x=>{const i=+a.dataset.i,j=i+(+a.dataset.d);if(j<0||j>=x.sort.length)return;[x.sort[i],x.sort[j]]=[x.sort[j],x.sort[i]]});return;
    case 'sort-del':setCfg(curPid(),x=>{x.sort.splice(+a.dataset.i,1)});return;
    case 'sort-add':{const pid=curPid();setCfg(pid,x=>{const used=x.sort.map(s=>s.field);const f=Object.keys(SORTF).find(k=>!used.includes(k)&&!(pid&&k==='project'));if(f)x.sort.push({field:f,dir:'asc'})});return}
    case 'col-move':setCfg(curPid(),x=>{const i=x.columns.indexOf(id),j=i+(+a.dataset.d);if(i<0||j<0||j>=x.columns.length)return;[x.columns[i],x.columns[j]]=[x.columns[j],x.columns[i]]});{const b=document.querySelector(`[data-act=col-move][data-id="${id}"][data-d="${a.dataset.d}"]:not([disabled])`)||document.querySelector(`[data-act=col-move][data-id="${id}"]:not([disabled])`);b&&b.focus()}return;
    /* favorites */
    case 'fav-open':openView(id);return;
    case 'fav-move':{const i=S.favorites.findIndex(f=>f.id===id),j=i+(+a.dataset.d);if(i<0||j<0||j>=S.favorites.length)return;[S.favorites[i],S.favorites[j]]=[S.favorites[j],S.favorites[i]];save();render();const b=document.querySelector(`[data-act=fav-move][data-id="${id}"][data-d="${a.dataset.d}"]:not([disabled])`)||document.querySelector(`[data-act=fav-move][data-id="${id}"]:not([disabled])`);b&&b.focus();return}
    /* timeline legend */
    case 'legend':{const open=!ui.legendOpen;setLegend(open);if(!open){const b=document.getElementById('legend-btn');b&&b.focus()}return}
    case 'ms-move':{const g=phase(a.dataset.pid);if(!g)return;const L=g.milestones,i=L.findIndex(x=>x.id===id),j=i+(+a.dataset.d);if(i<0||j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];ui.phOpen.add(g.id);save();render();toast('Milestone order updated. Deliverables without a target % follow this order.');const b=document.querySelector(`[data-act=ms-move][data-id="${id}"][data-d="${a.dataset.d}"]:not([disabled])`)||document.querySelector(`[data-act=ms-move][data-id="${id}"]:not([disabled])`);b&&b.focus();return}
    case 'gjoin-or':setCfg(curPid(),x=>{const g=x.filters.groups[+a.dataset.g];if(g)g.join='or'});return;
    case 'theme-set':prefs.theme=a.dataset.v;savePrefs();applyTheme();render();return;
    case 'theme-toggle':prefs.theme=isDark()?'light':'dark';savePrefs();applyTheme();render();{const b=document.querySelector('.themeb');b&&b.focus()}return;
    case 'logo-reset':{const k=a.dataset.k,prev=k==='dark'?S.company.logoDark:S.company.logo;if(k==='dark')S.company.logoDark=null;else S.company.logo=null;save();render();toast(k==='dark'?'Dark-mode company logo removed':'Company logo removed','',()=>{if(k==='dark')S.company.logoDark=prev;else S.company.logo=prev;save();render()});return}
    /* resources */
    case 'rs-mode':prefs.resMode=a.dataset.v;savePrefs();render();return;
    case 'rs-week':{const d=+a.dataset.d;setResWeek(d===0?thisWeek():dn2iso(iso2dn(resWeek())+d));ui.focusAfter=null;render();const b=document.querySelector(`[data-act=rs-week][data-d="${d}"]`);b&&b.focus();return}
    case 'rs-copy':openCopyWeek();return;
    case 'rs-undo':runResUndo();return;
    case 'rs-group':{prefs.resCollapsed=prefs.resCollapsed||{};prefs.resCollapsed[id]=!prefs.resCollapsed[id];savePrefs();render();const b=document.querySelector(`[data-act=rs-group][data-id="${id}"]`);b&&b.focus();return}
    case 'rs-hide':{const R=S.resMeeting,p=project(id);if(!R.hidden.includes(id))R.hidden.push(id);const wasAdded=R.added.includes(id);R.added=R.added.filter(x=>x!==id);save();render();
      toast(`${p.code} hidden from this view. Its hours are kept and still count in each person’s weekly load.`,'',()=>{R.hidden=R.hidden.filter(x=>x!==id);if(wasAdded)R.added.push(id);save();render()});return}
    case 'rs-unhide-all':S.resMeeting.hidden=[];save();render();toast('Hidden projects are shown again');return;
    case 'rs-clear':prefs.resF=RF0();savePrefs();render();return;
    case 'rs-delivs':{const p=project(id),{pend}=nextDelivery(id);openList(`${p.code} · pending deliverables`,pend.slice().sort((x,y)=>(x.due||'9999')<(y.due||'9999')?-1:(x.due||'9999')>(y.due||'9999')?1:delivCmp(x,y)).map(d=>d.id),{note:'Not delivered yet, earliest due date first. Select one to open its editor.'});return}
    case 'rs-open-project':{const R=S.resMeeting,p=project(id);if(!p)return;R.hidden=R.hidden.filter(x=>x!==id);if(!resBaseProjects(resWeek()).some(x=>x.id===id))R.added.push(id);prefs.resF={...RF0(),project:id};prefs.resMode='matrix';savePrefs();save();ui.panel=null;ui.panelStack=[];go('resources');return}
    case 'team-del':{const t=team(id);if(!t)return;const n=S.projects.filter(p=>p.teamId===id).length;if(n){toast(`“${t.name}” is used by ${plural(n,'project')}. Change those projects first.`,'err');return}
      if(!await confirmBox('Delete project team?',`“${esc(t.name)}” isn’t used by any project and will be removed.`))return;S.projectTeams=S.projectTeams.filter(x=>x.id!==id);if(prefs.resF.team===id){prefs.resF.team='';savePrefs()}save();render();toast('Project team deleted');return}
    case 'rs-cap':{const m=document.getElementById('rs-cappop');if(m&&!m.hidden&&capFrom===a){closeCapPop(true);return}openCapPop(id,a);return}
    case 'rs-cap-close':closeCapPop(true);return;
    case 'rs-cap-reset':{const f=a.closest('form');setWeekCap(f.dataset.id,'');return}
    case 'rs-sort':{const k=a.dataset.k,o=prefs.resSort||{};prefs.resSort=o.k!==k?{k,dir:RS_NUM(k)?-1:1}:o.dir===(RS_NUM(k)?-1:1)?{k,dir:-o.dir}:{k:'',dir:1};ui.focusAfter='rss-'+k.replace(':','-');savePrefs();render();return}
    case 'ph-toggle':ui.phOpen.has(id)?ui.phOpen.delete(id):ui.phOpen.add(id);prefs.phOpen=[...ui.phOpen];savePrefs();ui.focusAfter='gp-'+id+'-t';render();return;
    case 'f-toggle':{const k=a.dataset.sec;setFOpen(k,!fOpen(k));ui.focusAfter='ft-'+k;render();return}
    case 'pf-clear':prefs.projQ='';prefs.projF=PF0();savePrefs();render();toast('Project filters cleared');return;
    case 'psort':{const k=a.dataset.k;prefs.projSort=cycleSort(prefs.projSort,k,['delivered','tasks'].includes(k)?-1:1);savePrefs();ui.focusAfter='psort-'+k;render();return}
    case 'ov-sort-dir':prefs.sort={...prefs.sort,dir:-(prefs.sort.dir||1)};savePrefs();ui.focusAfter='ov-sort-dir';render();return;
    case 'tsort':{const f=a.dataset.f;setCfg(curPid(),x=>{const i=x.sort.findIndex(s=>s.field===f);if(i===0){x.sort[0].dir=x.sort[0].dir==='asc'?'desc':'asc'}else{if(i>0)x.sort.splice(i,1);x.sort.unshift({field:f,dir:'asc'})}},true);ui.focusAfter='tsort-'+f;render();return}
    case 'rs-tset':{const m=document.getElementById('rs-tset');if(m&&!m.hidden){closeTS(true);return}openTS(a);return}
    case 'rs-tset-close':closeTS(true);return;
    case 'rs-tset-reset':{prefs.resCols={};savePrefs();applyResCols();const b=document.getElementById('rs-tset-btn');if(b)openTS(b);toast('Table settings reset to defaults');return}
    case 'cal-mode':setCal(a.dataset.key,{mode:a.dataset.v});render();return;
    case 'cal-nav':calShift(a.dataset.key,+a.dataset.d);ui.focusAfter=a.id;render();return;
    case 'cal-today':setCal(a.dataset.key,{date:dn2iso(todayDN())});render();return;
    case 'cal-more':{const m=document.getElementById('cal-pop');if(m&&!m.hidden&&calFrom===a){closeCalPop(true);return}openCalPop(a);return}
    case 'cal-pop-close':closeCalPop(true);return;
    case 'pj-tset':case 'tk-tset':tsToggle(act.slice(0,2),a);return;
    case 'pj-tset-close':case 'tk-tset-close':closeTSK(act.slice(0,2),true);return;
    case 'pj-tset-reset':case 'tk-tset-reset':tsReset(act.slice(0,2));return;
    case 'wf-sphase':case 'wf-pphase':case 'wf-sspec':case 'wf-pspec':case 'wf-sresp':case 'wf-presp':case 'wf-resp-open':case 'wf-import':case 'wf-reviewed':case 'wf-node':case 'wf-sel':case 'wf-exp':case 'wf-move':case 'wf-retire':case 'wf-restore':case 'wf-save':case 'wf-discard':case 'wf-goto-settings':case 'wf-req-edit':wfAct(act,a);return;
    case 'prow-menu':openRowMenu(a);return;
    case 'panel-project-details':projPanelDetails(id);return;
    case 'pp-goto-details':projPanelDetails(id);return;
    case 'svc-toggle':svcToggle(a);return;
    case 'rs-cell-add':rsCellAdd(a);return;
    case 'rs-addtask':{const m=document.getElementById('rs-qt');if(m&&!m.hidden){closeQT(true);return}openQT(a);return}
    case 'rs-qt-close':closeQT(true);return;
    case 'rs-qt-more':{const b=document.getElementById('qt-more'),o=b.hidden;b.hidden=!o;a.setAttribute('aria-expanded',String(o));a.textContent=o?'Fewer options ▴':'More options ▾';if(o)document.getElementById('qt-due').focus();return}
    case 'badd':ui.colAdd=a.dataset.k;ui.focusAfter='badd-name';render();return;
    case 'badd-cancel':ui.colAdd=null;render();return;
    case 'bulk-clear':ui.sel.clear();render();return;
    case 'bulk-del':bulkDelete();return;
    case 'del-task':hideMenus();deleteTask(id);return;
    case 'dup-project':hideMenus();openDuplicate(id);return;
    case 'archive-project':{hideMenus();const p=project(id);p.archived=true;save();render();toast(`${p.code} archived. Find it under Projects → Archived.`,'',()=>{p.archived=false;save();render()});return}
    case 'restore-project':{hideMenus();const p=project(id);p.archived=false;save();render();toast(`${p.code} restored to active projects`);return}
    case 'delete-project':hideMenus();deleteProject(id);return;
    case 'add-link':{const p=project(a.dataset.pid);p.links.push({label:'',url:''});save();ui.focusAfter=`lk-${p.id}-${p.links.length-1}-l`;render();return}
    case 'del-link':{const p=project(a.dataset.pid);p.links.splice(+a.dataset.i,1);save();render();toast('Link removed');return}
    case 'tlink-add':{const t=S.tasks.find(x=>x.id===id);t.links.push({label:'',url:''});t.updatedAt=new Date().toISOString();save();ui.focusAfter=`tl-${t.id}-${t.links.length-1}-l`;render();return}
    case 'tlink-del':{const t=S.tasks.find(x=>x.id===id);t.links.splice(+a.dataset.i,1);t.updatedAt=new Date().toISOString();save();render();toast('Link removed');return}
    case 'dclear':{const inp=a.parentElement.querySelector('input[type=date]');inp.value='';inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));a.remove();return}
    case 'pp-add':ppAdd(a.closest('.pp'));return;
    case 'pp-cancel':ppClose(a.closest('.pp'));return;
    case 'dq-add':addFromDeliv(a.dataset.did);return;
    case 'phase-move':case 'tpl-move':{const list=act==='phase-move'?S.phases:S.template;const i=list.findIndex(x=>x.id===id),j=i+(+a.dataset.d);if(j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];save();render();return}
    case 'phase-del':{const ph=phase(id);const n=S.deliverables.filter(d=>d.phaseId===id).length,t=S.template.filter(x=>x.phaseId===id).length,k=S.tasks.filter(x=>!x.deliverableId&&x.phaseId===id).length;
      if(n||t||k){const parts=[n&&plural(n,'deliverable'),k&&plural(k,'general task'),t&&plural(t,'template item')].filter(Boolean);toast(`“${ph.name}” is used by ${parts.join(', ')}. Move them to another phase first.`,'err');return}
      if(S.phases.length<=1){toast('Keep at least one phase.','err');return}
      if(!await confirmBox('Delete phase?',`“${esc(ph.name)}” isn't used anywhere and will be removed.`))return;
      S.phases=S.phases.filter(x=>x.id!==id);if(prefs.filters.phase===id)prefs.filters.phase='';if(prefs.tf.phase===id)prefs.tf.phase='';savePrefs();save();render();toast('Phase deleted');return}
    case 'tpl-del':S.template=S.template.filter(x=>x.id!==id);save();render();toast('Removed from template');return;
    case 'person-del':{const pe=person(id);const pm=S.projects.filter(p=>p.pmId===id).length,own=S.deliverables.filter(d=>d.ownerId===id).length,tk=S.tasks.filter(t=>t.assignedToId===id).length;
      {const na=S.assignments.filter(a=>a.personId===id).length;if(na){toast(`${pe.name} has planned hours in Resources (${plural(na,'assignment')}). Untick “Active” instead, so their history is kept.`,'err');return}}
      if(pm||own||tk){const parts=[pm&&`PM on ${plural(pm,'project')}`,own&&`responsible for ${plural(own,'deliverable')}`,tk&&`assigned to ${plural(tk,'task')}`].filter(Boolean);toast(`${pe.name} is still ${parts.join(', ')}. Reassign those first.`,'err');return}
      {const vr=viewRefs('person',id);if(!await confirmBox('Remove person?',`${esc(pe.name)} will be removed from the people list.${vr.length?` ${plural(vr.length,'saved view')} filter by this person (${vr.map(v=>'“'+esc(v.name)+'”').join(', ')}); they keep the filter and will be marked “Needs review”.`:''}`,'Remove'))return}
      S.people=S.people.filter(x=>x.id!==id);if(prefs.filters.pm===id)prefs.filters.pm='';['pm','assignee'].forEach(k=>{if(prefs.tf[k]===id)prefs.tf[k]=''});if(prefs.ptf.assignee===id)prefs.ptf.assignee='';savePrefs();save();render();toast('Person removed');return}
    case 'service-del':{const sv=service(id);const n=S.tasks.filter(t=>t.serviceId===id).length,np=S.people.filter(pe=>pe.disciplineId===id).length;
      if(np&&!n){toast(`“${sv.name}” is the primary discipline of ${plural(np,'person','people')}. Change them in Settings → People first.`,'err');return}
      if(n){toast(`“${sv.name}” is used by ${plural(n,'task')}. Change those tasks first.`,'err');return}
      {const vr=viewRefs('service',id);if(!await confirmBox('Delete discipline?',`“${esc(sv.name)}” isn't used by any task and will be removed.${(n2=>n2?` It is also removed from the services of ${plural(n2,'project')}.`:'')(S.projects.filter(p=>(p.serviceIds||[]).includes(id)).length)}${vr.length?` ${plural(vr.length,'saved view')} filter by it; they keep the filter and will be marked “Needs review”.`:''}`))return}
      S.services=S.services.filter(x=>x.id!==id);S.projects.forEach(p=>{if(p.serviceIds)p.serviceIds=p.serviceIds.filter(x=>x!==id)});if(prefs.tf.service===id){prefs.tf.service='';savePrefs()}save();render();toast('Discipline deleted');return}
    case 'export':exportData();return;
    case 'copy-export':{const ta=document.getElementById('exp-txt');try{await navigator.clipboard.writeText(ta.value);toast('Backup copied. Paste it into a .json file.')}catch(err){ta.focus();ta.select();toast('Text selected. Press Ctrl+C (or ⌘C) to copy.')}return}
    case 'import-paste':openModal(`<form data-form="import-paste" novalidate><div class="m-head"><div><div class="eyebrow">Backup</div><h2>Paste backup text</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div><textarea class="in code-area" name="txt" placeholder='{"app":"alphazeta-project-planner", ...}'></textarea><div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Import</button></div></form>`);return;
    case 'remove-examples':removeExamples();return;
    case 'load-examples':{const real=S.projects.filter(p=>!p.example).length;
      if(real&&!await confirmBox('Add example data to this workspace?',`This workspace already has ${plural(real,'real project')}. The examples will be added next to them, marked <span class="ex">Example</span>, and can be removed later from Settings. To try Flowlace without touching real data, create a separate workspace instead.`,'Add example data'))return;
      closeModal(true);loadExamples();return}
    case 'add-example-tasks':{const m=missingExampleTasks();S.tasks.push(...m);save();render();toast(`${plural(m.length,'example task')} added`);return}
    case 'reset-all':{if(!await confirmBox('Delete all data?','All projects, phases of projects, deliverables, tasks, people, saved views and favorites in this workspace will be deleted. The application name, logo and company details are kept. The phase catalogue, standard milestones and disciplines go back to their defaults. Export a backup first if you might need it.','Delete everything'))return;
      {const ph=defaultPhases(),keepB=S.branding,keepC=S.company;S={version:4,branding:keepB,company:keepC,views:[],favorites:[],assignments:[],capacityOverrides:[],projectTeams:DEF_TEAMS(),resMeeting:{added:[],hidden:[]},people:[],roles:DEF_ROLES(),phases:ph,services:[...defaultServices(),{id:'sv-fire',name:'Fire'}],projects:[],deliverables:[],tasks:[],projectPhases:[],defaults:{phaseIds:ph.map(p=>p.id)},workflow:{version:0,appliedAt:null,demo:false,schema:2,demoV2:false,steps:[]},workflowDraft:null}}prefs.filters={q:'',pm:'',status:'',phase:'',from:'',to:''};prefs.tf=TF0();prefs.ptf=PTF0();prefs.expanded={};prefs.drafts={};prefs.activeView={};ui.sel.clear();ui.panel=null;ui.panelStack=[];savePrefs();save();render();toast('All data deleted');return}
  }
});

function ppOpen(sel){const pp=sel.closest('.pp');sel.value=sel.dataset.prev||'';sel.hidden=true;const n=pp.querySelector('.pp-new');n.hidden=false;const i=n.querySelector('input');i.value='';i.focus()}

document.addEventListener('change',e=>{
  const el=e.target;
  if(el.classList.contains('person-select')){if(el.value==='__new'){ppOpen(el);return}el.dataset.prev=el.value}
  if(el.dataset.tsel){el.checked?ui.sel.add(el.dataset.tsel):ui.sel.delete(el.dataset.tsel);render();const c=document.querySelector(`[data-tsel="${el.dataset.tsel}"]`);if(c)c.focus();return}
  if(el.dataset.def){const id=el.dataset.def;if(el.checked){if(!S.defaults.phaseIds.includes(id))S.defaults.phaseIds.push(id)}else S.defaults.phaseIds=S.defaults.phaseIds.filter(x=>x!==id);save();render();return}
  if(el.id==='pp-add-sel'){if(!el.value)return;const pp=ensurePP(el.dataset.pid,el.value);save();render();toast(`${ppName(pp)} added. Set its dates in the table.`);return}
  if(el.id==='tsel-all'){el.dataset.ids.split(',').filter(Boolean).forEach(i=>el.checked?ui.sel.add(i):ui.sel.delete(i));render();return}
  if(el.id==='bulk-status'||el.id==='bulk-assign'){applyBulk(el.id==='bulk-status'?'status':'assignedToId',el.value);return}
  if(el.closest('.tpl-tbl')&&el.type==='checkbox'){el.closest('tr').classList.toggle('off',!el.checked);updateTplCount();return}
  if(el.id==='import-file'){const file=el.files&&el.files[0];if(!file)return;const r=new FileReader();r.onload=()=>{importText(String(r.result));el.value=''};r.onerror=()=>toast('Could not read that file.','err');r.readAsText(file);return}
  if(el.dataset.filter&&el.dataset.filter!=='q'){prefs.filters[el.dataset.filter]=el.value;savePrefs();render();return}
  if(el.dataset.tfilter&&el.dataset.tfilter!=='q'){prefs.tf[el.dataset.tfilter]=el.type==='checkbox'?el.checked:el.value;savePrefs();render();return}
  if(el.dataset.pfilter){prefs.ptf[el.dataset.pfilter]=el.type==='checkbox'?el.checked:el.value;savePrefs();render();return}
  if(el.dataset.tv){const tv=ui.view==='tasks'?prefs.tvG:prefs.tvP;tv[el.dataset.tv]=el.type==='checkbox'?el.checked:el.value;ui.colAdd=null;savePrefs();render();return}
  if(el.dataset.pref){prefs[el.dataset.pref]=el.type==='checkbox'?el.checked:el.value;savePrefs();render();return}
  if(el.name==='projectId'&&el.closest('form[data-form=tnew]')){ui.addProj=el.value;return}
  if(el.name==='deliverableId'&&el.closest('form[data-form=tnew]')){ui.qaDeliv=el.value;return}
  if(el.dataset.sf){if(el.dataset.sf==='text')return;const f=el.dataset.sf,v=el.value;setCfg(curPid(),x=>setSimple(x,f,v));return}
  if(el.dataset.cfg){const k=el.dataset.cfg,v=el.type==='checkbox'?el.checked:el.value;ui.colAdd=null;setCfg(curPid(),x=>{x[k]=v});return}
  if(el.dataset.adv){const v=el.value,g=+el.dataset.g;setCfg(curPid(),x=>{if(el.dataset.adv==='join')x.filters.join=v;else if(x.filters.groups[g])x.filters.groups[g].join=v});return}
  if(el.dataset.rule){const k=el.dataset.rule,v=el.value,gi=+el.dataset.g,ri=+el.dataset.r;setCfg(curPid(),x=>{const r=x.filters.groups[gi]&&x.filters.groups[gi].rules[ri];if(!r)return;
    if(k==='field'){r.field=v;r.op=FIELDS[v].ops[0];r.value=''}else if(k==='op'){const was=FIELDS[r.field].val;r.op=v;if(NOVAL.includes(v))r.value=''}else r.value=v});return}
  if(el.dataset.sort){const i=+el.dataset.i,v=el.value;setCfg(curPid(),x=>{if(x.sort[i])x.sort[i].field=v});return}
  if(el.dataset.col){const k=el.dataset.col,on=el.checked;setCfg(curPid(),x=>{x.columns=x.columns.filter(c=>c!==k);if(on)x.columns.push(k)});return}
  if(el.dataset.ent)commitField(el);
});
let qTimer=null;
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.type==='date'&&el.closest('.dfield')){const f=el.closest('.dfield');f.querySelector('.dtxt').textContent=el.value?fmt(el.value):'Add date';f.classList.toggle('is-empty',!el.value)}
  if(el.getAttribute('aria-invalid')==='true'&&el.id==='dq-name')clearFieldError(el);
  if(el.dataset.filter==='q'){prefs.filters.q=el.value;savePrefs();clearTimeout(qTimer);qTimer=setTimeout(render,140);return}
  if(el.dataset.sf==='text'){const v=el.value,pid=curPid();clearTimeout(qTimer);qTimer=setTimeout(()=>setCfg(pid,x=>setSimple(x,'text',v)),220);return}
  if(el.id==='proj-q'){prefs.projQ=el.value;savePrefs();clearTimeout(qTimer);qTimer=setTimeout(render,140)}
});

function commitField(el){
  const{ent,id,f}=el.dataset;let v=el.type==='checkbox'?el.checked:el.value;let undo=null,msg='';
  const bad=m=>{fieldError(el,m);return};
  if(ent==='d'){
    const d=deliv(id);if(!d)return;
    if(f==='name'){v=v.trim();if(!v)return bad('A deliverable needs a name.')}
    if(f==='start'||f==='due'){const s=f==='start'?v:d.start,du=f==='due'?v:d.due;if(s&&du&&s>du)return bad(f==='start'?`Start can’t be after the due date (${fmt(du)}).`:`Due can’t be before the start date (${fmt(s)}).`);v=v||null}
    if(f==='ownerId'||f==='milestoneId')v=v||null;
    if(f==='phaseId'&&!ppFor(d.projectId,v))return bad('Choose one of this project’s phases.');
    if(d[f]===v){clearFieldError(el);return}
    if(['start','due','status'].includes(f))undo=snapshot([d]);
    d[f]=v;
    if(f==='phaseId'&&d.milestoneId&&!phase(v).milestones.some(m=>m.id===d.milestoneId)){d.milestoneId=null;d.milestoneRev=null;msg=`${d.name} moved to ${phName(v)}. Its standard milestone belonged to another phase, so it is now an additional deliverable.`}
    if(f==='milestoneId'){const fm=findMs(v);d.milestoneRev=fm?fm.ms.updatedAt:null;if(fm&&(!d.name.trim()||/^new deliverable$/i.test(d.name)))d.name=fm.ms.name}
    if(f==='status'){const o=delivTasks(d.id).filter(taskOpen).length;msg=`${d.name}: ${DGLYPH[v]} ${v}${v==='Delivered'&&o?` · ${plural(o,'linked task')} still open`:''}`}
    else if(f==='start'||f==='due')msg=`${d.name}: ${d.due?rangeText(d):'no due date'}${outOfPhase(d)?` · outside the ${phName(d.phaseId)} dates`:''}`;
  }else if(ent==='p'){
    const p=project(id);if(!p)return;
    if(f==='name'||f==='code'){v=v.trim();if(!v)return bad(`A project needs a ${f==='code'?'code':'name'}.`);if(f==='code'){const c=codeTaken(v,id);if(c)return bad(`Code ${v} is already used by ${c.name}.`)}}
    if(f==='pmId'||f==='teamId')v=v||null;
    if(p[f]===v){clearFieldError(el);return}
    p[f]=v;
  }else if(ent==='link'){
    const p=project(id);const l=p&&p.links[+el.dataset.i];if(!l)return;l[f]=f==='url'?normUrl(v):v.trim();
  }else if(ent==='tlink'){
    const t=S.tasks.find(x=>x.id===id);const l=t&&t.links[+el.dataset.i];if(!l)return;l[f]=f==='url'?normUrl(v):v.trim();t.updatedAt=new Date().toISOString();
  }else if(ent==='t'){
    const tk=S.tasks.find(x=>x.id===id);if(!tk)return;
    if(f==='name'){v=v.trim();if(!v)return bad('A task needs a name.')}
    if(['assignedToId','due','deliverableId','phaseId','serviceId'].includes(f))v=v||null;
    if(f==='phaseId'&&v&&(tk.deliverableId||!ppFor(tk.projectId,v)))return bad(tk.deliverableId?'This task takes its phase from its deliverable.':'Choose one of this project’s phases.');
    if(tk[f]===v){clearFieldError(el);return}
    if(f==='projectId'||f==='status'||el.classList.contains('csel')){clearFieldError(el);moveTask(tk,f,v);return}
    if(f==='due')undo=snapshot([tk]);
    if(!setTaskField(tk,f,v))return bad('That deliverable belongs to another project.');
    if(f==='due')msg=`${tk.name}: ${tk.due?`due ${fmt(tk.due)}`:'no due date'}${taskLate(tk)?` · after its deliverable (${fmt(deliv(tk.deliverableId).due)})`:''}`;
    else if((f==='deliverableId')&&taskLate(tk))msg=`Saved. “${tk.name}” is due after its deliverable (${fmt(deliv(tk.deliverableId).due)}).`;
  }else if(ent==='pp'){
    const pp=pphase(id);if(!pp)return;
    if(f==='start'||f==='end'){const s=f==='start'?v:pp.start,en=f==='end'?v:pp.end;if(s&&en&&s>en)return bad(f==='start'?`Start can’t be after the end date (${fmt(en)}).`:`End can’t be before the start date (${fmt(s)}).`);v=v||null}
    if(pp[f]===v){clearFieldError(el);return}
    if(['start','end','status'].includes(f))undo=snapshot([pp]);
    pp[f]=v;
    if(f==='start'||f==='end')msg=pp.start&&pp.end?phaseMoveMsg(pp):`${ppName(pp)}: unscheduled until both dates are set`;else if(f==='status')msg=`${ppName(pp)}: ${PPGLYPH[v]} ${v}`;
  }else if(ent==='gphase'){
    const g=phase(id);if(!g)return;
    if(f==='name'){v=v.trim();if(!v)return bad('A phase needs a name.');if(S.phases.some(x=>x.id!==id&&x.name.toLowerCase()===v.toLowerCase()))return bad(`${v} already exists.`);g.name=v;msg='Phase renamed in every project'}
    else if(f==='hex'){v=v.trim();if(!/^#?[0-9a-f]{6}$/i.test(v))return bad('Use a 6-digit HEX code, for example #3A6FD8.');g.color=(v[0]==='#'?v:'#'+v).toUpperCase();msg='Colour updated in every project'}
    else if(f==='color'){g.color=v.toUpperCase();msg='Colour updated in every project'}
    else if(f==='active'){g.active=!!v;if(!g.active)S.defaults.phaseIds=S.defaults.phaseIds.filter(x=>x!==id);msg=g.active?`${g.name} is available for new projects`:`${g.name} won’t be offered for new projects. Existing projects keep it.`}
    else g[f]=v;
  }else if(ent==='ms'){
    const g=phase(el.dataset.pid),m=g&&g.milestones.find(x=>x.id===id);if(!m)return;
    if(f==='name'){v=v.trim();if(!v)return bad('A milestone needs a name.')}
    if(f==='target'){if(String(v).trim()===''){v=null}else{const n=Number(v);if(!Number.isFinite(n)||n<0||n>100)return bad('Use a number from 0 to 100, or leave it empty.');v=Math.round(n)}}
    if(m[f]===v){clearFieldError(el);return}
    m[f]=v;if(f!=='name'){m.updatedAt=new Date().toISOString();const n=S.deliverables.filter(d=>d.milestoneId===m.id).length;if(n)msg=`Definition updated. ${plural(n,'linked deliverable')} will show that the criteria changed; their dates and statuses are unchanged.`}
  }else if(ent==='cli'){
    const g=phase(el.dataset.pid),m=g&&g.milestones.find(x=>x.id===el.dataset.mid),c=m&&m.checklist.find(x=>x.id===id);if(!c)return;
    v=v.trim();if(c.text===v)return;c.text=v;m.updatedAt=new Date().toISOString();
  }else if(ent==='dcheck'){
    const d=deliv(id);if(!d)return;if(v)d.checks[el.dataset.c]=true;else delete d.checks[el.dataset.c];
  }else if(ent==='person'){
    const pe=person(id);v=v.trim().replace(/\s+/g,' ');if(!v)return bad('A name is required.');
    if(S.people.some(x=>x.id!==id&&x.name.toLowerCase()===v.toLowerCase()))return bad(`${v} is already in the list.`);
    pe.name=v;
  }else if(ent==='phase'){const ph=phase(id);if(f==='name'){v=v.trim();if(!v)return bad('A phase needs a name.')}ph[f]=v}
  else if(ent==='tpl'){const t=S.template.find(x=>x.id===id);if(f==='name'){v=v.trim();if(!v)return bad('A template item needs a name.')}t[f]=v}
  else if(ent==='service'){const sv=service(id);v=v.trim();if(!v)return bad('A discipline needs a name.');if(S.services.some(x=>x.id!==id&&x.name.toLowerCase()===v.toLowerCase()))return bad(`${v} is already in the list.`);sv.name=v}
  else return;
  clearFieldError(el);save();render();if(msg)toast(msg,'',undo);
}

document.addEventListener('submit',async e=>{
  e.preventDefault();const form=e.target,kind=form.dataset.form,F=form.elements;
  if(kind==='new-project'){
    const name=F.name.value.trim(),code=F.code.value.trim();let bad=false;setErr(form,'name','');setErr(form,'code','');
    if(!code){setErr(form,'code','Enter a project code or number.');bad=true}else if(codeTaken(code)){setErr(form,'code',`Already used by ${codeTaken(code).name}.`);bad=true}
    if(!name){setErr(form,'name','Enter a project name.');bad=true}
    if(bad)return;
    const pmId=F.pmId.value&&F.pmId.value!=='__new'?F.pmId.value:null;
    const p={id:uid('p'),name,code,client:F.client.value.trim(),pmId,status:F.status.value,teamId:F.teamId&&F.teamId.value||null,serviceIds:svcFormVal(form),description:'',notes:'',links:[],archived:false,example:false,createdAt:new Date().toISOString()};
    p.seq=nextProjSeq();S.projects.push(p);S.defaults.phaseIds.forEach(id=>{if(phase(id)&&phase(id).active)ensurePP(p.id,id)});p.wfScope={};p.wfDecide={};
    save();closeModal(true);go('p-'+p.id,{tab:'phases'});toast(`${code} created with ${plural(ppOf(p.id).length,'phase')}. Set their dates when you know them.`);
  }else if(kind==='tnew'||kind==='tcol'){
    const name=F.name.value.trim();if(!name){fieldError(F.name,'Type a task name first.');F.name.focus();return}
    let pid=form.dataset.pid||(F.projectId?F.projectId.value:'')||'';const o={name};
    if(kind==='tcol'){const fd=form.dataset.field,val=form.dataset.val;
      if(fd==='projectId')pid=val;else if(fd==='status')o.status=val;else if(fd==='assignedToId')o.assignedToId=val||null;
      else if(fd==='deliverableId'){if(val){const dv=deliv(val);if(!dv){toast('That deliverable no longer exists.','err');return}pid=dv.projectId;o.deliverableId=val}}
      else if(fd==='phaseId'&&val){if(pid&&!ppFor(pid,val)){toast(`${project(pid)?.code||'That project'} doesn’t use ${phName(val)}. Choose another project, or add the phase to it first.`,'err');return}o.phaseId=val}}
    if(!pid||!project(pid)){toast('Choose a project for the task.','err');return}
    const did=kind==='tnew'&&F.deliverableId?F.deliverableId.value||null:(o.deliverableId||null),d=did?deliv(did):null;
    const fixed=new Set(Object.keys(o).filter(k=>k!=='name'));if(did&&kind==='tnew')fixed.add('deliverableId');
    if(!('assignedToId' in o))o.assignedToId=d?ownerId(d):project(pid).pmId;
    const base={id:'_new',projectId:pid,deliverableId:did,status:'To Do',priority:'Normal',source:'Planned',serviceId:null,phaseId:null,due:null,...o};
    const vcfg=ctxOf(curPid()).cfg,fit=fitsCfg(base,vcfg)?null:viewDefaults(base,fixed,vcfg);let adj='';
    if(fit){const ch=[];if(fit.status!==base.status)ch.push(fit.status);if(fit.assignedToId!==base.assignedToId)ch.push(fit.assignedToId?'assigned to '+pname(fit.assignedToId):'unassigned');
      if(fit.priority!==base.priority)ch.push(fit.priority+' priority');if(fit.serviceId!==base.serviceId&&fit.serviceId)ch.push(service(fit.serviceId).name);if(fit.source!==base.source)ch.push(fit.source);
      if(fit.deliverableId!==base.deliverableId)ch.push(fit.deliverableId?deliv(fit.deliverableId).name:'general task');if(fit.phaseId!==base.phaseId&&fit.phaseId)ch.push(phName(fit.phaseId));if(fit.due!==base.due&&fit.due)ch.push('due '+fmt(fit.due));
      ['status','assignedToId','priority','serviceId','source','deliverableId','phaseId','due'].forEach(k=>o[k]=fit[k]);adj=ch.length?` · ${ch.join(', ')} to match this view`:''}
    const t=newTask({projectId:pid,deliverableId:o.deliverableId!==undefined?o.deliverableId:did,...o});if(t.deliverableId)t.phaseId=null;S.tasks.push(t);ui.addProj=form.dataset.pid?ui.addProj:pid;if(kind==='tnew')ui.qaDeliv=did||'';
    save();ui.focusAfter=kind==='tcol'?'badd-name':'tnew-name';render();
    toast(`Task added${ui.visible.includes(t.id)?adj:' (hidden by this view’s filters)'}`,'',()=>{S.tasks=S.tasks.filter(x=>x.id!==t.id);save();render()});
  }else if(kind==='tpl-apply'){
    const pid=form.dataset.pid,err=form.querySelector('#tpl-err');const add=[];let problem='';
    for(let k=0;F['use-'+k];k++){if(!F['use-'+k].checked)continue;const m=findMs(F['ms-'+k].value);if(!m)continue;
      const name=F['name-'+k].value.trim()||m.ms.name,s=F['s-'+k].value||null,du=F['e-'+k].value||null;
      if(s&&du&&s>du&&!problem)problem=`“${name}”: start date is after the due date.`;
      add.push({id:uid('d'),projectId:pid,name,phaseId:F['ph-'+k].value,milestoneId:m.ms.id,milestoneRev:m.ms.updatedAt,checks:{},start:s,due:du,ownerId:null,status:'Planned',notes:'',seq:nextSeq()})}
    if(problem){err.textContent=problem;err.hidden=false;return}
    if(!add.length){err.textContent='Select at least one milestone.';err.hidden=false;return}
    add.forEach(d=>ensurePP(pid,d.phaseId));S.deliverables.push(...add);save();closeModal(true);render();const un=add.filter(d=>!d.due).length;toast(`${plural(add.length,'deliverable')} added${un?` · ${un} without a due date`:''}`);
  }else if(kind==='dup-project'){
    const src=project(form.dataset.id);const name=F.name.value.trim(),code=F.code.value.trim();let bad=false;setErr(form,'name','');setErr(form,'code','');
    if(!code){setErr(form,'code','Enter a code for the new project.');bad=true}else if(codeTaken(code)){setErr(form,'code',`Already used by ${codeTaken(code).name}.`);bad=true}
    if(!name){setErr(form,'name','Enter a name.');bad=true}
    if(bad)return;
    const kd=F.copyDates.checked,ks=F.copyStatus.checked;
    const p={...src,id:uid('p'),name,code,client:F.client.value.trim(),status:'Not started',archived:false,example:false,serviceIds:F.serviceIds?svcFormVal(form):[...(src.serviceIds||[])],links:src.links.map(l=>({...l})),createdAt:new Date().toISOString()};
    p.seq=nextProjSeq();S.projects.push(p);const dmap={};
    ppOf(src.id).forEach(pp=>S.projectPhases.push({...pp,id:uid('pp'),projectId:p.id,start:kd?pp.start:null,end:kd?pp.end:null,status:pp.status==='Not applicable'?'Not applicable':(ks?pp.status:'Not started')}));
    if(F.copyD.checked)delivsOf(src.id).forEach(d=>{const nid=uid('d');dmap[d.id]=nid;S.deliverables.push({...d,id:nid,projectId:p.id,start:kd?d.start:null,due:kd?d.due:null,status:ks?d.status:'Planned',checks:{},seq:nextSeq()})});
    if(F.copyTasks&&F.copyTasks.checked)tasksOf(src.id).forEach(t=>{const nd=t.deliverableId?dmap[t.deliverableId]||null:null;S.tasks.push(newTask({projectId:p.id,deliverableId:nd,name:t.name,assignedToId:t.assignedToId,priority:t.priority,phaseId:nd?null:taskPhaseId(t),serviceId:t.serviceId,source:t.source,notes:t.notes,links:t.links.map(l=>({...l}))}))});
    S.tasks.filter(t=>t.projectId===p.id&&t.phaseId).forEach(t=>ensurePP(p.id,t.phaseId));
    wfAfterDup(p,src,!!(F.copyTasks&&F.copyTasks.checked));ui.panel=null;ui.panelStack=[];save();closeModal(true);go('p-'+p.id);toast(`${code} created from ${src.code}`);
  }else if(kind==='view-name'){
    const mode=form.dataset.mode,pid=form.dataset.pid||null,vid=form.dataset.id||null,name=F.name.value.trim().replace(/\s+/g,' ');setErr(form,'name','');
    if(!name){setErr(form,'name','Enter a name for the view.');F.name.focus();return}
    const clash=viewsFor(pid).find(v=>v.id!==(mode==='rename'?vid:null)&&v.name.toLowerCase()===name.toLowerCase());
    if(clash||name.toLowerCase()==='all tasks'){setErr(form,'name',`“${name}” is already used ${pid?'in this project':'in Tasks'}. Choose another name.`);F.name.focus();return}
    const now=new Date().toISOString();
    if(mode==='rename'){const v=viewById(vid);if(!v)return;v.name=name;v.updatedAt=now;save();closeModal(true);render();toast(`View renamed to “${name}”${S.favorites.some(f=>f.viewId===vid)?' · Favorites updated':''}`);return}
    const c=ctxOf(pid);let cfg;
    if(mode==='dup'){const v=viewById(vid);if(!v)return;cfg=cfgOf(v)}
    else if(mode==='new'&&F.start&&F.start.value==='blank')cfg=defaultCfg(pid);
    else cfg=clone(c.cfg);
    if(F.layout)cfg.layout=F.layout.value;
    const v={id:uid('v'),name,projectId:pid,...normCfg(cfg,pid),createdAt:now,updatedAt:now};
    S.views.push(v);
    if(mode==='saveas')delete prefs.drafts[c.key]; // the view it started from stays exactly as saved
    {const src=(mode==='dup'?vid:c.key)+'|'+v.tgroup,tc=prefs.tgCol||{};if(tc[src])prefs.tgCol={...tc,[v.id+'|'+v.tgroup]:tc[src].slice()}}  // collapsed table groups go with the new view
    prefs.activeView[scopeKeyOf(pid)]=v.id;ui.cfgOpen=null;ui.colAdd=null;savePrefs();save();closeModal(true);render();
    toast(mode==='dup'?`“${name}” created as a copy`:`View “${name}” saved${mode==='saveas'&&c.view?` · “${c.view.name}” is unchanged`:''}`);
    const b=document.querySelector(`.vtab[data-id="${v.id}"]`);b&&b.focus();
  }else if(kind==='rs-paste'){applyPaste(!!(F.clearBlanks&&F.clearBlanks.checked))
  }else if(kind==='rs-copy'){applyCopy(form)
  }else if(kind==='team-add'){const v=F.name.value.trim();if(!v){F.name.focus();return}if(S.projectTeams.some(x=>x.name.toLowerCase()===v.toLowerCase())){toast(`${v} is already in the list.`,'err');return}S.projectTeams.push({id:uid('tm'),name:v.slice(0,60)});save();ui.focusAfter='tm-new';render();toast(`Project team “${v}” added`)
  }else if(kind==='import-paste'){const t=F.txt.value.trim();if(!t){toast('Paste the backup text first.','err');return}await importText(t)}
  else if(kind==='phase-add'){const v=F.name.value.trim();if(!v){F.name.focus();return}if(S.phases.some(x=>x.name.toLowerCase()===v.toLowerCase())){toast(`${v} already exists.`,'err');return}const g={id:uid('ph'),name:v,color:COLORS[S.phases.length%COLORS.length],description:'',completion:'',active:true,milestones:[]};S.phases.push(g);ui.phOpen.add(g.id);save();ui.focusAfter='ph-new';render();toast(`Phase “${v}” added to the catalogue`)}
  else if(kind==='person-add'){const v=F.name.value.trim().replace(/\s+/g,' ');if(!v){F.name.focus();return}if(S.people.some(x=>x.name.toLowerCase()===v.toLowerCase())){toast(`${v} is already in the list.`,'err');return}S.people.push({id:uid('pe'),name:v,disciplineId:null,capacity:null,active:true,roleIds:[]});save();ui.focusAfter='pe-new';render();toast(`${v} added`)}
  else if(kind==='service-add'){const v=F.name.value.trim();if(!v){F.name.focus();return}if(S.services.some(x=>x.name.toLowerCase()===v.toLowerCase())){toast(`${v} is already in the list.`,'err');return}S.services.push({id:uid('sv'),name:v});save();ui.focusAfter='sv-new';render();toast(`Discipline “${v}” added`)}
});

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    hideTip();
    if(ui.legendOpen){e.preventDefault();setLegend(false);const b=document.getElementById('legend-btn');b&&b.focus();return}
    if(closeCtx(true))return;
    if(ui.cfgOpen&&e.target.closest&&e.target.closest('.cfgbox')){ui.cfgOpen=null;render();return}
    if(e.target.closest&&e.target.closest('.adv')&&ui.advOpen){const c=ctxOf(curPid());if(ui.advOpen[c.key]){delete ui.advOpen[c.key];render();const b=document.querySelector('[data-act=adv-edit]');b&&b.focus();return}}
    const ppn=e.target.closest&&e.target.closest('.pp-new');if(ppn){e.preventDefault();ppClose(ppn.closest('.pp'));return}
    const openMenu=document.querySelector('.menu:not([hidden])');if(openMenu){hideMenus();const b=openMenu.previousElementSibling;b&&b.focus();return}
    if(modalRoot.innerHTML){closeModal();return}
    if(drag){endDrag(true);return}
    if(ui.colAdd){ui.colAdd=null;render();return}
    if(ui.panel){e.preventDefault();closePanel();return}
    return;
  }
  if(e.key==='Enter'&&e.target.id==='dq-name'){e.preventDefault();addFromDeliv(e.target.dataset.did);return}
  if(e.key==='Enter'&&e.target.closest&&e.target.closest('.pp-new')){e.preventDefault();ppAdd(e.target.closest('.pp'));return}
  const card=e.target.classList&&e.target.classList.contains('card')?e.target:null;
  if(card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openPanel('task',card.dataset.tid);return}
  const it=e.target.closest&&e.target.closest('[data-kind]');
  if(it&&it.dataset.kind==='phase'){const pp=pphase(it.dataset.ppid);if(!pp)return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();openPanel('pphase',pp.id);return}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const k=(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?7:1);const undo=snapshot([pp]);
      pp.start=dn2iso(iso2dn(pp.start)+k);pp.end=dn2iso(iso2dn(pp.end)+k);save();render();const n=document.getElementById(it.id);if(n){n.focus({preventScroll:true});showTip(n)}
      toast(phaseMoveMsg(pp),'',undo)}
    return}
  if(it){const d=deliv(it.dataset.did);if(!d)return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();openPanel('deliv',d.id);return}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const k=(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?7:1);const undo=snapshot([d]);
      let s=d.start?iso2dn(d.start):null,en=iso2dn(d.due)+k,clamped=false;if(s!=null&&en<s){en=s;clamped=true}
      d.due=dn2iso(en);save();render();const n=document.getElementById(it.id);if(n){n.focus({preventScroll:true});showTip(n)}
      toast(clamped?`Due date can’t go before the start date (${fmt(d.start)}). Change the start date in the deliverable first.`:`${d.name}: due ${fmt(d.due)}${outOfPhase(d)?` · outside the ${phName(d.phaseId)} dates`:''}`,'',undo);return}}
  if(modalRoot.innerHTML&&e.key==='Tab'){const m=modalRoot.querySelector('.modal');const f=[...m.querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&document.activeElement===f[f.length-1]){e.preventDefault();f[0].focus()}}
});
function phaseMoveMsg(pp){const out=ppDelivs(pp).filter(outOfPhase).length;return `${ppName(pp)}: ${fmt(pp.start)} – ${fmt(pp.end)}${out?` · ${plural(out,'deliverable')} now outside these dates (not moved)`:''}`}

/* tooltip events: shown only for elements in the current view, hidden on every exit path */
document.addEventListener('pointerover',e=>{if(drag)return;const it=e.target.closest&&e.target.closest('[data-kind]');if(it)showTip(it)});
document.addEventListener('pointerout',e=>{if(drag)return;const it=e.target.closest&&e.target.closest('[data-kind]');if(it&&!it.contains(e.relatedTarget))hideTip()});
document.addEventListener('focusin',e=>{const it=e.target.closest&&e.target.closest('[data-kind]');if(it&&it.matches(':focus-visible'))showTip(it);else if(!it&&tipOwner&&!drag)hideTip()});
document.addEventListener('focusout',e=>{if(e.target.closest&&e.target.closest('[data-kind]'))hideTip()});
document.addEventListener('scroll',()=>{if(!drag)hideTip()},true);
document.addEventListener('visibilitychange',hideTip);
window.addEventListener('blur',hideTip);

/* drag on the timeline: deliverable diamonds (due date) and phase bars (move / resize) */
let drag=null;
document.addEventListener('pointerdown',e=>{
  const it=e.target.closest('[data-kind]');if(!it||e.button!==0)return;
  const tl=it.closest('.tl'),track=it.closest('.tl-track');if(!tl||!track)return;
  const days=+tl.dataset.days,base={it,x0:e.clientX,ppd:track.clientWidth/days,ws:+tl.dataset.ws,days,moved:false,clamped:false};
  if(it.dataset.kind==='phase'){const pp=pphase(it.dataset.ppid);if(!pp||!ppScheduled(pp))return;
    drag={...base,pp,mode:e.target.classList.contains('hl')?'start':e.target.classList.contains('hr')?'end':'move',s0:iso2dn(pp.start),e0:iso2dn(pp.end)}}
  else{const d=deliv(it.dataset.did);if(!d||!d.due)return;drag={...base,d,mode:'due',s0:d.start?iso2dn(d.start):null,e0:iso2dn(d.due)}}
  drag.ns=drag.s0;drag.ne=drag.e0;try{it.setPointerCapture(e.pointerId)}catch(err){}e.preventDefault();hideTip();
});
document.addEventListener('pointermove',e=>{
  if(!drag)return;const dx=e.clientX-drag.x0;if(!drag.moved&&Math.abs(dx)<4)return;
  drag.moved=true;drag.it.classList.add('dragging');const k=Math.round(dx/drag.ppd);let s=drag.s0,en=drag.e0;drag.clamped=false;
  if(drag.mode==='due'){en=drag.e0+k;if(s!=null&&en<s){en=s;drag.clamped=true}}
  else if(drag.mode==='move'){s+=k;en+=k}else if(drag.mode==='start'){s=Math.min(drag.s0+k,drag.e0)}else{en=Math.max(drag.e0+k,drag.s0)}
  drag.ns=s;drag.ne=en;const w={s:drag.ws,days:drag.days};
  if(drag.mode==='due')drag.it.style.left=(pctOf(en,w)+50/drag.days)+'%';
  else{const a=Math.max(s,w.s),b=Math.min(en,w.s+w.days-1);drag.it.style.left=pctOf(a,w)+'%';drag.it.style.width=(Math.max(0,b-a+1)/drag.days*100)+'%'}
  showTip(drag.it,drag.mode==='due'?undefined:s,en);
});
function endDrag(cancel){
  const dr=drag;drag=null;if(!dr)return;dr.it.classList.remove('dragging');hideTip();
  if(cancel){render();return}
  if(dr.pp){
    if(!dr.moved){openPanel('pphase',dr.pp.id);return}
    if(dr.ns===dr.s0&&dr.ne===dr.e0){render();return}
    const undo=snapshot([dr.pp]);dr.pp.start=dn2iso(dr.ns);dr.pp.end=dn2iso(dr.ne);save();render();toast(phaseMoveMsg(dr.pp),'',undo);return;
  }
  if(!dr.moved){openPanel('deliv',dr.d.id);return}
  if(dr.ns===dr.s0&&dr.ne===dr.e0){render();if(dr.clamped)toast(`Due date can’t go before the start date (${fmt(dr.d.start)}). Change the start date in the deliverable first.`,'err');return}
  const undo=snapshot([dr.d]);dr.d.due=dn2iso(dr.ne);save();render();
  toast(`${dr.d.name}: due ${fmt(dr.d.due)}${dr.clamped?' (kept on or after its start date)':''}${outOfPhase(dr.d)?` · outside the ${phName(dr.d.phaseId)} dates`:''}`,'',undo);
}
document.addEventListener('pointerup',()=>endDrag(false));
document.addEventListener('pointercancel',()=>endDrag(true));

/* board drag and drop */
let dragTask=null;
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('.card');if(!c)return;dragTask=c.dataset.tid;c.classList.add('dragging');try{e.dataTransfer.setData('text/plain',dragTask);e.dataTransfer.effectAllowed='move'}catch(err){}});
document.addEventListener('dragend',e=>{const c=e.target.closest&&e.target.closest('.card');if(c)c.classList.remove('dragging');document.querySelectorAll('.bcol.drop').forEach(x=>x.classList.remove('drop'));dragTask=null});
document.addEventListener('dragover',e=>{const col=e.target.closest&&e.target.closest('.bcol');if(!col||!dragTask)return;e.preventDefault();document.querySelectorAll('.bcol.drop').forEach(x=>{if(x!==col)x.classList.remove('drop')});col.classList.add('drop')});
document.addEventListener('drop',e=>{const col=e.target.closest&&e.target.closest('.bcol');if(!col||!dragTask)return;e.preventDefault();col.classList.remove('drop');const t=S.tasks.find(x=>x.id===dragTask);dragTask=null;if(t)moveTask(t,col.dataset.gfield,col.dataset.gval)});

let rsT=null;window.addEventListener('resize',()=>{clearTimeout(rsT);rsT=setTimeout(()=>{if(['overview','project'].includes(ui.view))render()},180)});

/* ===== web/w01-sync.js ===== */
/* ---------- web: persistence by record (versions, conflicts, live updates) ----------
   Copied from Flowlace desktop (d01-sync.js) and adapted to the PHP server: the server database is the only source of
   truth; nothing is kept in browser storage except, as a safety net, changes the server has not confirmed yet. The application keeps working on the in-memory state S exactly as before;
   save() no longer writes the whole state. Instead it compares S with the last version confirmed by the workspace
   and sends only the records that changed, each with the version it started from:
     put  = a record created or changed      del = a record removed      move = a record's order changed
   The workspace applies one batch in one transaction. A record changed meanwhile by someone else comes back as a
   conflict and the local change is kept for review. Committed changes made by others arrive as live updates and are
   merged into S in place, without closing panels, resetting filters or interrupting a form being edited.
   View settings, filters, column widths, saved views and Favorites are personal (saved per user, never shared). */
const MS = window.FlowlaceShared, API = window.flowlace;
const SY = {
  base: new Map(),      // "coll␁id" -> { v: version, j: canonical JSON (null = deleted), pos }
  seq: 0, epoch: null,
  inflight: null,       // the batch being saved: { opId, ops, sent: Map(key -> json) }
  timer: null, dirty: false,
  state: 'saved',       // saved | saving | offline | failed | conflict | auth | maintenance
  conn: { state: 'local' },
  error: null, conflicts: null, rejected: null,
  ws: null, user: null, isAdmin: false, mode: 'web', info: null, access: null, perms: null, company: null, team: [],   // access/perms: Sets (null = all)
  pendingRender: false, lastRemote: null, started: false
};
const SKEY = (c, id) => c + '\u0001' + id;
const emptyStd = () => ({ version: 0, appliedAt: null, demo: false, schema: 2, demoV2: false, steps: [] });

/* ----- loading ----- */
function snapshotToData(snap) {
  const d = { version: snap.dataVersion || MS.DATA_VERSION };
  MS.COLLECTIONS.forEach(c => { d[c] = []; });
  for (const r of snap.records) {
    if (MS.isColl(r.coll)) d[r.coll].push(r.data);
    else if (MS.isSingleton(r.coll)) d[r.coll] = r.data;
  }
  return d;
}
function applyPersonalPrefs(p) {
  if (!p || typeof p !== 'object') return;
  try {
    prefs = { ...prefs, ...p, filters: { ...prefs.filters, ...(p.filters || {}) }, sort: { ...prefs.sort, ...(p.sort || {}) }, tf: { ...TF0(), ...(p.tf || {}) }, ptf: { ...PTF0(), ...(p.ptf || {}) }, tvG: { ...prefs.tvG, ...(p.tvG || {}) }, tvP: { ...prefs.tvP, ...(p.tvP || {}) }, expanded: { ...(p.expanded || {}) }, activeView: { ...(p.activeView && typeof p.activeView === 'object' ? p.activeView : {}) }, drafts: { ...(p.drafts && typeof p.drafts === 'object' ? p.drafts : {}) }, resF: { ...prefs.resF, ...(p.resF || {}) }, resCollapsed: { ...(p.resCollapsed || {}) } };
    if (prefs.sortV !== 2) { prefs.sort = { k: '', dir: 1 }; prefs.sortV = 2; }
    if (!RANGES[prefs.range]) prefs.range = '3w';
    if (!['timeline', 'table', 'calendar'].includes(prefs.ovMode)) prefs.ovMode = 'timeline';
  } catch (e) { /* keep defaults */ }
}
/* Builds S from the workspace. A new, empty workspace starts with the standard configuration (phases, disciplines,
   defaults) and an empty workflow standard — never with example projects: those load only from Settings. */
function loadFromSnapshot(snap, personal) {
  const d = snapshotToData(snap);
  const empty = !snap.records.length;
  if (empty) { d.workflow = emptyStd(); d.workflowDraft = null; }
  d.views = Array.isArray(personal && personal.views) ? personal.views : [];
  d.favorites = Array.isArray(personal && personal.favorites) ? personal.favorites : [];
  S = normalize(d);
  if (!S.workflow) S.workflow = emptyStd();
  applyPersonalPrefs(personal && personal.prefs);
  rebase(snap);
  SY.seq = snap.seq || 0; SY.epoch = snap.epoch; SY.started = true;
  return empty;
}
/* What the workspace has confirmed: versions from the snapshot, content as normalised here. Records the
   normalisation added are not in the workspace yet and are saved with the next change. */
function rebase(snap) {
  SY.base.clear();
  const meta = new Map(snap.records.map(r => [SKEY(r.coll, r.id), r]));
  MS.COLLECTIONS.forEach(c => (S[c] || []).forEach(it => { const r = it && meta.get(SKEY(c, it.id)); if (r) SY.base.set(SKEY(c, it.id), { v: r.v, j: MS.canon(it), pos: r.pos }); }));
  MS.SINGLETONS.forEach(c => { const r = meta.get(SKEY(c, MS.SINGLETON_ID)); if (r) SY.base.set(SKEY(c, MS.SINGLETON_ID), { v: r.v, j: MS.canon(S[c] === undefined ? null : S[c]) }); });
}

/* ----- what changed ----- */
function buildOps() {
  const ops = [], sent = new Map(), seen = new Set();
  for (const c of MS.COLLECTIONS) {
    const list = Array.isArray(S[c]) ? S[c] : [], ids = [], putAt = new Map();
    for (const it of list) {
      if (!it || typeof it !== 'object' || typeof it.id !== 'string' || !MS.ID_RE.test(it.id)) continue;
      const k = SKEY(c, it.id); if (seen.has(k)) continue; seen.add(k); ids.push(it.id);
      const j = MS.canon(it), b = SY.base.get(k);
      if (!b || b.j === null || b.j !== j) { putAt.set(it.id, ops.length); ops.push({ type: 'put', coll: c, id: it.id, base: b ? b.v : 0, data: it }); sent.set(k, j); }
    }
    positions(c, ids, ops, putAt);
  }
  for (const c of MS.SINGLETONS) {
    const k = SKEY(c, MS.SINGLETON_ID), v = S[c] === undefined ? null : S[c], j = MS.canon(v), b = SY.base.get(k);
    if (!b ? v !== null : b.j !== j) { ops.push({ type: 'put', coll: c, id: MS.SINGLETON_ID, base: b ? b.v : 0, data: v }); sent.set(k, j); }
  }
  for (const [k, b] of SY.base) {
    if (b.j === null || seen.has(k)) continue;
    const [c, id] = k.split('\u0001');
    if (!MS.isColl(c)) continue;
    ops.push({ type: 'del', coll: c, id, base: b.v }); sent.set(k, null);
  }
  return { ops, sent };
}
/* Keeps the order of a list with as few position changes as possible (longest run already in order stays). */
function positions(c, ids, ops, putAt) {
  const n = ids.length; if (!n) return;
  const pos = ids.map(id => { const b = SY.base.get(SKEY(c, id)); return b && b.j !== null && typeof b.pos === 'number' ? b.pos : null; });
  const idx = []; for (let i = 0; i < n; i++) if (pos[i] !== null) idx.push(i);
  // longest strictly increasing subsequence of pos over idx
  const tails = [], prev = new Array(idx.length).fill(-1), tailIdx = [];
  idx.forEach((ii, k) => {
    let lo = 0, hi = tails.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (tails[m] < pos[ii]) lo = m + 1; else hi = m; }
    tails[lo] = pos[ii]; tailIdx[lo] = k; prev[k] = lo > 0 ? tailIdx[lo - 1] : -1;
  });
  const keep = new Set(); let k = tails.length ? tailIdx[tails.length - 1] : -1;
  while (k >= 0) { keep.add(idx[k]); k = prev[k]; }
  const np = pos.slice();
  let i = 0;
  while (i < n) {
    if (keep.has(i)) { i++; continue; }
    let j = i; while (j < n && !keep.has(j)) j++;
    const lo = i > 0 ? np[i - 1] : null, hi = j < n ? np[j] : null, cnt = j - i;
    for (let t = 0; t < cnt; t++) np[i + t] = lo === null && hi === null ? (t + 1) * 1024 : lo === null ? hi - (cnt - t) * 1024 : hi === null ? lo + (t + 1) * 1024 : lo + (hi - lo) * (t + 1) / (cnt + 1);
    i = j;
  }
  let ok = true; for (let t = 1; t < n; t++) if (!(np[t] - np[t - 1] > 1e-7)) { ok = false; break; }
  if (!ok) for (let t = 0; t < n; t++) np[t] = (t + 1) * 1024;      // renumber when the gaps get too small
  for (let t = 0; t < n; t++) {
    if (np[t] === pos[t]) continue;
    const at = putAt.get(ids[t]);
    if (at !== undefined) ops[at].pos = np[t];
    else if (pos[t] !== null) ops.push({ type: 'move', coll: c, id: ids[t], pos: np[t] });
  }
}

/* ----- saving ----- */
function save() { SY.dirty = true; schedulePersonal(); if (!SY.timer) SY.timer = setTimeout(flush, 150); setSaveInd(); }
let bannerTimer = null;
const bannerSoon = () => { clearTimeout(bannerTimer); bannerTimer = setTimeout(updateBanner, 250); };
function savePrefs() { schedulePersonal(); }
const canWrite = () => !SY.inflight && !['offline', 'auth', 'maintenance', 'conflict'].includes(SY.state) && !SY.conflicts && !SY.rejected && SY.started;
function newOpId() { const a = new Uint8Array(12); crypto.getRandomValues(a); return 'op' + Date.now().toString(36) + Array.from(a, x => x.toString(16).padStart(2, '0')).join(''); }

async function flush() {
  SY.timer = null;
  if (!canWrite()) { setSaveInd(); bannerSoon(); if (SY.started && SY.state !== 'saving') savePendingFile(); return; }
  SY.dirty = false;
  let { ops, sent } = buildOps();
  if (!canAll()) {
    // what this role may not change is not sent: the confirmed version is put back at once (the server would refuse it)
    const denied = ops.filter(o => webDenied(o));
    if (denied.length) {
      // records that exist only because this version adds defaults (e.g. the roles catalogue) wait for the Master
      const fresh = denied.filter(o => MS.isAdminOnly(o.coll) && !SY.base.has(SKEY(o.coll, o.id)) && o.type !== 'del');
      const bad = denied.filter(o => !fresh.includes(o));
      bad.filter(o => o.type !== 'move').forEach(o => revertKey(SKEY(o.coll, o.id)));
      if (bad.some(o => o.type === 'move')) MS.COLLECTIONS.forEach(resort);
      ops = ops.filter(o => !denied.includes(o)); denied.forEach(o => sent.delete(SKEY(o.coll, o.id)));
      if (bad.some(o => o.coll !== 'workflowDraft')) toast(deniedText(bad), 'err');
      if (bad.length) ui.wsNeedsRender = true;
    }
  }
  if (!ops.length) { setState(SY.state === 'saving' ? 'saved' : SY.state === 'failed' ? 'saved' : SY.state); savePendingFile(); if (ui.wsNeedsRender) { ui.wsNeedsRender = false; render(); } return; }
  SY.inflight = { opId: newOpId(), ops, sent };
  await sendInflight();
}

/* ----- what this person may change in this company: the same rules as server/src/Perm.php -----
   (permissions.json is built into shared.js as FLW_PERMS). The server enforces them on every request; this copy only
   avoids sending changes that would be refused, and puts them back at once with an explanation. */
const PERMS = window.FLW_PERMS || { groups: [], rules: {} };
const PERM_LABEL = Object.fromEntries(PERMS.groups.flatMap(g => g.perms.map(p => [p.key, p.label])));
const canAll = () => SY.perms === null;                                        // Company Owner / Platform Owner
const can = k => SY.perms === null || !!(SY.perms && SY.perms.has(k));
const isMaster = canAll;                                                       // (older name, kept for the copied modules)
const canProj = pid => SY.access === null || !!(SY.access && SY.access.has(pid));
function baseData(k) { const b = SY.base.get(k); return b && b.j !== null ? JSON.parse(b.j) : null; }
function permRequired(coll, type, cur, next) {
  const r = PERMS.rules[coll], one = v => Array.isArray(v) ? v : [v];
  if (!r) return [['__never__']];
  if (r.all) return [one(r.all)];
  if (type === 'move') return [one(r.move || r.other)];
  if (type === 'del') return [one(r.delete || r.other)];
  if (!cur && r.create) return [one(r.create)];
  const out = new Map(), a = cur || {}, b = next || {}, neutral = r.neutral || [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (neutral.includes(k) || MS.canon(a[k]) === MS.canon(b[k])) continue;
    const p = one((r.fields || {})[k] || r.other); out.set(p.join('|'), p);
  }
  return [...out.values()];
}
/* null when allowed; otherwise {why, perms} */
function webDenied(o) {
  if (canAll()) return null;
  const cur = baseData(SKEY(o.coll, o.id));
  const projRec = o.coll === 'projects' || MS.PROJECT_CHILDREN.includes(o.coll);
  if (projRec) {
    const curPid = cur ? (o.coll === 'projects' ? o.id : cur.projectId) : null;
    if (cur && curPid && !canProj(curPid)) return { why: 'project' };
    if (o.type === 'put' && !(o.coll === 'projects' && !cur)) {
      const pid = o.coll === 'projects' ? o.id : o.data && o.data.projectId;
      if (!pid || !canProj(pid)) return { why: 'project' };
    }
  }
  for (const any of permRequired(o.coll, o.type, cur, o.type === 'put' ? o.data : null)) if (!any.some(can)) return { why: 'perm', perms: any };
  if (o.coll === 'projects' && o.type === 'put' && cur && !can('projects.edit')) delete o.pos;
  return null;
}
function deniedText(bad) {
  const d = bad.map(o => webDenied(o)).filter(Boolean);
  if (d.some(x => x.why === 'project')) return 'That item belongs to a project you don’t have access to. The change was not saved.';
  const p = d.find(x => x.perms);
  return `Your role doesn’t allow this${p ? ` (${p.perms.map(k => PERM_LABEL[k] || k).join(' or ')})` : ''}. The change was not saved.`;
}
/* After loading: whatever this version of the app adds or tidies up in records this person may not change is taken
   as it is (not sent, not reported); someone allowed to change it stores it with their next save. */
function memberAdoptLocal() {
  if (canAll()) return;
  for (const o of buildOps().ops) {
    if (!webDenied(o)) continue;
    const k = SKEY(o.coll, o.id), b = SY.base.get(k);
    if (o.type === 'put') SY.base.set(k, { v: b ? b.v : 0, j: MS.canon(o.data), pos: b ? b.pos : undefined });
    else if (o.type === 'del' && b) SY.base.set(k, { v: b.v, j: null });
    else if (o.type === 'move' && b) b.pos = o.pos;
  }
}

async function sendInflight() {
  const f = SY.inflight; if (!f) return;
  setState('saving');
  let r;
  try { r = await API.data.commit({ opId: f.opId, ops: f.ops }); } catch (e) { r = { ok: false, kind: 'error', message: String(e && e.message || e) }; }
  if (SY.inflight !== f) return;
  if (r.ok) {
    applyAck(f, r); SY.inflight = null; lastSaved = new Date(); storageOK = true; SY.error = null;
    setState('saved');
    if (SY.dirty) flush(); else savePendingFile();
    return;
  }
  if (r.kind === 'offline' || r.kind === 'unavailable' || r.kind === 'maintenance') {
    setState(r.kind === 'maintenance' ? 'maintenance' : 'offline', r.message); savePendingFile();   // the same batch (same id) is sent again when the connection returns
    if (r.kind !== 'offline') setTimeout(() => { if (SY.inflight === f && SY.state !== 'saved') sendInflight(); }, 5000);
    return;
  }
  if (r.kind === 'auth') { setState('auth', r.message); savePendingFile(); askSignIn(); return; }
  SY.inflight = null;
  if (r.kind === 'conflict') { SY.conflicts = r.conflicts || []; setState('conflict'); savePendingFile(); openConflicts(); return; }
  if (r.kind === 'forbidden' || r.kind === 'missing-parent' || r.kind === 'invalid') { SY.rejected = { kind: r.kind, message: r.message, keys: r.keys || [] }; setState('failed', r.message); savePendingFile(); openRejected(); return; }
  SY.error = r.message || 'The change could not be saved.'; setState('failed', SY.error); savePendingFile();
}

function applyAck(f, r) {
  for (const x of r.results || []) {
    const k = SKEY(x.coll, x.id), b = SY.base.get(k);
    if (x.deleted) { SY.base.set(k, { v: x.v, j: null }); continue; }
    if (f.sent.has(k)) SY.base.set(k, { v: x.v, j: f.sent.get(k), pos: x.pos != null ? x.pos : (b && b.pos) });
    else if (b && x.pos != null) b.pos = x.pos;
  }
  if (r.seq > SY.seq) SY.seq = r.seq;
}

function retrySave() {
  if (SY.conflicts) { openConflicts(); return; }
  if (SY.rejected) { openRejected(); return; }
  if (['offline', 'auth', 'maintenance'].includes(SY.state)) { if (SY.state === 'auth') { askSignIn(); return; } API.workspace.testConnection().then(() => { if (SY.inflight) sendInflight(); else flush(); }); return; }
  SY.error = null; setState('saved');
  if (SY.inflight) sendInflight(); else flush();
}

/* ----- local records ----- */
function localGet(c, id) {
  if (MS.isSingleton(c)) return S[c] === undefined ? null : S[c];
  return (S[c] || []).find(x => x && x.id === id) || null;
}
function localPut(c, id, data) {
  if (MS.isSingleton(c)) {
    if (S[c] && data && typeof S[c] === 'object') { Object.keys(S[c]).forEach(k => delete S[c][k]); Object.assign(S[c], data); } else S[c] = data;
    return;
  }
  if (!Array.isArray(S[c])) S[c] = [];
  const cur = S[c].find(x => x && x.id === id);
  if (cur) { Object.keys(cur).forEach(k => delete cur[k]); Object.assign(cur, data); } else S[c].push(data);
}
function localDel(c, id) { if (MS.isColl(c) && Array.isArray(S[c])) { const i = S[c].findIndex(x => x && x.id === id); if (i >= 0) S[c].splice(i, 1); } }
function resort(c) {
  const list = S[c]; if (!Array.isArray(list)) return;
  const o = list.map((x, i) => [x, i, (() => { const b = x && SY.base.get(SKEY(c, x.id)); return b && typeof b.pos === 'number' ? b.pos : Infinity; })()]);
  o.sort((a, b) => a[2] === b[2] ? a[1] - b[1] : a[2] - b[2]);
  o.forEach((x, i) => { list[i] = x[0]; });
}
/* Puts back the last confirmed version of one record (or removes it if it was never confirmed). */
function revertKey(k) {
  const [c, id] = k.split('\u0001'), b = SY.base.get(k);
  if (!b || b.j === null) { if (MS.isSingleton(c)) S[c] = b ? null : S[c]; else localDel(c, id); return; }
  localPut(c, id, JSON.parse(b.j));
  if (MS.isColl(c)) resort(c);
}
/* Discards every change not confirmed by the workspace. */
function revertAll() {
  const { ops } = buildOps();
  const keys = new Set(ops.filter(o => o.type !== 'move').map(o => SKEY(o.coll, o.id)));
  keys.forEach(revertKey);
  MS.COLLECTIONS.forEach(resort);
  SY.inflight = null; SY.conflicts = null; SY.rejected = null; SY.dirty = false; SY.error = null;
  savePendingFile(true);
  return keys.size;
}
function unsavedCount() { try { return buildOps().ops.filter(o => o.type !== 'move').length; } catch (e) { return 0; } }

/* ----- live updates from other users ----- */
function applyRemote(records, by) {
  const touched = new Set(); let n = 0;
  for (const r of records || []) {
    if (!MS.isColl(r.coll) && !MS.isSingleton(r.coll)) continue;
    const k = SKEY(r.coll, r.id), b = SY.base.get(k);
    if (b && r.v < b.v) continue;
    if (b && r.v === b.v) {           // same version: at most the order changed
      if (!r.deleted && typeof r.pos === 'number' && b.j !== null && r.pos !== b.pos) { b.pos = r.pos; touched.add(r.coll); n++; }
      continue;
    }
    if (SY.inflight && SY.inflight.sent.has(k)) continue;              // our own pending save decides (it will report a conflict)
    const local = localGet(r.coll, r.id);
    const localJ = local == null ? null : MS.canon(local);
    const clean = b ? b.j === localJ : localJ === null;
    if (!clean) continue;                                             // keep the local edit; saving it reports the conflict
    if (r.deleted) { if (MS.isColl(r.coll)) localDel(r.coll, r.id); SY.base.set(k, { v: r.v, j: null }); }
    else { localPut(r.coll, r.id, r.data); SY.base.set(k, { v: r.v, j: MS.canon(r.data), pos: r.pos }); }
    if (MS.isColl(r.coll)) touched.add(r.coll);
    n++;
  }
  touched.forEach(resort);
  if (n) { SY.lastRemote = { by: by && by.name, at: new Date() }; scheduleRemoteRender(); }
  return n;
}
function userIsBusy() {
  const ae = document.activeElement;
  const typing = ae && ae !== document.body && (ae.isContentEditable || (/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && !/^(checkbox|radio|button|submit|color|file)$/.test(ae.type || '')));
  return !!(typing || modalRoot.innerHTML || drag || dragTask || document.querySelector('.menu:not([hidden])') || document.querySelector('#ms-start:not([hidden])'));
}
let remoteRenderTimer = null;
function scheduleRemoteRender() {
  SY.pendingRender = true; updateBanner();
  clearTimeout(remoteRenderTimer);
  const tryNow = () => {
    if (!SY.pendingRender) return;
    if (userIsBusy()) { remoteRenderTimer = setTimeout(tryNow, 500); return; }
    SY.pendingRender = false; updateBanner(); render();
  };
  remoteRenderTimer = setTimeout(tryNow, 60);
}

/* ----- personal settings (this user only) ----- */
const PS = { timer: null, last: null, retry: null };
function schedulePersonal() {
  if (!SY.started) return;
  clearTimeout(PS.timer);
  PS.timer = setTimeout(async () => {
    const d = { v: 1, prefs, views: S.views || [], favorites: S.favorites || [] };
    const j = JSON.stringify(d); if (j === PS.last) return;
    const r = await API.data.setUserState(d).catch(() => ({ ok: false }));
    if (r.ok) PS.last = j; else { clearTimeout(PS.retry); PS.retry = setTimeout(schedulePersonal, 8000); }
  }, 700);
}

/* ----- unsaved changes kept on this computer (survive closing Flowlace) ----- */
let pendTimer = null;
function savePendingFile(now) {
  clearTimeout(pendTimer);
  const go = () => {
    const { ops } = SY.started ? buildOps() : { ops: [] };
    const recs = ops.filter(o => o.type !== 'move').map(o => o.type === 'del' ? { coll: o.coll, id: o.id, base: o.base, deleted: true } : { coll: o.coll, id: o.id, base: o.base, data: o.data });
    const inflight = SY.inflight && ['offline', 'auth', 'maintenance', 'failed'].includes(SY.state) ? { opId: SY.inflight.opId, ops: SY.inflight.ops } : null;
    API.data.savePending(recs.length || inflight ? { savedAt: new Date().toISOString(), workspace: SY.ws && SY.ws.id, records: recs, inflight } : null);
  };
  if (now) go(); else pendTimer = setTimeout(go, 400);
}
window.addEventListener('beforeunload', e => {
  if (!SY.started) return;
  if (SY.state !== 'saved' || SY.inflight || SY.timer || unsavedCount()) { savePendingFile(true); e.preventDefault(); e.returnValue = ''; }   // the browser asks before leaving
});

/* ----- status ----- */
function setState(s, err) {
  SY.state = s; if (err !== undefined) SY.error = err || null;
  storageOK = true;
  setSaveInd(); updateBanner();
}
const SAVE_TEXT = { saving: 'Saving…', offline: 'Disconnected', failed: 'Save failed', conflict: 'Conflict — review', auth: 'Sign in to save', maintenance: 'Server busy' };
function saveText() {
  if (SY.state === 'saved') return SY.dirty || SY.timer ? 'Saving…' : (lastSaved ? `Saved ${hhmm(lastSaved)}` : 'All changes saved');
  return SAVE_TEXT[SY.state] || 'Saved';
}
function saveIndHTML(id) {
  const cls = SY.state === 'saved' ? (SY.dirty || SY.timer ? ' saving' : '') : SY.state === 'saving' ? ' saving' : ' bad';
  const where = `Workspace “${SY.ws ? SY.ws.name : ''}” on ${location.host}`;
  const tip = SY.state === 'saved' ? `Saved only after the server confirms it. ${where}` : (SY.error || SAVE_TEXT[SY.state] || '') + ' · ' + where;
  return `<button type="button" class="save-ind${cls}" id="${id || 'save-ind'}" data-dact="save-status" title="${esc(tip)}"><span>${esc(saveText())}</span></button>`;
}
function setSaveInd() {
  ['save-ind', 'pn-save'].forEach(id => { const el = document.getElementById(id); if (el) el.outerHTML = saveIndHTML(id === 'pn-save' ? 'pn-save' : ''); });
}
function resSaved() { save(); setResStatus('Saving…', ''); const t = setInterval(() => { if (SY.state === 'saved' && !SY.dirty && !SY.timer && !SY.inflight) { clearInterval(t); setResStatus(`Saved ${hhmm(lastSaved || new Date())}`, 'ok'); } else if (SY.state !== 'saving' && SY.state !== 'saved') { clearInterval(t); setResStatus(SAVE_TEXT[SY.state] || 'Not saved', 'bad'); } }, 200); }

function updateBanner() {
  const el = document.getElementById('ms-banner'); if (!el) return;
  let h = '', cls = 'warn';
  const n = SY.started ? unsavedCount() : 0;
  if (SY.state === 'offline' || (SY.conn && SY.conn.state === 'offline')) {
    cls = 'bad';
    h = `<b>Disconnected from the server${SY.conn && SY.conn.since ? ` since ${hhmm(new Date(SY.conn.since))}` : ''}.</b> The information shown may be out of date. Nothing is saved until the connection returns${n ? ` — ${plural(n, 'unsaved change')} kept in this browser` : ''}. <button class="btn sm" data-dact="retry">Try again</button>${n ? ' <button class="btn sm ghost" data-dact="discard-unsaved">Discard unsaved changes…</button>' : ''}`;
  } else if (SY.state === 'auth' || (SY.conn && SY.conn.state === 'auth')) {
    cls = 'bad'; h = `<b>Your session has ended.</b> ${n ? `${plural(n, 'change')} waiting to be saved. ` : ''}<button class="btn sm primary" data-dact="sign-in">Sign in</button>`;
  } else if (SY.state === 'maintenance') {
    h = '<b>The server is being updated.</b> Saving resumes automatically when it is ready.';
  } else if (SY.state === 'conflict') {
    h = `<b>Someone else changed the same ${SY.conflicts && SY.conflicts.length > 1 ? 'items' : 'item'}.</b> Your change is kept and has not been saved. <button class="btn sm primary" data-dact="conflicts">Review</button>`;
  } else if (SY.state === 'failed') {
    cls = 'bad'; h = `<b>Save failed.</b> ${esc(SY.error || '')} ${SY.rejected ? '<button class="btn sm primary" data-dact="rejected">Review</button>' : '<button class="btn sm primary" data-dact="retry">Try again</button>'}`;
  } else if (SY.pendingRender) {
    cls = 'info'; h = `Updates from ${esc(SY.lastRemote && SY.lastRemote.by || 'another user')} will appear when you finish editing.`;
  }
  el.className = 'ms-banner ' + cls; el.hidden = !h; el.innerHTML = h;
}

/* ----- events from the main process ----- */
function listenWorkspace() {
  API.on('connection', c => {
    const was = SY.conn && SY.conn.state; SY.conn = c;
    if (c.state === 'connected') {
      if (['offline', 'auth', 'maintenance'].includes(SY.state)) setState('saved');
      if (SY.inflight) sendInflight(); else if (SY.dirty || unsavedCount()) flush();
      if (was === 'offline') toast('Connection to the server restored');
    } else if (c.state === 'offline' && SY.state !== 'conflict') { if (SY.state !== 'failed') setState('offline', c.error); }
    else if (c.state === 'auth') { setState('auth', c.error); askSignIn(); }
    updateBanner(); setSaveInd();
  });
  API.on('remote', p => { if (!SY.started) return; applyRemote(p.records, p.by); if (p.seq > SY.seq) SY.seq = p.seq; });
  API.on('reset', p => {
    if (!SY.started) return;
    savePendingFile(true);
    openModal(`<div class="m-head"><div><div class="eyebrow">${esc(p.title || 'Workspace restored')}</div><h2>${esc(p.heading || 'The data was restored from a backup')}</h2></div></div><p>${esc(p.text || 'The administrator restored this workspace from a backup.')} Flowlace reloads it now.${unsavedCount() ? ' Your unsaved changes are kept and offered again after reloading.' : ''}</p><div class="m-actions"><button class="btn primary" data-dact="reload">Reload</button></div>`);
  });
  API.on('maintenance', p => { if (p.on) setState('maintenance'); else if (SY.state === 'maintenance') { setState('saved'); if (SY.inflight) sendInflight(); } });

}

/* ===== web/w02-review.js ===== */
/* ---------- web (copied from Flowlace desktop d02-review.js): reviewing conflicts, rejected changes and changes kept from an earlier session ---------- */
const FIELD_SKIP = new Set(['id']);
const FIELD_LABEL = { name: 'Name', code: 'Code', status: 'Status', priority: 'Priority', due: 'Due date', start: 'Start date', end: 'End date', notes: 'Notes', assignedToId: 'Assignee', ownerId: 'Responsible', pmId: 'Project manager',
  projectId: 'Project', deliverableId: 'Deliverable', phaseId: 'Phase', serviceId: 'Discipline', source: 'Source', links: 'Links', client: 'Client', description: 'Description', updatedAt: 'Last changed', completedAt: 'Completed', hours: 'Hours', capacity: 'Weekly capacity' };
function fieldValue(k, v) {
  if (typeof v === 'string' && v) {
    if (/^(assignedToId|ownerId|pmId|personId)$/.test(k)) { const p = person(v); if (p) return esc(p.name); }
    if (k === 'projectId') { const p = project(v); if (p) return esc(p.code + ' ' + p.name); }
    if (k === 'phaseId') { const g = phase(v); if (g) return esc(g.name); }
    if (k === 'deliverableId') { const d = S.deliverables.find(x => x.id === v); if (d) return esc(d.name); }
    if (k === 'serviceId') { const x = S.services.find(y => y.id === v); if (x) return esc(x.name); }
    if (/At$/.test(k) && !isNaN(Date.parse(v))) return esc(fmtStamp(v));
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return esc(fmt(v));
  }
  return fieldText(v);
}
function fieldText(v) {
  if (v === undefined || v === null || v === '') return '<span class="muted">—</span>';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'object') { const s = JSON.stringify(v); return `<span class="mono" style="font-size:11.5px">${esc(s.length > 160 ? s.slice(0, 157) + '…' : s)}</span>`; }
  const s = String(v); return esc(s.length > 200 ? s.slice(0, 197) + '…' : s);
}
function recordTitle(coll, data) {
  const lbl = MS.recordLabel(coll, data || {});
  if (data && data.projectId && (coll === 'tasks' || coll === 'deliverables')) { const p = project(data.projectId); if (p) return `${lbl} <span class="muted">(${esc(p.code)})</span>`; }
  return esc(lbl);
}
function diffRows(mine, cur) {
  const keys = [...new Set([...Object.keys(mine || {}), ...Object.keys(cur || {})])].filter(k => !FIELD_SKIP.has(k) && MS.canon(mine ? mine[k] : undefined) !== MS.canon(cur ? cur[k] : undefined));
  if (!keys.length) return '<p class="hint">No field differs.</p>';
  return `<table class="tbl cf-tbl"><thead><tr><th>Field</th><th>Your version</th><th>Current version</th></tr></thead><tbody>${keys.map(k => `<tr><td>${esc(FIELD_LABEL[k] || k)}</td><td>${fieldValue(k, mine ? mine[k] : undefined)}</td><td>${fieldValue(k, cur ? cur[k] : undefined)}</td></tr>`).join('')}</tbody></table>`;
}

function openConflicts() {
  const list = SY.conflicts || []; if (!list.length) { SY.conflicts = null; setState('saved'); flush(); return; }
  const items = list.map((c, i) => {
    const mine = localGet(c.coll, c.id), cur = c.current;
    const what = !cur ? 'It no longer exists in the workspace.' : cur.deleted ? `It was <b>deleted</b>${cur.updatedBy ? ` by ${esc(cur.updatedBy)}` : ''}${cur.updatedAt ? ` at ${esc(fmtStamp(cur.updatedAt))}` : ''}.` : `It was changed${cur.updatedBy ? ` by <b>${esc(cur.updatedBy)}</b>` : ''}${cur.updatedAt ? ` at ${esc(fmtStamp(cur.updatedAt))}` : ''} after you started editing.`;
    const youDeleted = mine == null;
    return `<section class="cf-item"><h3>${recordTitle(c.coll, mine || (cur && cur.data))}</h3><p class="note">${what}${youDeleted ? ' You deleted it.' : ''}</p>
      ${!youDeleted && cur && !cur.deleted ? diffRows(mine, cur.data) : ''}
      <div class="cf-choice" role="radiogroup" aria-label="Which version to keep">
        <label class="chk"><input type="radio" name="cf-${i}" value="mine" checked> ${youDeleted ? 'Delete it anyway' : cur && cur.deleted ? 'Keep it (restore it with my version)' : 'Keep my version (save it on top of the current one)'}</label>
        <label class="chk"><input type="radio" name="cf-${i}" value="theirs"> ${cur && !cur.deleted ? 'Use the current version (discard my change)' : youDeleted ? 'Keep it deleted' : 'Accept the deletion (discard my change)'}</label>
      </div></section>`;
  }).join('');
  openModal(`<div class="m-head"><div><div class="eyebrow">Not saved yet</div><h2>${list.length === 1 ? 'Someone else changed this item' : `${list.length} items were changed by someone else`}</h2></div></div>
    <p>Your change is kept in this browser and nothing has been overwritten. Review the current version and choose what to keep for each item. Your other changes are saved once this is resolved.</p>
    <div class="cf-list">${items}</div>
    <div class="m-actions"><button class="btn ghost" data-dact="conflicts-later">Decide later</button><button class="btn primary" data-dact="conflicts-apply">Apply and save</button></div>`, { wide: true, focus: '[data-dact=conflicts-apply]' });
}
function applyConflictChoices() {
  const list = SY.conflicts || [];
  list.forEach((c, i) => {
    const el = modalRoot.querySelector(`input[name="cf-${i}"]:checked`); const choice = el ? el.value : 'mine';
    const k = SKEY(c.coll, c.id), cur = c.current, b = SY.base.get(k);
    if (choice === 'mine') {
      if (!cur) SY.base.delete(k);
      else SY.base.set(k, { v: cur.v, j: cur.deleted ? null : MS.canon(cur.data), pos: b && b.pos });
    } else {
      if (cur && !cur.deleted) { localPut(c.coll, c.id, cur.data); SY.base.set(k, { v: cur.v, j: MS.canon(cur.data), pos: b && b.pos }); }
      else { if (MS.isColl(c.coll)) localDel(c.coll, c.id); if (cur) SY.base.set(k, { v: cur.v, j: null }); else SY.base.delete(k); }
    }
  });
  MS.COLLECTIONS.forEach(resort);
  SY.conflicts = null; closeModal(true); setState('saved'); render(); save();
}

function openRejected() {
  const r = SY.rejected; if (!r) return;
  const keys = (r.keys || []).filter(k => k && k.coll);
  openModal(`<div class="m-head"><div><div class="eyebrow">Not saved</div><h2>${r.kind === 'forbidden' ? 'You can’t change this' : r.kind === 'missing-parent' ? 'The project no longer exists' : 'This change was refused'}</h2></div></div>
    <p>${esc(r.message || 'The workspace refused the change.')}</p>
    ${keys.length ? `<ul class="isslist">${keys.slice(0, 12).map(k => `<li>${recordTitle(k.coll, localGet(k.coll, k.id) || k.data)}</li>`).join('')}${keys.length > 12 ? `<li>…and ${keys.length - 12} more</li>` : ''}</ul>` : ''}
    <p class="note">Discarding puts back the version last saved in the workspace for ${keys.length ? 'these items' : 'every unsaved change'}. Your other changes are then saved.</p>
    <div class="m-actions"><button class="btn ghost" data-dact="modal-close">Keep for now</button><button class="btn primary" data-dact="rejected-discard">Discard ${keys.length ? 'these changes' : 'unsaved changes'}</button></div>`, { focus: '[data-dact=rejected-discard]' });
}
function discardRejected() {
  const r = SY.rejected || {}; const keys = (r.keys || []).filter(k => k && k.coll);
  if (keys.length) { keys.forEach(k => revertKey(SKEY(k.coll, k.id))); MS.COLLECTIONS.forEach(resort); }
  else revertAll();
  SY.rejected = null; SY.error = null; closeModal(true); setState('saved'); render(); save();
  toast('The refused changes were discarded');
}
async function discardUnsaved() {
  const n = unsavedCount();
  if (!await confirmBox('Discard unsaved changes?', `${plural(n, 'change')} made in this browser and not saved in the workspace will be lost. The information shown goes back to the last version received.`, 'Discard changes')) return;
  revertAll(); render(); setState(SY.conn && SY.conn.state === 'offline' ? 'offline' : 'saved'); toast('Unsaved changes discarded');
}

/* Changes left unsaved when Flowlace closed (disconnection, conflict, error) are offered again, never applied silently. */
async function offerPending() {
  const r = await API.data.loadPending(); const p = r && r.data;
  if (!p || (!p.records || !p.records.length) && !p.inflight) return;
  const recs = p.records || [];
  const ok = await choiceBox('Unsaved changes from your last session', `<p>When Flowlace was last closed in this browser on ${esc(fmtStamp(p.savedAt))}, ${plural(recs.length, 'change')} had not been saved in this workspace${p.inflight ? ' (one save was being sent; it is checked so it is never applied twice)' : ''}.</p>
    ${recs.length ? `<ul class="isslist">${recs.slice(0, 10).map(x => `<li>${x.deleted ? 'Deleted: ' : ''}${recordTitle(x.coll, x.data || localGet(x.coll, x.id))}</li>`).join('')}${recs.length > 10 ? `<li>…and ${recs.length - 10} more</li>` : ''}</ul>` : ''}
    <p>Saving them checks each item against its current version: anything changed by someone else since then is shown for review first.</p>`, [{ v: 'save', l: 'Review and save them', c: 'primary' }]);
  if (ok !== 'save') { if (await confirmBox('Discard the unsaved changes?', 'They will be removed from this browser. The workspace is not changed.', 'Discard')) API.data.savePending(null); else offerLater(); return; }
  if (p.inflight && p.inflight.opId && Array.isArray(p.inflight.ops)) {
    // resend the interrupted save with its original id: the workspace applies it at most once
    const res = await API.data.commit({ opId: p.inflight.opId, ops: p.inflight.ops });
    if (res.ok) { const sent = new Map(); p.inflight.ops.forEach(o => { if (o.type === 'put') { sent.set(SKEY(o.coll, o.id), MS.canon(o.data)); localPut(o.coll, o.id, o.data); } else if (o.type === 'del') localDel(o.coll, o.id); }); applyAck({ sent }, res); }
  }
  for (const x of recs) {
    const k = SKEY(x.coll, x.id), b = SY.base.get(k);
    if (x.deleted) localDel(x.coll, x.id); else localPut(x.coll, x.id, x.data);
    // keep the version the change was made from, so a newer version in the workspace is reported as a conflict
    if (b) b.v = Math.min(b.v, x.base); else if (x.base > 0) SY.base.set(k, { v: x.base, j: null });
  }
  MS.COLLECTIONS.forEach(resort);
  render(); save();
}
function offerLater() { toast('Unsaved changes are kept in this browser and offered again next time.'); }

/* Sign in again without losing anything on screen (session expired, password changed on another device…). */
let signInOpen = false;
function askSignIn() {
  if (signInOpen || !SY.user) return;
  signInOpen = true;
  openModal(`<form data-dform="resign"><div class="m-head"><div><div class="eyebrow">${esc(location.host)}</div><h2>Sign in to continue</h2></div></div>
    <p>Your session ended. Sign in again to keep saving; nothing on screen is lost.</p>
    <div class="fgrid">${fld('Email', `<input class="in" name="email" type="email" value="${esc(SY.user.email || '')}" autocomplete="username" required>`)}${fld('Password', `<input class="in" type="password" name="password" autocomplete="current-password" required>`)}</div>
    <p class="err" id="resign-err" role="alert"></p>
    <div class="m-actions"><button type="button" class="btn ghost" data-dact="resign-later">Later</button><button class="btn primary">Sign in</button></div></form>`, { focus: 'input[name=password]' });
}
async function submitResign(form) {
  const F = form.elements, err = document.getElementById('resign-err');
  err.textContent = 'Signing in…';
  const r = await API.workspace.signIn(F.email.value.trim(), F.password.value);
  if (!r.ok) { err.textContent = r.message || 'Sign-in failed.'; return; }
  signInOpen = false; closeModal(true); toast('Signed in');
  if (SY.state === 'auth') setState('saved');
  if (SY.inflight) sendInflight(); else if (SY.dirty || unsavedCount()) flush();
}

function fmtStamp(iso) { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return String(iso); const p = n => String(n).padStart(2, '0'); return `${fmt(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`)} ${hhmm(d)}`; }

/* ===== web/w03-auth.js ===== */
/* ---------- web: sign-in, invitation, password recovery and first installation screens ----------
   Replace the desktop start screen (folders and workspaces). Shown in #ms-start before the application loads.
   Links arrive as ?invite=TOKEN, ?reset=TOKEN or ?company=CODE (create a company); the token is removed from the address
   bar at once. */
const START = { step: 'login', token: null, email: '', name: '', err: '', msg: '', busy: false, info: null, devLink: null };
const startRoot = () => document.getElementById('ms-start');

function showStart(step, extra) {
  Object.assign(START, { step, err: '', msg: '', busy: false, devLink: null }, extra || {});
  document.body.classList.add('ms-start-open');
  startRoot().hidden = false;
  renderStart();
}
function hideStart() { startRoot().hidden = true; document.body.classList.remove('ms-start-open'); }

function renderStart() {
  const s = START.step;
  const head = `<div class="st-brand"><img class="logo lg-light" src="${LOGO_LIGHT}" alt=""><img class="logo lg-dark" src="${LOGO_DARK}" alt=""><div><div class="st-name">Flowlace</div><div class="st-sub">Projects, deliverables, tasks and resources</div></div></div>`;
  const err = START.err ? `<p class="st-err" role="alert">${esc(START.err)}</p>` : '';
  const msg = START.msg ? `<p class="st-msg" role="status">${esc(START.msg)}</p>` : '';
  const dev = START.devLink ? `<p class="st-ok"><b>Development mode:</b> the email was saved to the outbox instead of being sent. <a href="${esc(START.devLink)}">Open the link</a></p>` : '';
  const pw = (name, label, ac) => `<label class="st-l">${label}<input class="in" type="password" name="${name}" autocomplete="${ac}" required minlength="10" maxlength="200"></label>`;
  let body = '';
  if (s === 'login') {
    body = `<form class="st-form au-form" data-sform="login" novalidate><h1>Sign in</h1>${err}${msg}
      <label class="st-l">Email<input class="in" type="email" name="email" value="${esc(START.email)}" autocomplete="username" required maxlength="190"></label>
      <label class="st-l">Password<input class="in" type="password" name="password" autocomplete="current-password" required maxlength="200"></label>
      <div class="st-actions"><button class="btn primary">Sign in</button><button type="button" class="btn ghost" data-sact="forgot">Forgot your password?</button></div>
      <p class="hint">Access is by invitation only. If you need an account, ask the administrator to invite you.</p></form>`;
  } else if (s === 'forgot') {
    body = `<form class="st-form au-form" data-sform="forgot" novalidate><h1>Reset your password</h1>${err}${msg}${dev}
      <p>Enter the email address of your account. We’ll send you a link to choose a new password.</p>
      <label class="st-l">Email<input class="in" type="email" name="email" value="${esc(START.email)}" autocomplete="username" required maxlength="190"></label>
      <div class="st-actions"><button class="btn primary">Send the link</button><button type="button" class="btn ghost" data-sact="login">‹ Back to sign in</button></div></form>`;
  } else if (s === 'reset') {
    body = START.info ? `<form class="st-form au-form" data-sform="reset" novalidate><h1>Choose a new password</h1>${err}
      <p>For <b>${esc(START.info.email)}</b>. Use at least 10 characters. Every device signed in to this account will need the new password.</p>
      ${pw('password', 'New password', 'new-password')}${pw('password2', 'Repeat the new password', 'new-password')}
      <div class="st-actions"><button class="btn primary">Save the new password</button></div></form>`
      : `<div class="st-form au-form"><h1>Reset your password</h1>${err || '<p>Checking the link…</p>'}<div class="st-actions"><button class="btn" data-sact="forgot">Ask for a new link</button><button class="btn ghost" data-sact="login">Sign in</button></div></div>`;
  } else if (s === 'invite') {
    body = START.info ? `<form class="st-form au-form" data-sform="invite" novalidate><div class="st-kind">Invitation · ${esc(START.info.workspace || '')}</div><h1>Activate your account</h1>${err}
      <p>Your sign-in name is <b>${esc(START.info.email)}</b>. Choose your password (at least 10 characters). Flowlace never sends passwords by email.</p>
      <label class="st-l">Your name<input class="in" name="name" value="${esc(START.info.name || '')}" autocomplete="name" required maxlength="120"></label>
      ${pw('password', 'Password', 'new-password')}${pw('password2', 'Repeat the password', 'new-password')}
      <div class="st-actions"><button class="btn primary">Activate and sign in</button></div></form>`
      : `<div class="st-form au-form"><h1>Invitation</h1>${err || '<p>Checking the invitation…</p>'}<div class="st-actions"><button class="btn ghost" data-sact="login">Go to sign in</button></div></div>`;
  } else if (s === 'install') {
    body = `<form class="st-form au-form" data-sform="install" novalidate><div class="st-kind">First installation</div><h1>Create the Master account</h1>${err}${msg}
      <p>Only works while no Master exists and an installation key is set in <span class="mono">config.php</span>. Remove the key afterwards.</p>
      <label class="st-l">Installation key<input class="in mono" type="password" name="key" required autocomplete="off"></label>
      <label class="st-l">Name<input class="in" name="name" required maxlength="120" autocomplete="name"></label>
      <label class="st-l">Email<input class="in" type="email" name="email" required maxlength="190" autocomplete="username"></label>
      ${pw('password', 'Password', 'new-password')}${pw('password2', 'Repeat the password', 'new-password')}
      <div class="st-actions"><button class="btn primary">Create the Master account</button><button type="button" class="btn ghost" data-sact="login">Sign in instead</button></div></form>`;
  } else if (s === 'company') {
    const I = START.info, me = I && I.signedIn;
    body = !I ? `<div class="st-form au-form"><h1>Create your company</h1>${err || '<p>Checking the link…</p>'}<div class="st-actions"><button class="btn ghost" data-sact="login">Go to sign in</button></div></div>`
      : `<form class="st-form au-form" data-sform="company" novalidate><div class="st-kind">Company link${I.email ? ' · for ' + esc(I.email) : ''}</div><h1>Create your company</h1>${err}
      <p>You’ll be the <b>Company Owner</b>: the company gets its own projects, workflows, settings, users and roles. The link works once.</p>
      <label class="st-l">Company name<input class="in" name="companyName" required maxlength="120" autocomplete="organization"></label>
      ${me ? `<p class="hint">Signed in as <b>${esc(me.name)}</b> (${esc(me.email)}). The company will be added to this account. <button type="button" class="btn sm ghost" data-sact="code-other">Use another account</button></p>`
        : `<label class="st-l">Your name<input class="in" name="name" required maxlength="120" autocomplete="name"></label>
      <label class="st-l">Email (your sign-in name)<input class="in" type="email" name="email" value="${esc(I.email || '')}" ${I.email ? 'readonly' : ''} required maxlength="190" autocomplete="username"></label>
      ${pw('password', 'Password', 'new-password')}${pw('password2', 'Repeat the password', 'new-password')}
      <p class="hint">Already have a Flowlace account? <button type="button" class="btn sm ghost" data-sact="code-signin">Sign in first</button></p>`}
      <div class="st-actions"><button class="btn primary">Create the company</button></div></form>`;
  } else if (s === 'no-company') {
    const cs = (START.info && START.info.companies) || [];
    body = `<div class="st-form au-form"><h1>No company available</h1>
      <p>You are signed in${START.info && START.info.user ? ` as <b>${esc(START.info.user.name)}</b>` : ''}, but you don’t have an active membership in any company right now (it may have been deactivated, or the company suspended).</p>
      ${cs.length ? `<p>Your companies:</p><ul>${cs.map(c => `<li><button class="btn sm" data-sact="pick-company" data-id="${c.id}">${esc(c.name)}</button> ${esc(c.role)}</li>`).join('')}</ul>` : ''}
      <p class="hint">Ask a company administrator for an invitation, or open a company link if you received one.</p>
      <div class="st-actions"><button class="btn ghost" data-sact="sign-out">Sign out</button></div></div>`;
  } else if (s === 'error') {
    body = `<div class="st-problem"><h1>Flowlace can’t start</h1><p>${esc(START.err || 'The server did not answer.')}</p><div class="st-actions"><button class="btn primary" data-sact="retry">Try again</button></div></div>`;
  }
  startRoot().innerHTML = `<div class="st-wrap au-wrap">${head}<div class="st-body${START.busy ? ' busy' : ''}">${body}</div><p class="st-foot">Flowlace Web · ${esc(location.host)}</p></div>`;
  const f = startRoot().querySelector('input:not([type=hidden]):not([value]), input[value=""]') || startRoot().querySelector('input');
  if (f && !START.busy) setTimeout(() => { try { f.focus(); } catch (e) { /* ignore */ } }, 0);
}

function startBusy(on) { START.busy = on; const b = startRoot().querySelector('.st-body'); if (b) b.classList.toggle('busy', on); }

async function startAct(a) {
  const act = a.dataset.sact;
  if (act === 'forgot' || act === 'login') { const em = startRoot().querySelector('input[name=email]'); if (em && em.value) START.email = em.value.trim(); showStart(act); return; }
  if (act === 'retry') { location.reload(); return; }
  if (act === 'sign-out') { await API.account.signOut(); location.replace(location.pathname); return; }
  if (act === 'pick-company') { const r = await API.account.switchCompany(+a.dataset.id); if (r.ok) location.reload(); else { START.err = r.message; renderStart(); } return; }
  if (act === 'code-signin') { sessionStorageSafe('flw-code', START.token); showStart('login', { msg: 'Sign in, then the company form opens again.' }); return; }
  if (act === 'code-other') { sessionStorageSafe('flw-code', START.token); await API.account.signOut(); location.replace(location.pathname + '?company=' + encodeURIComponent(START.token)); return; }
}

async function startForm(form) {
  const k = form.dataset.sform, F = form.elements;
  const same = () => { if (F.password.value !== F.password2.value) { START.err = 'The two passwords are different.'; renderStart(); return false; } if (F.password.value.length < 10) { START.err = 'Use at least 10 characters.'; renderStart(); return false; } return true; };
  START.err = ''; START.msg = '';
  if (k === 'login') {
    START.email = F.email.value.trim();
    if (!START.email || !F.password.value) { START.err = 'Enter your email and password.'; renderStart(); return; }
    startBusy(true);
    const r = await API.auth.login(START.email, F.password.value);
    startBusy(false);
    if (!r.ok) { START.err = r.message || 'Sign-in failed.'; renderStart(); return; }
    const code = sessionStorageSafe('flw-code');
    if (code) { sessionStorageSafe('flw-code', null); location.replace(location.pathname + '?company=' + encodeURIComponent(code)); return; }
    bootWeb(r);
    return;
  }
  if (k === 'forgot') {
    START.email = F.email.value.trim();
    startBusy(true); const r = await API.auth.forgot(START.email); startBusy(false);
    if (!r.ok) { START.err = r.message; renderStart(); return; }
    START.msg = r.message; START.devLink = r.devLink || null; renderStart(); return;
  }
  if (k === 'reset') {
    if (!same()) return;
    startBusy(true); const r = await API.auth.reset(START.token, F.password.value); startBusy(false);
    if (!r.ok) { START.err = r.message; renderStart(); return; }
    showStart('login', { email: r.email, msg: 'Your password was changed. Sign in with the new password.' }); return;
  }
  if (k === 'invite') {
    if (!F.name.value.trim()) { START.err = 'Enter your name.'; renderStart(); return; }
    if (!same()) return;
    startBusy(true); const r = await API.auth.inviteAccept(START.token, F.name.value.trim(), F.password.value); startBusy(false);
    if (!r.ok) { START.err = r.message; renderStart(); return; }
    sessionStorageSafe('ms-toast', 'Welcome to Flowlace. Your account is active.');
    location.replace(location.pathname);
    return;
  }
  if (k === 'company') {
    const d = { token: START.token, companyName: F.companyName.value.trim() };
    if (!d.companyName) { START.err = 'Enter the name of your company.'; renderStart(); return; }
    if (F.password) { if (!F.name.value.trim()) { START.err = 'Enter your name.'; renderStart(); return; } if (!same()) return; Object.assign(d, { name: F.name.value.trim(), email: F.email.value.trim(), password: F.password.value }); }
    startBusy(true); const r = await API.auth.codeRedeem(d); startBusy(false);
    if (!r.ok) { START.err = r.message; renderStart(); return; }
    sessionStorageSafe('ms-toast', `Your company “${d.companyName}” is ready. You are its Company Owner.`);
    location.replace(location.pathname);                 // a full reload into the new company
    return;
  }
  if (k === 'install') {
    if (!same()) return;
    startBusy(true); const r = await API.auth.install({ key: F.key.value, name: F.name.value.trim(), email: F.email.value.trim(), password: F.password.value }); startBusy(false);
    if (!r.ok) { START.err = r.message; renderStart(); return; }
    showStart('login', { email: F.email.value.trim(), msg: r.message });
  }
}

/* Links from emails: read the token, remove it from the address bar and history, then check it with the server. */
async function startFromLink() {
  const q = new URLSearchParams(location.search);
  if (q.has('install')) { history.replaceState(null, '', location.pathname); showStart('install'); return true; }
  const kind = q.has('invite') ? 'invite' : q.has('reset') ? 'reset' : q.has('company') ? 'company' : null;
  if (!kind) return false;
  const token = q.get(kind) || '';
  history.replaceState(null, '', location.pathname);
  showStart(kind, { token, info: null });
  if (kind === 'company') await API.auth.me();                     // reads the session's security token if signed in
  const r = kind === 'invite' ? await API.auth.inviteCheck(token) : kind === 'company' ? await API.auth.codeCheck(token) : await API.auth.resetCheck(token);
  if (r.ok) START.info = r; else START.err = r.message || 'This link is not valid.';
  renderStart();
  return true;
}

function sessionStorageSafe(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } return null; }

document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#ms-start [data-sact]'); if (a && !START.busy) { e.preventDefault(); startAct(a); } });
document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('#ms-start form[data-sform]'); if (f) { e.preventDefault(); e.stopPropagation(); if (!START.busy) startForm(f); } }, true);

/* ===== web/w04-settings.js ===== */
/* ---------- web: Settings → Workspace & account, Users & Invitations, Roles & Permissions, Platform ----------
   Adapted from Flowlace desktop (d04-workspace-settings.js). Every tab and button follows the permissions of the
   person's role IN THE CURRENT COMPANY; the server checks the same permissions on every request. */
const WSD = { me: null, activity: null, admin: null, at: 0, loading: false, test: null, adminErr: null, plat: null, platErr: null };
const canAdmin = () => canAll();

async function refreshWSD(force) {
  if (WSD.loading || (!force && Date.now() - WSD.at < 2500)) return;
  WSD.loading = true;
  try {
    const [m, a, ad, pl] = await Promise.all([API.workspace.info(), API.data.activity(30),
      ui.stab === 'users' && can('users.view') ? API.company.overview() : Promise.resolve(null),
      ui.stab === 'platform' && SY.user && SY.user.platformOwner ? API.platform.overview() : Promise.resolve(null)]);
    if (m && m.ok) { WSD.me = m; if (m.workspace && SY.ws) SY.ws.name = m.workspace.name; if (m.accessKey && WEB.accessKey && m.accessKey !== WEB.accessKey) accessChanged(); }
    WSD.activity = a && a.ok ? a.activity : WSD.activity;
    if (ad) { if (ad.ok) { WSD.admin = ad; WSD.adminErr = null; } else WSD.adminErr = ad.message; }
    if (pl) { if (pl.ok) { WSD.plat = pl; WSD.platErr = null; } else WSD.platErr = pl.message; }
  } finally { WSD.loading = false; WSD.at = Date.now(); }
  if (ui.view === 'settings' && ['data', 'users', 'platform'].includes(ui.stab) && !userIsBusy()) render();
}

function settingsTabs() {
  return [['phases', 'Phases & milestones'], ['defaults', 'Project defaults'], ['people', 'People'], ['workflow', 'Company workflow'], ['brand', 'Company & appearance'], ['data', 'Workspace & account']]
    .concat(can('users.view') ? [['users', 'Users & Invitations']] : [])
    .concat(can('users.view') || can('roles.manage') ? [['roles', 'Roles & Permissions']] : [])
    .concat(SY.user && SY.user.platformOwner ? [['platform', 'Platform']] : []);
}
function renderSettings() {
  const tabs = settingsTabs();
  let tab = ui.stab || 'phases';
  if (!tabs.some(t => t[0] === tab)) tab = ui.stab = 'data';
  let h = `<div class="pagehead"><h1>Settings</h1><span class="muted">${esc(SY.company ? SY.company.name : '')}</span></div><div class="tabs" role="tablist">${tabs.map(([v, l]) => `<button role="tab" data-act="stab" data-v="${v}" aria-selected="${tab === v}">${esc(l)}</button>`).join('')}</div>`;
  if (tab === 'data') return h + settingsData();
  if (tab === 'users') return h + settingsUsers();
  if (tab === 'roles') return h + settingsRoles();
  if (tab === 'platform') return h + settingsPlatform();
  const need = { phases: 'company.settings', defaults: 'company.settings', brand: 'company.settings', people: 'resources.manage' }[tab];
  if (tab === 'workflow') {
    const e = can('workflows.edit'), l = can('workflows.layout'), p = can('workflows.publish');
    const inner = settingsWorkflow();
    if (!e && !l && !p) return h + `<p class="notice ro-note"><span>Your role can view the company workflow but not change it.</span></p><div class="ro-box" inert>${inner}</div>`;
    const parts = [e && 'edit steps and dependencies', l && 'edit diagram layouts', p && 'publish the workflow to projects'].filter(Boolean);
    const not = [!e && 'edit steps', !l && 'move cards or edit layouts', !p && 'publish'].filter(Boolean);
    return h + (canAll() ? '' : `<p class="notice"><span>Your role can ${parts.join(', ')}${not.length ? `; it can’t ${not.join(' or ')}` : ''}.</span></p>`) + inner;
  }
  const ro = need && !can(need);
  const note = ro ? `<p class="notice ro-note"><span>Your role can’t change ${tab === 'brand' ? 'the company details and logo (your appearance choice below is personal)' : tab === 'people' ? 'the people list' : 'these company settings'}: “${esc(PERM_LABEL[need])}” is needed. You can view them here.</span></p>` : '';
  if (tab === 'brand') { let b = settingsBrand(); if (ro) b = b.replace('<section class="panelbox"><h2>Company</h2>', '<section class="panelbox ro-box" inert><h2>Company</h2>').replace('<section class="panelbox"><h2>Company logo</h2>', '<section class="panelbox ro-box" inert><h2>Company logo</h2>'); return h + note + b; }
  const inner = tab === 'defaults' ? settingsDefaults() : tab === 'people' ? settingsPeople() : settingsPhases();
  return h + note + (ro ? `<div class="ro-box" inert>${inner}</div>` : inner);
}

function settingsData() {
  setTimeout(() => refreshWSD(), 0);
  const ws = SY.ws || {}, me = SY.user || {}, M = WSD.me, via = SY.membership && SY.membership.viaPlatform;
  const counts = M && M.counts ? `${M.counts.projects || 0} projects · ${M.counts.deliverables || 0} deliverables · ${M.counts.tasks || 0} tasks · ${M.counts.people || 0} people` : '';
  const conn = { connected: '<span class="ok-t">● Connected</span>', connecting: 'Connecting…', offline: '<span class="od">● Disconnected</span>', auth: '<span class="od">Signed out — sign in to save</span>' }[SY.conn && SY.conn.state] || '';
  let h = `<div class="sgrid ws-grid"><section class="panelbox"><h2>Company</h2>
    <dl class="defl ws-dl">
      <dt>Name</dt><dd><b>${esc(ws.name || '')}</b> ${can('company.settings') ? '<button class="btn sm ghost" data-dact="ws-rename">Rename…</button>' : ''}</dd>
      <dt>Your role</dt><dd>${via ? '<span class="chip c-a">Platform Owner</span> full access (you are not a member of this company)' : `<span class="chip ${canAll() ? 'c-a' : 'c-n'}">${esc(SY.membership ? SY.membership.roleName : '')}</span>${SY.access ? ` · ${plural(SY.access.size, 'project')} shared with you` : ' · every project'}`}</dd>
      <dt>Server</dt><dd class="mono">${esc(location.host)}${location.protocol !== 'https:' ? ' <span class="od">(not encrypted)</span>' : ''}</dd>
      <dt>Connection</dt><dd>${conn}</dd>
      <dt>Saving</dt><dd>${esc(saveText())}${SY.error && SY.state !== 'saved' ? `<div class="hint od">${esc(SY.error)}</div>` : ''}${unsavedCount() ? `<div class="hint">${plural(unsavedCount(), 'change')} not saved yet</div>` : ''}</dd>
      ${counts ? `<dt>${SY.access ? 'You can see' : 'Contents'}</dt><dd>${counts}</dd>` : ''}
    </dl>
    ${WSD.test ? `<p class="${WSD.test.ok ? 'note' : 'od'}" role="status">${esc(WSD.test.text)}</p>` : ''}
    <div class="data-actions"><button class="btn ghost" data-dact="ws-test">Test connection</button></div>
    <p class="hint" style="margin-top:8px">Everything is saved on the server as soon as you change it, and appears on any device where you sign in.</p></section>`;

  h += `<section class="panelbox"><h2>My account</h2>
    <dl class="defl ws-dl"><dt>Name</dt><dd><b>${esc(me.name || '')}</b> <button class="btn sm ghost" data-dact="me-name">Change…</button></dd>
      <dt>Email</dt><dd class="mono">${esc(me.email || '')}</dd>
      ${me.platformOwner ? '<dt>Platform</dt><dd><span class="chip c-a">Platform Owner</span></dd>' : ''}
      ${(SY.companies || []).length > 1 ? `<dt>Companies</dt><dd>${SY.companies.map(c => esc(c.name) + ` <span class="muted">(${esc(c.role)})</span>`).join(', ')}</dd>` : ''}</dl>
    <div class="data-actions"><button class="btn" data-dact="pw-change">Change my password</button><button class="btn ghost" data-dact="sign-out">Sign out</button></div></section>`;

  if (can('data.export') || can('data.import')) h += `<section class="panelbox"><h2>Export and import</h2>
    <p class="note">The export is a JSON copy of ${SY.access ? 'the projects you can see (and the company settings)' : 'the whole company workspace'}, in the same format as Flowlace desktop.</p>
    <div class="data-actions">${can('data.export') ? '<button class="btn" data-dact="export-json">Download JSON export</button>' : ''}${can('data.import') ? '<button class="btn primary" data-dact="import-json">Import a JSON export…</button>' : ''}</div>
    ${can('data.import') ? '<p class="hint" style="margin-top:6px">New records are added, nothing is deleted, and it is saved in one step. Each change still needs its own permission.</p>' : ''}
    <input type="file" id="imp-file" accept=".json,application/json" hidden></section>`;

  if (canAll()) {
    const ex = S.projects.filter(p => p.example).length;
    h += `<section class="panelbox"><h2>Example data</h2>${ex ? `<p class="note">${plural(ex, 'example project')} loaded, marked <span class="ex">Example</span>.</p><div class="data-actions"><button class="btn" data-act="clear-examples">Remove example data…</button></div>` : '<p class="note">Load a few example projects to try Flowlace. They are marked <span class="ex">Example</span> and can be removed in one step. Everyone in this company will see them.</p><div class="data-actions"><button class="btn" data-act="load-examples">Load example data</button></div>'}</section>`;
  }

  const act = WSD.activity || [];
  h += `<section class="panelbox span2"><h2>Recent changes</h2><p class="note" style="margin:0 0 8px">Who changed what and when${SY.access ? ' in your projects' : ''}, as recorded by the server.</p>${act.length ? `<ul class="act-list">${act.map(a => `<li><span class="num">${esc(fmtStamp(a.at))}</span> <b>${esc(a.userName || '—')}</b> ${esc({ create: 'created', update: 'changed', delete: 'deleted', restore: 'restored' }[a.action] || a.action)} ${esc(a.label || a.coll)}</li>`).join('')}</ul>` : '<p class="hint">No changes recorded yet.</p>'}</section>`;
  return h + '</div>';
}

/* ----- Users & Invitations ----- */
function projLabel(p) { return `${p.code ? p.code + ' · ' : ''}${p.name}${p.archived ? ' (archived)' : ''}`; }
function projectChecks(all, sel, name) {
  if (!all.length) return '<p class="hint">There are no projects you can give access to yet.</p>';
  return `<div class="ua-tools"><input class="in sm" type="search" placeholder="Filter projects" data-ua-filter aria-label="Filter projects"><button type="button" class="btn sm ghost" data-ua-all="1">Select all</button><button type="button" class="btn sm ghost" data-ua-all="0">None</button></div>
    <div class="ua-list">${all.map(p => `<label class="chk block" data-ua-item="${esc(projLabel(p).toLowerCase())}"><input type="checkbox" name="${name}" value="${esc(p.id)}"${sel.includes(p.id) ? ' checked' : ''}> ${esc(projLabel(p))}</label>`).join('')}</div>`;
}
/* roles this person may give: never more permissions than they have; the owner role only by owners */
function assignableRoles(roles) { return roles.filter(r => r.protected ? canAll() : r.perms.every(can)); }
function roleOptions(roles, sel) { return assignableRoles(roles).map(r => `<option value="${r.id}"${r.id === sel ? ' selected' : ''}>${esc(r.name)}</option>`).join(''); }

function settingsUsers() {
  if (!WSD.admin) { setTimeout(() => refreshWSD(true), 0); return `<p class="${WSD.adminErr ? 'od' : 'note'}">${esc(WSD.adminErr || 'Loading users…')}</p>`; }
  setTimeout(() => refreshWSD(), 0);
  const A = WSD.admin, P = A.projects || [], pn = new Map(P.map(p => [p.id, p])), can2 = A.can, roles = A.roles || [], rn = new Map(roles.map(r => [r.id, r]));
  const members = A.members.filter(u => !u.owner);
  const nm = ids => ids.map(id => pn.get(id)).filter(Boolean);
  const people = S.people.slice().sort((a, b) => a.name.localeCompare(b.name));
  const mailNote = A.mail && A.mail.mode === 'outbox' ? '<p class="notice"><span><b>No email service is configured:</b> invitations are <b>not emailed</b>. After inviting someone, Flowlace shows the link for you to send personally. Password-reset emails can’t be sent either.</span></p>' : '';
  let h = `<div class="sgrid ws-grid">${mailNote ? `<div class="span2">${mailNote}</div>` : ''}`;
  if (can2.invite) {
    const def = (roles.find(r => r.presetKey === 'task_editor' && assignableRoles(roles).includes(r)) || assignableRoles(roles).find(r => !r.protected) || {}).id;
    h += `<section class="panelbox span2"><h2>Invite someone to ${esc(A.company.name)}</h2>
    <p class="note" style="margin:0 0 8px">They receive a link to choose their password; their email is their sign-in name. If the person already has a Flowlace account (in this or another company), they get the membership and projects directly, with their usual password.</p>
    <form data-dform="invite" class="ua-invite">
      <div class="fgrid">${fld('Email', '<input class="in" type="email" name="email" required maxlength="190" autocomplete="off">')}${fld('Name (optional)', '<input class="in" name="name" maxlength="120" autocomplete="off">')}
      ${fld('Role in this company', `<select class="in" name="roleId" data-inv-role>${roleOptions(roles, def)}</select>`)}</div>
      <div class="ua-pick" data-inv-projects><div class="lbl">Projects they can access</div>${projectChecks(P, [], 'pid')}</div>
      <p class="hint" data-inv-owner hidden>Company Owners see every project of the company.</p>
      <p class="err" id="inv-err" role="alert"></p>
      <div class="data-actions"><button class="btn primary">Send invitation</button></div>
    </form></section>`;
  }
  h += `<section class="panelbox span2"><h2>Members</h2><div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Projects</th><th>Person (assignee)</th><th>Last sign-in</th><th>Status</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${A.members.map(u => {
      const r = rn.get(u.roleId), roleEditable = can2.manage && !u.self && (u.owner ? canAll() : (r ? r.perms.every(can) : false));
      const status = u.status === 'active' ? '<span class="ok-t">Active</span>' : u.status === 'inactive' ? '<span class="od">Deactivated here</span>' : '<span class="od">Account disabled</span>';
      return `<tr data-uid="${u.id}"><td><b>${esc(u.name)}</b>${u.self ? ' <span class="muted">(you)</span>' : ''}</td><td class="mono">${esc(u.email)}</td>
      <td>${roleEditable ? `<select class="in sm" data-ua-role="${u.id}" aria-label="Role of ${esc(u.name)}">${roleOptions(roles, u.roleId)}</select>` : `<span class="chip ${u.owner ? 'c-a' : 'c-n'}">${esc(u.roleName)}</span>`}</td>
      <td>${u.owner ? '<span class="muted">All projects</span>' : (u.projects.length ? `<span title="${esc(nm(u.projects).map(projLabel).join('\n'))}">${plural(u.projects.length, 'project')}</span>` : '<span class="od">None</span>')}${can2.access && !u.owner ? ` <button class="btn sm ghost" data-dact="ua-user" data-id="${u.id}">Edit…</button>` : ''}</td>
      <td>${can2.manage ? `<select class="in sm" data-ua-person="${u.id}" aria-label="Person linked to ${esc(u.name)}"><option value="">— not linked —</option>${people.map(p => `<option value="${esc(p.id)}"${u.person && u.person.id === p.id ? ' selected' : ''}${p.userId && p.userId !== u.id ? ' disabled' : ''}>${esc(p.name)}</option>`).join('')}</select>` : esc(u.person ? u.person.name : '—')}</td>
      <td>${u.lastLoginAt ? esc(fmtStamp(u.lastLoginAt)) : '<span class="muted">Never</span>'}</td><td>${status}</td>
      <td class="act">${can2.manage && !u.self && (!u.owner || canAll()) ? (u.status === 'active' ? `<button class="btn sm ghost" data-dact="ua-deact" data-id="${u.id}">Deactivate</button>` : u.status === 'inactive' ? `<button class="btn sm ghost" data-dact="ua-react" data-id="${u.id}">Reactivate</button>` : '') : ''}</td></tr>`; }).join('')}
    </tbody></table></div><p class="hint">Deactivating someone here only affects this company: their account and other companies are untouched. A company always keeps at least one active Company Owner. The person linked to an account is the one their tasks are assigned to.</p></section>`;

  const inv = A.invitations || [];
  h += `<section class="panelbox span2"><h2>Pending invitations</h2>${inv.length ? `<div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Email</th><th>Role</th><th>Projects</th><th>Email status</th><th>Expires</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${inv.map(i => `<tr><td class="mono">${esc(i.email)}${i.name ? `<div class="hint">${esc(i.name)}</div>` : ''}</td><td>${esc((rn.get(i.roleId) || {}).name || '—')}</td><td>${plural(i.projects.length, 'project')}</td>
      <td>${i.status === 'expired' ? '<span class="od">Expired</span>' : i.status === 'sent' ? `<span class="ok-t">Sent</span> <span class="hint">${esc(fmtStamp(i.sentAt))}</span>` : `<span class="od">Not sent</span>${i.sendError ? `<div class="hint od">${esc(i.sendError)}</div>` : ''}`}</td>
      <td>${esc(fmtStamp(i.expiresAt))}</td><td class="act">${can2.invite ? `<button class="btn sm" data-dact="inv-resend" data-id="${i.id}">Resend</button> <button class="btn sm ghost" data-dact="inv-revoke" data-id="${i.id}">Revoke</button>` : ''}</td></tr>`).join('')}
    </tbody></table></div><p class="hint">Resending creates a new link; the previous one stops working.</p>` : '<p class="hint">No pending invitations.</p>'}</section>`;

  if (can2.access) h += `<section class="panelbox span2"><h2>Access by project</h2><div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Project</th><th>Members with access</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${P.map(p => { const who = members.filter(u => u.projects.includes(p.id)); return `<tr><td><b>${esc(projLabel(p))}</b></td><td>${who.length ? who.map(u => `<span class="chip ${u.status === 'active' ? 'c-n' : 'c-w'}">${esc(u.name)}</span>`).join(' ') : '<span class="muted">Only the Company Owners</span>'}</td><td class="act"><button class="btn sm" data-dact="ua-proj" data-id="${esc(p.id)}">Members…</button></td></tr>`; }).join('') || '<tr><td colspan="3" class="muted">No projects yet.</td></tr>'}
    </tbody></table></div></section>`;
  if (can2.invite) h += `<section class="panelbox"><h2>Email</h2><p class="note">Mode: <b>${A.mail.mode === 'smtp' ? 'SMTP (real emails)' : 'No email service (nothing is sent)'}</b>. The mail server is configured on the server, never here.</p>
    <form data-dform="mail-test" class="addrow"><input class="in" type="email" name="to" placeholder="${esc(SY.user.email)}" aria-label="Send a test email to"><button class="btn">Send test email</button></form></section>`;
  if (can('company.audit')) h += `<section class="panelbox"><h2>Security log</h2><p class="note">Invitations, roles, permissions, access changes and deactivations in this company.</p><div class="data-actions"><button class="btn" data-dact="ua-audit">Show the latest events</button></div></section>`;
  return h + '</div>';
}

/* Without an email service the inviter passes the link on personally. Shown once; it works once and expires. */
function showManualLink(url, email, title, text) {
  openModal(`<div class="m-head"><div><div class="eyebrow">${esc(title ? 'Link' : 'Not emailed')}</div><h2>${esc(title || 'Send this invitation link' + (email ? ` to ${email}` : ''))}</h2></div><button type="button" class="x" data-dact="manual-close" aria-label="Close">×</button></div>
    <p>${text || 'No email service is configured on the server, so Flowlace did not send anything. Copy the link and send it to the person yourself (a private message, not a public channel). It works once, expires in 7 days, and is shown only now — use <b>Resend</b> later to get a new one.'}</p>
    <input class="in mono" id="manual-link" readonly value="${esc(url)}" style="width:100%">
    <div class="m-actions"><button class="btn ghost" data-dact="manual-close">Close</button><button class="btn primary" data-dact="copy-link">Copy link</button></div>`, { focus: '#manual-link' });
}

function accessModal(kind, id) {
  const A = WSD.admin; if (!A) return;
  if (kind === 'user') {
    const u = A.members.find(x => x.id === +id); if (!u) return;
    openModal(`<form data-dform="ua-user" data-id="${u.id}"><div class="m-head"><div><div class="eyebrow">${esc(u.email)}</div><h2>Projects of ${esc(u.name)}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
      <p class="note">${esc(u.name)} sees every task of the selected projects; what they can change depends on their role (${esc(u.roleName)}). Changes take effect immediately, also in an open browser.</p>
      ${projectChecks(A.projects, u.projects, 'pid')}<p class="err" id="ua-err" role="alert"></p>
      <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Save access</button></div></form>`);
  } else {
    const p = A.projects.find(x => x.id === id); if (!p) return;
    const ms = A.members.filter(u => !u.owner);
    openModal(`<form data-dform="ua-proj" data-id="${esc(p.id)}"><div class="m-head"><div><div class="eyebrow">Access</div><h2>${esc(projLabel(p))}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
      ${ms.length ? `<div class="ua-list">${ms.map(u => `<label class="chk block"><input type="checkbox" name="uid" value="${u.id}"${u.projects.includes(p.id) ? ' checked' : ''}> ${esc(u.name)} <span class="muted">${esc(u.roleName)}</span>${u.status === 'active' ? '' : ' <span class="od">(deactivated)</span>'}</label>`).join('')}</div>` : '<p class="hint">No members other than Company Owners yet.</p>'}
      <p class="hint">Company Owners always see every project.</p><p class="err" id="ua-err" role="alert"></p>
      <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button>${ms.length ? '<button class="btn primary">Save access</button>' : ''}</div></form>`);
  }
}
document.addEventListener('input', e => {
  const f = e.target.closest && e.target.closest('[data-ua-filter]'); if (!f) return;
  const q = f.value.trim().toLowerCase(), box = f.closest('form') || document;
  box.querySelectorAll('[data-ua-item]').forEach(l => { l.hidden = q && !l.dataset.uaItem.includes(q); });
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ua-all]'); if (!b) return;
  e.preventDefault(); const box = b.closest('form') || document;
  box.querySelectorAll('[data-ua-item]:not([hidden]) input[type=checkbox]').forEach(c => { c.checked = b.dataset.uaAll === '1'; });
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.matches && t.matches('[data-inv-role]')) {
    const r = WSD.admin && WSD.admin.roles.find(x => x.id === +t.value), f = t.closest('form');
    f.querySelector('[data-inv-projects]').hidden = !!(r && r.protected); f.querySelector('[data-inv-owner]').hidden = !(r && r.protected);
  }
  if (t.matches && t.matches('[data-ua-role]')) {
    const u = WSD.admin.members.find(x => x.id === +t.dataset.uaRole), r = WSD.admin.roles.find(x => x.id === +t.value);
    if (!u || !r) return;
    if (r.protected && !await confirmBox(`Make ${esc(u.name)} a Company Owner?`, 'Company Owners have every permission in this company and see every project.', 'Make owner')) { t.value = u.roleId; return; }
    const res = await API.company.setRole(u.id, r.id);
    if (!res.ok) { toast(res.message, 'err'); t.value = u.roleId; return; }
    toast(`${u.name} is now ${r.name}`); refreshWSD(true);
  }
  if (t.matches && t.matches('[data-ua-person]')) {
    const res = await API.company.linkPerson(+t.dataset.uaPerson, t.value || null);
    if (!res.ok) toast(res.message, 'err'); else toast(t.value ? 'Person linked' : 'Person unlinked');
    refreshWSD(true);
  }
});

/* ----- Roles & Permissions (company roles; also used for the platform's default roles) ----- */
const RP = { scope: 'company', roles: null, err: null, sel: null, draft: null, q: '', loading: false, canEdit: false, tplDirty: false };
async function loadRoles(force) {
  if (RP.loading || (RP.roles && !force)) return;
  RP.loading = true;
  const r = await API.company.roles();
  RP.loading = false;
  if (!r.ok) { RP.err = r.message; render(); return; }
  RP.roles = r.roles; RP.canEdit = r.canEdit; RP.err = null;
  if (!RP.roles.some(x => x.id === RP.sel)) RP.sel = (RP.roles.find(x => !x.protected) || RP.roles[0]).id;
  RP.draft = null;
  if (ui.view === 'settings' && ui.stab === 'roles') render();
}
function rpRole() { return (RP.roles || []).find(r => r.id === RP.sel) || null; }
function rpDraft() {
  const r = rpRole(); if (!r) return null;
  if (!RP.draft || RP.draft.id !== r.id) RP.draft = { id: r.id, name: r.name, description: r.description || '', perms: new Set(r.perms) };
  return RP.draft;
}
function rpDirty() { const r = rpRole(), d = RP.draft; if (!r || !d || d.id !== r.id) return false; return d.description !== (r.description || '') || [...d.perms].sort().join() !== r.perms.slice().sort().join(); }
const REQUIRES = Object.fromEntries(PERMS.groups.flatMap(g => g.perms.map(p => [p.key, p.requires || []])));
const NEEDED_BY = k => Object.keys(REQUIRES).filter(x => REQUIRES[x].includes(k));
function permEditor(perms, opts) {
  const q = RP.q.trim().toLowerCase(), locked = opts.locked, mineOnly = !opts.all;
  return `<div class="rp-groups">${PERMS.groups.map(g => {
    const items = g.perms.filter(p => !q || (p.label + ' ' + (p.hint || '') + ' ' + g.label + ' ' + p.key).toLowerCase().includes(q));
    if (!items.length) return '';
    const allOn = g.perms.every(p => perms.has(p.key));
    return `<div class="rp-group"><h3><label><input type="checkbox" data-rp-group="${g.key}"${allOn ? ' checked' : ''}${locked ? ' disabled' : ''}> ${esc(g.label)}</label></h3>
      ${items.map(p => {
        const mineMissing = mineOnly && !can(p.key), req = (p.requires || []).map(k => PERM_LABEL[k]), by = NEEDED_BY(p.key).filter(k => perms.has(k)).map(k => PERM_LABEL[k]);
        return `<label class="rp-perm${req.length ? ' dep' : ''}"><input type="checkbox" data-rp-perm="${p.key}"${perms.has(p.key) ? ' checked' : ''}${locked || mineMissing ? ' disabled' : ''}>
          <span>${esc(p.label)}${p.hint ? `<span class="rp-hint">${esc(p.hint)}</span>` : ''}${req.length ? `<span class="rp-hint req">Requires: ${esc(req.join(', '))} (added automatically).</span>` : ''}${by.length ? `<span class="rp-hint req">Needed by: ${esc(by.join(', '))}.</span>` : ''}${mineMissing && !locked ? '<span class="rp-hint">You don’t have this permission, so you can’t grant it.</span>' : ''}</span></label>`; }).join('')}</div>`; }).join('')}</div>`;
}
function settingsRoles() {
  RP.scope = 'company';
  if (!RP.roles) { setTimeout(() => loadRoles(), 0); return `<p class="${RP.err ? 'od' : 'note'}">${esc(RP.err || 'Loading roles…')}</p>`; }
  const r = rpRole(), d = rpDraft(), edit = RP.canEdit, locked = !edit || r.protected || (!canAll() && !r.perms.every(can)), dirty = rpDirty();
  return `<div class="rp-wrap"><section class="panelbox rp-side"><h2>Roles of ${esc(SY.company ? SY.company.name : 'this company')}</h2>
    ${fld('Role', `<select class="in" data-rp-sel aria-label="Role">${RP.roles.map(x => `<option value="${x.id}"${x.id === r.id ? ' selected' : ''}>${esc(x.name)}${x.protected ? ' (protected)' : ''}</option>`).join('')}</select>`)}
    <div class="rp-meta">${plural(r.users, 'member')} use${r.users === 1 ? 's' : ''} this role${r.pendingInvitations ? ` · ${plural(r.pendingInvitations, 'pending invitation')}` : ''}${r.presetKey ? ' · predefined' : ' · custom'}</div>
    ${fld('Description', `<textarea class="in" rows="3" maxlength="500" data-rp-desc${locked ? ' disabled' : ''}>${esc(d.description)}</textarea>`)}
    ${r.protected ? '<p class="rp-note notice"><span><b>Protected role.</b> The Company Owner always has every permission and sees every project. It can’t be renamed, edited or deleted, and the last active owner can’t lose this role. Platform administration is never a company permission.</span></p>' : ''}
    ${!edit ? '<p class="rp-note muted">Your role can view roles but not change them (“Create, edit and delete roles” is needed).</p>' : ''}
    ${dirty ? '<p class="rp-dirty">Unsaved changes</p>' : ''}
    ${edit ? `<div class="rp-actions">
      <button class="btn primary" data-dact="rp-save"${locked || !dirty ? ' disabled' : ''}>Save changes</button>
      <button class="btn" data-dact="rp-saveas">Save as new role</button>
      <button class="btn ghost" data-dact="rp-rename"${locked ? ' disabled' : ''}>Rename role</button>
      <button class="btn ghost" data-dact="rp-delete"${locked ? ' disabled' : ''}>Delete role</button>
      ${r.presetKey && !r.protected ? `<button class="btn ghost" data-dact="rp-reset"${locked ? ' disabled' : ''}>Reset to default</button>` : ''}
    </div>` : ''}
    <p class="hint" style="margin-top:10px">Roles belong to this company only: changing one never affects other companies or the defaults for new companies. Changes apply to the next action of everyone using the role, also in open sessions. Seeing projects is decided by project access (Users & Invitations), not by permissions.</p>
  </section>
  <section class="panelbox"><h2>Permissions</h2>
    <input class="in" type="search" placeholder="Search permissions" value="${esc(RP.q)}" data-rp-q aria-label="Search permissions" style="max-width:320px;margin-bottom:10px">
    ${permEditor(d.perms, { locked })}
  </section></div>`;
}
function rpToggle(perms, key, on) {
  if (on) { const add = k => { perms.add(k); (REQUIRES[k] || []).forEach(add); }; add(key); }
  else { const rm = k => { perms.delete(k); NEEDED_BY(k).forEach(x => perms.has(x) && rm(x)); }; rm(key); }
}
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('.rp-wrap')) return;
  const tpl = RP.scope === 'platform' && ui.stab === 'platform';
  if (t.matches('[data-rp-sel]')) {
    if (tpl) { PT.sel = +t.value; render(); return; }
    if (rpDirty() && !confirm('Discard the unsaved changes of this role?')) { t.value = RP.sel; return; }
    RP.sel = +t.value; RP.draft = null; render(); return;
  }
  const d = tpl ? PT.cur() : rpDraft(); if (!d) return;
  if (t.matches('[data-rp-perm]')) { rpToggle(d.perms, t.dataset.rpPerm, t.checked); if (tpl) PT.dirty = true; render(); }
  if (t.matches('[data-rp-group]')) { const g = PERMS.groups.find(x => x.key === t.dataset.rpGroup); g.perms.forEach(p => (tpl || can(p.key)) && rpToggle(d.perms, p.key, t.checked)); if (tpl) PT.dirty = true; render(); }
});
document.addEventListener('input', e => {
  const t = e.target; if (!t.closest || !t.closest('.rp-wrap')) return;
  const tpl = RP.scope === 'platform' && ui.stab === 'platform';
  if (t.matches('[data-rp-q]')) { RP.q = t.value; const pos = t.selectionStart; render(); const n = document.querySelector('[data-rp-q]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { /* ignore */ } } }
  if (t.matches('[data-rp-desc]')) { const d = tpl ? PT.cur() : rpDraft(); if (d) { d.description = t.value; if (tpl) PT.dirty = true; } }
});
async function rpAct(act) {
  const r = rpRole(), d = rpDraft();
  const done = async (res, msg, sel) => { if (!res.ok) { toast(res.message, 'err'); return; } toast(msg); if (sel) RP.sel = sel; RP.draft = null; WSD.admin = null; await loadRoles(true); };
  if (act === 'rp-save') return done(await API.company.saveRole({ id: r.id, name: r.name, description: d.description, perms: [...d.perms] }), `“${r.name}” saved`);
  if (act === 'rp-saveas') {
    const name = await promptBox('Save as new role', 'Name of the new role', `${r.name} (copy)`); if (!name) return;
    const res = await API.company.saveRole({ name, description: d.description, perms: [...d.perms].filter(can) });
    return done(res, `Role “${name}” created`, res.id);
  }
  if (act === 'rp-rename') {
    const name = await promptBox('Rename role', 'New name', r.name); if (!name || name === r.name) return;
    return done(await API.company.saveRole({ id: r.id, name, description: d.description, perms: r.perms }), 'Role renamed');
  }
  if (act === 'rp-delete') {
    if (r.users) { await infoBox('This role is in use', `${plural(r.users, 'member')} use${r.users === 1 ? 's' : ''} “${esc(r.name)}”. Give them another role in Users & Invitations first, then delete it.`); return; }
    if (!await confirmBox(`Delete “${esc(r.name)}”?`, 'The role is removed from this company. This can’t be undone.', 'Delete role')) return;
    return done(await API.company.deleteRole(r.id), 'Role deleted', (RP.roles.find(x => x.id !== r.id && !x.protected) || RP.roles[0]).id);
  }
  if (act === 'rp-reset') {
    if (!await confirmBox(`Reset “${esc(r.name)}”?`, 'Its permissions and description go back to the platform defaults for this role. Members keep the role.', 'Reset to default')) return;
    return done(await API.company.resetRole(r.id), 'Role reset to its defaults');
  }
}
function promptBox(title, label, value) {
  return new Promise(res => {
    openModal(`<form data-pbox><div class="m-head"><div><h2>${esc(title)}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>${fld(label, `<input class="in" name="v" value="${esc(value || '')}" maxlength="80" required>`)}<div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">OK</button></div></form>`, { focus: 'input[name=v]' });
    const f = document.querySelector('form[data-pbox]');
    f.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const v = f.elements.v.value.trim(); closeModal(true); res(v || null); }, { capture: true, once: true });
    const obs = setInterval(() => { if (!document.body.contains(f)) { clearInterval(obs); res(null); } }, 300);
  });
}

/* ----- Platform (Platform Owner only) ----- */
const PT = { sel: 0, tpl: null, dirty: false, cur() { return this.tpl && this.tpl[this.sel]; } };
function settingsPlatform() {
  if (!WSD.plat) { setTimeout(() => refreshWSD(true), 0); return `<p class="${WSD.platErr ? 'od' : 'note'}">${esc(WSD.platErr || 'Loading…')}</p>`; }
  setTimeout(() => refreshWSD(), 0);
  const L = WSD.plat, cur = SY.company ? SY.company.id : null;
  if (!PT.tpl || !PT.dirty) PT.tpl = L.roleTemplates.map(r => ({ ...r, perms: new Set(r.perms) }));
  const stat = s => ({ pending: '<span class="ok-t">Pending</span>', used: '<span class="muted">Used</span>', expired: '<span class="od">Expired</span>', revoked: '<span class="od">Revoked</span>' })[s] || s;
  let h = `<div class="sgrid ws-grid"><p class="notice span2"><span><b>Platform administration.</b> Only your account (Platform Owner) sees this tab. It is not a company role: no company administrator can see, grant or copy it.</span></p>
  <section class="panelbox span2"><h2>Companies</h2><div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Company</th><th>Owners</th><th>Members</th><th>Projects</th><th>Created</th><th>Status</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${L.companies.map(c => `<tr><td><b>${esc(c.name)}</b>${c.id === cur ? ' <span class="chip c-a">current</span>' : ''}</td><td class="mono">${esc(c.owners || '—')}</td><td>${c.members}</td><td>${c.projects}</td>
      <td>${esc(fmtStamp(c.createdAt))}${c.createdBy ? `<div class="hint">${esc(c.createdBy)}${c.fromCode ? ` · code #${c.fromCode}` : ''}</div>` : ''}</td>
      <td>${c.status === 'active' ? '<span class="ok-t">Active</span>' : `<span class="od">Suspended</span><div class="hint">${esc(fmtStamp(c.suspendedAt))}</div>`}</td>
      <td class="act">${c.id !== cur ? `<button class="btn sm" data-dact="pf-open" data-id="${c.id}">Open</button> ` : ''}${c.status === 'active' ? `<button class="btn sm ghost" data-dact="pf-suspend" data-id="${c.id}">Suspend</button>` : `<button class="btn sm ghost" data-dact="pf-reactivate" data-id="${c.id}">Reactivate</button>`}</td></tr>`).join('')}
  </tbody></table></div><p class="hint">Suspending a company blocks its members immediately (also open sessions) without deleting anything. You can still open it.</p></section>
  <section class="panelbox span2"><h2>Company creation codes</h2>
    <p class="note" style="margin:0 0 8px">Generate a link for someone to create their own company: they create an account (or sign in) and become its Company Owner. The link never gives platform access. Single use; you can revoke it while pending.</p>
    <form data-dform="pf-code" class="fgrid">${fld('Only for this email (optional)', '<input class="in" type="email" name="email" maxlength="190" autocomplete="off">')}${fld('Valid for (days)', '<input class="in" type="number" name="days" min="1" max="90" value="14">')}${fld('Note (optional)', '<input class="in" name="note" maxlength="200">')}<div class="fld"><span class="lb">&nbsp;</span><button class="btn primary">Generate link</button></div></form>
    ${L.codes.length ? `<div class="twrap" style="margin-top:10px"><table class="tbl ua-tbl"><thead><tr><th>#</th><th>For</th><th>Status</th><th>Created</th><th>Expires</th><th>Used by</th><th>Company</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
      ${L.codes.map(k => `<tr><td>${k.id}</td><td>${esc(k.email || 'anyone with the link')}${k.note ? `<div class="hint">${esc(k.note)}</div>` : ''}</td><td>${stat(k.status)}</td><td>${esc(fmtStamp(k.createdAt))}<div class="hint">${esc(k.createdBy || '')}</div></td><td>${esc(fmtStamp(k.expiresAt))}</td>
        <td>${esc(k.usedBy || '—')}${k.usedAt ? `<div class="hint">${esc(fmtStamp(k.usedAt))}</div>` : ''}</td><td>${esc(k.companyName || '—')}</td><td class="act">${k.status === 'pending' ? `<button class="btn sm ghost" data-dact="pf-revoke" data-id="${k.id}">Revoke</button>` : ''}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="hint">No codes yet.</p>'}</section>
  <section class="panelbox span2"><h2>Defaults for new companies</h2>
    <p class="note">New companies get <b>independent copies</b> of these roles and of the default configuration. Changing the defaults never changes existing companies.</p>
    <div class="data-actions" style="margin-bottom:12px"><span>Configuration: ${L.configTemplate ? `<b>copy of a company</b> (${L.configTemplate.records} records, ${esc(fmtStamp(L.configTemplate.updatedAt))})` : '<b>built-in Flowlace defaults</b>'}</span>
      <button class="btn sm" data-dact="pf-cfg-save">Use ${esc(SY.company ? SY.company.name : 'this company')}’s settings</button>${L.configTemplate ? '<button class="btn sm ghost" data-dact="pf-cfg-clear">Back to built-in defaults</button>' : ''}</div>
    <p class="hint">“Settings” = phases & milestones, disciplines, professional roles, project teams, project defaults, appearance and the company workflow. Never projects, tasks, people or other real data.</p>
    ${platformRoleEditor()}
  </section></div>`;
  return h;
}
function platformRoleEditor() {
  const r = PT.cur() || PT.tpl[0]; if (!r) return '';
  if (!PT.cur()) PT.sel = 0;
  RP.scope = 'platform';
  return `<div class="rp-wrap" style="margin-top:12px"><div class="rp-side"><h3 style="margin:0 0 8px">Default roles</h3>
    ${fld('Role', `<select class="in" data-rp-sel>${PT.tpl.map((x, i) => `<option value="${i}"${i === PT.sel ? ' selected' : ''}>${esc(x.name)}${x.protected ? ' (protected)' : ''}</option>`).join('')}</select>`)}
    ${fld('Description', `<textarea class="in" rows="3" maxlength="500" data-rp-desc${r.protected ? ' disabled' : ''}>${esc(r.description || '')}</textarea>`)}
    ${PT.dirty ? '<p class="rp-dirty">Unsaved changes</p>' : ''}
    <div class="rp-actions"><button class="btn primary" data-dact="pt-save"${PT.dirty ? '' : ' disabled'}>Save defaults</button><button class="btn" data-dact="pt-add">Add role</button>${!r.protected ? '<button class="btn ghost" data-dact="pt-rename">Rename</button>' : ''}${!r.protected && !r.key ? '<button class="btn ghost" data-dact="pt-del">Remove</button>' : ''}${PT.dirty ? '<button class="btn ghost" data-dact="pt-undo">Discard</button>' : ''}</div></div>
    <div>${permEditor(r.perms, { locked: r.protected, all: true })}</div></div>`;
}
async function ptAct(act, id) {
  const L = WSD.plat;
  if (act === 'pf-open') { switchCompany(+id); return; }
  if (act === 'pf-suspend' || act === 'pf-reactivate') {
    const c = L.companies.find(x => x.id === +id);
    if (act === 'pf-suspend' && !await confirmBox(`Suspend ${esc(c.name)}?`, 'Its members lose access immediately (also open sessions). Nothing is deleted; you can reactivate it at any time.', 'Suspend')) return;
    const r = await API.platform.setCompanyStatus(+id, act === 'pf-suspend' ? 'suspended' : 'active');
    if (!r.ok) toast(r.message, 'err'); else toast(act === 'pf-suspend' ? 'Company suspended' : 'Company reactivated');
    refreshWSD(true); return;
  }
  if (act === 'pf-revoke') { if (!await confirmBox('Revoke this code?', 'The link stops working.', 'Revoke')) return; const r = await API.platform.revokeCode(+id); if (!r.ok) toast(r.message, 'err'); else toast('Code revoked'); refreshWSD(true); return; }
  if (act === 'pf-cfg-save') {
    if (!await confirmBox('Use these settings for new companies?', `New companies will start with a copy of the settings of ${esc(SY.company.name)} (catalogues, defaults, appearance and workflow — never projects, tasks or people). Existing companies don’t change.`, 'Use these settings')) return;
    const r = await API.platform.saveConfigTemplate(); if (!r.ok) toast(r.message, 'err'); else toast(`Default configuration saved (${r.records} records)`); refreshWSD(true); return;
  }
  if (act === 'pf-cfg-clear') { const r = await API.platform.clearConfigTemplate(); if (!r.ok) toast(r.message, 'err'); else toast('New companies will use the built-in defaults'); refreshWSD(true); return; }
  if (act === 'pt-save') {
    const r = await API.platform.saveRoleTemplates(PT.tpl.map(x => ({ key: x.key || null, name: x.name, description: x.description || '', perms: [...x.perms] })));
    if (!r.ok) { toast(r.message, 'err'); return; }
    PT.dirty = false; toast('Defaults for new companies saved'); refreshWSD(true); return;
  }
  if (act === 'pt-undo') { PT.dirty = false; PT.tpl = null; render(); return; }
  if (act === 'pt-add') { const n = await promptBox('Add a default role', 'Name', 'New role'); if (!n) return; PT.tpl.push({ key: null, name: n, description: '', protected: false, perms: new Set() }); PT.sel = PT.tpl.length - 1; PT.dirty = true; render(); return; }
  if (act === 'pt-rename') { const r = PT.cur(); const n = await promptBox('Rename default role', 'Name', r.name); if (!n) return; r.name = n; PT.dirty = true; render(); return; }
  if (act === 'pt-del') { PT.tpl.splice(PT.sel, 1); PT.sel = 0; PT.dirty = true; render(); }
}

function infoBox(title, html) { return new Promise(res => { if (confirmResolve) { const r = confirmResolve; confirmResolve = null; r(false); } openModal(`<div class="m-head"><div><h2>${title}</h2></div></div><div class="cmsg">${html}</div><div class="m-actions"><button class="btn primary" data-act="cf-choice" data-v="ok">OK</button></div>`); confirmResolve = () => res(true); }); }
function waitIdle(ms = 8000) { return new Promise(res => { const t0 = Date.now(); const k = setInterval(() => { if ((!SY.inflight && !SY.timer && !SY.dirty) || Date.now() - t0 > ms) { clearInterval(k); res(!SY.inflight && !SY.timer); } }, 60); }); }
function busyModal(title, text) { openModal(`<div class="m-head"><div><h2>${esc(title)}</h2></div></div><p class="busy-p"><span class="spin" aria-hidden="true"></span> ${esc(text)}</p>`); }
async function beforeLeaving(what) {
  if (SY.inflight || SY.timer) await waitIdle(4000);
  const n = unsavedCount();
  if (!n) return true;
  return confirmBox('Some changes are not saved', `${plural(n, 'change')} ${n === 1 ? 'has' : 'have'} not been saved on the server yet (${esc(saveText())}). If you ${what} now, they are kept only in this browser and offered again when you sign in here.`, 'Continue anyway');
}

async function wsAct(a) {
  const act = a.dataset.dact, id = a.dataset.id;
  if (act.startsWith('rp-')) return rpAct(act);
  if (act.startsWith('pf-') || act.startsWith('pt-')) return ptAct(act, id);
  switch (act) {
    case 'save-status': if (['saved', 'saving'].includes(SY.state)) { go('settings'); ui.stab = 'data'; prefs.stab = 'data'; render(); } else retrySave(); return;
    case 'retry': retrySave(); return;
    case 'discard-unsaved': discardUnsaved(); return;
    case 'sign-in': askSignIn(); return;
    case 'resign-later': signInOpen = false; closeModal(true); return;
    case 'conflicts': openConflicts(); return;
    case 'conflicts-apply': applyConflictChoices(); return;
    case 'conflicts-later': closeModal(true); updateBanner(); return;
    case 'rejected': openRejected(); return;
    case 'rejected-discard': discardRejected(); return;
    case 'modal-close': closeModal(); return;
    case 'reload': if (SY.started) savePendingFile(true); location.reload(); return;
    case 'refresh': refreshWSD(true); return;
    case 'ws-test': {
      WSD.test = { ok: true, text: 'Testing…' }; render();
      const r = await API.workspace.testConnection();
      WSD.test = r.ok ? { ok: true, text: `Connected to ${location.host} in ${r.ms} ms${r.https ? ' over HTTPS' : ' — not encrypted (HTTP)'}; signed in as ${r.user.name}.` } : { ok: false, text: r.message || 'The test failed.' };
      render(); return;
    }
    case 'ws-rename':
      openModal(`<form data-dform="ws-rename"><div class="m-head"><div><h2>Rename company</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>${fld('Name', `<input class="in" name="name" value="${esc(SY.ws ? SY.ws.name : '')}" maxlength="120" required>`)}<div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Rename</button></div></form>`, { focus: 'input[name=name]' });
      return;
    case 'me-name':
      openModal(`<form data-dform="me-name"><div class="m-head"><div><h2>Your name</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>${fld('Name', `<input class="in" name="name" value="${esc(SY.user.name)}" maxlength="120" required>`)}<p class="err" id="me-err" role="alert"></p><div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Save</button></div></form>`, { focus: 'input[name=name]' });
      return;
    case 'pw-change':
      openModal(`<form data-dform="pw"><div class="m-head"><div><h2>Change my password</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div><div class="fgrid">${fld('Current password', '<input class="in" type="password" name="current" autocomplete="current-password" required>')}${fld('New password', '<input class="in" type="password" name="password" autocomplete="new-password" minlength="10" required>')}${fld('Repeat the new password', '<input class="in" type="password" name="password2" autocomplete="new-password" minlength="10" required>')}</div><p class="hint">At least 10 characters. Other devices signed in to your account will have to sign in again.</p><p class="err" id="pw-err" role="alert"></p><div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Change password</button></div></form>`, { focus: 'input[name=current]' });
      return;
    case 'sign-out': {
      if (!await beforeLeaving('sign out')) return;
      await API.account.signOut(); location.replace(location.pathname); return;
    }
    case 'export-json': exportData(); return;
    case 'import-json': { const f = document.getElementById('imp-file'); if (f) { f.value = ''; f.click(); } return; }
    case 'manual-close': closeModal(true); refreshWSD(true); return;
    case 'copy-link': { const i = document.getElementById('manual-link'); if (!i) return; i.select(); try { await navigator.clipboard.writeText(i.value); toast('Link copied'); } catch (e) { document.execCommand('copy'); toast('Link copied'); } return; }
    case 'ua-user': accessModal('user', id); return;
    case 'ua-proj': accessModal('proj', id); return;
    case 'ua-deact': case 'ua-react': {
      const u = WSD.admin && WSD.admin.members.find(x => x.id === +id); if (!u) return;
      const on = act === 'ua-react';
      if (!on && !await confirmBox(`Deactivate ${esc(u.name)} in ${esc(WSD.admin.company.name)}?`, `${esc(u.email)} loses access to this company immediately (also open sessions). Their account, password and other companies are not affected. Their project access is kept for a possible reactivation.`, 'Deactivate')) return;
      const r = await API.company.setStatus(u.id, on);
      if (!r.ok) { toast(r.message, 'err'); return; }
      toast(on ? `${u.name} can work in this company again` : `${u.name} was deactivated in this company`); refreshWSD(true); return;
    }
    case 'inv-resend': {
      const r = await API.company.resend(+id);
      if (!r.ok) toast(r.message, 'err'); else toast(r.mail && r.mail.mode === 'outbox' ? 'New invitation link created (not emailed). The previous link no longer works.' : 'New invitation sent. The previous link no longer works.');
      if (r.manualLink) showManualLink(r.manualLink); else refreshWSD(true);
      return;
    }
    case 'inv-revoke': {
      if (!await confirmBox('Revoke this invitation?', 'The link in the email stops working. You can invite the same address again later.', 'Revoke')) return;
      const r = await API.company.revoke(+id); if (!r.ok) toast(r.message, 'err'); else toast('Invitation revoked'); refreshWSD(true); return;
    }
    case 'ua-audit': {
      const r = await API.company.audit(); if (!r.ok) { toast(r.message, 'err'); return; }
      openModal(`<div class="m-head"><div><h2>Security log</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div><div class="twrap" style="max-height:60vh;overflow:auto"><table class="tbl"><thead><tr><th>When</th><th>Account</th><th>Event</th><th>Detail</th><th>IP</th></tr></thead><tbody>${r.log.map(x => `<tr><td>${esc(fmtStamp(x.at))}</td><td class="mono">${esc(x.email || '—')}</td><td>${esc(x.action)}</td><td>${esc(x.detail || '')}</td><td class="mono">${esc(x.ip || '')}</td></tr>`).join('')}</tbody></table></div>`);
      return;
    }
  }
}

async function wsForm(form) {
  const k = form.dataset.dform, F = form.elements;
  const checked = n => [...form.querySelectorAll(`input[name=${n}]:checked`)].map(c => c.value);
  if (k === 'resign') return submitResign(form);
  if (k === 'ws-rename') { const r = await API.company.rename(F.name.value.trim()); if (!r.ok) { toast(r.message, 'err'); return; } if (SY.ws) SY.ws.name = r.name; if (SY.company) SY.company.name = r.name; closeModal(true); toast('Company renamed'); companyBar(); refreshWSD(true); render(); return; }
  if (k === 'me-name') { const r = await API.account.profile(F.name.value.trim()); if (!r.ok) { document.getElementById('me-err').textContent = r.message; return; } SY.user.name = r.name; closeModal(true); toast('Name changed'); render(); return; }
  if (k === 'pw') {
    const err = document.getElementById('pw-err');
    if (F.password.value !== F.password2.value) { err.textContent = 'The new passwords are different.'; return; }
    const r = await API.account.changePassword(F.current.value, F.password.value);
    if (!r.ok) { err.textContent = r.message; return; }
    closeModal(true); toast('Password changed. Other devices must sign in again.'); return;
  }
  if (k === 'invite') {
    const err = document.getElementById('inv-err'); err.textContent = '';
    const email = F.email.value.trim(), roleId = +F.roleId.value, role = WSD.admin.roles.find(x => x.id === roleId), pids = role && role.protected ? [] : checked('pid');
    if (!email) { err.textContent = 'Enter an email address.'; return; }
    if (!pids.length && !(role && role.protected) && !await confirmBox('No projects selected', 'The person will be able to sign in but won’t see any project until you give access. Send the invitation anyway?', 'Send')) return;
    const btn = form.querySelector('button.primary'); btn.disabled = true; btn.textContent = 'Sending…';
    const r = await API.company.invite(email, F.name.value.trim(), roleId, pids);
    btn.disabled = false; btn.textContent = 'Send invitation';
    if (!r.ok) { err.textContent = r.message; refreshWSD(true); return; }
    if (r.existing) toast(r.membershipCreated ? `${email} already had a Flowlace account: added to this company as ${role.name}.` : r.added ? `${email}: ${plural(r.added, 'project')} added.` : `${email} already had access to those projects.`);
    else if (r.mail && r.mail.mode === 'outbox') toast(`Invitation for ${email} created — it was NOT emailed (no email service configured).`);
    else toast(`Invitation sent to ${email}`);
    form.reset();
    if (r.manualLink) showManualLink(r.manualLink, email); else refreshWSD(true);
    return;
  }
  if (k === 'ua-user' || k === 'ua-proj') {
    const r = k === 'ua-user' ? await API.company.setMemberAccess(+form.dataset.id, checked('pid')) : await API.company.setProjectAccess(form.dataset.id, checked('uid').map(Number));
    if (!r.ok) { document.getElementById('ua-err').textContent = r.message; return; }
    closeModal(true); toast('Access saved'); refreshWSD(true); return;
  }
  if (k === 'mail-test') {
    const r = await API.company.mailTest(F.to.value.trim());
    if (!r.ok) toast(r.message, 'err'); else toast(r.mail.mode === 'outbox' ? 'Test email saved in the development outbox (not sent).' : 'Test email sent. Check the inbox (and the spam folder).');
  }
  if (k === 'pf-code') {
    const r = await API.platform.createCode(F.email.value.trim(), +F.days.value || 14, F.note.value.trim());
    if (!r.ok) { toast(r.message, 'err'); return; }
    form.reset(); refreshWSD(true);
    showManualLink(r.link, null, `Company link #${r.id}`, `Send this link to the person who will create the company${F.email.value ? '' : ''}. It works once${r.mail && r.mail.ok ? ' (it was also emailed)' : ''}, and it is shown only now. It never gives access to the platform administration.`);
  }
}

document.addEventListener('change', e => {
  if (e.target && e.target.id === 'imp-file') {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 60 * 1024 * 1024) { toast('That file is too large to import.', 'err'); return; }
    const rd = new FileReader();
    rd.onload = () => importText(String(rd.result || ''), { name: f.name });
    rd.onerror = () => toast('The file could not be read.', 'err');
    rd.readAsText(f);
  }
});

const IMP = { replace: false };
/* the hidden creation number (seq) is renumbered by the workspace when two records share it: not a real difference */
function sameButSeq(j, it) { if (!('seq' in it)) return false; const a = JSON.parse(j); delete a.seq; const b = Object.assign({}, it); delete b.seq; return MS.canon(a) === MS.canon(b); }

/* JSON copy of what this user can see, in the Flowlace export format (desktop and web import it). */
function exportData() {
  const json = JSON.stringify({ app: 'alphazeta-project-planner', version: 4, exportedAt: new Date().toISOString(), workspace: SY.ws ? { id: SY.ws.id, name: SY.ws.name } : null, data: S }, null, 2);
  const name = `${(String(SY.ws && SY.ws.name || 'flowlace').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'flowlace')}-export-${dn2iso(todayDN())}.json`;
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(`Downloaded ${name}`);
}

/* Imports a JSON export (HTML version or another workspace) into this workspace: validated, summarised, applied in
   one transaction, without duplicates (same identifier = same record) and without deleting anything. */
async function importText(text, src) {
  if (!can('data.import')) { toast('Your role doesn’t allow importing data.', 'err'); return false; }
  let obj; try { obj = JSON.parse(text); } catch (e) { await infoBox('This file can’t be imported', '<p>It is not valid JSON. Export the backup again from the HTML version (Settings → Data &amp; backup → Export backup).</p>'); return false; }
  const d = obj && obj.data ? obj.data : obj;
  const problem = !d || typeof d !== 'object' ? 'It is empty.' : !Array.isArray(d.projects) || !Array.isArray(d.deliverables) || !Array.isArray(d.phases) ? 'Projects, deliverables or phases are missing: it doesn’t look like a Flowlace export.' : d.tasks != null && !Array.isArray(d.tasks) ? 'The task list is damaged.' : null;
  if (problem) { await infoBox('This file can’t be imported', `<p>${problem}</p><p>Nothing was changed.</p>`); return false; }
  if (SY.inflight || SY.timer || unsavedCount()) { await waitIdle(5000); if (unsavedCount()) { toast('Wait until your current changes are saved, then import.', 'err'); return false; } }
  const iss = relIssues(d);
  const nd = normalize(JSON.parse(JSON.stringify(d)));
  const rows = [], plan = [];
  const LBL = { people: 'People', phases: 'Phases', services: 'Disciplines', projects: 'Projects', deliverables: 'Deliverables', tasks: 'Tasks', projectPhases: 'Project phases', projectTeams: 'Project teams', assignments: 'Planned hours', capacityOverrides: 'Capacity changes' };
  let nNew = 0, nSame = 0, nDiff = 0;
  for (const c of MS.COLLECTIONS) {
    let a = 0, s = 0, df = 0;
    for (const it of nd[c] || []) {
      const b = SY.base.get(SKEY(c, it.id));
      if (!b || b.j === null) { a++; plan.push({ c, it, kind: 'new' }); }
      else if (b.j === MS.canon(it) || sameButSeq(b.j, it)) s++;
      else { df++; plan.push({ c, it, kind: 'diff' }); }
    }
    if (a + s + df) rows.push(`<tr><td>${LBL[c] || c}</td><td class="num">${a}</td><td class="num">${s}</td><td class="num">${df}</td></tr>`);
    nNew += a; nSame += s; nDiff += df;
  }
  const singles = MS.SINGLETONS.filter(c => d[c] != null && nd[c] != null);
  const singlePlan = [];
  // an empty workflow standard (a new workspace has one) is simply filled from the file
  const blank = (c, v) => v == null || (c === 'workflow' && !(v.steps || []).length) || (c === 'workflowDraft' && !(v.steps || []).length);
  for (const c of singles) { const b = SY.base.get(SKEY(c, MS.SINGLETON_ID)); const j = MS.canon(nd[c]); if (!b || b.j === null || blank(c, JSON.parse(b.j))) { if (!b || b.j !== j) singlePlan.push({ c, kind: 'new' }); } else if (b.j !== j) singlePlan.push({ c, kind: 'diff' }); }
  // a workspace without projects only has the standard configuration: the file's version is suggested
  const fresh = !S.projects.some(p => SY.base.has(SKEY('projects', p.id)));
  const pv = (Array.isArray(d.views) ? d.views : []).filter(v => v && v.id && !(S.views || []).some(x => x.id === v.id));
  const pf = (Array.isArray(d.favorites) ? d.favorites : []).filter(v => v && v.id && !(S.favorites || []).some(x => x.id === v.id));
  if (!nNew && !nDiff && !singlePlan.length && !pv.length && !pf.length) {
    await infoBox('Nothing to import', `<p>Everything in <span class="mono">${esc(src && src.name || 'the file')}</span> is already in this workspace (${plural(nSame, 'record')} with the same identifiers and content). Nothing was changed.</p>`);
    return false;
  }
  const html = `<p><span class="mono">${esc(src && src.name || 'Pasted text')}</span>${obj.exportedAt ? `, exported ${esc(fmtStamp(obj.exportedAt))}` : ''}${obj.app ? ` from ${obj.app === 'alphazeta-project-planner' ? 'Flowlace' : esc(obj.app)}` : ''}.</p>
    <div class="twrap"><table class="tbl imp-tbl"><thead><tr><th></th><th class="num">New</th><th class="num">Already here</th><th class="num">Different here</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
    ${singlePlan.length ? `<p class="note">Settings in the file: ${singlePlan.map(s => `${MS.recordLabel(s.c, null)}${s.kind === 'diff' ? ' (different here)' : ''}`).join(', ')}.</p>` : ''}
    ${pv.length || pf.length ? `<p class="note">${plural(pv.length, 'saved view')} and ${plural(pf.length, 'favorite')} are added to <b>your</b> personal views.</p>` : ''}
    ${iss.length ? `<p class="warnt"><b>${plural(iss.length, 'broken link')} in the file</b> (repaired while importing): ${iss.slice(0, 4).map(esc).join('; ')}${iss.length > 4 ? '…' : ''}</p>` : ''}
    ${nDiff || singlePlan.some(s => s.kind === 'diff') ? `<fieldset class="imp-opt"><legend>Records that exist here with different content</legend><label class="chk block"><input type="radio" name="imp-diff" value="keep" data-dchg="imp-diff"${fresh ? '' : ' checked'}> Keep the version in this workspace${fresh ? '' : ' (recommended)'}</label><label class="chk block"><input type="radio" name="imp-diff" value="replace" data-dchg="imp-diff"${fresh ? ' checked' : ''}> Replace it with the version in the file${fresh ? ' (recommended: this workspace has no projects yet, only the standard phases and disciplines)' : ''}</label></fieldset>` : ''}
    <p class="hint">Records that are only in this workspace are never deleted. Everything is saved in one step: if any part fails, nothing is imported. Everyone connected sees the result.</p>`;
  IMP.replace = fresh;
  const ok = await choiceBox('Import this file?', html, [{ v: 'go', l: 'Import', c: 'primary' }]);
  if (ok !== 'go') return false;
  const replace = IMP.replace;
  const before = JSON.stringify(S);
  let added = 0, replaced = 0;
  for (const p of plan) { if (p.kind === 'new' || replace) { localPut(p.c, p.it.id, p.it); p.kind === 'new' ? added++ : replaced++; } }
  for (const s of singlePlan) if (s.kind === 'new' || replace) S[s.c] = nd[s.c];
  if (pv.length) S.views.push(...pv); if (pf.length) S.favorites.push(...pf);
  // make the merged data consistent the same way the application does on load
  S = normalize(JSON.parse(JSON.stringify(S)));
  if (!S.workflow) S.workflow = emptyStd();
  busyModal('Importing', 'Saving in the workspace…');
  const { ops, sent } = buildOps();
  SY.inflight = { opId: newOpId(), ops, sent }; SY.dirty = false; clearTimeout(SY.timer); SY.timer = null;
  await sendInflight();
  closeModal(true);
  if (SY.state === 'saved') {
    schedulePersonal(); render();
    toast(`Imported: ${plural(added, 'new record')}${replaced ? `, ${replaced} replaced` : ''}${nSame ? `, ${nSame} already here` : ''}`);
    return true;
  }
  if (SY.state === 'failed') {
    // nothing was applied in the workspace (one transaction): go back to what was there before
    S = JSON.parse(before); SY.rejected = null; SY.inflight = null; setState('saved'); render();
    toast('The import failed and nothing was changed: ' + (SY.error || ''), 'err');
  }
  render(); return false;
}


document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-dact]'); if (a && !a.closest('#ms-start')) { e.preventDefault(); wsAct(a); } });
document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('form[data-dform]'); if (f) { e.preventDefault(); e.stopPropagation(); wsForm(f); } }, true);
document.addEventListener('change', e => { const el = e.target.closest && e.target.closest('[data-dchg]'); if (el && el.dataset.dchg === 'imp-diff') IMP.replace = el.value === 'replace' && el.checked; });
/* opening a Settings tab always shows fresh users / platform data */
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-act=stab]'); if (t) { WSD.at = 0; if (t.dataset.v === 'roles') RP.roles = null; } }, true);

/* ===== web/w05-people.js ===== */
/* ---------- web: assignee pickers offer only people who may work on that project ----------
   Replaces personPicker() of the copied interface (same arguments). A person is offered when they are active and,
   if linked to a Flowlace account, that account is an active member of this company with access to the project.
   People without an account (planning resources) stay assignable as before. The server checks the same rule. */
function pickerProjectId(attrs) {
  const m = String(attrs || '').match(/data-ent="(\w+)" data-id="([^"]+)"/);
  if (!m) return null;
  if (m[1] === 'p') return m[2];
  if (m[1] === 't') { const t = S.tasks.find(x => x.id === m[2]); return t ? t.projectId : null; }
  if (m[1] === 'd') { const d = S.deliverables.find(x => x.id === m[2]); return d ? d.projectId : null; }
  return null;
}
function personAssignable(p, pid) {
  if (!p || p.active === false) return false;
  if (!p.userId) return true;
  const m = (SY.team || []).find(x => x.id === p.userId);
  if (!m) return false;
  return !pid || m.projects === null || m.projects.includes(pid);
}
function personPicker(id, value, attrs, inheritName, cls) {
  const pid = pickerProjectId(attrs);
  let o = inheritName !== undefined ? `<option value="">Project PM${inheritName ? ` (${esc(inheritName)})` : ''}</option>` : `<option value="">Unassigned</option>`;
  const list = S.people.filter(p => personAssignable(p, pid) || p.id === value).sort((a, b) => a.name.localeCompare(b.name));
  o += list.map(p => `<option value="${p.id}"${p.id === value ? ' selected' : ''}${personAssignable(p, pid) ? '' : ' disabled'}>${esc(p.name)}${personAssignable(p, pid) ? '' : ' (no access)'}</option>`).join('');
  if (can('resources.manage')) o += `<option value="__new">+ Add person…</option>`;
  return `<span class="pp"><select id="${id}" class="person-select ${cls || ''}" data-prev="${esc(value || '')}" ${attrs || ''}>${o}</select><span class="pp-new" hidden><input type="text" placeholder="Full name" aria-label="New person name" maxlength="60"><button type="button" class="btn sm primary" data-act="pp-add">Add</button><button type="button" class="btn sm ghost" data-act="pp-cancel">Cancel</button></span></span>`;
}

/* ===== web/w09-boot.js ===== */
/* ---------- web: start-up and live updates ----------
   1. A link from an email (?invite= / ?reset=) opens its screen; otherwise the session is checked.
   2. Signed in: the visible part of the workspace and the user's personal settings are loaded from the server
      (so the same data, layouts and preferences appear on any device), then the application starts.
   3. Changes by others arrive by polling the server (shared hosting has no push); a change of the user's access
      (project added/removed, role) or a restore reloads the data. */
ui.view = 'starting';
ui.winStart = todayDN(); ui.phOpen = new Set(); ui.suggest = {}; ui.stab = 'phases';
setInterval(() => { const t = todayDN(); if (t !== window.__azDay) { window.__azDay = t; if (SY.started && !userIsBusy()) render(); } }, 60000);
window.__azDay = todayDN();
document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('phcard')) { d.open ? ui.phOpen.add(d.dataset.ph) : ui.phOpen.delete(d.dataset.ph); } }, true);
listenWorkspace();

const WEB = { accessKey: null, poll: null, polling: false, reloading: false };

/* The person, company, role and permissions from me / login (re-read from the server at every page load). */
function applyMe(me) {
  SY.user = me.user;
  SY.company = me.company; SY.membership = me.membership; SY.companies = me.companies || [];
  SY.perms = me.membership && (me.membership.owner || me.membership.viaPlatform) ? null : new Set(me.perms || []);
  SY.access = Array.isArray(me.user.projects) ? new Set(me.user.projects) : null;
  SY.team = me.team || [];
  SY.isAdmin = SY.perms === null;
  document.body.classList.toggle('is-member', SY.perms !== null);
  document.body.classList.toggle('is-master', SY.perms === null);
  document.body.classList.toggle('is-platform', !!me.user.platformOwner);
  for (const g of PERMS.groups) for (const p of g.perms) document.body.classList.toggle('no-' + p.key.replace(/\./g, '-'), !can(p.key));
}

async function bootWeb(meRes) {
  if (!meRes.company) { showStart('no-company', { info: meRes }); return; }
  const snap = await API.data.snapshot();
  if (!snap.ok) { if (snap.kind === 'auth') showStart('login'); else if (snap.kind === 'no-company') showStart('no-company', { info: meRes }); else showStart('error', { err: snap.message }); return; }
  const ps = await API.data.getUserState();
  applyMe(meRes);
  SY.ws = Object.assign({}, snap.workspace); SY.conn = { state: 'connected' };
  WEB.accessKey = snap.accessKey;
  const empty = loadFromSnapshot(snap, ps && ps.ok ? ps.data : null);
  memberAdoptLocal();
  PS.last = JSON.stringify({ v: 1, prefs, views: S.views || [], favorites: S.favorites || [] });
  wfBoot(); applyTheme();
  ui.stab = prefs.stab || 'phases'; ui.phOpen = new Set(Array.isArray(prefs.phOpen) ? prefs.phOpen : []);
  hideStart();
  API.setConn('connected');
  setState('saved');
  route();
  companyBar();
  if (empty && can('company.settings')) save();        // the standard configuration of a new company is saved once
  const t = sessionStorageSafe('ms-toast'); if (t) { toast(t); sessionStorageSafe('ms-toast', null); }
  if (SY.access && !SY.access.size && !can('projects.create')) toast('No project has been shared with you yet in this company. Ask a company administrator for access.');
  offerPending();
  startPolling();
}

/* ----- which company: indicator + switcher at the top of the sidebar ----- */
function companyBar() {
  if (!SY.company || !SY.user) return;
  let el = document.getElementById('co-bar');
  const side = document.getElementById('side');
  if (!side) return;
  if (!el) { el = document.createElement('div'); el.id = 'co-bar'; side.insertBefore(el, side.children[1] || null); }
  const co = SY.company || {}, mine = SY.companies || [], via = SY.membership && SY.membership.viaPlatform;
  const others = mine.filter(c => c.id !== co.id);
  el.className = 'co-bar' + (via ? ' via' : '') + (co.status === 'suspended' ? ' susp' : '');
  el.innerHTML = `<div class="co-eyebrow">${via ? 'Administering as Platform Owner' : 'Company'}</div>
    <div class="co-name" title="${esc(co.name || '')}">${esc(co.name || '')}${co.status === 'suspended' ? ' <span class="co-tag">Suspended</span>' : ''}</div>
    <div class="co-role">${esc(via ? 'Full platform access' : (SY.membership && SY.membership.roleName) || '')}</div>
    ${others.length || SY.user.platformOwner ? `<select class="in sm co-switch" aria-label="Switch company" data-co-switch>
      <option value="">Switch company…</option>${others.map(c => `<option value="${c.id}">${esc(c.name)} — ${esc(c.role)}</option>`).join('')}
      ${SY.user.platformOwner ? '<option value="__platform">All companies (Platform)…</option>' : ''}</select>` : ''}`;
}
document.addEventListener('change', async e => {
  const s = e.target.closest && e.target.closest('[data-co-switch]'); if (!s) return;
  const v = s.value; s.value = '';
  if (!v) return;
  if (v === '__platform') { go('settings'); ui.stab = 'platform'; prefs.stab = 'platform'; render(); return; }
  switchCompany(+v);
});
async function switchCompany(id) {
  if (!await beforeLeaving('switch company')) return;
  WEB.reloading = true;
  const r = await API.account.switchCompany(id);
  if (!r.ok) { WEB.reloading = false; toast(r.message, 'err'); return; }
  savePendingFile(true);
  location.hash = 'overview';
  location.reload();
}

/* ----- live updates ----- */
function startPolling() {
  clearTimeout(WEB.poll);
  const every = () => document.hidden ? 30000 : 4000;
  const tick = async () => { await pollOnce(); WEB.poll = setTimeout(tick, every()); };
  WEB.poll = setTimeout(tick, every());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { clearTimeout(WEB.poll); tick(); } });
  window.addEventListener('online', () => { clearTimeout(WEB.poll); tick(); });
}
async function pollOnce() {
  if (WEB.polling || !SY.started || WEB.reloading) return;
  WEB.polling = true;
  try {
    const r = await API.data.changes(SY.seq);
    if (!r.ok) return;                                   // offline / signed out: the connection banner says so
    if (SY.epoch != null && r.epoch !== SY.epoch) { WEB.reloading = true; API.emit('reset', {}); return; }
    if (r.accessKey !== WEB.accessKey) { accessChanged(); return; }
    if (r.records && r.records.length) applyRemote(r.records, null);
    if (r.seq > SY.seq) SY.seq = r.seq;
    if (SY.state === 'offline' || SY.state === 'maintenance') { setState('saved'); if (SY.inflight) sendInflight(); else if (SY.dirty || unsavedCount()) flush(); }
  } finally { WEB.polling = false; }
}
async function accessChanged() {
  WEB.reloading = true;
  await waitIdle(4000);
  savePendingFile(true);
  openModal(`<div class="m-head"><div><div class="eyebrow">Access</div><h2>Your access has changed</h2></div></div><p>The administrator changed which projects you can see. Flowlace reloads the data now${unsavedCount() ? '; your unsaved changes are kept and offered again' : ''}.</p><div class="m-actions"><button class="btn primary" data-dact="reload">Reload</button></div>`);
  setTimeout(() => location.reload(), 4000);
}

(async function startWeb() {
  if (await startFromLink()) return;
  const me = await API.auth.me();
  if (me.ok) { bootWeb(me); return; }
  if (me.kind === 'auth') showStart('login');
  else showStart('error', { err: me.message || 'The server did not answer.' });
})();

/* Actions that need a permission are refused before anything changes on screen (the server refuses them anyway). */
const ACT_PERMS = { 'new-project': 'projects.create', 'side-new-project': 'projects.create', 'dup-project': 'projects.create', 'delete-project': 'projects.delete',
  'archive-project': 'projects.archive', 'restore-project': 'projects.archive', 'wf-import': 'workflows.edit', 'wf-save': 'workflows.publish', 'wf-discard': 'workflows.edit',
  'wf-retire': 'workflows.edit', 'wf-restore': 'workflows.edit', 'wf-move': 'workflows.edit', 'load-examples': '*', 'remove-examples': '*', 'clear-examples': '*' };
document.addEventListener('click', e => {
  if (!SY.started || canAll()) return;
  const a = e.target.closest && e.target.closest('[data-act]');
  const need = a && ACT_PERMS[a.dataset.act];
  if (need && !(need === '*' ? canAll() : can(need))) { e.preventDefault(); e.stopImmediatePropagation(); toast(`Your role doesn’t allow this${need === '*' ? '' : ` (${PERM_LABEL[need]})`}.`, 'err'); }
}, true);

})();
