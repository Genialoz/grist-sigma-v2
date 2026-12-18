/* R12.45.80 TEST — synthèse descriptive des seules lignes déjà lues. */
(function(root,factory){'use strict';
 const api=factory(typeof module==='object'&&module.exports?require('./organisation-qualite-r124548.js'):root.SigmaOrganisationQualite);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaOrganisationSynthese=api;
})(globalThis,function(Q){'use strict';
 const available=Array.isArray, validId=v=>Number.isSafeInteger(v)&&v>0;
 // R12.45.55 TEST. Grist Date values are UTC seconds. No writes or identities.
 function period(rows,year,contract=false,clock=Date.now()){
  if(!Array.isArray(rows)||!Number.isInteger(year)||year<1900||year>2100)return null;
  const cut=Math.min(Date.UTC(year,11,31)/1000,Math.floor(clock/86400000)*86400);
  if(cut<Date.UTC(year,0,1)/1000)return null;
  const date=d=>Number.isSafeInteger(d)&&d%86400===0&&d>=-2208988800&&d<=253402214400;
  let count=0,unknown=0,training=0,unverified=0;
  for(const r of rows){
   const start=contract?r.Date_Effet:r.Date_Entree,end=contract?r.Date_Echeance:r.Date_Sortie;
   if(!date(start)||(end!==null&&(!date(end)||end<start))||
    (contract&&(typeof r.Duree_Indeterminee!=='boolean'||r.Duree_Indeterminee!==(end===null)))){unknown++;continue;}
   if(start>cut||(end!==null&&end<cut))continue;
   count++;
   if(!contract){
    const dates=[r.Date_Formation_Prealable,r.Date_Derniere_Formation];
    if(r.Formation_Recue===true&&dates.some(d=>date(d)&&d<=cut))training++;
    else if(r.Formation_Recue!==false||dates.some(d=>d!==null))unverified++;
   }
  }
  return {count,unknown,training,unverified};
 }
 function periodText(result){
  return !result?'Non évalué':String(result.count)+(result.unknown?' • '+result.unknown+' période(s) à vérifier':'');
 }
 function years(records,current=new Date().getFullYear()){
  const ys=(available(records.fiche)?records.fiche:[]).map(r=>r.Exercice).filter(y=>Number.isInteger(y)&&y>=1900&&y<=current);
  return [...new Set([current,current-1,...ys])].sort((a,b)=>b-a);
 }
 function summarize(records,year,clock=Date.now()){
  if(!available(records.cellules)||records.cellules.some(c=>!c||!validId(c.id))||new Set(records.cellules.map(c=>c.id)).size!==records.cellules.length)return null;
  return records.cellules.map(c=>{
   const related=k=>{const rows=records[k];if(!available(rows)||rows.some(r=>!r||!validId(r.Cellule)||!validId(r.id))||new Set(rows.map(r=>r.id)).size!==rows.length)return null;return rows.filter(r=>r.Cellule===c.id);};
   const members=related('membres'), conventions=related('conventions'), all=related('fiche'), fiches=all===null||all.some(r=>!Number.isInteger(r.Exercice)||r.Exercice<1900||r.Exercice>2100)?null:all.filter(r=>r.Exercice===year);
   const comp=globalThis.SigmaComposition, nowYear=new Date(clock).getUTCFullYear(), nowGroups=comp?.groups(c,nowYear), periodGroups=comp?.groups(c,year), total=g=>comp?.value(g,'composition_total','Personnes distinctes dans la cellule')??null, trained=g=>comp?.value(g,'composition_formation','Formation reçue')??(total(g)===0?0:null), at=total(periodGroups)===null?null:{count:total(periodGroups),training:trained(periodGroups),unknown:null,unverified:null};
   const current=conventions===null||conventions.some(r=>typeof r.Courante!=='boolean')?null:conventions.filter(r=>r.Courante===true);
   const quality=fiches?.length===1?Q.assess(fiches[0]):null;
   const state=fiches===null?'unknown':!fiches.length?'missing':fiches.length>1?'review':quality.counts.review?'review':quality.counts.unknown?'unknown':quality.counts.missing?'missing':'ok';
   return {id:c.id,name:[c.Nom,c.Code].find(v=>typeof v==='string'&&v.trim())||'Cellule #'+c.id,active:c.Archivee===true?'Archivée':c.Archivee!==false?'Non évalué':c.Active===true?'Oui':c.Active===false?'Non':'Non renseigné',
    at,contracts:period(current,year,true,clock),members:total(nowGroups),trained:trained(nowGroups),
    conventions:current?.length??null,renewals:current===null||current.some(r=>typeof r.Renouvellement!=='boolean')?null:current.filter(r=>r.Renouvellement===true).length,
    ficheCount:fiches?.length??null,quality,state};
  }).sort((a,b)=>String(a.name).localeCompare(String(b.name),'fr')||a.id-b.id);
 }
 function normalized(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr');}
 function filterRows(rows,term,filter){if(rows===null)return null;return rows.filter(r=>(!term||normalized(r.name).includes(normalized(term).trim()))&&(filter==='all'||r.state===filter||(r.quality&&filter!=='ok'&&r.quality.counts[filter]>0)));}
 function ficheLabel(r){return r.ficheCount===null?'Non accessible':r.ficheCount===0?'Aucune fiche visible':r.ficheCount===1?'1 fiche visible':r.ficheCount+' fiches visibles — doublon à vérifier';}
 function render(select,root,records,search,filter,getLoadedAt){
  const ys=years(records),previous=Number(select.value);select.replaceChildren();for(const y of ys){const o=document.createElement('option');o.value=String(y);o.textContent=String(y);select.append(o);}if(ys.includes(previous))select.value=String(previous);
  function draw(){
   root.replaceChildren();const all=summarize(records,Number(select.value));const rows=filterRows(all,search?.value||'',filter?.value||'all');const p=document.createElement('p'); const exporter=document.getElementById('synthese-export'),status=document.getElementById('synthese-export-status'); if(exporter&&status){exporter.disabled=!all?.length||!window.SigmaOrganisationReleve||!(getLoadedAt?.() instanceof Date);status.textContent='';exporter.onclick=()=>{try{const now=new Date(),year=Number(select.value);const report=window.SigmaOrganisationReleve.build(summarize(records,year,now.getTime()),year,now,getLoadedAt?.());window.SigmaOrganisationReleve.download(report);status.textContent='Relevé de '+report.rows.length+' cellule(s) préparé pour téléchargement. Aucune écriture Grist.';}catch(e){status.textContent='Export impossible : '+e.message;}};}
   if(rows===null||!all.length){p.textContent=rows===null?'Table des cellules inaccessible.':'Aucune cellule visible.';root.append(p);return;}
   p.textContent=`${rows.length} cellule(s) affichée(s) sur ${all.length} visible(s).`;root.append(p);if(!rows.length){const empty=document.createElement('p');empty.textContent='Aucun résultat pour les filtres choisis.';root.append(empty);return;}
   const table=document.createElement('table');const caption=table.createCaption();caption.textContent='Composition actuelle : RC, EC et experts distincts par cellule, même agrégat protégé que le tableau de bord. Aucun effectif historique n’est reconstruit avec les habilitations actuelles ; ND = masqué ou indisponible. Conventions en version courante uniquement. Ce relevé n’est pas une photographie annuelle.';
   const head=table.createTHead().insertRow();for(const label of ['Cellule','Active','Effectif actuel RC/EC/experts','Formation reçue déclarée','Conventions courantes','À renouveler (indication Grist)','Effectif pour l’exercice (actuel uniquement)','Dont formation déclarée','Conventions couvrant la date (versions courantes)','Fiche','Aide à la complétude']){const th=document.createElement('th');th.scope='col';th.textContent=label;head.append(th);}
   const body=table.createTBody();for(const r of rows){const tr=body.insertRow();const first=document.createElement('th');first.scope='row';first.textContent=r.name;tr.append(first);for(const v of [r.active,r.members,r.trained,r.conventions,r.renewals,periodText(r.at),r.at?.training??null,periodText(r.contracts),ficheLabel(r)]){const td=tr.insertCell();td.textContent=v??'Non évalué';}
    const td=tr.insertCell();td.textContent=r.quality?Q.summary(r.quality):'Non évalué';if(r.quality&&!r.quality.complete){const details=document.createElement('details'),label=document.createElement('summary');label.textContent='Voir les repères';details.append(label);const list=document.createElement('ul');for(const issue of r.quality.checks.filter(x=>x.status!=='ok')){const li=document.createElement('li');li.textContent=issue.label+' — '+issue.message;list.append(li);}details.append(list);td.append(details);}
   }
   const wrap=document.createElement('div');wrap.className='org-summary-scroll';wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Tableau de synthèse par cellule');wrap.tabIndex=0;wrap.append(table);root.append(wrap);
  }
  select.onchange=draw;if(search)search.oninput=draw;if(filter)filter.onchange=draw;draw();
 }
 return {period,years,summarize,filterRows,render};
});
