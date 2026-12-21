/* SIGMA R12.45.91 TEST — avis métier, lecture ACL, accusés visuels en mémoire de session uniquement. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.SigmaAvisExperts=v;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
 function create(C){
  let actor='', seen=new Set(), rows=null, seq=0, pending=false;
  function invalidate(){seq++;pending=false;rows=null;}
  function setActor(value){if(value!==actor){actor=value;seen=new Set();invalidate();}}
  function select(input,who,dossiers){const ids=new Set((dossiers||[]).map(d=>d.id));return input.filter(r=>C.id(r.id)&&C.id(r.Dossier_Id)&&ids.has(r.Dossier_Id)&&C.emails(r.Gestionnaires_ACL).includes(who)).sort((a,b)=>(Number(b.Date_Creation)||0)-(Number(a.Date_Creation)||0)||b.id-a.id);}
  async function refresh(api,context){const start=context();const who=start.actor||'';setActor(who);if(!C.isEmail(who)||!Array.isArray(start.dossiers)){invalidate();return;}if(pending)return;pending=true;const ticket=++seq;
   try{const identity=C.actor(C.rows(await api.fetchTable(C.T.identities)));if(ticket!==seq)return;if(!identity?.historic||!identity.professional||identity.email!==who)throw Error('Identité indisponible');const raw=C.rows(await api.fetchTable(C.T.opinions));const now=context();if(ticket!==seq)return;if(now.actor!==who||!Array.isArray(now.dossiers)){setActor(now.actor||'');invalidate();return;}rows=select(raw,who,now.dossiers);}
   catch{if(ticket===seq)rows=null;}finally{if(ticket===seq)pending=false;}
  }
  function forDossier(id){return rows===null?null:rows.filter(r=>r.Dossier_Id===id);}
  function unread(r){return !seen.has(r.id);}
  function count(id){const r=forDossier(id);return r===null?null:r.filter(unread).length;}
  function mark(id){if(rows?.some(r=>r.id===id))seen.add(id);}
  function markAll(id){for(const r of forDossier(id)||[])seen.add(r.id);}
  function groups(){if(rows===null)return null;const m=new Map();for(const r of rows.filter(unread)){const g=m.get(r.Dossier_Id)||{id:r.Dossier_Id,count:0,latest:r.Date_Creation};g.count++;m.set(r.Dossier_Id,g);}return [...m.values()];}
  return Object.freeze({invalidate,refresh,forDossier,count,unread,mark,markAll,groups,available:()=>rows!==null});
 }
 return Object.freeze({create});
});
