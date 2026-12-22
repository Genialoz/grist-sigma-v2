/* SIGMA R12.45.70 TEST — candidat de recette non qualifié. ACL Grist souveraines. */
/* SIGMA R12.45.15 TEST — confirmations append-only dans le même UpdateRecord. Les ACL Grist font autorité. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./entretiens-core-r124570.js'):root.SigmaEntretiensCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaDossierCloture=api;})(typeof window==='undefined'?globalThis:window,function(C){'use strict';
const DOS='SIGMA_V2_DOSSIERS_TEST',HIST='SIGMA_V2_DOSSIERS_HISTORIQUE_TEST';
const LEGACY_CLOSE='Demande de clôture pour absence de réponse',CLOSE='Demande de clôture',OPEN='Réouverture du signalement',STANDARD='Demande de clôture après traitement',STANDARD_TYPE='Traitement terminé';
const closing=k=>k==='close'||k==='close-standard';
const standard=k=>k==='close-standard'||k==='open-standard';
const yes=x=>x===true||x===1;const ref=x=>Number(x)||0;
const REG='Registre_Transitions',MAX_REG=65536;
function parseRegister(value){
 if(typeof value!=='string'||value.length>MAX_REG)throw Error('Registre des transitions indisponible ou invalide.');
 if(value==='')return [];
 const seen=new Set(),out=[];
 for(const token of value.split(';')){
  if(!/^[CR]:[1-9][0-9]{0,15}$/.test(token))throw Error('Registre des transitions invalide.');
  const id=Number(token.slice(2)),kind=token[0];
  if(!Number.isSafeInteger(id)||seen.has(id)||out.at(-1)?.kind===kind)throw Error('Registre des transitions incohérent.');
  seen.add(id);out.push({kind,id});
 }
 return out;
}
function appendRegister(value,kind,id){
 const prior=parseRegister(value);
 if(!['C','R'].includes(kind)||!Number.isSafeInteger(id)||id<=0||prior.some(e=>e.id===id)||prior.at(-1)?.kind===kind)throw Error('Transition du registre incohérente.');
 const next=(value?value+';':'')+kind+':'+id;
 if(next.length>MAX_REG)throw Error('Capacité du registre atteinte : contrôle technique nécessaire.');
 return next;
}
function checkedRegister(d,h){
 const list=parseRegister(d?.[REG]);if(!list.length)return list;
 const byId=new Map();for(const e of h.filter(e=>ref(e.Dossier)===d.id)){if(byId.has(e.id))throw Error('Journal ambigu.');byId.set(e.id,e);}
 let lastDate=0;
 for(const {kind,id} of list){const e=byId.get(id),ts=Number(e?.Date_Action);if(!e||!Number.isFinite(ts)||ts<=lastDate||(kind==='C'?![CLOSE,LEGACY_CLOSE,STANDARD].includes(e.Action):e.Action!==OPEN))throw Error('Registre non vérifiable dans le journal.');lastDate=ts;}
 const latestClose=list.findLast(e=>e.kind==='C'),latestOpen=list.findLast(e=>e.kind==='R');
 if((latestClose&&ref(d.Evenement_Cloture)!==latestClose.id)||(latestOpen&&(ref(d.Evenement_Reouverture)!==latestOpen.id||Number(d.Date_Reouverture)!==Number(byId.get(latestOpen.id).Date_Action))))throw Error('Références de transition incohérentes.');
 const last=list.at(-1);
 if(last.kind==='C'?(d.Statut!=='Clôturé'||ref(d.Evenement_Cloture)!==last.id||Number(d.Date_Cloture)!==day(lastDate)):(d.Statut!=='En cours'||ref(d.Evenement_Reouverture)!==last.id||Number(d.Date_Reouverture)!==lastDate||!!d.Date_Cloture))throw Error('Registre et état courant incohérents.');
 return list;
}
function historyLabels(d,h){
 try{
  const list=checkedRegister(d,h),ids=new Set(list.map(e=>e.id));
  const first=list.length?h.find(e=>e.id===list[0].id&&ref(e.Dossier)===d.id):null;
  return {ids,firstDate:first?Number(first.Date_Action):null};
 }catch(_){return null;}
}
function historyLabel(d,event,confirmed){
 if(!confirmed||ref(event.Dossier)!==d.id)return 'Confirmation non vérifiable dans votre périmètre.';
 if(confirmed.ids.has(event.id))return 'Transition confirmée — registre prospectif.';
 if(ref(d.Evenement_Cloture)===event.id||ref(d.Evenement_Reouverture)===event.id)return 'Rattachement historique — hors registre de confirmations.';
 const date=Number(event.Date_Action);
 if(!Number.isFinite(date)||date<=0)return 'Confirmation non vérifiable : date du journal indisponible.';
 if(confirmed.firstDate===null)return 'Hors registre — issue historique indéterminée.';
 if(date<=confirmed.firstDate)return 'Avant ou à la première demande confirmée — issue historique indéterminée.';
 return 'Demande journalisée — transition non attestée par le registre.';
}
function authorized(d,a){return d?.Archivee_ACL!==true&&d?.EC_Habilite_ACL===true&&typeof a==='string'&&a!==''&&a!=='anon@getgrist.com'&&a!=='everyone@getgrist.com'&&((d?.EC_Email===a&&yes(d.Referent_UI_ACL)&&yes(d.Gestion_UI_ACL))||(Array.isArray(d?.Delegues_Cycle_ACL)&&d.Delegues_Cycle_ACL.includes(a)));}
function mode(d,a){
 if(!d||typeof d[REG]!=='string'||d.Archivee_ACL===true||!authorized(d,a)||!yes(d.EC_Habilite_ACL)||!d.EC_Email)return null;
 if(['Nouveau','En cours'].includes(d.Statut)&&!d.Date_Cloture&&d.Cloture_Absence_Eligible_ACL===true)return 'close';
 if(d.Statut==='Clôturé'&&d.Date_Cloture&&ref(d.Evenement_Cloture)){
  if(d.Type_Cloture===STANDARD_TYPE&&d.RC_Eligible_ACL===true)return 'open-standard';
  if(['Absence de réponse','Autre motif'].includes(d.Type_Cloture))return 'open';
 }
 return null;
}
function motif(v){const s=typeof v==='string'?v.trim():'';if(!s||s.length>2000)throw Error('Motif obligatoire (2 000 caractères maximum).');return s;}
function fingerprint(d){return JSON.stringify(['Archivee_ACL','Statut','Date_Cloture','Type_Cloture','EC_Email','Cellule','Evenement_Cloture','Evenement_Reouverture','Date_Reouverture','Anonyme','Anonymat_Leve','Levee_Anonymat_Confirmee_ACL','Rapport_Signe_Declarant','RC_Eligible_ACL','Rapport_Final_Valide_ACL','Rapport_Final_Valide_Id_ACL','Cloture_Standard_Eligible_ACL','Cloture_Absence_Eligible_ACL',REG].map(k=>d[k]??null));}
function day(ts){const d=new Date(Number(ts)*1000);if(!Number.isFinite(+d)||Number(ts)<=0)throw Error('Horodatage du journal invalide.');return Date.parse(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(d)+'T00:00:00Z')/1000;}
async function read(api,id){const [d,h]=await Promise.all([api.fetchTable(DOS).then(C.rows),api.fetchTable(HIST).then(C.rows)]);return {d:d.find(x=>x.id===id),h};}
function check(d,expected,kind,a){if(mode(d,a)!==kind||!expected||fingerprint(d)!==fingerprint(expected))throw Error('Dossier ou droits modifiés. Actualisez.');}
// A standard event is immutable. On a retry, reuse only the single matching pending
// event for the current cycle, same day and same actor/reason. Never add a duplicate.
function pending(h,d,kind){
 if(!standard(kind)&&!closing(kind)&&d.Type_Cloture!=='Autre motif')return [];
 let since=Number(d.Date_Reouverture)||0;
 if(!closing(kind)){
  const c=h.find(e=>e.id===ref(d.Evenement_Cloture)&&ref(e.Dossier)===d.id&&[STANDARD,CLOSE].includes(e.Action));
  if(!c||!(Number(c.Date_Action)>0))throw Error('Événement de clôture indisponible.');
  since=Number(c.Date_Action);
 }
 const action=closing(kind)?(standard(kind)?STANDARD:CLOSE):OPEN;
 const today=day(Date.now()/1000);
 return h.filter(e=>ref(e.Dossier)===d.id&&e.Action===action&&Number(e.Date_Action)>since&&day(e.Date_Action)===today&&(!closing(kind)||!standard(kind)||ref(e.Rapport_Cloture)===ref(d.Rapport_Final_Valide_Id_ACL)));
}
function matching(e,a,field,m){return e.Auteur_Email===a&&e[field]===m&&Number(e.Date_Action)>0;}
async function transition(api,expected,kind,reason,a){
 if(!['close','open','close-standard','open-standard'].includes(kind)||mode(expected,a)!==kind)throw Error('Transition non autorisée.');
 const m=motif(reason),isClose=closing(kind),action=isClose?(standard(kind)?STANDARD:CLOSE):OPEN,field=isClose?'Motif_Cloture':'Motif_Reouverture';
 const before=await read(api,expected.id);check(before.d,expected,kind,a);checkedRegister(before.d,before.h);
 const existing=pending(before.h,before.d,kind);let e;
 if(existing.length){
  if(existing.length!==1||!matching(existing[0],a,field,m)||day(existing[0].Date_Action)!==day(Date.now()/1000))throw Error('Une demande différente ou ancienne existe. Aucun doublon créé ; contrôle technique nécessaire.');
  e=existing[0];
 }else{
  const ids=new Set(before.h.map(x=>x.id));
  await api.applyUserActions([['AddRecord',HIST,null,{Dossier:expected.id,Action:action,[field]:m,...(kind==='close-standard'?{Rapport_Cloture:ref(expected.Rapport_Final_Valide_Id_ACL)}:{})}]]);
  const mid=await read(api,expected.id);check(mid.d,expected,kind,a);
  const matches=mid.h.filter(x=>!ids.has(x.id)&&ref(x.Dossier)===expected.id&&x.Action===action&&matching(x,a,field,m));
  if(matches.length!==1)throw Error('Événement non confirmé ou concurrent. Actualisez.');
  if((standard(kind)||isClose||expected.Type_Cloture==='Autre motif')&&(pending(mid.h,mid.d,kind).length!==1||pending(mid.h,mid.d,kind)[0].id!==matches[0].id))throw Error('Demandes concurrentes. Aucune transition appliquée.');
  e=matches[0];
 }
 const date=day(e.Date_Action);
 const patch=isClose?{Statut:'Clôturé',Date_Cloture:date,Type_Cloture:standard(kind)?STANDARD_TYPE:'Autre motif',Motif_Cloture:m,Auteur_Cloture_Email:e.Auteur_Email,Evenement_Cloture:e.id}:{Statut:'En cours',Date_Cloture:null,Type_Cloture:'',Motif_Cloture:'',Auteur_Cloture_Email:'',Motif_Reouverture:m,Auteur_Reouverture_Email:e.Auteur_Email,Date_Reouverture:e.Date_Action,Evenement_Reouverture:e.id};
 patch[REG]=appendRegister(before.d[REG],isClose?'C':'R',e.id);
 await api.applyUserActions([['UpdateRecord',DOS,expected.id,patch]]);
 const after=await read(api,expected.id);
 if(!after.d||after.d[REG]!==patch[REG]||after.d.Statut!==patch.Statut||ref(after.d[isClose?'Evenement_Cloture':'Evenement_Reouverture'])!==e.id||after.d[field]!==m||after.d.Anonyme!==expected.Anonyme||after.d.Anonymat_Leve!==expected.Anonymat_Leve||after.d.Rapport_Signe_Declarant!==expected.Rapport_Signe_Declarant||(standard(kind)&&(after.d.RC_Eligible_ACL!==true||after.d.Type_Cloture!==patch.Type_Cloture||Boolean(after.d.Date_Cloture)!==isClose)))throw Error('Transition non confirmée. Actualisez avant toute nouvelle tentative.');
 checkedRegister(after.d,after.h);
 return after.d;
}
return {DOS,HIST,CLOSE,OPEN,STANDARD,STANDARD_TYPE,closing,standard,authorized,mode,motif,day,transition,parseRegister,appendRegister,checkedRegister,historyLabels,historyLabel,REG};});
