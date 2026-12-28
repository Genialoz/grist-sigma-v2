/* SIGMA R12.45.26 TEST — déclaration de présence professionnelle, distincte des droits. */
(function(root,factory){'use strict';const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.SigmaParticipantsEntretien=m;})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
 const FIELD='Participants_Professionnels_JSON',LABEL='Participants professionnels déclarés',MAX=50;
 const has=(r,k)=>r!=null&&Object.prototype.hasOwnProperty.call(r,k);
 const email=x=>typeof x==='string'&&x.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
 function normalize(list){if(!Array.isArray(list)||list.length>MAX||list.some(x=>!email(x))||new Set(list).size!==list.length)throw Error('Liste de participants invalide ou trop longue.');return [...list].sort();}
 function readValue(value){if(value===null||value==='')return [];if(typeof value!=='string')throw Error('Participants indisponibles.');return normalize(JSON.parse(value));}
 function read(r){if(!has(r,FIELD))throw Error('Participants indisponibles.');return readValue(r[FIELD]);}
 function candidates(d){if(!d||d.EC_Habilite_ACL!==true||!email(d.EC_Email)||!has(d,'Partages_Lecture_Effective_ACL'))throw Error('Liste des professionnels du dossier indisponible.');let shares=d.Partages_Lecture_Effective_ACL;if(shares===null)shares=[];if(!Array.isArray(shares))throw Error('Liste des professionnels du dossier indisponible.');if(shares[0]==='L')shares=shares.slice(1);if(shares.some(x=>!email(x)))throw Error('Liste des professionnels du dossier indisponible.');return normalize([...new Set([d.EC_Email,...shares])]);}
 function plan(r,d,selection){const prior=read(r),next=normalize(selection);if(JSON.stringify(prior)===JSON.stringify(next))return {};const allowed=new Set([...prior,...candidates(d)]);if(next.some(x=>!allowed.has(x)))throw Error('Un participant ajouté ne figure plus parmi les professionnels accessibles du dossier. Actualisez avant de reprendre.');return {[FIELD]:next.length?JSON.stringify(next):''};}
 function display(value){try{return readValue(value).join(' · ')||'Non renseignés';}catch{return 'Indisponibles';}}
 function preview(r){return [LABEL,has(r,FIELD)?display(r[FIELD]):'Indisponibles'];}
 function mount(root,r,d){root.replaceChildren();delete root.dataset.ready;const hint=document.createElement('p');hint.className='hint';root.append(hint);let prior,allowed;try{prior=read(r);allowed=candidates(d);}catch{hint.textContent='Sélection indisponible. Les autres informations de l’entretien restent modifiables selon vos droits.';return;}
  hint.textContent='Cochez les professionnels réellement présents. Le référent et l’auteur ne sont jamais présélectionnés. Cette déclaration ne confère aucun accès au dossier.';
  for(const person of [...new Set([...allowed,...prior])].sort()){const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');label.className='check-option';input.type='checkbox';input.value=person;input.checked=prior.includes(person);text.textContent=person+(allowed.includes(person)?'':' — présence historique, accès actuel non confirmé');label.append(input,text);root.append(label);}
  root.dataset.ready='true';
 }
 function selection(root){if(root.dataset.ready!=='true')return null;return normalize([...root.querySelectorAll('input[type="checkbox"]:checked')].map(e=>e.value));}
 function clear(root){root.replaceChildren();delete root.dataset.ready;}
 return {FIELD,LABEL,read,candidates,plan,display,preview,mount,selection,clear};
});
