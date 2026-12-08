/* SIGMA R12.36.2.7 TEST — lecture des réponses reçues ; aucun changement de droit ni écriture. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaExternalTasks=api;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
const positive=v=>Number.isSafeInteger(v)&&v>0;
function dateKey(v){if(Array.isArray(v)&&v.length===2&&['d','D'].includes(v[0]))v=v[1];if(typeof v==='number'&&Number.isFinite(v)&&v>0){const d=new Date(v*1000);return Number.isFinite(+d)?d.toISOString().slice(0,10):'';}if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return '';const d=new Date(v+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v?v:'';}
function source(p,r,actor,today,kind){
 // The server has already filtered the returned records. This is a conservative presentation match, not authorization.
 if(!p||!r||!actor||!positive(p.id)||!positive(r.id)||!positive(p.Preparation_Publication)||!positive(r.Version)||p.Identifiant_Document!==r.Identifiant_Metier||p.Version!==r.Version||typeof r.Texte!=='string'||!r.Texte.trim()||p.Texte!==r.Texte||p.Referent_Publication_ACL!==actor||p.Publie_Par!==actor||p.Affectation_Anterieure_ACL===true||p.Actif!==true||typeof p.Destinataire_Email!=='string'||!p.Destinataire_Email||p.Destinataire_Email===actor)return null;
 const end=dateKey(p.Date_Expiration_Effective);if(!end||!dateKey(today))return null;
 const expired=end<today;
 // A previously received response can still be displayed on an ACL-authorized historical read.
 // Do not use this predicate to issue an invitation, publish or accept a decision.
 if(!expired&&(p.Acces_Actif_ACL!==true||p.Publication_Valide_ACL!==true))return null;
 return {consultation:p.id,email:p.Destinataire_Email,version:r.Version,document:r.id,expired,official:kind||'unknown'};
}
function collect(sources,rows){if(!Array.isArray(sources)||!Array.isArray(rows))throw Error('Réponses indisponibles');const out=[];for(const s of sources){const matches=rows.filter(r=>r.Profil==='declarant'&&r.Consultation_Id===s.consultation&&r.Version_Cible===s.version&&r.Email_Confirme===s.email&&r.Reponse_Valide_ACL===true&&typeof r.Reponse_Resume==='string'&&r.Reponse_Resume.trim()&&positive(r.id));for(const r of matches){out.push({id:r.id,version:s.version,dossier:s.dossier,entretien:s.entretien,document:s.document,label:s.label,summary:r.Reponse_Resume,correction:r.Reponse_Resume==='Demande de correction'||r.Reponse_Resume.startsWith('Demande de correction — '),expired:s.expired===true,official:s.official,multiple:matches.length>1});}}return out.sort((a,b)=>Number(b.correction)-Number(a.correction)||b.id-a.id);}
function status(t){if(['correction','signed'].includes(t.official))return 'Décision officielle présente — réponse à rapprocher';if(t.official!=='pending')return 'État métier à vérifier';return t.correction?'Demande de correction externe — à vérifier':'Réponse externe — à vérifier';}
function detail(t){if(t.official==='correction')return 'Une correction officielle existe. Utilisez le circuit historique de correction après rapprochement des observations.';if(t.official==='signed')return 'Une signature officielle existe. Ne traitez pas cette réponse comme une nouvelle signature ou correction.';return 'Ce dépôt externe n’est pas encore une décision officielle. La retransmission et la signature suivent les contrôles historiques de SIGMA.';}
return {source,collect,status,detail};});
