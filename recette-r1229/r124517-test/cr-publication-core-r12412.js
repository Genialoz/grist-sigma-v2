/* SIGMA R12.41.2 TEST — Publication et retransmission. Les ACL Grist font autorité. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaCRPublication=api;})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
const TABLE='SIGMA_V2_CONSULTATIONS_TEST';
const yes=v=>v===true||v===1;
const id=v=>Number.isSafeInteger(v)&&v>0;
const ref=v=>id(v)?v:Array.isArray(v)&&v[0]==='R'&&id(v[2])?v[2]:0;
const date=v=>typeof v==='number'?v:Array.isArray(v)&&['d','D'].includes(v[0])&&typeof v[1]==='number'?v[1]:0;
function history(c,crs,pubs,decisions){
 // R12.22B candidat : seules les publications invalidées par une génération antérieure peuvent être reprises sans décision.
 if(![crs,pubs,decisions].every(Array.isArray))throw Error('Historique indisponible.');
 const series=crs.filter(x=>ref(x.Entretien)===ref(c.Entretien));
 if(series.some(x=>!id(x.Version)||x.Version>c.Version)||new Set(series.map(x=>x.Version)).size!==series.length)throw Error('Sélectionnez la dernière version du compte rendu.');
 const prior=[];
 for(const v of series){
  const matches=pubs.filter(x=>x.Identifiant_Document===v.Identifiant_Metier);
  if(matches.length>1)throw Error('Publications incohérentes.');
  if(!matches.length)continue;
  const pub=matches[0];
  if(v.id===c.id)throw Error('Cette version est déjà publiée.');
  if(!yes(pub.Actif)||!id(pub.id)||!id(pub.Preparation_Publication)||pub.Version!==v.Version||pub.Texte!==v.Texte||!pub.Destinataire_Email)throw Error('Historique de publication incohérent.');
  const ds=decisions.filter(d=>ref(d.Consultation)===pub.id);
  const historical=pub.Affectation_Anterieure_ACL===true;
  if(historical&&pub.Acces_Actif_ACL!==false)throw Error('Ancienne consultation non neutralisée. Actualisez.');
  if(historical&&!ds.length){prior.push({v,pub,d:null,historical});continue;}
  if(!ds.length&&!historical&&pub.Correction_Externe_Eligible_ACL===true&&typeof pub.Publie_Par==='string'&&pub.Publie_Par&&pub.Referent_Publication_ACL===pub.Publie_Par&&pub.Acces_Actif_ACL===true&&pub.Publication_Valide_ACL===true){prior.push({v,pub,d:null,historical:false,external:true});continue;}
  // Une preuve ancienne ne s'applique jamais à la dernière correction à publier.
  const proof=pub.Correction_Externe_Historique_Version_ACL;
  if(!ds.length&&!historical&&id(proof)&&proof===pub.Version+1&&proof<c.Version&&typeof pub.Publie_Par==='string'&&pub.Publie_Par&&pub.Referent_Publication_ACL===pub.Publie_Par){
   const next=series.filter(x=>x.Version===proof);const successor=next.length===1?pubs.filter(x=>x.Identifiant_Document===next[0].Identifiant_Metier):[];
   if(successor.length===1&&successor[0].id!==pub.id&&successor[0].Version===proof&&successor[0].Texte===next[0].Texte&&yes(successor[0].Actif)&&successor[0].Destinataire_Email===pub.Destinataire_Email&&successor[0].Publie_Par===pub.Publie_Par&&successor[0].Referent_Publication_ACL===pub.Referent_Publication_ACL&&successor[0].Affectation_Anterieure_ACL!==true){prior.push({v,pub,d:null,historical:false,external:true,externalHistorical:true});continue;}
  }
  if(ds.length!==1)throw Error('La version précédente doit faire l’objet d’une demande de correction.');
  const d=ds[0];
  if(d.Decision!=='Correction'||!yes(d.Consentement)||d.Auteur_Email!==pub.Destinataire_Email||d.Identifiant_Document!==pub.Identifiant_Document||d.Version!==pub.Version||typeof d.Observations!=='string'||!d.Observations.trim()||d.Observations.length>4000)throw Error('La version précédente ne permet pas de retransmission.');
  prior.push({v,pub,d,historical});
 }
 prior.sort((a,b)=>b.v.Version-a.v.Version);
 if(prior.some(x=>x.pub.Destinataire_Email!==prior[0].pub.Destinataire_Email))throw Error('Destinataires historiques incohérents.');
 return prior;
}
function prepare(p,crs,preps,events,pubs,now=new Date(),decisions=[]){
 if(![crs,preps,events,pubs].every(Array.isArray)||!p||!id(p.id))throw Error('Données de publication indisponibles.');
 const c=crs.find(x=>x.id===ref(p.Compte_Rendu));
 if(!c||!id(ref(c.Entretien))||!id(c.Version)||c.Etat!=='Brouillon'||!yes(c.EC_Habilite_ACL)||!yes(p.EC_Habilite_ACL)||p.Action!=='Preparation'||p.Affectation_Courante_ACL===false||!yes(c.Taille_Texte_Valide_ACL))throw Error('Compte rendu ou préparation non éligible.');
 if(typeof c.Identifiant_Metier!=='string'||!c.Identifiant_Metier.trim()||typeof c.Texte!=='string'||!c.Texte.trim()||new TextEncoder().encode(c.Texte).length>300000)throw Error('Identifiant ou texte invalide.');
 if(typeof p.Destinataire_Email!=='string'||p.Destinataire_Email!==p.Destinataire_Email.trim().toLowerCase()||!/^\S+@\S+\.\S+$/.test(p.Destinataire_Email)||p.Destinataire_Email==='anon@getgrist.com')throw Error('Destinataire invalide.');
 const expiry=date(p.Date_Expiration);
 if(!expiry||!Number.isFinite(expiry)||new Date(expiry*1000).toISOString().slice(0,10)<new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(now))throw Error('Préparation expirée.');
 if(events.some(e=>ref(e.Preparation)===p.id))throw Error('Préparation révoquée.');
 const series=crs.filter(x=>ref(x.Entretien)===ref(c.Entretien));
 if(series.some(x=>!id(x.Version)||x.Version>c.Version)||series.filter(x=>x.Version===c.Version).length!==1)throw Error('Sélectionnez la dernière version du compte rendu.');
 const seriesIds=new Set(series.map(x=>x.id));
 const prepIds=new Set(preps.filter(x=>seriesIds.has(ref(x.Compte_Rendu))).map(x=>x.id));
 if(pubs.some(x=>x.Preparation_Publication===p.id||x.Identifiant_Document===c.Identifiant_Metier))throw Error('Cette version est déjà publiée.');
 const prior=history(c,crs,pubs,decisions);
 const priorIds=new Set(prior.map(x=>x.pub.Preparation_Publication));
 if(pubs.some(x=>prepIds.has(x.Preparation_Publication)&&!priorIds.has(x.Preparation_Publication)))throw Error('Historique de publication incohérent.');
 for(const x of prior){const previous=preps.find(z=>z.id===x.pub.Preparation_Publication);if(!previous||ref(previous.Compte_Rendu)!==x.v.id||previous.Destinataire_Email!==p.Destinataire_Email||x.pub.Destinataire_Email!==p.Destinataire_Email||x.pub.Publie_Par!==previous.Createur_Email||date(x.pub.Date_Expiration)!==date(previous.Date_Expiration)||(x.historical?(previous.Affectation_Courante_ACL!==false||!Number.isSafeInteger(previous.Generation_Affectation_Initiale)||previous.Generation_Affectation_Initiale<0||!Number.isSafeInteger(p.Generation_Affectation_Initiale)||previous.Generation_Affectation_Initiale>=p.Generation_Affectation_Initiale||p.Affectation_Courante_ACL!==true):(previous.Createur_Email!==p.Createur_Email||events.some(e=>ref(e.Preparation)===previous.id))))throw Error('Destinataire modifié ou préparation précédente révoquée.');}
 return {Preparation_Publication:p.id,Identifiant_Document:c.Identifiant_Metier,Version:c.Version,Texte:c.Texte,Destinataire_Email:p.Destinataire_Email,Date_Expiration:expiry,Actif:true};
}
function confirmed(payload,rows){const match=rows.filter(r=>r.Preparation_Publication===payload.Preparation_Publication);return match.length===1&&Object.entries(payload).every(([k,v])=>k==='Actif'?yes(match[0][k]):k==='Date_Expiration'?date(match[0][k])===v:match[0][k]===v)&&yes(match[0].Acces_Actif_ACL);}
async function publish(api,payload){const I=typeof module==='object'&&module.exports?require('./identites-deleguees.js'):window.SigmaIdentites;if(!I)throw Error('Module d’inscription indisponible.');await I.ensureForGrant(api,'CR',payload.Preparation_Publication,payload.Destinataire_Email);await api.applyUserActions([['AddRecord',TABLE,null,payload]]);}
return {TABLE,history,prepare,confirmed,publish};});
