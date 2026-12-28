/* SIGMA R12.45.93 TEST — candidat de recette non qualifié. ACL Grist souveraines. */
/* V2.9.4-dev.3 — modèle métier pur des lots 1/2, pas une autorisation serveur. */
(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.SigmaCircuitRapport=m;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
const STATES=Object.freeze({DRAFT:'Brouillon',PENDING:'À valider RC',REJECTED:'Correction demandée',APPROVED:'Validé RC',INVALID:'Incohérent'});
const ACTIONS=Object.freeze({SUBMIT:'Soumission EC',SUBMIT_RC:'Soumission RC',APPROVE:'Validation RC',SELF_APPROVE:'Validation RC référent',SELF_APPROVE_RC:'Validation RC rédacteur',DIRECT_RC:'Validation directe RC',REJECT:'Demande de correction RC'});
const TYPES=Object.freeze(['Mesure de protection/conservatoire','Enquête administrative','Procédure disciplinaire','Protection fonctionnelle','Signalement au procureur','Sanction disciplinaire prononcée','Autre']);
const SANCTION='Sanction disciplinaire prononcée';
const STATUS=Object.freeze(['Inconnu','Engagé','Réalisé','Terminé']);
const validId=v=>Number.isSafeInteger(v)&&v>0;
const email=v=>typeof v==='string'&&v===v.trim().toLowerCase()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v!=='anon@getgrist.com';
function latest(records,dossier){if(!validId(dossier)||!Array.isArray(records))throw Error('Versions indisponibles');const list=records.filter(r=>r.Dossier===dossier);if(list.some(r=>!validId(r.id)||!validId(r.Version))||new Set(list.map(r=>r.Version)).size!==list.length)throw Error('Versions incohérentes');return list.sort((a,b)=>b.Version-a.Version)[0]||null;}
function state(report,events){if(!report||!validId(report.id)||!email(report.Createur_Email)||!Array.isArray(events)||(Object.prototype.hasOwnProperty.call(report,'Etat')&&report.Etat!=='Brouillon'))return STATES.INVALID;const es=events.filter(e=>e.Rapport===report.id);if(es.some(e=>!validId(e.id)||!email(e.Auteur_Email)||!Number.isFinite(e.Date_Action)||e.Date_Action<=0||(Number.isFinite(report.Date_Creation)&&e.Date_Action<report.Date_Creation))||new Set(es.map(e=>e.id)).size!==es.length)return STATES.INVALID;es.sort((a,b)=>a.Date_Action-b.Date_Action||a.id-b.id);let s=STATES.DRAFT,submission=null;for(const e of es){if(s===STATES.DRAFT&&[ACTIONS.SUBMIT,ACTIONS.SUBMIT_RC].includes(e.Action)&&e.Auteur_Email===report.Createur_Email&&!e.Motif){s=STATES.PENDING;submission=e.Action;}else if(s===STATES.DRAFT&&e.Auteur_Email===report.Createur_Email&&e.Action===ACTIONS.DIRECT_RC&&!e.Motif)s=STATES.APPROVED;else if(s===STATES.PENDING&&e.Auteur_Email!==report.Createur_Email&&e.Action===ACTIONS.APPROVE&&!e.Motif)s=STATES.APPROVED;else if(s===STATES.PENDING&&e.Auteur_Email===report.Createur_Email&&((e.Action===ACTIONS.SELF_APPROVE&&submission===ACTIONS.SUBMIT)||(e.Action===ACTIONS.SELF_APPROVE_RC&&submission===ACTIONS.SUBMIT_RC))&&!e.Motif)s=STATES.APPROVED;else if(s===STATES.PENDING&&e.Auteur_Email!==report.Createur_Email&&e.Action===ACTIONS.REJECT&&typeof e.Motif==='string'&&e.Motif.trim()&&e.Motif.length<=2000)s=STATES.REJECTED;else return STATES.INVALID;}return s;}
function open(d){return !!d&&validId(d.id)&&d.EC_Habilite_ACL===true&&['Nouveau','En cours'].includes(d.Statut)&&!d.Date_Cloture;}
function eligible(d){return !!d&&validId(d.id)&&d.Levee_Anonymat_Confirmee_ACL===true&&d.RC_Eligible_ACL===true;}
function gate(d){return open(d)&&eligible(d);}
function member(list,a){return Array.isArray(list)&&email(a)&&list.includes(a);}
function canAct({dossier:d,report:r,reports,events,actor,rcEmails,ecEmails,action,reason}){if(!gate(d)||!r||r.Dossier!==d.id||!email(actor))return false;try{if(latest(reports,d.id)?.id!==r.id)return false;}catch{return false;}const s=state(r,events);if(action===ACTIONS.DIRECT_RC)return s===STATES.DRAFT&&r.Createur_Email===actor&&member(rcEmails,actor)&&!reason&&!d.Archivee_ACL;if(action===ACTIONS.SUBMIT)return s===STATES.DRAFT&&r.Createur_Email===actor&&member(ecEmails,actor)&&(d.EC_Email===actor||member(d.Partages_Collaboration_Effective_ACL,actor))&&!reason;if(action===ACTIONS.SUBMIT_RC)return s===STATES.DRAFT&&r.Createur_Email===actor&&member(rcEmails,actor)&&!reason;if(action===ACTIONS.SELF_APPROVE)return s===STATES.PENDING&&events.some(e=>e.Rapport===r.id&&e.Action===ACTIONS.SUBMIT)&&actor===r.Createur_Email&&actor===d.EC_Email&&member(rcEmails,actor)&&member(ecEmails,actor)&&!reason;if(action===ACTIONS.SELF_APPROVE_RC)return s===STATES.PENDING&&events.some(e=>e.Rapport===r.id&&e.Action===ACTIONS.SUBMIT_RC)&&actor===r.Createur_Email&&member(rcEmails,actor)&&!reason;if(action===ACTIONS.APPROVE||action===ACTIONS.REJECT)return s===STATES.PENDING&&actor!==r.Createur_Email&&member(rcEmails,actor)&&(action===ACTIONS.APPROVE?!reason:typeof reason==='string'&&!!reason.trim()&&reason.length<=2000);return false;}
function approvedReport(d,reports,events){if(!eligible(d)||!Array.isArray(reports)||!Array.isArray(events))return null;try{latest(reports,d.id);}catch{return null;}const rs=reports.filter(r=>r.Dossier===d.id);if(rs.some(r=>state(r,events)===STATES.INVALID))return null;return rs.filter(r=>state(r,events)===STATES.APPROVED).sort((a,b)=>b.Version-a.Version)[0]||null;}
function transmissionActor(d,actor){return gate(d)&&email(actor)&&(d.EC_Email===actor||member(d.RC_Acteurs_ACL,actor)||member(d.Delegues_Cycle_ACL,actor));}
function canTransmit({dossier:d,reports,events,actor,atEmail,atEmails,transmissions}){if(!transmissionActor(d,actor)||!member(atEmails,atEmail)||actor===atEmail||!Array.isArray(transmissions)||transmissions.some(t=>t.Dossier===d.id&&t.Destinataire_Email===atEmail))return false;const r=approvedReport(d,reports,events);try{return !!r&&latest(reports,d.id)?.id===r.id;}catch{return false;}}
// Projection minimale. Ne pas envoyer le dossier / la source brute au navigateur AT.
function atProjection({dossier:d,reports,events,transmission:t,actor,atEmails}){if(!t||!validId(t.id)||t.Dossier!==d?.id||t.Actif!==true||t.Destinataire_Email!==actor||!member(atEmails,actor))return null;const r=approvedReport(d,reports,events);if(!r||typeof r.Identifiant_Metier!=='string'||!r.Identifiant_Metier||typeof r.Titre!=='string'||typeof r.Texte!=='string'||!r.Texte.trim())return null;return {Transmission:t.id,Identifiant_Document:r.Identifiant_Metier,Version:r.Version,Titre:r.Titre,Texte:r.Texte};}
function suitePayload(input){if(!input||!Array.isArray(input.Types)||!input.Types.length||input.Types.some(t=>!TYPES.includes(t))||new Set(input.Types).size!==input.Types.length||!STATUS.includes(input.Etat))throw Error('Catégories ou état invalides');const date=input.Date_Suites;if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Date invalide');const ms=Date.parse(date+'T00:00:00Z');if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==date)throw Error('Date invalide');const obs=typeof input.Observations==='string'?input.Observations.trim():'',precision=typeof input.Precision_Autre==='string'?input.Precision_Autre.trim():'';if(obs.length>4000||precision.length>500||(input.Types.includes('Autre')?!precision:!!precision))throw Error('Observations ou précision invalides');const info=input.Information_Victime??'',detail=typeof input.Precision_Information==='string'?input.Precision_Information.trim():'';if(!['','Oui','Non'].includes(info)||detail.length>500||Boolean(detail)!==(info==='Oui'))throw Error('Information du personnel victime incohérente');return {Types:[...input.Types],Etat:input.Etat,Date_Suites:ms/1000,Observations:obs,Precision_Autre:precision,Information_Victime:info,Precision_Information:detail};}
// R12.32 : une version immuable contient un instantané de toutes les mesures.
function suiviPayload(input){
 const measures=input?.Mesures;
 if(!Array.isArray(measures)||!measures.length||measures.length>TYPES.length)throw Error('Sélectionnez au moins une mesure.');
 const seen=new Set(), normalized=[];
 for(const m of measures){
  if(!m||!TYPES.includes(m.Type)||seen.has(m.Type)||!STATUS.includes(m.Etat))throw Error('Type ou état de mesure invalide.');
  if(m.Type===SANCTION&&!['Réalisé','Terminé'].includes(m.Etat))throw Error('Une sanction prononcée doit être réalisée ou terminée.');
  seen.add(m.Type);
  const d=m.Date, ms=typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)?Date.parse(d+'T00:00:00Z'):NaN;
  if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==d||d<'1900-01-01')throw Error('Date de mesure invalide.');
  const obs=typeof m.Observations==='string'?m.Observations.trim():'';
  if(obs.length>1000)throw Error('Observation par mesure : 1 000 caractères maximum.');
  normalized.push({Type:m.Type,Etat:m.Etat,Date:d,Observations:obs});
 }
 normalized.sort((a,b)=>TYPES.indexOf(a.Type)-TYPES.indexOf(b.Type));
 const states=normalized.map(m=>m.Etat);
 const summary=states.every(x=>x==='Terminé')?'Terminé':states.every(x=>['Réalisé','Terminé'].includes(x))?'Réalisé':states.some(x=>x!=='Inconnu')?'Engagé':'Inconnu';
 const data=suitePayload({...input,Types:normalized.map(m=>m.Type),Etat:summary,Date_Suites:normalized.map(m=>m.Date).sort().at(-1)});
 const json=JSON.stringify(normalized);if(json.length>12000)throw Error('Détail des mesures trop long.');
 return {...data,Mesures_JSON:json};
}
function readMesures(s){
 if(!s?.Mesures_JSON)return null; // historique antérieur, aucune ventilation inventée
 let ms;try{ms=JSON.parse(s.Mesures_JSON);}catch{throw Error('Détail des mesures incohérent.');}
 const data=suiviPayload({...s,Mesures:ms});
 if(data.Etat!==s.Etat||data.Date_Suites!==s.Date_Suites||JSON.stringify([...data.Types].sort())!==JSON.stringify((s.Types||[]).filter(x=>x!=='L').sort()))throw Error('Détail des mesures incohérent.');
 return JSON.parse(data.Mesures_JSON);
}
return Object.freeze({suiviPayload,readMesures,STATES,ACTIONS,TYPES,STATUS,SANCTION,latest,state,eligible,gate,canAct,approvedReport,transmissionActor,canTransmit,atProjection,suitePayload});});
