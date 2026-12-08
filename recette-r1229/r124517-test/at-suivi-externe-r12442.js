/* SIGMA R12.44.2 TEST : suite AT versionnée issue d'un dépôt pris en charge.
 * L'ACL de création et sa formule serveur sont souveraines. Pas d'identité AT simulée. */
(function(root,factory){const deps=()=>typeof module==='object'&&module.exports?{M:require('./circuit-rapport-core.js'),G:require('./rapport-circuit-grist.js'),P:require('./portail-editor-invitations-r12442.js'),R:require('./reponses-externes-prise-en-charge-r12410.js'),Q:require('./at-rapprochement-r12400.js'),C:require('./at-cycle-r12410.js')}:{M:root.SigmaCircuitRapport,G:root.SigmaRapportGrist,P:root.SigmaPortailInvitations,R:root.SigmaPriseEnCharge,Q:root.SigmaATRapprochement,C:root.SigmaATCycle};const x=factory(deps);if(typeof module==='object'&&module.exports)module.exports=x;else root.SigmaATPremierSuivi=x;})(typeof window==='undefined'?globalThis:window,function(deps){'use strict';
const ORIGIN='Dépôt AT externe repris par RC';
const positive=x=>Number.isSafeInteger(x)&&x>0;
function plan(c,sc,record,expected,register,related){
 const {M,G,R,Q,C,P}=deps(),t=sc?.transmission;
 if(!t||!expected||!M.gate(c.dossier)||!c.rcEmails.includes(c.actor)||!M.transmissionActor(c.dossier,c.actor)||c.actor===t.Destinataire_Email||t.Mission_Active_ACL!==true||t.Mission_Terminee_ACL!==false||c.report.Etat_Circuit_ACL!==M.STATES.APPROVED||c.report.Version_Courante_ACL!==true||c.report.Version!==t.Version_Visible||t.id!==expected.id||t.Version_Visible!==expected.version||t.Destinataire_Email!==expected.email)throw Error('Suivi externe non disponible.');
 const series=G.suiteSeries(sc,t.id),cycle=series.length+1;G.correctionSeries(sc,t.id);
 if(expected.cycle!==cycle||C.cycle(record)!==cycle||record.Cycle_Suite_Valide_ACL!==true)throw Error('Cycle de suivi non courant.');
 if(!Array.isArray(register)||!Array.isArray(related))throw Error('Registre ou dépôts indisponibles.');
 if(P.occupiedCycle(related.filter(r=>r.Transmission_Id===t.id),cycle,record?.id).length)throw Error("Autre dépôt du même cycle, toutes versions : rapprochement requis.");
 const records=related.filter(r=>r.Transmission_Id===t.id&&C.scope(r,expected)&&r.Reponse_Valide_ACL===true&&typeof r.Reponse_JSON==='string'&&r.Reponse_JSON);
 if(records.length!==1||records[0].id!==record?.id||record.Actif!==true||record.Reference!==t.Identifiant_Transmission)throw Error('Dépôt courant unique non confirmé.');
 const source=R.snapshot(records[0],expected,c.actor,'at'),displayed=R.snapshot(record,expected,c.actor,'at');
 if(JSON.stringify(source)!==JSON.stringify(displayed)||records[0].Actif!==true)throw Error('Dépôt modifié.');
 const rs=R.related(register,record.id),r=rs[0];
 if(rs.length!==1||!positive(r.id)||R.registerState(register,records[0])!=='registered'||r.Auteur_Email!==c.actor)throw Error('Prise en charge par le RC connecté requise.');
 const data=Q.deposit(records[0],expected);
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
return Object.freeze({ORIGIN,plan,verified,save});});
