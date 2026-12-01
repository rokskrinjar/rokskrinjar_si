/* CI demo — lupina: navigacija, globalne izbire (v slogu Qlika), jezik, usmerjanje. */
(function(){
const OTP=window.OTP,S=OTP.S,T=OTP.T,F=OTP.F,M=OTP.M,esc=OTP.esc,$=OTP.$,$$=OTP.$$;
const GROUPS=[['pos','Poslovanje','Performance'],['str','Stranke','Customers'],['pk','Produkti in kanali','Products & channels'],['ukr','Ukrepi','Actions'],['tem','Temelji','Foundations']];
const FILTERS=[['r','Regija','Region',()=>M.regions.map(r=>r.name)],['v','Vrednostni segment','Value segment',()=>M.vseg[S.lang]],['l','Življenjska faza','Life stage',()=>M.life[S.lang]]];
const caret='<svg viewBox="0 0 10 10"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
let open=null;
function counts(k){const U=OTP.U,c=new Array(12).fill(0);const key=k==='r'?'r':k==='v'?'vs':'lf';
 const f={...S.f,[k]:[]};for(let i=0;i<OTP.N;i++){if(U.cm[i]>=0)continue;if(!OTP.custOk(i,f))continue;c[U[key][i]]++}return c}
function selBar(){const v=OTP.views.find(x=>x.id===S.view);
 let h=`<span class="lbl">${T('Izbire','Selections')}</span>`;
 for(const[k,sl,en,lab]of FILTERS){const sel=S.f[k];const L=lab();const val=sel.length===0?T('vse','all'):sel.length===1?L[sel[0]]:sel.length+' '+T('izbranih','selected');
  h+=`<div class="chip ${sel.length?'on':''}" data-chip="${k}"><button type="button" aria-expanded="${open===k}">${T(sl,en)}: <span class="v">${esc(val)}</span>${caret}</button>`;
  if(open===k){const c=counts(k);h+=`<div class="pop" role="dialog">${L.map((x,i)=>`<label><input type="checkbox" data-f="${k}" value="${i}" ${sel.includes(i)?'checked':''}> ${esc(x)}<span class="c num">${F.nC(c[i]*OTP.W)}</span></label>`).join('')}<div class="pop-act"><button type="button" data-fclear="${k}">${T('Počisti','Clear')}</button><button type="button" data-fclose>${T('Zapri','Close')}</button></div></div>`}
  h+=`</div>`}
 if(S.f.r.length||S.f.v.length||S.f.l.length)h+=`<button type="button" class="clear" data-fclear="all">${T('Počisti vse','Clear all')}</button>`;
 if(v&&v.period){h+=`<span class="period" style="margin-left:auto"><select data-period aria-label="${T('Mesec','Month')}">${Array.from({length:M.T-12},(_,j)=>M.T-1-j).map(m=>`<option value="${m}" ${m===S.m?'selected':''}>${OTP.mLong(m)}</option>`).join('')}</select></span>`}
 return h}
function shell(){document.documentElement.lang=S.lang;
 document.title=T('Customer Intelligence · Retail Slovenija (demo)','Customer Intelligence · Retail Slovenia (demo)');
 const nav=GROUPS.map(([g,sl,en])=>{const vs=OTP.views.filter(v=>v.group===g);return `<h6>${T(sl,en)}</h6>`+vs.map(v=>`<a href="#${v.id}" class="${v.id===S.view?'on':''}" data-nav="${v.id}"><span class="ix">${v.n}</span>${T(v.sl,v.en)}</a>`).join('')}).join('');
 $('#app').innerHTML=`<aside class="side" id="side"><div class="brand"><div class="brand-mark"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6.5" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="10" cy="10" r="2.2" fill="#fff"/></svg></div><div><b>Customer Intelligence</b><span>Retail · ${T('Slovenija','Slovenia')}</span></div></div>
 <nav class="nav" aria-label="${T('Pogledi','Views')}">${nav}</nav>
 <div class="side-foot"><span class="demo-badge">● ${T('Demo · sintetični podatki','Demo · synthetic data')}</span><p style="margin:8px 0 0">${T('Pripravil Rok Škrinjar kot predstavitev pristopa k analitiki strank. Ni povezano z banko; vse številke so izmišljene.','Prepared by Rok Škrinjar to show an approach to customer analytics. Not affiliated with the bank; all figures are fictional.')}</p>
 <div class="lang" role="group" aria-label="Jezik / Language"><button type="button" data-lang="sl" aria-pressed="${S.lang==='sl'}">SL</button><button type="button" data-lang="en" aria-pressed="${S.lang==='en'}">EN</button></div></div></aside>
 <div class="scrim" id="scrim"></div>
 <div class="main"><header class="top"><div class="top-row"><button class="menu-btn" type="button" data-menu aria-label="Menu">☰</button><div class="sel-bar" id="selbar"></div></div></header><main class="content" id="content"></main></div>`}
function renderSel(){$('#selbar').innerHTML=selBar()}
function render(scrollTop){const v=OTP.views.find(x=>x.id===S.view)||OTP.views[0];S.view=v.id;document.body.dataset.view=v.id;
 $$('.nav a').forEach(a=>a.classList.toggle('on',a.dataset.nav===v.id));renderSel();
 const y=window.scrollY;const el=$('#content');
 let body;try{body=v.render()}catch(e){console.error(e);body=`<div class="card empty">${esc(e.message)}</div>`}
 el.innerHTML=`<div class="vh"><div><h1>${T(v.sl,v.en)}</h1><p>${T(v.dsl,v.den)}</p><div class="q">${T('Vprašanje','Question')}: <b>${T(v.qsl,v.qen)}</b></div></div><div class="asof">${v.period?T('Obdobje','Period')+': '+OTP.mLong(S.m)+'<br>':''}${T('Stanje strank','Customer snapshot')}: ${OTP.mLong(OTP.L)}<br>${T('1 stranka v vzorcu = ','1 sample customer = ')}${OTP.W} ${T('strank','customers')}</div></div>${body}`;
 if(v.after)try{v.after(el)}catch(e){console.error(e)}
 if(scrollTop)window.scrollTo(0,0);else window.scrollTo(0,y)}
OTP.render=()=>render(false);
OTP.go=(id,o={})=>{if(o.cust!=null)S.cust=o.cust;if(S.view===id&&o.cust==null){render(false);return}S.view=id;history.replaceState(null,'','#'+id);render(true);closeMenu()};
function closeMenu(){$('#side')?.classList.remove('open');$('#scrim')?.classList.remove('on')}
document.addEventListener('click',e=>{const t=e.target;
 const nv=t.closest('[data-nav]');if(nv){e.preventDefault();OTP.go(nv.dataset.nav);return}
 if(t.closest('[data-menu]')){$('#side').classList.add('open');$('#scrim').classList.add('on');return}
 if(t.closest('#scrim')){closeMenu();return}
 const lg=t.closest('[data-lang]');if(lg){S.lang=lg.dataset.lang;OTP.save();shell();render(false);return}
 const ch=t.closest('[data-chip]>button');if(ch){const k=ch.parentNode.dataset.chip;open=open===k?null:k;renderSel();return}
 const fc=t.closest('[data-fclear]');if(fc){const k=fc.dataset.fclear;if(k==='all')S.f={r:[],v:[],l:[]};else S.f[k]=[];open=null;render(false);return}
 if(t.closest('[data-fclose]')){open=null;renderSel();return}
 if(open&&!t.closest('.chip')){open=null;renderSel()}
 const sg=t.closest('[data-seg] button');if(sg){const k=sg.parentNode.dataset.seg;const v=sg.dataset.v;S.ui[k]=isNaN(+v)||v===''?v:+v;render(false);return}
 const cu=t.closest('[data-cust]');if(cu){OTP.go('stranka',{cust:+cu.dataset.cust});return}
 const rg=t.closest('[data-reg]');if(rg&&!t.closest('[data-noreg]')){const r=+rg.dataset.reg;const a=S.f.r;S.f.r=a.length===1&&a[0]===r?[]:[r];render(false);return}
 const gv=t.closest('[data-go]');if(gv){OTP.go(gv.dataset.go);return}
});
document.addEventListener('change',e=>{const t=e.target;
 if(t.matches('[data-f]')){const k=t.dataset.f,v=+t.value;const a=S.f[k];if(t.checked){if(!a.includes(v))a.push(v)}else S.f[k]=a.filter(x=>x!==v);S.f[k].sort((a,b)=>a-b);render(false);return}
 if(t.matches('[data-period]')){S.m=+t.value;render(false)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){open=null;renderSel()}});
window.addEventListener('DOMContentLoaded',()=>{const h=location.hash.slice(1);if(OTP.views.some(v=>v.id===h))S.view=h;shell();render(true)});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(OTP.views.some(v=>v.id===h)&&h!==S.view){S.view=h;render(true)}});
})();
