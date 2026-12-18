/* SIGMA R12.45.48 TEST — contrôles descriptifs, sans accès Grist ni écriture. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.SigmaOrganisationQualite=api;
})(globalThis,function(){
 'use strict';
 const TRI=['Oui','Non'], AUTRE='Autre (à préciser)';
 const CHOICES={
  Canaux_Saisine_Choix:['Courriel','Téléphone','Présentiel','Courrier','Formulaire',AUTRE],
  Modalites_Entretiens:['Présentiel','Téléphone','Visioconférence',AUTRE],
  Canaux_Information:['Affichage','Courriel','Sensibilisation dédiée','Réunion','Intranet','Documents/flyers'],
  Frequence_Reunions:['Hebdomadaire','Tous les 15 jours','Mensuelle','Deux fois par mois','Trois fois ou plus par mois']
 };
 const STATUSES={ok:'Renseigné',missing:'À compléter',review:'À vérifier',unknown:'Non évalué'};
 const has=(r,k)=>Object.prototype.hasOwnProperty.call(r,k)&&r[k]!==undefined;
 const blank=v=>v===null||v===undefined||(typeof v==='string'&&!v.trim());
 const result=(key,label,status,message='')=>({key,label,status,message});
 function field(r,k,label,options){
  if(!has(r,k)||Array.isArray(r[k]))return result(k,label,'unknown','Champ non disponible.');
  if(blank(r[k]))return result(k,label,'missing','Réponse non renseignée.');
  if(!options.includes(r[k]))return result(k,label,'review','Valeur non reconnue ou ancienne : à confirmer.');
  return result(k,label,'ok');
 }
 function textField(r,k,label){
  if(!has(r,k)||Array.isArray(r[k]))return result(k,label,'unknown','Champ non disponible.');
  if(blank(r[k]))return result(k,label,'missing','Précision non renseignée.');
  if(typeof r[k]!=='string')return result(k,label,'review','Format inattendu.');
  if(r[k].length>4000)return result(k,label,'review','Le texte dépasse 4 000 caractères.');
  return result(k,label,'ok');
 }
 function choices(r,k,label){
  if(!has(r,k))return {values:null,check:result(k,label,'unknown','Champ non disponible.')};
  const raw=r[k];
  if(Array.isArray(raw)&&['C','E','P','U'].includes(raw[0]))return {values:null,check:result(k,label,'unknown','Champ non disponible.')};
  if(blank(raw))return {values:[],check:result(k,label,'missing','Aucun choix renseigné.')};
  if(!Array.isArray(raw))return {values:null,check:result(k,label,'review','Format de liste inattendu.')};
  const values=raw[0]==='L'?raw.slice(1):raw.slice();
  if(!values.every(x=>typeof x==='string'&&CHOICES[k].includes(x))||new Set(values).size!==values.length){
   return {values:null,check:result(k,label,'review','Modalité ancienne, invalide ou en double : à vérifier.')};
  }
  return {values,check:result(k,label,values.length?'ok':'missing',values.length?'':'Aucun choix renseigné.')};
 }
 function assess(r){
  if(!r||typeof r!=='object'||Array.isArray(r))return null;
  const out=[];
  const tri=(k,l)=>{const check=field(r,k,l,TRI);out.push(check);return check.status==='ok'?r[k]:null;};
  const multi=(k,l,otherKey,otherLabel)=>{const {values,check}=choices(r,k,l);out.push(check);if(otherKey&&values?.includes(AUTRE))out.push(textField(r,otherKey,otherLabel));};
  tri('Dispositif_Reponse','Existence du dispositif');
  tri('Conformite_Reponse','Conformité déclarée');
  multi('Canaux_Saisine_Choix','Canaux de saisine','Canaux_Saisine_Autre','Autres canaux de saisine');
  tri('Permanence_Telephonique','Permanence téléphonique');
  multi('Modalites_Entretiens','Modalités des entretiens','Modalites_Entretiens_Autre','Autres modalités d’entretien');
  const meetings=tri('Reunions_Regulieres','Réunions régulières');
  if(meetings==='Oui')out.push(field(r,'Frequence_Reunions','Fréquence des réunions',CHOICES.Frequence_Reunions));
  else if(meetings==='Non')tri('Reunion_Chaque_Saisine','Réunion à chaque saisine');
  const campaign=tri('Campagne_Reponse','Campagne annuelle d’information');
  if(campaign==='Oui')multi('Canaux_Information','Canaux de communication');
  out.push(textField(r,'Procedure_Locale','Procédure locale'));
  const counts={ok:0,missing:0,review:0,unknown:0};for(const item of out)counts[item.status]++;
  return {checks:out,counts,total:out.length,complete:counts.ok===out.length};
 }
 function summary(a){
  if(!a)return 'Non évalué';
  return `${a.counts.ok}/${a.total} repères renseignés · ${a.counts.missing} à compléter · ${a.counts.review} à vérifier · ${a.counts.unknown} non évalué(s)`;
 }
 function render(root,record,onFocus){
  root.replaceChildren();const a=assess(record);if(!a)return;
  const doc=root.ownerDocument||document;
  const make=(tag,text,cls)=>{const node=doc.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  const heading=make('p',summary(a),'sigma-org-quality-summary');heading.setAttribute('role','status');root.append(heading);
  const items=a.checks.filter(x=>x.status!=='ok');
  if(!items.length){root.append(make('p','Tous les repères examinés sont renseignés. Cela ne vaut ni validation ni conformité DGAFP.'));return;}
  const list=make('ul',undefined,'sigma-org-quality-list');
  for(const item of items){
   const li=make('li');li.append(make('strong',STATUSES[item.status]+' — '+item.label),make('span',item.message));
   if(typeof onFocus==='function'&&item.status!=='unknown'){
    const b=make('button','Aller au champ','btn btn-light sigma-org-quality-focus');b.type='button';b.setAttribute('aria-label','Aller au champ : '+item.label);b.addEventListener('click',()=>onFocus(item.key));li.append(b);
   }
   list.append(li);
  }
  root.append(list);
 }
 return {assess,summary,render};
});
