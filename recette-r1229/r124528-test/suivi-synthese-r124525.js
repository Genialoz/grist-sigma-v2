/* SIGMA R12.45.25 TEST — synthèse locale du suivi. Aucun accès aux tables ni écriture. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaSuiviSynthese=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const DECL=['Information écrite des suites','Bilan de suivi','Suspension du suivi déclarée'];
const NATURES=['Orientation','Réorientation hors champ','Aide',...DECL];
const HORIZONS=['all','past','today','future','none','unknown'];
function dateKey(v){if(typeof v!=='number'||!Number.isFinite(v)||v<=0)return null;const d=new Date(v*1000);if(!Number.isFinite(d.getTime()))return null;const k=d.toISOString().slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(k)?k:null;}
function validToday(k){if(typeof k!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(k))return false;const d=new Date(k+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===k;}
function horizon(r,today){if(!validToday(today))throw Error('Date de référence invalide.');if(DECL.includes(r.Nature))return 'na';const v=r.Date_Suivi;if(v===null||v===''||v===0)return 'none';const key=dateKey(v);if(!key)return 'unknown';return key<today?'past':key===today?'today':'future';}
function summarize(groups,today){if(!Array.isArray(groups)||!validToday(today))throw Error('Synthèse indisponible.');const counts=Object.fromEntries(NATURES.map(n=>[n,0])),due={past:0,today:0,future:0,none:0,unknown:0},latest=Object.fromEntries(DECL.map(n=>[n,{date:null,items:[],unknown:0}]));const seen=new Set();for(const g of groups){const r=g?.current;if(!r||!Number.isSafeInteger(g.root)||g.root<=0||seen.has(g.root)||!NATURES.includes(r.Nature))throw Error('Synthèse du suivi incohérente.');seen.add(g.root);counts[r.Nature]++;const h=horizon(r,today);if(h!=='na')due[h]++;if(DECL.includes(r.Nature)){const l=latest[r.Nature],date=dateKey(r.Date_Orientation);if(!date){l.unknown++;continue;}const item={root:g.root,label:r.Nature===DECL[0]?r.Support_Information_Suites:r.Nature===DECL[1]?r.Etat_Bilan:'Suspension déclarée'};if(l.date===null||date>l.date){l.date=date;l.items=[item];}else if(date===l.date)l.items.push(item);}}
return {total:groups.length,counts,due,latest};}
function filter(groups,{nature='all',when='all'}={},today){if(!Array.isArray(groups)||!['all',...NATURES].includes(nature)||!HORIZONS.includes(when)||!validToday(today))throw Error('Filtre de suivi invalide.');return groups.filter(g=>(nature==='all'||g.current.Nature===nature)&&(when==='all'||horizon(g.current,today)===when));}
return Object.freeze({DECL:Object.freeze(DECL),NATURES:Object.freeze(NATURES),dateKey,horizon,summarize,filter});
});
