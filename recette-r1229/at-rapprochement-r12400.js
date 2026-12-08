/* SIGMA R12.40.0 TEST — rapprochement des suites AT ; aucune écriture ni autorisation. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./circuit-rapport-core.js'):()=>root.SigmaCircuitRapport);if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaATRapprochement=api;})(typeof window==='undefined'?globalThis:window,function(core){'use strict';
const model=()=>typeof core==='function'?core():core;
const pos=n=>Number.isSafeInteger(n)&&n>0;
function deposit(record,expected){
 if(!record||!expected||!pos(record.id)||record.Profil!=='at'||record.Reponse_Valide_ACL!==true||record.Transmission_Id!==expected.id||record.Version_Cible!==expected.version||record.Email_Confirme!==expected.email||typeof record.Reponse_JSON!=='string')throw Error('Dépôt structuré non disponible ou non rapproché.');
 const value=JSON.parse(record.Reponse_JSON);if(!value||Array.isArray(value)||Object.keys(value).sort().join(',')!=='Information_Victime,Mesures,Observations,Precision_Autre,Precision_Information')throw Error('Format de dépôt non reconnu.');
 return model().suiviPayload(value);
}
function compare(record,expected,last){
 const data=deposit(record,expected), M=model(), incoming=M.readMesures(data);
 if(last===undefined)return {kind:'unavailable',data,incoming,changes:[],fields:[]};
 if(last===null)return {kind:'first',data,incoming,changes:[],fields:[]};
 if(last.Transmission!==expected.id||!pos(last.Version))throw Error('Dernière suite officielle non rapprochée.');
 const previous=M.readMesures(last);
 if(!previous)return {kind:'legacy',data,incoming,version:last.Version,changes:[],fields:[]};
 const a=new Map(previous.map(m=>[m.Type,m])),b=new Map(incoming.map(m=>[m.Type,m]));
 const changes=M.TYPES.filter(k=>a.has(k)||b.has(k)).map(type=>{const before=a.get(type)||null,after=b.get(type)||null;return {type,before,after,kind:!before?'added':!after?'absent':JSON.stringify(before)===JSON.stringify(after)?'same':'changed'};});
 const fields=[['Precision_Autre','Précision « Autre »'],['Information_Victime','Information du personnel victime'],['Precision_Information','Précision de l’information'],['Observations','Observations générales']].map(([key,label])=>({label,before:last[key]||'',after:data[key]||''}));
 return {kind:'compare',data,incoming,version:last.Version,changes,fields};
}
function render(host,result){
 const el=(tag,txt,cls)=>{const e=host.ownerDocument.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
 const box=el('section',undefined,'sigma-at-compare');box.append(el('h5','Rapprochement structuré des suites AT'));
 const measure=m=>m?[m.Etat,m.Date,m.Observations].filter(Boolean).join(' · '):'Non mentionnée';
 if(result.kind==='compare'){
 box.append(el('p','Comparaison au dernier suivi officiel V'+result.version+' — ne vaut pas validation du dépôt.','hint'));
 const labels={added:'Nouvelle mesure proposée',absent:'Non mentionnée dans le dépôt',same:'Identique',changed:'Différence à vérifier'};
 for(const c of result.changes){const item=el('div',undefined,'sigma-at-compare-row');item.append(el('strong',c.type+' — '+labels[c.kind]),el('p','Suivi officiel : '+measure(c.before)),el('p','Dépôt externe : '+measure(c.after)));box.append(item);}
 for(const f of result.fields){const item=el('div',undefined,'sigma-at-compare-row');item.append(el('strong',f.label+' — '+(f.before===f.after?'Identique':'Différence à vérifier')),el('p','Suivi officiel : '+(f.before||'Non renseigné')),el('p','Dépôt externe : '+(f.after||'Non renseigné')));box.append(item);}
 }else{
 const messages={first:'Aucun suivi officiel enregistré. Le dépôt seul ne crée pas une première suite officielle.',legacy:'Suivi officiel ancien : détail par mesure indisponible. Aucun détail antérieur n’est reconstruit.',unavailable:'Historique officiel non disponible pour ce rapprochement.'};
 box.append(el('p',messages[result.kind],'hint'));for(const m of result.incoming)box.append(el('p',m.Type+' : '+measure(m)));
 }
 box.append(el('p','Une mesure non mentionnée n’est pas une suppression. L’origine du dépôt reste distincte de toute rectification officielle.','hint'));if(result.changes.some(c=>c.kind==='absent'))box.append(el('p','Préremplissage non proposé : une mesure officielle manque dans le dépôt. Rapprochez les valeurs manuellement.','hint'));host.append(box);return box;
}
return Object.freeze({deposit,compare,render});});
