/* SIGMA R12.45.22 TEST — informations d’entretien, sans nouveau droit d’accès. */
(function(root,factory){'use strict';const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.SigmaEntretienDetails=m;})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
 const H='Heure_Entretien_Effective',A='Accompagnement_Personne_Choisie';
 const choices=Object.freeze(['Demandé','Accepté','Non demandé','Non applicable']);
 const FIELDS=Object.freeze([Object.freeze({key:H,label:'Heure effective de l’entretien (Paris)'}),Object.freeze({key:A,label:'Accompagnement par une personne choisie',choices})]);
 function validTime(v){return typeof v==='string'&&(v===''||/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v));}
 function validate(h,a){if(!validTime(h))throw Error('Heure effective invalide (HH:MM).');if(typeof a!=='string'||(a!==''&&!choices.includes(a)))throw Error('Modalité d’accompagnement invalide.');return {[H]:h,[A]:a};}
 const has=(r,k)=>r!=null&&Object.prototype.hasOwnProperty.call(r,k);
 function read(r){if(!has(r,H)||!has(r,A))throw Error('Données complémentaires indisponibles.');return validate(r[H]===null?'':r[H],r[A]===null?'':r[A]);}
 function available(r){try{read(r);return true;}catch{return false;}}
 function form($,p){return validate($(p+'-heure-effective').value,$(p+'-accompagnement').value);}
 function fill($,p,r){const v=read(r);$(p+'-heure-effective').value=v[H];$(p+'-accompagnement').value=v[A];}
 function toDraft(r){const v=read(r);return {heureEffective:v[H],accompagnement:v[A]};}
 function fromDraft(m){if(!m||typeof m!=='object')throw Error('Brouillon invalide.');const h=has(m,'heureEffective'),a=has(m,'accompagnement');if(h!==a)throw Error('Brouillon complémentaire incomplet.');return h?validate(m.heureEffective,m.accompagnement):validate('','');}
 function preview(r){return FIELDS.map(f=>{try{if(!has(r,f.key))throw Error();const v=r[f.key]===null?'':r[f.key];if(f.key===H?!validTime(v):typeof v!=='string'||(v!==''&&!choices.includes(v)))throw Error();return [f.label,v||'Non renseigné'];}catch{return [f.label,'Indisponible'];}});}
 return {FIELDS,validate,read,available,form,fill,toDraft,fromDraft,preview};
});
