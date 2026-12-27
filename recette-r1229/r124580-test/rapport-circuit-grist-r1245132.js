/* SIGMA R12.45.132 TEST — candidat privé. */
/* SIGMA R12.45.93 TEST — candidat de recette non qualifié. ACL Grist souveraines. */
/* SIGMA V2.9.4-dev.5 — adaptateur Grist. Candidat non installable ; ACL souveraines. */
(function(root,factory){const x=factory(typeof module==='object'&&module.exports?require('./circuit-rapport-core-r124593.js'):root.SigmaCircuitRapport);if(typeof module==='object'&&module.exports)module.exports=x;else root.SigmaRapportGrist=x;})(typeof window==='undefined'?globalThis:window,function(M){'use strict';
const T=Object.freeze({dossiers:'SIGMA_V2_DOSSIERS_TEST',rapports:'SIGMA_V2_RAPPORTS_TEST',events:'SIGMA_V2_RAPPORTS_DECISIONS_TEST',identity:'SIGMA_V2_UTILISATEURS_TEST',transmissions:'SIGMA_V2_AT_TRANSMISSIONS_TEST',fins:'SIGMA_V2_AT_FINS_MISSION_TEST',suites:'SIGMA_V2_AT_SUITES_TEST',corrections:'SIGMA_V2_AT_CORRECTIONS_TEST'});
const fields={dossiers:['Cellule','EC_Email','EC_Habilite_ACL','Statut','Date_Cloture','Levee_Anonymat_Confirmee_ACL','RC_Eligible_ACL','RC_Acteurs_ACL','EC_Acteurs_Rapport_ACL','Partages_Collaboration_Effective_ACL','AT_Destinataires_ACL'],rapports:['Dossier','Version','Etat','Createur_Email','Date_Creation','Titre','Texte','Identifiant_Metier','Etat_Circuit_ACL','Version_Courante_ACL'],events:['Rapport','Action','Motif','Auteur_Email','Date_Action'],identity:['Email','Type_Utilisateur','Identite_Valide_ACL'],transmissions:['Destinataire_Email','Mission_Active_ACL','Mission_Terminee_ACL','Identifiant_Transmission','Version_Visible','Titre_Visible','Texte_Visible'],fins:['Transmission','Motif','Auteur_Email','Date_Action'],suites:['Transmission','Version','Types','Etat','Date_Suites','Observations','Precision_Autre','Information_Victime','Precision_Information','Origine','Date_Action','Mesures_JSON'],corrections:['Transmission','Version_Suite','Motif','Date_Action','Etat_Demande']};
const id=x=>Number.isSafeInteger(x)&&x>0;
function rows(v,required=[]){if(!v||!Array.isArray(v.id)||required.some(k=>!Array.isArray(v[k])||v[k].length!==v.id.length))throw Error('Schéma Grist incomplet ou inaccessible.');if(v.id.some(x=>!id(x))||new Set(v.id).size!==v.id.length)throw Error('Identifiants Grist incohérents.');return v.id.map((n,i)=>Object.fromEntries([['id',n],...Object.entries(v).filter(([k,a])=>k!=='id'&&Array.isArray(a)).map(([k,a])=>[k,a[i]])]));}
const fetchRows=async(api,k)=>rows(await api.fetchTable(T[k]),fields[k]);
function actorFrom(rs){const eligible=rs.filter(r=>r.Type_Utilisateur==='Professionnel'&&r.Identite_Valide_ACL===true&&typeof r.Email==='string'&&r.Email===r.Email.trim().toLowerCase()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.Email)&&r.Email!=='anon@getgrist.com');if(eligible.length!==1)throw Error('Identité métier non déterminée (compte technique ou habilitation indisponible).');return eligible[0].Email;}
const list=x=>Array.isArray(x)?x.filter(v=>typeof v==='string'&&v!=='L'):[];
async function context(api,reportId){if(!id(reportId))throw Error('Rapport invalide.');const [ds,reports,events,identities]=await Promise.all(['dossiers','rapports','events','identity'].map(k=>fetchRows(api,k)));const report=reports.find(r=>r.id===reportId),dossier=ds.find(d=>d.id===report?.Dossier),actor=actorFrom(identities);if(!report||!dossier)throw Error('Rapport ou dossier inaccessible.');const ctx={report,dossier,reports,events,actor,rcEmails:list(dossier.RC_Acteurs_ACL),ecEmails:list(dossier.EC_Acteurs_Rapport_ACL)};if(M.state(report,events)!==report.Etat_Circuit_ACL)throw Error('État du journal incohérent ou incomplet.');return ctx;}
function fingerprint(c){const d=c.dossier,r=c.report;return JSON.stringify([c.actor,d.id,d.Cellule,d.EC_Email,d.Statut,d.Date_Cloture,d.EC_Habilite_ACL,d.Levee_Anonymat_Confirmee_ACL,d.RC_Eligible_ACL,c.rcEmails.slice().sort(),c.ecEmails.slice().sort(),list(d.Partages_Collaboration_Effective_ACL).sort(),list(d.Delegues_Cycle_ACL).sort(),r.id,r.Version,r.Titre,r.Texte,r.Createur_Email,r.Etat_Circuit_ACL,r.Version_Courante_ACL,c.reports.filter(x=>x.Dossier===d.id).map(x=>[x.id,x.Version,x.Etat_Circuit_ACL]).sort((a,b)=>a[0]-b[0]),c.events.filter(x=>x.Rapport===r.id).map(x=>[x.id,x.Action,x.Motif,x.Auteur_Email,x.Date_Action]).sort((a,b)=>a[0]-b[0])]);}
function recipientOptions(d,actor){let labels=[];try{const value=JSON.parse(d.AT_Destinataires_UI||'[]');if(Array.isArray(value))labels=value;}catch{}return [...new Set(list(d.AT_Destinataires_ACL))].filter(e=>e!==actor&&!list(d.RC_Acteurs_ACL).includes(e)&&!list(d.EC_Acteurs_Rapport_ACL).includes(e)).flatMap(email=>{const matches=labels.filter(x=>x&&x.email===email);if(matches.length!==1||!id(matches[0].habilitationId))return [];const x=matches[0];return [{email,habilitationId:x.habilitationId,label:[x.nom,x.fonction,email].filter(v=>typeof v==='string'&&v.trim()).join(' · ')}];});}
function allowed(c,action,reason=''){return c.report.Version_Courante_ACL===true&&M.canAct({...c,action,reason});}
async function act(api,original,action,reason=''){reason=typeof reason==='string'?reason.trim():'';if(!allowed(original,action,reason))throw Error('Action non autorisée.');const fresh=await context(api,original.report.id);if(fingerprint(original)!==fingerprint(fresh)||!allowed(fresh,action,reason))throw Error('Le rapport ou vos droits ont changé. Actualisez.');await api.applyUserActions([['AddRecord',T.events,null,{Rapport:fresh.report.id,Action:action,Motif:reason}]]);const after=await context(api,fresh.report.id);const expected=[M.ACTIONS.SUBMIT,M.ACTIONS.SUBMIT_RC].includes(action)?M.STATES.PENDING:[M.ACTIONS.APPROVE,M.ACTIONS.SELF_APPROVE,M.ACTIONS.SELF_APPROVE_RC,M.ACTIONS.DIRECT_RC].includes(action)?M.STATES.APPROVED:M.STATES.REJECTED;const event=after.events.filter(e=>e.Rapport===fresh.report.id&&e.Action===action);if(after.report.Etat_Circuit_ACL!==expected||event.length!==1||event[0].Auteur_Email!==fresh.actor||(event[0].Motif||'')!==reason)throw Error('Écriture non confirmée. Actualisez avant toute nouvelle tentative.');return after;}
const GInternalRows=v=>rows(v,[...fields.transmissions,'Dossier','Rapport_Initial_Id','Habilitation_AT_Id','Habilitation_Liee_Active_ACL']);
async function internalTransmissions(api,c){const rows=GInternalRows(await api.fetchTable(T.transmissions));return rows.filter(t=>t.Dossier===c.dossier.id);}
// Une ligne immuable par dossier/destinataire/habilitation. Les missions historiques restent visibles en interne.
async function transmitMany(api,original,recipients){
 if(!Array.isArray(recipients)||!recipients.length||new Set(recipients).size!==recipients.length)throw Error('Sélectionnez des autorités distinctes.');
 // Freeze the selection from the original render before any await. Never substitute a later grant.
 const options=new Map(recipientOptions(original.dossier,original.actor).map(x=>[x.email,x.habilitationId]));
 const expected=recipients.map(email=>({email,habilitationId:options.get(email)}));
 if(expected.some(x=>!id(x.habilitationId)))throw Error('Habilitation de confirmation indisponible. Actualisez et confirmez de nouveau.');
 const fresh=await context(api,original.report.id);if(fingerprint(original)!==fingerprint(fresh))throw Error('Rapport ou droits modifiés. Actualisez.');
 const current=new Map(recipientOptions(fresh.dossier,fresh.actor).map(x=>[x.email,x.habilitationId]));
 if(expected.some(x=>current.get(x.email)!==x.habilitationId))throw Error('Habilitation modifiée. Actualisez et confirmez de nouveau.');
 const tx=await internalTransmissions(api,fresh);
 for(const recipient of recipients){
  if(fresh.ecEmails.includes(recipient)||fresh.rcEmails.includes(recipient))throw Error('Cumul de rôles incompatible dans cette cellule.');
  if(!M.canTransmit({...fresh,atEmail:recipient,atEmails:list(fresh.dossier.AT_Destinataires_ACL),transmissions:tx.filter(t=>t.Habilitation_Liee_Active_ACL===true)})||fresh.report.Etat_Circuit_ACL!==M.STATES.APPROVED||fresh.report.Version_Courante_ACL!==true)throw Error('Transmission non autorisée ou déjà créée.');
 }
 await api.applyUserActions(expected.map(({email,habilitationId})=>['AddRecord',T.transmissions,null,{Dossier:fresh.dossier.id,Rapport_Initial_Id:fresh.report.id,Destinataire_Email:email,Habilitation_AT_Id:habilitationId}]));
 const after=await internalTransmissions(api,fresh),confirmed=[];
 for(const {email:recipient,habilitationId} of expected){const matches=after.filter(t=>t.Destinataire_Email===recipient&&t.Habilitation_AT_Id===habilitationId&&t.Habilitation_Liee_Active_ACL===true);const t=matches[0];if(matches.length!==1||!t||t.Rapport_Initial_Id!==fresh.report.id||t.Mission_Active_ACL!==true||!id(t.Version_Visible)||t.Version_Visible<fresh.report.Version)throw Error('Transmission non confirmée. Actualisez avant de réessayer.');confirmed.push(t);}
 return confirmed;
}
async function transmit(api,original,recipient){return (await transmitMany(api,original,[recipient]))[0];}
async function closeMission(api,original,transmission,reason){reason=typeof reason==='string'?reason.trim():'';if(!reason||reason.length>2000)throw Error('Motif obligatoire (2 000 caractères maximum).');const fresh=await context(api,original.report.id);if(fingerprint(original)!==fingerprint(fresh)||(fresh.actor!==fresh.dossier.EC_Email&&!list(fresh.dossier.Delegues_Cycle_ACL).includes(fresh.actor))||fresh.dossier.EC_Habilite_ACL!==true)throw Error('Droits ou dossier modifiés.');const t=(await internalTransmissions(api,fresh)).find(t=>t.id===transmission.id);if(!t||t.Destinataire_Email!==transmission.Destinataire_Email||t.Mission_Terminee_ACL!==false)throw Error('Mission indisponible ou déjà terminée.');await api.applyUserActions([['AddRecord',T.fins,null,{Transmission:t.id,Motif:reason}]]);const after=(await internalTransmissions(api,fresh)).find(x=>x.id===t.id);if(!after||after.Mission_Active_ACL!==false||after.Mission_Terminee_ACL!==true)throw Error('Fin de mission non confirmée. Actualisez.');return after;}
// Le portail AT ne lit jamais dossiers, rapports, journal des rapports ou personnes.
async function atContext(api){
 const [identities,transmissions,suites,corrections]=await Promise.all(['identity','transmissions','suites','corrections'].map(k=>fetchRows(api,k)));
 const actor=actorFrom(identities);
 const ts=transmissions.filter(t=>t.Destinataire_Email===actor&&t.Mission_Active_ACL===true&&id(t.Version_Visible)&&typeof t.Identifiant_Transmission==='string'&&typeof t.Texte_Visible==='string'&&t.Texte_Visible.trim()).map(t=>({id:t.id,Identifiant_Transmission:t.Identifiant_Transmission,Version_Visible:t.Version_Visible,Titre_Visible:t.Titre_Visible,Texte_Visible:t.Texte_Visible,Date_Action:Number.isFinite(t.Date_Action)&&t.Date_Action>0?t.Date_Action:null}));
 const ids=new Set(ts.map(t=>t.id));
 return {actor,transmissions:ts,suites:suites.filter(s=>ids.has(s.Transmission)).map(s=>({id:s.id,Transmission:s.Transmission,Version:s.Version,Types:list(s.Types),Etat:s.Etat,Date_Suites:s.Date_Suites,Observations:s.Observations,Precision_Autre:s.Precision_Autre,Information_Victime:s.Information_Victime,Precision_Information:s.Precision_Information,Origine:s.Origine,Date_Action:s.Date_Action,Mesures_JSON:s.Mesures_JSON||''})),corrections:corrections.filter(c=>ids.has(c.Transmission)).map(c=>({id:c.id,Transmission:c.Transmission,Version_Suite:c.Version_Suite,Motif:c.Motif,Date_Action:c.Date_Action,Etat_Demande:c.Etat_Demande}))};
}
const correctionReason=value=>{const reason=typeof value==='string'?value.trim():'';if(!reason||reason.length>2000)throw Error('Motif obligatoire (2 000 caractères maximum).');return reason;};
function correctionSeries(ctx,tId){
 const suite=suiteSeries(ctx,tId),last=suite.length;
 if(!Array.isArray(ctx.corrections))throw Error('Journal de correction indisponible.');
 const cs=ctx.corrections.filter(c=>c.Transmission===tId).sort((a,b)=>a.Version_Suite-b.Version_Suite);
 if(cs.some((c,i)=>!id(c.Version_Suite)||c.Version_Suite>last||!c.Motif||!c.Motif.trim()||c.Motif.length>2000||(i&&cs[i-1].Version_Suite===c.Version_Suite)||c.Etat_Demande==='Incohérente'||(c.Version_Suite<last&&c.Etat_Demande!=='Nouvelle version enregistrée')||(c.Version_Suite===last&&!['À rectifier','Mission inactive'].includes(c.Etat_Demande))))throw Error('Journal de correction incohérent.');
 return cs;
}
async function internalSuiteContext(api,c,tId){
 if(c.actor!==c.dossier.EC_Email&&!c.rcEmails.includes(c.actor)&&!list(c.dossier.Delegues_Cycle_ACL).includes(c.actor))throw Error('Accès aux suites non autorisé.');
 const t=(await internalTransmissions(api,c)).find(t=>t.id===tId);
 if(!t)throw Error('Transmission inaccessible.');
 const [suites,corrections]=await Promise.all([api.fetchTable(T.suites).then(v=>rows(v,[...fields.suites,'Auteur_Email','Demande_Correction'])),api.fetchTable(T.corrections).then(v=>rows(v,[...fields.corrections,'Auteur_Email']))]);
 const ctx={transmission:t,suites:suites.filter(s=>s.Transmission===tId),corrections:corrections.filter(s=>s.Transmission===tId)};
 suiteSeries(ctx,tId);correctionSeries(ctx,tId);return ctx;
}
function correctionFingerprint(ctx){return JSON.stringify([ctx.transmission,ctx.suites.slice().sort((a,b)=>a.id-b.id),ctx.corrections.slice().sort((a,b)=>a.id-b.id)]);}
function canRequestCorrection(c,sc){const t=sc.transmission;if(!t||t.Mission_Active_ACL!==true||c.actor===t.Destinataire_Email||!M.eligible(c.dossier)||!c.dossier.EC_Habilite_ACL||(c.actor!==c.dossier.EC_Email&&!c.rcEmails.includes(c.actor)&&!list(c.dossier.Delegues_Cycle_ACL).includes(c.actor)))return false;try{const suites=suiteSeries(sc,t.id);return !!suites.length&&!correctionSeries(sc,t.id).some(x=>x.Version_Suite===suites.at(-1).Version);}catch{return false;}}
async function requestCorrection(api,original,sc,reason){
 const motif=correctionReason(reason);
 if(!canRequestCorrection(original,sc))throw Error('Demande de correction non autorisée.');
 const fresh=await context(api,original.report.id);
 if(fingerprint(original)!==fingerprint(fresh))throw Error('Rapport ou droits modifiés. Actualisez.');
 const fs=await internalSuiteContext(api,fresh,sc.transmission.id);
 if(correctionFingerprint(sc)!==correctionFingerprint(fs)||!canRequestCorrection(fresh,fs))throw Error('Mission ou suites modifiées. Actualisez.');
 const version=suiteSeries(fs,fs.transmission.id).at(-1).Version;
 await api.applyUserActions([['AddRecord',T.corrections,null,{Transmission:fs.transmission.id,Version_Suite:version,Motif:motif}]]);
 const after=await internalSuiteContext(api,fresh,fs.transmission.id);
 const saved=correctionSeries(after,fs.transmission.id).filter(x=>x.Version_Suite===version);
 if(saved.length!==1||saved[0].Motif!==motif||saved[0].Auteur_Email!==fresh.actor||!['À rectifier','Nouvelle version enregistrée'].includes(saved[0].Etat_Demande))throw Error('Demande non confirmée. Actualisez.');
 return after;
}
function suiteSeries(ctx,t){const s=ctx.suites.filter(r=>r.Transmission===t).sort((a,b)=>a.Version-b.Version);if(s.some((r,i)=>r.Version!==i+1))throw Error('Historique des suites incohérent.');return s;}
async function saveSuite(api,original,tId,input){const data=M.suiviPayload(input);const t=original.transmissions.find(x=>x.id===tId);if(!t)throw Error('Mission non accessible.');const before=suiteSeries(original,tId);const fresh=await atContext(api);const ft=fresh.transmissions.find(x=>x.id===tId);if(!ft||original.actor!==fresh.actor||JSON.stringify(t)!==JSON.stringify(ft)||JSON.stringify(before)!==JSON.stringify(suiteSeries(fresh,tId))||JSON.stringify(correctionSeries(original,tId))!==JSON.stringify(correctionSeries(fresh,tId)))throw Error('Mission, version du rapport ou suites modifiées. Actualisez.');const version=before.length+1;await api.applyUserActions([['AddRecord',T.suites,null,{Transmission:tId,Version:version,...data,Types:['L',...data.Types]}]]);const after=await atContext(api);const series=suiteSeries(after,tId),saved=series.at(-1);correctionSeries(after,tId);if(series.length!==version||saved.Origine!=='AT'||saved.Version!==version||saved.Mesures_JSON!==data.Mesures_JSON||saved.Etat!==data.Etat||saved.Observations!==data.Observations||saved.Precision_Autre!==data.Precision_Autre||saved.Information_Victime!==data.Information_Victime||saved.Precision_Information!==data.Precision_Information||saved.Date_Suites!==data.Date_Suites||JSON.stringify([...saved.Types].sort())!==JSON.stringify([...data.Types].sort()))throw Error('Suite non confirmée. Actualisez avant de recommencer.');return after;}
function canCorrectSuite(c,sc){
 const t=sc.transmission;if(!t||t.Mission_Active_ACL!==true||!M.eligible(c.dossier)||c.dossier.EC_Habilite_ACL!==true||c.actor===t.Destinataire_Email||(c.actor!==c.dossier.EC_Email&&!c.rcEmails.includes(c.actor)&&!list(c.dossier.Delegues_Cycle_ACL).includes(c.actor)))return false;
 try{const v=suiteSeries(sc,t.id).at(-1)?.Version;return !!v&&correctionSeries(sc,t.id).some(q=>q.Version_Suite===v&&q.Etat_Demande==='À rectifier'&&id(q.id));}catch{return false;}
}
async function correctSuite(api,original,sc,input){
 const data=M.suiviPayload(input);if(!canCorrectSuite(original,sc))throw Error('Rectification interne non autorisée : demande préalable requise.');
 const fresh=await context(api,original.report.id);if(fingerprint(original)!==fingerprint(fresh))throw Error('Rapport ou droits modifiés. Actualisez.');
 const fs=await internalSuiteContext(api,fresh,sc.transmission.id);if(correctionFingerprint(sc)!==correctionFingerprint(fs)||!canCorrectSuite(fresh,fs))throw Error('Mission, demande ou suites modifiées. Actualisez.');
 const version=suiteSeries(fs,fs.transmission.id).length+1;const q=correctionSeries(fs,fs.transmission.id).find(x=>x.Version_Suite===version-1&&x.Etat_Demande==='À rectifier');
 await api.applyUserActions([['AddRecord',T.suites,null,{Transmission:fs.transmission.id,Version:version,Demande_Correction:q.id,...data,Types:['L',...data.Types]}]]);
 const after=await internalSuiteContext(api,fresh,fs.transmission.id);const series=suiteSeries(after,fs.transmission.id),saved=series.at(-1);
 const request=correctionSeries(after,fs.transmission.id).find(x=>x.id===q.id);
 if(series.length!==version||saved.Auteur_Email!==fresh.actor||saved.Origine!=='Interne'||saved.Demande_Correction!==q.id||saved.Version!==version||saved.Mesures_JSON!==data.Mesures_JSON||saved.Etat!==data.Etat||saved.Observations!==data.Observations||saved.Precision_Autre!==data.Precision_Autre||saved.Information_Victime!==data.Information_Victime||saved.Precision_Information!==data.Precision_Information||saved.Date_Suites!==data.Date_Suites||JSON.stringify([...list(saved.Types)].sort())!==JSON.stringify([...data.Types].sort())||request?.Etat_Demande!=='Nouvelle version enregistrée')throw Error('Rectification non confirmée. Actualisez avant toute nouvelle tentative.');return after;
}
return Object.freeze({T,fields,recipientOptions,rows,actorFrom,context,fingerprint,allowed,act,internalTransmissions,transmit,transmitMany,closeMission,atContext,suiteSeries,saveSuite,correctionSeries,internalSuiteContext,canRequestCorrection,requestCorrection,canCorrectSuite,correctSuite});});
