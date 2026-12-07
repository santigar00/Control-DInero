(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='cuentas.v1';
let S={tx:[],rec:[],goals:[],cur:'EUR'};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const p2=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
let nf=null;
const money=n=>{nf=nf||new Intl.NumberFormat('es-ES',{style:'currency',currency:S.cur});return nf.format(n)};
const sym=()=>(0).toLocaleString('es-ES',{style:'currency',currency:S.cur}).replace(/[\d.,\s]/g,'');
const now=new Date();
let view='home',Y=now.getFullYear(),M=now.getMonth(),flt='all',q='',shS=null,shD=null,fm=null,gm=null;

const CATS={
  out:[['Vivienda','🏠','#6366f1'],['Comida','🛒','#10b981'],['Transporte','🚗','#f59e0b'],['Restaurantes','🍽️','#ef4444'],['Ocio','🎬','#ec4899'],['Salud','💊','#14b8a6'],['Suscripciones','📺','#8b5cf6'],['Compras','🛍️','#0ea5e9'],['Ahorro','🐷','#22c55e'],['Otros','🧾','#94a3b8']],
  in:[['Nómina','💼','#10b981'],['Extra','✨','#f59e0b'],['Otros ingresos','💰','#0ea5e9']]
};
const cat=(t,n)=>CATS[t].find(c=>c[0]===n)||CATS[t][CATS[t].length-1];
const EVERY=[[1,'Cada mes'],[2,'Cada 2 meses'],[3,'Cada trimestre'],[6,'Cada semestre'],[12,'Cada año']];
const GICONS=['🏖️','🚗','🏠','💻','📱','🎓','💍','🛟','🎁','✈️'];

/* ---------- Datos del mes (movimientos + fijos que tocan ese mes) ---------- */
function monthItems(y,m){
  const mi=y*12+m,out=[];
  S.tx.forEach(t=>{const d=new Date(t.date+'T00:00');if(d.getFullYear()===y&&d.getMonth()===m)out.push({...t,src:'tx'})});
  S.rec.forEach(r=>{
    const [sy,sm]=r.start.split('-').map(Number),s=sy*12+sm-1;
    if(mi<s||(mi-s)%(r.every||1))return;
    if(r.end){const [ey,em]=r.end.split('-').map(Number);if(mi>ey*12+em-1)return}
    const day=Math.min(r.day,new Date(y,m+1,0).getDate());
    out.push({id:r.id,type:r.type,amount:r.amount,cat:r.cat,note:r.name,date:`${y}-${p2(m+1)}-${p2(day)}`,src:'rec'});
  });
  return out.sort((a,b)=>b.date.localeCompare(a.date));
}
const tot=l=>l.reduce((a,x)=>(a[x.type]+=x.amount,a),{in:0,out:0});
const shift=(d)=>{const t=new Date(Y,M+d,1);return [t.getFullYear(),t.getMonth()]};
const monthName=(y,m)=>new Date(y,m,1).toLocaleDateString('es-ES',{month:'long',year:'numeric'});
const fmtDay=s=>new Date(s+'T00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'});
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1900)}

/* ---------- Vistas ---------- */
const mnav=()=>`<div class="mn"><button data-act="mon" data-d="-1" aria-label="Mes anterior">‹</button><b>${monthName(Y,M)}</b><button data-act="mon" data-d="1" aria-label="Mes siguiente">›</button></div>`;
const row=x=>{const [n,ic,col]=cat(x.type,x.cat);
  return `<div class="row" data-act="edit" data-src="${x.src}" data-id="${x.id}"><i class="ic" style="background:${col}22">${ic}</i>
  <div class="rb"><b>${esc(x.note||x.cat)}</b><small>${esc(x.cat)} · ${fmtDay(x.date)}${x.src==='rec'?' · ↻ fijo':''}</small></div>
  <span class="am ${x.type}">${x.type==='in'?'+':'−'}${money(x.amount)}</span></div>`};

function vHome(){
  const it=monthItems(Y,M),t=tot(it),bal=t.in-t.out,pct=t.in?Math.min(100,t.out/t.in*100):(t.out?100:0);
  const td=iso(new Date()),up=it.filter(x=>x.src==='rec'&&x.type==='out'&&x.date>=td).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
  return `<div class="top"><h1>Mis Cuentas</h1><button class="gear" data-act="settings" aria-label="Ajustes">⚙️</button></div>${mnav()}
  <div class="hero"><div class="chip"></div><span class="lbl">Disponible en ${new Date(Y,M,1).toLocaleDateString('es-ES',{month:'long'})}</span>
    <b class="big">${money(bal)}</b><div class="bar"><i style="width:${pct}%"></i></div>
    <small>${t.in?`Has gastado el ${Math.round(pct)} % de tus ingresos`:'Añade tu nómina para ver tu progreso'}</small>
    <div class="duo"><div><span>↓ Ingresos</span><b>${money(t.in)}</b></div><div><span>↑ Gastos</span><b>${money(t.out)}</b></div></div></div>
  ${up.length?`<h2>Próximos pagos fijos</h2><div class="group">${up.map(row).join('')}</div>`:''}
  <h2>Últimos movimientos <a data-act="nav" data-v="mov">Ver todos</a></h2>
  ${it.length?`<div class="group">${it.slice(0,5).map(row).join('')}</div>`:'<div class="group empty"><b>Sin movimientos</b>Pulsa + para añadir un gasto o tu nómina.</div>'}`;
}
function vMov(){
  let l=monthItems(Y,M).filter(x=>(flt==='all'||x.type===flt)&&(!q||(x.note+x.cat).toLowerCase().includes(q.toLowerCase())));
  return `<h1>Movimientos</h1>${mnav()}<input id="sq" class="search" type="search" placeholder="Buscar" value="${esc(q)}">
  <div class="chips">${[['all','Todos'],['out','Gastos'],['in','Ingresos']].map(([v,n])=>`<button data-act="flt" data-v="${v}" class="${flt===v?'on':''}">${n}</button>`).join('')}</div>
  <div id="ml">${listMov(l)}</div>`;
}
function listMov(l){
  if(!l)l=monthItems(Y,M).filter(x=>(flt==='all'||x.type===flt)&&(!q||(x.note+x.cat).toLowerCase().includes(q.toLowerCase())));
  if(!l.length)return '<div class="group empty" style="margin-top:12px"><b>Nada por aquí</b>No hay movimientos con estos filtros.</div>';
  const g={};l.forEach(x=>(g[x.date]=g[x.date]||[]).push(x));
  return Object.keys(g).sort().reverse().map(d=>`<div class="dh">${new Date(d+'T00:00').toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}</div><div class="group">${g[d].map(row).join('')}</div>`).join('');
}
const mEq=r=>r.amount/(r.every||1);
const recRow=r=>{const [n,ic,col]=cat(r.type,r.cat),e=EVERY.find(x=>x[0]===(r.every||1));
  return `<div class="row" data-act="edit" data-src="rec" data-id="${r.id}"><i class="ic" style="background:${col}22">${ic}</i>
  <div class="rb"><b>${esc(r.name)}</b><small>Día ${r.day} · ${e?e[1].toLowerCase():'cada mes'}</small></div><span class="am ${r.type}">${r.type==='in'?'+':'−'}${money(r.amount)}</span></div>`};
function vFix(){
  const ri=S.rec.filter(r=>r.type==='in'),ro=S.rec.filter(r=>r.type==='out');
  const si=ri.reduce((a,r)=>a+mEq(r),0),so=ro.reduce((a,r)=>a+mEq(r),0),free=si-so;
  return `<h1>Fijos</h1><p class="note2" style="margin-top:0">Se aplican solos cada mes, sin que tengas que apuntarlos.</p>
  <div class="trio"><div class="kpi"><span>Ingresos fijos / mes</span><b style="color:var(--in)">${money(si)}</b></div><div class="kpi"><span>Gastos fijos / mes</span><b style="color:var(--out)">${money(so)}</b></div>
  <div class="kpi wide"><span>Te queda libre cada mes</span><b>${money(free)}</b><span>${si?`Los fijos suponen el ${Math.round(so/si*100)} % de tus ingresos`:'Añade tu nómina para calcularlo'}</span></div></div>
  <h2>Nómina e ingresos fijos</h2><div class="group">${ri.map(recRow).join('')}<button class="add" data-act="newrec" data-t="in">＋ Añadir nómina</button></div>
  <h2>Gastos fijos</h2><div class="group">${ro.map(recRow).join('')}<button class="add" data-act="newrec" data-t="out">＋ Añadir gasto fijo</button></div>`;
}
function vAna(){
  const it=monthItems(Y,M),t=tot(it),g={};
  it.filter(x=>x.type==='out').forEach(x=>g[x.cat]=(g[x.cat]||0)+x.amount);
  const es=Object.entries(g).sort((a,b)=>b[1]-a[1]);
  let off=0;
  const ring=es.map(([c,v])=>{const p=v/t.out*100,col=cat('out',c)[2],s=`<circle cx="21" cy="21" r="15.9155" fill="none" stroke="${col}" stroke-width="5.5" stroke-dasharray="${Math.max(p-.6,.1)} ${100-Math.max(p-.6,.1)}" stroke-dashoffset="${-off}"/>`;off+=p;return s}).join('');
  const data=[];for(let i=5;i>=0;i--){const [yy,mm]=shift(-i);const x=tot(monthItems(yy,mm));data.push({...x,l:new Date(yy,mm,1).toLocaleDateString('es-ES',{month:'short'})})}
  const mx=Math.max(1,...data.flatMap(d=>[d.in,d.out]));
  const bars=data.map((d,i)=>{const x=16+i*52,h1=d.in/mx*95,h2=d.out/mx*95;
    return `<rect x="${x}" y="${110-h1}" width="16" height="${Math.max(h1,1)}" rx="5" fill="#10b981"/><rect x="${x+19}" y="${110-h2}" width="16" height="${Math.max(h2,1)}" rx="5" fill="#f43f5e"/><text x="${x+17}" y="128" text-anchor="middle">${d.l}</text>`}).join('');
  const [py,pm]=shift(-1),prev=tot(monthItems(py,pm)).out,diff=prev?(t.out-prev)/prev*100:null;
  const days=(Y===now.getFullYear()&&M===now.getMonth())?now.getDate():new Date(Y,M+1,0).getDate();
  const rate=t.in?(t.in-t.out)/t.in*100:null;
  return `<h1>Análisis</h1>${mnav()}
  <div class="group pad"><b>Gastos por categoría</b>
  ${es.length?`<div class="donut"><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--fill)" stroke-width="5.5"/>${ring}</svg><div><small>Total gastado</small><b>${money(t.out)}</b></div></div>
  ${es.map(([c,v])=>`<div class="leg"><i style="background:${cat('out',c)[2]}"></i><span>${cat('out',c)[1]} ${esc(c)}</span><b>${money(v)}</b><em>${Math.round(v/t.out*100)} %</em></div>`).join('')}`:'<div class="empty">Aún no hay gastos este mes.</div>'}</div>
  <h2>Últimos 6 meses</h2><div class="group pad"><svg class="bars" viewBox="0 0 320 136" width="100%">${bars}</svg>
  <div class="lg2"><span><i style="background:#10b981"></i>Ingresos</span><span><i style="background:#f43f5e"></i>Gastos</span></div></div>
  <h2>Resumen</h2><div class="trio">
  <div class="kpi"><span>Ahorro del mes</span><b style="color:${t.in-t.out>=0?'var(--in)':'var(--out)'}">${money(t.in-t.out)}</b><span>${rate===null?'—':Math.round(rate)+' % de tus ingresos'}</span></div>
  <div class="kpi"><span>Gasto medio diario</span><b>${money(t.out/days)}</b><span>${days} días contados</span></div>
  <div class="kpi"><span>Mayor categoría</span><b>${es.length?cat('out',es[0][0])[1]+' '+esc(es[0][0]):'—'}</b><span>${es.length?money(es[0][1]):''}</span></div>
  <div class="kpi"><span>Frente al mes anterior</span><b class="${diff===null?'':diff>0?'up':'dn'}">${diff===null?'—':(diff>0?'▲ ':'▼ ')+Math.abs(Math.round(diff))+' %'}</b><span>${diff===null?'Sin datos previos':diff>0?'Has gastado más':'Has gastado menos'}</span></div></div>`;
}
function monthsLeft(dl){if(!dl)return 0;const [y,m]=dl.split('-').map(Number);return Math.max(0,(y*12+m-1)-(now.getFullYear()*12+now.getMonth()))}
function vGoals(){
  const ts=S.goals.reduce((a,g)=>a+g.saved,0),tt=S.goals.reduce((a,g)=>a+g.target,0);
  return `<h1>Metas de ahorro</h1>
  <div class="kpi wide" style="margin-bottom:14px;background:var(--grad);color:#fff;border-radius:20px"><span style="color:rgba(255,255,255,.85)">Total ahorrado</span><b style="font-size:28px">${money(ts)}</b><span style="color:rgba(255,255,255,.85)">${tt?`de ${money(tt)} en ${S.goals.length} meta${S.goals.length!==1?'s':''}`:'Crea tu primera meta con +'}</span></div>
  ${S.goals.map((g,i)=>{const p=Math.min(100,g.saved/g.target*100),left=Math.max(0,g.target-g.saved),ml=monthsLeft(g.deadline);
    return `<div class="goal g${i%5}"><div class="gh"><span>${g.icon}</span>${esc(g.name)}</div>
    <div class="nums"><b>${money(g.saved)}</b><span>de ${money(g.target)}</span></div><div class="bar"><i style="width:${p}%"></i></div>
    <div class="note">${left<=0?'🎉 ¡Meta conseguida!':g.deadline?(ml>0?`Faltan ${money(left)} · ahorra ${money(left/ml)} al mes durante ${ml} mes${ml!==1?'es':''}`:`Faltan ${money(left)} · la fecha límite ya ha llegado`):`Faltan ${money(left)}`}</div>
    <div class="gb"><button data-act="contrib" data-id="${g.id}">＋ Aportar</button><button data-act="editgoal" data-id="${g.id}">Editar</button></div></div>`}).join('')}
  ${S.goals.length?'':'<div class="group empty"><b>Aún no tienes metas</b>Un viaje, un coche, un colchón de emergencia… Pulsa + para empezar.</div>'}`;
}
function render(){
  $('#view').innerHTML={home:vHome,mov:vMov,fix:vFix,ana:vAna,goals:vGoals}[view]();
  $$('#tabbar button').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
}

/* ---------- Hojas ---------- */
function openSheet(title,html,onSave,onDel,label){
  shS=onSave;shD=onDel;
  $('#sheet').innerHTML=`<div class="bd" data-act="close"></div><div class="sheet"><div class="sh"><button data-act="close">Cancelar</button><b>${title}</b>${onSave?`<button class="sv" data-act="save">${label||'Guardar'}</button>`:'<button></button>'}</div><div class="sc">${html}${onDel?'<button class="del" data-act="del">Eliminar</button>':''}</div></div>`;
  $('#sheet').classList.add('open');
}
function closeSheet(){$('#sheet').classList.remove('open');setTimeout(()=>{if(!$('#sheet').classList.contains('open'))$('#sheet').innerHTML=''},300)}
const catChips=()=>CATS[fm.type].map(([n,ic])=>`<button data-act="fcat" data-c="${esc(n)}" class="${fm.cat===n?'on':''}"><span>${ic}</span>${n}</button>`).join('');
function itemForm(o){
  fm={type:'out',cat:'Comida',...o};
  const rec=fm.src==='rec',ym=`${Y}-${p2(M+1)}`;
  openSheet(fm.id?'Editar':'Nuevo',`
  <div class="seg"><button data-act="ftype" data-t="out" class="${fm.type==='out'?'on':''}">Gasto</button><button data-act="ftype" data-t="in" class="${fm.type==='in'?'on':''}">Ingreso</button></div>
  <div class="amt"><input id="fA" inputmode="decimal" placeholder="0,00" value="${fm.amount?String(fm.amount).replace('.',','):''}"><span>${sym()}</span></div>
  <div class="cats" id="fcats">${catChips()}</div>
  <div class="group"><div class="fr"><span>Concepto</span><input id="fN" placeholder="Opcional" value="${esc(fm.note||'')}"></div>
    <div class="fr" id="bD"><span>Fecha</span><input type="date" id="fD" value="${fm.date||iso(now)}"></div>
    <div class="fr"><span>Se repite (fijo)</span><input type="checkbox" class="sw" id="fX" ${rec?'checked':''}></div></div>
  <div class="group" id="bR" style="margin-top:12px">
    <div class="fr"><span>Día del mes</span><input type="number" id="fDay" min="1" max="31" inputmode="numeric" value="${fm.day||now.getDate()}"></div>
    <div class="fr"><span>Frecuencia</span><select id="fEv">${EVERY.map(([v,n])=>`<option value="${v}" ${(fm.every||1)===v?'selected':''}>${n}</option>`).join('')}</select></div>
    <div class="fr"><span>Desde</span><input type="month" id="fS" value="${fm.start||ym}"></div>
    <div class="fr"><span>Hasta (opcional)</span><input type="month" id="fE" value="${fm.end||''}"></div></div>
  ${rec&&fm.id?'<p class="note2">Los cambios se aplican a todos los meses de este movimiento fijo.</p>':''}`,saveItem,fm.id?delItem:null);
  visItem();
}
const visItem=()=>{const x=$('#fX').checked;$('#bD').style.display=x?'none':'flex';$('#bR').style.display=x?'block':'none'};
function saveItem(){
  const amount=parseFloat($('#fA').value.replace(',','.'));
  if(!(amount>0)){$('#fA').focus();toast('Escribe un importe');return}
  const note=$('#fN').value.trim(),id=fm.id||uid();
  S.tx=S.tx.filter(x=>x.id!==id);S.rec=S.rec.filter(x=>x.id!==id);
  if($('#fX').checked)S.rec.push({id,type:fm.type,name:note||fm.cat,amount,cat:fm.cat,day:Math.min(31,Math.max(1,+$('#fDay').value||1)),every:+$('#fEv').value,start:$('#fS').value||`${Y}-${p2(M+1)}`,end:$('#fE').value||''});
  else S.tx.push({id,type:fm.type,amount,cat:fm.cat,note,date:$('#fD').value||iso(now)});
  save();closeSheet();render();toast('Guardado');
}
function delItem(){if(confirm('¿Eliminar este movimiento?')){S.tx=S.tx.filter(x=>x.id!==fm.id);S.rec=S.rec.filter(x=>x.id!==fm.id);save();closeSheet();render()}}

function goalForm(g){
  gm=g?{...g}:{icon:GICONS[0]};
  openSheet(g?'Editar meta':'Nueva meta',`
  <div class="group"><div class="fr"><span>Nombre</span><input id="gN" placeholder="Ej: Viaje a Japón" value="${esc(gm.name||'')}"></div>
    <div class="fr"><span>Objetivo (${sym()})</span><input id="gT" inputmode="decimal" placeholder="0" value="${gm.target||''}"></div>
    <div class="fr"><span>Ahorrado ya (${sym()})</span><input id="gS" inputmode="decimal" placeholder="0" value="${gm.saved||''}"></div>
    <div class="fr"><span>Fecha límite</span><input type="month" id="gD" value="${gm.deadline||''}"></div></div>
  <h2>Icono</h2><div class="group icons" id="gI">${GICONS.map(i=>`<button data-act="gicon" data-i="${i}" class="${gm.icon===i?'on':''}">${i}</button>`).join('')}</div>`,saveGoal,g?()=>{if(confirm('¿Eliminar esta meta?')){S.goals=S.goals.filter(x=>x.id!==gm.id);save();closeSheet();render()}}:null);
}
const num=v=>parseFloat(String(v).replace(',','.'))||0;
function saveGoal(){
  const name=$('#gN').value.trim(),target=num($('#gT').value);
  if(!name||target<=0){toast('Pon un nombre y un objetivo');return}
  const o={name,target,saved:num($('#gS').value),deadline:$('#gD').value,icon:gm.icon};
  if(gm.id)Object.assign(S.goals.find(x=>x.id===gm.id),o);else S.goals.push({id:uid(),...o});
  save();closeSheet();render();
}
function contribForm(g){
  gm={...g,mode:'in'};
  openSheet('Aportar a '+esc(g.name),`
  <div class="seg"><button data-act="cmode" data-m="in" class="on">Aportar</button><button data-act="cmode" data-m="out">Retirar</button></div>
  <div class="amt"><input id="cA" inputmode="decimal" placeholder="0,00"><span>${sym()}</span></div>
  <div class="group"><div class="fr"><span>Reflejarlo en mi saldo</span><input type="checkbox" class="sw" id="cR" checked></div></div>
  <p class="note2">Si lo activas, la aportación se apunta como un gasto de «Ahorro» este mes (y una retirada como ingreso).</p>`,()=>{
    const a=num($('#cA').value);if(a<=0){toast('Escribe un importe');return}
    const x=S.goals.find(z=>z.id===gm.id);x.saved=Math.max(0,x.saved+(gm.mode==='in'?a:-a));
    if($('#cR').checked)S.tx.push({id:uid(),type:gm.mode==='in'?'out':'in',amount:a,cat:gm.mode==='in'?'Ahorro':'Otros ingresos',note:(gm.mode==='in'?'Aporte: ':'Retirada: ')+x.name,date:iso(new Date())});
    save();closeSheet();render();toast(x.saved>=x.target?'🎉 ¡Meta conseguida!':'Hecho');
  },null,'Confirmar');
}
function settings(){
  openSheet('Ajustes',`
  <div class="group"><div class="fr"><span>Moneda</span><select id="sCur">${[['EUR','Euro (€)'],['USD','Dólar ($)'],['GBP','Libra (£)'],['MXN','Peso mexicano']].map(([v,n])=>`<option value="${v}" ${S.cur===v?'selected':''}>${n}</option>`).join('')}</select></div></div>
  <h2>Datos</h2><div class="group"><button class="lnk" data-act="exp">Copia de seguridad (.json)</button><button class="lnk" data-act="imp">Restaurar copia</button><button class="lnk red" data-act="wipe">Borrar todo</button></div>
  <p class="note2">Tus datos se guardan solo en este dispositivo. Si borras los datos de Safari o desinstalas la app, se pierden: haz copias de vez en cuando.</p>`,null,null);
}
function download(txt,name,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove()}

/* ---------- Eventos ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const D=b.dataset;
  switch(D.act){
    case 'nav':view=D.v;scrollTo(0,0);render();break;
    case 'mon':{const [y,m]=shift(+D.d);Y=y;M=m;render();break}
    case 'fab':view==='goals'?goalForm():view==='fix'?itemForm({src:'rec',type:'out',cat:'Vivienda',day:1}):itemForm({src:'tx',date:iso(now)});break;
    case 'newrec':itemForm({src:'rec',type:D.t,cat:D.t==='in'?'Nómina':'Vivienda',day:D.t==='in'?28:1,note:D.t==='in'?'Nómina':''});break;
    case 'edit':{const r=D.src==='rec'?S.rec.find(x=>x.id===D.id):S.tx.find(x=>x.id===D.id);if(r)itemForm({...r,src:D.src,note:D.src==='rec'?r.name:r.note});break}
    case 'ftype':fm.type=D.t;if(!CATS[fm.type].some(c=>c[0]===fm.cat))fm.cat=CATS[fm.type][0][0];$$('.seg button').forEach(x=>x.classList.toggle('on',x.dataset.t===fm.type));$('#fcats').innerHTML=catChips();break;
    case 'fcat':fm.cat=D.c;$$('#fcats button').forEach(x=>x.classList.toggle('on',x.dataset.c===D.c));break;
    case 'flt':flt=D.v;render();break;
    case 'contrib':contribForm(S.goals.find(x=>x.id===D.id));break;
    case 'cmode':gm.mode=D.m;$$('.seg button').forEach(x=>x.classList.toggle('on',x.dataset.m===D.m));break;
    case 'editgoal':goalForm(S.goals.find(x=>x.id===D.id));break;
    case 'gicon':gm.icon=D.i;$$('#gI button').forEach(x=>x.classList.toggle('on',x.dataset.i===D.i));break;
    case 'settings':settings();break;
    case 'exp':download(JSON.stringify(S),'mis-cuentas-copia.json','application/json');break;
    case 'imp':$('#file').click();break;
    case 'wipe':if(confirm('¿Borrar TODOS tus datos? No se puede deshacer.')){S={tx:[],rec:[],goals:[],cur:S.cur};save();closeSheet();render()}break;
    case 'close':closeSheet();break;
    case 'save':shS&&shS();break;
    case 'del':shD&&shD();break;
  }
});
document.addEventListener('input',e=>{if(e.target.id==='sq'){q=e.target.value;$('#ml').innerHTML=listMov()}});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='fX')visItem();
  else if(t.id==='sCur'){S.cur=t.value;nf=null;save();render()}
  else if(t.id==='file'&&t.files[0]){
    t.files[0].text().then(x=>{try{const j=JSON.parse(x);if(!Array.isArray(j.tx))throw 0;S={tx:j.tx,rec:j.rec||[],goals:j.goals||[],cur:j.cur||'EUR'};nf=null;save();closeSheet();render();toast('Copia restaurada')}catch(_){toast('Archivo no válido')}});t.value='';
  }
});
render();
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
