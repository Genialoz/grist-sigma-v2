/* SIGMA R12.45.96 TEST — réponses append-only ; aucune persistance navigateur. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.SigmaReponsesExperts=v;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
 const table='SIGMA_V2_EXPERTS_REPONSES_TEST';
 function permitted(C,a,who){return C.id(a?.id)&&C.isEmail(who)&&C.str(a.Texte).trim()!==''&&C.emails(a.Repondants_ACL).includes(who);}
 function build(C,a,who,text,confirmed){const v=C.str(text).trim();if(!permitted(C,a,who)||!v||v.length>30000)throw Error('Réponse incomplète ou droit non confirmé.');if(!C.ok(a.Anonymat_Leve_ACL)&&confirmed!==true)throw Error('Confirmez que votre réponse ne contient aucun élément nominatif.');return ['AddRecord',table,null,{Avis:a.id,Texte:v,Non_Nominatif_Confirme:!C.ok(a.Anonymat_Leve_ACL)}];}
 function visible(C,rs,id){return (rs||[]).filter(r=>C.id(r.id)&&r.Avis===id&&C.str(r.Texte).trim()!=='').sort((a,b)=>(Number(a.Date_Creation)||0)-(Number(b.Date_Creation)||0)||a.id-b.id);}
 function create(C){let actor='',drafts=new Map(),busy=false,notice=new Map();
  function sync(who,opinions){if(who!==actor){actor=who;drafts.clear();notice.clear();}const allow=new Set((opinions||[]).filter(a=>permitted(C,a,who)).map(a=>a.id));for(const id of drafts.keys())if(!allow.has(id))drafts.delete(id);for(const id of notice.keys())if(!allow.has(id))notice.delete(id);}
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
  function render(host,a,rs,opts){if(!C.str(a.Texte).trim()||!opts.read)return;const section=el('section',undefined,'sigma-reply-thread');const entries=visible(C,rs,a.id);section.append(el('h5',rs===null?'Réponses — indisponibles':'Réponses ('+entries.length+')'));
   if(rs===null){section.append(el('p','Lecture des réponses indisponible ou refusée. Actualisez.','hint'));host.append(section);return;}
   for(const r of entries){const item=el('article',undefined,'sigma-reply-item');item.append(el('strong',r.Auteur_Email||'Auteur'),el('p',C.timeLabel(r.Date_Creation),'hint'),el('p',r.Texte,'sigma-reply-text'));section.append(item);}
   if(!entries.length)section.append(el('p','Aucune réponse transmise.','hint'));
   if(opts.write&&opts.actor===actor&&permitted(C,a,actor)){
    const compose=el('details',undefined,'sigma-reply-compose');compose.append(el('summary','Répondre à cet avis'));compose.open=Boolean(drafts.get(a.id)?.text||notice.get(a.id));const form=el('form',undefined,'sigma-reply-form');form.autocomplete='off';const label=el('label','Votre réponse');const input=el('textarea');input.rows=3;input.maxLength=30000;input.required=true;input.placeholder='Votre réponse à cet avis…';const prior=drafts.get(a.id)||{text:'',confirmed:false};input.value=prior.text;label.append(input);form.append(label);let check=null;
    if(!C.ok(a.Anonymat_Leve_ACL)){const l=el('label',undefined,'sigma-reply-check');check=el('input');check.type='checkbox';check.required=true;check.checked=prior.confirmed;l.append(check,el('span','Je confirme que ma réponse ne contient aucun élément permettant d’identifier une personne.'));form.append(l);}
    const update=()=>drafts.set(a.id,{text:input.value,confirmed:check?.checked===true});input.addEventListener('input',update);check?.addEventListener('change',update);
    const submit=el('button','Transmettre la réponse','btn btn-primary primary');submit.type='submit';submit.disabled=busy;const status=el('p',notice.get(a.id)||'Réponse visible par les professionnels autorisés et l’expert destinataire actif. Accès Grist Editor requis.','hint');status.setAttribute('role','status');form.append(submit,status);compose.append(form);section.append(compose);
    form.addEventListener('submit',async e=>{e.preventDefault();if(busy||!opts.active())return;const expected=actor;const text=input.value,confirmed=check?.checked===true;busy=true;submit.disabled=true;input.disabled=true;if(check)check.disabled=true;let saved=false;let msg='';
     try{const api=opts.api;const me=C.actor(C.rows(await api.fetchTable(C.T.identities)));if(!me?.historic||!me.professional||me.email!==expected||actor!==expected||!opts.active())throw Error('Identité non confirmée.');const fresh=C.rows(await api.fetchTable(C.T.opinions)).find(r=>r.id===a.id&&r.Dossier_Id===a.Dossier_Id);if(actor!==expected||!opts.active())throw Error('Contexte modifié.');const action=build(C,fresh,expected,text,confirmed);await api.applyUserActions([action]);saved=true;drafts.delete(a.id);msg='Réponse transmise.';}
     catch{msg='Réponse refusée ou non confirmée. Actualisez avant de réessayer.';}
     finally{busy=false;if(actor===expected){notice.set(a.id,msg);if(saved){input.value='';if(check)check.checked=false;}status.textContent=msg;}submit.disabled=false;input.disabled=false;if(check)check.disabled=false;try{await opts.refresh();}catch{if(saved&&actor===expected){notice.set(a.id,'Réponse enregistrée ; actualisation non confirmée.');status.textContent=notice.get(a.id);}}}
    });
   }host.append(section);
  }
  return Object.freeze({sync,render,busy:()=>busy});
 }
 return Object.freeze({table,permitted,build,visible,create});
});
