'use strict';
/* ===== Dados e utilitários ===== */
const K='mc_v1',$=s=>document.querySelector(s);
const DEF=()=>({bills:[],cards:[],buys:[],paidInv:{},cats:['Faculdade','Cartão','Internet','Água','Energia','Empréstimo','Alimentação','Transporte','Outros'],meths:['Pix','Boleto','Débito','Cartão de crédito','Dinheiro'],theme:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'});
let S;try{S=Object.assign(DEF(),JSON.parse(localStorage.getItem(K)))}catch(e){S=DEF()}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const _n=new Date(),TD=_n.getFullYear()+'-'+String(_n.getMonth()+1).padStart(2,'0')+'-'+String(_n.getDate()).padStart(2,'0'),CM=TD.slice(0,7);
const R=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const D=d=>d?d.split('-').reverse().join('/'):'—';
const ML=m=>['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][+m.slice(5)-1]+'/'+m.slice(2,4);
const addM=(m,k)=>{const t=+m.slice(0,4)*12+ +m.slice(5)-1+k;return Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0')};
const sm=l=>Math.round(l.reduce((t,x)=>t+x.amt,0)*100)/100;
const days=d=>Math.round((new Date(d)-new Date(TD))/864e5);
const card=id=>S.cards.find(c=>c.id==id),cn=c=>c.name||c.bank;
const pad=n=>String(Math.min(n,28)).padStart(2,'0');
const rel=d=>{const n=days(d);return n<0?`${-n} dia(s) de atraso`:n==0?'vence hoje':n==1?'vence amanhã':`em ${n} dias`};

/* parcelas de uma compra: cada parcela cai na fatura do mês de fechamento */
const insts=b=>{const c=card(b.card);if(!c)return[];const d=b.date.split('-').map(Number);let s=d[0]+'-'+String(d[1]).padStart(2,'0');if(d[2]>c.close)s=addM(s,1);
 const t=Math.round(b.val*100),q=Math.floor(t/b.n);
 return Array.from({length:b.n},(_,i)=>({buy:b,card:b.card,ym:addM(s,i),i,amt:(i==b.n-1?t-q*(b.n-1):q)/100}))};
const invDue=(c,m)=>addM(m,c.due<=c.close?1:0)+'-'+pad(c.due);
const unpaid=id=>sm(S.buys.filter(b=>b.card==id).flatMap(insts).filter(x=>!S.paidInv[id+'|'+x.ym]));
const used=c=>Math.round((c.used0+unpaid(c.id))*100)/100,avail=c=>Math.round((c.limit-used(c))*100)/100;

/* contas + faturas numa lista única */
function items(){
 const a=S.bills.map(b=>({kind:'b',id:b.id,name:b.name,desc:b.desc,cat:b.cat,amt:+b.val,due:b.due,pd:b.pd,meth:b.meth,paid:b.status=='Pago',fl:b.status=='Atrasado'}));
 const g={};S.buys.flatMap(insts).forEach(x=>{const k=x.card+'|'+x.ym;g[k]=(g[k]||0)+x.amt});
 for(const k in g){const[i,m]=k.split('|'),c=card(i);a.push({kind:'i',key:k,card:i,name:'Fatura '+cn(c),cat:'Cartão',amt:Math.round(g[k]*100)/100,due:invDue(c,m),paid:!!S.paidInv[k]})}
 return a}
const isLate=x=>!x.paid&&(x.due<TD||x.fl);
const stOf=x=>x.paid?['paid','Pago']:isLate(x)?['late','Atrasado']:['pend','Pendente'];
const bdg=x=>{const s=stOf(x);return `<span class="bd ${s[0]}">${s[1]}</span>`};
const rw=x=>`<div class="row"><span><b>${esc(x.name)}</b><br><small class="sub">${D(x.due)}${x.paid?'':' ('+rel(x.due)+')'}</small></span><span>${R(x.amt)} ${bdg(x)}</span></div>`;
const empty=t=>`<p class="empty">${t}</p>`;
const bars=(e,tot)=>e.length?e.map(([k,v])=>`<div><div class="row" style="border:0;padding:4px 0"><span>${esc(k)}</span><b>${R(v)}</b></div><div class="pb"><i style="width:${v/tot*100}%"></i></div></div>`).join(''):empty('Sem dados no período.');
const kpi=(t,v,s,c)=>`<div class="card kpi ${c||''}"><small>${t}</small><b>${v}</b><small>${s||''}</small></div>`;

/* ===== Estado de tela ===== */
let LV='',V='dash',M=CM,F={m:'',c:'',s:'',q:''},PC='',PM=CM,RF=addM(CM,-5),RT=CM;
const NAV=[['dash','▦','Dashboard','Início'],['bills','☰','Minhas Contas','Contas'],['cards','▭','Cartões de Crédito','Cartões'],['buys','⇄','Compras e Faturas','Faturas'],['rep','◔','Relatórios','Gráficos'],['set','⚙','Configurações','Ajustes']];
const go=v=>{V=v;render()};
function render(){
 document.documentElement.dataset.t=S.theme;
 $('#nav').innerHTML=NAV.map(n=>`<button class="${n[0]==V?'on':''}" onclick="go('${n[0]}')"><b>${n[1]}</b><span>${n[2]}</span><em>${n[3]}</em></button>`).join('');
 const ch=V!==LV;LV=V;const m=$('#main');m.className=ch?'enter':'';m.innerHTML=VIEWS[V]();if(ch)scrollTo(0,0)}
const toggleTheme=()=>{S.theme=S.theme=='dark'?'light':'dark';save();render()};
const done=()=>{save();render()};

/* ===== Formulário genérico (modal) ===== */
function openForm(t,f,v,cb){
 v=v||{};const d=$('#dlg'),ov=o=>Array.isArray(o)?o:[o,o];
 d.innerHTML=`<form id="fm"><h3>${t}</h3>${f.map(x=>{let h;
  if(x.t=='select'){const o=x.o.map(ov);if(v[x.k]&&!o.some(p=>p[0]==v[x.k]))o.push([v[x.k],v[x.k]]);
   h=`<select name="${x.k}">${o.map(p=>`<option value="${esc(p[0])}" ${p[0]==v[x.k]?'selected':''}>${esc(p[1])}</option>`).join('')}</select>`}
  else h=`<input name="${x.k}" type="${x.t}" ${x.r?'required':''} ${x.t=='number'?`step="${x.s||'0.01'}" min="${x.s?1:0}"${x.mx?' max="'+x.mx+'"':''}`:''} value="${esc(v[x.k]??'')}">`;
  return `<label>${x.l}${h}</label>`}).join('')}
  <div class="act"><button type="button" onclick="closeD()">Cancelar</button><button class="pri">Salvar</button></div></form>`;
 $('#fm').onsubmit=e=>{e.preventDefault();cb(Object.fromEntries(new FormData(e.target)));closeD();done()};if(d.showModal)d.showModal();else{d.classList.add('fb');d.setAttribute('open','')}}
const closeD=()=>{const d=$('#dlg');if(d.close)d.close();else d.removeAttribute('open')};

/* ===== Dashboard ===== */
function vDash(){
 const all=items(),mo=all.filter(x=>x.due.slice(0,7)==M),late=all.filter(isLate),
  up=all.filter(x=>!x.paid&&!isLate(x)).sort((a,b)=>a.due>b.due?1:-1).slice(0,6),cat={};
 mo.forEach(x=>cat[x.cat]=(cat[x.cat]||0)+x.amt);
 const ce=Object.entries(cat).sort((a,b)=>b[1]-a[1]),
  vals=[5,4,3,2,1,0].map(i=>{const m=addM(M,-i),l=all.filter(x=>x.due.slice(0,7)==m);return[m,sm(l),sm(l.filter(x=>x.paid))]}),mx=Math.max(...vals.map(v=>v[1]),1);
 const pd=all.filter(x=>x.paid),pe=all.filter(x=>!x.paid&&!isLate(x));
 return `<div class="top"><div><h1>Dashboard</h1><p class="sub">Resumo de ${ML(M)}</p></div>
 <input type="month" value="${M}" style="width:auto" onchange="M=this.value||CM;render()"></div>
 ${all.length?'':`<div class="card" style="margin-bottom:14px"><b>Comece por aqui</b><p class="sub">Cadastre sua primeira conta ou carregue exemplos para conhecer o sistema (dá para removê-los depois).</p><div class="act" style="justify-content:flex-start"><button class="pri" onclick="nb()">Nova conta</button><button onclick="demo()">Carregar exemplos</button></div></div>`}
 <div class="grid">
 ${kpi('Contas cadastradas',all.length,R(sm(all))+' no total')}
 ${kpi('Pagas',R(sm(pd)),pd.length+' conta(s)','ok')}
 ${kpi('Pendentes',R(sm(pe)),pe.length+' conta(s)','wa')}
 ${kpi('Atrasadas',R(sm(late)),late.length+' conta(s)','er')}
 ${kpi('Despesas de '+ML(M),R(sm(mo)),'pago '+R(sm(mo.filter(x=>x.paid)))+' — falta '+R(sm(mo.filter(x=>!x.paid))))}
 </div>
 <div class="grid g2">
  <div class="card"><h2>Próximas a vencer</h2>${up.length?up.map(rw).join(''):empty('Nada a vencer. Tudo em dia.')}</div>
  <div class="card"><h2>Contas atrasadas</h2>${late.length?late.sort((a,b)=>a.due>b.due?1:-1).map(rw).join(''):empty('Nenhuma conta atrasada.')}</div>
  <div class="card"><h2>Gastos por categoria em ${ML(M)}</h2>${bars(ce,sm(mo)||1)}</div>
  <div class="card"><h2>Despesas mensais (total e parte paga)</h2><div class="chart">${vals.map(v=>`<div title="${R(v[1])}"><i style="height:${v[1]/mx*85}%"><s style="height:${v[1]?v[2]/v[1]*100:0}%"></s></i>${ML(v[0])}</div>`).join('')}</div></div>
 </div>`}

/* ===== Contas ===== */
const bf=()=>[{k:'name',l:'Nome da conta',t:'text',r:1},{k:'desc',l:'Descrição ou observação',t:'text'},{k:'val',l:'Valor (R$)',t:'number',r:1},{k:'cat',l:'Categoria',t:'select',o:S.cats},{k:'due',l:'Data de vencimento',t:'date',r:1},{k:'pd',l:'Data do pagamento',t:'date'},{k:'meth',l:'Forma de pagamento',t:'select',o:S.meths},{k:'status',l:'Status',t:'select',o:['Pendente','Pago','Atrasado']}];
const fixB=b=>{b.val=+b.val;if(b.pd)b.status='Pago';else if(b.status=='Pago')b.pd=TD;return b};
const nb=()=>openForm('Nova conta',bf(),{due:TD,status:'Pendente'},o=>S.bills.push(fixB({id:uid(),...o})));
const eb=id=>{const b=S.bills.find(x=>x.id==id);openForm('Editar conta',bf(),b,o=>Object.assign(b,fixB(o)))};
const db=id=>{if(confirm('Excluir esta conta?')){S.bills=S.bills.filter(x=>x.id!=id);done()}};
const tg=id=>{const b=S.bills.find(x=>x.id==id),p=b.status=='Pago';b.status=p?'Pendente':'Pago';b.pd=p?'':TD;done()};
function bRows(){
 const q=F.q.toLowerCase(),l=items().filter(x=>x.kind=='b'&&(!F.m||x.due.slice(0,7)==F.m)&&(!F.c||x.cat==F.c)&&(!F.s||stOf(x)[0]==F.s)&&(!q||x.name.toLowerCase().includes(q))).sort((a,b)=>a.due>b.due?1:-1);
 if(!l.length)return empty('Nenhuma conta encontrada. Ajuste os filtros ou cadastre uma nova conta.');
 return `<div class="tw"><table><tr><th>Conta</th><th>Categoria</th><th>Vencimento</th><th>Pagamento</th><th>Forma</th><th class="n">Valor</th><th>Status</th><th></th></tr>
 ${l.map(x=>`<tr class="${isLate(x)?'lt':!x.paid&&days(x.due)<=3?'sn':''}"><td><b>${esc(x.name)}</b>${x.desc?`<br><small class="sub">${esc(x.desc)}</small>`:''}</td><td>${esc(x.cat)}</td><td>${D(x.due)}</td><td>${D(x.pd)}</td><td>${esc(x.meth||'—')}</td><td class="n">${R(x.amt)}</td><td>${bdg(x)}</td>
 <td><button class="sm" onclick="tg('${x.id}')">${x.paid?'Reabrir':'Pagar'}</button> <button class="sm" onclick="eb('${x.id}')">Editar</button> <button class="sm dg" onclick="db('${x.id}')">Excluir</button></td></tr>`).join('')}</table></div>
 <p class="sub" style="margin-top:10px">${l.length} conta(s) — total ${R(sm(l))}</p>`}
const setF=(k,v,full)=>{F[k]=v;full?render():$('#tb').innerHTML=bRows()};
function vBills(){
 const hist=items().filter(x=>x.kind=='b'&&x.paid).sort((a,b)=>(b.pd||'')>(a.pd||'')?1:-1).slice(0,15);
 return `<div class="top"><div><h1>Minhas Contas</h1><p class="sub">Cadastre, filtre e acompanhe o que já foi pago</p></div><button class="pri" onclick="nb()">+ Nova conta</button></div>
 <div class="bar"><input placeholder="Pesquisar pelo nome" value="${esc(F.q)}" oninput="setF('q',this.value)">
 <input type="month" value="${F.m}" title="Mês de vencimento" onchange="setF('m',this.value)">
 <select onchange="setF('c',this.value)"><option value="">Todas as categorias</option>${S.cats.map(c=>`<option ${c==F.c?'selected':''}>${esc(c)}</option>`).join('')}</select>
 <select onchange="setF('s',this.value)">${[['','Todos os status'],['pend','Pendente'],['paid','Pago'],['late','Atrasado']].map(o=>`<option value="${o[0]}" ${o[0]==F.s?'selected':''}>${o[1]}</option>`).join('')}</select>
 <button onclick="F={m:'',c:'',s:'',q:''};render()">Limpar</button></div>
 <div class="card" id="tb">${bRows()}</div>
 <div class="card" style="margin-top:14px"><h2>Histórico de pagamentos</h2>${hist.length?hist.map(x=>`<div class="row"><span><b>${esc(x.name)}</b><br><small class="sub">Pago em ${D(x.pd)} via ${esc(x.meth||'—')}</small></span><b>${R(x.amt)}</b></div>`).join(''):empty('Nenhum pagamento registrado ainda.')}</div>`}

/* ===== Cartões ===== */
const cf=()=>[{k:'bank',l:'Nome do cartão ou banco',t:'text',r:1},{k:'name',l:'Nome personalizado (ex: Nubank)',t:'text'},{k:'brand',l:'Bandeira',t:'select',o:['Visa','Mastercard','Elo','American Express','Hipercard','Outra']},{k:'limit',l:'Limite total (R$)',t:'number',r:1},{k:'avail',l:'Limite disponível (R$)',t:'number',r:1},{k:'close',l:'Dia de fechamento da fatura',t:'number',s:1,mx:31,r:1},{k:'due',l:'Dia de vencimento',t:'number',s:1,mx:31,r:1},{k:'color',l:'Cor do cartão',t:'color'}];
function sc(o,c){const n=!c;c=c||{id:uid()};Object.assign(c,o,{limit:+o.limit,close:+o.close,due:+o.due});c.used0=Math.max(0,Math.round((c.limit-o.avail-unpaid(c.id))*100)/100);delete c.avail;if(n)S.cards.push(c)}
const nc=()=>openForm('Novo cartão',cf(),{color:'#4f46e5',close:20,due:27},o=>sc(o));
const ec=id=>{const c=card(id);openForm('Editar cartão',cf(),{...c,avail:avail(c)},o=>sc(o,c))};
const dc=id=>{if(confirm('Excluir este cartão e todas as compras dele?')){S.cards=S.cards.filter(c=>c.id!=id);S.buys=S.buys.filter(b=>b.card!=id);for(const k in S.paidInv)if(k.startsWith(id+'|'))delete S.paidInv[k];done()}};
function vCards(){
 return `<div class="top"><div><h1>Cartões de Crédito</h1><p class="sub">Limites, fechamento e vencimento</p></div><button class="pri" onclick="nc()">+ Novo cartão</button></div>
 ${S.cards.length?`<div class="grid g2">${S.cards.map(c=>{const u=used(c),inv=items().find(x=>x.key==c.id+'|'+CM);return `<div class="cc" style="background:${c.color} linear-gradient(135deg,rgba(255,255,255,.18),rgba(0,0,0,.4))">
 <div class="row" style="border:0;padding:0"><b style="font-size:18px">${esc(cn(c))}</b><span>${esc(c.brand)}</span></div><small>${esc(c.bank)}</small>
 <div style="font-size:24px;font-weight:700">${R(avail(c))}</div><small>disponível de ${R(c.limit)}</small>
 <div class="pb"><i style="width:${Math.min(100,u/c.limit*100)}%"></i></div>
 <small>Usado ${R(u)} — fecha dia ${c.close}, vence dia ${c.due}</small><small>Fatura de ${ML(CM)}: ${inv?R(inv.amt):R(0)}</small>
 <div class="acts"><button onclick="PC='${c.id}';nbuy()">+ Compra</button><button onclick="PC='${c.id}';go('buys')">Faturas</button><button onclick="ec('${c.id}')">Editar</button><button onclick="dc('${c.id}')">Excluir</button></div></div>`}).join('')}</div>`:`<div class="card">${empty('Nenhum cartão cadastrado. Adicione o primeiro para registrar compras e faturas.')}</div>`}`}

/* ===== Compras e faturas ===== */
const pf=()=>[{k:'card',l:'Cartão',t:'select',o:S.cards.map(c=>[c.id,cn(c)])},{k:'desc',l:'Descrição',t:'text',r:1},{k:'val',l:'Valor total (R$)',t:'number',r:1},{k:'date',l:'Data da compra',t:'date',r:1},{k:'n',l:'Parcelas (1 = à vista)',t:'number',s:1,mx:48,r:1}];
const fixP=o=>({...o,val:+o.val,n:Math.max(1,+o.n)});
const nbuy=()=>S.cards.length?openForm('Nova compra',pf(),{card:PC||S.cards[0].id,date:TD,n:1},o=>S.buys.push({id:uid(),...fixP(o)})):alert('Cadastre um cartão primeiro.');
const ebuy=id=>{const b=S.buys.find(x=>x.id==id);openForm('Editar compra',pf(),b,o=>Object.assign(b,fixP(o)))};
const dbuy=id=>{if(confirm('Excluir esta compra?')){S.buys=S.buys.filter(b=>b.id!=id);done()}};
const payInv=k=>{S.paidInv[k]?delete S.paidInv[k]:S.paidInv[k]=TD;done()};
function vBuys(){
 const h=`<div class="top"><div><h1>Compras e Faturas</h1><p class="sub">Acompanhe cada fatura e marque como paga</p></div><button class="pri" onclick="nbuy()">+ Nova compra</button></div>`;
 if(!S.cards.length)return h+`<div class="card">${empty('Cadastre um cartão em "Cartões de Crédito" para registrar compras.')}</div>`;
 if(!card(PC))PC=S.cards[0].id;
 const c=card(PC),all=S.buys.filter(b=>b.card==PC).flatMap(insts),key=PC+'|'+PM,inv=all.filter(x=>x.ym==PM),t=sm(inv),pg=!!S.paidInv[key],
  yms=[...new Set(all.map(x=>x.ym))].sort().reverse();
 return h+`<div class="bar"><select onchange="PC=this.value;render()">${S.cards.map(x=>`<option value="${x.id}" ${x.id==PC?'selected':''}>${esc(cn(x))}</option>`).join('')}</select><input type="month" value="${PM}" onchange="PM=this.value||CM;render()"></div>
 <div class="grid g2"><div class="card"><div class="row" style="border:0"><h2>Fatura de ${ML(PM)}</h2>${t?bdg({paid:pg,due:invDue(c,PM)}):''}</div>
 <p class="sub">Vencimento ${D(invDue(c,PM))} — fechamento dia ${c.close}</p><div class="kpi"><b>${R(t)}</b></div>
 ${inv.length?inv.map(x=>`<div class="row"><span><b>${esc(x.buy.desc)}</b><br><small class="sub">${D(x.buy.date)}${x.buy.n>1?` — parcela ${x.i+1}/${x.buy.n}`:''}</small></span><b>${R(x.amt)}</b></div>`).join('')+`<div class="act"><button class="${pg?'':'pri'}" onclick="payInv('${key}')">${pg?'Reabrir fatura':'Marcar fatura como paga'}</button></div>`:empty('Sem compras nesta fatura.')}</div>
 <div class="card"><h2>Todas as faturas</h2>${yms.length?yms.map(m=>{const s=sm(all.filter(x=>x.ym==m)),p=!!S.paidInv[PC+'|'+m];return `<div class="row"><span><b>${ML(m)}</b> <small class="sub">vence ${D(invDue(c,m))}</small></span><span>${R(s)} ${bdg({paid:p,due:invDue(c,m)})} <button class="sm" onclick="PM='${m}';render()">Ver</button></span></div>`}).join(''):empty('Nenhuma fatura ainda.')}</div></div>
 <div class="card" style="margin-top:14px"><h2>Compras de ${esc(cn(c))}</h2>${S.buys.filter(b=>b.card==PC).sort((a,b)=>b.date>a.date?1:-1).map(b=>`<div class="row"><span><b>${esc(b.desc)}</b><br><small class="sub">${D(b.date)} — ${b.n>1?b.n+'x de '+R(b.val/b.n):'à vista'}</small></span><span>${R(b.val)} <button class="sm" onclick="ebuy('${b.id}')">Editar</button> <button class="sm dg" onclick="dbuy('${b.id}')">Excluir</button></span></div>`).join('')||empty('Nenhuma compra neste cartão.')}</div>`}

/* ===== Relatórios ===== */
function vRep(){
 if(RF>RT)RF=RT;const ms=[];for(let m=RF;m<=RT&&ms.length<36;m=addM(m,1))ms.push(m);
 const all=items(),inR=all.filter(x=>x.due.slice(0,7)>=RF&&x.due.slice(0,7)<=RT),tot=m=>sm(all.filter(x=>x.due.slice(0,7)==m)),cat={};
 inR.forEach(x=>cat[x.cat]=(cat[x.cat]||0)+x.amt);
 const ce=Object.entries(cat).sort((a,b)=>b[1]-a[1]),cs=S.cards.map(c=>[cn(c),sm(inR.filter(x=>x.card==c.id))]);
 return `<div class="top"><div><h1>Relatórios</h1><p class="sub">Compare períodos e veja para onde vai o dinheiro</p></div>
 <div class="bar" style="margin:0"><input type="month" value="${RF}" onchange="RF=this.value||RF;render()"><input type="month" value="${RT}" onchange="RT=this.value||RT;render()"></div></div>
 <div class="grid">${kpi('Já gasto (pago)',R(sm(inR.filter(x=>x.paid))),'no período','ok')}${kpi('Ainda a pagar',R(sm(inR.filter(x=>!x.paid))),'no período','wa')}${kpi('Total do período',R(sm(inR)),inR.length+' lançamento(s)')}</div>
 <div class="grid g2"><div class="card"><h2>Por categoria</h2>${bars(ce,sm(inR)||1)}</div>
 <div class="card"><h2>Por cartão</h2>${S.cards.length?bars(cs,Math.max(...cs.map(c=>c[1]),1)):empty('Sem cartões cadastrados.')}</div></div>
 <div class="card" style="margin-top:14px"><h2>Comparação e histórico mensal</h2><div class="tw"><table><tr><th>Mês</th><th class="n">Contas</th><th class="n">Cartões</th><th class="n">Total</th><th class="n">Variação</th></tr>
 ${ms.map(m=>{const l=all.filter(x=>x.due.slice(0,7)==m),t=sm(l),p=tot(addM(m,-1)),v=p?(t-p)/p*100:null;return `<tr><td>${ML(m)}</td><td class="n">${R(sm(l.filter(x=>x.kind=='b')))}</td><td class="n">${R(sm(l.filter(x=>x.kind=='i')))}</td><td class="n"><b>${R(t)}</b></td><td class="n" style="color:var(--${v==null?'mu':v>0?'er':'ok'})">${v==null?'—':(v>0?'+':'')+v.toFixed(1).replace('.',',')+'%'}</td></tr>`}).join('')}</table></div></div>`}

/* ===== Configurações ===== */
const lst=(k,t)=>`<div class="card"><h2>${t}</h2><div class="chips">${S[k].map((x,i)=>`<span class="chip">${esc(x)}<button class="sm ghost" title="Renomear" onclick="rn('${k}',${i})">✎</button><button class="sm ghost dg" title="Excluir" onclick="rm('${k}',${i})">✕</button></span>`).join('')||empty('Lista vazia.')}</div>
 <div class="bar" style="margin:12px 0 0"><input id="ni_${k}" placeholder="Novo item"><button class="pri" onclick="ad('${k}')">Adicionar</button></div></div>`;
const FK={cats:'cat',meths:'meth'};
function rn(k,i){const n=(prompt('Novo nome:',S[k][i])||'').trim();if(!n||S[k].includes(n))return;S.bills.forEach(b=>{if(b[FK[k]]==S[k][i])b[FK[k]]=n});S[k][i]=n;done()}
const rm=(k,i)=>{if(confirm('Excluir "'+S[k][i]+'"? As contas existentes mantêm o texto atual.')){S[k].splice(i,1);done()}};
const ad=k=>{const n=$('#ni_'+k).value.trim();if(n&&!S[k].includes(n)){S[k].push(n);done()}};
const exportData=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download='financas-'+TD+'.json';a.click()};
$('#imp').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);if(!Array.isArray(o.bills)||!Array.isArray(o.cards))throw 0;if(confirm('Substituir todos os dados atuais pelo backup?')){S=Object.assign(DEF(),o);done()}}catch(x){alert('Arquivo de backup inválido.')}e.target.value=''};r.readAsText(f)};
function demo(){const p=addM(CM,-1),c=uid();
 S.bills.push(...[['Mensalidade da faculdade','Faculdade',650,CM+'-05','Pago','Boleto'],['Internet','Internet',99.9,CM+'-10','Pendente','Pix'],['Energia','Energia',187.35,CM+'-20','Pendente','Boleto'],['Água','Água',74.2,p+'-15','Pendente','Boleto']].map(a=>({id:uid(),d:1,name:a[0],desc:'Exemplo',cat:a[1],val:a[2],due:a[3],status:a[4],pd:a[4]=='Pago'?a[3]:'',meth:a[5]})));
 S.cards.push({id:c,d:1,bank:'Banco Exemplo',name:'Cartão Demo',brand:'Mastercard',limit:5000,used0:0,close:20,due:27,color:'#6d28d9'});
 S.buys.push({id:uid(),d:1,card:c,desc:'Notebook',val:2400,date:CM+'-03',n:6},{id:uid(),d:1,card:c,desc:'Mercado',val:350.5,date:CM+'-08',n:1});done()}
function rmDemo(){S.bills=S.bills.filter(x=>!x.d);S.cards=S.cards.filter(x=>!x.d);S.buys=S.buys.filter(x=>!x.d&&card(x.card));done()}
function wipe(){if(confirm('Apagar TODOS os dados deste navegador? Esta ação não pode ser desfeita.')){const t=S.theme;S=DEF();S.theme=t;done()}}
const vSet=()=>`<div class="top"><div><h1>Configurações</h1><p class="sub">Personalize categorias, formas de pagamento e dados</p></div></div>
 <div class="grid g2">${lst('cats','Categorias de despesas')}${lst('meths','Formas de pagamento')}
 <div class="card"><h2>Aparência</h2><p class="sub" style="margin-bottom:10px">Tema atual: ${S.theme=='dark'?'escuro':'claro'} (salvo automaticamente)</p><button onclick="toggleTheme()">Alternar para tema ${S.theme=='dark'?'claro':'escuro'}</button></div>
 <div class="card"><h2>Backup</h2><p class="sub" style="margin-bottom:10px">Exporte seus dados em JSON ou restaure um backup.</p><div class="act" style="justify-content:flex-start;margin:0"><button class="pri" onclick="exportData()">Exportar backup</button><button onclick="$('#imp').click()">Importar backup</button></div></div>
 <div class="card"><h2>Dados de exemplo e limpeza</h2><div class="act" style="justify-content:flex-start;margin:0;flex-wrap:wrap"><button onclick="demo()">Carregar exemplos</button><button onclick="rmDemo()">Remover exemplos</button><button class="dg" onclick="wipe()">Apagar tudo</button></div></div></div>`;
const VIEWS={dash:vDash,bills:vBills,cards:vCards,buys:vBuys,rep:vRep,set:vSet};
render();
