/* SIGMA R12.45.93 TEST — missions AT indépendantes. */
/* R12.41.0 TEST — interface commune des rapports. Aucun droit accordé par le JS. */
(function(root){'use strict';const M=root.SigmaCircuitRapport,G=root.SigmaRapportGrist;if(!M||!G)return;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const stamp=v=>Number.isFinite(v)&&v>0?new Date(v*1000).toLocaleString('fr-FR'):'Date indisponible';
const button=(label,action,primary=false)=>{const b=el('button',label,primary?'btn btn-primary':'btn btn-light');b.type='button';b.addEventListener('click',action);return b;};
const label=(title,control)=>{const l=el('label',title);l.append(control);return l;};
const section=(title,cls='sigma-block sigma-block-soft')=>{const s=el('section',undefined,cls);if(title)s.append(el('h4',title));return s;};
const entry=(title,lines=[])=>{const item=el('div',undefined,'sigma-entry');if(title)item.append(el('p',title,'sigma-entry-title'));for(const line of lines){if(line)item.append(el('p',line));}return item;};
// Shared field model: values only, no user HTML and no author/id editable in the form.
function correctionForm(last,submit){
 const form=el('form');form.className='sigma-suite-correction';form.append(el('h5','Rectifier le suivi dans une nouvelle version'),el('p','La demande de correction est déjà enregistrée. Les valeurs précédentes seront conservées.','hint'));
 window.SigmaATSuiviForm.mount(form,last,{label:'Enregistrer la rectification',onSave:input=>{if(confirm('Enregistrer cette rectification, visible par l’AT ?'))submit(input);}});return form;
}
// R12.18 : lien authentifié, aucune donnée du dossier ni jeton dans le courriel.
function atMailDraft(email,baseUrl,referrer){
 if(typeof email!=='string'||email.length>254||!/^[a-z0-9.!#$&'*+\-\/=_^`{|}~]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)||email==='anon@getgrist.com')throw Error('Destinataire invalide.');
 const endpoint=new URL(baseUrl),origin=referrer?new URL(referrer):endpoint;
 const doc=endpoint.pathname.match(/^(.*?)\/api\/docs\/([a-z0-9_-]+)(?:\/|$)/i);
 if(!doc||origin.protocol!=='https:'||endpoint.protocol!=='https:')throw Error('Lien Grist sécurisé indisponible.');
 const org=doc[1].match(/\/o\/[a-z0-9_-]+/i)?.[0]||'';
 const link=new URL(org+'/doc/'+doc[2]+'/p/64',origin.origin);link.searchParams.set('style','singlePage');
 const subject='SIGMA – Un rapport est disponible dans votre espace';
 const body=['Bonjour,','','Un rapport validé est disponible dans votre espace sécurisé SIGMA.','Connectez-vous avec l’adresse destinataire de ce message pour le consulter et renseigner les suites données.',link.href,'','Bien cordialement,'].join('\r\n');
 return {email,subject,body,href:'mailto:'+encodeURIComponent(email).replace('%40','@')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)};
}
function atMailEligible(c,t){return M.transmissionActor(c.dossier,c.actor)&&c.report.Etat_Circuit_ACL===M.STATES.APPROVED&&c.report.Version_Courante_ACL===true&&M.gate(c.dossier)&&t.Mission_Active_ACL===true&&t.Mission_Terminee_ACL===false&&Number.isSafeInteger(t.Rapport_Initial_Id)&&t.Rapport_Initial_Id>0&&t.Version_Visible===c.report.Version&&t.Titre_Visible===c.report.Titre&&t.Texte_Visible===c.report.Texte;}
async function prepareATMail(api,c,t){const fresh=await G.context(api,c.report.id);const tx=await G.internalTransmissions(api,fresh);const target=tx.find(x=>x.id===t.id);if(!target||target.Destinataire_Email!==t.Destinataire_Email||tx.filter(x=>x.Destinataire_Email===target.Destinataire_Email).length!==1||!atMailEligible(fresh,target))throw Error('Transmission, version ou droits non confirmés. Actualisez.');const {baseUrl}=await api.getAccessToken({readOnly:true,route:{path:'/status',queryParams:[],method:'GET'}});return atMailDraft(target.Destinataire_Email,baseUrl,document.referrer);}
function readOnlyMailField(tag,value){const field=el(tag);field.value=value;field.readOnly=true;if(tag==='textarea')field.rows=7;return field;}
function clear(host){host.querySelector('.sigma-rapport-circuit')?.remove();}
async function mount(host,api,reportId,changed=async()=>{},options={}){clear(host);const box=el('section',undefined,'sigma-rapport-circuit');box.setAttribute('aria-label','Circuit du rapport');const status=el('p','Contrôle du circuit de validation…','hint');status.setAttribute('role','status');box.append(el('h3','Validation et transmission'),status);if(options.before?.parentNode===host)host.insertBefore(box,options.before);else host.append(box);let busy=false;const alive=()=>box.isConnected&&host.contains(box);const execute=async(fn)=>{if(busy||!alive())return;busy=true;for(const b of box.querySelectorAll('button,input,textarea,select'))b.disabled=true;status.textContent='Vérification et enregistrement…';try{await fn();status.textContent='Action confirmée dans Grist.';await changed();}catch(e){status.textContent='Action non confirmée. Actualisez avant toute nouvelle tentative. '+String(e?.message||e);}finally{busy=false;if(alive()){const reload=button('Actualiser le circuit',()=>mount(host,api,reportId,changed,options));box.append(reload);}}};
try{if(options.readOnly===true)throw Error('Compte technique : utiliser un compte métier pour les décisions.');const c=await G.context(api,reportId);if(!alive())return;status.textContent=c.report.Etat_Circuit_ACL+(c.report.Version_Courante_ACL===true?' · dernière version':' · version historique');const events=c.events.filter(e=>e.Rapport===reportId).sort((a,b)=>a.Date_Action-b.Date_Action||a.id-b.id);const decisions=section('Décisions sur cette version');
const log=el('details');log.append(el('summary','Historique des décisions ('+events.length+')'));
for(const e of events){log.append(entry(e.Action+' · '+stamp(e.Date_Action)+' · '+e.Auteur_Email,e.Motif?[e.Motif]:[]));}
const actionRow=el('div',undefined,'sigma-rc-actions');
if(G.allowed(c,M.ACTIONS.DIRECT_RC)){decisions.append(el('p','Vous êtes le rédacteur de cette version et responsable habilité de la cellule. Vous pouvez la valider directement, sans vous la soumettre.','hint'));actionRow.append(button('Valider directement mon rapport',()=>{if(confirm('Valider votre propre version en tant que RC ? Cette décision est historisée. Si une mission AT est déjà active, cette version deviendra consultable par son destinataire. Aucun courriel automatique.'))execute(()=>G.act(api,c,M.ACTIONS.DIRECT_RC));},true));}
if(!G.allowed(c,M.ACTIONS.DIRECT_RC)&&G.allowed(c,M.ACTIONS.SUBMIT))actionRow.append(button('Soumettre le rapport au RC',()=>{if(confirm('Soumettre cette version au RC ? Le RC pourra la compléter par une nouvelle version ; cette version restera dans l’historique.'))execute(()=>G.act(api,c,M.ACTIONS.SUBMIT));},true));

if(G.allowed(c,M.ACTIONS.SELF_APPROVE_RC)){
 decisions.append(el('p','Vous validez votre propre version en tant que responsable de cellule. Cette décision distincte sera inscrite dans le journal.','hint'));
 actionRow.append(button('Valider ma version en tant que RC',()=>{if(confirm('Valider votre propre version en tant que RC ? Si une mission AT est déjà active, cette version validée deviendra consultable par son destinataire. Aucun courriel ne sera envoyé automatiquement.'))execute(()=>G.act(api,c,M.ACTIONS.SELF_APPROVE_RC));},true));
}
if(G.allowed(c,M.ACTIONS.SELF_APPROVE)){
 const note=el('p','Vous êtes responsable de cellule et référent de ce dossier. Votre validation personnelle sera inscrite dans l’historique.','hint');
 decisions.append(note);
 actionRow.append(button('Valider en tant que RC référent',()=>{if(confirm('Valider votre propre rapport en tant que responsable de cellule référent ? Cette décision sera historisée. Si une mission AT est déjà active, cette version validée deviendra consultable par son destinataire. Aucun courriel automatique.'))execute(()=>G.act(api,c,M.ACTIONS.SELF_APPROVE));},true));
}
if(actionRow.childElementCount)decisions.append(actionRow);
if(G.allowed(c,M.ACTIONS.APPROVE)){
 const approveRow=el('div',undefined,'sigma-rc-actions');
 approveRow.append(button('Valider cette version',()=>{if(confirm('Valider définitivement cette version du rapport ? Si une mission AT est déjà active, cette version validée deviendra consultable par son destinataire. Aucun courriel automatique.'))execute(()=>G.act(api,c,M.ACTIONS.APPROVE));},true));
 decisions.append(approveRow);
 const reason=el('textarea');reason.maxLength=2000;reason.rows=4;reason.required=true;
 const rejectBlock=section('Demande de correction');
 rejectBlock.append(el('p','Cette demande sera enregistrée dans l’historique avant retour vers l’écoutant référent.','hint'),label('Motif de la demande de correction',reason));
 const rejectActions=el('div',undefined,'sigma-inline-actions');
 rejectActions.append(button('Demander une correction',()=>{if(!reason.value.trim()||!reason.reportValidity())return;execute(()=>G.act(api,c,M.ACTIONS.REJECT,reason.value));}));
 rejectBlock.append(rejectActions);
 decisions.append(rejectBlock);
}
if(c.report.Etat_Circuit_ACL===M.STATES.REJECTED&&(c.actor===c.report.Createur_Email||c.actor===c.dossier.EC_Email||c.rcEmails.includes(c.actor)||c.dossier.Delegues_Cycle_ACL?.includes(c.actor))){
 const last=events.filter(e=>e.Action===M.ACTIONS.REJECT).at(-1);
 const rejected=section('Correction demandée');
 if(last?.Motif)rejected.append(el('p',last.Motif));
 rejected.append(el('p','Créez une nouvelle version à partir du rapport actuel, puis soumettez-la au RC.','hint'));
 decisions.append(rejected);
}
decisions.append(log);box.append(decisions);
if(c.actor===c.dossier.EC_Email||c.rcEmails.includes(c.actor)||c.dossier.Delegues_Cycle_ACL?.includes(c.actor)){
 const tx=await G.internalTransmissions(api,c);if(!alive())return;
 const txSection=section('Transmissions aux autorités chargées du traitement ('+tx.length+')');
 for(const t of tx){const mission=section('Mission '+t.Identifiant_Transmission);txSection.append(mission);mission.append(entry(t.Identifiant_Transmission+' · '+t.Destinataire_Email,[t.Mission_Terminee_ACL?'Mission terminée':t.Mission_Active_ACL?'Mission active · rapport V'+t.Version_Visible:'Accès suspendu']));if(atMailEligible(c,t)){const mailStatus=el('div',undefined,'sigma-block sigma-block-soft');mailStatus.classList.add('hint');mailStatus.setAttribute('role','status');const prepare=button('Préparer le courriel à l’AT',async()=>{if(busy||prepare.disabled||!alive())return;prepare.disabled=true;mailStatus.replaceChildren();try{const draft=await prepareATMail(api,c,t);if(!alive())return;const link=el('a','Ouvrir dans Outlook / messagerie','btn btn-primary');link.href=draft.href;mailStatus.append(link,el('p','Votre messagerie ouvrira un nouveau message avec le destinataire, l’objet et le lien sécurisé. Vérifiez ces informations avant envoi. Le PDF ne peut pas être joint automatiquement.'),label('Destinataire',readOnlyMailField('input',draft.email)),label('Objet',readOnlyMailField('input',draft.subject)),label('Message',readOnlyMailField('textarea',draft.body))); }catch(e){if(alive())mailStatus.textContent='Courriel non préparé : '+String(e?.message||e);}finally{prepare.disabled=false;}},true);const prepareRow=el('div',undefined,'sigma-inline-actions');prepareRow.append(prepare);mission.append(prepareRow,mailStatus,el('p','PDF : utilisez Exporter PDF, puis joignez-le uniquement si votre procédure de sécurité l’autorise. Un fichier envoyé par courriel ne peut plus être révoqué dans SIGMA.','hint'));}const suiteContext=await G.internalSuiteContext(api,c,t.id);const suites=G.suiteSeries(suiteContext,t.id).slice().reverse();if(!alive())return;
const history=el('details');history.append(el('summary','Suites données ('+suites.length+' version(s))'));for(const s of suites){const item=entry('V'+s.Version+' · '+s.Etat+' · '+stamp(s.Date_Action)+' · '+s.Auteur_Email,[(s.Types||[]).filter(x=>x!=='L').join(' ; '),s.Precision_Autre||'',s.Observations||'',s.Information_Victime?'Information du personnel victime : '+s.Information_Victime+' '+(s.Precision_Information||''):''].filter(Boolean));window.SigmaATSuiviForm.appendHistory(item,s);history.append(item);}mission.append(history);const corrections=G.correctionSeries(suiteContext,t.id);if(corrections.length){const log=el('details');log.append(el('summary','Demandes de correction des suites ('+corrections.length+')'));for(const q of corrections){log.append(entry('Suite V'+q.Version_Suite+' · '+q.Etat_Demande+' · '+stamp(q.Date_Action),[q.Motif]));}mission.append(log);}if(G.canRequestCorrection(c,suiteContext)){const why=el('textarea');why.maxLength=2000;why.required=true;why.rows=4;const requestBlock=section('Demander une rectification à l’AT');requestBlock.append(el('p','Le motif sera visible par l’autorité chargée du traitement.','hint'),label('Motif de la demande de correction des suites',why));const requestActions=el('div',undefined,'sigma-inline-actions');requestActions.append(button('Demander une rectification à l’AT',()=>{if(!why.value.trim()||!why.reportValidity())return;if(confirm('Transmettre cette demande à l’autorité chargée du traitement dans SIGMA ?'))execute(()=>G.requestCorrection(api,c,suiteContext,why.value));}));requestBlock.append(requestActions);mission.append(requestBlock);}if(G.canCorrectSuite(c,suiteContext)){
 const holder=el('div');const submit=input=>execute(()=>G.correctSuite(api,c,suiteContext,input));holder.append(correctionForm(suites[0],submit));mission.append(holder);
 }if(t.Mission_Terminee_ACL===false&&(c.actor===c.dossier.EC_Email||c.dossier.Delegues_Cycle_ACL?.includes(c.actor))){const why=el('textarea');why.maxLength=2000;why.required=true;why.rows=3;const closeBlock=section('Fin de mission de l’autorité');closeBlock.append(label('Motif de fin de mission',why));const closeActions=el('div',undefined,'sigma-inline-actions');closeActions.append(button('Clôturer la mission AT',()=>{if(!why.value.trim()||!why.reportValidity())return;if(confirm('Retirer définitivement l’accès de cette autorité au rapport et aux suites ?'))execute(()=>G.closeMission(api,c,t,why.value));}));closeBlock.append(closeActions);mission.append(closeBlock);}}if(c.report.Etat_Circuit_ACL===M.STATES.APPROVED&&c.report.Version_Courante_ACL===true&&M.transmissionActor(c.dossier,c.actor)){
 const recipients=G.recipientOptions(c.dossier,c.actor).filter(r=>!tx.some(t=>t.Destinataire_Email===r.email));
 const openBlock=section('Ajouter une ou plusieurs autorités');
 if(!recipients.length)openBlock.append(el('p','Aucune autre autorité habilitée disponible. Les transmissions historiques restent conservées.','hint'));
 else{
 const group=el('fieldset');group.append(el('legend','Autorités destinataires'));
 const choices=[];for(const r of recipients){const input=el('input');input.type='checkbox';input.value=r.email;choices.push(input);const row=el('label');row.append(input,document.createTextNode(' '+r.label));group.append(row,el('br'));}openBlock.append(group);
 const openActions=el('div',undefined,'sigma-inline-actions');openActions.append(button('Transmettre le rapport aux AT sélectionnées',()=>{const emails=choices.filter(x=>x.checked).map(x=>x.value);if(!emails.length){status.textContent='Sélectionnez au moins une autorité.';return;}if(confirm('Mettre le rapport validé V'+c.report.Version+' à disposition de '+emails.join(', ')+' ? Aucun courriel automatique.'))execute(()=>G.transmitMany(api,c,emails));},true));openBlock.append(openActions);
 }txSection.append(openBlock);
 }else if(!tx.length)txSection.append(el('p','Aucune transmission. Le rapport doit être validé et la version courante.','hint'));box.append(txSection);}
}catch(e){if(alive())status.textContent='Circuit indisponible : '+String(e?.message||e);}}
root.SigmaRapportCircuitUI=Object.freeze({mount,clear,atMailDraft,atMailEligible,prepareATMail});})(window);
