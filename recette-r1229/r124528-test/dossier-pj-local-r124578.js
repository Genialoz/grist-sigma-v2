/* SIGMA R12.45.78 — coordination locale, aucune autorisation conférée. */
(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.SigmaPJLocal=m;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
 const TYPE='SIGMA_PJ_LOCAL_124578';const validId=x=>Number.isSafeInteger(x)&&x>0;
 function siblings(w){try{if(w.parent===w)return [];const frames=w.parent.frames;const result=[];for(let i=0;i<frames.length;i++){const f=frames[i];if(f&&f!==w)result.push(f);}return result;}catch{return [];}}
 function send(w,action,dossier=null,id=null){if(!['select','clear'].includes(action)||action==='select'&&(!validId(dossier)||!validId(id)))return 0;let sent=0;const origin=w.location?.origin;if(!origin||origin==='null')return 0;for(const f of siblings(w)){try{f.postMessage({type:TYPE,action,dossier,id},origin);sent++;}catch{}}return sent;}
 function accept(w,e){const m=e?.data;const origin=w.location?.origin;if(!origin||origin==='null'||e.origin!==origin||!siblings(w).includes(e.source)||m?.type!==TYPE)return null;if(m.action==='clear')return {action:'clear'};if(m.action==='select'&&validId(m.dossier)&&validId(m.id))return {action:'select',dossier:m.dossier,id:m.id};return null;}
 return {send,accept};});
