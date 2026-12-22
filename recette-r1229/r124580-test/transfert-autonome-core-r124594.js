/* SIGMA R12.45.94 TEST — transfert par preuve immuable ; les ACL restent souveraines. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaTransfertAutonome=api;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
const DOS='SIGMA_V2_DOSSIERS_TEST',PROOFS='SIGMA_V2_TRANSFERTS_PREUVES_TEST',CELLS='SIGMA_CELLULES';
const int=v=>Number.isSafeInteger(v)&&v>=0;
const id=v=>int(v)&&v>0;
const same=(a,b)=>Number(a)===Number(b);
function rows(x){if(Array.isArray(x))return x;if(!x||!Array.isArray(x.id))throw Error('Lecture Grist invalide.');return x.id.map((id,i)=>Object.fromEntries([['id',id],...Object.entries(x).filter(([k,v])=>k!=='id'&&Array.isArray(v)).map(([k,v])=>[k,v[i]])]));}
function candidates(d,cells){const c=cells.find(x=>same(x.id,d.Cellule));if(!c||c.Archivee!==false)return [];return [...new Set([...(Array.isArray(c.RC_Emails_ACL)?c.RC_Emails_ACL:[]),...(Array.isArray(c.EC_Emails_ACL)?c.EC_Emails_ACL:[])])].filter(e=>typeof e==='string'&&e.includes('@')&&e!==d.EC_Email);}
function allowed(d,actor){return !!(d&&id(d.id)&&typeof actor==='string'&&actor&&((d.EC_Email===actor&&d.Gestion_UI_ACL===true&&d.Referent_UI_ACL===true)||(Array.isArray(d.Delegues_Cycle_ACL)&&d.Delegues_Cycle_ACL.includes(actor)))&&d.EC_Habilite_ACL===true&&d.Transfert_Autonome_Actif_ACL===true&&int(d.Generation_Affectation)&&int(d.Preuve_Transfert_Id)&&((d.Generation_Affectation===0)===(d.Preuve_Transfert_Id===0))&&['Nouveau','En cours'].includes(d.Statut)&&!d.Date_Cloture&&d.Rapport_Signe_Declarant===false&&d.Levee_Anonymat_Confirmee_ACL===false);}
function proof(d,actor,target,motif,cells){motif=String(motif||'').trim();if(!allowed(d,actor)||target===actor||!candidates(d,cells).includes(target)||motif.length<8||motif.length>500)throw Error('Transfert non autorisé ou motif invalide. Actualisez.');return {Dossier:d.id,Ancien_EC:d.EC_Email,Nouvel_EC:target,Generation_Precedente:d.Generation_Affectation,Preuve_Precedente:d.Preuve_Transfert_Id,Motif:motif};}
function sameAffectation(a,b){return !!a&&!!b&&a.id===b.id&&same(a.Cellule,b.Cellule)&&a.EC_Email===b.EC_Email&&a.Generation_Affectation===b.Generation_Affectation&&a.Preuve_Transfert_Id===b.Preuve_Transfert_Id;}
function transition(d,target,pid){if(!id(pid)||!int(d.Generation_Affectation)||!int(d.Generation_Affectation+1)||pid===d.Preuve_Transfert_Id)throw Error('Preuve de transfert invalide.');return ['UpdateRecord',DOS,d.id,{EC_Email:target,Generation_Affectation:d.Generation_Affectation+1,Preuve_Transfert_Id:pid}];}
async function apply(api,expected,actor,target,motif){
 const read=async()=>{const [d,c]=await Promise.all([api.fetchTable(DOS).then(rows),api.fetchTable(CELLS).then(rows)]);const fresh=d.find(x=>x.id===expected.id);if(!sameAffectation(fresh,expected))throw Error('Affectation modifiée. Actualisez.');return {fresh,c};};
 const {fresh,c}=await read();const payload=proof(fresh,actor,target,motif,c);
 const result=await api.applyUserActions([['AddRecord',PROOFS,null,payload]]);
 const pid=result?.retValues?.[0];if(!id(pid))throw Error('Création de la preuve non confirmée. Actualisez avant toute nouvelle action.');
 const visible=rows(await api.fetchTable(PROOFS)).filter(p=>p.id===pid);
 if(visible.length!==1||visible[0].Auteur_Email!==actor||Object.entries(payload).some(([k,v])=>visible[0][k]!==v))throw Error('Preuve non vérifiable. Aucun transfert appliqué par cette action.');
 const next=await read();proof(next.fresh,actor,target,motif,next.c);
 // Une seule mutation de dossier, contrôlée atomiquement par le moteur Grist.
 await api.applyUserActions([transition(next.fresh,target,pid)]);
 return {proofId:pid,generation:next.fresh.Generation_Affectation+1};
}
function history(d,proofs){if(!d||!int(d.Generation_Affectation)||!int(d.Preuve_Transfert_Id)||!Array.isArray(proofs))return null;let n=d.Generation_Affectation,pid=d.Preuve_Transfert_Id,actor=d.EC_Email;const out=[],seen=new Set();while(n>0){if(!id(pid)||seen.has(pid))return null;seen.add(pid);const m=proofs.filter(p=>p.id===pid&&same(p.Dossier,d.id));if(m.length!==1)return null;const p=m[0];if(p.Generation_Precedente!==n-1||p.Nouvel_EC!==actor||!int(p.Preuve_Precedente)||!p.Ancien_EC||typeof p.Auteur_Email!=="string"||!p.Auteur_Email.includes("@"))return null;out.push(p);actor=p.Ancien_EC;pid=p.Preuve_Precedente;n--;}return pid===0?out:null;}
// Only classify proofs visible for this dossier, against a consistent effective chain.
// A non-linked proof is NOT necessarily a refused or abandoned operation: it may be pending.
function classifyHistory(d,proofs){
 const applied=history(d,proofs);
 if(applied===null)return null;
 const visible=proofs.filter(p=>p&&same(p.Dossier,d.id));
 if(visible.some(p=>!id(p.id))||new Set(visible.map(p=>p.id)).size!==visible.length)return null;
 const linked=new Set(applied.map(p=>p.id));
 const unlinked=visible.filter(p=>!linked.has(p.id)).slice().sort((a,b)=>b.id-a.id);
 return {applied,unlinked};
}
return {DOS,PROOFS,CELLS,allowed,candidates,proof,sameAffectation,transition,apply,history,classifyHistory};});
