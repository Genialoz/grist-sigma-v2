/* SIGMA R12.45.80 TEST — rapprochement des fiches de composition, sans octroi de droits. */
(function(root,factory){const x=factory();if(typeof module==='object'&&module.exports)module.exports=x;else root.SigmaComposition=x;})(globalThis,function(){'use strict';
const email=v=>String(v||'').trim().toLowerCase();
function profile(rows,cell,mail,day){if(!Array.isArray(rows)||!email(mail)||!Number.isSafeInteger(Number(cell))||Number(cell)<=0||!Number.isFinite(day))return {state:'unavailable',row:null};const matches=rows.filter(r=>Number(r.Cellule)===Number(cell)&&email(r.Email_Professionnel)===email(mail)&&(!r.Date_Entree||Number(r.Date_Entree)<=day)&&(!r.Date_Sortie||Number(r.Date_Sortie)>=day));return matches.length>1?{state:'conflict',row:null}:matches.length===1?{state:'existing',row:matches[0]}:{state:'missing',row:null};}
function groups(cell,year){try{const x=JSON.parse(cell.Pilotage_Detail_JSON);const y=x.years[String(year)];return y?.compositionMethod==='habilitations-actives-v1'?y.groups:null;}catch{return null;}}
function value(g,k,label){const d=g?.[k];return d&&typeof d==='object'&&Number.isSafeInteger(d[label])&&d[label]>=0?d[label]:null;}
return Object.freeze({email,profile,groups,value});});
