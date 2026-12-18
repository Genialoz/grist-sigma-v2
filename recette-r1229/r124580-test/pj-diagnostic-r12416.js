/* SIGMA R12.41.6 — diagnostic fictif, lecture de la table sélectionnée seulement. */
(function(root){'use strict';
function count(v){if(v===null)return 0;if(!Array.isArray(v))return null;const xs=v[0]==='L'?v.slice(1):v[0]==='r'&&v.length===3&&v[1]==='_grist_Attachments'&&Array.isArray(v[2])?v[2]:v;if(!Array.from(xs).every(x=>Number.isSafeInteger(x)&&x>0)||new Set(xs).size!==xs.length)return null;return xs.length;}
function summarize(rs){if(!Array.isArray(rs)||rs.some(r=>!r||!Number.isSafeInteger(r.id)||r.id<=0)||new Set(rs.map(r=>r.id)).size!==rs.length)throw Error('Projection indisponible.');return rs.map(r=>({ref:typeof r.Reference_Depot==='string'?r.Reference_Depot:'Référence non disponible',n:count(r.Fichier)}));}
if(typeof module==='object'&&module.exports){module.exports={count,summarize};return;}
const status=document.getElementById('status'),host=document.getElementById('results');const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
function clear(){host.replaceChildren();status.textContent='Projection indisponible.';}
function render(rs){clear();try{const rows=summarize(rs);status.textContent=rows.length+' dépôt(s) fictif(s) visible(s).';const list=document.createElement('ul');for(const r of rows)list.append(el('li',r.ref+' — '+(r.n===null?'État du fichier indisponible':r.n===0?'À joindre':r.n===1?'Un fichier référencé':'Plusieurs fichiers — à vérifier')));host.append(list);}catch{/* Aucun état conservé. */}}
root.addEventListener('pagehide',clear);root.addEventListener('pageshow',e=>{if(e.persisted)root.location.reload();});
try{root.grist.ready({requiredAccess:'read table'});root.grist.onRecords(render);}catch{clear();}
})(typeof window==='undefined'?globalThis:window);
