/* SIGMA R12.22B.3 — candidate TEST privé. Les ACL Grist valident chaque création. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaIdentites=api;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
const TABLE='SIGMA_V2_UTILISATEURS_TEST';
const GRANTS=Object.freeze({RC:{table:'SIGMA_V2_RC_HABILITATIONS_TEST',email:'Email',type:'Professionnel'},EC:{table:'SIGMA_V2_EC_HABILITATIONS_TEST',email:'Email',type:'Professionnel'},AT:{table:'SIGMA_V2_AT_HABILITATIONS_TEST',email:'Email',type:'Professionnel'},CR:{table:'SIGMA_V2_CR_PARTAGES_TEST',email:'Destinataire_Email',type:'Externe'}});
const id=v=>Number.isSafeInteger(v)&&v>0;
function email(v){if(typeof v!=='string'||v!==v.trim().toLowerCase()||v.length>200||!/^([^\s@]+)@([^\s@]+)\.([^\s@]+)$/.test(v)||v==='anon@getgrist.com')throw Error('Adresse du compte Grist invalide.');return v;}
function rows(data){if(Array.isArray(data))return data;if(!data||!Array.isArray(data.id))throw Error('Données de contrôle indisponibles.');return data.id.map((id,i)=>Object.fromEntries(Object.keys(data).filter(k=>Array.isArray(data[k])).map(k=>[k,data[k][i]])));}
function payload(address,type,proof,kind){const p={Email:email(address),Type_Utilisateur:type,Actif:true};if(kind!==undefined){const g=GRANTS[kind];if(!g||g.type!==type||!id(proof))throw Error('Preuve d’habilitation invalide.');Object.assign(p,{Origine_Delegation:kind,Preuve_Delegation:proof});}else if(!['Professionnel','Externe'].includes(type))throw Error('Type invalide.');return p;}
async function ensureOwner(api,address,type='Professionnel'){
 const p=payload(address,type);const read=async()=>rows(await api.fetchTable(TABLE)).filter(r=>typeof r.Email==='string'&&r.Email.trim().toLowerCase()===address);
 let matches=await read();if(!matches.length){await api.applyUserActions([['AddRecord',TABLE,null,p]]);matches=await read();}
 if(matches.length!==1||matches[0].Email!==address||matches[0].Type_Utilisateur!==type||matches[0].Actif!==true||matches[0].Identite_Valide_ACL!==true)throw Error('Identité existante désactivée, ambiguë ou de type incompatible. Aucune réactivation automatique.');
 return true;
}
async function ensureForGrant(api,kind,proof,address,{owner=false}={}){
 const g=GRANTS[kind];if(!g)throw Error('Origine d’inscription inconnue.');const p=payload(address,g.type,proof,kind);
 const read=async()=>{const matches=rows(await api.fetchTable(g.table)).filter(r=>r.id===proof&&r[g.email]===address);if(matches.length!==1||![true,false].includes(matches[0].Identite_Cible_Valide_ACL))throw Error('Habilitation ou contrôle d’identité non vérifiable. Actualisez.');return matches[0];};
 let h=await read();if(h.Identite_Cible_Valide_ACL===true)return true;
 if(owner){await ensureOwner(api,address,g.type);}else{
  try{await api.applyUserActions([['AddRecord',TABLE,null,p]]);}catch(e){
   // Re-read only the specific grant, never the identity directory. A concurrent valid registration is harmless.
   h=await read();if(h.Identite_Cible_Valide_ACL!==true)throw Error('Inscription automatique non confirmée. Identité inactive, type incompatible, preuve refusée ou écriture indisponible. Ne pas créer de doublon ; vérifier le compte ou réessayer depuis cette habilitation.');return true;
  }
 }
 if((await read()).Identite_Cible_Valide_ACL!==true)throw Error('Inscription non confirmée. Actualisez avant de réessayer.');return true;
}
return {TABLE,GRANTS,payload,ensureOwner,ensureForGrant};});
