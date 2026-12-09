/* SIGMA R12.45.27 TEST. Les ACL Grist sont souveraines. Aucun appel au portail, aucune clé API. */
(function(root){'use strict';
const TABLE='SIGMA_V2_PORTAIL_NATIF_TEST',CONS='SIGMA_V2_CONSULTATIONS_TEST',TX='SIGMA_V2_AT_TRANSMISSIONS_TEST',DOS='SIGMA_V2_DOSSIERS_TEST';
const C=typeof module==='object'&&module.exports?require('./at-cycle-r12410.js'):root.SigmaATCycle;
const positive=v=>Number.isSafeInteger(v)&&v>0;
const email=v=>typeof v==='string'&&v===v.trim().toLowerCase()&&v.length<=200&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v!=='anon@getgrist.com';
const list=v=>Array.isArray(v)?v.filter(x=>x!=='L'):[];
function rows(raw){if(!raw||!Array.isArray(raw.id)||new Set(raw.id).size!==raw.id.length||raw.id.some(i=>!positive(i)))throw Error('Table Grist indisponible.');return raw.id.map((id,i)=>Object.fromEntries([['id',id],...Object.entries(raw).filter(([k,v])=>k!=='id'&&Array.isArray(v)&&v.length===raw.id.length).map(([k,v])=>[k,v[i]])]));}
const fetch=async(api,t)=>rows(await api.fetchTable(t));
function dateKey(v){if(Array.isArray(v)&&['d','D'].includes(v[0]))v=v[1];if(typeof v==='number'&&Number.isFinite(v)&&v>0)return new Date(v*1000).toISOString().slice(0,10);if(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v))return v;return '';}
function parisToday(){return new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(x=>x.type!=='literal').reduce((a,x)=>(a[x.type]=x.value,a),{});}
function today(){const d=parisToday();return `${d.year}-${d.month}-${d.day}`;}
function plus(n){const d=new Date(today()+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function epoch(k){if(typeof k!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(k))throw Error('Date invalide.');const n=Date.parse(k+'T00:00:00Z');if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==k)throw Error('Date invalide.');return n/1000;}
function verifySource(s,d,kind,actor,expected){
 if(!email(actor)||!s||!positive(s.id)||s.id!==expected.id||s.Destinataire_Email!==expected.email||!email(s.Destinataire_Email)||actor===s.Destinataire_Email)throw Error('Destinataire ou acteur non confirmé.');
 if(kind==='declarant'){
  const end=dateKey(s.Date_Expiration_Effective);
  if(s.Acces_Actif_ACL!==true||s.Publication_Valide_ACL!==true||s.Referent_Publication_ACL!==actor||s.Publie_Par!==actor||!positive(s.Preparation_Publication)||s.Version!==expected.version||!end||end<today())throw Error('Consultation non publiée, expirée ou hors périmètre EC.');
  return {end,defaultEnd:end};
 }
 if(kind!=='at'||!d||d.id!==s.Dossier||!list(d.RC_Acteurs_ACL).includes(actor)||d.EC_Habilite_ACL!==true||d.RC_Eligible_ACL!==true||!['Nouveau','En cours'].includes(d.Statut)||d.Date_Cloture||s.Mission_Active_ACL!==true||s.Mission_Terminee_ACL!==false||s.Version_Visible!==expected.version)throw Error('Mission inactive ou hors périmètre RC.');
 return {end:'',defaultEnd:plus(30)};
}
async function actor(api){const rs=(await fetch(api,'SIGMA_V2_UTILISATEURS_TEST')).filter(r=>r.Type_Utilisateur==='Professionnel'&&r.Identite_Valide_ACL===true&&email(r.Email));return rs.length===1?rs[0].Email:'';}
async function context(api,kind,actor,expected){const s=(await fetch(api,kind==='declarant'?CONS:TX)).find(r=>r.id===expected.id);const d=kind==='at'&&s?(await fetch(api,DOS)).find(r=>r.id===s.Dossier):null;const dates=verifySource(s,d,kind,actor,expected);const all=await fetch(api,TABLE);const related=all.filter(r=>kind==='declarant'?r.Consultation_Id===s.id:r.Transmission_Id===s.id);if(related.some(r=>r.Actif===true&&r.Email_Confirme!==expected.email))throw Error('Invitation existante avec une adresse différente. Demandez à l’Owner de contrôler.');const active=related.filter(r=>r.Actif===true);if(active.length>1)throw Error('Invitations en double : contacter l’Owner.');const a=active[0]||null;const cycle=kind==='at'?C.next(await fetch(api,'SIGMA_V2_AT_SUITES_TEST'),s.id):0;return {s,dates,active:a,related,cycle};}
function token(crypto=root.crypto){if(!crypto?.getRandomValues)throw Error('Génération sécurisée indisponible : utilisez HTTPS.');return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
function validLink(value,jeton){let u;try{u=new URL(value);}catch{throw Error('Lien Grist non calculé. Actualisez.');}if(u.protocol!=='https:'||u.username||u.password||!u.pathname.endsWith('/p/80')||u.searchParams.get('Sigma_')!==jeton||u.searchParams.get('style')!=='singlePage'||u.searchParams.getAll('Sigma_').length!==1)throw Error('Lien Grist inattendu : aucun lien communiqué.');return u.href;}
// Toutes les versions de la même transmission, même cycle. Une valeur illisible est bloquante.
function occupiedCycle(related,cycle,except=0){
 if(!Array.isArray(related)||!positive(cycle))throw Error('Historique des dépôts indisponible.');
 return related.filter(r=>r.id!==except&&(r.Cycle_Suite||1)===cycle&&(typeof r.Reponse_JSON!=='string'||r.Reponse_JSON!==''||!!r.Date_Reponse));
}
async function issue(api,kind,actor,expected,end,previous,legacyFollow=false){
 // Q26 : toute nouvelle invitation AT suit les versions validées ; une rotation ne modifie jamais la portée existante.
 if(legacyFollow&&(kind!=='at'||previous))throw Error('Le suivi évolutif ne concerne que les nouvelles invitations AT.');
 const c=await context(api,kind,actor,expected),current=c.active;
 const follow=kind==='at'&&!current;
 if((current?.id||0)!==(previous?.id||0)||current&&current.Jeton!==previous.Jeton)throw Error('Invitation modifiée. Actualisez.');
 if(kind==='at'&&((expected.cycle&&expected.cycle!==c.cycle)||current&&C.cycle(current)!==c.cycle||occupiedCycle(c.related,c.cycle,current?.id||0).length>0))throw Error('Cycle modifié ou dépôt déjà reçu : vérifiez le suivi avant une nouvelle invitation.');
 if(current&&typeof current.Suivre_Rapport_AT!=='boolean')throw Error('Portée de l’invitation non confirmée.');
 if(current?.Precedent_AT_Id)throw Error("Lien relayé : révoquez-le pour changer sa clé.");
 if(current&&(current.Reponse_JSON!==''||current.Date_Reponse))throw Error('Dépôt déjà reçu ou état incertain : rapprochement requis avant renouvellement.');
 if(current&&current.Acces_Valide_ACL!==true)throw Error('Invitation non valide : révoquez-la avant de recréer.');
 if(current)end=dateKey(current.Date_Expiration);
 if(end<today()||c.dates.end&&end>c.dates.end)throw Error('Date de fin incompatible avec la consultation.');
 const jeton=token();
 if(current)await api.applyUserActions([['UpdateRecord',TABLE,current.id,{Jeton:jeton}]]);
 else await api.applyUserActions([['AddRecord',TABLE,null,{Consultation_Id:kind==='declarant'?expected.id:0,Transmission_Id:kind==='at'?expected.id:0,Email_Confirme:expected.email,Actif:true,Date_Expiration:epoch(end),Version_Cible:expected.version,...(kind==='at'?{Cycle_Suite:c.cycle,...(follow?{Suivre_Rapport_AT:true}:{})}:{}),Jeton:jeton}]]);
 const a=(await context(api,kind,actor,expected)).active;
 if(!a||a.Suivre_Rapport_AT!==(current?current.Suivre_Rapport_AT:follow)||a.Acces_Valide_ACL!==true||a.Jeton!==jeton||a.Version_Cible!==expected.version||a.Email!==expected.email||kind==='at'&&(C.cycle(a)!==c.cycle||a.Cycle_Suite_Valide_ACL!==true))throw Error('Invitation non confirmée dans Grist. Aucun lien communiqué.');
 return {link:validLink(a.Lien,jeton),active:a};
}
function linkKey(r){return r?.Precedent_AT_Id?r.Cle_Lien_ACL:r?.Jeton;}
function relayPossible(c){const r=c.active;return !!(r&&r.Profil==='at'&&r.Suivre_Rapport_AT===true&&r.Relaye_AT===false&&r.Relais_Eligible_ACL===true&&(r.Acces_Valide_ACL===true||r.Lecture_AT_Courante_ACL===true)&&positive(c.cycle)&&occupiedCycle(c.related,c.cycle,r.id).length===0&&c.cycle===C.cycle(r)+(r.Reponse_JSON?1:0)&&typeof linkKey(r)==='string'&&/^[a-f0-9]{64}$/.test(linkKey(r))&&(r.Version_Cible<c.s.Version_Visible||c.cycle>C.cycle(r)));}
async function relay(api,actor,expected,old){
 const c=await context(api,'at',actor,expected),r=c.active;
 if(!old||!r||old.id!==r.id||old.Jeton!==r.Jeton||linkKey(old)!==linkKey(r)||old.Reponse_JSON!==r.Reponse_JSON||old.Version_Cible!==r.Version_Cible||C.cycle(old)!==C.cycle(r)||dateKey(old.Date_Expiration)!==dateKey(r.Date_Expiration)||expected.cycle!==c.cycle||!relayPossible(c))throw Error('Relais non autorisé ou contexte modifié. Actualisez le suivi.');
 const key=linkKey(r),priorLink=validLink(r.Lien,key),jeton=token();
 if(jeton===key||c.related.some(p=>p.Jeton===jeton))throw Error('Nouveau jeton indisponible.');
 const payload={Consultation_Id:0,Transmission_Id:expected.id,Email_Confirme:expected.email,Actif:true,Date_Expiration:epoch(dateKey(r.Date_Expiration)),Version_Cible:expected.version,Cycle_Suite:c.cycle,Suivre_Rapport_AT:true,Precedent_AT_Id:r.id,Jeton:jeton};
 // Les deux actions doivent être acceptées ensemble par le moteur Grist. En cas d'incertitude, aucun réessai automatique.
 await api.applyUserActions([['UpdateRecord',TABLE,r.id,{Actif:false,Relaye_AT:true}],['AddRecord',TABLE,null,payload]]);
 const after=await context(api,'at',actor,expected),a=after.active,p=after.related.find(x=>x.id===r.id);
 if(!p||p.Actif!==false||p.Relaye_AT!==true||p.Reponse_JSON!==r.Reponse_JSON||p.Version_Cible!==r.Version_Cible||C.cycle(p)!==C.cycle(r)||!a||a.id===r.id||a.Precedent_AT_Id!==r.id||a.Jeton!==jeton||a.Cle_Lien_ACL!==key||a.Suivre_Rapport_AT!==true||a.Relaye_AT!==false||a.Creation_Relais_ACL!==true||a.Acces_Valide_ACL!==true||a.Cycle_Suite_Valide_ACL!==true||a.Reponse_JSON!==''||a.Version_Cible!==expected.version||a.Email!==expected.email||C.cycle(a)!==c.cycle||dateKey(a.Date_Expiration)!==dateKey(r.Date_Expiration)||after.cycle!==c.cycle)throw Error('Relais non confirmé. Actualisez avant toute autre action.');
 const link=validLink(a.Lien,key);if(link!==priorLink)throw Error('Lien différent : relais non confirmé.');
 return {link,active:a};
}
async function revoke(api,kind,actor,expected,old){
 const c=await context(api,kind,actor,expected);if(!old||c.active?.id!==old.id||c.active.Jeton!==old.Jeton)throw Error('Invitation modifiée. Actualisez.');
 await api.applyUserActions([['UpdateRecord',TABLE,old.id,{Actif:false}]]);
 const after=await fetch(api,TABLE);if(!after.some(r=>r.id===old.id&&r.Actif===false))throw Error('Révocation non confirmée. Actualisez.');
}
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
function btn(text,fn){const b=el('button',text,'btn btn-light');b.type='button';b.addEventListener('click',fn);return b;}
function labelled(text,control){const l=el('label',text);l.append(control);return l;}
function copyField(label,value,host,verify){root.SigmaInvitationLink.mount(host,{label,value,verify});}
// Présentation uniquement : même ensemble de réponses que le panneau historique.
function groupResponses(related,version,cycle=0){
 const current=[],previous=[];
 for(const r of related){
  if(r.Reponse_Valide_ACL!==true||typeof r.Reponse_Resume!=='string'||!r.Reponse_Resume.trim())continue;
  const item={id:r.id,version:r.Version_Cible,summary:r.Reponse_Resume,cycle:C?.cycle(r)||0};
  (r.Version_Cible===version&&(!cycle||item.cycle===cycle)?current:previous).push(item);
 }
 for(const a of [current,previous])a.sort((x,y)=>y.id-x.id);
 return {current,previous};
}
// Date de dépôt stockée dans Grist : affichage informatif, pas preuve de signature.
function responseDate(value){
 if(Array.isArray(value)&&['d','D'].includes(value[0]))value=value[1];
 if(typeof value!=='number'||!Number.isFinite(value)||value<=0)return '';
 const d=new Date(value*1000);if(!Number.isFinite(d.getTime()))return '';
 return new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'short'}).format(d);
}
function reviewEntry(item,record,kind,isCurrent,ambiguous,comparison,expected,prise){
 const detail=el('details',undefined,'sigma-invite-review');detail.append(el('summary','Préparer le rapprochement'));
 const stamp=responseDate(record?.Date_Reponse);
 if(kind==='at'&&record&&Array.isArray(prise?.register)&&Array.isArray(comparison?.suites)&&root.SigmaPriseEnCharge?.registerState(prise.register,record)==='registered'){
  const r=root.SigmaPriseEnCharge.related(prise.register,record.id)[0],matches=comparison.suites.filter(s=>s.Prise_Externe_Id===r.id&&s.Origine==='Dépôt AT externe repris par RC');
  if(matches.length===1)detail.append(el('p','Dépôt repris dans le suivi officiel V'+matches[0].Version+' par un RC — voir l’historique des suites.','sigma-invite-success'));
 }
 detail.append(el('p','Date de dépôt enregistrée : '+(stamp?stamp+' (Paris)':'non disponible'),'hint'),
 el('p','Cette fiche est une aide à la lecture. Elle ne modifie aucun statut et ne prouve ni l’identité du porteur ni l’intégrité de l’horodatage.','hint'));
 if(kind!=='at'&&root.SigmaDepotInfo)detail.append(el('p',root.SigmaDepotInfo.label(root.SigmaDepotInfo.consent(record)),'hint'));
 if(!isCurrent){
  detail.append(el('p','Version historique : conserver la version source, ne pas reporter cet avis sur la version courante.','sigma-invite-warning'));
  if(kind==='at'&&record&&C.cycle(record)===expected.cycle&&!ambiguous&&comparison&&prise&&root.SigmaATRapprochement&&typeof comparison.first==='function'&&comparison.first(record,expected,prise.register,prise.related,false)){
   try{const projection=root.SigmaATRapprochement.compare(record,{...expected,version:record.Version_Cible},comparison.latest);root.SigmaATRapprochement.render(detail,projection);detail.append(el('p','Dépôt du rapport V'+record.Version_Cible+' pris en charge dans le registre. Reprise fidèle possible : ce n’est pas une réponse au rapport V'+expected.version+'.','hint'),btn('Reprendre le dépôt historique du rapport V'+record.Version_Cible,()=>{if(detail.isConnected)comparison.first(record,expected,prise.register,prise.related,true);}));}catch{detail.append(el('p','Comparaison historique indisponible.','hint'));}
  }
  if(kind==='at'&&record&&C.cycle(record)===expected.cycle&&!ambiguous&&prise&&root.SigmaATRapprochement&&typeof comparison?.claimHistorical==='function'&&comparison.claimHistorical(record,expected,prise.register,prise.related,'Contrôle préalable',false)){
   try{const projection=root.SigmaATRapprochement.compare(record,{...expected,version:record.Version_Cible},comparison.latest);root.SigmaATRapprochement.render(detail,projection);const label=el('label','Motif de prise en charge historique (obligatoire)'),text=el('textarea');text.maxLength=2000;text.rows=3;label.append(text);const take=btn('Prendre en charge le dépôt historique du rapport V'+record.Version_Cible,()=>{if(detail.isConnected&&text.value.trim())comparison.claimHistorical(record,expected,prise.register,prise.related,text.value,true);});take.disabled=true;text.addEventListener('input',()=>{take.disabled=!text.value.trim()||text.value.length>2000;});detail.append(el('p','Dépôt reçu avant la republication. La prise en charge enregistrera votre motif et sa date réelle ; elle ne vaut pas suite officielle ni réponse au nouveau rapport.','hint'),label,take);return detail;}catch{detail.append(el('p','Comparaison historique indisponible.','hint'));}
  }
  if(record&&prise&&root.SigmaPriseEnCharge)root.SigmaPriseEnCharge.mount(detail,{...prise,record,expected,kind,isCurrent,ambiguous,checks:[]});return detail;
 }
 if(ambiguous)detail.append(el('p','Plusieurs réponses concernent cette version : rapprocher chaque dépôt du document et de son destinataire, sans présumer lequel est définitif.','sigma-invite-warning'));
 if(kind==='at'&&root.SigmaATRapprochement&&comparison){
  try{const projection=root.SigmaATRapprochement.compare(record,expected,comparison.latest);root.SigmaATRapprochement.render(detail,projection);
   if(!ambiguous&&['first','compare','legacy'].includes(projection.kind)&&typeof comparison.first==='function'&&prise&&comparison.first(record,expected,prise.register,prise.related,false)){const b=btn(expected.cycle===1?'Enregistrer le premier suivi AT repris du dépôt':'Enregistrer la suite AT V'+expected.cycle+' reprise du dépôt',()=>{if(detail.isConnected)comparison.first(record,expected,prise.register,prise.related,true);});detail.append(b,el('p','Reprise fidèle du dépôt, au nom du RC connecté. Aucun changement de mesure ni attribution à l’AT.','hint'));}
   if(!ambiguous&&typeof comparison.prepare==='function'&&projection.kind==='compare'&&!projection.changes.some(c=>c.kind==='absent'))detail.append(el('p','Ce dépôt doit être rapproché avant une nouvelle suite ou une rectification interne indépendante.','hint'));
  }catch{detail.append(el('p','Rapprochement structuré indisponible. Le résumé du dépôt reste consultable.','hint'));}
 }
 const items=kind==='at'?['Vérifier le destinataire et la version du rapport.','Rapprocher chaque mesure, son état et sa date des éléments de la mission.','Vérifier les observations et l’information du personnel victime.']:['Vérifier le destinataire et la version du compte rendu.','Confirmer l’avis et les éventuelles demandes de correction avec le déclarant.','Distinguer cet avis d’une signature ou d’une décision nominative.'];
 const checklist=el('div',undefined,'sigma-invite-checklist');checklist.append(el('p','Repères de vérification — non enregistrés','hint'));
 const counter=el('p','0 / '+items.length+' points relus','hint');counter.setAttribute('role','status');const controls=[];
 for(const label of items){const line=el('label');const c=el('input');c.type='checkbox';controls.push(c);line.append(c,el('span',label));checklist.append(line);c.addEventListener('change',()=>{counter.textContent=controls.filter(x=>x.checked).length+' / '+items.length+' points relus';});}
 checklist.append(counter);detail.append(checklist,el('p','Après rapprochement, utiliser uniquement les actions métier déjà disponibles et autorisées. Aucun report automatique.','hint'));if(record&&prise&&root.SigmaPriseEnCharge)root.SigmaPriseEnCharge.mount(detail,{...prise,record,expected,kind,isCurrent,ambiguous,checks:controls});return detail;
}
function responseHistory(related,version,active,kind,comparison,expected,prise){
 const groups=groupResponses(related,version,kind==='at'?expected.cycle:0),section=el('section',undefined,'sigma-invite-history');
 section.append(el('h5','Réponses externes reçues · document V'+version+(kind==='at'?' · prochaine suite V'+expected.cycle:'')));
 section.append(el('p','Dépôts à vérifier manuellement. Aucun dépôt externe ne constitue une signature, une décision officielle ou une suite métier validée.','hint'));
 const activeReceived=active&&groups.current.some(r=>r.id===active.id);
 const state=active?(activeReceived?'Réponse reçue pour cette invitation — à vérifier':typeof active.Reponse_JSON!=='string'?'État du dépôt non disponible — actualiser et vérifier':active.Reponse_JSON?'Dépôt présent, résumé non confirmé — actualiser et vérifier':active.Acces_Valide_ACL===true?'Invitation active : aucune réponse déposée':active.Lecture_AT_Courante_ACL===true?'Rapport courant consultable — ancien cycle de dépôt fermé':'Invitation suspendue ou expirée : aucune réponse déposée'):'Aucune invitation active';
 section.append(el('p',state,'sigma-invite-state'));
 function card(r){const c=el('div',undefined,'sigma-invite-response');c.append(el('strong','Invitation '+r.id+' · version '+(positive(r.version)?r.version:'non renseignée')+(kind==='at'?' · suite V'+r.cycle:'')),el('p',r.summary),el('small','Auteur : porteur du lien, identité non authentifiée.'),reviewEntry(r,related.find(x=>x.id===r.id),kind,r.version===version&&(kind!=='at'||r.cycle===expected.cycle),groups.current.length>1||(kind==='at'&&occupiedCycle(related,expected.cycle,r.id).length>0),comparison,expected,prise));return c;}
 const current=el('details');current.open=true;current.append(el('summary','Cycle courant — '+groups.current.length+' réponse(s) à vérifier'));
 if(!groups.current.length)current.append(el('p','Aucune réponse confirmée pour cette version.','hint'));
 for(const r of groups.current)current.append(card(r));section.append(current);
 if(groups.previous.length){const hist=el('details');hist.append(el('summary','Autres cycles ou versions — '+groups.previous.length+' réponse(s) historique(s)'));hist.append(el('p','Ne pas utiliser ces réponses comme avis sur la version courante, y compris si leur version n’est pas renseignée.','hint'));for(const r of groups.previous)hist.append(card(r));section.append(hist);}
 return section;
}
function mount(parent,api,{kind,actor,id,recipient,version,allowed=()=>true,comparison}){
 if(!positive(id)||!email(actor)||!email(recipient)||!positive(version)||!allowed())return;
 const expected={id,email:recipient,version},box=el('section',undefined,'sigma-invite');
 box.append(el('h4',kind==='declarant'?'Lien expérimental sans compte — déclarant (TEST)':'Lien expérimental AT (TEST)'),el('p','Réservé aux données fictives. Le lien seul ne vérifie pas l’identité ; conserver le partage nominatif Grist. Aucun accès public.','hint'));
 const status=el('p',undefined,'hint'),contents=el('div');status.setAttribute('role','status');let busy=false,seq=0;const alive=()=>box.isConnected&&allowed();
 const verifyLink=(snapshot,value)=>async()=>{
  if(busy||!alive())throw Error('Contexte modifié.');
  const gen=seq, fresh=await context(api,kind,actor,expected);
  if(busy||gen!==seq||!alive())throw Error('Contexte modifié.');
  return root.SigmaInvitationLink.confirm({snapshot,fresh:fresh.active,value,key:linkKey,dateKey,today,validLink,allowDrift:true});
 };
 const refresh=async()=>{if(busy||!alive())return;const gen=++seq;busy=true;contents.replaceChildren();status.textContent='Vérification de l’accès…';try{
  const c=await context(api,kind,actor,expected);if(gen!==seq||!alive())return;const current=c.active;expected.cycle=c.cycle;
  status.textContent=current?(current.Acces_Valide_ACL?'Invitation active — fin '+dateKey(current.Date_Expiration):current.Lecture_AT_Courante_ACL===true?'Lien de consultation toujours actif — ancien dépôt fermé':'Invitation suspendue ou expirée'):'Aucune invitation active';
  const date=el('input');date.type='date';date.required=true;date.min=today();if(c.dates.end)date.max=c.dates.end;date.value=current?dateKey(current.Date_Expiration):c.dates.defaultEnd;date.disabled=!!current;
  contents.append(el('p',recipient,'sigma-invite-recipient'),labelled('Valable jusqu’au',date));if(kind==='at')contents.append(el('p','Prochaine suite officielle : V'+c.cycle+(current?' · invitation active : suite V'+C.cycle(current):''),'hint'));
  if(current?.Acces_Valide_ACL===true||current?.Lecture_AT_Courante_ACL===true){try{const value=validLink(current.Lien,linkKey(current));copyField('Lien de consultation privé',value,contents,verifyLink(current,value));}catch(e){contents.append(el('p',e.message,'hint'));}}
  if(kind==='at'&&!current){contents.append(el('p','Suivi automatique des rapports validés (Q26) : le même lien permet de consulter les nouvelles versions autorisées pendant la mission et jusqu’à son échéance. Après changement de version, le dépôt reste fermé jusqu’au relais explicite par le RC. Un dépôt non intégré empêche le relais.','hint'));}else if(kind==='at'&&current?.Suivre_Rapport_AT===true){contents.append(el('p','Lien de consultation évolutif : révocation ou échéance ferme également la consultation des rapports suivants.','hint'));}else if(kind==='at'&&current){contents.append(el('p',current.Suivre_Rapport_AT===false?'Ancien lien limité à sa version : le renouvellement ne change pas sa portée. Pour activer le suivi automatique, vérifier les dépôts, révoquer puis créer une nouvelle invitation ; le lien sera différent.':'Portée du lien non confirmée. Actualisez avant toute opération.','hint'));}
  if(kind==='declarant'&&root.SigmaEmpreinteDocument){
   const H=root.SigmaEmpreinteDocument;
   const technical=el('details',undefined,'sigma-invite-technical');technical.append(el('summary','Contrôles techniques du document (facultatifs)'));contents.append(technical);
   H.mount(technical,{expected:H.consultation(c.s),read:async()=>H.consultation((await context(api,kind,actor,expected)).s),alive:()=>technical.open&&gen===seq&&alive()});
   root.SigmaReferenceCR?.mount(technical,{expected:H.consultation(c.s),read:async()=>H.consultation((await context(api,kind,actor,expected)).s),alive:()=>technical.open&&gen===seq&&alive()});
  }
  let register=null;try{if(root.SigmaPriseEnCharge)register=await root.SigmaPriseEnCharge.fetch(api);}catch{/* Le panneau historique reste disponible. */}if(gen!==seq||!alive())return;
  contents.append(responseHistory(c.related,version,current,kind,comparison,expected,{api,actor,register,related:c.related,refresh:async()=>{const fresh=await context(api,kind,actor,expected);if(kind==='at'&&occupiedCycle(fresh.related,fresh.cycle).length>1)throw Error('Plusieurs dépôts du même cycle : rapprochement requis.');return fresh;},alive,onComplete:()=>{if(alive())refresh();}}));
  const actions=el('div',undefined,'sigma-invite-actions');
  const conflicts=kind==='at'?occupiedCycle(c.related,c.cycle,current?.id||0):[];
  const pendingPrevious=kind==='at'?occupiedCycle(c.related,c.cycle).filter(r=>r.Version_Cible!==version):[];
  if(pendingPrevious.length){const eligible=pendingPrevious.length===1&&typeof comparison?.first==='function'&&comparison.first(pendingPrevious[0],expected,register,c.related,false);const notice=el('div',undefined,'sigma-invite-state');notice.setAttribute('role','alert');notice.append(el('strong','Dépôt antérieur non rapproché — nouveau dépôt bloqué'),el('p','Suite V'+c.cycle+' : '+pendingPrevious.map(r=>'rapport V'+(positive(r.Version_Cible)?r.Version_Cible:'?')+' (invitation '+r.id+')').join(', ')+'. Le dépôt initial est conservé. Ne pas le réattribuer au rapport courant. '+(eligible?'Une reprise fidèle est proposée dans « Autres cycles ou versions », après vérification par le RC.':(pendingPrevious.length===1&&typeof comparison?.claimHistorical==='function'&&comparison.claimHistorical(pendingPrevious[0],expected,register,c.related,'Contrôle préalable',false)?'Une prise en charge historique motivée est proposée dans « Autres cycles ou versions ».':'Rapprochement métier à arbitrer : aucune reprise historique vérifiable proposée.'))+' La création d’une suite nominative ou d’une rectification interne indépendante du même cycle est également bloquée.'));contents.append(notice);}
  if(kind==='at'&&occupiedCycle(c.related,c.cycle).length&&!pendingPrevious.length){const notice=el('div',undefined,'sigma-invite-state');notice.setAttribute('role','alert');notice.append(el('strong','Dépôt externe du cycle en attente de rapprochement'),el('p','La création d’une suite nominative ou d’une rectification interne indépendante du même cycle est bloquée. Utiliser uniquement la reprise fidèle du dépôt si elle est éligible.'));contents.append(notice);}
  const canIssue=kind!=='at'||(conflicts.length===0&&(!current||C.cycle(current)===c.cycle));
  if(canIssue&&(!current||current.Acces_Valide_ACL===true&&!current.Reponse_JSON&&!current.Precedent_AT_Id))actions.append(btn(current?'Renouveler le lien (ancien invalidé)':'Créer le lien de consultation',async()=>{
    if(busy||!alive()||!date.reportValidity()||!confirm(current?'Renouveler ce lien TEST sans changer sa portée ni son échéance ? L’ancien lien sera invalidé.':kind==='at'?'Créer un accès TEST suivant automatiquement les nouvelles versions validées de la même mission, avec relais explicite du dépôt par le RC ? Le lien est un secret transmissible, pas une preuve d’identité.':'Créer un accès TEST à cette version uniquement ? Le lien est un secret transmissible, pas une preuve d’identité.'))return;
    busy=true;contents.querySelectorAll('button,input').forEach(e=>e.disabled=true);try{const r=await issue(api,kind,actor,expected,date.value,current);if(alive()){contents.replaceChildren(el('p','Invitation confirmée dans Grist.','sigma-invite-success'));copyField('Lien individuel privé',r.link,contents,verifyLink(r.active,r.link));contents.append(el('p','Lien réservé à la recette autorisée sur copie fictive. Ne pas activer de partage public. Le transport externe sans compte reste à approuver.','hint'),btn('Actualiser',refresh));status.textContent='Lien créé.';}}catch(e){if(alive()){contents.replaceChildren(btn('Actualiser',refresh));status.textContent='Invitation non confirmée : '+String(e.message||e);}}finally{busy=false;}
  }));
  if(kind==='at'&&relayPossible(c))actions.append(btn('Ouvrir le dépôt courant avec le même lien',async()=>{
    if(busy||!alive()||!confirm('Clore l’ancien dépôt et ouvrir le dépôt du rapport courant avec le même lien, sans changer l’échéance ? Le lien reste un secret transmissible.'))return;
    busy=true;contents.querySelectorAll('button,input').forEach(e=>e.disabled=true);
    try{const r=await relay(api,actor,expected,current);if(alive()){contents.replaceChildren(el('p','Relais confirmé dans Grist.','sigma-invite-success'));copyField('Même lien individuel privé',r.link,contents,verifyLink(r.active,r.link));contents.append(btn('Actualiser',refresh));status.textContent='Nouveau dépôt ouvert.';}}
    catch(e){if(alive()){contents.replaceChildren(btn('Actualiser',refresh));status.textContent='Relais non confirmé : '+String(e.message||e);}}finally{busy=false;}
  }));
  if(kind==='at'&&current&&!relayPossible(c)&&(!canIssue||current.Lecture_AT_Courante_ACL===true))contents.append(el('p','Relais indisponible : vérifiez le suivi et les dépôts non intégrés. Aucune reprise automatique.','hint'));
  if(current?.Precedent_AT_Id)contents.append(el('p','Pour changer la clé de ce lien relayé, révoquez-le puis créez une invitation distincte.','hint'));
  if(current)actions.append(btn('Révoquer le lien',async()=>{if(busy||!alive()||!confirm('Révoquer le lien externe ? Le partage Grist nominatif n’est pas modifié.'))return;busy=true;contents.querySelectorAll('button,input').forEach(e=>e.disabled=true);try{await revoke(api,kind,actor,expected,current);status.textContent='Révocation confirmée dans Grist.';}catch(e){status.textContent='Révocation non confirmée : '+String(e.message||e);}finally{busy=false;if(alive())contents.replaceChildren(btn('Actualiser',refresh));}}));
  actions.append(btn('Actualiser',refresh));contents.append(actions);
 }catch(e){if(alive()){status.textContent=String(e.message||e);contents.append(btn('Réessayer',refresh));}}finally{busy=false;}};
 contents.append(btn('Gérer le lien de consultation',refresh));box.append(status,contents);parent.append(box);
}
const api={rows,verifySource,actor,context,issue,revoke,relay,relayPossible,occupiedCycle,linkKey,token,validLink,dateKey,epoch,mount,groupResponses,responseDate};if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaPortailInvitations=api;
})(typeof window==='undefined'?globalThis:window);
