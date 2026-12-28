/* SIGMA R12.45.132 TEST — archivage RC et demandes d’élimination non destructives. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaArchives=api;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
const POLICY='SIGMA_V2_ARCHIVAGE_PARAM', JOURNAL='SIGMA_V2_ARCHIVAGE_JOURNAL';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
function parse(raw,fallback){try{const x=JSON.parse(raw);return x&&typeof x==='object'?x:fallback;}catch{return fallback;}}
function latest(rows){return Array.isArray(rows)&&rows.length?rows.reduce((a,b)=>a.id>b.id?a:b):null;}
function config(day,month,years,enabled,delay=0){const Jour=Number(day),Mois=Number(month),Duree_Ans=Number(years),Delai_Archivage_Ans=Number(delay);if(![Jour,Mois,Duree_Ans,Delai_Archivage_Ans].every(Number.isInteger)||Delai_Archivage_Ans<0||Delai_Archivage_Ans>Duree_Ans||Mois<1||Mois>12||Jour<1||Jour>(Mois===2?28:[4,6,9,11].includes(Mois)?30:31)||Duree_Ans<1||Duree_Ans>100)throw Error('Date annuelle invalide ou durée hors limites (1–100 ans).');return {Jour,Mois,Duree_Ans,Delai_Archivage_Ans,Actif:enabled===true};}
function yearOf(d){const n=Number(d?.Date_Cloture);return n>0?new Date(n*1000).getUTCFullYear():0;}
function matches(d,category,year){const archived=d?.Archivee_ACL===true;return category==='archives'?archived&&(!year||yearOf(d)===Number(year)):!archived;}
function aggregate(cells,year){const out={total:0,new:0,active:0,closed:0,archived:0};for(const cell of cells){const all=parse(cell.Pilotage_JSON,null);if(!all||Array.isArray(all))return null;const entries=year?[all[String(year)]||{}]:Object.values(all);for(const x of entries)for(const k of Object.keys(out)){const n=x[k]??0;if(!Number.isSafeInteger(n)||n<0)return null;out[k]+=n;}}return out;}
function catalog(p){const rows=parse(p?.Catalogue_JSON,null);if(!Array.isArray(rows)||p.Parametres_Valides_ACL!==true||rows.some(r=>!Number.isSafeInteger(r.id)||r.id<=0||!Number.isSafeInteger(r.cycle)||r.cycle<=0))throw Error('Catalogue des archives indisponible. Actualisez.');return rows;}
function event(r,p,action,motif){if(!r||!p||!['Archivage','Désarchivage'].includes(action)||typeof motif!=='string'||!motif.trim()||motif.trim().length>500)throw Error('Demande invalide.');if(action==='Archivage'&&r.eligible!==true||action==='Désarchivage'&&r.archived!==true)throw Error('Action non autorisée.');return ['AddRecord',JOURNAL,null,{Dossier_Id:r.id,Cycle_Cloture:r.cycle,Precedent:r.previous||0,Politique_Id:p.id,Action:action,Motif:motif.trim()}];}
function dashboard(root,cells,national){if(!root)return;const previous=root.querySelector('select')?.value;root.replaceChildren();root.append(el('h2',national?'Pilotage national':'Pilotage de ma cellule'),el('p','Indicateurs non nominatifs calculés dans Grist. Année de saisine ; statut actuel des dossiers. Les archives sont incluses dans les clôturés.','hint'));if(!Array.isArray(cells)||cells.some(c=>!parse(c.Pilotage_JSON,null))){root.append(el('p','Données statistiques indisponibles ou non autorisées.','hint'));return;}const years=[...new Set(cells.flatMap(c=>Object.keys(parse(c.Pilotage_JSON,{}))))].filter(y=>/^\d{4}$/.test(y)).sort().reverse();const toolbar=el('div',undefined,'archive-toolbar'),label=el('label','Année de saisine ','field'),sel=el('select');sel.add(new Option('Toutes les années',''));for(const y of years)sel.add(new Option(y,y));if(previous!==undefined&&[...sel.options].some(o=>o.value===previous))sel.value=previous;label.append(sel);toolbar.append(label);const cl=el('label',national?'Périmètre ':'Cellule ','field'),cs=el('select');cs.add(new Option(national?'Toutes les cellules':'Toutes mes cellules',''));for(const c of cells)cs.add(new Option(c.Nom||c.Code||'Cellule '+c.id,String(c.id)));cl.append(cs);toolbar.append(cl);root.append(toolbar);const body=el('div');root.append(body);function draw(){body.replaceChildren();const subset=cs.value?cells.filter(c=>String(c.id)===cs.value):cells;const data=aggregate(subset,sel.value);if(!data){body.append(el('p','Données indisponibles.','hint'));return;}const grid=el('div',undefined,'archive-kpis');for(const [k,l] of [['total','Signalements reçus'],['new','Nouveaux'],['active','En cours'],['closed','Clôturés'],['archived','Dont archivés']]){const card=el('div',undefined,'archive-kpi');card.append(el('span',l),el('strong',data[k].toLocaleString('fr-FR')));grid.append(card);}body.append(grid);const chart=el('div',undefined,'archive-chart');for(const [k,l] of [['new','Nouveaux'],['active','En cours'],['closed','Clôturés']]){const line=el('div',undefined,'archive-bar-line'),bar=el('div',undefined,'archive-bar'),fill=el('div',undefined,'archive-fill '+k);fill.style.width=(data.total?Math.min(100,data[k]/data.total*100):0)+'%';bar.append(fill);line.append(el('span',l),bar,el('strong',data[k]));chart.append(line);}body.append(chart);if(!data.total)body.append(el('p','Aucun signalement dans ce périmètre.','hint'));if(national)body.append(el('p',subset.filter(c=>c.Active===true&&c.Archivee===false).length+' cellule(s) active(s) · pas de données nominatives.','hint'));}sel.addEventListener('change',draw);cs.addEventListener('change',draw);draw();}
function mount(root,ctx){let busy=false,epoch=0;async function load(){const token=++epoch;root.replaceChildren(el('h2','Archivage et conservation'),el('p','Actualisation…','hint'));try{const p=latest(ctx.rows(await ctx.api.fetchTable(POLICY)));if(token!==epoch)return;render(p);}catch(e){if(token===epoch)root.replaceChildren(el('h2','Archivage et conservation'),el('p','Accès indisponible : '+String(e.message||e),'hint'));}}
function render(p){root.replaceChildren(el('h2','Archivage et conservation'),el('p','Les dossiers restent dans leur table. Classement selon l’année de clôture. Aucune suppression automatique ni définitive dans cette version.','hint'));const form=el('form',undefined,'archive-toolbar'),inputs={};for(const [k,l,min,max] of [['Jour','Jour',1,31],['Mois','Mois',1,12],['Duree_Ans','Conservation totale (ans)',1,100],['Delai_Archivage_Ans','Délai avant archivage (ans)',0,100]]){const label=el('label',l,'field'),i=el('input');i.type='number';i.min=min;i.max=max;i.step='1';i.required=true;i.value=p?.[k]??'';inputs[k]=i;label.append(i);form.append(label);}const enabled=el('input');enabled.type='checkbox';enabled.checked=p?.Actif===true;const lab=el('label','Activer la politique ','archive-check');lab.append(enabled);form.append(lab);const save=el('button','Enregistrer','btn');save.type='submit';form.append(save);if(!p)root.append(el('p','Aucune politique enregistrée. Renseignez uniquement les paramètres de conservation validés par les autorités compétentes. Aucun délai n’est présaisi, et la politique est inactive par défaut.','hint'));root.append(form);const message=el('p','', 'hint');message.setAttribute('role','status');root.append(message);
async function operate(fn){if(busy||!ctx.allowed())return;busy=true;for(const n of root.querySelectorAll('button,input,select'))n.disabled=true;try{await fn();await load();}catch(e){message.textContent=String(e.message||e)+' — actualisez avant de réessayer.';for(const n of root.querySelectorAll('button,input,select'))n.disabled=false;}finally{busy=false;}}
form.addEventListener('submit',ev=>{ev.preventDefault();if(!form.reportValidity())return;operate(async()=>{const values=config(inputs.Jour.value,inputs.Mois.value,inputs.Duree_Ans.value,enabled.checked,inputs.Delai_Archivage_Ans.value);const fresh=latest(ctx.rows(await ctx.api.fetchTable(POLICY)));if((fresh?.id??null)!==(p?.id??null))throw Error('Paramétrage modifié par un autre utilisateur.');if(values.Actif&&!confirm('Confirmez-vous l’activation de cette politique de conservation validée ? Aucun dossier ne sera supprimé automatiquement.'))return;if(!ctx.allowed())throw Error('Session hors périmètre.');await ctx.api.applyUserActions([['AddRecord',POLICY,null,values]]);});});
if(!p){root.append(el('p','Aucun catalogue disponible tant que le premier paramétrage n’est pas enregistré.','hint'));return;}let rows;try{rows=catalog(p);}catch(e){root.append(el('p',e.message,'hint'));return;}const archived=rows.filter(r=>r.archived===true),due=rows.filter(r=>r.eligible===true),expired=archived.filter(r=>r.remaining<=0),near=archived.filter(r=>r.remaining>0&&r.remaining<=90);const kpis=el('div',undefined,'archive-kpis');for(const [v,l] of [[archived.length,'Archivés'],[due.length,'À archiver'],[near.length,'Échéance ≤ 90 jours'],[expired.length,'Échéance dépassée']]){const n=el('div',undefined,'archive-kpi');n.append(el('span',l),el('strong',v));kpis.append(n);}root.append(kpis);root.append(el('p','Les RC déclenchent les archivages de leurs cellules ; suivi national en consultation seule. Un délai de 0 conserve la règle annuelle existante (année de clôture antérieure et date annuelle atteinte).','hint'));for(const year of [...new Set(archived.map(r=>r.year))].sort((a,b)=>b-a)){const group=el('details',undefined,'archive-year'),list=archived.filter(r=>r.year===year);group.append(el('summary','Archives '+year+' · '+list.length+' dossier(s)'));for(const r of list){const line=el('div',undefined,'archive-record'),desc=el('div');desc.append(el('strong','Dossier technique n° '+r.id),el('p','Clôture : '+r.closed+' · échéance : '+r.expiry+(r.remaining<=0?' — dépassée':''),'hint'));line.append(desc);group.append(line);}root.append(group);}if(!archived.length)root.append(el('p','Aucune archive pour le moment.','hint'));}
return {load};}

// R12.45.132 — catalogue minimal calculé côté Grist. Aucun accès à la table
// nationale ni aux récits, pièces ou motifs historiques n'est requis par le RC.
const CELLS='SIGMA_CELLULES';
function rcCatalog(cell){
 if(!cell||cell.Active!==true||cell.Archivee!==false||cell.Composition_RC_UI_ACL!==true)throw Error('Cellule non autorisée.');
 const p=parse(cell.Archivage_RC_JSON,null);
 if(!p||p.cell!==cell.id||!Number.isSafeInteger(p.id)||p.id<=0||p.Parametres_Valides_ACL!==true||!Array.isArray(p.rows))throw Error('Catalogue de la cellule indisponible.');
 const rows=catalog({...p,Catalogue_JSON:JSON.stringify(p.rows)});
 if(new Set(rows.map(r=>r.id)).size!==rows.length||rows.some(r=>typeof r.closed!=='string'||typeof r.expiry!=='string'||!Number.isSafeInteger(r.previous)||r.previous<0||typeof r.archived!=='boolean'||typeof r.eligible!=='boolean'))throw Error('Catalogue incohérent.');
 return {...p,rows};
}
function planRc(previous,current,ids,action,motif){
 if(previous.cell!==current.cell||previous.id!==current.id||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('Politique ou sélection modifiée.');
 return ids.map(id=>{
  const old=previous.rows.find(r=>r.id===id),r=current.rows.find(r=>r.id===id);
  if(!old||!r||old.cycle!==r.cycle||old.previous!==r.previous||old.eligible!==r.eligible||old.archived!==r.archived)throw Error('Un dossier a changé. Actualisez et confirmez à nouveau.');
  return event(r,current,action,motif);
 });
}

const ELIM_JOURNAL='SIGMA_V2_ELIMINATION_JOURNAL';
const ELIM_ACTIONS={Demande:'Préparer une demande d’élimination',Gel:'Suspendre l’élimination',Annulation:'Annuler la demande',Demande_Levee:'Demander l’examen de la levée du gel'};
const ELIM_CODES={Demande:['Echeance_conservation'],Gel:['Contentieux','Obligation_conservation','Autre_gel'],Annulation:['Retrait_demande'],Demande_Levee:['Examen_levee']};
const ELIM_LABELS={Echeance_conservation:'Échéance de conservation',Contentieux:'Contentieux ou recours',Obligation_conservation:'Obligation de conservation',Autre_gel:'Autre motif de gel',Retrait_demande:'Retrait de la demande',Examen_levee:'Examen de la levée'};
function eliminationCatalog(cell){
 if(!cell||cell.Active!==true||cell.Archivee!==false||cell.Composition_RC_UI_ACL!==true)throw Error('Cellule non autorisée.');
 const p=parse(cell.Elimination_RC_JSON,null);
 if(!p||p.cell!==cell.id||!Array.isArray(p.rows))throw Error('Catalogue d’élimination indisponible.');
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 if(new Set(p.rows.map(r=>r.id)).size!==p.rows.length||p.rows.some(r=>!integer(r.id)||!r.id||typeof r.incoherent!=='boolean'||(!r.incoherent&&(!integer(r.cycle)||!r.cycle||!integer(r.archive)||!integer(r.politique)||!integer(r.precedent)||['gel','levee','demande','ancienne','eligible'].some(k=>typeof r[k]!=='boolean')))))throw Error('Catalogue d’élimination incohérent.');
 return p;
}
function elimAllowed(r,action){if(!r||r.incoherent)return false;switch(action){case 'Demande':return r.eligible&&!r.gel&&!r.demande;case 'Gel':return !r.gel;case 'Annulation':return !r.gel&&(r.demande||r.ancienne);case 'Demande_Levee':return r.gel&&!r.levee;default:return false;}}
function rcGrant(rows,cell,actor){
 if(typeof actor!=='string'||!actor||!Array.isArray(rows))return 0;
 const grants=rows.filter(h=>h.Email===actor&&h.Cellule===cell&&h.Role==='RC'&&h.Actif===true&&h.Mode_Manuel_ACL===true&&(h.Date_Fin===null||h.Date_Fin===0||h.Date_Fin===''));
 return grants.length===1&&Number.isSafeInteger(grants[0].id)&&grants[0].id>0?grants[0].id:0;
}
function planElimination(previous,current,id,action,code,confirmedGrant,freshGrant){
 if(!Number.isSafeInteger(confirmedGrant)||confirmedGrant<=0||confirmedGrant!==freshGrant)throw Error('Habilitation RC modifiée ou indisponible : actualisez et confirmez de nouveau.');
 if(previous.cell!==current.cell)throw Error('Cellule modifiée.');
 const old=previous.rows.find(r=>r.id===id),r=current.rows.find(r=>r.id===id);
 if(!elimAllowed(old,action)||!elimAllowed(r,action)||['cycle','archive','politique','precedent','gel','levee','demande','ancienne','eligible'].some(k=>old[k]!==r[k]))throw Error('Situation modifiée : actualisez et confirmez de nouveau.');
 if(!ELIM_CODES[action]?.includes(code))throw Error('Motif non autorisé.');
 return [['AddRecord',ELIM_JOURNAL,null,{Dossier_Id:id,Cellule_Id:current.cell,Cycle_Cloture:r.cycle,Archive_Id:r.archive,Politique_Id:r.politique,Precedent:r.precedent,Action:action,Motif_Code:code,Habilitation_RC_Id:confirmedGrant}]];
}
function renderElimination(root,cell,ctx){
 const group=el('details',undefined,'archive-year');group.append(el('summary','Demandes d’élimination et gels'));root.append(group);
 group.append(el('p','Préparation uniquement. Aucun dossier, document ou fichier ne sera supprimé. Un gel reste actif même après une demande de levée.','hint'));
 let p;try{if(!ctx.grant)throw Error('Habilitation RC indisponible : actualisez.');p=eliminationCatalog(cell);}catch(e){group.append(el('p',String(e.message||e),'hint'));return;}
 const msg=el('p','','hint');msg.setAttribute('role','status');group.append(msg);
 for(const r of p.rows){
  const line=el('div',undefined,'archive-record'),desc=el('div');
  let status=r.incoherent?'Historique incohérent — aucune action':r.gel?(r.levee?'Gel actif — examen demandé':'Gel actif'):r.demande?'Demande enregistrée — aucune autorisation de destruction':r.ancienne?'Ancienne demande devenue obsolète':r.eligible?'Échéance atteinte — demande possible':'Non éligible à une demande';
  desc.append(el('strong','Dossier technique n° '+r.id),el('p',status,'hint'));line.append(desc);
  for(const action of Object.keys(ELIM_ACTIONS))if(elimAllowed(r,action)){
   const panel=el('div');let codes=ELIM_CODES[action],sel=el('select');sel.setAttribute('aria-label','Motif '+ELIM_ACTIONS[action]+' dossier '+r.id);for(const code of codes)sel.add(new Option(ELIM_LABELS[code],code));
   if(codes.length>1)panel.append(sel);
   const b=el('button',ELIM_ACTIONS[action],'btn btn-light');b.type='button';b.addEventListener('click',()=>ctx.operate(p,r.id,action,sel.value,msg,ctx.grant));panel.append(b);line.append(panel);
  }group.append(line);
 }
 if(!p.rows.length)group.append(el('p','Aucun dossier clôturé dans cette cellule.','hint'));
}

function mountRc(root,ctx){
 let busy=false,epoch=0;
 function allowed(){return root.isConnected&&ctx.allowed();}
 async function fetchCells(){
  const rows=ctx.rows(await ctx.api.fetchTable(CELLS));
  return rows.filter(c=>c.Active===true&&c.Archivee===false&&c.Composition_RC_UI_ACL===true&&((typeof c.Archivage_RC_JSON==='string'&&c.Archivage_RC_JSON.length>0)||(typeof c.Elimination_RC_JSON==='string'&&c.Elimination_RC_JSON.length>0)));
 }
 async function fetchGrant(cell){
  try{return rcGrant(ctx.rows(await ctx.api.fetchTable('SIGMA_V2_RC_HABILITATIONS')),cell,ctx.actor);}catch{return 0;}
 }
 async function load(preferred){
  const token=++epoch;root.replaceChildren(el('h2','Archivage et conservation'),el('p','Actualisation…','hint'));
  try{const cells=await fetchCells();if(token!==epoch||!allowed())return;if(!cells.length)throw Error('Aucun catalogue de cellule autorisé.');const cell=cells.find(c=>c.id===preferred)||cells[0];const grant=typeof cell.Elimination_RC_JSON==='string'&&cell.Elimination_RC_JSON?await fetchGrant(cell.id):0;if(token!==epoch||!allowed())return;render(cells,cell,grant);}
  catch(e){if(token===epoch&&root.isConnected)root.replaceChildren(el('h2','Archivage et conservation'),el('p',String(e.message||e),'hint'));}
 }
 function render(cells,cell,grant){
  let p;try{p=rcCatalog(cell);}catch{p=null;}root.replaceChildren(el('h2','Archivage et conservation'),el('p','Gestion des dossiers clôturés de votre cellule. Aucune suppression de données. Le paramétrage national reste en lecture seule.','hint'));
  const label=el('label','Cellule ','field'),sel=el('select');for(const c of cells)sel.add(new Option(c.Nom||c.Code||'Cellule '+c.id,String(c.id)));sel.value=String(cell.id);label.append(sel);root.append(label);
  sel.addEventListener('change',()=>{if(!busy)void load(Number(sel.value));});
  async function operateElim(previous,id,action,code,msg,confirmedGrant){
   if(busy||!allowed())return;
   if(!confirm(ELIM_ACTIONS[action]+' pour le dossier technique n° '+id+' ? Aucune donnée ne sera supprimée.'))return;
   busy=true;for(const n of root.querySelectorAll('button,input,select'))n.disabled=true;
   try{const fresh=(await fetchCells()).find(c=>c.id===cell.id);if(!allowed()||!fresh)throw Error('Habilitation retirée.');const actions=planElimination(previous,eliminationCatalog(fresh),id,action,code,confirmedGrant,await fetchGrant(cell.id));if(!allowed())throw Error('Accès retiré.');await ctx.api.applyUserActions(actions);if(root.isConnected)await load(cell.id);}
   catch(e){if(root.isConnected){msg.textContent='Opération non confirmée : '+String(e.message||e);const retry=el('button','Actualiser','btn btn-light');retry.type='button';retry.addEventListener('click',()=>{if(!busy)void load(cell.id);});root.append(retry);}}finally{busy=false;}
  }
  if(!p){root.append(el('p','Catalogue d’archivage indisponible. Les demandes de gel restent accessibles si votre habilitation est active.','hint'));renderElimination(root,cell,{operate:operateElim,grant});return;}
  root.append(el('p',`Politique nationale : ${p.Actif?'active':'inactive'} · date annuelle ${p.Jour}/${p.Mois} · délai ${p.Delai_Archivage_Ans} an(s) · conservation totale ${p.Duree_Ans} an(s).`,'hint'));
  const due=p.rows.filter(r=>r.eligible),archived=p.rows.filter(r=>r.archived),waiting=p.rows.filter(r=>!r.eligible&&!r.archived);
  const kpis=el('div',undefined,'archive-kpis');for(const [v,l] of [[p.rows.length,'Dossiers clôturés'],[due.length,'À archiver'],[archived.length,'Archivés'],[archived.filter(r=>r.remaining<=0).length,'Échéance dépassée']]){const n=el('div',undefined,'archive-kpi');n.append(el('span',l),el('strong',v));kpis.append(n);}root.append(kpis);
  const msg=el('p','','hint');msg.setAttribute('role','status');root.append(msg);
  async function operate(ids,action){
   if(busy||!allowed()||!ids.length)return;
   const motif=prompt('Motif de '+(action==='Archivage'?'l’archivage':'désarchivage')+' (500 caractères maximum, sans donnée personnelle) :');
   if(motif===null||!motif.trim())return;
   if(!confirm(action+' de '+ids.length+' dossier(s) de la cellule sélectionnée ? Aucune donnée ne sera supprimée.'))return;
   busy=true;for(const n of root.querySelectorAll('button,input,select'))n.disabled=true;
   try{
    const fresh=(await fetchCells()).find(c=>c.id===cell.id);if(!allowed()||!fresh)throw Error('Habilitation ou cellule modifiée.');
    const actions=planRc(p,rcCatalog(fresh),ids,action,motif);
    if(!allowed())throw Error('Accès retiré.');
    await ctx.api.applyUserActions(actions);if(root.isConnected)await load(cell.id);
   }catch(e){if(root.isConnected){msg.textContent='Opération non confirmée : '+String(e.message||e)+' — actualisez avant de réessayer.';const retry=el('button','Actualiser','btn btn-light');retry.type='button';retry.addEventListener('click',()=>{if(!busy)void load(cell.id);});root.append(retry);}}finally{busy=false;}
  }
  for(const [title,rows,action] of [['À archiver',due,'Archivage'],['Archivés',archived,'Désarchivage'],['Clôturés non éligibles',waiting,null]]){
   const group=el('details',undefined,'archive-year');group.open=action==='Archivage';group.append(el('summary',title+' · '+rows.length+' dossier(s)'));
   const selected=new Set();let btn=null;
   if(action){btn=el('button',action==='Archivage'?'Archiver la sélection':'Désarchiver la sélection','btn');btn.type='button';btn.disabled=true;btn.addEventListener('click',()=>void operate([...selected],action));group.append(btn);}
   for(const r of rows){const line=el('div',undefined,'archive-record'),desc=el('div');desc.append(el('strong','Dossier technique n° '+r.id),el('p','Clôture : '+r.closed+' · échéance : '+r.expiry+(r.remaining<=0?' — dépassée':''),'hint'));line.append(desc);if(action){const l=el('label','Sélectionner le dossier '+r.id+' ','archive-check'),ch=el('input');ch.type='checkbox';ch.addEventListener('change',()=>{if(ch.checked)selected.add(r.id);else selected.delete(r.id);btn.disabled=selected.size===0;});l.append(ch);line.append(l);}group.append(line);}root.append(group);
  }
  renderElimination(root,cell,{operate:operateElim,grant});
 }
 return {load};
}

return {POLICY,JOURNAL,CELLS,config,latest,yearOf,matches,aggregate,catalog,event,dashboard,mount,mountRc,rcCatalog,planRc,ELIM_JOURNAL,eliminationCatalog,planElimination,rcGrant};});
