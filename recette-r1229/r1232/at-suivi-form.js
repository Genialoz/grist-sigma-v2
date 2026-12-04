/* SIGMA R12.32.0 — formulaire commun AT et rectification EC/RC. Aucun droit accordé ici. */
(function(root){'use strict';const M=root.SigmaCircuitRapport;
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const field=(name,control)=>{const l=el('label',name);l.append(control);return l;};
const text=(tag,max,value='')=>{const e=el(tag);e.maxLength=max;e.value=value||'';if(tag==='textarea')e.rows=3;return e;};
function select(values,value){const e=el('select');e.append(new Option('— Choisir —',''));for(const v of values)e.append(new Option(v,v));e.value=value||'';return e;}
function appendHistory(target,s){const rows=M.readMesures(s);if(!rows){target.append(el('p','Version ancienne : état et date communs, détail par mesure non renseigné.','hint'));return;}for(const m of rows)target.append(el('p',m.Type+' · '+m.Etat+' · '+m.Date+(m.Observations?' — '+m.Observations:''),'sigma-at-history-measure'));}
function mount(form,last,{label='Enregistrer le suivi',onSave}){
 const container=el('div',undefined,'sigma-at-suivi');const previous=last?M.readMesures(last):null;
 if(last&&!previous)container.append(el('p','Suivi antérieur : '+last.Etat+' ; date commune '+(last.Date_Suites?new Date(last.Date_Suites*1000).toISOString().slice(0,10):'non renseignée')+'. Renseignez explicitement l’état et la date de chaque mesure. Les anciennes données restent dans l’historique.','sigma-at-note'));
 container.append(el('h3','1. Mesures et suites données'),el('p','Sélectionnez les mesures concernées. Pour chacune, précisez son état et la date des suites connues. Une nouvelle version conserve l’instantané précédent.','hint'));
 const cards=el('div',undefined,'sigma-at-measures'),controls=[];
 for(const Type of M.TYPES){const old=previous?.find(m=>m.Type===Type);const box=el('fieldset',undefined,'sigma-at-measure'),legend=el('legend'),check=el('input');check.type='checkbox';check.checked=!!old||!!(last?.Types||[]).includes(Type);const checkLabel=el('label');checkLabel.append(check,document.createTextNode(' '+Type));legend.append(checkLabel);box.append(legend);
  const body=el('div',undefined,'sigma-at-measure-body'),grid=el('div',undefined,'sigma-at-fields');const state=select(M.STATUS,old?.Etat),date=el('input');date.type='date';date.min='1900-01-01';date.value=old?.Date||'';const obs=text('textarea',1000,old?.Observations);grid.append(field('État de la mesure *',state),field('Date des suites connues *',date));body.append(grid,field('Observations sur cette mesure',obs));const other=Type==='Autre'?text('input',500,last?.Precision_Autre):null;if(other)body.append(field('Préciser « Autre » *',other));box.append(body);cards.append(box);
  function sync(){body.hidden=!check.checked;for(const e of [state,date,obs,other].filter(Boolean))e.disabled=!check.checked;state.required=date.required=check.checked;if(other)other.required=check.checked;}
  check.addEventListener('change',sync);sync();controls.push({Type,check,state,date,obs,other});
 }
 const info=select(['Oui','Non'],last?.Information_Victime),precision=text('input',500,last?.Precision_Information),precisionField=field('Préciser l’information *',precision);function syncInfo(){precisionField.hidden=info.value!=='Oui';precision.disabled=info.value!=='Oui';precision.required=info.value==='Oui';}info.addEventListener('change',syncInfo);syncInfo();const obs=text('textarea',4000,last?.Observations);
 const feedback=el('p',undefined,'sigma-at-feedback');feedback.setAttribute('role','status');const save=el('button',label,'sigma-at-save');save.type='submit';
 container.append(cards,el('h3','2. Information du personnel victime'),field('Le personnel victime a-t-il été informé des mesures prises ?',info),precisionField,el('h3','3. Observations générales'),field('Informations complémentaires',obs),feedback,save);form.append(container);
 form.addEventListener('submit',e=>{e.preventDefault();try{const input={Mesures:controls.filter(c=>c.check.checked).map(c=>({Type:c.Type,Etat:c.state.value,Date:c.date.value,Observations:c.obs.value})),Precision_Autre:controls.find(c=>c.other&&c.check.checked)?.other.value||'',Information_Victime:info.value,Precision_Information:info.value==='Oui'?precision.value:'',Observations:obs.value};M.suiviPayload(input);feedback.textContent='';onSave(input);}catch(err){feedback.textContent=err.message;}});return {save};
}
root.SigmaATSuiviForm=Object.freeze({mount,appendHistory});})(window);
