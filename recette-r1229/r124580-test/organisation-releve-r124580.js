/* R12.45.80 TEST — relevé figé manuel, aucun accès supplémentaire ni écriture. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaOrganisationReleve=api;})(globalThis,function(){'use strict';
 const columns=['Version','Capture_UTC','Donnees_chargees_UTC','Exercice','Date_reference','Nature','Cellule_id','Cellule','Etat_actuel','Effectif_actuel_RC_EC_experts','Formations_declarees_actuelles','Conventions_courantes','Renouvellements_courants','Effectif_exercice_actuel_uniquement','Periodes_membres_indeterminees','Formations_exercice_actuel','Formations_indeterminees','Conventions_date','Periodes_conventions_indeterminees','Fiches_visibles','Etat_completude','Reperes_ok','Reperes_manquants','Reperes_a_verifier','Reperes_non_evalues'];
 const num=v=>Number.isSafeInteger(v)&&v>=0?v:null;
 const txt=v=>typeof v==='string'?v:null;
 function build(rows,year,now,loadedAt){
  if(!Array.isArray(rows)||!rows.length||rows.length>100000||!Number.isInteger(year)||year<1900||year>2100||!(now instanceof Date)||!Number.isFinite(now.getTime())||year>now.getUTCFullYear()||!(loadedAt instanceof Date)||!Number.isFinite(loadedAt.getTime())||loadedAt>now)throw Error('Données ou exercice indisponibles.');
  if(rows.some(r=>!r||!Number.isSafeInteger(r.id)||r.id<=0)||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Identifiants de cellules invalides ou dupliqués.');
  const capture=now.toISOString(),date=year===now.getUTCFullYear()?capture.slice(0,10):`${year}-12-31`;
  const data=rows.map(r=>{const a=r.at,c=r.contracts,q=r.quality?.counts;return ['R12.45.80 TEST',capture,loadedAt.toISOString(),year,date,'Composition actuelle : agregats proteges RC EC experts, non reconstituee pour exercices passes',r.id,txt(r.name),txt(r.active),num(r.members),num(r.trained),num(r.conventions),num(r.renewals),num(a?.count),num(a?.unknown),num(a?.training),num(a?.unverified),num(c?.count),num(c?.unknown),num(r.ficheCount),txt(r.state),num(q?.ok),num(q?.missing),num(q?.review),num(q?.unknown)];});
  return {columns:[...columns],rows:data,filename:`SIGMA_RELEVE_TEST_${year}_${capture.replace(/[:.]/g,'-')}.csv`};
 }
 // Préserver les zéros ; neutraliser les textes pouvant être interprétés comme des formules.
 function field(v){if(v===null||v===undefined)return '"ND"';let s=String(v);if(typeof v==='string'&&(/^[\s\uFEFF]*[=+@-]/u.test(s)||/^[\t\r\n]/u.test(s)))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
 function csv(report){const rows=report.rows.map(row=>row.map((v,i)=>{const k=report.columns[i];return k==='Capture_UTC'||k==='Donnees_chargees_UTC'?'UTC:'+v:k==='Date_reference'?'DATE:'+v:v;}));return '\uFEFF'+[report.columns,...rows].map(row=>row.map(field).join(';')).join('\r\n')+'\r\n';}
 function download(report){const url=URL.createObjectURL(new Blob([csv(report)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=report.filename;try{document.body.append(a);a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}}
 return {build,csv,download};
});
