/* SIGMA R12.45.70 TEST — candidat de recette non qualifié. ACL Grist souveraines. */
/* SIGMA V2.9.4-dev.1 — candidat non installable. Les ACL Grist restent souveraines. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaParcoursMetier=api;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
const DOS='SIGMA_V2_DOSSIERS_TEST',ENT='SIGMA_V2_ENTRETIENS_TEST',HIST='SIGMA_V2_DOSSIERS_HISTORIQUE_TEST';
const CANCEL="Annulation d'entretien",LIFT="Levée de l'anonymat";
const id=v=>Number.isSafeInteger(v)&&v>0?v:0;
const actorEmail=v=>typeof v==='string'&&v===v.trim().toLowerCase()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v!=='anon@getgrist.com';
const active=d=>!!d&&id(d.id)>0&&d.Archivee_ACL!==true&&d.EC_Habilite_ACL===true&&['Nouveau','En cours'].includes(d.Statut)&&!d.Date_Cloture;
const referent=(d,a)=>active(d)&&actorEmail(a)&&d.EC_Email===a;
const delegated=(d,a)=>actorEmail(a)&&Array.isArray(d?.Delegues_Cycle_ACL)&&d.Delegues_Cycle_ACL.includes(a);
const manager=(d,a)=>active(d)&&(referent(d,a)||delegated(d,a));
const crWritable=e=>!!e&&e.Annule_ACL===false;
function canCancel(d,e,a){return manager(d,a)&&!!e&&id(e.id)>0&&e.Dossier===d.id&&e.EC_Habilite_ACL===true&&e.EC_Email_ACL===d.EC_Email&&crWritable(e)&&e.Signature_Declaree_ACL===false&&d.Levee_Anonymat_Confirmee_ACL===false;}
function canLift(d,a){return manager(d,a)&&d.Levee_Anonymat_Confirmee_ACL===false;}
function reason(v){const s=typeof v==='string'?v.trim():'';if(!s||s.length>2000)throw Error('Motif obligatoire (2 000 caractères maximum).');return s;}
function rows(v){if(Array.isArray(v))return v;if(!v||!Array.isArray(v.id))throw Error('Lecture Grist indisponible.');return v.id.map((n,i)=>Object.fromEntries([['id',n],...Object.entries(v).filter(([k,x])=>k!=='id'&&Array.isArray(x)).map(([k,x])=>[k,x[i]])]));}
function fp(d,e){return JSON.stringify([d?.id,d?.Cellule,d?.EC_Email,d?.EC_Habilite_ACL,d?.Statut,d?.Date_Cloture,d?.Levee_Anonymat_Confirmee_ACL,e?.id,e?.Dossier,e?.EC_Email_ACL,e?.EC_Habilite_ACL,e?.Annule_ACL,e?.Signature_Declaree_ACL,e?.Date_Entretien,e?.Type,e?.Modalite,e?.Observation_Non_Nominative]);}
async function read(api,did,eid){const [ds,es,hs]=await Promise.all([api.fetchTable(DOS),api.fetchTable(ENT),api.fetchTable(HIST)].map(p=>p.then(rows)));return {d:ds.find(r=>r.id===did),e:es.find(r=>r.id===eid),h:hs};}
async function transition(api,d,e,a,kind,value){if(!['cancel','lift'].includes(kind))throw Error('Action inconnue.');const cancel=kind==='cancel';if(cancel?!canCancel(d,e,a):!canLift(d,a)||value!==true)throw Error('Action non autorisée ou confirmation absente.');const motif=cancel?reason(value):'', expected=fp(d,cancel?e:undefined);const fresh=await read(api,d.id,cancel?e.id:0);if(fp(fresh.d,fresh.e)!==expected||(cancel?!canCancel(fresh.d,fresh.e,a):!canLift(fresh.d,a)))throw Error('Dossier, entretien ou droits modifiés. Actualisez.');
const action=cancel?CANCEL:LIFT;const match=h=>h.Dossier===d.id&&h.Action===action&&(!cancel||h.Entretien===e.id);if(fresh.h.some(match))throw Error('Événement déjà enregistré. Actualisez.');const payload=cancel?{Dossier:d.id,Entretien:e.id,Action:action,Motif_Annulation:motif}:{Dossier:d.id,Action:action,Confirmation_Levee_Anonymat:true};
// L'ajout d'un événement immutable est l'action métier elle-même. Aucun UpdateRecord du dossier ou des CR.
await api.applyUserActions([['AddRecord',HIST,null,payload]]);
const after=await read(api,d.id,cancel?e.id:0), found=after.h.filter(match);
if(found.length!==1||found[0].Auteur_Email!==a||!found[0].Date_Action||(cancel?(found[0].Motif_Annulation!==motif||after.e?.Annule_ACL!==true||after.e?.Annulation_Coherente_ACL!==true):(found[0].Confirmation_Levee_Anonymat!==true||after.d?.Levee_Anonymat_Confirmee_ACL!==true)))throw Error('Écriture non confirmée. Actualisez avant toute nouvelle tentative.');return found[0];}
return Object.freeze({DOS,ENT,HIST,CANCEL,LIFT,active,referent,delegated,manager,crWritable,canCancel,canLift,reason,transition});});
