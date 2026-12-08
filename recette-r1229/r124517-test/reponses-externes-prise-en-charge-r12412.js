/* SIGMA R12.41.2 TEST — registre interne de prise en charge, distinct du circuit de signature. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./at-cycle-r12410.js'):root.SigmaATCycle);if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaPriseEnCharge=api;})(typeof window==='undefined'?globalThis:window,function(C){'use strict';
const TABLE='SIGMA_V2_REPONSES_EXTERNES_PRISES_TEST';
const positive=v=>Number.isSafeInteger(v)&&v>0;
const email=v=>typeof v==='string'&&v===v.trim().toLowerCase()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&!['anon@getgrist.com','everyone@getgrist.com'].includes(v);
const date=v=>{if(Array.isArray(v)&&v.length===2&&['d','D'].includes(v[0]))v=v[1];return typeof v==='number'&&Number.isFinite(v)&&v>0&&Number.isFinite(+new Date(v*1000))?v:0;};
const list=v=>Array.isArray(v)?v.filter(x=>x!=='L'):[];
function rows(raw){const required=['id','Depot_Id','Nature','Version_Source','Reference_Document','Date_Depot','Reponse_JSON','Motif','Auteur_Email','Date_Action'];if(!raw||!Array.isArray(raw.id)||new Set(raw.id).size!==raw.id.length||raw.id.some(i=>!positive(i))||required.some(k=>!Array.isArray(raw[k])||raw[k].length!==raw.id.length))throw Error('Registre indisponible ou incomplet.');return raw.id.map((id,i)=>Object.fromEntries(required.map(k=>[k,raw[k][i]])));}
const fetch=async api=>rows(await api.fetchTable(TABLE));
function related(rows,id){return rows.filter(r=>r.Depot_Id===id);}
function declarantNature(value){
 if(!value||Object.keys(value).sort().join(',')!=='Action,Consentement,Observations'||value.Consentement!==true||typeof value.Observations!=='string'||value.Observations.length>4000)return '';
 if(value.Action==='Demande de correction'&&value.Observations.trim())return 'Correction externe';
 if(value.Action==='Avis favorable')return 'Avis favorable externe';
 return '';
}
function snapshot(record,expected,actor,kind){
 if(!record||!expected||!positive(record.id)||!positive(expected.id)||!positive(expected.version)||!email(actor)||!email(expected.email)||actor===expected.email||record.Email_Confirme!==expected.email||record.Reponse_Valide_ACL!==true||record.Acces_Valide_ACL!==true||record.Version_Cible!==expected.version||record.Version_Document!==expected.version||typeof record.Reference!=='string'||!record.Reference.trim()||typeof record.Reponse_JSON!=='string'||!date(record.Date_Reponse))throw Error('Dépôt courant non vérifiable ou consultation inactive.');
 const value=JSON.parse(record.Reponse_JSON);let nature;
 if(kind==='declarant'&&record.Profil==='declarant'&&record.Consultation_Id===expected.id&&!record.Transmission_Id&&record.Gestionnaire_EC===actor){
  nature=declarantNature(value);if(!nature)throw Error('Réponse déclarant ou confirmation de lecture non documentée.');
 }else if(kind==='at'&&record.Profil==='at'&&record.Transmission_Id===expected.id&&!record.Consultation_Id&&list(record.Gestionnaires_RC).includes(actor)){
  if(record.Cycle_Suite_Valide_ACL!==true||!C||C.cycle(record)!==expected.cycle||!value||Object.keys(value).sort().join(',')!=='Information_Victime,Mesures,Observations,Precision_Autre,Precision_Information'||!Array.isArray(value.Mesures)||!value.Mesures.length)throw Error('Suites AT non structurées.');nature='Suites AT externes';
 }else throw Error('Rattachement ou gestionnaire non confirmé.');
 return {Depot_Id:record.id,Nature:nature,Version_Source:expected.version,Reference_Document:record.Reference,Date_Depot:date(record.Date_Reponse),Reponse_JSON:record.Reponse_JSON};
}
function same(a,b){return !!a&&!!b&&Object.keys(a).every(k=>k==='Date_Depot'?date(a[k])===date(b[k]):a[k]===b[k]);}
function matched(r,record){return !!r&&!!record&&r.Depot_Id===record.id&&r.Version_Source===record.Version_Cible&&(!record.Reference||r.Reference_Document===record.Reference)&&date(r.Date_Depot)===date(record.Date_Reponse)&&r.Reponse_JSON===record.Reponse_JSON;}
// État d'un rapprochement déjà enregistré, jamais une autorisation métier.
function registerState(register,record){
 if(!Array.isArray(register)||!record||!positive(record.id))return 'unavailable';
 const entries=related(register,record.id);if(!entries.length)return 'pending';
 const r=entries[0];let nature=record.Profil==='at'?'Suites AT externes':'';if(record.Profil==='declarant'){try{nature=declarantNature(JSON.parse(record.Reponse_JSON));}catch{/* incohérence */}}
 if(entries.length!==1||!nature||r.Nature!==nature||!matched(r,record)||!email(r.Auteur_Email)||!date(r.Date_Action)||typeof r.Motif!=='string'||!r.Motif.trim())return 'inconsistent';
 return 'registered';
}
const labels=Object.freeze({unavailable:'Registre de prise en charge indisponible',pending:'Prise en charge non enregistrée',inconsistent:'Registre incohérent — à vérifier',registered:'Prise en charge enregistrée — décision officielle distincte'});
function stateLabel(state){return labels[state]||labels.unavailable;}
function preparation(record,expected,actor,kind,motif){const payload=snapshot(record,expected,actor,kind);if(typeof motif!=='string'||!motif.trim()||motif.length>2000)throw Error('Renseignez un motif de prise en charge (2 000 caractères maximum).');return {...payload,Motif:motif.trim()};}
// Toujours relire le contexte et le registre avant écriture. Les ACL Grist restent l'autorité.
async function save(api,{record,expected,actor,kind,motif,refresh,alive=()=>true}){
 const payload=preparation(record,expected,actor,kind,motif);
 const context=await refresh();if(!alive())throw Error('Panneau fermé.');
 if(!context||!Array.isArray(context.related))throw Error('Contexte non disponible.');
 const current=context.related.filter(r=>r.Version_Cible===expected.version&&(kind!=='at'||C.scope(r,expected))&&r.Reponse_Valide_ACL===true&&typeof r.Reponse_JSON==='string'&&r.Reponse_JSON);
 if(current.length!==1||current[0].id!==record.id||!same(payload,preparation(current[0],expected,actor,kind,motif)))throw Error('Dépôt modifié ou réponses multiples. Actualisez.');
 const before=await fetch(api);if(related(before,record.id).length)throw Error('Prise en charge déjà enregistrée. Actualisez.');
 if(!alive())throw Error('Panneau fermé.');
 // Auteur_Email et Date_Action sont déclenchés dans Grist, jamais fournis par le client.
 await api.applyUserActions([['AddRecord',TABLE,null,payload]]);
 const after=related(await fetch(api),record.id);
 if(after.length!==1||!same(payload,after[0])||after[0].Auteur_Email!==actor||!date(after[0].Date_Action))throw Error('Écriture non confirmée. Vérifiez le registre avant toute nouvelle tentative.');
 return after[0];
}
function mount(host,opts){
 const {record,expected,actor,kind,api,register,ambiguous,isCurrent,checks,refresh,alive,onComplete}=opts;
 const isAlive=()=>alive()&&host.isConnected;
 const doc=host.ownerDocument,el=(tag,s)=>{const e=doc.createElement(tag);if(s!==undefined)e.textContent=s;return e;};
 const box=el('section');box.className='sigma-prise-en-charge';box.append(el('h5','Registre interne — prise en charge'));
 if(!Array.isArray(register)){box.append(el('p','Registre indisponible : aucune prise en charge possible.'));host.append(box);return;}
 const previous=related(register,record.id);
 if(previous.length){if(registerState(register,record)!=='registered'){box.append(el('p','Prise en charge incohérente : vérifier le registre.'));}else{const r=previous[0];box.append(el('p','Prise en charge enregistrée — dossier métier non modifié.'),el('p',r.Nature==='Avis favorable externe'?'Avis favorable externe enregistré — non signé. Aucune levée de l’anonymat.':r.Nature),el('p','Gestionnaire : '+String(r.Auteur_Email||'non renseigné')),el('p','Date : '+(date(r.Date_Action)?new Date(date(r.Date_Action)*1000).toLocaleString('fr-FR',{timeZone:'Europe/Paris'}):'non disponible')),el('p','Motif : '+r.Motif));}host.append(box);return;}
 if(!isCurrent||ambiguous){box.append(el('p','Version historique ou dépôts multiples : prise en charge non proposée.'));host.append(box);return;}
 try{snapshot(record,expected,actor,kind);}catch(e){box.append(el('p',e.message));host.append(box);return;}
 const label=el('label','Motif du rapprochement (obligatoire)'),text=el('textarea');text.maxLength=2000;text.rows=3;label.append(text);
 const status=el('p');status.setAttribute('role','status');const button=el('button','Enregistrer la prise en charge interne');button.type='button';button.className='btn btn-light';let locked=false;
 const ready=()=>!locked&&checks.every(c=>c.checked)&&!!text.value.trim()&&text.value.length<=2000;
 const update=()=>button.disabled=!ready();checks.forEach(c=>c.addEventListener('change',update));text.addEventListener('input',update);update();
 button.addEventListener('click',async()=>{if(!ready()||!isAlive()||!rootConfirm())return;locked=true;update();text.disabled=true;status.textContent='Enregistrement en cours…';try{const saved=await save(api,{record,expected,actor,kind,motif:text.value,refresh,alive:isAlive});if(isAlive()){status.textContent='Prise en charge enregistrée. Aucune signature, décision officielle ou suite métier créée.';onComplete?.(saved);}}catch(e){if(isAlive())status.textContent='Prise en charge non confirmée. Actualisez et contrôlez le registre avant toute nouvelle tentative.';}});
 function rootConfirm(){return host.ownerDocument.defaultView.confirm('Enregistrer cette prise en charge interne au nom du gestionnaire connecté ? Ce n’est ni une signature du déclarant, ni une décision officielle, ni un suivi AT officiel.');}
 box.append(el('p','Ce registre conserve la réponse reçue, le motif et le gestionnaire qui la prend en charge. La décision et les suites officielles restent distinctes.'),label,button,status);host.append(box);
}
return Object.freeze({TABLE,rows,fetch,related,snapshot,matched,registerState,stateLabel,preparation,save,mount});});
