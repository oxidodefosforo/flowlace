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
