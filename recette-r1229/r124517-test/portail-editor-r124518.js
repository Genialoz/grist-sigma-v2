/* SIGMA R12.45.18 TEST — le porteur du lien ne reçoit que la projection filtrée par les ACL. */
(function(root){'use strict';
const TABLE='SIGMA_V2_PORTAIL_NATIF_TEST';
const C=typeof module==='object'&&module.exports?require('./at-cycle-r12410.js'):root.SigmaATCycle;
const validId=n=>Number.isSafeInteger(n)&&n>0;
// Défense locale complémentaire : Date (jour civil UTC) et calendrier du document (Europe/Paris).
// Le poste peut avoir une horloge erronée ; ce filtre ne confère jamais de droit.
function expirationKey(value){
 if(Array.isArray(value)){if(value.length!==2||value[0]!=='d')return '';value=value[1];}
 if(typeof value==='number'&&Number.isFinite(value)&&value>0)value=new Date(value*1000);
 if(value instanceof Date&&Number.isFinite(+value)){if(value.getUTCHours()||value.getUTCMinutes()||value.getUTCSeconds()||value.getUTCMilliseconds())return '';value=value.toISOString().slice(0,10);}
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
 const d=new Date(value+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value?value:'';
}
const parisCalendar=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
function withinDate(value,now=new Date()){
 const end=expirationKey(value);if(!end||!(now instanceof Date)||!Number.isFinite(+now))return false;
 const p=Object.fromEntries(parisCalendar.formatToParts(now).map(x=>[x.type,x.value]));return end>=`${p.year}-${p.month}-${p.day}`;
}
function choose(records,now=new Date()){if(!Array.isArray(records)||records.length!==1)return null;const r=records[0];if(!r||!withinDate(r.Date_Expiration,now))return null;if(r?.Acces_Valide_ACL===false&&r.Lecture_AT_Courante_ACL===true)return currentReport(r);if(!r||!validId(r.id)||r.Acces_Valide_ACL!==true||!['declarant','at'].includes(r.Profil)||typeof r.Reference!=='string'||!r.Reference||!validId(r.Version_Document)||typeof r.Texte!=='string'||!r.Texte.trim()||r.Texte.length>300000||typeof r.Reponse_JSON!=='string'||typeof r.Reponse_Valide_ACL!=='boolean'||Boolean(r.Reponse_JSON)!==r.Reponse_Valide_ACL)return null;return {id:r.id,role:r.Profil,ref:r.Reference,version:r.Version_Document,title:typeof r.Titre==='string'?r.Titre:'',text:r.Texte,date:r.Date_Expiration,response:r.Reponse_JSON,stamp:r.Date_Reponse,cycle:r.Profil==='at'?C.cycle(r):0,canReply:r.Profil==='at'?r.Cycle_Suite_Valide_ACL===true:true,history:r.Profil==='at'&&typeof r.Historique_AT_JSON==='string'?r.Historique_AT_JSON:''};}
function currentReport(r){
 // La projection est fournie uniquement par le serveur pour un lien AT évolutif explicitement créé.
 if(!validId(r.id)||r.Profil!=='at'||r.Suivre_Rapport_AT!==true||r.Cycle_Suite_Valide_ACL!==false||typeof r.Rapport_AT_Courant_JSON!=='string'||r.Rapport_AT_Courant_JSON.length>2000000||typeof r.Reponse_JSON!=='string'||typeof r.Reponse_Valide_ACL!=='boolean'||Boolean(r.Reponse_JSON)!==r.Reponse_Valide_ACL)return null;
 let p;try{p=JSON.parse(r.Rapport_AT_Courant_JSON);}catch{return null;}
 if(!p||Object.keys(p).sort().join(',')!=='reference,texte,titre,version,version_depot'||typeof p.reference!=='string'||!p.reference||!validId(p.version)||!validId(p.version_depot)||p.version<=p.version_depot||typeof p.texte!=='string'||!p.texte.trim()||new TextEncoder().encode(p.texte).length>300000||typeof p.titre!=='string')return null;
 return {id:r.id,role:'at',ref:p.reference,version:p.version,responseVersion:p.version_depot,title:p.titre,text:p.texte,date:r.Date_Expiration,response:r.Reponse_JSON,stamp:r.Date_Reponse,cycle:C.cycle(r),canReply:false,drift:true,history:typeof r.Historique_AT_JSON==='string'?r.Historique_AT_JSON:''};
}
function rows(raw){if(!raw||!Array.isArray(raw.id)||new Set(raw.id).size!==raw.id.length||raw.id.some(i=>!validId(i)))throw Error('Accès indisponible.');return raw.id.map((id,i)=>Object.fromEntries([['id',id],...Object.entries(raw).filter(([k,v])=>k!=='id'&&Array.isArray(v)&&v.length===raw.id.length).map(([k,v])=>[k,v[i]])]));}
function date(v){
 if(Array.isArray(v)&&['d','D'].includes(v[0]))v=v[1];
 if(typeof v==='number'&&Number.isFinite(v)&&v>0)v=new Date(v*1000);
 if(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)){const d=new Date(v+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==v)return '';v=d;}
 return v instanceof Date&&Number.isFinite(v.getTime())?v.toLocaleDateString('fr-FR',{timeZone:'UTC'}):'';
}
function declaration(action,obs,consent){if(consent!==true||!['Avis favorable','Demande de correction'].includes(action)||typeof obs!=='string'||obs.length>4000||obs.includes('\0')||action==='Demande de correction'&&!obs.trim())throw Error('Confirmez la lecture et précisez la demande de correction (4 000 caractères maximum).');return {Action:action,Observations:obs.trim(),Consentement:true};}
function receiptDate(v){if(Array.isArray(v)&&(v.length===2||v.length===3&&v[0]==='D')&&['d','D'].includes(v[0]))v=v[1];if(typeof v==='number'&&Number.isFinite(v)&&v>0){const d=new Date(v*1000);if(Number.isFinite(+d))return new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'short'}).format(d);}return '';}
function consentLabel(payload){return payload.Consentement===true?'Confirmation de lecture déclarée et enregistrée.':'Confirmation de lecture non documentée (ancien dépôt).';}
function atResponse(input,M=root.SigmaCircuitRapport){if(!M)throw Error('Formulaire indisponible');const p=M.suiviPayload(input);return {Mesures:JSON.parse(p.Mesures_JSON),Precision_Autre:p.Precision_Autre,Information_Victime:p.Information_Victime,Precision_Information:p.Precision_Information,Observations:p.Observations};}
function same(a,b){return !!a&&!!b&&a.id===b.id&&a.role===b.role&&a.ref===b.ref&&a.version===b.version&&a.text===b.text&&a.cycle===b.cycle&&a.canReply===b.canReply&&Boolean(a.drift)===Boolean(b.drift)&&(a.responseVersion??a.version)===(b.responseVersion??b.version);}
function sameMetadata(a,b){return same(a,b)&&a.title===b.title&&JSON.stringify(a.date??null)===JSON.stringify(b.date??null)&&a.history===b.history;}
function acknowledgement(current,prior,after){
 if(!same(current,prior)||!same(after,prior))return 'ignore';
 if(current.response){
  if(current.response!==after.response)return 'uncertain';
  if(!sameMetadata(current,after)||receiptDate(current.stamp)&&JSON.stringify(current.stamp)!==JSON.stringify(after.stamp))return 'keep';
  return 'render';
 }
 // Si une notification a changé les métadonnées ou l'historique, ne pas afficher
 // une relecture antérieure à cette notification. Actualisation manuelle en cas d'incertitude.
 if(!sameMetadata(current,prior)&&!sameMetadata(current,after))return 'uncertain';
 return 'render';
}
function serialized(payload){const data=JSON.stringify(payload);if(new TextEncoder().encode(data).length>24000)throw Error('Réponse trop longue. Réduisez les observations avant le dépôt (24 000 octets maximum).');return data;}
async function submit(api,prior,payload,guard=()=>true){const fresh=choose(rows(await api.fetchTable(TABLE)));if(!same(fresh,prior)||fresh.response||prior.response||!fresh.canReply||fresh.role==='at'&&fresh.history!==prior.history)throw Error('Accès ou version modifié(e). Actualisez le portail.');if(fresh.role==='at'){const h=C.history(fresh.history);if(h.suites.length+1!==fresh.cycle)throw Error('Cycle de suivi modifié.');}
 const data=serialized(payload);if(!guard()||!withinDate(fresh.date))throw Error('Accès ou version modifié(e). Actualisez le portail.');await api.applyUserActions([['UpdateRecord',TABLE,fresh.id,{Reponse_JSON:data}]]);const after=choose(rows(await api.fetchTable(TABLE)));if(!same(after,prior)||after.response!==data)throw Error('Dépôt non confirmé. Actualisez le portail avant de réessayer.');return after;}
function summary(raw){const r=JSON.parse(raw);if(r.Action)return r.Action+(r.Observations?' — '+r.Observations:'');return [...r.Mesures.map(m=>`${m.Type} · ${m.Etat} · ${m.Date}${m.Observations?' — '+m.Observations:''}`),r.Precision_Autre?'Autre : '+r.Precision_Autre:'','Information du personnel victime : '+(r.Information_Victime||'Non renseignée')+(r.Precision_Information?' — '+r.Precision_Information:''),r.Observations?'Observations générales : '+r.Observations:''].filter(Boolean).join('\n');}
if(typeof module==='object'&&module.exports){module.exports={choose,rows,date,declaration,atResponse,same,submit,summary,serialized,receiptDate,consentLabel,acknowledgement,expirationKey,withinDate};return;}
const $=id=>document.getElementById(id),el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};let current=null,attempt=null,tab='report',epoch=0,checking=null,suspended=false,lastRead=0,viewEpoch=0,sdkReady=false;
function setTab(v){tab=v;$('content').hidden=v!=='report';$('reply').hidden=v!=='reply';$('history').hidden=v!=='history';for(const name of ['report','reply','history'])$('tab-'+name).setAttribute('aria-pressed',String(v===name));}
function clear(){root.SigmaPortailImpression?.clear();const review=$('reply').querySelector('dialog');if(review?.open)review.close();attempt=null;current=null;$('content').replaceChildren();$('reply').replaceChildren();$('history').replaceChildren();$('tab-history').hidden=true;$('tab-history').textContent='Historique';$('tab-report').textContent='Document transmis';$('tab-reply').textContent='Ma réponse';for(const id of ['role','title','meta','feedback'])$(id).textContent='';$('document').hidden=true;$('message').hidden=false;setTab('report');}
function denied(){clear();$('message').querySelector('h2').textContent='Aucun document accessible';$('message').querySelector('p').textContent='Le lien est absent, non valide, expiré ou révoqué. Contactez votre interlocuteur SIGMA. Le parcours sans compte n’est pas qualifié. Ne modifiez pas les droits de partage du document.';}
function field(label,control){const l=el('label',label);l.append(control);return l;}
function showAttempt(){
 if(!attempt)return;
 const feedback=$('feedback');
 if(attempt.status==='pending')feedback.textContent='Vérification et dépôt…';
 else if(attempt.status==='confirmed')feedback.textContent='Votre dépôt est confirmé dans Grist, en attente de vérification.';
 else feedback.textContent='Dépôt non confirmé ou accès retiré. Actualisez le portail avant de réessayer.';
 // Le verrou du dépôt ne doit pas neutraliser les commandes de lecture et d’impression.
 // Celles-ci effectuent leur propre relecture de la projection autorisée.
 $('reply').querySelectorAll('form button,form input,form textarea,form select').forEach(control=>control.disabled=true);
}
async function save(payload){
 if(localExpiry()||suspended||$('document').hidden||document.visibilityState==='hidden'||attempt||!current||current.response||!current.canReply)return;
 const prior=current,startView=viewEpoch;
 const pending={status:'pending'};
 attempt=pending;
 invalidateRead();
 showAttempt();
 try{
  const after=await submit(root.grist.docApi,prior,payload,()=>!suspended&&viewEpoch===startView&&attempt===pending&&same(current,prior)&&!current.response&&(prior.role!=='at'||current.history===prior.history)&&withinDate(current.date)&&!$('document').hidden&&document.visibilityState!=='hidden');
  if(attempt!==pending)return;
  // Un accusé issu d'une ancienne visibilité ne doit pas remplacer la projection relue.
  // Une écriture déjà envoyée reste potentiellement persistée ; aucun réessai automatique.
  if(viewEpoch!==startView){pending.status=current?.response===serialized(payload)?'confirmed':'uncertain';showAttempt();return;}
  const disposition=acknowledgement(current,prior,after);
  if(disposition==='ignore')return;
  if(disposition==='uncertain'){pending.status='uncertain';showAttempt();return;}
  pending.status='confirmed';
  if(disposition==='render'){invalidateRead();accept(after,true);if(current)setTab('reply');}
  else showAttempt();
 }catch{
  if(attempt!==pending||!same(current,prior))return;
  pending.status='uncertain';
  showAttempt();
 }finally{if(current&&!suspended&&document.visibilityState!=='hidden'&&$('document').hidden)recheck(true);}
}
function review(payload){
 if(localExpiry()||suspended||$('document').hidden||document.visibilityState==='hidden'||attempt||!current||current.response||!current.canReply||$('reply').querySelector('dialog'))return;
 const data=serialized(payload),prior=current;
 root.SigmaRelecture.open($('reply'),{title:'Relire votre réponse',meta:prior.ref+(prior.role==='at'?' · Rapport V':' · Version ')+prior.version+(prior.role==='at'?' · Suite V'+prior.cycle:''),note:'Vérifiez votre réponse. Après confirmation, elle ne pourra plus être modifiée depuis ce lien. Ce dépôt ne constitue pas une signature.',render:content=>{if(prior.role==='at')root.SigmaATMissionUI.appendExternal(content,payload);else content.append(el('pre',summary(data)),el('p','Confirmation de lecture cochée : elle sera enregistrée après confirmation.','reply-note'));},onConfirm:()=>{if(!same(current,prior)||current.response||attempt||prior.role==='at'&&current.history!==prior.history){$('feedback').textContent='Le suivi a changé. Relisez le document avant de confirmer.';return;}save(payload);}});
 $('feedback').textContent='';
}
function appendReceipt(host,r){const payload=JSON.parse(r.response);host.append(el('p',r.ref+(r.role==='at'?' · Rapport V':' · Version ')+(r.responseVersion??r.version),'meta'));const stamp=receiptDate(r.stamp);host.append(el('p','Date de dépôt enregistrée : '+(stamp?stamp+' (Paris)':'non disponible'),'meta'));if(r.role==='at'){host.append(el('p','Suite V'+r.cycle,'meta'));root.SigmaATMissionUI.appendExternal(host,payload);}else host.append(el('pre',summary(r.response)),el('p',consentLabel(payload),'reply-note'));}
function mountPrint(host,r,kind){
 if(!root.SigmaPortailImpression||r.drift&&kind==='packet')return;
 const labels={document:'Imprimer / enregistrer le PDF non signé',receipt:'Imprimer / enregistrer le justificatif de dépôt',packet:'Imprimer le document et ma réponse',history:'Imprimer / enregistrer l’historique officiel'};const b=el('button',labels[kind],'sigma-portal-print');b.type='button';
 const status=el('p','','reply-note');status.setAttribute('role','status');
 b.addEventListener('click',async()=>{if(b.disabled||suspended||localExpiry()||$('document').hidden||document.visibilityState==='hidden')return;const startView=viewEpoch;b.disabled=true;status.textContent='Vérification du document…';try{
  if(!same(current,r)||current.response!==r.response)throw Error('Document modifié.');
  await root.SigmaPortailImpression.run({kind,expected:current,read:async()=>choose(rows(await root.grist.docApi.fetchTable(TABLE))),current:()=>current,same,appendReceipt,alive:()=>b.isConnected&&!suspended&&viewEpoch===startView&&!$('document').hidden&&document.visibilityState!=='hidden'&&!!current&&withinDate(current.date)});
  status.textContent='Impression proposée. Conservez votre copie de façon confidentielle.';
 }catch{status.textContent='Impression indisponible : accès, version ou dépôt non confirmé. Actualisez le portail.';}finally{b.disabled=false;}});
 host.append(b,status);
}
function makeReply(r){const host=$('reply');host.replaceChildren();if(r.drift){host.append(el('h3','Rapport actualisé — consultation uniquement'),el('p','Vous consultez le rapport V'+r.version+'. Cette invitation était destinée au rapport V'+r.responseVersion+'. Le dépôt reste lié à cette ancienne version. Contactez la cellule pour ouvrir le dépôt courant avec ce lien si le suivi le permet.','reply-note'));if(r.response){const box=el('div',undefined,'received');box.append(el('h3','Dépôt historique'));appendReceipt(box,r);mountPrint(box,r,'receipt');host.append(box);}return;}if(r.response){const box=el('div',undefined,'received');box.append(el('h3','Réponse déposée'),el('p','Une réponse est conservée pour cette invitation. Elle ne modifie pas automatiquement le circuit métier.'+(r.role==='at'?' Consultez l’historique pour les suites officielles disponibles.':' Vous pouvez retrouver votre dépôt dans Mon dépôt.')));appendReceipt(box,r);mountPrint(box,r,'receipt');mountPrint(box,r,'packet');host.append(box);return;}
 if(r.role==='declarant'){const UI=root.SigmaDecisionUI;if(!UI)throw Error('Formulaire indisponible');const panel=el('section',undefined,'decision-panel');panel.append(el('h3','Votre décision'));const form=UI.create(document,{external:true});panel.append(form);host.append(panel);form.addEventListener('submit',e=>e.preventDefault());const action=correction=>{const obs=form.querySelector('#correction').value;const error=UI.validate({consent:form.querySelector('#consent').checked,decision:correction?'Correction':'Avis favorable',observations:obs,external:true});if(error){$('feedback').textContent=error;return;}try{review(declaration(correction?'Demande de correction':'Avis favorable',obs,form.querySelector('#consent').checked));}catch(err){$('feedback').textContent=err.message;}};form.querySelector('#validate').addEventListener('click',()=>action(false));form.querySelector('#request-correction').addEventListener('click',()=>action(true));}
 else{let h;try{h=C.history(r.history);}catch{host.append(el('p','Historique officiel indisponible. Aucun nouveau dépôt proposé. Actualisez ou contactez la cellule.','reply-note'));return;}
 if(!r.canReply||h.suites.length+1!==r.cycle){host.append(el('p','Ce cycle de suivi n’est plus ouvert. Contactez la cellule pour une invitation à la prochaine suite.','reply-note'));return;}
 const form=el('form');host.append(el('h3','Proposer la suite V'+r.cycle),el('p','Le dernier suivi officiel est repris dans le formulaire. Votre dépôt sera vérifié et intégré par le RC. Les versions précédentes sont conservées.','reply-note'));const requests=el('div',undefined,'reply-note');requests.id='at-cycle-requests';host.append(requests,form);updateRequests(h);if(!root.SigmaATSuiviForm||!root.SigmaCircuitRapport)throw Error('Formulaire indisponible');root.SigmaATSuiviForm.mount(form,h.suites.at(-1)||null,{label:'Relire les suites avant dépôt',onSave:x=>{try{const p=atResponse(x);const before=h.suites.at(-1);if(before&&before.Types.some(t=>!p.Mesures.some(m=>m.Type===t))){$('feedback').textContent='Une mesure du suivi précédent manque. Rapprochez cette modification avec la cellule avant dépôt.';return;}review(p);}catch(e){$('feedback').textContent=e.message;}}});}}
function updateRequests(h){const host=$('at-cycle-requests');if(!host)return;host.replaceChildren();for(const q of h.corrections.filter(x=>x.Etat_Demande==='À rectifier'))host.append(el('p','Rectification demandée sur la suite V'+q.Version_Suite+' : '+q.Motif));}
function makeHistory(r){const host=$('history');host.replaceChildren();if(r.role==='at'){host.append(el('h3','Historique officiel des suites'));try{const h=C.history(r.history);C.append(host,h,root.SigmaATMissionUI);updateRequests(h);if(h.suites.length)mountPrint(host,r,'history');}catch{host.append(el('p','Historique officiel indisponible. Actualisez ou contactez la cellule.','reply-note'));}host.append(el('h3','Dépôt de cette invitation'));}else host.append(el('h3','Mon dépôt'),el('p','Cet espace présente uniquement votre dépôt pour cette invitation.','reply-note'));if(!r.response){host.append(el('p','Aucun dépôt enregistré pour cette invitation.'));return;}const entry=el('details');entry.open=true;entry.append(el('summary','Dépôt confirmé · '+(r.role==='at'?'Suite V'+r.cycle+(r.drift?' · Rapport V'+r.responseVersion:''):'Version '+r.version)));appendReceipt(entry,r);mountPrint(entry,r,'receipt');mountPrint(entry,r,'packet');host.append(entry);}
function renderMetadata(r){$('title').textContent=r.title||(r.role==='at'?'Rapport transmis':'Compte rendu transmis');$('meta').textContent=r.ref+' · Version '+r.version+(r.drift?' · Consultation seule · Dépôt lié au rapport V'+r.responseVersion:r.role==='at'?' · Suite V'+r.cycle:'')+(date(r.date)?' · Accessible jusqu’au '+date(r.date):'');}
function render(r,force=false){if(!r){denied();return;}
 // Une mise à jour des seules métadonnées ne doit pas reconstruire le formulaire.
 // Le brouillon reste uniquement dans le DOM de ce document, jamais dans un stockage local.
 if(!force&&same(current,r)&&current.response===r.response){const changedStamp=receiptDate(current.stamp)!==receiptDate(r.stamp),changedHistory=current.history!==r.history;let changedSuites=false;if(changedHistory&&r.role==='at'){try{changedSuites=JSON.stringify(C.history(current.history).suites)!==JSON.stringify(C.history(r.history).suites);}catch{changedSuites=true;}}if(current.title!==r.title||changedStamp||changedHistory)root.SigmaPortailImpression?.clear();current=r;renderMetadata(r);if(r.response&&changedStamp){makeReply(r);makeHistory(r);setTab(tab);showAttempt();}else if(changedHistory){if(r.role==='at'&&!r.response){try{C.history(r.history);if(changedSuites||!$('reply').querySelector('form')){const dialog=$('reply').querySelector('dialog');if(dialog?.open)dialog.close();makeReply(r);if(changedSuites)$('feedback').textContent='Le suivi officiel a changé. Le formulaire a été réinitialisé ; vérifiez les nouvelles informations avant dépôt.';}}catch{const dialog=$('reply').querySelector('dialog');if(dialog?.open)dialog.close();makeReply(r);}}makeHistory(r);}return;}
 const priorTab=tab,keep=same(current,r);
 const previousAttempt=keep?attempt:null;
 clear();
 current=r;
 // A live record update may arrive before the write acknowledgement.
 // Preserve only the attempt for the same invitation and document version.
 attempt=previousAttempt;try{$('role').textContent=r.role==='at'?'Espace autorité chargée du traitement':'Espace déclarant';renderMetadata(r);if(r.role==='at'){if(!root.SigmaATMissionUI)throw Error('Espace AT indisponible');$('tab-report').textContent='Rapport';$('tab-reply').textContent='Suivi';$('tab-history').hidden=false;root.SigmaATMissionUI.report($('content'),r.text);}else{ $('tab-history').hidden=false;$('tab-history').textContent='Mon dépôt';if(root.SigmaRedaction?.render)root.SigmaRedaction.render($('content'),r.text);else $('content').textContent=r.text;}mountPrint($('content'),r,'document');makeReply(r);makeHistory(r);$('message').hidden=true;$('document').hidden=false;setTab(keep?priorTab:'report');showAttempt();}catch{denied();}}
$('tab-report').addEventListener('click',()=>setTab('report'));$('tab-reply').addEventListener('click',()=>setTab('reply'));$('tab-history').addEventListener('click',()=>setTab('history'));
// Une notification plus récente, un dépôt ou une sortie de page invalident une relecture en vol.
function invalidateRead(){epoch++;checking=null;updateRefresh();}
function updateRefresh(){const b=$('refresh-access');b.disabled=!sdkReady||suspended||!!checking;}
function mask(){viewEpoch++;root.SigmaPortailImpression?.clear();const dialog=$('reply').querySelector('dialog');if(dialog?.open)dialog.close();$('document').hidden=true;$('message').querySelector('h2').textContent='Vérification de votre invitation…';$('message').querySelector('p').textContent='Le document sera affiché après confirmation de votre accès.';$('message').hidden=false;}
function revoke(){viewEpoch++;invalidateRead();denied();}
function localExpiry(){if(current&&!withinDate(current.date)){revoke();return true;}return false;}
function accept(r,force=false){if(suspended)return;if(!r||!withinDate(r.date)){revoke();return;}render(r,force);if(current){if(document.visibilityState==='hidden')mask();else {$('document').hidden=false;$('message').hidden=true;}}}
async function recheck(maskFirst=false,manual=false){
 if(!sdkReady||suspended||document.visibilityState==='hidden'||checking)return;
 if(manual&&attempt?.status==='pending'){$('feedback').textContent='Un dépôt est en cours. Attendez son résultat avant de relire.';return;}
 if(localExpiry()&&!manual)return;
 if(!current&&!manual)return;
 if(maskFirst||manual)mask();
 const e=epoch,token={};checking=token;updateRefresh();let timeout;
 try{
  const raw=await Promise.race([root.grist.docApi.fetchTable(TABLE),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Délai de lecture dépassé')),10000);})]);
  if(suspended||checking!==token||epoch!==e)return;
  lastRead=Date.now();accept(choose(rows(raw)));
 }catch{if(!suspended&&checking===token&&epoch===e){revoke();$('message').querySelector('h2').textContent='Vérification indisponible';$('message').querySelector('p').textContent='La lecture n’a pas pu être confirmée. Aucun document n’est affiché. Réessayez ou contactez votre interlocuteur SIGMA. Un brouillon non enregistré peut avoir été perdu.';}}
 finally{clearTimeout(timeout);if(checking===token)checking=null;updateRefresh();}
}
// Vérification locale toutes les 5 s ; une seule lecture périodique toutes les 60 s lorsque visible.
// Ne pas envoyer de lecture en arrière-plan ou élargir les tables consultées.
const timer=setInterval(()=>{if(suspended||localExpiry()||!current||document.visibilityState==='hidden'||attempt?.status==='pending')return;if(Date.now()-lastRead>=60000)recheck();},5000);
document.addEventListener('visibilitychange',()=>{if(suspended)return;if(document.visibilityState==='hidden'){invalidateRead();mask();}else recheck(true);});
root.addEventListener('focus',()=>{if(!suspended&&(localExpiry()||Date.now()-lastRead>=5000))recheck(true);});
root.addEventListener('pagehide',()=>{suspended=true;clearInterval(timer);invalidateRead();clear();});root.addEventListener('pageshow',e=>{if(e.persisted)root.location.reload();});
$('refresh-access').addEventListener('click',()=>recheck(true,true));
try{if(!root.grist)throw Error();root.grist.ready({requiredAccess:'full'});root.grist.onRecords(rs=>{if(suspended)return;invalidateRead();lastRead=Date.now();accept(choose(rs));});sdkReady=true;updateRefresh();}catch{sdkReady=false;revoke();updateRefresh();}
})(typeof window==='undefined'?globalThis:window);
