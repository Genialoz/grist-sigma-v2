/* SIGMA R12.45.98 TEST — gestion ciblée des consultations depuis le dossier.
   Réutilise les actions validées du noyau Experts ; gestionnaires calculés par Grist. */
(function(root){'use strict';
 const C=root.SigmaExpertsCore, contexts=new WeakMap();
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
 function current(host,s){return contexts.get(host)===s&&s.opts.active()===true;}
 function clear(host){if(!host)return;contexts.delete(host);delete host._expertActor;host.replaceChildren();}
 function button(text,fn){const b=el('button',text,'btn btn-light');b.type='button';b.addEventListener('click',fn);return b;}
 async function read(s){
  const data={};const required=['identities','cells','dossiers','habil','shares','opinions','revocations'];
  const labels={identities:'identité',cells:'cellule',dossiers:'dossier',habil:'habilitations des expertes et experts',shares:'consultations',opinions:'avis',revocations:'révocations'};
  await Promise.all(required.map(async k=>{try{data[k]=C.rows(await s.opts.api.fetchTable(C.T[k]));}catch{throw Error('Lecture indisponible : '+labels[k]+'.');}}));
  const ctx=C.roleContext(data),d=ctx.managed.find(x=>x.id===s.opts.id&&x.cell===s.opts.cell);
  if(!ctx.me||ctx.me.email!==s.opts.actor||!ctx.me.professional||!ctx.me.historic)throw Error('Identité métier non confirmée.');
  if(!d)throw Error('Aucun droit de gestion des consultations sur ce dossier.');
  return {data,ctx,d};
 }
 function prepare(host,opts){
  clear(host);if(!host||!C||!C.id(opts.id)||!C.id(opts.cell)||!C.isEmail(opts.actor))return;
  const s={opts,busy:false};contexts.set(host,s);host._expertActor=opts.actor;
  host.append(button('Solliciter une experte ou un expert / gérer les consultations',()=>refresh(host,s)));
 }
 async function refresh(host,s,message=''){
  if(!current(host,s)||s.busy)return;s.busy=true;host.replaceChildren(el('p','Chargement des consultations autorisées…','hint'));
  try{const x=await read(s);if(current(host,s)){s.busy=false;render(host,s,x,message);}}catch(e){if(current(host,s)){host.replaceChildren(el('p','Consultations indisponibles ou identité non autorisée. Vérifiez vos habilitations et actualisez. '+String(e.message||''),'hint'),button('Réessayer',()=>refresh(host,s)));}}finally{s.busy=false;}
 }
 function render(host,s,{data,ctx,d},message){
  if(!current(host,s))return;host.replaceChildren();
  const feedback=el('p',message,'hint');feedback.setAttribute('role','status');host.append(feedback);
  host.append(button('Actualiser les consultations',()=>refresh(host,s)));
  const list=(data.shares||[]).filter(r=>r.Dossier_Id===d.id&&C.canManage(ctx.me,r));
  const available=data.habil.filter(h=>h.Cellule===d.cell&&C.ok(h.Valide_ACL)&&!list.some(r=>r.Expert_Email===h.Email&&C.ok(r.Valide_ACL)));
  if(d.assignable===true&&s.opts.canWrite()&&available.length){
   const form=el('form');form.autocomplete='off';const field=el('fieldset');field.append(el('legend','Expertes et experts habilités à solliciter'),el('p',"Les expertes et experts destinataires peuvent consulter les comptes rendus et rapports, y compris leurs versions antérieures et brouillons, même avant la levée de l’anonymat. Ces textes peuvent contenir des données identifiantes : partagez uniquement avec les expertes et experts ayant besoin d’en connaître. Les pièces jointes originales restent soumises aux autorisations habituelles.",'hint'));
   for(const h of available){const label=el('label',undefined,'check-option'),input=el('input');input.type='checkbox';input.value=String(h.id);label.append(input,el('span',(h.Nom||h.Email)+' · '+h.Email));field.append(label);}
   const label=el('label','Expiration facultative','field'),end=el('input');end.type='date';end.min=C.todayParis();label.append(end);field.append(label);const submit=el('button','Confier le dossier','btn btn-primary');submit.type='submit';field.append(submit);form.append(field);host.append(form);
   form.addEventListener('submit',ev=>{ev.preventDefault();const ids=[...field.querySelectorAll('input[type=checkbox]:checked')].map(e=>Number(e.value));if(!ids.length){feedback.textContent='Sélectionnez au moins une experte ou un expert.';return;}const expiration=end.value;void write(host,s,({data,ctx})=>C.shareActions(ctx,data,{dossier:d.id,habilitations:ids,end:expiration}),'Consultation(s) enregistrée(s).');});
  }else host.append(el('p',d.assignable!==true?'Dossier historique : aucune nouvelle consultation.':!s.opts.canWrite()?'Écriture indisponible.':'Aucune experte ni aucun expert actif supplémentaire. Le responsable de cellule peut gérer les habilitations dans sa cellule.','hint'));
  const history=el('details');history.open=list.some(r=>C.ok(r.Valide_ACL));history.append(el('summary','Consultations et historique ('+list.length+')'));
  if(!list.length)history.append(el('p','Aucune consultation enregistrée.','hint'));
  for(const r of list){const line=el('article','', 'quick-entry');line.append(el('strong',r.Expert_Nom||r.Expert_Email),el('p',(C.ok(r.Valide_ACL)?'Accès actif':'Inactif — historique')+' · '+C.endLabel(r.Date_Fin),'hint'));
   const rev=data.revocations.find(a=>a.Nature==='Consultation'&&a.Partage===r.id);if(rev)line.append(el('p','Retiré le '+C.timeLabel(rev.Date_Action)+' · '+(rev.Auteur_Email||'—'),'hint'));
   if(C.ok(r.Valide_ACL)&&s.opts.canWrite())line.append(button('Retirer la consultation',()=>{if(root.confirm('Retirer cet accès ? Les avis et le journal restent conservés.'))void write(host,s,({data,ctx})=>{if(!data.shares.some(a=>a.id===r.id&&a.Dossier_Id===d.id&&C.ok(a.Valide_ACL)))throw Error('Consultation non active');return [C.revocationAction(ctx,data,'Consultation',r.id)];},'Révocation enregistrée.');}));history.append(line);}
  host.append(history);
  const opinions=data.opinions.filter(a=>a.Dossier_Id===d.id).sort((a,b)=>String(a.Expert_Email).localeCompare(String(b.Expert_Email),'fr')||Number(b.Version)-Number(a.Version));
  if(typeof s.opts.openOpinions==='function'){host.append(button('Voir les avis transmis ('+opinions.length+')',s.opts.openOpinions));}else{
  const avis=el('details');avis.append(el('summary','Avis transmis ('+opinions.length+')'));
  if(!opinions.length)avis.append(el('p','Aucun avis visible.','hint'));
  for(const a of opinions){const line=el('article',undefined,'quick-entry');line.append(el('strong',(a.Expert_Nom||a.Expert_Email||'Experte, expert')+' · V'+a.Version),el('p',C.timeLabel(a.Date_Creation),'hint'));const body=el('p',C.str(a.Texte)||'Contenu non accessible.');body.style.whiteSpace='pre-wrap';line.append(body);avis.append(line);}host.append(avis);}
  // L'accès à la page historique est contextuel ; aucune nouvelle permission ni écriture.
  // La page 82 conserve ses contrôles d'identité, de dossier et de document.
  if(list.length){
   const panel=el('details');panel.append(el('summary','Autorisations ciblées de pièces jointes'));
   const note=el('p','Après la levée de l’anonymat, les pièces éligibles peuvent être autorisées individuellement. Les autorisations existantes et leur historique sont conservés.','hint');
   const link=el('a','Gérer les autorisations de pièces jointes','btn btn-light');link.target='_blank';link.rel='noopener noreferrer';link.hidden=true;
   const fallback=el('p','Ouvrez la page Expertes et experts (82), rubrique Consultations et avis reçus, puis choisissez ce dossier.','hint');
   panel.append(note,link,fallback);host.append(panel);
   const nav=root.SigmaNavigation;
   if(nav)Promise.resolve().then(()=>nav.init()).then(()=>{
    if(!current(host,s)||!host.contains(panel))return;
    const url=nav.page(82);if(!url)return;link.href=url;link.hidden=false;
    fallback.textContent='Dans la page Expertes et experts, sélectionnez ce dossier dans la rubrique Consultations et avis reçus.';
   }).catch(()=>{});
  }
 }
 async function write(host,s,build,success){
  if(!current(host,s)||s.busy||!s.opts.canWrite())return;s.busy=true;
  const buttons=[...host.querySelectorAll('button,input')];for(const b of buttons)b.disabled=true;
  let message='Action non confirmée. Actualisez avant de réessayer.';let locked=false;
  try{
   const fresh=await read(s);if(!current(host,s)||!s.opts.canWrite())return;
   const actions=build(fresh);if(!Array.isArray(actions)||!actions.length)throw Error('Action absente');
   locked=true;s.opts.setBusy(true);
   await s.opts.api.applyUserActions(actions);message=success;
  }catch{message='Action refusée ou non confirmée. Vérifiez les habilitations et les données actualisées.';}
  finally{if(locked)s.opts.setBusy(false);s.busy=false;if(current(host,s))await refresh(host,s,message);}
 }
 root.SigmaDossierExperts=Object.freeze({prepare,clear});
})(window);
