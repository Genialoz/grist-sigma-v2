/* SIGMA R12.44.4 TEST : suite AT versionnée issue d'un dépôt pris en charge.
 * L'ACL de création et sa formule serveur sont souveraines. Pas d'identité AT simulée. */
(function(root,factory){const deps=()=>typeof module==='object'&&module.exports?{M:require('./circuit-rapport-core.js'),G:require('./rapport-circuit-grist.js'),P:require('./portail-editor-invitations-r12444.js'),R:require('./reponses-externes-prise-en-charge-r12410.js'),Q:require('./at-rapprochement-r12400.js'),C:require('./at-cycle-r12410.js')}:{M:root.SigmaCircuitRapport,G:root.SigmaRapportGrist,P:root.SigmaPortailInvitations,R:root.SigmaPriseEnCharge,Q:root.SigmaATRapprochement,C:root.SigmaATCycle};const x=factory(deps);if(typeof module==='object'&&module.exports)module.exports=x;else root.SigmaATPremierSuivi=x;})(typeof window==='undefined'?globalThis:window,function(deps){'use strict';
const ORIGIN='Dépôt AT externe repris par RC';
const positive=x=>Number.isSafeInteger(x)&&x>0;
const stamp=v=>Array.isArray(v)&&v.length===2&&['d','D'].includes(v[0])?stamp(v[1]):typeof v==='number'&&Number.isFinite(v)&&v>0?v:0;
function historicalProof(c,t,p,actor){
 const {M,P}=deps();
 if(!p||p.Profil!=='at'||p.Consultation_Id||p.Transmission_Id!==t.id||p.Email_Confirme!==t.Destinataire_Email||p.Actif!==true||p.Acces_Valide_ACL!==false||p.Reponse_Valide_ACL!==true||p.Suivre_Rapport_AT!==true||p.Lecture_AT_Courante_ACL!==true||p.Relaye_AT!==false||!positive(p.Version_Cible)||p.Version_Cible>=t.Version_Visible||p.Version_Document!==0||p.Reference!==''||!Array.isArray(p.Gestionnaires_RC)||!p.Gestionnaires_RC.includes(actor))throw Error('Dépôt historique non éligible.');
 const created=stamp(p.Cree_Le),deposited=stamp(p.Date_Reponse),sent=stamp(t.Date_Action),end=P.dateKey(p.Date_Expiration);
 const dayParis=v=>{const parts=new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(v*1000));const get=k=>parts.find(p=>p.type===k)?.value||'';return `${get('year')}-${get('month')}-${get('day')}`;};
 const today=dayParis(Date.now()/1000);
 if(!created||!deposited||!sent||!(sent<=created&&created<=deposited)||!end||end<today||dayParis(deposited)>end)throw Error('Chronologie du dépôt historique non confirmée.');

 if(!Array.isArray(c.reports)||!Array.isArray(c.events))throw Error('Journal des rapports non disponible.');
 const reports=c.reports.filter(v=>v.Dossier===t.Dossier),versions=reports.map(v=>v.Version);
 if(versions.some(v=>!positive(v))||new Set(versions).size!==versions.length||reports.some(v=>v.Etat_Circuit_ACL===M.STATES.INVALID))throw Error('Historique des rapports incohérent.');
 const approved=reports.filter(v=>v.Etat_Circuit_ACL===M.STATES.APPROVED&&v.Taille_Texte_Valide_ACL===true).sort((a,b)=>a.Version-b.Version),initial=approved.find(v=>v.id===t.Rapport_Initial_Id),chain=approved.filter(v=>v.Version>=p.Version_Cible);
 if(!initial||initial.Version>p.Version_Cible||chain.length<2||chain[0].Version!==p.Version_Cible||approved.at(-1)?.Version!==t.Version_Visible||approved.at(-1)?.id!==t.Rapport_Visible||approved.at(-1)?.id!==c.report.id)throw Error('Version source non confirmée.');
 const approvals=[M.ACTIONS.APPROVE,M.ACTIONS.SELF_APPROVE,M.ACTIONS.SELF_APPROVE_RC,M.ACTIONS.DIRECT_RC];
 const times=chain.map(v=>{const es=c.events.filter(e=>e.Rapport===v.id&&approvals.includes(e.Action));if(es.length!==1||!stamp(es[0].Date_Action))throw Error('Validation du rapport non confirmée.');return stamp(es[0].Date_Action);});
 if(times.some((v,i)=>i>0&&times[i-1]>=v)||!(times[0]<=created&&deposited<times[1]&&times.at(-1)<=Date.now()/1000))throw Error('Dépôt postérieur à la republication ou chronologie non confirmée.');
 return {Depot_Id:p.id,Nature:"Suites AT externes",Version_Source:p.Version_Cible,Reference_Document:t.Identifiant_Transmission,Date_Depot:deposited,Reponse_JSON:p.Reponse_JSON,preuve:{created,sent,end,versions:chain.map(v=>[v.id,v.Version]),times}};
}
function historical(c,t,p,r,actor){
 const source=historicalProof(c,t,p,actor),taken=stamp(r?.Date_Action),day=v=>new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(v*1000));
 if(!r||!taken||taken<source.Date_Depot||taken>Date.now()/1000||day(taken)>source.preuve.end)throw Error('Date de prise en charge non confirmée.');
 if(r.Version_Source!==p.Version_Cible||r.Reference_Document!==t.Identifiant_Transmission||r.Reponse_JSON!==p.Reponse_JSON||stamp(r.Date_Depot)!==source.Date_Depot||r.Nature!=='Suites AT externes'||r.Auteur_Email!==actor||typeof r.Motif!=='string'||!r.Motif.trim()||r.Motif.length>2000)throw Error('Prise en charge historique non concordante.');
 return source;
}
function claimPlan(c,sc,record,expected,register,related,motif){
 const {M,G,R,Q,C,P}=deps(),t=sc?.transmission;
 if(!t||!expected||!M.gate(c.dossier)||!c.rcEmails.includes(c.actor)||!M.transmissionActor(c.dossier,c.actor)||c.actor===t.Destinataire_Email||t.Mission_Active_ACL!==true||t.Mission_Terminee_ACL!==false||c.report.Etat_Circuit_ACL!==M.STATES.APPROVED||c.report.Version_Courante_ACL!==true||c.report.Version!==t.Version_Visible||t.id!==expected.id||t.Version_Visible!==expected.version||t.Destinataire_Email!==expected.email)throw Error('Suivi externe non disponible.');
 const series=G.suiteSeries(sc,t.id),cycle=series.length+1;G.correctionSeries(sc,t.id);
 if(!record||expected.cycle!==cycle||C.cycle(record)!==cycle||!Array.isArray(register)||!Array.isArray(related)||R.related(register,record.id).length)throw Error('Cycle ou registre non confirmé.');
 if(P.occupiedCycle(related.filter(r=>r.Transmission_Id===t.id),cycle,record.id).length)throw Error('Dépôts multiples.');
 const found=related.filter(r=>r.id===record.id);if(found.length!==1)throw Error('Dépôt unique non confirmé.');
 const source=historicalProof(c,t,found[0],c.actor),shown=historicalProof(c,t,record,c.actor);
 if(JSON.stringify(source)!==JSON.stringify(shown))throw Error('Dépôt modifié.');
 const data=Q.deposit(found[0],{...expected,version:source.Version_Source});
 if(series.length&&(!stamp(series.at(-1).Date_Action)||stamp(series.at(-1).Date_Action)>source.preuve.created||(series.at(-1).Types||[]).filter(x=>x!=='L').some(x=>!data.Types.includes(x))))throw Error('Suite précédente non concordante.');
 if(typeof motif!=='string'||!motif.trim()||motif.length>2000)throw Error('Motif obligatoire (2 000 caractères maximum).');
 const {preuve,...payload}=source;
 return {preuve,payload:{...payload,Motif:motif.trim()}};
}
async function saveClaim(api,c,sc,record,expected,register,related,motif,alive=()=>true){
 const {G,P,R}=deps(),before=claimPlan(c,sc,record,expected,register,related,motif),fresh=await G.context(api,c.report.id);
 if(!alive()||G.fingerprint(c)!==G.fingerprint(fresh))throw Error('Rapport ou droits modifiés. Actualisez.');
 const [fs,ctx,rs]=await Promise.all([G.internalSuiteContext(api,fresh,expected.id),P.context(api,'at',fresh.actor,expected),R.fetch(api)]);
 const current=ctx.related.find(r=>r.id===record.id),after=claimPlan(fresh,fs,current,expected,rs,ctx.related,motif);
 if(!alive()||JSON.stringify(before)!==JSON.stringify(after))throw Error('Dépôt, mission ou registre modifiés. Actualisez.');
 await api.applyUserActions([['AddRecord',R.TABLE,null,after.payload]]);
 const entries=R.related(await R.fetch(api),record.id),entry=entries[0];
 if(entries.length!==1||!positive(entry.id)||entry.Auteur_Email!==fresh.actor||!stamp(entry.Date_Action)||!Object.keys(after.payload).every(k=>k==='Date_Depot'?stamp(entry[k])===after.payload[k]:entry[k]===after.payload[k]))throw Error('Prise en charge non confirmée. Actualisez avant toute nouvelle tentative.');
 return entry;
}
function plan(c,sc,record,expected,register,related){
 const {M,G,R,Q,C,P}=deps(),t=sc?.transmission;
 if(!t||!expected||!M.gate(c.dossier)||!c.rcEmails.includes(c.actor)||!M.transmissionActor(c.dossier,c.actor)||c.actor===t.Destinataire_Email||t.Mission_Active_ACL!==true||t.Mission_Terminee_ACL!==false||c.report.Etat_Circuit_ACL!==M.STATES.APPROVED||c.report.Version_Courante_ACL!==true||c.report.Version!==t.Version_Visible||t.id!==expected.id||t.Version_Visible!==expected.version||t.Destinataire_Email!==expected.email)throw Error('Suivi externe non disponible.');
 const series=G.suiteSeries(sc,t.id),cycle=series.length+1;G.correctionSeries(sc,t.id);
 if(expected.cycle!==cycle||C.cycle(record)!==cycle)throw Error('Cycle de suivi non courant.');
 if(!Array.isArray(register)||!Array.isArray(related))throw Error('Registre ou dépôts indisponibles.');
 if(P.occupiedCycle(related.filter(r=>r.Transmission_Id===t.id),cycle,record?.id).length)throw Error("Autre dépôt du même cycle, toutes versions : rapprochement requis.");
 const records=related.filter(r=>r.Transmission_Id===t.id&&C.cycle(r)===cycle&&r.Reponse_Valide_ACL===true&&typeof r.Reponse_JSON==='string'&&r.Reponse_JSON);
 if(records.length!==1||records[0].id!==record?.id||record.Actif!==true)throw Error('Dépôt unique non confirmé.');
 const rs=R.related(register,record.id),r=rs[0];
 if(rs.length!==1||!positive(r.id)||R.registerState(register,records[0])!=='registered'||r.Auteur_Email!==c.actor)throw Error('Prise en charge par le RC connecté requise.');
 const past=record.Version_Cible!==expected.version;
 let source,displayed;
 if(past){source=historical(c,t,records[0],r,c.actor);displayed=historical(c,t,record,r,c.actor);}
 else {if(records[0].Reference!==t.Identifiant_Transmission||record.Reference!==t.Identifiant_Transmission)throw Error('Référence non confirmée.');source=R.snapshot(records[0],expected,c.actor,'at');displayed=R.snapshot(record,expected,c.actor,'at');}
 if(JSON.stringify(source)!==JSON.stringify(displayed)||records[0].Actif!==true)throw Error('Dépôt modifié.');
 const data=Q.deposit(records[0],{...expected,version:source.Version_Source});
 if(series.length&&(series.at(-1).Types||[]).filter(x=>x!=='L').some(x=>!data.Types.includes(x)))throw Error('Mesure antérieure non mentionnée : rapprochement manuel requis.');
 return {source,prise:r.id,motif:r.Motif,date:r.Date_Action,payload:{Transmission:t.id,Version:cycle,Prise_Externe_Id:r.id,...data,Types:['L',...data.Types]}};
}
function verified(saved,planned,actor){const p=planned.payload;if(!saved||saved.Auteur_Email!==actor||saved.Origine!==ORIGIN||!saved.Date_Action||saved.Demande_Correction||!positive(saved.id))return false;return Object.keys(p).every(k=>k==='Types'?JSON.stringify((saved.Types||[]).filter(x=>x!=='L').sort())===JSON.stringify(p.Types.filter(x=>x!=='L').sort()):saved[k]===p[k]);}
async function save(api,c,sc,record,expected,register,related,alive=()=>true){
 const {G,P,R}=deps(),before=plan(c,sc,record,expected,register,related);
 const fresh=await G.context(api,c.report.id);
 if(!alive()||G.fingerprint(c)!==G.fingerprint(fresh))throw Error('Rapport ou droits modifiés. Actualisez.');
 const [fs,ctx,rs]=await Promise.all([G.internalSuiteContext(api,fresh,expected.id),P.context(api,'at',fresh.actor,expected),R.fetch(api)]);
 const current=ctx.related.find(r=>r.id===record.id),after=plan(fresh,fs,current,expected,rs,ctx.related);
 if(!alive()||JSON.stringify(before)!==JSON.stringify(after))throw Error('Dépôt, mission ou registre modifiés. Actualisez.');
 await api.applyUserActions([['AddRecord',G.T.suites,null,after.payload]]);
 const confirmed=await G.internalSuiteContext(api,fresh,expected.id),series=G.suiteSeries(confirmed,expected.id);
 if(series.length!==after.payload.Version||!verified(series.at(-1),after,fresh.actor))throw Error('Suite non confirmée. Actualisez avant toute nouvelle tentative.');
 return series.at(-1);
}
return Object.freeze({ORIGIN,plan,verified,save,claimPlan,saveClaim});});
