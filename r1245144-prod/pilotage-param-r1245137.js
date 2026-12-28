/* SIGMA — Politique de confidentialité et couverture statistique. Journal append-only. */
(function(root){'use strict';
const TABLE='SIGMA_V2_STATS_PARAM',CELLS='SIGMA_CELLULES',IDENT='SIGMA_V2_UTILISATEURS',AN='SIGMA_V2_ADMINS_CENTRAUX';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e;};
const int=n=>Number.isSafeInteger(n)&&n>0,hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const validRef=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9._/-]{2,100}$/.test(s)&&!/^(?:TEST|FICTIF|DEMO|SIMULATION)(?:[_./-]|$)/i.test(s);
function today(){const x=Object.fromEntries(new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return x.year+'-'+x.month+'-'+x.day;}
function day(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===s;}
function latest(rows){if(!Array.isArray(rows)||rows.some(x=>!int(x.id))||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('Journal non vérifiable.');return [...rows].sort((a,b)=>b.id-a.id)[0]||null;}
const stamp=p=>JSON.stringify(p?[p.id,p.Actif,p.Seuil,p.Auteur_Email,p.Date_Action,p.Attestation_Couverture_JSON,p.Diffusion_Valide_ACL,p.Politique_SHA256]:null);
const journalStamp=rows=>JSON.stringify([...rows].sort((a,b)=>a.id-b.id).map(stamp));
const activeSource=rows=>latest(rows.filter(p=>p.Actif===true&&p.Diffusion_Valide_ACL===true&&hash(p.Politique_SHA256)));
function eligible(cells){return cells.filter(c=>int(c.id)&&c.Active===true&&c.Archivee===false&&typeof c.Code==='string'&&/^[A-Z0-9_-]{1,60}$/.test(c.Code)&&cells.filter(x=>x.Code===c.Code).length===1).sort((a,b)=>a.Code.localeCompare(b.Code));}
function validate(input,cells,dateNow){
 if(!day(dateNow)||!Number.isInteger(input.threshold)||!(input.threshold===0&&input.unprotected===true||input.threshold>=5&&input.threshold<=100))throw Error('Choisissez un seuil entier de 5 à 100 ou désactivez-le explicitement.');if(input.threshold===0&&!validRef(input.unprotectedRef))throw Error('Référence de validation spécifique à la consultation interne sans seuil obligatoire.');if(input.unprotectedRef&&!validRef(input.unprotectedRef))throw Error('Référence d’autorisation sans seuil invalide.');if(input.threshold>0&&input.unprotected===true)throw Error('Le choix du seuil est incohérent.');
 if(!validRef(input.reference)||!validRef(input.moa)||!validRef(input.dpo))throw Error('Renseignez les références de la politique et des validations MOA et DPO (3 à 101 caractères : lettres, chiffres et . _ / - ; pas de références fictives).');
 if(!Array.isArray(input.periods)||!input.periods.length)throw Error('Ajoutez au moins une cellule et une année dont les deux blocs sont attestés.');
 const allowed=eligible(cells),seen=new Set(),coverages=[];
 for(const a of input.periods){
  const c=allowed.find(x=>x.id===Number(a.cell));if(!c)throw Error('Cellule active non archivée obligatoire.');
  if(!/^\d{4}$/.test(a.year)||+a.year<1900||+a.year>9998)throw Error('Année invalide.');
  const key=c.id+':'+a.year;if(seen.has(key))throw Error('Cette cellule et cette année sont déjà renseignées.');seen.add(key);
  for(const block of ['01','09']){
   const dt=a['date'+block],ref=a['ref'+block],end=a.year+(block==='01'?'-08-31':'-12-31');
   if(!day(dt)||dt<end||dt>dateNow)throw Error('Date d’attestation : entre la fin du bloc et aujourd’hui ('+c.Code+' '+a.year+'-'+block+').');
   if(!validRef(ref))throw Error('Chaque bloc doit comporter sa référence d’attestation.');
   coverages.push({bloc:a.year+'-'+block,cellule:c.id,code:c.Code,date:dt,reference:ref});
  }
 }
 coverages.sort((a,b)=>a.cellule-b.cellule||a.bloc.localeCompare(b.bloc));
 const contract={couvertures:coverages,mode:'PRODUCTION',reference:input.reference,validation_dpo:input.dpo,validation_moa:input.moa};if(input.unprotectedRef)contract.validation_sans_seuil=input.unprotectedRef;
 return {Actif:true,Seuil:input.threshold,Attestation_Couverture_JSON:JSON.stringify(contract)};
}
function mount(host,ctx){let busy=false,generation=0;const alive=()=>host.isConnected&&ctx.allowed();
 async function read(t){return ctx.rows(await ctx.api.fetchTable(t));}
 async function fresh(needAN){
  if(!alive())throw Error('Session hors périmètre.');
  const actor=typeof ctx.actor==='function'?ctx.actor():'',owner=typeof ctx.technicalOwner==='function'&&ctx.technicalOwner()===true;
  const policies=await read(TABLE);latest(policies);let cells=[],canWrite=false;
  if(!owner){
   const [ids,grants,allCells]=await Promise.all([read(IDENT),read(AN),read(CELLS)]);cells=allCells;
   canWrite=!!actor&&ids.filter(x=>x.Email===actor&&x.Type_Utilisateur==='Professionnel'&&x.Actif===true&&x.Identite_Valide_ACL===true&&x.Natif_Acces_Actif_ACL===true).length===1&&grants.filter(x=>x.Email===actor&&x.Role==='AN'&&x.Actif===true).length===1;
  }
  if(!alive()||(!owner&&ctx.actor()!==actor)||needAN&&!canWrite)throw Error('Habilitation d’administrateur métier non confirmée.');
  return {actor,owner,policies,cells,canWrite,p:latest(policies)};
 }
 const heading=()=>el('h2','Paramétrage statistique');
 function showPolicy(p){
  const enabled=p?.Actif===true&&p.Diffusion_Valide_ACL===true&&hash(p.Politique_SHA256);
  host.append(el('p',!p?'Aucune politique enregistrée : les restitutions restent suspendues.':enabled?'Politique n° '+p.id+' · pilotage actif.':'Pilotage suspendu : aucune politique actuelle admissible.','hint'));
  if(!enabled)return;
  try{const x=JSON.parse(p.Attestation_Couverture_JSON);if(x.mode!=='PRODUCTION'||!Array.isArray(x.couvertures))throw Error('Contrat invalide.');
   const policyDetails=el('details',undefined,'pilotage-method');policyDetails.append(el('summary','Détails de la politique et couvertures'));const cards=el('div',undefined,'pilotage-context');for(const [k,v] of [['Seuil de confidentialité',p.Seuil===0?'Désactivé — interne':p.Seuil],['Référence',x.reference],['Validation MOA',x.validation_moa],['Validation DPO',x.validation_dpo]]){const card=el('div');card.append(el('span',k),el('strong',v));cards.append(card);}policyDetails.append(cards);if(p.Seuil===0)policyDetails.append(el('p','Autorisation spécifique : '+String(x.validation_sans_seuil||'non renseignée'),'hint'));
   const detail=el('details',undefined,'pilotage-method');detail.append(el('summary','Couvertures attestées ('+x.couvertures.length+' blocs)'));const table=el('table',undefined,'pilotage-table'),thead=el('thead'),header=el('tr');for(const s of ['Cellule','Bloc','Date','Référence']){const th=el('th',s);th.scope='col';header.append(th);}thead.append(header);table.append(thead);const body=el('tbody');for(const a of x.couvertures){const row=el('tr');for(const v of [a.code,a.bloc,a.date,a.reference])row.append(el('td',v));body.append(row);}table.append(body);const scroll=el('div',undefined,'pilotage-table-scroll');scroll.append(table);detail.append(scroll);policyDetails.append(detail);host.append(policyDetails);
  }catch{host.append(el('p','Contrat de couverture non interprétable. Actualisez le document.','hint'));}
 }
 function labelInput(label,type,key,value=''){const lab=el('label',label,'field'),i=el('input');i.type=type;i.required=true;i.dataset[key]='';i.value=value;lab.append(i);return [lab,i];}
 function render(initial){const p=initial.p;host.replaceChildren(heading(),el('p','Activez le seuil statistique et définissez le minimum à afficher.','hint'));showPolicy(p);
  if(p?.Actif===true&&p.Diffusion_Valide_ACL===true)host.append(el('p',p.Seuil===0?'Seuil désactivé — consultation interne uniquement, exports désactivés.':'Seuil actuel : '+p.Seuil+' · protection active.','hint'));
  const history=el('details',undefined,'pilotage-method');history.append(el('summary','Historique et suspension du pilotage ('+initial.policies.length+' politiques)'));const list=el('ul');for(const r of [...initial.policies].sort((a,b)=>b.id-a.id))list.append(el('li','n° '+r.id+' · '+(r.Actif?'Paramétrage':'Suspension')+' · seuil '+(r.Seuil===0?'désactivé':r.Seuil)+' · '+String(r.Auteur_Email||'—')));history.append(list);host.append(history);
  const msg=el('p','','hint');msg.setAttribute('role','status');
  if(initial.p?.Actif===true&&(initial.canWrite||initial.owner)){
   const suspend=el('button','Suspendre le pilotage','btn btn-light');suspend.type='button';history.append(el('p','La suspension arrête tout le pilotage, contrairement à la désactivation du seuil.','hint'),suspend);
   suspend.onclick=async()=>{if(busy||!alive()||!confirm('Suspendre les restitutions courantes ? Les anciennes politiques et bilans restent conservés.'))return;busy=true;suspend.disabled=true;try{const cur=await fresh(false);if(journalStamp(cur.policies)!==journalStamp(initial.policies)||(!cur.canWrite&&!cur.owner)||cur.p?.Actif!==true)throw Error('Politique modifiée. Actualisez.');await ctx.api.applyUserActions([['AddRecord',TABLE,null,{Actif:false,Seuil:cur.p.Seuil}]]);if(alive())await ctx.reload();}catch(e){if(alive())msg.textContent='Suspension non confirmée : '+String(e.message||e);}finally{busy=false;suspend.disabled=false;}};
  }
  if(!initial.canWrite){host.append(el('p','Le propriétaire technique peut consulter et suspendre. La configuration et l’activation sont réservées à un administrateur métier nominativement habilité.','hint'),msg);return;}
  const choices=eligible(initial.cells);if(!choices.length){host.append(el('p','Le paramétrage est visible dès maintenant. Pour l’enregistrer et activer les restitutions, créez d’abord au moins une cellule d’écoute active dans Administration centrale. Aucun signalement n’est nécessaire.','inline-note'));}
  const source=activeSource(initial.policies);let prev=null;try{const x=JSON.parse(source?.Attestation_Couverture_JSON||'null');if(x?.mode==='PRODUCTION')prev=x;}catch{}
  const form=el('form');form.append(el('h3',source?'Modifier ou reprendre le paramétrage':'Créer le premier paramétrage'));
  const top=el('div',undefined,'sigma-form'),[a,threshold]=labelInput('Minimum de confidentialité (5 à 100)','number','policyThreshold',source?.Seuil>0?String(source.Seuil):'');threshold.min='5';threshold.max='100';threshold.step='1';
  const sw=el('label',undefined,'check-option wide'),toggle=el('input');toggle.type='checkbox';toggle.dataset.policyNoThreshold='';toggle.checked=source?source.Seuil!==0:true;sw.append(toggle,el('span','Activer le seuil statistique'));
  const [ul,unprotectedRef]=labelInput('Référence de l’autorisation spécifique sans seuil','text','policyNoThresholdRef',prev?.validation_sans_seuil||'');ul.classList.add('wide');unprotectedRef.maxLength=101;
  const warning=el('p','Attention : les petits effectifs peuvent permettre des rapprochements ou l’identification de personnes. Ne désactivez le seuil que dans le périmètre interne explicitement autorisé. Les exports du pilotage sont indisponibles dans ce mode.','hint wide');
  let settingsDetails=null;const updateToggle=()=>{threshold.disabled=!toggle.checked;threshold.required=toggle.checked;unprotectedRef.required=!toggle.checked;warning.hidden=toggle.checked;if(!toggle.checked&&!unprotectedRef.value&&settingsDetails)settingsDetails.open=true;};toggle.addEventListener('change',updateToggle);
  const [b,ref]=labelInput('Référence de la politique','text','policyReference',prev?.reference||''),[c,moa]=labelInput('Référence de la validation MOA','text','policyMoa',prev?.validation_moa||''),[d,dpo]=labelInput('Référence de la validation DPO','text','policyDpo',prev?.validation_dpo||'');
  for(const i of [ref,moa,dpo])i.maxLength=101;top.append(sw,a,warning);form.append(top);settingsDetails=el('details',undefined,'pilotage-method');settingsDetails.open=!prev;settingsDetails.append(el('summary','Configuration initiale : validation et couverture'),el('p','Les références doivent correspondre aux autorisations et attestations effectives. Leur présence ne constitue pas une validation institutionnelle automatique. La couverture détermine quelles périodes peuvent être affichées.','hint'));const settingsFields=el('div',undefined,'sigma-form');settingsFields.append(b,c,d,ul);settingsDetails.append(settingsFields);form.append(settingsDetails);updateToggle();const coverage=el('details',undefined,'pilotage-method');coverage.open=!prev;const summary=el('summary','Périmètres et exercices attestés');coverage.append(summary,el('p','Chaque exercice civil est composé des blocs janvier–août et septembre–décembre. Saisissez les deux dates et références d’attestation. Aucun exercice non observé n’est compté comme zéro.','hint'));const rows=el('div');coverage.append(rows);settingsDetails.append(coverage);form.addEventListener('invalid',ev=>{if(settingsDetails.contains(ev.target))settingsDetails.open=true;if(coverage.contains(ev.target))coverage.open=true;},true);
  function addRow(v={}){const fs=el('fieldset',undefined,'motif-fieldset sigma-form');fs.dataset.coverageRow='';fs.append(el('legend','Cellule et exercice'));
   const select=el('select');select.required=true;select.dataset.coverageCell='';select.add(new Option('— Choisir une cellule —',''));for(const x of choices)select.add(new Option(x.Nom||x.Code,String(x.id)));select.value=String(v.cell||'');const lab=el('label','Cellule','field');lab.append(select);
   const [yl,year]=labelInput('Année civile','number','coverageYear',v.year||'');year.min='1900';year.max='9998';year.step='1';fs.append(lab,yl);
   for(const block of ['01','09']){const title=block==='01'?'Janvier–août':'Septembre–décembre';const [dl,date]=labelInput(title+' : date d’attestation','date','coverageDate'+block,v['date'+block]||'');const [rl,reference]=labelInput(title+' : référence','text','coverageRef'+block,v['ref'+block]||'');reference.maxLength=101;fs.append(dl,rl);}
   const remove=el('button','Retirer cet exercice','btn btn-light');remove.type='button';remove.onclick=()=>{fs.remove();summary.textContent='Périmètres et exercices attestés ('+rows.children.length+')';};fs.append(remove);rows.append(fs);summary.textContent='Périmètres et exercices attestés ('+rows.children.length+')';
  }
  const grouped=new Map();for(const x of prev?.couvertures||[]){const yr=x.bloc.slice(0,4),block=x.bloc.slice(-2),key=x.cellule+':'+yr;const v=grouped.get(key)||{cell:x.cellule,year:yr};v['date'+block]=x.date;v['ref'+block]=x.reference;grouped.set(key,v);}if(grouped.size)for(const v of grouped.values())addRow(v);else addRow();
  const add=el('button','Ajouter une cellule et un exercice','btn btn-light');add.type='button';add.onclick=()=>{coverage.open=true;addRow();};settingsDetails.append(add);
  const confirmLabel=el('label',undefined,'check-option'),check=el('input');check.type='checkbox';check.dataset.policyConfirm='';confirmLabel.append(check,el('span','Je confirme disposer des validations référencées, de l’autorisation d’activer ce paramétrage et des attestations correspondant aux cellules et périodes indiquées.'));settingsDetails.append(confirmLabel);
  const submit=el('button','Enregistrer','btn btn-primary');submit.type='submit';submit.disabled=!choices.length;form.append(submit,msg);host.append(form);
  form.onsubmit=async ev=>{ev.preventDefault();if(busy||!alive()||!form.reportValidity())return;
   const periods=[...rows.querySelectorAll('[data-coverage-row]')].map(r=>{const v=k=>r.querySelector('[data-'+k+']').value;return {cell:v('coverage-cell'),year:v('coverage-year'),date01:v('coverage-date01'),ref01:v('coverage-ref01'),date09:v('coverage-date09'),ref09:v('coverage-ref09')};});
   let input={threshold:toggle.checked?Number(threshold.value):0,unprotected:!toggle.checked,unprotectedRef:unprotectedRef.value.trim(),reference:ref.value.trim(),moa:moa.value.trim(),dpo:dpo.value.trim(),periods},payload;
   try{payload=validate(input,initial.cells,today());}catch(e){msg.textContent=String(e.message||e);return;}if((!source||payload.Attestation_Couverture_JSON!==source.Attestation_Couverture_JSON)&&!check.checked){settingsDetails.open=true;msg.textContent='Validez les références et les couvertures renseignées avant le premier enregistrement ou leur modification.';return;}
   if(!confirm(payload.Seuil===0?'Confirmez-vous la consultation interne sans seuil, avec autorisation spécifique documentée et exports SIGMA désactivés ?':'Enregistrer une nouvelle politique de seuil '+payload.Seuil+' et activer les restitutions sur les périodes attestées ?'))return;
   busy=true;submit.disabled=true;
   try{const current=await fresh(true);if(journalStamp(current.policies)!==journalStamp(initial.policies)||current.actor!==initial.actor)throw Error('Journal ou identité modifié. Actualisez.');if(JSON.stringify(validate(input,current.cells,today()))!==JSON.stringify(payload))throw Error('Périmètre modifié. Actualisez.');
    await ctx.api.applyUserActions([['AddRecord',TABLE,null,payload]]);
    const after=await read(TABLE),next=latest(after),ids=new Set(current.policies.map(r=>r.id));
    if(!next||after.length!==current.policies.length+1||ids.has(next.id)||next.Auteur_Email!==current.actor||next.Actif!==true||next.Seuil!==payload.Seuil||next.Attestation_Couverture_JSON!==payload.Attestation_Couverture_JSON||next.Diffusion_Valide_ACL!==true||!hash(next.Politique_SHA256)||journalStamp(after.filter(r=>ids.has(r.id)))!==journalStamp(current.policies))throw Error('Enregistrement ou recalcul non confirmé. Actualisez, sans renvoyer automatiquement.');
    if(alive())await ctx.reload();
   }catch(e){if(alive())msg.textContent=String(e.message||e);}finally{busy=false;submit.disabled=false;}
  };
 }
 async function load(){const n=++generation;host.replaceChildren(heading(),el('p','Actualisation…','hint'));try{const data=await fresh(false);if(alive()&&n===generation)render(data);}catch(e){if(alive()&&n===generation)host.replaceChildren(heading(),el('p','Paramétrage indisponible : '+String(e.message||e),'hint'));}}
 load();
}
root.SigmaPilotageParam=Object.freeze({mount,latest,TABLE,validate});
})(typeof window==='undefined'?globalThis:window);
