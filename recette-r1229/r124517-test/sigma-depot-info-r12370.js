/* SIGMA R12.37.0 TEST — projection d’affichage, sans appel API ni autorisation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaDepotInfo=api;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
function stamp(v){if(Array.isArray(v)&&(v.length===2||v.length===3&&v[0]==='D')&&['d','D'].includes(v[0]))v=v[1];if(typeof v!=='number'||!Number.isFinite(v)||v<=0||!Number.isFinite(+new Date(v*1000)))return '';return new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'short'}).format(new Date(v*1000));}
function consent(r){if(r?.Profil!=='declarant'||r.Reponse_Valide_ACL!==true||typeof r.Reponse_JSON!=='string')return 'unknown';try{const x=JSON.parse(r.Reponse_JSON);return x.Consentement===true?'recorded':!Object.hasOwn(x,'Consentement')?'legacy':'unknown';}catch{return 'unknown';}}
function label(c){return c==='recorded'?'Confirmation de lecture déclarée et enregistrée (identité non authentifiée).':c==='legacy'?'Ancien dépôt : confirmation de lecture non documentée.':'Confirmation de lecture non disponible.';}
return Object.freeze({stamp,consent,label});});
