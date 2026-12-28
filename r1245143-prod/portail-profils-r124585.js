/* SIGMA R12.45.85 TEST — navigation seulement, ACL Grist souveraines. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.SigmaPortailProfils=v;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
function roles({identity,actor,central=false,owner=false,manager=false}={}){
 const denied={at:false,expert:false};
 if(central||owner||typeof actor!=='string'||actor!==actor.trim().toLowerCase()||!/^\S+@\S+\.\S+$/.test(actor)||['anon@getgrist.com','everyone@getgrist.com'].includes(actor)||!Array.isArray(identity))return denied;
 const own=identity.filter(r=>r?.Email===actor&&r.Type_Utilisateur==='Professionnel'&&r.Identite_Valide_ACL===true);
 if(own.length!==1)return denied;
 const a=own[0];return {at:a.AT_Acces_Actif_ACL===true&&a.Natif_Acces_Actif_ACL===true,expert:a.Expert_Acces_Actif_ACL===true||(manager===true&&a.Natif_Acces_Actif_ACL===true)};
}
return Object.freeze({roles});});
