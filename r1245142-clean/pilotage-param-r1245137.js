/* SIGMA R12.45.137 TEST — information et suspension conservatoire ; aucune création ni validation de politique. */
(function(root){'use strict';
const TABLE='SIGMA_V2_STATS_PARAM';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
function latest(rows){if(!Array.isArray(rows)||rows.some(r=>!Number.isSafeInteger(r.id)||r.id<=0)||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Journal non vérifiable.');return [...rows].sort((a,b)=>b.id-a.id)[0]||null;}
function stamp(p){return JSON.stringify(p?[p.id,p.Actif,p.Seuil,p.Auteur_Email,p.Date_Action,p.Attestation_TEST_JSON,p.Diffusion_Test_Valide_ACL,p.Politique_Test_SHA256]:null);}
function mount(host,ctx){let busy=false;const alive=()=>host.isConnected&&ctx.allowed();
const heading=()=>el('h2','Confidentialité et couverture — R12.45.142 CLEAN TEST');
async function load(){host.replaceChildren(heading(),el('p','Actualisation…','hint'));try{const p=latest(ctx.rows(await ctx.api.fetchTable(TABLE)));if(alive())render(p);}catch{if(alive())host.replaceChildren(heading(),el('p','Pilotage suspendu : journal de politique indisponible. Aucun chiffre courant ni export. Actualisez ou contactez le responsable habilité.','hint'));}}
function render(p){host.replaceChildren(heading(),el('p','Le paramétrage statistique présente la politique en vigueur, le seuil de confidentialité et la couverture attestée. Les politiques réelles et leurs responsabilités de validation et diffusion doivent être arrêtées par la MOA et le DPO ; aucune activation de politique réelle n’est proposée ici.','hint'));
const enabled=p?.Diffusion_Test_Valide_ACL===true;
let label=!p?'Pilotage suspendu : aucune politique enregistrée. Ce n’est pas un zéro observé.':p.Actif===false?'Pilotage suspendu : dernière politique inactive ; aucun retour automatique à une politique antérieure.':enabled?'Politique fictive TEST n° '+p.id+' · attestations enregistrées · protection active.':'Pilotage suspendu : dernière politique incomplète ou non admissible en TEST.';
host.append(el('p',label,'hint'),el('p','Sans politique admissible et couverture attestée, aucun chiffre courant ni export. Les bilans antérieurement arrêtés restent consultables selon leurs droits. Owner est un compte technique ; l’habilitation initiale AN et l’autorité de validation réelle sont distinctes. Pour présenter les tableaux de bord sans données réelles, utilisez un document distinct de démonstration avec une politique TEST_FICTIF et des exercices attestés.','hint'));
if(enabled){
try{
 const a=JSON.parse(p.Attestation_TEST_JSON);
 if(a.mode!=='TEST_FICTIF'||!Array.isArray(a.couvertures)||!Number.isInteger(p.Seuil))throw Error('Couverture invalide.');
 const d=el('div',undefined,'pilotage-context');for(const [k,v] of [['Mode','Démonstration fictive — TEST_FICTIF'],['Seuil de confidentialité',String(p.Seuil)],['Référence de la politique',a.reference],['Blocs attestés',String(a.couvertures.length)]]){const card=el('div');card.append(el('span',k),el('strong',v));d.append(card);}host.append(d);
 const details=el('details',undefined,'pilotage-method');details.open=true;details.append(el('summary','Couvertures attestées — données fictives'));
 const wrap=el('div',undefined,'pilotage-table-scroll'),table=el('table',undefined,'pilotage-table'),thead=el('thead'),tr=el('tr');
 for(const k of ['Cellule','Bloc calendaire','Date d’attestation','Référence fictive']){const th=el('th',k);th.scope='col';tr.append(th);}thead.append(tr);table.append(thead);const tbody=el('tbody');
 for(const r of a.couvertures){const row=el('tr');for(const v of [r.code,r.bloc,r.date,r.reference])row.append(el('td',String(v??'—')));tbody.append(row);}table.append(tbody);wrap.append(table);details.append(wrap);host.append(details);
}catch{host.append(el('p','Détail de couverture non interprétable. Actualisez avant de consulter les restitutions.','hint'));}
}else{host.append(el('p','À préparer avant la mise en service : seuil de confidentialité, cellules et périodes observées, justificatifs de couverture et responsables de validation. Ne pas utiliser une politique fictive sur des données réelles.','hint'));}
if(!p||p.Actif!==true)return;
const b=el('button','Suspendre le pilotage courant','btn btn-light');b.type='button';const msg=el('p','','hint');msg.setAttribute('role','status');host.append(b,msg);
b.onclick=async()=>{if(busy||!alive()||!confirm('Suspendre les restitutions courantes ? Les bilans arrêtés sont conservés.'))return;try{busy=true;b.disabled=true;const fresh=latest(ctx.rows(await ctx.api.fetchTable(TABLE)));if(!fresh||fresh.Actif!==true||stamp(fresh)!==stamp(p)||!alive()||!Number.isInteger(fresh.Seuil)||fresh.Seuil<2||fresh.Seuil>100)throw Error('Politique modifiée ou indisponible. Actualisez.');await ctx.api.applyUserActions([['AddRecord',TABLE,null,{Actif:false,Seuil:fresh.Seuil}]]);if(alive())await ctx.reload();}catch(e){if(alive())msg.textContent='Suspension non confirmée. Actualisez avant toute nouvelle tentative. '+String(e.message||e);}finally{busy=false;b.disabled=false;}};}
load();}root.SigmaPilotageParam=Object.freeze({mount,latest,TABLE});})(typeof window==='undefined'?globalThis:window);
