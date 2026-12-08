/* SIGMA R12.45.18 TEST — contrôle de fraîcheur avant communication d'un lien de laboratoire.
 * Ne remplace pas les ACL ni une validation serveur du transport externe. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaInvitationLink=api;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
function confirm({snapshot,fresh,value,key,dateKey,today,validLink,allowDrift=false}){
 const denied=()=>{throw Error('Lien non confirmé. Actualisez le panneau avant de communiquer.');};
 if(!snapshot||!fresh||fresh.Actif!==true||!Number.isSafeInteger(fresh.id)||fresh.id<=0||snapshot.id!==fresh.id||fresh.Email_Confirme!==snapshot.Email_Confirme||fresh.Profil!==snapshot.Profil||fresh.Version_Cible!==snapshot.Version_Cible||fresh.Consultation_Id!==snapshot.Consultation_Id||fresh.Transmission_Id!==snapshot.Transmission_Id||fresh.Cycle_Suite!==snapshot.Cycle_Suite||fresh.Suivre_Rapport_AT!==snapshot.Suivre_Rapport_AT||fresh.Precedent_AT_Id!==snapshot.Precedent_AT_Id||fresh.Jeton!==snapshot.Jeton||key(fresh)!==key(snapshot))denied();
 const token=key(fresh);if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))denied();
 const end=dateKey(fresh.Date_Expiration),date=new Date(end+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(end)||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==end||end!==dateKey(snapshot.Date_Expiration)||end<today())denied();
 if(fresh.Acces_Valide_ACL!==true&&!(allowDrift&&fresh.Profil==='at'&&fresh.Suivre_Rapport_AT===true&&fresh.Lecture_AT_Courante_ACL===true))denied();
 if(validLink(fresh.Lien,key(fresh))!==value)denied();return value;
}
function mount(host,{label,value,verify}){
 const doc=host.ownerDocument,el=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e;};
 const row=el('div');row.className='sigma-invite-copy';const l=el('label',label),input=el('input');input.readOnly=true;input.autocomplete='off';input.hidden=true;l.append(input);row.append(l);
 const button=el('button','Vérifier et copier');button.type='button';button.className='btn btn-light';const status=el('p');status.className='hint';status.setAttribute('role','status');row.append(button,status);host.append(row);
 let timer=null;const onVisibility=()=>{if(doc.visibilityState==='hidden')clear();};function clear(){if(timer!==null)clearTimeout(timer);timer=null;doc.removeEventListener('visibilitychange',onVisibility);input.value='';input.hidden=true;}
 // Effacer la copie manuelle de secours à la sortie du champ et après un court délai.
 input.addEventListener('blur',clear);
 button.addEventListener('click',async()=>{
  if(button.disabled||!row.isConnected)return;button.disabled=true;clear();status.textContent='Vérification de l’invitation…';
  try{const fresh=await verify();if(!row.isConnected||doc.visibilityState==='hidden')return;if(fresh!==value)throw Error('Lien modifié.');
   try{await doc.defaultView.navigator.clipboard.writeText(fresh);if(row.isConnected)status.textContent='Lien copié après vérification. Réservé à la recette autorisée.';}
   catch{if(!row.isConnected||doc.visibilityState==='hidden')return;input.hidden=false;input.value=fresh;input.focus();input.select();status.textContent='Copie automatique indisponible : Ctrl+C. Le champ est effacé à la sortie ou après 30 secondes.';doc.addEventListener('visibilitychange',onVisibility);timer=setTimeout(clear,30000);}
  }catch{clear();if(row.isConnected)status.textContent='Lien non confirmé. Actualisez le panneau avant de communiquer.';}
  finally{button.disabled=false;}
 });
 return row;
}
return {confirm,mount};});
