/* CI demo — SVG/HTML grafi (IBCS-prijazni). Vsak vrne HTML niz. */
(function(){
const OTP=window.OTP,F=OTP.F,esc=OTP.esc,T=OTP.T;
const Ch=OTP.Ch={};
const AC='var(--ac)',PY='var(--py)',PL='var(--pl)';
function nice(max,min=0){const span=Math.max(1e-9,max-min);const raw=span/4,p=Math.pow(10,Math.floor(Math.log10(raw)));const f=raw/p;const st=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p;return{max:Math.ceil(max/st)*st,min:Math.floor(min/st)*st,step:st}}
Ch.nice=nice;
const tt=(s)=>`data-tip="${esc(s)}"`;
/* stolpci z IBCS: series:[{vals,kind:'ac'|'py'|'pl'|'line'|'fc',color,name}], labels, fmt, h, W, every, colorAt(i) */
Ch.cols=o=>{const{labels,series,h=190,W=640,fmt=F.nC,every=1}=o;const n=labels.length;
 const all=[];series.forEach(s=>s.vals.forEach(v=>v!=null&&all.push(v)));const mx=Math.max(0,...all),mn=Math.min(0,...all);const sc=nice(mx,mn);
 const x0=o.yAxis===false?4:46,x1=W-6,y0=10,y1=h-24;const bw=(x1-x0)/n;const ys=v=>y1-(v-sc.min)/(sc.max-sc.min)*(y1-y0);
 let g='';for(let v=sc.min;v<=sc.max+1e-9;v+=sc.step){const y=ys(v);g+=`<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="var(--line)" ${Math.abs(v)<1e-9?'stroke="var(--ink3)"':''}/>`;if(o.yAxis!==false)g+=`<text x="${x0-6}" y="${y+4}" text-anchor="end" font-size="10.5" fill="var(--ink3)">${fmt(v)}</text>`}
 const acS=series.filter(s=>s.kind==='ac'||!s.kind),pyS=series.find(s=>s.kind==='py'),plS=series.find(s=>s.kind==='pl'),lines=series.filter(s=>s.kind==='line');
 for(let i=0;i<n;i++){const cx=x0+bw*(i+.5);const w=Math.min(26,bw*.62);
  if(pyS&&pyS.vals[i]!=null){const v=pyS.vals[i];g+=`<rect x="${cx-w/2-w*.28}" y="${Math.min(ys(v),ys(0))}" width="${w}" height="${Math.abs(ys(v)-ys(0))}" fill="${PY}" rx="1.5"/>`}
  let base=0;acS.forEach(s=>{const v=s.vals[i];if(v==null)return;const c=typeof s.color==='function'?s.color(i):s.color||AC;const ya=ys(base+v),yb=ys(base);g+=`<rect x="${cx-w/2+(pyS?w*.14:0)}" y="${Math.min(ya,yb)}" width="${w}" height="${Math.max(.5,Math.abs(ya-yb))}" fill="${c}" rx="1.5"/>`;if(o.stack)base+=v});
  if(plS&&plS.vals[i]!=null){const v=plS.vals[i];g+=`<rect x="${cx-w/2+(pyS?w*.14:0)}" y="${Math.min(ys(v),ys(0))}" width="${w}" height="${Math.abs(ys(v)-ys(0))}" fill="none" stroke="${PL}" stroke-width="1.2" rx="1.5"/>`}
  if(i%every===0||i===n-1)g+=`<text x="${cx}" y="${h-7}" text-anchor="middle" font-size="10.5" fill="var(--ink3)">${esc(labels[i])}</text>`}
 lines.forEach(s=>{let d='';s.vals.forEach((v,i)=>{if(v==null)return;d+=(d&&s.vals[i-1]!=null?'L':'M')+(x0+bw*(i+.5)).toFixed(1)+' '+ys(v).toFixed(1)});g+=`<path d="${d}" fill="none" stroke="${s.color||PY}" stroke-width="${s.w||2}" ${s.dash?'stroke-dasharray="4 3"':''} stroke-linejoin="round" stroke-linecap="round"/>`;
  if(s.dots)s.vals.forEach((v,i)=>{if(v!=null)g+=`<circle cx="${x0+bw*(i+.5)}" cy="${ys(v)}" r="2.6" fill="${s.color||PY}"/>`})});
 if(o.labelsOn){acS.forEach(s=>s.vals.forEach((v,i)=>{if(v==null)return;g+=`<text x="${x0+bw*(i+.5)+(pyS?Math.min(26,bw*.62)*.14:0)}" y="${ys(Math.max(0,v))-4}" text-anchor="middle" font-size="10" fill="var(--ink2)" font-weight="600">${o.labelFmt?o.labelFmt(v):fmt(v)}</text>`}))}
 if(o.tip)for(let i=0;i<n;i++)g+=`<rect x="${x0+bw*i}" y="${y0}" width="${bw}" height="${y1-y0}" fill="transparent" ${tt(o.tip(i))}/>`;
 return `<div class="chart"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(o.aria||'')}">${g}</svg></div>`};
/* črte: series [{vals,color,name,w,dash,area}] */
Ch.line=o=>{const{labels,series,h=200,W=640,fmt=F.nC,every=1}=o;const n=labels.length;
 const all=[];series.forEach(s=>s.vals.forEach(v=>v!=null&&isFinite(v)&&all.push(v)));let mx=Math.max(...all),mn=o.yMin!=null?o.yMin:Math.min(0,...all);if(o.yMax!=null)mx=o.yMax;const sc=nice(mx,mn);
 const x0=48,x1=W-(o.endLabels?70:8),y0=10,y1=h-24;const xs=i=>n===1?(x0+x1)/2:x0+(x1-x0)*i/(n-1);const ys=v=>y1-(v-sc.min)/(sc.max-sc.min)*(y1-y0);
 let g='';for(let v=sc.min;v<=sc.max+1e-9;v+=sc.step){const y=ys(v);g+=`<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${x0-6}" y="${y+4}" text-anchor="end" font-size="10.5" fill="var(--ink3)">${fmt(v)}</text>`}
 for(let i=0;i<n;i++)if(i%every===0||i===n-1)g+=`<text x="${xs(i)}" y="${h-7}" text-anchor="middle" font-size="10.5" fill="var(--ink3)">${esc(labels[i])}</text>`;
 (o.bands||[]).forEach(b=>{g+=`<rect x="${xs(b.from)}" y="${y0}" width="${xs(b.to)-xs(b.from)}" height="${y1-y0}" fill="${b.color||'var(--line2)'}"/>${b.label?`<text x="${xs(b.from)+4}" y="${y0+12}" font-size="10" fill="var(--ink3)">${esc(b.label)}</text>`:''}`});
 series.forEach(s=>{let d='';s.vals.forEach((v,i)=>{if(v==null||!isFinite(v))return;d+=(d&&s.vals[i-1]!=null?'L':'M')+xs(i).toFixed(1)+' '+ys(v).toFixed(1)});
  if(s.area&&d){g+=`<path d="${d}L${xs(s.vals.length-1)} ${ys(Math.max(sc.min,0))}L${xs(0)} ${ys(Math.max(sc.min,0))}Z" fill="${s.color}" opacity=".12"/>`}
  g+=`<path d="${d}" fill="none" stroke="${s.color||AC}" stroke-width="${s.w||2}" ${s.dash?'stroke-dasharray="5 4"':''} stroke-linejoin="round" stroke-linecap="round"/>`;
  if(o.endLabels){const li=s.vals.length-1;let k=li;while(k>0&&s.vals[k]==null)k--;if(s.vals[k]!=null)g+=`<text x="${xs(k)+6}" y="${ys(s.vals[k])+4}" font-size="10.5" fill="${s.color}" font-weight="600">${esc(s.short||s.name||'')}</text>`}});
 (o.marks||[]).forEach(mk=>{g+=`<line x1="${xs(mk.i)}" x2="${xs(mk.i)}" y1="${y0}" y2="${y1}" stroke="var(--ink3)" stroke-dasharray="2 3"/><text x="${xs(mk.i)+4}" y="${y0+10}" font-size="10" fill="var(--ink2)">${esc(mk.label)}</text>`});
 if(o.tip){const bw=(x1-x0)/Math.max(1,n-1);for(let i=0;i<n;i++)g+=`<rect x="${xs(i)-bw/2}" y="${y0}" width="${bw}" height="${y1-y0}" fill="transparent" ${tt(o.tip(i))}/>`}
 return `<div class="chart"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(o.aria||'')}">${g}</svg></div>`};
/* vodoravni stolpci (HTML): rows [{l,v,c,tip,id,sel,txt}] */
Ch.hbar=(rows,o={})=>{const mx=o.max||Math.max(1e-9,...rows.map(r=>Math.abs(r.v)));const fmt=o.fmt||F.nC;
 return `<div class="hb" style="${o.lw?`--lw:${o.lw}px`:''}">${rows.map(r=>`<div class="hb-r ${o.click?'click':''} ${r.sel?'sel':''}" ${o.click?`data-${o.click}="${r.id}"`:''} ${r.tip?tt(r.tip):''}><div class="hb-l" title="${esc(r.l)}">${r.pre||''}${esc(r.l)}</div><div class="hb-t">${r.v2!=null?`<div class="hb-b" style="width:${Math.max(0,r.v2)/mx*100}%;background:var(--py)"></div>`:''}<div class="hb-b" style="width:${Math.max(0,r.v)/mx*100}%;background:${r.c||'var(--ac)'};${r.v2!=null?'top:4px;bottom:4px':''}"></div>${r.mark!=null?`<div style="position:absolute;top:-2px;bottom:-2px;left:${r.mark/mx*100}%;border-left:2px solid var(--ink)"></div>`:''}</div><div class="hb-v">${r.txt!=null?r.txt:fmt(r.v)}</div></div>`).join('')}</div>`};
/* odstopanja (rdeče/zeleno): rows [{l,v,tip}] v je relativni ali absolutni; good:'up'|'down' */
Ch.vbar=(rows,o={})=>{const mx=o.max||Math.max(1e-9,...rows.map(r=>Math.abs(r.v)));const fmt=o.fmt||F.dpct;
 return `<div class="vb" style="${o.lw?`--lw:${o.lw}px`:''}">${rows.map(r=>{const good=(o.good==='down'?r.v<0:r.v>0);const w=Math.abs(r.v)/mx*50;return `<div class="vb-r ${o.click?'click':''}" ${o.click?`data-${o.click}="${r.id}"`:''} ${r.tip?tt(r.tip):''} style="${o.click?'cursor:pointer':''}"><div class="hb-l" title="${esc(r.l)}">${esc(r.l)}</div><div class="vb-t"><div class="vb-b" style="${r.v>=0?`left:50%`:`right:50%`};width:${w}%;background:${good?'var(--good)':'var(--bad)'}"></div></div><div class="vb-v ${good?'up':'dn'}">${fmt(r.v)}</div></div>`}).join('')}</div>`};
/* slap: steps [{l,v,total:bool}] */
Ch.waterfall=o=>{const{steps,h=220,W=640,fmt=F.eurC}=o;const n=steps.length;let run=0;const bars=steps.map(s=>{if(s.total){const b={l:s.l,a:0,b:s.v,t:1,v:s.v};run=s.v;return b}const b={l:s.l,a:run,b:run+s.v,v:s.v,t:0};run+=s.v;return b});
 const mx=Math.max(...bars.map(b=>Math.max(b.a,b.b))),mn=Math.min(0,...bars.map(b=>Math.min(b.a,b.b)));const sc=nice(mx,mn);
 const x0=8,x1=W-8,y0=18,y1=h-(o.labH||34);const bw=(x1-x0)/n;const ys=v=>y1-(v-sc.min)/(sc.max-sc.min)*(y1-y0);
 let g=`<line x1="${x0}" x2="${x1}" y1="${ys(0)}" y2="${ys(0)}" stroke="var(--ink3)"/>`;
 bars.forEach((b,i)=>{const cx=x0+bw*(i+.5),w=Math.min(46,bw*.62);const good=o.good==='down'?b.v<0:b.v>0;const col=b.t?AC:(good?'var(--good)':'var(--bad)');
  g+=`<rect x="${cx-w/2}" y="${Math.min(ys(b.a),ys(b.b))}" width="${w}" height="${Math.max(1,Math.abs(ys(b.a)-ys(b.b)))}" fill="${col}" rx="1.5" ${tt(b.l+'\n|'+(b.t?T('Vrednost','Value'):T('Sprememba','Change'))+'|'+(b.t?fmt(b.v):F.sgn(b.v,fmt)))}/>`;
  if(i<n-1){const nb=bars[i+1];const yy=ys(b.b);g+=`<line x1="${cx+w/2}" x2="${x0+bw*(i+1.5)-Math.min(46,bw*.62)/2}" y1="${yy}" y2="${yy}" stroke="var(--ink3)" stroke-dasharray="2 2"/>`}
  g+=`<text x="${cx}" y="${Math.min(ys(b.a),ys(b.b))-5}" text-anchor="middle" font-size="10.5" font-weight="600" fill="${b.t?'var(--ink)':good?'var(--good)':'var(--bad)'}">${b.t?fmt(b.v):F.sgn(b.v,fmt)}</text>`;
  const words=String(b.l).split(' ');let line='',ly=y1+14;const lines=[];words.forEach(wd=>{if((line+' '+wd).trim().length>(o.wrap||14)){lines.push(line.trim());line=wd}else line+=' '+wd});lines.push(line.trim());
  lines.slice(0,3).forEach((t,k)=>g+=`<text x="${cx}" y="${ly+k*12}" text-anchor="middle" font-size="10.5" fill="var(--ink2)">${esc(t)}</text>`)});
 return `<div class="chart"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(o.aria||'')}">${g}</svg></div>`};
/* toplotna matrika: rows, cols (oznake), val(r,c) 0..1 za barvo, txt(r,c) */
Ch.heat=o=>{const{rows,cols,val,txt}=o;const ramp=o.ramp||'grey';
 const col=v=>{v=Math.max(0,Math.min(1,v));if(ramp==='div'){return v<.5?lerp([[204,58,47],[240,180,170],[246,246,244]],v*2):lerp([[246,246,244],[180,220,186],[46,139,62]],(v-.5)*2)}return lerp([[244,246,249],[213,221,230],[169,184,200],[96,122,148],[42,61,82]],v)};
 function lerp(a,t){const s=t*(a.length-1),i=Math.min(a.length-2,Math.floor(s)),f=s-i;const c=a[i].map((x,k)=>Math.round(x+(a[i+1][k]-x)*f));return `rgb(${c})`}
 const fg=v=>(ramp==='div'?(v<.15||v>.85):v>.55)?'#fff':'var(--ink)';
 return `<div class="tbl-wrap"><table class="t heat"><thead><tr><th>${o.corner||''}</th>${cols.map(c=>`<th style="text-align:center">${esc(c)}</th>`).join('')}${o.rowTot?`<th class="r">${o.rowTotL||''}</th>`:''}</tr></thead><tbody>${rows.map((r,ri)=>`<tr><td style="text-align:left;font-weight:500;white-space:nowrap">${esc(r)}</td>${cols.map((c,ci)=>{const v=val(ri,ci);return `<td style="background:${v==null?'#fff':col(v)};color:${v==null?'var(--ink3)':fg(v)}" ${o.tip?tt(o.tip(ri,ci)):''}>${txt(ri,ci)}</td>`}).join('')}${o.rowTot?`<td class="r">${o.rowTot(ri)}</td>`:''}</tr>`).join('')}</tbody></table></div>`};
/* razsevni: pts [{x,y,r,c,tip,id}] */
Ch.scatter=o=>{const{pts,h=300,W=640}=o;const fx=o.fx||F.nC,fy=o.fy||F.nC;
 const xsV=pts.map(p=>p.x),ysV=pts.map(p=>p.y);const sx=nice(o.xMax??Math.max(...xsV),o.xMin??Math.min(0,...xsV)),sy=nice(o.yMax??Math.max(...ysV),o.yMin??Math.min(0,...ysV));
 const x0=52,x1=W-12,y0=12,y1=h-34;const X=v=>x0+(v-sx.min)/(sx.max-sx.min)*(x1-x0),Y=v=>y1-(v-sy.min)/(sy.max-sy.min)*(y1-y0);
 let g='';for(let v=sy.min;v<=sy.max+1e-9;v+=sy.step)g+=`<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${x0-6}" y="${Y(v)+4}" text-anchor="end" font-size="10.5" fill="var(--ink3)">${fy(v)}</text>`;
 for(let v=sx.min;v<=sx.max+1e-9;v+=sx.step)g+=`<line x1="${X(v)}" x2="${X(v)}" y1="${y0}" y2="${y1}" stroke="var(--line2)"/><text x="${X(v)}" y="${y1+15}" text-anchor="middle" font-size="10.5" fill="var(--ink3)">${fx(v)}</text>`;
 if(o.xl)g+=`<text x="${(x0+x1)/2}" y="${h-3}" text-anchor="middle" font-size="11" fill="var(--ink2)">${esc(o.xl)}</text>`;
 if(o.yl)g+=`<text x="12" y="${(y0+y1)/2}" transform="rotate(-90 12 ${(y0+y1)/2})" text-anchor="middle" font-size="11" fill="var(--ink2)">${esc(o.yl)}</text>`;
 (o.quad||[]).forEach(q=>{g+=`<text x="${q.x==='r'?x1-6:x0+8}" y="${q.y==='t'?y0+14:y1-8}" text-anchor="${q.x==='r'?'end':'start'}" font-size="11" fill="var(--ink3)" font-weight="600">${esc(q.t)}</text>`});
 if(o.vline!=null)g+=`<line x1="${X(o.vline)}" x2="${X(o.vline)}" y1="${y0}" y2="${y1}" stroke="var(--ink3)" stroke-dasharray="3 3"/>`;
 if(o.hline!=null)g+=`<line x1="${x0}" x2="${x1}" y1="${Y(o.hline)}" y2="${Y(o.hline)}" stroke="var(--ink3)" stroke-dasharray="3 3"/>`;
 pts.forEach(p=>{g+=`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r||4}" fill="${p.c||AC}" fill-opacity="${p.op??.75}" stroke="#fff" stroke-width="${p.r>6?1.2:.5}" ${p.tip?tt(p.tip):''} ${p.id!=null?`data-${o.click||'pt'}="${p.id}" style="cursor:pointer"`:''}/>`;if(p.lab)g+=`<text x="${X(p.x)+(p.r||4)+4}" y="${Y(p.y)+4}" font-size="11" fill="var(--ink)" font-weight="600">${esc(p.lab)}</text>`});
 return `<div class="chart"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(o.aria||'')}">${g}</svg></div>`};
/* mini črta */
Ch.spark=(vals,o={})=>{const w=o.w||160,h=o.h||26;const v=vals.filter(x=>x!=null);if(v.length<2)return '';const mx=Math.max(...v),mn=Math.min(...v);const sp=mx-mn||1;
 const xs=i=>2+(w-4)*i/(vals.length-1),ys=x=>h-3-(x-mn)/sp*(h-6);let d='';vals.forEach((x,i)=>{if(x==null)return;d+=(d?'L':'M')+xs(i).toFixed(1)+' '+ys(x).toFixed(1)});
 const li=vals.length-1;return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="${o.c||'var(--ac)'}" stroke-width="1.6" vector-effect="non-scaling-stroke"/><circle cx="${xs(li)}" cy="${ys(vals[li])}" r="2.4" fill="${o.c||'var(--ac)'}"/></svg>`};
/* zemljevid Slovenije (šestkotniki, regija = najbližji kraj) */
let HEX=null,RB='',RBOUND=[],RXY=[];const MW=1000,MH=640,PAD=14,HR=9;
const P=(lo,la)=>{const[x0,y0,x1,y1]=[13.36,45.40,16.64,46.90];const k=Math.cos(46.1*Math.PI/180);const w=MW,h=MH,pad=PAD;const sx=(w-2*pad)/((x1-x0)*k),sy=(h-2*pad)/(y1-y0);const s=Math.min(sx,sy);const ox=pad+((w-2*pad)-(x1-x0)*k*s)/2,oy=pad+((h-2*pad)-(y1-y0)*s)/2;return[ox+(lo-x0)*k*s,oy+(y1-la)*s]};
function inPoly(x,y,pts){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const[xi,yi]=pts[i],[xj,yj]=pts[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function buildHex(){const M=OTP.M;const RIX={};M.regions.forEach((r,i)=>RIX[r.id]=i);const towns=M.towns.map(t=>({xy:P(t.lon,t.lat),ri:RIX[t.r]}));
 const poly=M.outline.map(([lo,la])=>P(lo,la));HEX=[];const w=Math.sqrt(3)*HR,rh=1.5*HR;const map=new Map();const key=(x,y)=>Math.round(x*2)+','+Math.round(y*2);
 for(let r=0;r*rh<MH+HR;r++)for(let c=0;c*w<MW+w;c++){const x=c*w+(r%2?w/2:0),y=r*rh;let inside=inPoly(x,y,poly);if(!inside){let k=0;for(let a=0;a<6;a++){const an=Math.PI/180*(60*a-30);if(inPoly(x+HR*.8*Math.cos(an),y+HR*.8*Math.sin(an),poly))k++}inside=k>=3}if(!inside)continue;
  let best=1e9,ri=0;for(const t of towns){const d=(t.xy[0]-x)**2+(t.xy[1]-y)**2;if(d<best){best=d;ri=t.ri}}const vs=[];for(let a=0;a<6;a++){const an=Math.PI/180*(60*a-30);vs.push([x+HR*Math.cos(an),y+HR*Math.sin(an)])}
  const hx={x,y,ri,vs,d:'M'+vs.map(v=>v[0].toFixed(1)+' '+v[1].toFixed(1)).join('L')+'Z'};HEX.push(hx);map.set(key(x,y),hx)}
 RBOUND=M.regions.map(()=>'');let rb='';
 for(const h of HEX)for(let a=0;a<6;a++){const v1=h.vs[a],v2=h.vs[(a+1)%6];const mx=(v1[0]+v2[0])/2,my=(v1[1]+v2[1])/2;const nb=map.get(key(2*mx-h.x,2*my-h.y));const seg=`M${v1[0].toFixed(1)} ${v1[1].toFixed(1)}L${v2[0].toFixed(1)} ${v2[1].toFixed(1)}`;if(!nb||nb.ri!==h.ri)RBOUND[h.ri]+=seg;if(nb&&nb.ri!==h.ri&&h.ri<nb.ri)rb+=seg}RB=rb;
 RXY=M.regions.map((r,i)=>{const hs=HEX.filter(h=>h.ri===i);return hs.length?[OTP.avg(hs.map(h=>h.x)),OTP.avg(hs.map(h=>h.y))]:P(r.lon,r.lat)})}
/* vals[12] 0..1 za barvo, txt(ri) oznaka, tip(ri), sel = indeks ali seznam */
Ch.map=o=>{if(!HEX)buildHex();const ramp=o.ramp||'green';const cols=['#eef2f6','#d5dde6','#a9b8c8','#7890a8','#3d556d']; // en sam nevtralni (modro-sivi) razpon; zelena je rezervirana za 'dobro'
 const cf=v=>{if(v==null)return '#f1f3f5';v=Math.max(0,Math.min(.999,v));return cols[Math.floor(v*cols.length)]};
 const sel=o.sel==null?[]:[].concat(o.sel);let g='';for(const h of HEX)g+=`<path class="hx" d="${h.d}" fill="${cf(o.vals[h.ri])}" data-reg="${h.ri}" ${o.tip?tt(o.tip(h.ri)):''}/>`;
 g+=`<path class="rb" d="${RB}"/>`;sel.forEach(s=>g+=`<path class="sel" d="${RBOUND[s]}"/>`);
 if(o.txt)OTP.M.regions.forEach((r,i)=>{const[x,y]=RXY[i];g+=`<text x="${x}" y="${y+4}" text-anchor="middle">${esc(o.txt(i))}</text>`});
 return `<div class="chart map"><svg viewBox="0 0 ${MW} ${MH}" role="img" aria-label="${esc(o.aria||T('Zemljevid Slovenije','Map of Slovenia'))}">${g}</svg></div>`};
})();
