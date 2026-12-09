/* SIGMA R12.41.0 TEST : cycles distincts du rapport et projection minimale AT.
   Ce module ne confère aucun droit ; les formules et ACL Grist sont souveraines. */
(function(root,factory){const api=factory(()=>typeof module==='object'&&module.exports?require('./circuit-rapport-core.js'):root.SigmaCircuitRapport);if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaATCycle=api;})(typeof window==='undefined'?globalThis:window,function(model){'use strict';
const pos=n=>Number.isSafeInteger(n)&&n>0;
function cycle(row){if(!row||row.Profil!=='at')return 0;const n=row.Cycle_Suite;return n===0||n===undefined||n===null?1:pos(n)?n:0;}
function next(suites,id){if(!Array.isArray(suites)||!pos(id))throw Error('Historique indisponible.');const list=suites.filter(r=>r.Transmission===id).sort((a,b)=>a.Version-b.Version);if(list.some((s,i)=>s.Version!==i+1))throw Error('Historique des suites incohérent.');return list.length+1;}
function scope(row,expected){return row?.Version_Cible===expected.version&&(row.Profil!=='at'||cycle(row)===expected.cycle);}
function keys(o,allowed){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===allowed.slice().sort().join(',');}
function text(v,n){return typeof v==='string'&&v.length<=n&&!v.includes('\0');}
function history(raw){
 const M=model();if(!M)throw Error('Modèle métier indisponible.');
 if(typeof raw!=='string'||!raw||new TextEncoder().encode(raw).length>1000000)throw Error('Historique officiel indisponible.');
 const h=JSON.parse(raw);if(!keys(h,['suites','corrections'])||!Array.isArray(h.suites)||!Array.isArray(h.corrections)||h.suites.length>250||h.corrections.length>250)throw Error('Historique officiel incohérent.');
 const suites=h.suites.map((s,i)=>{
  if(!keys(s,['Version','Types','Etat','Date_Suites','Mesures_JSON','Precision_Autre','Information_Victime','Precision_Information','Observations','Origine'])||s.Version!==i+1||!Array.isArray(s.Types)||!s.Types.length||new Set(s.Types).size!==s.Types.length||s.Types.some(x=>!M.TYPES.includes(x))||!M.STATUS.includes(s.Etat)||!['AT','Interne','Dépôt AT externe repris par RC'].includes(s.Origine)||!text(s.Mesures_JSON,12000)||!text(s.Observations,4000)||!text(s.Precision_Autre,500)||!text(s.Precision_Information,500)||!['','Oui','Non'].includes(s.Information_Victime))throw Error('Version de suivi incohérente.');
  const d=Date.parse(s.Date_Suites+'T00:00:00Z');if(typeof s.Date_Suites!=='string'||!Number.isFinite(d)||new Date(d).toISOString().slice(0,10)!==s.Date_Suites)throw Error('Date de suivi incohérente.');
  const result={...s,Date_Suites:d/1000};M.readMesures(result);return result;
 });
 const seen=new Set(),corrections=h.corrections.map(q=>{if(!keys(q,['Version_Suite','Etat_Demande','Motif'])||!pos(q.Version_Suite)||q.Version_Suite>suites.length||seen.has(q.Version_Suite)||!['À rectifier','Nouvelle version enregistrée'].includes(q.Etat_Demande)||!text(q.Motif,2000)||!q.Motif.trim()||(q.Etat_Demande==='À rectifier')!==(q.Version_Suite===suites.length))throw Error('Demande de rectification incohérente.');seen.add(q.Version_Suite);return q;});
 return {suites,corrections};
}
function append(host,h,UI){const el=(tag,s)=>{const e=host.ownerDocument.createElement(tag);if(s!==undefined)e.textContent=s;return e;};if(!h.suites.length)host.append(el('p','Aucun suivi officiel enregistré.'));for(const s of h.suites.slice().reverse()){const d=el('details');d.append(el('summary','Version '+s.Version+' · '+s.Etat+' · '+UI.date(s.Date_Suites)+' · '+(s.Origine==='AT'?'Autorité':s.Origine==='Interne'?'Rectification interne':'Dépôt externe repris par RC')));UI.appendDetails(d,s);host.append(d);}for(const q of h.corrections.slice().reverse()){const d=el('details');d.open=q.Etat_Demande==='À rectifier';d.append(el('summary','Demande sur la suite V'+q.Version_Suite+' · '+q.Etat_Demande),el('p',q.Motif));host.append(d);}}
return Object.freeze({cycle,next,scope,history,append});});
