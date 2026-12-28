/* R12.45.137 — contexte explicite pour le paramétrage ; autres parcours inchangés. */
/* SIGMA R12.45.96 TEST — base .90, avis experts et notifications de session. ACL Grist souveraines. */
'use strict';(function(){
const UX=window.SigmaErgonomie;
const C=window.SigmaEspaceCore,E=window.SigmaEntretiensCore,$=id=>document.getElementById(id);
const state={dossiers:null,entretiens:null,cr:null,rapports:null,rc:null,rcCibles:null,rcDemandes:null,cellules:null,habilitations:null,affectations:null,rdv:null,rdvHist:null,faits:null,discriminations:null,rcHabilitations:null,habJournal:null,adminsCentraux:null,dossierPartages:null},ui={busy:false,tab:'accueil',selected:null,report:null,detailTab:"synthese",document:null,centralAllowed:false,techOwner:false};
const METIER_TABLES={anonTransmissions:'SIGMA_V2_TRANSMISSIONS_ANONYMES_TEST',transferProofs:'SIGMA_V2_TRANSFERTS_PREUVES_TEST',transferRequests:'SIGMA_V2_TRANSFERTS_DEMANDES_TEST',entites:'SIGMA_ENTITES',cellules:'SIGMA_CELLULES',habilitations:'SIGMA_V2_EC_HABILITATIONS_TEST',affectations:'SIGMA_V2_AFFECTATIONS_TEST',rdv:'SIGMA_V2_RENDEZ_VOUS_TEST',rdvHist:'SIGMA_V2_RDV_HISTORIQUE_TEST',faits:'SIGMA_V2_FAITS_TEST',discriminations:'SIGMA_V2_FAITS_DISCRIMINATION_TEST',rcHabilitations:'SIGMA_V2_RC_HABILITATIONS_TEST',habJournal:'SIGMA_V2_HABILITATIONS_JOURNAL_TEST',corrections:'SIGMA_V2_DOSSIERS_HISTORIQUE_TEST',membres:'SIGMA_MEMBRES_CELLULE',membresHist:'SIGMA_V2_MEMBRES_HISTORIQUE_TEST'};
const expertAvis=window.SigmaAvisExperts.create(window.SigmaExpertsCore);
const replyUI=window.SigmaReponsesExperts.create(window.SigmaExpertsCore);
function expertAvisContext(){return {actor:!ui.techOwner&&!ui.centralAllowed&&roleNavigation().dossiers?shareIdentity():'',dossiers:Array.isArray(state.dossiers)?state.dossiers:null};}
function opinionLabel(n){return n+' avis non lu'+(n>1?'s':'');}
function opinionBadge(id){const b=node('span','sigma-opinion-badge');b.dataset.opinionCaseId=String(id);const n=expertAvis.count(id);b.hidden=!(n>0);b.textContent=n>0?opinionLabel(n):'';return b;}
function opinionButton(text,fn){const b=node('button','btn btn-light',text);b.type='button';b.addEventListener('click',fn);return b;}
function renderExpertAvisPane(d){const host=$('dossier-avis-experts');if(!host)return;host.replaceChildren();if(!d||ui.tab!=='dossiers'||ui.detailTab!=='avis-experts')return;
 const rows=expertAvis.forDossier(d.id);const summary=node('div','sigma-opinion-summary'),controls=node('div','sigma-opinion-actions');
 summary.append(node('strong',null,rows===null?'Avis indisponibles':rows.length+' avis transmis · '+opinionLabel(expertAvis.count(d.id))));controls.append(opinionButton('Actualiser les avis',refreshExpertAvis));if(rows?.some(expertAvis.unread))controls.append(opinionButton('Tout marquer comme lu',()=>{expertAvis.markAll(d.id);syncExpertAvis();}));summary.append(controls);host.append(summary,node('p','hint','Les avis et toutes leurs versions restent conservés dans Grist. Le suivi de lecture est propre à cette session.'));
 if(rows===null){host.append(node('p','hint','La lecture des avis est indisponible ou refusée. Actualisez pour vérifier.'));return;}if(!rows.length){host.append(node('p','hint','Aucun avis accessible pour ce dossier.'));return;}
 const list=node('div','sigma-opinion-list');for(const r of rows){const card=node('article','sigma-opinion-card'+(expertAvis.unread(r)?' is-unread':''));const head=node('div','sigma-opinion-head'),who=node('div');who.append(node('h4',null,r.Expert_Nom||r.Expert_Email||'Experte, expert'),node('p','hint','Version '+String(r.Version||'—')+' · '+window.SigmaExpertsCore.timeLabel(r.Date_Creation)));head.append(who);if(expertAvis.unread(r)){const actions=node('div','sigma-opinion-actions');actions.append(node('span','sigma-opinion-badge','Non lu'),opinionButton('Marquer comme lu',()=>{expertAvis.mark(r.id);syncExpertAvis();}));head.append(actions);}card.append(head,node('p','sigma-opinion-body',window.SigmaExpertsCore.str(r.Texte)||'Contenu non accessible selon vos habilitations.'));replyUI.render(card,r,expertAvis.responses(),{actor:expertAvisContext().actor,read:window.SigmaExpertsCore.emails(r.Lecteurs_Reponses_ACL).includes(expertAvisContext().actor),write:quickEnabled()&&!ui.busy,api:grist.docApi,active:()=>ui.tab==='dossiers'&&ui.detailTab==='avis-experts'&&selectedDossier()?.id===d.id&&!ui.busy,refresh:refreshExpertAvis});list.append(card);}host.append(list);
}
function syncExpertAvis(){replyUI.sync(expertAvisContext().actor,expertAvis.all());for(const b of document.querySelectorAll('[data-opinion-case-id]')){const n=expertAvis.count(Number(b.dataset.opinionCaseId));b.hidden=!(n>0);b.textContent=n>0?opinionLabel(n):'';}
 const d=selectedDossier(),tab=document.querySelector('nav [data-detail-tab="avis-experts"]');if(tab){const rows=d?expertAvis.forDossier(d.id):null;tab.hidden=!d||!(canOpenDossierExperts(d)||rows?.length);const n=d?expertAvis.count(d.id):0;tab.textContent='Avis des expertes et experts'+(n>0?' ('+n+' non lu'+(n>1?'s':'')+')':'');}
 const home=$('home-expert-opinions'),list=$('home-expert-opinions-list');if(home&&list){list.replaceChildren();const groups=expertAvis.groups();home.hidden=!roleNavigation().dossiers||!expertAvisContext().actor;const total=groups?.reduce((sum,g)=>sum+g.count,0);set($('home-expert-opinions-count'),groups===null?'Indisponible':opinionLabel(total));if(groups===null)list.append(node('p','hint','Lecture des avis indisponible. Actualisez pour vérifier.'));else if(!groups.length)list.append(node('p','hint','Aucun avis non lu dans cette session.'));else for(const g of groups){const line=node('div','sigma-opinion-home-row');line.append(node('span',null,dossierLabel(g.id)+' · '+opinionLabel(g.count)),opinionButton('Voir les avis',()=>showDossier(g.id,'avis-experts')));list.append(line);}}
 renderExpertAvisPane(d);
}
async function refreshExpertAvis(){if(ui.busy||replyUI.busy()||$('reload').disabled)return;await expertAvis.refresh(grist.docApi,expertAvisContext);syncExpertAvis();}
const DOSSIER_PARTAGES_TABLE='SIGMA_V2_DOSSIERS_PARTAGES_TEST';
const CENTRAL_ACCESS_TABLE='SIGMA_V2_UI_ACCES_CENTRAL_TEST';
const CENTRAL_ADMINS_TABLE='SIGMA_V2_ADMINS_CENTRAUX_TEST';
const CELL_ARCHIVE_FIELD='Archivee';
const CELL_DELETE=window.SigmaCellulesSuppression;
const cellActive=c=>c&&c[CELL_ARCHIVE_FIELD]!==true;
const SIGMA_FAITS_TABLE='SIGMA_V2_FAITS_TEST';
const SIGMA_DISCRIMINATION_TABLE='SIGMA_V2_FAITS_DISCRIMINATION_TEST';
const MOTIFS=Object.freeze(['Violences physiques','Violences verbales','Discrimination','Harcèlement moral','Agissement sexiste','Violences sexuelles','Violences intrafamiliales','Non précisé','Hors champ']);
const CRITERES=Object.freeze(['Origine','Sexe','Situation de famille','Grossesse','Apparence physique','Situation économique','État de santé','Handicap','Orientation sexuelle','Identité de genre','Âge','Activités syndicales','Appartenance ethnique','Prétendue race','Religion','Lanceur d’alerte',"Appartenance nationale","Domiciliation bancaire","Opinions politiques","Opinions philosophiques","Caractéristiques génétiques","Mœurs","Patronyme","Lieu de résidence","Perte d’autonomie","Capacité à s’exprimer dans une langue autre que le français"]);
const RC_TABLES={cibles:"SIGMA_V2_RC_AFFECTATIONS_CIBLES_TEST",demandes:"SIGMA_V2_RC_AFFECTATIONS_DEMANDES_TEST"};
const val=(v,def='—')=>v===null||v===undefined||v===''?def:String(v);
function set(el,s){el.textContent=String(s??'');return el;}
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)set(e,text);return e;}
function status(msg,error=false){set($('status'),msg);$('status').className='status'+(error?' error':'');}
function empty(parent,message){parent.appendChild(node('div','empty',message));}
function chip(s){const a=node('span','chip',s);if(s==='Nouveau')a.classList.add('st-new');else if(s==='En cours')a.classList.add('st-progress');else if(s==='Clôturé')a.classList.add('st-closed');return a;}
function item(title,desc,badge,action){const el=document.createElement(action?'button':'div');el.className='record'+(action?' actionable':'');if(action){el.type='button';el.addEventListener('click',action);}const left=node('span','record-main');left.append(node('strong',null,title),node('small',null,desc));el.append(left);if(badge){const right=node('span','record-aside');right.append(chip(badge));el.append(right);}return el;}
function count(data,key){return Array.isArray(data[key])?String(data[key].length):'—';}
function metric(title,count,detail){const el=node('div','metric');el.append(node('span','label',title),node('strong',null,count),node('small',null,detail));return el;}
// Navigation visuelle uniquement : les ACL restent la source des droits.
function syncNavGroups(){
 for(const group of document.querySelectorAll('#nav .nav-group')){
  const visible=[...group.querySelectorAll('[data-tab]')].filter(b=>!b.hidden);
  group.hidden=!visible.length;
 }
}
function bilanWorkflowAllowed(){const actor=shareIdentity();return !ui.techOwner&&!!actor&&Array.isArray(state.bilansGrants)&&state.bilansGrants.some(g=>g.Email===actor&&g.Actuelle_ACL===true&&["PREPARATEUR","VALIDATEUR","PUBLIEUR"].includes(g.Role));}
function roleNavigation(){
 // R12.8 : priorité au profil central dans cet espace ; aucune rubrique de traitement.
 // Ce choix d'interface ne modifie pas les droits serveur Grist.
 if(ui.techOwner===true||ui.centralAllowed===true)return {accueil:false,nouveau:false,dossiers:false,agenda:false,taches:false,entretiens:false,cr:false,rapports:false,'validation-rc':false,'correction-rapport':false,rc:false,pilotage:false,'gestion-ec':false,'gestion-at':false,'gestion-experts':false,organisation:false,composition:false,administration:ui.centralAllowed===true,'archives-central':ui.centralAllowed===true,'archives-rc':!ui.techOwner&&managedRcCells().some(c=>c.Active===true&&((typeof c.Archivage_RC_JSON==='string'&&c.Archivage_RC_JSON.length>0)||(typeof c.Elimination_RC_JSON==='string'&&c.Elimination_RC_JSON.length>0))),'pilotage-national':ui.centralAllowed===true,'stats-param':ui.centralAllowed===true,conventions:false,'documents-dossiers':false,'documents-admin':false,'bilans-workflow':bilanWorkflowAllowed()};
 const cells=Array.isArray(state.cellules)?state.cellules:[];
 const personal=shareIdentity();
 const ec=cells.some(c=>cellActive(c)&&c.Composition_Lecture_UI_ACL===true&&personal&&shareEmails(c.EC_Emails_ACL).includes(personal));
 const rc=managedRcCells().length>0;
 // R12.13 : masquer le module de synthèse TEST tant qu’aucune synthèse identifiée n’est disponible.
 const create=!!authorizedEcCells()?.length;
 // R12.9 : le RC peut aussi être référent de ses propres signalements.
 // Le droit de création exposé par Grist suffit à ouvrir les listes, même vides.
 const readable=create||ec||(Array.isArray(state.dossiers)&&state.dossiers.length>0);
 return {accueil:true,nouveau:create,dossiers:readable,agenda:readable,taches:readable,entretiens:readable,cr:readable,rapports:readable,'validation-rc':rc,'correction-rapport':!rc&&(create||ec),pilotage:rc,rc:rc&&Array.isArray(state.rc)&&state.rc.some(r=>String(r?.Cellule_Code||'').trim().length>0), 'gestion-ec':rc,'gestion-at':rc,'gestion-experts':rc,'archives-rc':managedRcCells().some(c=>c.Active===true&&((typeof c.Archivage_RC_JSON==='string'&&c.Archivage_RC_JSON.length>0)||(typeof c.Elimination_RC_JSON==='string'&&c.Elimination_RC_JSON.length>0))),organisation:orgCells().length>0,conventions:false,composition:false,administration:ui.centralAllowed,'documents-dossiers':false,'documents-admin':false,'bilans-workflow':bilanWorkflowAllowed()};
}
function portalRoles(){const actor=shareIdentity();return window.SigmaPortailProfils.roles({identity:state.identity,actor,central:ui.centralAllowed,owner:ui.techOwner,manager:managedRcCells().length>0||(state.dossiers||[]).some(d=>window.SigmaExpertsCore?.dossierManager(d,actor,state.cellules))});}
function refreshRoleNavigation(){

 const allowed=roleNavigation();if(!allowed.pilotage)window.SigmaBilansHistoriques?.clear($('rc-bilans-historiques'));if(!allowed['pilotage-national'])window.SigmaBilansHistoriques?.clear($('central-bilans-historiques'));if(!allowed['archives-rc'])$('rc-archives')?.replaceChildren();if(!allowed.pilotage){$('rc-pilotage-periode-visible')?.replaceChildren();}if(!allowed.pilotage){for(const id of ['home-anon-transmissions','rc-anon-transmissions']){const el=$(id);if(el){el.replaceChildren();el.hidden=true;}}}if(!allowed['gestion-experts']||$('experts-gestion-root')?._expertKey!==JSON.stringify([shareIdentity(),managedRcCells().map(c=>c.id)]))window.SigmaExpertsGestion?.clear($('experts-gestion-root'));if(!allowed['gestion-at']||$('at-gestion-root')?._atKey!==JSON.stringify([shareIdentity(),managedRcCells().map(c=>c.id)]))window.SigmaATGestion?.clear($('at-gestion-root'));uxCheckIdentity();set($('ux-profile'),uxProfile());
 for(const b of document.querySelectorAll('#nav [data-tab], [data-goto]')){
  const ok=allowed[b.dataset.tab||b.dataset.goto]===true;b.hidden=!ok;b.disabled=!ok;b.setAttribute('aria-hidden',String(!ok));
 }
 syncNavGroups();
 for(const id of ['home-rc-review-list','rc-review-list','home-report-correction-list','report-correction-list'])$(id)?.replaceChildren();
 for(const id of ['home-rc-review-count','rc-review-count','rc-review-nav-count','home-report-correction-count','report-correction-count','report-correction-nav-count']){const el=$(id);if(el)set(el,'');}
 for(const id of ['home-rc-review','home-report-correction']){const panel=$(id);if(panel)panel.hidden=true;}
 if(!allowed[ui.tab]){conventionsController?.clear();clearDrafts();resetRdv();$('new-person-list').replaceChildren();$('new-person-block').open=false;orgClear();closeComposition();ui.selected=null;ui.report=null;$('dossier-detail').hidden=true;const next=allowed.administration?'administration':'accueil';ui.tab=next;nav(next);}
}
// R12.7 — compare les valeurs réellement affichées, après préremplissage.
function formSnapshot(root){return JSON.stringify([...root.querySelectorAll('input,select,textarea')].filter(e=>!['button','submit','reset','hidden','file'].includes(e.type)).map(e=>[e.id||e.name||'',e.type,e.type==='checkbox'||e.type==='radio'?Boolean(e.checked):e.multiple?[...e.selectedOptions].map(o=>o.value):e.value]));}
function formChanged(edit,root){return Boolean(edit&&typeof edit.uiBaseline==='string'&&formSnapshot(root)!==edit.uiBaseline);}
function orgChanged(){return formChanged(orgEdit,$('org-fields'));}
function compositionChanged(){return formChanged(compositionEdit,$('composition-fields'));}
function personChanged(){return formChanged(personEdit,$('person-fields'));}
function confirmDiscard(changed,message='Abandonner les modifications non enregistrées ?'){return !changed||confirm(message);}
let conventionsController=null;
function nav(tab,keepDossierContext=false){if(tab==='cr')tab='entretiens';if(roleNavigation()[tab]!==true)return;if(ui.tab==='archives-rc'&&tab!=='archives-rc'){$('rc-archives')?.replaceChildren();}if(compositionEdit&&tab!==ui.tab){if(ui.busy||!confirmDiscard(compositionChanged(),'Abandonner les informations de composition non enregistrées ?'))return;closeComposition();}if(ui.tab==='gestion-experts'&&window.SigmaExpertsGestion?.busy($('experts-gestion-root')))return;if(ui.tab==='gestion-experts'&&tab!=='gestion-experts')window.SigmaExpertsGestion?.clear($('experts-gestion-root'));const target=document.querySelector('#nav [data-tab="'+tab+'"]');if(!target||target.hidden||target.disabled)return;const resetDossiers=tab==='dossiers'&&!keepDossierContext;if(resetDossiers&&(ui.busy||((openedEditors.size||hasDraft())&&!abandonEditors())))return;if(tab===ui.tab&&['organisation','composition','conventions'].includes(tab))return;if(ui.tab==='conventions'&&tab!=='conventions'){if(conventionsController?.busy()||!confirmDiscard(conventionsController?.dirty()))return;conventionsController?.clear();}if(ui.tab==='nouveau'&&tab!=='nouveau'&&$('new-person-list').children.length){if(ui.busy||!confirm('Abandonner les fiches personnes non enregistrées ?'))return;$('new-person-list').replaceChildren();$('new-person-block').open=false;}if(ui.tab==='organisation'&&tab!=='organisation'){if(ui.busy||conventionsController?.busy())return;if(!confirmDiscard(orgChanged()||conventionsController?.dirty(),'Quitter la fiche d’organisation ? Les modifications non enregistrées seront perdues.'))return;orgClear();}if(tab!=='dossiers'){window.SigmaDossierExperts?.clear($('dossier-experts-root'));clearPersons();orientationsUI?.clear();}if(ui.tab==='composition'&&tab!=='composition'&&(ui.busy||!confirmDiscard(compositionChanged(),'Abandonner les modifications de la fiche membre ?')))return;if(ui.tab==='composition'&&tab!=='composition')closeComposition();if(tab==='administration'&&!ui.centralAllowed){status('Rubrique réservée à l’administration centrale. Accès non autorisé.',true);return;}if(tab!=='dossiers')window.SigmaDossierBibliotheque?.clear($('dossier-bibliotheque'));if(resetDossiers)resetDossierEntry();if(tab!==ui.tab){for(const id of ['rc-bilans-historiques','central-bilans-historiques'])window.SigmaBilansHistoriques?.clear($(id));}ui.tab=tab;const group=target.closest('.nav-group');for(const g of document.querySelectorAll('#nav .nav-group'))g.open=g===group;for(const n of document.querySelectorAll('[data-tab]')){const active=n.dataset.tab===tab;n.classList.toggle('active',active);if(active)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');}for(const sec of document.querySelectorAll('.tab'))sec.hidden=sec.id!=='tab-'+tab;const names={'bilans-workflow':['Circuit des bilans historiques','Préparation et validation dans votre périmètre explicitement habilité'],'documents-admin':['Échanges administratifs','Documents d’organisation, conventions, bilans et consignes'],conventions:['Conventions et mutualisation','Recensement, échéances et historique'],organisation:['Fiche d’organisation','Organisation annuelle de la cellule'],composition:['Historique de composition','Fiches conservées et rapprochements historiques'],accueil:['Vue d’ensemble','Synthèse des informations accessibles'],pilotage:['Tableau de bord','Indicateurs de la cellule autorisée'],rc:['Supervision du responsable de cellule','Synthèse non nominative de la cellule autorisée'],administration:['Administration centrale','Structures, cellules d’écoute et responsables'], 'archives-central':['Archivage et conservation','Politique nationale et suivi des échéances'],'archives-rc':['Archivage et conservation','Dossiers clôturés de votre cellule'], 'pilotage-national':['Tableau de bord national','Indicateurs agrégés par année et par cellule'], 'stats-param':['Paramétrage statistique','Confidentialité des indicateurs et exports'], 'gestion-experts':['Gestion des expertes et experts','Habilitations et historique des expertes et experts de votre cellule'],'gestion-at':['Autorités de traitement','Habilitations et historique des destinataires de votre cellule'],'gestion-ec':['Gestion des écoutantes et écoutants','Habiliter les écoutantes et écoutants dans les cellules déléguées'],dossiers:['Dossiers','Consultation des dossiers et de leurs éléments liés'],entretiens:['Entretiens et comptes rendus','Consulter les entretiens et leurs versions de comptes rendus'],cr:['Comptes rendus','Consulter et préparer les versions accessibles'],rapports:['Rapports','Consulter et préparer les versions accessibles'],'validation-rc':['Rapports à valider','Versions soumises à votre décision de responsable de cellule'],'correction-rapport':['Rapports à corriger','Dernières versions à reprendre sur vos dossiers en tant que référent'],nouveau:['Nouveau signalement',''],taches:['Mes tâches','Actions et suivi des comptes rendus et rapports accessibles'],agenda:['Mon agenda','Rendez-vous liés aux dossiers autorisés']};set($('page-title'),names[tab][0]);set($('page-subtitle'),names[tab][1]);render();if(resetDossiers)window.scrollTo({top:0,behavior:'auto'});}
// V2.7.0 : administration centrale pour Owner technique ou administrateurs
// métier explicitement habilités. Les ACL Grist restent la seule autorité.
function refreshCentralNavigation(){
 const allowed=ui.centralAllowed===true;
 for(const el of document.querySelectorAll('[data-tab="administration"], [data-goto="administration"]')){
   el.hidden=!allowed;
   el.disabled=!allowed;
   el.setAttribute('aria-hidden',String(!allowed));
 }
 if(!allowed){resetCentralEntite();resetCentralCelluleEditor();$('tab-administration').hidden=true;for(const key of ['archives-central','pilotage-national','stats-param']){$('tab-'+key).hidden=true;}for(const id of ['central-archives','central-pilotage','central-stats-param']){const root=$(id);if(root){const fresh=root.cloneNode(false);root.replaceWith(fresh);}}if(['administration','archives-central','pilotage-national','stats-param'].includes(ui.tab))nav('accueil');}
}
// V2.8.0.4.4 : marqueurs de lecture filtrés par ACL, jamais une autorisation serveur.
const ownDossier=d=>Boolean(d&&(d.Referent_UI_ACL===true||ui.techOwner===true));
const manageDossier=d=>Boolean(d&&(ui.techOwner===true||d.Gestion_UI_ACL===true));
const collaborateDossier=d=>Boolean(d&&d.Collaboration_UI_ACL===true&&shareIdentity()&&shareEmails(d.Partages_Collaboration_Effective_ACL).includes(shareIdentity()));
// Separate activity rights from general dossier management.
const activityWritable=d=>Boolean(d&&['Nouveau','En cours'].includes(d.Statut)&&!d.Date_Cloture&&(manageDossier(d)||Boolean(collaborateDossier(d)&&initialWritable(d))));
const documentWritable=d=>activityWritable(d);
function documentSeriesWritable(d,rows,key,id){if(key==='Dossier')return !ui.techOwner&&!ui.centralAllowed&&!!window.SigmaRapportsCore?.canCreateVersion(d,rows,shareIdentity());if(!documentWritable(d)||!Array.isArray(rows))return false;if(key==='Entretien'&&!window.SigmaParcoursMetier?.crWritable((state.entretiens||[]).find(e=>sameId(e.id,id))))return false;if(manageDossier(d)||explicitManager(d))return true;const series=rows.filter(r=>sameId(r[key],id)).sort((a,b)=>Number(b.Version)-Number(a.Version));return !series.length||series[0].Etat==='Brouillon';}
const selectedDossier=()=> (state.dossiers||[]).find(d=>Number(d.id)===Number(ui.selected));
const dossierById=id=>(state.dossiers||[]).find(d=>Number(d.id)===Number(id));
function childLabel(r,fallback){return typeof r?.Identifiant_Metier==='string'&&r.Identifiant_Metier.startsWith('SIG-')?r.Identifiant_Metier:fallback;}
function dossierLabel(id){return C.dossierLabel(dossierById(id)||id);}
function rcDossier(d){return C.rcDossier(d,shareIdentity());}
function dossierScope(d){const scope=$('dossier-scope').value;return scope==='all'?true:C.dossierScope(d,scope,shareIdentity(),ownDossier(d),scope==='sent'&&shareRows(d).length>0);}
function searchOptions(){return {term:$('search').value,status:$('status-filter').value,dateField:$('search-date-field').value,start:$('search-start').value,end:$('search-end').value,cell:$('search-cell').value,ec:$('search-ec').value,motifs:[...$('search-motifs').querySelectorAll('input:checked')].map(x=>x.value),criteres:[...$('search-criteres').querySelectorAll('input:checked')].map(x=>x.value),mode:$('search-mode').value,sort:$('search-sort').value};}
function visibleDossiers(){if(!Array.isArray(state.dossiers))return null;const f=searchOptions(),S=window.SigmaDossierRecherche;const warning=$('search-warning');set(warning,'');if(!S){set(warning,'Module de recherche indisponible. Actualisez le widget.');return [];}if(f.start&&f.end&&f.start>f.end){set(warning,'La date de début doit précéder la date de fin.');return [];}if((f.motifs.length||f.criteres.length)&&!Array.isArray(state.faits)||f.criteres.length&&!Array.isArray(state.discriminations)){set(warning,'Données nécessaires au filtre indisponibles ou non autorisées.');return [];}return dossierProgressSearch(state.dossiers.filter(dossierScope).filter(d=>dossierCategoryMatches(d,dossierCategoryValue())&&window.SigmaArchives.matches(d,dossierCategoryValue(),$('archive-year').value)),f,S);}
function refreshSearchOptions(){const ds=Array.isArray(state.dossiers)?state.dossiers:[];for(const [id,values] of [['search-cell',[...new Set(ds.map(d=>Number(d.Cellule)).filter(n=>n>0))].map(n=>[String(n),String((state.cellules||[]).find(c=>Number(c.id)===n)?.Nom||'Cellule '+n)])],['search-ec',[...new Set(ds.map(d=>d.EC_Email).filter(x=>typeof x==='string'&&x))].map(x=>[x,x])]]){const el=$(id),prior=el.value;el.replaceChildren(new Option(id==='search-cell'?'Toutes':'Tous',''));for(const [v,l] of values.sort((a,b)=>a[1].localeCompare(b[1],'fr')))el.add(new Option(l,v));if([...el.options].some(o=>o.value===prior))el.value=prior;}}
function initDossierSearch(){$('archive-year').addEventListener('change',renderDossiers);for(const b of document.querySelectorAll('[data-dossier-category]'))b.addEventListener('click',()=>{$('dossier-category').value=b.dataset.dossierCategory;$('status-filter').value='';renderDossiers();});$('dossier-category')?.addEventListener('change',()=>{$('status-filter').value='';renderDossiers();});for(const [id,values] of [['search-motifs',MOTIFS],['search-criteres',CRITERES]]){for(const v of values){const l=node('label','check-option'),i=document.createElement('input');i.type='checkbox';i.value=v;l.append(i,node('span',null,v));$(id).append(l);}$(id).addEventListener('change',renderDossiers);}for(const id of ['search-date-field','search-cell','search-ec','search-mode','search-sort'])$(id).addEventListener('change',renderDossiers);for(const id of ['search-start','search-end'])$(id).addEventListener('change',()=>{$('search-period').value='';renderDossiers();});$('search-period').addEventListener('change',()=>{const S=window.SigmaDossierRecherche;if(!S)return;const [a,b]=S.period($('search-period').value);$('search-start').value=a;$('search-end').value=b;renderDossiers();});$('search-reset').addEventListener('click',()=>{$('ux-attention').value='all';uxView.page=1;uxView.key='';for(const id of ['search','status-filter','search-period','search-start','search-end','search-cell','search-ec'])$(id).value='';$('search-date-field').value='Date_Creation';$('search-mode').value='any';$('search-sort').value='recent';for(const i of document.querySelectorAll('#search-motifs input,#search-criteres input'))i.checked=false;renderDossiers();});}

// V2.8.0.8 — consultation par défaut, état de saisie local à l’interface.
const editorSpecs = {
 'quick-entretien':['Entretien avec compte rendu','quick-e-date'],
 'quick-cr':['Rédiger un compte rendu','quick-cr-entretien'],
 'quick-report':['Rédiger un rapport','quick-r-title'],
 'dossier-share-form':['Créer un partage','dossier-share-email'],
 'rdv-form':['Planifier un rendez-vous','rdv-debut'],
 'transfer-form':['Demander un transfert','transfer-cible']
};
const openedEditors=new Set(), dirtyEditors=new Set();
function editorAllowed(id){
 const d=selectedDossier();
 if(!quickEnabled())return false;
 if(id==='transfer-form')return transferAvailable(d);
 if(id==='rdv-form')return Array.isArray(state.rdv)&&Array.isArray(state.rdvHist)&&(ui.tab==='dossiers'?activityWritable(d):(state.dossiers||[]).some(activityWritable));
 if(id==='quick-entretien')return activityWritable(d)&&E.canCreateEntretien(d)&&Array.isArray(state.entretiens)&&Array.isArray(state.cr);
 if(id==='quick-cr')return documentWritable(d)&&Array.isArray(state.cr)&&Array.isArray(state.entretiens)&&state.entretiens.some(e=>sameId(e.Dossier,d?.id)&&documentSeriesWritable(d,state.cr,'Entretien',e.id));
 if(id==='quick-report')return documentSeriesWritable(d,state.rapports,'Dossier',d?.id)&&Boolean(window.SIGMA_RAPPORTS_CONFIG?.TEST_WRITES_ENABLED&&window.SigmaRapportsCore);
 return Array.isArray(state.dossierPartages)&&shareCandidates(d)!==null;
}
let combinedEntretien=true;
function setEntretienMode(withCR){combinedEntretien=withCR;const box=$('quick-e-cr-box'),text=$('quick-e-cr-text');box.hidden=!withCR;text.required=withCR;text.disabled=!withCR; if(!withCR){text.value='';draftController?.leave();draftPanel('quick-entretien',null);}set($('quick-e-save'),withCR?'Enregistrer l’entretien et le compte rendu':'Enregistrer l’entretien');}
function syncEditors(){
 for(const id of Object.keys(editorSpecs)){
  const form=$(id),button=$('open-'+id);if(!form||!button)continue;
  const allowed=editorAllowed(id);
  if(!allowed&&openedEditors.has(id)){form.reset();if(id==='quick-entretien'){$('quick-e-rdv').value='';set($('quick-e-rdv-label'),'');}openedEditors.delete(id);dirtyEditors.delete(id);if(id==='rdv-form')ui.editRdv=null;}
  const open=allowed&&openedEditors.has(id);
  const panel=id==='rdv-form'?$('rdv-editor-panel'):form;
  panel.classList.toggle('editor-collapsed',!open);
  button.hidden=id==='quick-cr'||!allowed||open;button.disabled=ui.busy;if(id==='quick-entretien'&&$('open-entretien-seul')){$('open-entretien-seul').hidden=!allowed||open;$('open-entretien-seul').disabled=ui.busy;$('entretien-create-actions').hidden=!allowed||open||openedEditors.has('quick-cr');}
  button.setAttribute('aria-expanded',String(open));
  if(id==='rdv-form'){$('rdv-new-from-dossier').hidden=!allowed||open;}
  const detail=({'quick-entretien':'entretiens','quick-cr':'cr','quick-report':'rapports'})[id];if(detail){const shortcut=document.querySelector('#dossier-quick-actions [data-detail-tab="'+detail+'"]');if(shortcut){shortcut.hidden=!allowed;shortcut.disabled=ui.busy;}}
 }
}
function closeEditor(id,reset=true){if(id==='quick-report')reportEditBaseline=null;
 if(['quick-cr','quick-report','quick-entretien'].includes(id))draftController?.leave();
 openedEditors.delete(id);dirtyEditors.delete(id);
 if(id==='quick-cr'){ui.crCopy=null;correctionContext(null);}if(reset)$(id).reset();if(id==='quick-entretien'){$('quick-e-rdv').value='';set($('quick-e-rdv-label'),'');}syncEditors();
}
// Initialise la rédaction à la demande : une erreur du composant ne bloque pas l’accueil.
const documentEditorIds={'quick-entretien':'quick-e-cr-text','quick-cr':'quick-cr-texte','quick-report':'quick-r-text'};
const initializedDocumentEditors=new Set();
function ensureDocumentEditor(id){
 const field=documentEditorIds[id];if(!field||initializedDocumentEditors.has(field))return true;
 try{
  if(typeof window.SigmaRedaction?.attach!=='function')throw Error('Module de rédaction indisponible');
  window.SigmaRedaction.attach(field);
  if(!$(field).classList.contains('sigma-storage'))throw Error('Initialisation incomplète');
  initializedDocumentEditors.add(field);return true;
 }catch(err){console.error('SIGMA : initialisation de la rédaction',err);status('L’éditeur de rédaction est indisponible. Actualisez SIGMA (Ctrl + F5). Les autres rubriques restent utilisables.',true);return false;}
}
// Brouillons V2.8.2.3 : référent habilité, séries existantes et nouveau couple entretien/CR.
let draftController=null,draftTimer=null;
function draftForm(){return openedEditors.has('quick-cr')?'quick-cr':openedEditors.has('quick-report')?'quick-report':openedEditors.has('quick-entretien')&&combinedEntretien?'quick-entretien':null;}
function combinedMeta(){const meta={date:$('quick-e-date').value,type:$('quick-e-type').value,modalite:$('quick-e-modalite').value,observation:$('quick-e-observation').value,rdv:Number($('quick-e-rdv').value||0)};const extra=window.SigmaEntretienDetails.form($,'quick-e');if(extra.Heure_Entretien_Effective||extra.Accompagnement_Personne_Choisie)Object.assign(meta,window.SigmaEntretienDetails.toDraft(extra));return JSON.stringify(meta);}
function draftContext(){
 const id=draftForm(),d=selectedDossier(),email=d?.EC_Email;
 // Gestion_UI_ACL est lisible uniquement par l’Owner et l’EC référent Editor habilité.
 if(!id||!d||ui.techOwner||!email||(id==='quick-report'&&d.Rapport_Signe_Declarant===true)||d.Gestion_UI_ACL!==true||d.Referent_UI_ACL!==true||!initialWritable(d))return null;
 if(id==='quick-entretien'){if(!activityWritable(d)||!documentWritable(d))return null;const meta=combinedMeta(),m=JSON.parse(meta);return {form:id,genre:'EntretienCR',dossier:Number(d.id),entretien:0,email,base:0,fingerprint:'nouvel-entretien',title:'',text:$('quick-e-cr-text').value,meta,changed:dirtyEditors.has(id)&&!!(m.date||m.modalite||m.observation||m.rdv||m.heureEffective||m.accompagnement||m.type!=='Premier entretien'||$('quick-e-cr-text').value.trim()),busy:ui.busy};}
 const cr=id==='quick-cr',entretien=cr?Number($('quick-cr-entretien').value):0,series=cr?state.cr:state.rapports;
 if(cr&&!(state.entretiens||[]).some(e=>sameId(e.id,entretien)&&sameId(e.Dossier,d.id)))return null;
 if(!documentSeriesWritable(d,series,cr?'Entretien':'Dossier',cr?entretien:d.id))return null;
 const core=cr?E:window.SigmaRapportsCore;if(!core)return null;const v=core.versionState(series,cr?entretien:d.id);
 return {form:id,genre:cr?'CR':'Rapport',dossier:Number(d.id),entretien,email,base:v.nextVersion-1,fingerprint:v.fingerprint,title:cr?'':$('quick-r-title').value,text:$(cr?'quick-cr-texte':'quick-r-text').value,busy:ui.busy};
}
function draftPanel(form,info){
 let p=$('draft-panel-'+form);if(!info){if(p)p.hidden=true;return;}
 if(!p){p=node('div','draft-panel');p.id='draft-panel-'+form;const msg=node('p','hint');msg.setAttribute('role','status');p.append(msg);for(const [label,action] of [['Reprendre le brouillon','resume'],['Abandonner le brouillon','discard'],['Enregistrer le brouillon maintenant','saveNow']]){const b=node('button','btn btn-light',label);b.type='button';b.dataset.draftAction=action;b.addEventListener('click',()=>{if(!ui.busy)void draftController?.[action]();});p.append(b);}$(form).querySelector('h4').after(p);}
 p.hidden=false;set(p.querySelector('p'),info.message);for(const b of p.querySelectorAll('button')){const a=b.dataset.draftAction;b.hidden=!(a==='resume'?info.restore:a==='discard'?info.discard:(info.save||info.failed));b.disabled=info.busy||ui.busy||!!info.failed;}
}
function draftAvailability(){
 const form=draftForm();if(!form)return;
 if(!draftController){draftPanel(form,{message:'Sauvegarde automatique indisponible : module non chargé. Actualisez SIGMA.'});return;}
 if(form==='quick-report'&&(!draftContext()||selectedDossier()?.Rapport_Signe_Declarant===true)){draftPanel(form,{message:'Sauvegarde automatique non disponible pour ce rapport. Enregistrez une nouvelle version avant de quitter cette saisie.'});return;}if(!draftContext())draftPanel(form,{message:ui.techOwner?'Sauvegarde automatique réservée à l’écoutante ou à l’écoutant référent (hors compte d’administration technique).': 'Sauvegarde automatique réservée à l’écoutante ou à l’écoutant référent habilité en écriture, sur un entretien sélectionné ou un rapport accessible.'});
}
function startDraftController(){if(draftController||!window.SigmaBrouillons||!quickEnabled())return;try{draftController=window.SigmaBrouillons.create({context:draftContext,fetch:t=>grist.docApi.fetchTable(t),apply:a=>grist.docApi.applyUserActions(a),display:draftPanel,confirm:m=>window.confirm(m),onDiscard:c=>{if(c.form==='quick-entretien')closeEditor(c.form);},restore:(c,r)=>{if(c.form==='quick-entretien'){const m=window.SigmaBrouillons.metadata(r.Donnees_Entretien);if(!m)throw Error('Brouillon invalide');const linked=m.rdv?(state.rdv||[]).find(x=>sameId(x.id,m.rdv)):null;if(m.rdv&&!linkedRdvEligible(linked,selectedDossier(),state.entretiens)){if(!window.confirm('Le rendez-vous associé n’est plus disponible pour cet entretien. Reprendre les autres informations sans ce lien ?'))throw Error('Reprise annulée');m.rdv=0;}$('quick-e-date').value=m.date;$('quick-e-type').value=m.type;$('quick-e-modalite').value=m.modalite;$('quick-e-observation').value=m.observation;window.SigmaEntretienDetails.fill($,'quick-e',window.SigmaEntretienDetails.fromDraft(m));$('quick-e-rdv').value=m.rdv?String(m.rdv):'';set($('quick-e-rdv-label'),m.rdv&&linked?'Rendez-vous associé : '+childLabel(linked,'RDV #'+linked.id):'');$('quick-e-cr-text').value=r.Texte||'';dirtyEditors.add(c.form);return;}if(c.form==='quick-report')$('quick-r-title').value=r.Titre||'';$(c.form==='quick-cr'?'quick-cr-texte':'quick-r-text').value=r.Texte||'';dirtyEditors.add(c.form);}});draftTimer=setInterval(()=>{try{draftController.tick();draftAvailability();}catch(err){draftController.leave();const form=draftForm();if(form)draftPanel(form,{message:'Sauvegarde automatique indisponible : erreur de préparation. La saisie reste disponible.'});console.error('SIGMA : préparation des brouillons',err);}},500);}catch{draftController=null;}}
async function draftFinalActions(form){return draftController?await draftController.finalize(form):[];}
let reportEditBaseline=null;
function openEditor(id,focus=true){
 if(ui.busy||!editorAllowed(id)||!ensureDocumentEditor(id))return false;
 if(id==='quick-report'&&!openedEditors.has(id)){const d=selectedDossier();reportEditBaseline={dossier:d.id,actor:shareIdentity(),fingerprint:window.SigmaRapportsCore.versionState(state.rapports,d.id).fingerprint};}openedEditors.add(id);if(id==='transfer-form')renderTransfer(selectedDossier());else if(id==='dossier-share-form')renderDossierPartages(selectedDossier());else if(id==='rdv-form')updateRdvSaveControl();else updateQuickControls();syncEditors();
 if(id==='quick-entretien')setEntretienMode(true);if(['quick-cr','quick-report','quick-entretien'].includes(id)){startDraftController();draftAvailability();}
 if(focus){$(id).scrollIntoView?.({block:'nearest'});$(editorSpecs[id][1]).focus();}return true;
}
function abandonEditors(){
 if(ui.busy)return false;
 if((dirtyEditors.size||hasDraft())&&!confirm('Abandonner les saisies non enregistrées ?'))return false;
 clearDrafts();resetRdv();$('dossier-share-form').reset();syncEditors();return true;
}
function initEditors(){
 // Tolérer un ancien HTML encore en cache sans interrompre l’initialisation.
 if(!$('entretien-read-view')){const preview=node('div','entretien-read-view');preview.id='entretien-read-view';$('entretien-edit-form').before(preview);}
 if(!$('entretien-modify')){const modify=node('button','btn btn-primary','Modifier l’entretien');modify.id='entretien-modify';modify.type='button';modify.hidden=true;$('entretien-edit-form').before(modify);}
 $('entretien-modify').addEventListener('click',()=>{if(!entretienEdit||ui.busy)return;const r=(state.entretiens||[]).find(x=>sameId(x.id,entretienEdit.id)),d=dossierById(entretienEdit.dossier);if(!entretienWritable(r,d))return;$('entretien-read-view').hidden=true;$('entretien-edit-form').hidden=false;$('entretien-edit-fields').disabled=false;$('entretien-edit-save').hidden=false;$('entretien-modify').hidden=true;set($('entretien-feedback'),'Modifiez les champs puis enregistrez. Le dossier et les comptes rendus associés restent inchangés.');$('edit-e-date').focus();});
 for(const [id,[label]] of Object.entries(editorSpecs)){
  const form=$(id),button=$('open-'+id)||node('button','btn btn-primary editor-open','+ '+label);button.type='button';button.id='open-'+id;button.setAttribute('aria-controls',id);button.hidden=true;
  const panel=id==='rdv-form'?$('rdv-editor-panel'):form;
  if(id==='dossier-share-form')$('dossier-share-list').after(form);
  panel.classList.add('editor-collapsed');
  // Le bouton de l’agenda reste dans son conteneur lorsque le formulaire partagé change de rubrique.
  if(id==='transfer-form')form.before(button);else if(id==='rdv-form')$('agenda-rdv-editor').before(button);else {const list=$({'quick-entretien':'dossier-entretiens','quick-cr':'dossier-cr','quick-report':'dossier-rapports','dossier-share-form':'dossier-share-list'}[id]);list.before(button);}
  if(id==='quick-entretien'){const actions=node('div','entretien-create-actions');actions.id='entretien-create-actions';actions.hidden=true;button.before(actions);const primary=node('div','entretien-create-choice');primary.append(button,node('p','hint','Enregistrer l’entretien et rédiger immédiatement son compte rendu.'));const alone=node('button','btn btn-light','+ Entretien seul');alone.id='open-entretien-seul';alone.type='button';alone.hidden=true;const secondary=node('div','entretien-create-choice');secondary.append(alone,node('p','hint','Enregistrer l’entretien et rédiger son compte rendu ultérieurement.'));actions.append(primary,secondary);alone.addEventListener('click',()=>{if(openedEditors.size&&!abandonEditors())return;if(openEditor(id))setEntretienMode(false);});}
  button.addEventListener('click',()=>{if(id==='rdv-form'){resetRdv();renderAgenda();}if(openedEditors.size&&!openedEditors.has(id)&&!abandonEditors())return;openEditor(id);});
  const cancel=node('button','btn btn-light editor-cancel','Annuler');cancel.type='button';
  if(id==='rdv-form'){$('rdv-reset').textContent='Annuler';}else{form.append(cancel);cancel.addEventListener('click',()=>{if(ui.busy||(dirtyEditors.has(id)&&!confirm((id==='quick-cr'||id==='quick-report'||(id==='quick-entretien'&&combinedEntretien))?'Fermer cette saisie ? Le brouillon déjà sauvegardé dans Grist sera conservé ; les dernières modifications non sauvegardées peuvent être perdues.':'Abandonner cette saisie ?')))return;closeEditor(id);if(id==='quick-cr'){ui.previousEntretien='';quickVersionHint();updateQuickControls();}if(id==='dossier-share-form')renderDossierPartages(selectedDossier());if(id==='quick-cr'){const target=$('dossier-entretiens').querySelector('details[open] summary')||$('dossier-entretiens').querySelector('summary');target?.focus();}else button.focus();});}
  form.addEventListener('input',()=>{if(openedEditors.has(id))dirtyEditors.add(id);});
  form.addEventListener('change',()=>{if(openedEditors.has(id))dirtyEditors.add(id);});
 }
 window.addEventListener('beforeunload',ev=>{if(dirtyEditors.size||orgChanged()||compositionChanged()||personChanged()){ev.preventDefault();ev.returnValue='';}});
}

function clearDrafts(){reportEditBaseline=null;ui.crCopy=null;correctionContext(null);draftController?.leave();$('quick-e-rdv').value='';set($('quick-e-rdv-label'),'');openedEditors.clear();dirtyEditors.clear();$('dossier-share-form').reset();clearPersons();for(const id of ['quick-entretien','quick-cr','quick-report','transfer-form'])$(id).reset();}
function hasDraft(){return dirtyEditors.size>0||Boolean($('transfer-motif').value.trim());}
function normalizeDetailTab(tab){return tab==='cr'?'entretiens':tab==='suivi'?'partages':tab;}
let orientationsUI=null;
function openDossierBibliotheque(){
 const d=selectedDossier(),host=$('dossier-bibliotheque');
 if(!d||ui.tab!=='dossiers'||ui.detailTab!=='pieces'){window.SigmaDossierBibliotheque?.clear(host);return;}
 window.SigmaDossierBibliotheque?.mount(host,{api:grist.docApi,dossier:d,actor:shareIdentity,rows:C.rows,active:()=>ui.tab==='dossiers'&&ui.detailTab==='pieces'&&Number(selectedDossier()?.id)===Number(d.id),canWrite:fresh=>!ui.techOwner&&!ui.centralAllowed&&quickEnabled()&&!ui.busy&&window.SigmaDossierBibliotheque.canDeposit(fresh,shareIdentity(),manageDossier(fresh),collaborateDossier(fresh))});
}
function selectDetail(tab){tab=normalizeDetailTab(tab);if(tab!=='partages')window.SigmaDossierExperts?.clear($('dossier-experts-root'));if(tab!=='personnes')clearPersons();ui.detailTab=tab;for(const p of document.querySelectorAll('[data-detail-pane]'))p.hidden=p.dataset.detailPane!==tab;for(const b of document.querySelectorAll('nav [data-detail-tab]'))b.setAttribute('aria-pressed',String(b.dataset.detailTab===tab));if(tab==='partages'&&selectedDossier())renderDossierExperts(selectedDossier());syncExpertAvis();if(tab==='personnes')loadPersons();if(tab==='orientations')orientationsUI?.load();else orientationsUI?.clear();if(tab==='pieces')openDossierBibliotheque();else window.SigmaDossierBibliotheque?.clear($('dossier-bibliotheque'));}
function showDossier(id,tab='synthese',discardConfirmed=false){if(roleNavigation().dossiers!==true)return false;tab=normalizeDetailTab(tab);const d=(state.dossiers||[]).find(x=>Number(x.id)===Number(id));if(!d||(ui.busy&&Number(ui.selected)!==Number(id)))return false;if(Number(ui.selected)===Number(id)&&ui.detailTab!==tab&&openedEditors.size&&!ui.busy){if(discardConfirmed){clearDrafts();resetRdv();}else if(!abandonEditors())return false;}if(Number(ui.selected)!==Number(id)){if(hasDraft()&&!discardConfirmed&&!confirm('Abandonner les saisies non enregistrées du dossier précédent ?'))return false;clearDrafts();resetRdv();$('dossier-share-form').reset();set($('dossier-share-message'),'');}ui.selected=d.id;ui.detailTab=tab; if(!dossierScope(d))$('dossier-scope').value=ownDossier(d)?'mine':rcDossier(d)?'rc':'received';const cat=$('dossier-category');if(cat&&!dossierCategoryMatches(d,cat.value)){cat.value=dossierCategory(d);$('status-filter').value='';}nav('dossiers',true);selectDetail(tab);window.scrollTo({top:0,behavior:'auto'});return true;}
// V2.6.5 — Affichage des prochains RDV, toujours limité aux dossiers accessibles.
function renderUpcoming(){
 const root=$('upcoming-rdv');root.replaceChildren();
 if(!Array.isArray(state.dossiers)||!Array.isArray(state.rdv)){
  empty(root,'Les prochains rendez-vous sont indisponibles.');return;
 }
 const now=Math.floor(Date.now()/1000);
 const rows=sortRdv(state.rdv.filter(r=>appointmentAllowed(r)&&Number(r.Debut)>=now&&r.Statut!=='Annulé')).slice(0,5);
 if(!rows.length){empty(root,'Aucun rendez-vous à venir accessible.');return;}
 for(const r of rows){
  root.append(item(formatRdv(r.Debut),dossierLabel(r.Dossier)+' · '+val(r.Modalite)+' · '+rdvTrace(r),val(r.Statut,'Prévu'),()=>{nav('agenda');$('agenda-date').value=localDate(rdvDate(r.Debut));renderAgenda();}));
 }
}
// R12.15 — avancement métier calculé, sans écriture dans Statut ni ouverture de droits.
function dossierProgress(d,data=state){
 const unknown='Avancement indisponible';
 if(!d)return unknown;
 if(d.Statut==='Clôturé')return d.Type_Cloture==='Absence de réponse'?'Clôturé — absence de réponse':'Clôturé';
 if(!['Nouveau','En cours'].includes(d.Statut)||d.Date_Cloture)return unknown;
 if(d.Levee_Anonymat_Confirmee_ACL!==true){
  if(d.Levee_Anonymat_Confirmee_ACL!==false)return unknown;
  if(!Array.isArray(data.entretiens)||!Array.isArray(data.cr))return unknown;
  const active=data.entretiens.filter(e=>Number(e.Dossier)===Number(d.id)&&e.Annule_ACL===false);
  if(active.length){if(active.some(e=>!data.cr.some(r=>Number(r.Entretien)===Number(e.id))))return 'Compte rendu à rédiger';return 'En attente de signature';}
  if(!Array.isArray(data.rdv))return unknown;const rdv=data.rdv.filter(r=>Number(r.Dossier)===Number(d.id)&&r.Statut!=='Annulé');return rdv.some(r=>r.Statut==='Terminé')?'Entretien à enregistrer':rdv.length?'Rendez-vous planifié':d.Statut;
 }
 if(!Array.isArray(data.rapports))return unknown;
 const R=window.SigmaCircuitRapport;
 if(!R)return unknown;
 let report;try{report=R.latest(data.rapports,d.id);}catch{return unknown;}
 if(!report)return 'Anonymat levé — rapport à préparer';
 switch(report.Etat_Circuit_ACL){
  case 'Brouillon':return shareEmails(d.RC_Acteurs_ACL).includes(report.Createur_Email)?'Rapport à valider directement (responsable de cellule)':'Rapport à soumettre';
  case 'À valider RC':return 'Rapport en attente de validation RC';
  case 'Correction demandée':return 'Rapport à corriger';
  case 'Validé RC':{
   if(d.Rapport_Final_Valide_ACL!==true||Number(d.Rapport_Final_Valide_Id_ACL)!==report.id||!Array.isArray(data.atProgress))return unknown;
   const tx=data.atProgress.filter(t=>t.Dossier===d.id);
   if(!tx.length)return (d.Referent_UI_ACL===true&&d.Gestion_UI_ACL===true||window.SigmaRapportsCore?.rcWriter(d,shareIdentity()))?'Rapport validé — à transmettre':'Rapport validé — transmission non constatée';
   if(tx.some(t=>typeof t.Mission_Terminee_ACL!=='boolean'||typeof t.Mission_Active_ACL!=='boolean'||(t.Mission_Terminee_ACL&&t.Mission_Active_ACL)))return unknown;
   if(tx.every(t=>t.Mission_Terminee_ACL===true))return 'Rapport transmis — mission AT terminée';
   if(tx.some(t=>t.Mission_Active_ACL===true))return 'Rapport transmis à l’AT';
   return 'Transmission AT — accès suspendu';
  }
  default:return unknown;
 }
}
// R12.18 — classement local, sans changement de statut ni des ACL.
function dossierStageLabel(stage){return ({'Rapport en attente de validation RC':'Rapport en attente de validation par le responsable de cellule','Rapport transmis — mission AT terminée':'Rapport transmis — mission de l’autorité de traitement terminée','Rapport transmis à l’AT':'Rapport transmis à l’autorité de traitement','Transmission AT — accès suspendu':'Transmission à l’autorité de traitement — accès suspendu'})[stage]||stage;}
function dossierCategory(d){
 if(d.Archivee_ACL===true)return 'archives';
 if(d.Statut==='Clôturé')return 'closed';
 const stage=dossierProgress(d);
 if(['Rapport transmis à l’AT','Rapport transmis — mission AT terminée','Transmission AT — accès suspendu'].includes(stage))return 'transmitted';
 return 'active';
}
function dossierCategoryMatches(d,category){return d.Archivee_ACL===true?category==='archives':category==='all'||dossierCategory(d)===category;}
function dossierCategoryValue(){return $('dossier-category')?.value||'active';}
function syncDossierCategoryCounts(){const sel=$('dossier-category');if(!sel)return;const rows=Array.isArray(state.dossiers)?state.dossiers.filter(dossierScope):null;const names={active:'À traiter',transmitted:'Transmis à l’autorité de traitement',closed:'Clôturés',archives:'Archives',all:'Tous les dossiers'};for(const o of sel.options){const text=names[o.value]+' ('+(rows?rows.filter(d=>dossierCategoryMatches(d,o.value)).length:'—')+')';o.textContent=text;const b=document.querySelector('[data-dossier-category="'+o.value+'"]');if(b){set(b,text);b.setAttribute('aria-pressed',String(o.value===sel.value));b.classList.toggle('active',o.value===sel.value);}}}
function dossierProgressStats(){if(!Array.isArray(state.dossiers))return null;const byStatus={};for(const d of state.dossiers){const s=dossierProgress(d);byStatus[s]=(byStatus[s]||0)+1;}return {total:state.dossiers.length,byStatus};}
// Projection temporaire destinée exclusivement au filtre/tri, puis retour aux lignes originales.
function dossierProgressSearch(rows,f,S){const originals=new Map(rows.map(d=>[d.id,d]));return S.search(rows.map(d=>({...d,Statut:dossierProgress(d)})),state.faits,state.discriminations,f,d=>dossierLabel(d.id)).map(d=>originals.get(d.id));}
async function readATProgress(){
 state.atProgress=null;
 if(!Array.isArray(state.dossiers)||!state.dossiers.some(d=>d.Rapport_Final_Valide_ACL===true))return;
 try{const raw=await grist.docApi.fetchTable('SIGMA_V2_AT_TRANSMISSIONS_TEST');const keys=['Dossier','Mission_Active_ACL','Mission_Terminee_ACL'];if(!Array.isArray(raw.id)||keys.some(k=>!Array.isArray(raw[k])||raw[k].length!==raw.id.length))return;const allowed=new Set(state.dossiers.map(d=>d.id));state.atProgress=C.rows(raw).filter(t=>allowed.has(t.Dossier)).map(t=>Object.fromEntries(keys.map(k=>[k,t[k]])));}catch{/* refus : état inconnu, aucun contournement */}
}
// R12.16 — file de validation RC : projection des données déjà autorisées par Grist.
// Le circuit rapport relit les preuves et les droits avant toute décision ; aucun accès ajouté.
function rcReviewQueue(){
 if(ui.techOwner||ui.centralAllowed||!managedRcCells().length)return [];
 const actor=shareIdentity(),M=window.SigmaCircuitRapport;
 if(!actor||!M||!Array.isArray(state.dossiers)||!Array.isArray(state.rapports))return null;
 const cells=new Set(managedRcCells().map(c=>c.id));
 const result=[];
 for(const d of state.dossiers){
  if(!cells.has(d.Cellule)||!rcDossier(d)||!M.gate(d))continue;
  let r;try{r=M.latest(state.rapports,d.id);}catch{return null;}
  if(!r||r.Version_Courante_ACL!==true||!(r.Etat_Circuit_ACL===M.STATES.PENDING||(r.Etat_Circuit_ACL===M.STATES.DRAFT&&r.Createur_Email===actor&&shareEmails(d.RC_Acteurs_ACL).includes(actor))))continue;
  if(typeof r.Createur_Email!=='string'||!validEmail(r.Createur_Email))continue;
  result.push({d,r});
 }
 return result.sort((a,b)=>(Number(a.r.Date_Creation)||0)-(Number(b.r.Date_Creation)||0)||a.r.id-b.r.id);
}
function updateRcReviewNav(){const el=$('rc-review-nav-count');if(!el)return;const rows=rcReviewQueue();set(el,rows===null?'':rows.length?' ('+rows.length+')':'');}
function renderRcReview(home=false){
 const allowed=roleNavigation()['validation-rc']===true;
 const panel=$('home-rc-review');if(home)panel.hidden=!allowed;
 const list=$(home?'home-rc-review-list':'rc-review-list'),counter=$(home?'home-rc-review-count':'rc-review-count');
 list.replaceChildren();set(counter,'');if(!allowed)return;
 const rows=rcReviewQueue();
 if(rows===null){set(counter,'Indisponible');empty(list,'Les données nécessaires à la validation sont indisponibles. Actualisez ou contactez votre gestionnaire.');return;}
 set(counter,rows.length+' rapport(s) à valider');
 if(!rows.length){empty(list,'Aucun rapport en attente de votre validation.');return;}
 for(const {d,r} of (home?rows.slice(0,5):rows))list.append(item(dossierLabel(d.id)+' · '+val(r.Titre,'Rapport')+' · V'+r.Version,'Référent : '+val(d.EC_Email)+' · Création : '+traceDate(r.Date_Creation),r.Etat_Circuit_ACL==='Brouillon'?'Validation directe — mon rapport':r.Createur_Email===shareIdentity()?'À valider — mon rapport':'À valider RC',()=>{const fresh=rcReviewQueue();if(!fresh?.some(x=>x.r.id===r.id)){status('Ce rapport n’est plus en attente de votre validation. Actualisez.',true);return;}openDocument('rapports',r.id);}));
 if(home&&rows.length>5)empty(list,'Les autres rapports sont disponibles dans la rubrique Rapports à valider.');
}
// R12.17 — file personnelle de correction : RC référent compris, aucune donnée supplémentaire.
function reportCorrectionQueue(){
 if(ui.techOwner||ui.centralAllowed||roleNavigation()['correction-rapport']!==true)return [];
 const actor=shareIdentity(),M=window.SigmaCircuitRapport,R=window.SigmaRapportsCore;
 if(!actor||!M||!R||!Array.isArray(state.dossiers)||!Array.isArray(state.rapports))return null;
 const result=[];
 for(const d of state.dossiers){
  if(!(explicitManager(d,actor)||R.rcWriter(d,actor))||d.EC_Habilite_ACL!==true||!['Nouveau','En cours'].includes(d.Statut)||d.Date_Cloture)continue;
  let r;try{r=M.latest(state.rapports,d.id);}catch{return null;}
  if(!r||r.Version_Courante_ACL!==true||r.Etat_Circuit_ACL!==M.STATES.REJECTED||!R.canCreateVersion(d,state.rapports,actor))continue;
  result.push({d,r});
 }
 return result.sort((a,b)=>(Number(a.r.Date_Creation)||0)-(Number(b.r.Date_Creation)||0)||a.r.id-b.r.id);
}
function updateReportCorrectionNav(){const el=$('report-correction-nav-count');if(!el)return;const rows=reportCorrectionQueue();set(el,rows===null?'':rows.length?' ('+rows.length+')':'');}
function renderReportCorrection(home=false){
 const allowed=roleNavigation()['correction-rapport']===true;
 const panel=$('home-report-correction');if(home)panel.hidden=!allowed;
 const list=$(home?'home-report-correction-list':'report-correction-list'),counter=$(home?'home-report-correction-count':'report-correction-count');
 list.replaceChildren();set(counter,'');if(!allowed)return;
 const rows=reportCorrectionQueue();
 if(rows===null){set(counter,'Indisponible');empty(list,'Les données de correction sont indisponibles. Actualisez ou contactez votre gestionnaire.');return;}
 set(counter,rows.length+' rapport(s) à corriger');
 if(!rows.length){empty(list,'Aucun rapport à corriger sur vos dossiers.');return;}
 for(const {d,r} of (home?rows.slice(0,5):rows))list.append(item(dossierLabel(d.id)+' · '+val(r.Titre,'Rapport')+' · V'+r.Version,'Ouvrir le rapport pour consulter le motif et préparer une nouvelle version','Correction demandée',()=>{const fresh=reportCorrectionQueue();if(!fresh?.some(x=>x.r.id===r.id)){status('Ce rapport n’est plus à corriger ou n’est plus accessible. Actualisez.',true);return;}openDocument('rapports',r.id);}));
 if(home&&rows.length>5)empty(list,'Les autres rapports sont disponibles dans la rubrique Rapports à corriger.');
}

// R12.29.4 UX — uniquement présentation des lignes retournées par Grist.
const uxView={page:1,key:'',rows:[],lastOpened:null,identity:null};
function uxClearProjection(){uxView.rows=[];uxView.lastOpened=null;for(const id of ['dossiers','ux-priority-list','metrics','ux-secondary-totals','ux-case-totals','ux-case-stage','ux-case-next','ux-detail-position','ux-results','ux-page-label'])$(id)?.replaceChildren();$('ux-prev-case').disabled=true;$('ux-next-case').disabled=true;$('ux-pager').hidden=true;}

const uxActionStages=new Set(['Nouveau','Entretien à enregistrer','Compte rendu à rédiger','Anonymat levé — rapport à préparer','Rapport à soumettre','Rapport à valider directement (responsable de cellule)','Rapport à corriger','Rapport validé — à transmettre']);
const uxWaitingStages=new Set(['Rendez-vous planifié','En attente de signature','Rapport en attente de validation RC']);
function uxIsAction(d,stage=dossierProgress(d)){return d.Archivee_ACL!==true&&((manageDossier(d)&&activityWritable(d)&&uxActionStages.has(stage)&&stage!=='Rapport à valider directement (responsable de cellule)')||(window.SigmaRapportsCore?.rcWriter(d,shareIdentity())&&['Nouveau','En cours'].includes(d.Statut)&&!d.Date_Cloture&&['Anonymat levé — rapport à préparer','Rapport à soumettre','Rapport à valider directement (responsable de cellule)','Rapport à corriger','Rapport validé — à transmettre','Rapport en attente de validation RC'].includes(stage))); }
function uxTone(d,stage){return uxIsAction(d,stage)?'action':uxWaitingStages.has(stage)?'waiting':d.Statut==='Clôturé'||d.Archivee_ACL===true?'done':stage==='Avancement indisponible'?'unknown':'neutral';}
const uxNextLabels=Object.freeze({'Nouveau':'Prendre connaissance du signalement','Entretien à enregistrer':'Enregistrer l’entretien','Compte rendu à rédiger':'Rédiger le compte rendu','Anonymat levé — rapport à préparer':'Préparer le rapport','Rapport à soumettre':'Préparer la soumission du rapport','Rapport à valider directement (responsable de cellule)':'Valider le rapport en tant que responsable de cellule', 'Rapport en attente de validation RC':'Examiner, compléter ou valider le rapport','Rapport à corriger':'Consulter la demande de correction du rapport','Rapport validé — à transmettre':'Préparer la transmission à l’autorité de traitement'});
function uxStageHint(d,stage){const tone=uxTone(d,stage);if(tone==='action')return uxNextLabels[stage]||'Étape à suivre sur votre dossier';if(tone==='waiting')return 'Attente ou rendez-vous planifié';if(tone==='done')return 'Dossier clôturé';if(tone==='unknown')return 'Informations insuffisantes pour déterminer l’avancement';return 'Consulter les informations et actions autorisées';}
function uxPageSize(){const n=Number($('ux-page-size').value);return [10,25,50].includes(n)?n:10;}
function uxFilterKey(){return JSON.stringify([$('dossier-scope').value,dossierCategoryValue(),$('archive-year').value,searchOptions(),$('ux-attention').value,uxPageSize()]);}
function uxCaseRow(d){
 const stage=dossierProgress(d),tone=uxTone(d,stage),row=node('button','ux-case-row');row.type='button';row.dataset.caseId=String(d.id);row.dataset.tone=tone;
 const main=node('span','ux-case-main');const id=node('strong','ux-case-id',dossierLabel(d.id));const info=node('span','ux-case-meta','Saisine : '+C.formatDate(d.Date_Saisine)+' · '+val(d.Canal));
 const more=node('span','ux-case-more','Création : '+(d.Date_Creation?traceDate(d.Date_Creation):'Non tracée')+' · Référent : '+val(d.EC_Email,'Non affecté')+(manageDossier(d)?'':rcDossier(d)?' · Responsable de cellule':collaborateDossier(d)?' · Collaboration':' · Lecture seule'));
 main.append(id,info,more,opinionBadge(d.id));const stateBox=node('span','ux-case-state');stateBox.append(node('span','ux-stage',dossierStageLabel(stage)),node('small','ux-next-hint',uxStageHint(d,stage)));const arrow=node('span','ux-chevron','›');arrow.setAttribute('aria-hidden','true');row.append(main,stateBox,arrow);
 row.addEventListener('click',()=>{if(showDossier(d.id)){uxView.lastOpened=d.id; $('dossier-title').setAttribute('tabindex','-1');$('dossier-title').focus({preventScroll:true});}});return row;
}
function uxRenderRows(input){
 const list=$('dossiers'),label=$('ux-results'),pager=$('ux-pager');list.replaceChildren();list.classList.toggle('ux-compact',$('ux-density').value==='compact');
 const key=uxFilterKey();if(key!==uxView.key){uxView.key=key;uxView.page=1;uxView.lastOpened=null;}
 if(input===null){uxView.rows=[];pager.hidden=true;set(label,'Dossiers indisponibles pour ce compte.');return null;}
 let rows=input.slice(),mode=$('ux-attention').value;
 if(mode==='action')rows=rows.filter(d=>uxIsAction(d));else if(mode==='waiting')rows=rows.filter(d=>uxWaitingStages.has(dossierProgress(d)));
 if($('search-sort').value==='attention')rows.sort((a,b)=>Number(uxIsAction(b))-Number(uxIsAction(a)));
 uxView.rows=rows;const size=uxPageSize(),pages=Math.max(1,Math.ceil(rows.length/size));uxView.page=Math.max(1,Math.min(uxView.page,pages));const offset=(uxView.page-1)*size;
 set(label,rows.length?`${offset+1}–${Math.min(offset+size,rows.length)} sur ${rows.length} dossier(s)`:'Aucun dossier correspondant aux critères.');
 set($('ux-page-label'),`Page ${uxView.page} sur ${pages}`);pager.hidden=rows.length===0;$('ux-prev-page').disabled=uxView.page<=1;$('ux-next-page').disabled=uxView.page>=pages;
 if(!rows.length)empty(list,'Aucun dossier pour ces critères. Modifiez la recherche ou réinitialisez les filtres.');
 for(const d of rows.slice(offset,offset+size))list.append(uxCaseRow(d));return rows;
}
function uxRenderDetail(d){
 $('ux-dossier-list-panel').hidden=!!d; if(!d)return;
 const stage=dossierProgress(d);set($('ux-case-stage'),dossierStageLabel(stage));set($('ux-case-next'),uxStageHint(d,stage));$('ux-case-stage').dataset.tone=uxTone(d,stage);
 const pos=uxView.rows.findIndex(x=>Number(x.id)===Number(d.id));set($('ux-detail-position'),pos<0?'Hors de la liste filtrée':`${pos+1} / ${uxView.rows.length}`);$('ux-prev-case').disabled=pos<=0;$('ux-next-case').disabled=pos<0||pos+1>=uxView.rows.length;
 const counts=$('ux-case-totals'),r=C.relation(state,d.id);counts.replaceChildren();for(const [title,key,tab] of [['Entretiens','entretiens','entretiens'],['Comptes rendus','cr','entretiens'],['Rapports','rapports','rapports']]){const v=Array.isArray(state[key])&&(key!=='cr'||Array.isArray(state.entretiens))?r[key].length:'—';const b=node('button','ux-case-count');b.type='button';b.append(node('strong',null,v),node('span',null,title));b.addEventListener('click',()=>{const t=document.querySelector('nav [data-detail-tab="'+tab+'"]');if(t&&!t.hidden&&!t.disabled)t.click();});counts.append(b);}
}
function uxHomeScope(){return 'all';}
function uxResetFilters(){for(const id of ['search','status-filter','search-period','search-start','search-end','search-cell','search-ec','archive-year'])$(id).value='';$('search-date-field').value='Date_Creation';$('search-mode').value='any';$('search-sort').value='recent';for(const i of document.querySelectorAll('#search-motifs input,#search-criteres input'))i.checked=false;$('ux-attention').value='all';uxView.page=1;uxView.key='';}
// Retour par le menu : liste principale, sans modifier les liens directs ni les données.
function resetDossierEntry(){clearDrafts();resetRdv();ui.selected=null;uxResetFilters();$('dossier-scope').value='all';$('dossier-category').value='active';uxView.lastOpened=null;selectDetail('synthese');}
function uxCheckIdentity(){const key=JSON.stringify([ui.techOwner===true,ui.centralAllowed===true,shareIdentity(),uxProfile()]);if(uxView.identity!==null&&uxView.identity!==key){uxResetFilters();$('dossier-scope').value='all';$('dossier-category').value='active';ui.selected=null;clearDrafts();resetRdv();$('dossier-detail').hidden=true;$('ux-dossier-list-panel').hidden=false;}uxView.identity=key;}
function uxHomeOpen(mode){if(ui.busy||roleNavigation().dossiers!==true||((openedEditors.size||hasDraft())&&!abandonEditors()))return;clearDrafts();resetRdv();ui.selected=null;uxResetFilters();$('dossier-scope').value=uxHomeScope();$('dossier-category').value='active';$('ux-attention').value=mode;nav('dossiers',true);}
function uxProfile(){return ui.techOwner?'Administration technique':ui.centralAllowed?'Administration métier':managedRcCells().length?'Responsable de cellule':roleNavigation().dossiers?'Espace écoutante, écoutant':portalRoles().at&&portalRoles().expert?'Autorité de traitement / Experte, expert':portalRoles().at?'Autorité de traitement':portalRoles().expert?'Experte, expert':'Espace de travail';}
function uxHome(){
 set($('ux-today'),new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date()));set($('ux-welcome-title'),managedRcCells().length?'Bienvenue dans votre espace responsable de cellule':'Bienvenue dans votre espace de travail');set($('ux-welcome-copy'),managedRcCells().length?'Retrouvez le suivi de votre cellule, les rapports à valider et les dossiers autorisés.':roleNavigation().dossiers?'Retrouvez vos dossiers, les étapes à suivre et vos rendez-vous.':'Retrouvez les rubriques accessibles selon vos habilitations.');
 const allowed=roleNavigation(),scope=uxHomeScope(),rows=Array.isArray(state.dossiers)?state.dossiers.filter(d=>dossierCategory(d)==='active'):null;set($('ux-home-scope'),'Tous vos dossiers actifs accessibles (personnels, partagés et supervision autorisée)');
 const day=localDate(new Date());const today=Array.isArray(state.rdv)&&Array.isArray(state.dossiers)?state.rdv.filter(r=>appointmentAllowed(r)&&r.Statut!=='Annulé'&&rdvDate(r.Debut)&&Number.isFinite(rdvDate(r.Debut).getTime())&&localDate(rdvDate(r.Debut))===day).length:'—';
 const items=[['Dossiers actifs',rows?.length??'—','Consulter le périmètre','active',()=>uxHomeOpen('all')],['Étapes à suivre',rows?rows.filter(d=>uxIsAction(d)).length:'—','Sur mes dossiers gérables','action',()=>uxHomeOpen('action')],['En attente / planifiés',rows?rows.filter(d=>uxWaitingStages.has(dossierProgress(d))).length:'—','Signature, validation ou RDV','waiting',()=>uxHomeOpen('waiting')],['Rendez-vous aujourd’hui',today,'Agenda des dossiers accessibles','agenda',()=>{if(!ui.busy&&allowed.agenda&&((!openedEditors.size&&!hasDraft())||abandonEditors()))nav('agenda');}]];
 const totals=$('ux-secondary-totals');totals.replaceChildren();for(const [label,key] of [['Dossiers accessibles','dossiers'],['Entretiens','entretiens'],['Versions CR','cr'],['Rapports','rapports']]){const e=node('span');e.append(node('strong',null,count(state,key)),document.createTextNode(' '+label));totals.append(e);}const priority=$('ux-priority-list');priority.replaceChildren();if(!rows)empty(priority,'Étapes de suivi indisponibles.');else{const actions=C.sorted(rows.filter(d=>uxIsAction(d)));if(!actions.length)empty(priority,'Aucune étape à suivre identifiée sur ce périmètre.');for(const d of actions.slice(0,4)){const stage=dossierProgress(d);const tab=/compte rendu|correction du CR/i.test(stage)?'entretiens':/rapport/i.test(stage)&&!stage.includes('levée')?'rapports':'synthese';priority.append(item(uxNextLabels[stage]||dossierStageLabel(stage),dossierLabel(d.id)+' · '+dossierStageLabel(stage),null,()=>showDossier(d.id,tab)));}}$('ux-all-actions').disabled=!allowed.dossiers;const root=$('metrics');root.replaceChildren();for(const [title,value,detail,tone,fn] of items){const b=node('button','metric ux-metric');b.type='button';b.dataset.tone=tone;b.append(node('span','label',title),node('strong',null,value),node('small',null,detail),node('span','ux-metric-arrow','›'));b.disabled=!allowed[tone==='agenda'?'agenda':'dossiers']||value==='—';b.addEventListener('click',fn);root.append(b);}
}
function uxInit(){
 const toggle=$('ux-menu-toggle');toggle.addEventListener('click',()=>{const collapsed=document.querySelector('.app').classList.toggle('ux-menu-collapsed');toggle.textContent=collapsed?'›':'‹';toggle.setAttribute('aria-expanded',String(!collapsed));toggle.setAttribute('aria-label',collapsed?'Afficher le menu':'Réduire le menu');toggle.title=collapsed?'Afficher le menu':'Réduire le menu';});toggle.setAttribute('aria-label','Réduire le menu');
 $('ux-back-list').addEventListener('click',()=>$('close-detail').click());$('ux-all-actions').addEventListener('click',()=>uxHomeOpen('action'));
 for(const [id,delta] of [['ux-prev-case',-1],['ux-next-case',1]])$(id).addEventListener('click',()=>{if(ui.busy)return;const pos=uxView.rows.findIndex(x=>Number(x.id)===Number(ui.selected)),d=pos<0?null:uxView.rows[pos+delta];if(d&&showDossier(d.id)){uxView.lastOpened=d.id;$('dossier-title').setAttribute('tabindex','-1');$('dossier-title').focus({preventScroll:true});}});
 for(const [id,delta] of [['ux-prev-page',-1],['ux-next-page',1]])$(id).addEventListener('click',()=>{if(ui.selected!==null||ui.busy)return;uxView.page+=delta;renderDossiers();$('ux-results').scrollIntoView?.({block:'nearest'});});
 for(const id of ['ux-attention','ux-density','ux-page-size'])$(id).addEventListener('change',renderDossiers);
 // Icons are static and decorative; button text and existing role checks remain authoritative.
 const icons={accueil:'home',nouveau:'plus',dossiers:'folder',agenda:'calendar',taches:'check',entretiens:'clock',cr:'file',rapports:'file','validation-rc':'check','correction-rapport':'refresh',pilotage:'chart',rc:'eye',organisation:'building',composition:'users','gestion-at':'users','gestion-experts':'expert','gestion-ec':'users','documents-admin':'exchange',conventions:'exchange',administration:'settings','archives-central':'archive','archives-rc':'archive','pilotage-national':'chart','stats-param':'settings'};
 const paths={expert:'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21v-3a6 6 0 0 1 6-6h1a6 6 0 0 1 5 3 M18 10l1.5 3 3.3.5-2.4 2.4.6 3.4-3-1.6-3 1.6.6-3.4-2.4-2.4 3.3-.5z',home:'M3 10 12 3l9 7v10H3z M9 20v-6h6v6',plus:'M12 5v14 M5 12h14',folder:'M3 7h6l2 2h10v11H3z',calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2',check:'M5 12l4 4L19 6',clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2',file:'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8',refresh:'M20 5v5h-5 M4 19v-5h5 M5 10a7 7 0 0 1 12-5l3 5 M4 14l3 5a7 7 0 0 0 12-5',chart:'M4 3v17h17 M8 15v-4 M13 15V7 M18 15V4',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',building:'M4 21V3h16v18 M2 21h20 M8 7h2 M14 7h2 M8 11h2 M14 11h2 M10 21v-6h4v6',users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21v-3a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v3 M17 4a3 3 0 0 1 0 6 M18 13a5 5 0 0 1 4 5v3',clip:'M9 14l6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l9-9 M7 16l8-8',exchange:'M3 8h18 M16 3l5 5-5 5 M21 16H3 M8 11l-5 5 5 5',settings:'M4 5h16 M4 12h16 M4 19h16 M8 3v4 M16 10v4 M10 17v4',archive:'M3 4h18v5H3z M5 9v12h14V9 M10 13h4'};
 for(const b of document.querySelectorAll('#nav [data-tab]')){const ns='http://www.w3.org/2000/svg',icon=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');icon.setAttribute('class','ux-nav-icon');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false');path.setAttribute('d',paths[icons[b.dataset.tab]]||paths.file);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.75');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');icon.append(path);b.prepend(icon);}
}

function renderHome(){renderAnonymes();syncExpertAvis();renderRcReview(true);renderReportCorrection(true);const allowed=roleNavigation();if(allowed.dossiers){if(rcReviewQueue()?.length===0)$('home-rc-review').hidden=true;if(reportCorrectionQueue()?.length===0)$('home-report-correction').hidden=true;}$('home-dossier-content').hidden=!allowed.dossiers;$('ux-home-summary').hidden=!allowed.dossiers;const pr=portalRoles();const any=pr.at||pr.expert||Object.entries(allowed).some(([key,ok])=>key!=='accueil'&&ok);const message=$('home-profile-message');message.hidden=!!allowed.dossiers;set(message,any?'Sélectionnez une rubrique dans le menu de gauche ou rouvrez l’Espace métier pour choisir votre espace.':'Aucune rubrique métier accessible. Contactez votre gestionnaire si nécessaire.');uxHome();
renderTaskHome();renderUpcoming();const recent=$('recent-dossiers');recent.replaceChildren();if(state.dossiers===null)empty(recent,'Table dossiers inaccessible : ne pas déduire le nombre de dossiers de la cellule.');else if(!state.dossiers.length)empty(recent,'Aucun dossier accessible.');else for(const d of C.sorted(state.dossiers).slice(0,6))recent.append(item(dossierLabel(d.id),'Canal : '+val(d.Canal)+' · Écoutante, écoutant : '+val(d.EC_Email,'Non affecté'),dossierStageLabel(dossierProgress(d)),()=>showDossier(d.id)));
const area=$('status-stats');area.replaceChildren();const stats=dossierProgressStats();if(!stats){empty(area,'Statistiques indisponibles : accès à la table dossiers refusé.');return;}if(!stats.total){empty(area,'Aucune donnée accessible.');return;}for(const [key,value] of Object.entries(stats.byStatus)){const row=node('div','status-row');row.append(node('span',null,dossierStageLabel(key)));const bar=node('span','bar'),inner=document.createElement('i');inner.style.width=(100*value/stats.total)+'%';bar.append(inner);row.append(bar,node('span','value',value));area.append(row);}}
function renderDossiers(){const scope=$('dossier-scope'),rc=scope.querySelector('option[value=rc]');const hasRc=(state.dossiers||[]).some(rcDossier);if(rc)rc.hidden=!hasRc;if(scope.value==='rc'&&!hasRc)scope.value='all';set($('dossier-scope-note'),scope.value==='all'?'Tous les dossiers accessibles selon vos habilitations : personnels, partagés et responsabilité de cellule. Les archives restent dans leur rubrique dédiée.':scope.value==='rc'?'Dossiers sous votre responsabilité dont la levée de l’anonymat permet l’accès au contenu. '+(roleNavigation().rc?'La supervision avant levée reste dans la rubrique Supervision des responsables de cellule.':'La supervision non nominative avant levée reste à intégrer.'):scope.value==='sent'?'Dossiers dont vous avez préparé un partage, y compris les partages révoqués.':$('dossier-scope').value==='received'?'Dossiers partagés en consultation ou en collaboration, hors dossiers sous votre responsabilité de cellule.':'Dossiers dont vous êtes le référent.');syncDossierCategoryCounts();const year=$('archive-year'),priorYear=year.value; $('archive-year-label').hidden=dossierCategoryValue()!=='archives';year.replaceChildren(new Option('Toutes les années',''));for(const y of [...new Set((state.dossiers||[]).filter(d=>d.Archivee_ACL===true&&dossierScope(d)).map(window.SigmaArchives.yearOf))].filter(Boolean).sort((a,b)=>b-a))year.add(new Option(y,String(y)));if([...year.options].some(o=>o.value===priorYear))year.value=priorYear;const rows=uxRenderRows(visibleDossiers());set($('dossier-counter'),rows===null?'Indisponible':rows.length+' dossier(s)');if(rows===null){empty($('dossiers'),'Accès non autorisé à la table dossiers. Aucun contournement de la sécurité.');$('dossier-detail').hidden=true;$('ux-dossier-list-panel').hidden=false;return;}renderDetail();}
function pill(label,value){return node('span',null,label+' : '+val(value));}
// Les droits de gestion ne changent pas : aucune ouverture supplémentaire des partages/transferts.
function canOpenDossierExperts(d){const actor=shareIdentity();return !!(d&&actor&&!ui.techOwner&&!ui.centralAllowed&&window.SigmaExpertsCore?.dossierManager(d,actor,state.cellules));}
function syncDossierAccessTabs(d){const writable=manageDossier(d),historique=writable||collaborateDossier(d)||window.SigmaDossierCloture?.authorized(d,shareIdentity()),expert=canOpenDossierExperts(d);const cycle=window.SigmaDossierCloture?.authorized(d,shareIdentity());const tabs={partages:writable||expert||cycle,historique,'avis-experts':expert||Boolean(expertAvis.forDossier(d.id)?.length)};for(const [t,allowed] of Object.entries(tabs)){const b=document.querySelector('nav [data-detail-tab="'+t+'"]');if(b)b.hidden=!allowed;}const old=document.querySelector('nav [data-detail-tab="suivi"]');if(old)old.hidden=true;if((ui.detailTab==='partages'||ui.detailTab==='suivi')&&!writable&&!expert&&!cycle||ui.detailTab==='historique'&&!historique||ui.detailTab==='avis-experts'&&!tabs['avis-experts'])selectDetail('synthese');const msg=$('dossier-access-hint');if(msg){msg.hidden=writable;set(msg,writable?'':expert?'Vous pouvez gérer les consultations Expert selon vos droits sur ce dossier. Les partages RC/EC et le transfert restent réservés au référent dans cette version.':'Le suivi des habilitations, les partages et le transfert sont réservés au référent disposant du droit de gestion (ou au propriétaire du document).');}}
function renderDetail(){$('dossier-qualification')?.replaceChildren();$('dossier-completude')?.replaceChildren();const section=$('dossier-detail');$('dossier-meta-complement')?.replaceChildren();$('dossier-cloture').replaceChildren();$('dossier-cloture').hidden=true;const d=(state.dossiers||[]).find(x=>x.id===ui.selected);section.hidden=!d;const moreDetails=$('dossier-complement');if(moreDetails&&moreDetails.dataset.dossier!==String(d?.id??'')){moreDetails.open=false;moreDetails.dataset.dossier=String(d?.id??'');}uxRenderDetail(d);if(!d){syncExpertAvis();window.SigmaDossierExperts?.clear($('dossier-experts-root'));window.SigmaDossierBibliotheque?.clear($('dossier-bibliotheque'));orientationsUI?.clear();for(const id of ['suivi-avancement','suivi-referent','transfer-history','transfer-requests'])$(id).replaceChildren();$('transfer-cible').replaceChildren();$('transfer-form').reset();return;}set($('dossier-title'),dossierLabel(d.id));const props=$('dossier-meta');props.replaceChildren();const journal=dossierTrace(d);props.append(pill('Canal',d.Canal==='Autre'&&d.Precision_Canal?'Autre : '+d.Precision_Canal:d.Canal),pill('Création journalisée',journal[0].replace(/^Création journalisée : /,'')),pill('Personne qui signale',d.Auteur_Contact==='Autre'&&d.Precision_Auteur_Contact?'Autre : '+d.Precision_Auteur_Contact:d.Auteur_Contact));const more=$('dossier-meta-complement');more.replaceChildren();more.append(pill('Avancement',dossierStageLabel(dossierProgress(d))),pill('Statut administratif',d.Archivee_ACL===true?'Clôturé · archivé':d.Statut),pill('Date de saisine',C.formatDate(d.Date_Saisine)),pill('Date de création',d.Date_Creation?traceDate(d.Date_Creation):'Non tracée'),pill('Écoutante, écoutant affecté',d.EC_Email),pill('Heure de saisine',d.Heure_Saisine),node('span',null,journal[1]));$('initial-open').hidden=!initialWritable(d);const startButton=$('dossier-start');if(startButton){startButton.hidden=!canStartDossier(d);startButton.disabled=ui.busy;}const related=C.relation(state,d.id);
renderCloture(d);renderParcoursSignatures(d,related);const lift=$('dossier-lift-shortcut');if(lift){lift.hidden=!!ui.techOwner||!quickEnabled()||!historyReady()||!window.SigmaParcoursMetier?.canLift(d,shareIdentity());lift.disabled=ui.busy;}renderCombinedEntretiens(d,related);
const rs=$('dossier-rapports');rs.replaceChildren();if(state.rapports===null)empty(rs,'Rapports non accessibles.');else if(!related.rapports.length)empty(rs,'Aucun rapport accessible.');else for(const r of [...related.rapports].sort((a,b)=>Number(b.Version)-Number(a.Version)))rs.append(item(childLabel(r,'Rapport v'+val(r.Version)),val(r.Titre,'Sans titre')+' · '+versionTrace(r),window.SigmaRapportsCore.stateLabel(r),()=>openDocument('rapports',r.id)));
selectDetail(ui.detailTab);const writable=manageDossier(d);set($('dossier-access-mode'),writable?'Gestion du dossier':rcDossier(d)?(collaborateDossier(d)?'Responsable de cellule · collaboration autorisée':'Responsable de cellule · droits rapport selon habilitation'):collaborateDossier(d)?'Collaboration · gestion du dossier':'Lecture seule');for(const id of ['transfer-section','dossier-actions','dossier-quick-actions'])$(id).hidden=!writable;$('dossier-share-form').hidden=!explicitManager(d);$('dossier-quick-actions').hidden=!activityWritable(d)&&!documentSeriesWritable(d,state.rapports,'Dossier',d.id);$('quick-entretien').hidden=!activityWritable(d)||!E.canCreateEntretien(d);$('quick-cr').hidden=!documentWritable(d);$('quick-report').hidden=!documentSeriesWritable(d,state.rapports,'Dossier',d.id);syncDossierAccessTabs(d);renderDossierRdv(d);renderFacts(d);window.SigmaCompletudeMetier?.mount($('dossier-completude'),window.SigmaCompletudeMetier.firstContact(d,state.faits,state.discriminations),{title:'Premier contact — complétude',note:'Indications sur la projection visible, sans validation exhaustive. Les données peuvent être complétées progressivement, sans lever l’anonymat. Utiliser les formulaires habituels si vous êtes habilité.'});renderQualification(d);renderCorrections(d);renderQuickEntry(d,related);renderTransfer(d);renderDossierPartages(d);renderDossierExperts(d);syncEditors();const act=$('dossier-actions');act.replaceChildren();for(const title of ['Dossiers et faits','Entretiens et comptes rendus','Préparations et révocations de CR','Rapports internes']){const link=configLink(title);if(link)act.append(makeLink('Ouvrir : '+title,link,'inline-link'));}}

// V2.8.0.4.5.2 — journal métier des opérations effectuées dans cet espace.
const HISTORY_TABLE='SIGMA_V2_DOSSIERS_HISTORIQUE_TEST';
const HISTORY_LABELS={Date_Saisine:'Date de saisine',Heure_Saisine:'Heure de saisine',Canal:'Canal',Auteur_Contact:'Personne qui signale',Objet_Initial:'Objet initial',Categorie:'Qualification',Date_Fait:'Date du fait',Commentaire_Non_Nominatif:'Commentaire non nominatif',Criteres:'Critères de discrimination',Retire:'Retiré',Motif_Retrait:'Motif du retrait',Faits:'Faits initiaux',Date_Entretien:'Date de l’entretien',Type:'Type d’entretien',Modalite:'Modalité',Observation_Non_Nominative:'Observation non nominative'};
// V2.8.0.5.2.2 — attribution issue des données accessibles, jamais du référent par défaut.
function traceEmail(v){return typeof v==='string'&&/^[^\s@]+@[^\s@]+$/.test(v.trim())?v.trim():'Non tracé';}
function traceDate(v){const n=Number(v);return Number.isFinite(n)&&n>0&&Number.isFinite(new Date(n*1000).getTime())?formatRdv(n):'Date non tracée';}
function creationTrace(r,field='Createur_Email'){return 'Créé par : '+traceEmail(r[field])+' · '+traceDate(r.Date_Creation);}
function versionTrace(r){return 'Auteur de cette version : '+traceEmail(r.Createur_Email)+' · '+traceDate(r.Date_Creation);}
function entretienTrace(r){return creationTrace(r)+' · Dernière correction journalisée : '+traceEmail(r.Dernier_Modificateur_Email)+' · '+traceDate(r.Date_Derniere_Modification);}
function latestTrace(rows){return [...rows].sort((a,b)=>Number(b.Date_Action||0)-Number(a.Date_Action||0)||Number(b.id)-Number(a.id))[0];}
function rdvTrace(r){const last=latestTrace((state.rdvHist||[]).filter(x=>sameId(x.RDV,r.id)));return 'Créé par : '+traceEmail(r.Auteur_Email)+(last?' · Dernière modification journalisée : '+traceEmail(last.Auteur_Email)+' · '+traceDate(last.Date_Action):' · Modification non tracée');}
function dossierTrace(d){const rows=(state.corrections||[]).filter(x=>sameId(x.Dossier,d.id));const creation=latestTrace(rows.filter(x=>x.Action==='Création du signalement'));const last=latestTrace(rows.filter(x=>x.Action==='Correction du signalement'));return ['Création journalisée : '+traceEmail(creation?.Auteur_Email)+' · '+traceDate(creation?.Date_Action),'Dernière correction visible : '+traceEmail(last?.Auteur_Email)+' · '+traceDate(last?.Date_Action)];}
function factTrace(r){const last=latestTrace((state.corrections||[]).filter(x=>sameId(x.Dossier,r.Dossier)&&sameId(x.Fait_Numero,r.id)&&['Correction de fait','Retrait de fait'].includes(x.Action)));return 'Dernière correction/retrait visible : '+traceEmail(last?.Auteur_Email)+' · '+traceDate(last?.Date_Action);}
function entretienCorrectionAction(fresh,payload){const changes=Object.fromEntries(Object.entries(payload).filter(([k,v])=> (fresh[k]??'')!==(v??'')));if(!Object.keys(changes).length)return null;const action=historyAction(fresh.Dossier,"Correction d'entretien",Object.fromEntries(Object.keys(changes).map(k=>[k,fresh[k]??null])),changes);action[3].Entretien=fresh.id;return action;}
function historyReady(){return Array.isArray(state.corrections);}
function historyAction(dossier,action,before,after,fait=0){
 return ['AddRecord',HISTORY_TABLE,null,{Dossier:dossier,Action:action,Fait_Numero:fait,Avant_JSON:JSON.stringify(before),Apres_JSON:JSON.stringify(after)}];
}
function factHistorySnapshot(f,criteria){return f?{Categorie:f.Categorie,Date_Fait:f.Date_Fait??null,Commentaire_Non_Nominatif:f.Commentaire_Non_Nominatif??'',Criteres:criteria,Retire:f.Retire===true,Motif_Retrait:f.Motif_Retrait||''}:{};}
function factHistoryAction(dossier,data,fs,cs){
 const old=data.id===null?null:fs.find(r=>sameId(r.id,data.id));
 const before=factHistorySnapshot(old,old?criteriaOf(cs,old.id).filter(r=>r.Retire===false).map(r=>r.Critere):[]);
 const after=data.retire?{...before,Retire:true,Motif_Retrait:String(data.reason).trim(),Criteres:[]}:{Categorie:data.category,Date_Fait:data.date,Commentaire_Non_Nominatif:data.comment,Criteres:data.selected,Retire:false,Motif_Retrait:''};
 return historyAction(dossier,data.retire?'Retrait de fait':old?'Correction de fait':'Ajout de fait',before,after,old?old.id:0);
}
for(const f of [...window.SigmaQualification.FIELDS,...window.SigmaEntretienDetails.FIELDS])HISTORY_LABELS[f.key]=f.label;
HISTORY_LABELS[window.SigmaParticipantsEntretien.FIELD]=window.SigmaParticipantsEntretien.LABEL;
function historyValue(key,value){if(key===window.SigmaParticipantsEntretien.FIELD)return window.SigmaParticipantsEntretien.display(value);const field=window.SigmaQualification.FIELDS.find(f=>f.key===key);if(field){try{return window.SigmaQualification.display(field,value===undefined?null:value);}catch{return 'Valeur non exploitable';}}if(value===null||value===undefined||value==='')return '—';if(['Date_Saisine','Date_Fait','Date_Entretien'].includes(key))return C.formatDate(value);if(typeof value==='boolean')return value?'Oui':'Non';if(Array.isArray(value))return value.map(v=>typeof v==='object'?JSON.stringify(v):String(v)).join(' · ')||'—';return String(value);}
function historyObject(raw){try{const value=JSON.parse(raw);return value&&typeof value==='object'&&!Array.isArray(value)?value:null;}catch{return null;}}
// R12.22B.1 — présentation de la clôture dès que le rapport final est validé.
// Le statut Nouveau ne dispense jamais de la transition administrative existante.
function closureStartAvailable(d){return Boolean(canStartDossier(d)&&d.Rapport_Final_Valide_ACL===true&&Number(d.Rapport_Final_Valide_Id_ACL)>0&&d.RC_Eligible_ACL===true);}
function closureStartFingerprint(d){return JSON.stringify([initialFingerprint({...d,Statut:'Nouveau'}),...['Generation_Affectation','Preuve_Transfert_Id','Anonyme','Anonymat_Leve','Levee_Anonymat_Confirmee_ACL','RC_Eligible_ACL','Rapport_Final_Valide_ACL','Rapport_Final_Valide_Id_ACL','Evenement_Cloture','Evenement_Reouverture','Date_Reouverture','Referent_UI_ACL','Registre_Transitions'].map(k=>d[k]??null)]);}
async function startForClosure(d,M){
 const read=async()=>C.rows(await grist.docApi.fetchTable(C.TABLES.dossiers)).find(r=>Number(r.id)===Number(d.id));
 const fresh=await read();
 if(!historyReady()||Number(ui.selected)!==Number(d.id)||!closureStartAvailable(fresh)||closureStartFingerprint(fresh)!==closureStartFingerprint(d))throw Error('Dossier ou droits modifiés : actualisez les données.');
 await grist.docApi.applyUserActions([['UpdateRecord',C.TABLES.dossiers,d.id,{Statut:'En cours'}],historyAction(d.id,'Correction du signalement',{Statut:'Nouveau'},{Statut:'En cours'})]);
 const current=await read();
 if(!current||Number(ui.selected)!==Number(d.id)||M.mode(current,shareIdentity())!=='close-standard'||closureStartFingerprint(current)!==closureStartFingerprint(d))throw Error('Passage en cours enregistré, mais clôture non autorisée ou dossier modifié.');
 return current;
}
function renderCloture(d){
 const root=$('dossier-cloture'),M=window.SigmaDossierCloture;
 if(d.Archivee_ACL===true){root.hidden=false;root.append(node('p','inline-note','Dossier archivé. Demandez le désarchivage à l’administration avant toute réouverture.'));return;}
 if(!M||ui.techOwner||!quickEnabled()||!historyReady())return;
 const needsStart=false,mode=M.mode(d,shareIdentity());
 if(!mode)return;
 const closing=M.closing(mode),standard=M.standard(mode);root.hidden=false;
 const box=node('details','closure-card');box.open=closing&&standard;
 box.append(node('summary',null,closing?'Clôturer le dossier':'Réouvrir le signalement'));
 const body=node('div','closure-body');
 if(closing&&standard)body.append(node('p','closure-ready','Rapport final validé — clôture possible'));
 body.append(node('p','closure-info',closing?'Le dossier devient non modifiable. Aucun CR ne sera déclaré signé ; l’anonymat reste inchangé. La mission de l’autorité de traitement demeure indépendante.':'La réouverture ne change pas la levée de l’anonymat ni les droits métier.'));
 if(needsStart)body.append(node('p','closure-step-note','Le statut administratif sera automatiquement passé en cours, puis clôturé. Ces deux opérations seront journalisées.'));
 const form=node('form','closure-form');
 const label=node('label','closure-field','Motif obligatoire'),input=node('textarea');input.rows=3;input.required=true;input.maxLength=2000;input.placeholder=closing?'Indiquez le motif de la clôture…':'Indiquez le motif de la réouverture…';label.append(input);form.append(label);
 const actions=node('div','closure-actions'),feedback=node('p','closure-feedback');feedback.setAttribute('role','status');
 const save=node('button','btn',closing?'Confirmer la clôture':'Confirmer la réouverture');save.type='submit';save.disabled=ui.busy;actions.append(save);form.append(actions,feedback);
 form.addEventListener('submit',async ev=>{
  ev.preventDefault();if(ui.busy||Number(ui.selected)!==Number(d.id)||!input.reportValidity())return;
  let reason;try{reason=M.motif(input.value);}catch(e){set(feedback,e.message);return;}
  if((openedEditors.size||hasDraft())&&!abandonEditors())return;
  if(!confirm(closing?'Clôturer ce dossier ?':'Réouvrir ce dossier ?'))return;
  quickBusy(true);save.disabled=true;input.disabled=true;
  try{
   const current=needsStart?await startForClosure(d,M):d;
   const updated=await M.transition(grist.docApi,current,mode,reason,shareIdentity());
   const category=$('dossier-category');if(category&&category.value!=='all'){category.value=dossierCategory(updated);$('status-filter').value='';}
   await reload();status(closing?'Clôture confirmée.':'Réouverture confirmée.');
  }catch(e){
   const detail=String(e.message||e);
   // Deux opérations distinctes : le premier passage peut avoir été enregistré.
   if(needsStart){await reload();status('Clôture non confirmée. Le passage en cours peut avoir été enregistré. Vérifiez le statut et l’historique avant de réessayer. '+detail,true);}
   else{set(feedback,detail);status('Transition non confirmée. Une demande peut avoir été journalisée. Actualisez avant de réessayer.',true);}
   save.disabled=false;input.disabled=false;
  }finally{quickBusy(false);}
 });
 body.append(form);box.append(body);root.append(box);
}
function renderAnnulation(root,d,e){const M=window.SigmaParcoursMetier;if(!M)return;if(e.Annule_ACL===true){const ev=(state.corrections||[]).filter(h=>sameId(h.Entretien,e.id)&&h.Action===M.CANCEL);root.append(node('p','hint',ev.length===1?'Annulé : '+val(ev[0].Motif_Annulation)+' · '+traceEmail(ev[0].Auteur_Email)+' · '+traceDate(ev[0].Date_Action):'Annulé — historique non accessible ou incohérent.'));return;}const actor=shareIdentity();if(ui.techOwner||ui.busy||!quickEnabled()||!historyReady()||!M.canCancel(d,e,actor))return;const box=node('details','cr-task');box.append(node('summary',null,'Annuler cet entretien'));const label=node('label',null,'Motif obligatoire'),input=node('textarea');input.required=true;input.maxLength=2000;input.rows=3;label.append(input);const b=node('button','btn btn-light','Confirmer l’annulation');b.type='button';const msg=node('p','hint');msg.setAttribute('role','status');b.addEventListener('click',async()=>{if(ui.busy||!input.reportValidity())return;try{M.reason(input.value);}catch(err){set(msg,err.message);return;}if(!confirm('Annuler définitivement cet entretien sans supprimer son historique ? Les versions seront conservées.'))return;if((openedEditors.size||hasDraft())&&!abandonEditors())return;quickBusy(true);b.disabled=true;try{await M.transition(grist.docApi,d,e,actor,'cancel',input.value);await reload();status('Entretien annulé et historique conservé.');}catch(err){set(msg,String(err.message||err));status('Annulation non confirmée. Actualisez avant de réessayer.',true);b.disabled=false;}finally{quickBusy(false);}});box.append(label,b,msg);root.append(box);}
function renderAnonymes(){const actor=shareIdentity();for(const id of ['home-anon-transmissions','rc-anon-transmissions'])window.SigmaTransmissionAnonyme?.renderInbox($(id),state.anonTransmissions,actor,{api:grist.docApi,canWrite:!ui.techOwner&&!ui.centralAllowed&&quickEnabled()&&!ui.busy,active:()=>['accueil','rc'].includes(ui.tab)&&shareIdentity()===actor&&roleNavigation().pilotage===true&&!ui.busy,reload,onStatus:status});}
function renderParcoursSignatures(d,related){const root=$('dossier-signatures');if(!root)return;root.replaceChildren();const actorAnonyme=shareIdentity();window.SigmaTransmissionAnonyme?.renderSend(root,{d,actor:actorAnonyme,c:shareCell(d),all:state.anonTransmissions,api:grist.docApi,active:()=>ui.tab==='dossiers'&&selectedDossier()?.id===d.id&&shareIdentity()===actorAnonyme&&!ui.busy&&!hasDraft()&&!openedEditors.size,canWrite:!ui.techOwner&&quickEnabled()&&!ui.busy,reload,onStatus:status});const M=window.SigmaParcoursMetier;if(!M)return;if(d.Levee_Anonymat_Confirmee_ACL===true){root.append(node('p','hint','Levée d’anonymat confirmée. '+(d.RC_Eligible_ACL===true?'Responsable de cellule autorisé.':'Accès du responsable de cellule suspendu : habilitation indisponible.')));return;}root.append(node('p','hint','Les échanges et la validation ont lieu hors SIGMA. La levée ouvre les droits du responsable de cellule.'));const actor=shareIdentity();if(ui.techOwner||ui.busy||!quickEnabled()||!historyReady()||!M.canLift(d,actor))return;const l=node('label','check-option'),c=node('input');c.type='checkbox';l.append(c,node('span',null,'Je confirme explicitement la levée de l’anonymat.'));const b=node('button','btn btn-primary','Lever l’anonymat');b.type='button';b.disabled=true;c.addEventListener('change',()=>{b.disabled=!c.checked||ui.busy;});b.addEventListener('click',async()=>{if(ui.busy||!c.checked||!confirm('Confirmer la levée de l’anonymat ?'))return;if((openedEditors.size||hasDraft())&&!abandonEditors())return;quickBusy(true);b.disabled=true;try{await M.transition(grist.docApi,d,null,actor,'lift',true);await reload();status('Confirmation de levée d’anonymat journalisée.');}catch(err){status('Confirmation non vérifiée : '+String(err.message||err)+'. Actualisez.',true);}finally{quickBusy(false);}});root.append(l,b);}
function renderCorrections(d){
 const root=$('dossier-corrections');root.replaceChildren();if(!manageDossier(d)&&!collaborateDossier(d)&&!window.SigmaDossierCloture?.authorized(d,shareIdentity())&&!(Array.isArray(d.RC_Acteurs_ACL)&&d.RC_Acteurs_ACL.includes(shareIdentity())))return;
 if(!historyReady()){empty(root,'Journal indisponible. Les corrections sont temporairement suspendues.');return;}
 const rows=state.corrections.filter(r=>sameId(r.Dossier,d.id)).sort((a,b)=>Number(b.Date_Action)-Number(a.Date_Action)||b.id-a.id);
 const M=window.SigmaDossierCloture,confirmed=M?.historyLabels(d,rows);
 if(!rows.length){empty(root,'Aucune opération journalisée depuis l’installation de cette version.');return;}
 for(const r of rows){const card=node('div','fact-card'),left=node('div','record-main');const dt=new Date(Number(r.Date_Action)*1000);left.append(node('strong',null,val(r.Action)+(r.Fait_Numero?' · Fait #'+r.Fait_Numero:'')+(r.Entretien?' · Entretien #'+r.Entretien:'')),node('small',null,(Number(r.Date_Action)>0&&Number.isFinite(dt.getTime())?dt.toLocaleString('fr-FR'):'Date indisponible')+' · '+val(r.Auteur_Email)));
 const special=r.Action===window.SigmaDossierCloture?.CLOSE||r.Action==='Demande de clôture pour absence de réponse'||r.Action===window.SigmaDossierCloture?.STANDARD||r.Action==='Réouverture du signalement';const before=historyObject(r.Avant_JSON),after=historyObject(r.Apres_JSON);if(r.Action===window.SigmaParcoursMetier?.CANCEL){left.append(node('div',null,'Motif : '+val(r.Motif_Annulation)));}else if(r.Action===window.SigmaParcoursMetier?.LIFT){left.append(node('div',null,r.Confirmation_Levee_Anonymat===true?'Confirmation explicite enregistrée':'Confirmation invalide'));}else if(special){left.append(node('div',null,'Motif : '+val(r.Motif_Cloture||r.Motif_Reouverture)),node('small',null,M?.historyLabel(d,r,confirmed)||'Confirmation non vérifiable.'));if(r.Rapport_Cloture){const rapport=(state.rapports||[]).find(x=>sameId(x.id,r.Rapport_Cloture));left.append(node('small',null,rapport?'Rapport : '+childLabel(rapport,'Version '+rapport.Version):'Rapport de clôture non accessible'));}}else if(!before||!after){left.append(node('small',null,'Détail indisponible ou invalide.'));}else{for(const key of new Set([...Object.keys(before),...Object.keys(after)])){if(JSON.stringify(before[key])===JSON.stringify(after[key]))continue;left.append(node('div',null,(HISTORY_LABELS[key]||key)+' : '+historyValue(key,before[key])+' → '+historyValue(key,after[key])));}}
 card.append(left);root.append(card);}
}

// V2.8.0.4.5 TEST — correction des informations initiales uniquement.
const initialFields=['Date_Saisine','Heure_Saisine','Canal','Auteur_Contact','Precision_Canal','Precision_Auteur_Contact'];
const initialIds=['initial-date','initial-heure','initial-canal','initial-auteur','initial-canal-precision','initial-auteur-precision'];
let initialEdit=null;
function initialWritable(d){return Boolean(d&&(manageDossier(d)||collaborateDossier(d))&&quickEnabled()&&d.EC_Habilite_ACL===true&&['Nouveau','En cours'].includes(d.Statut)&&(d.Rapport_Signe_Declarant===false||d.RC_Eligible_ACL===true)&&!d.Date_Cloture);}
// V2.8.0.6.5 TEST — transition unique, contrôlée également par les ACL Grist.
function canStartDossier(d){return Boolean(d&&quickEnabled()&&window.SigmaDossierCloture?.authorized(d,shareIdentity())&&d.EC_Habilite_ACL===true&&d.Statut==='Nouveau'&&d.Rapport_Signe_Declarant===false&&!d.Date_Cloture);}
async function startDossier(){
 const d=selectedDossier();if(ui.busy||!canStartDossier(d))return;
 if(!confirm('Passer ce dossier au statut En cours ?'))return;
 ui.busy=true;const startButton=$('dossier-start');if(startButton)startButton.disabled=true;
 try{
  if(!historyReady())throw Error('Journal indisponible : changement non enregistré.');
  const fresh=C.rows(await grist.docApi.fetchTable(C.TABLES.dossiers)).find(r=>Number(r.id)===Number(d.id));
  if(!canStartDossier(fresh)||initialFingerprint(fresh)!==initialFingerprint(d)||Number(ui.selected)!==Number(d.id))throw Error('Dossier ou droits modifiés : actualisez les données.');
  await grist.docApi.applyUserActions([['UpdateRecord',C.TABLES.dossiers,d.id,{Statut:'En cours'}],historyAction(d.id,'Correction du signalement',{Statut:'Nouveau'},{Statut:'En cours'})]);
  await reload();status('Dossier passé en cours. Changement enregistré dans le journal des corrections.');
 }catch(err){status('Changement de statut refusé : '+(err?.message||err),true);}
 finally{finishMetierWrite();if(startButton)startButton.disabled=false;}
}
// R12.45.21 TEST — même périmètre ACL que les informations initiales ; journal existant.
function qualificationWritable(d){return Boolean(initialWritable(d)&&d.Archivee_ACL===false&&historyReady());}
function qualificationContext(d){return JSON.stringify([initialFingerprint(d),d.Archivee_ACL,d.RC_Eligible_ACL,shareIdentity(),ui.techOwner]);}
function renderQualification(d){const Q=window.SigmaQualification;if(!Q)return;const root=$('dossier-qualification');let base;try{base={id:d.id,context:qualificationContext(d),values:Q.fingerprint(d)};}catch{Q.mount(root,d);return;}
Q.mount(root,d,{editable:qualificationWritable(d)&&!ui.busy,save:raw=>saveQualification(base,raw)});}
async function saveQualification(base,raw){const Q=window.SigmaQualification;if(ui.busy||!qualificationWritable(selectedDossier())||ui.tab!=='dossiers'||ui.detailTab!=='synthese'||Number(ui.selected)!==base.id)throw Error('Dossier non modifiable.');ui.busy=true;
 try{const fresh=C.rows(await grist.docApi.fetchTable(C.TABLES.dossiers)).find(d=>d.id===base.id);if(!qualificationWritable(fresh)||qualificationContext(fresh)!==base.context||Q.fingerprint(fresh)!==base.values||Number(ui.selected)!==base.id||ui.tab!=='dossiers'||ui.detailTab!=='synthese')throw Error('Dossier ou droits modifiés.');const before=Q.snapshot(fresh),after=Q.payload(raw,fresh),changes=Q.diff(before,after);if(!Object.keys(changes).length){await reload();status('Aucune modification de qualification.');return;}
 await grist.docApi.applyUserActions([['UpdateRecord',C.TABLES.dossiers,base.id,changes],historyAction(base.id,'Correction du signalement',Object.fromEntries(Object.keys(changes).map(k=>[k,before[k]])),changes)]);await reload();status('Qualification enregistrée dans le dossier et le journal des corrections.');
 }catch{await reload();status('Qualification non confirmée. Vérifiez le dossier actualisé avant toute nouvelle saisie.',true);throw Error('Qualification non confirmée.');}finally{finishMetierWrite();}}
function initialFingerprint(d){return JSON.stringify([...initialFields,'Cellule','EC_Email','Statut','Rapport_Signe_Declarant','Date_Cloture','EC_Habilite_ACL','Gestion_UI_ACL','Collaboration_UI_ACL'].map(k=>d[k]??null));}
function closeInitial(force=false){if(ui.busy&&!force)return;if(initialEdit?.dirty&&!force&&!confirm('Abandonner les modifications non enregistrées ?'))return;initialEdit=null;const dlg=$('initial-dialog');if(dlg.open)dlg.close();$('initial-form').reset();set($('initial-feedback'),'');}
function openInitial(){const d=selectedDossier();if(ui.busy||!initialWritable(d))return;initialEdit={id:d.id,fingerprint:initialFingerprint(d),dirty:false};const date=new Date(Number(d.Date_Saisine)*1000);$('initial-date').value=Number(d.Date_Saisine)>0&&Number.isFinite(date.getTime())?date.toISOString().slice(0,10):'';for(let i=1;i<initialFields.length;i++)$(initialIds[i]).value=d[initialFields[i]]||'';syncSignalementPrecisions('initial');set($('initial-title'),'Modifier le signalement '+dossierLabel(d.id));set($('initial-feedback'),'Les faits et documents associés restent inchangés.');$('initial-dialog').showModal();}
function initialPayload(values,previous={}){const [date,heure,canal,auteur,precisionCanal,precisionAuteur]=values;const stamp=isoToEpoch(date);if(!Number.isSafeInteger(stamp)||stamp<=0)throw Error('Date de saisine invalide.');if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(heure))throw Error('Heure de saisine invalide.');if(!['Courriel','Téléphone','Présentiel','Courrier','Formulaire','Autre'].includes(canal))throw Error('Canal invalide.');if(!['Victime','Témoin','Autre'].includes(auteur))throw Error('Auteur du contact invalide.');return {Date_Saisine:stamp,Heure_Saisine:heure,Canal:canal,Auteur_Contact:auteur,Precision_Canal:canal==='Autre'?window.SigmaMoaFormulaires.precision(canal,precisionCanal):(previous.Precision_Canal??''),Precision_Auteur_Contact:auteur==='Autre'?window.SigmaMoaFormulaires.precision(auteur,precisionAuteur):(previous.Precision_Auteur_Contact??'')};}
async function saveInitial(ev){ev.preventDefault();if(ui.busy||!initialEdit||!initialWritable(selectedDossier()))return;const snapshot=initialEdit;try{if(!historyReady())throw Error('Journal indisponible : correction non enregistrée.');const payload=initialPayload(initialIds.map(id=>$(id).value),selectedDossier());ui.busy=true;$('initial-save').disabled=true;$('initial-fields').disabled=true;const fresh=C.rows(await grist.docApi.fetchTable(C.TABLES.dossiers)).find(d=>Number(d.id)===Number(snapshot.id));if(!initialWritable(fresh)||initialFingerprint(fresh)!==snapshot.fingerprint||Number(ui.selected)!==Number(snapshot.id))throw Error('Dossier ou droits modifiés depuis l’ouverture. Fermez puis actualisez.');const changes=Object.fromEntries(Object.entries(payload).filter(([k,v])=>fresh[k]!==v));if(!Object.keys(changes).length){closeInitial(true);status('Aucune modification à enregistrer.');return;}await grist.docApi.applyUserActions([['UpdateRecord',C.TABLES.dossiers,snapshot.id,changes],historyAction(snapshot.id,'Correction du signalement',Object.fromEntries(Object.keys(changes).map(k=>[k,fresh[k]??null])),changes)]);closeInitial(true);await reload();status('Informations initiales enregistrées. Les éléments associés sont conservés.');}catch(err){set($('initial-feedback'),'Modification refusée : '+(err?.message||err));}finally{finishMetierWrite();$('initial-save').disabled=false;$('initial-fields').disabled=false;}}

// V2.8.0.4.5.1 — faits et critères, corrections atomiques et retrait logique.
let factEdit=null;
const sameId=(a,b)=>Number(a)===Number(b);
const factsOf=(rows,id)=>rows.filter(r=>sameId(r.Dossier,id));
const criteriaOf=(rows,id)=>rows.filter(r=>sameId(r.Fait,id));
const activeFacts=rows=>rows.filter(r=>r.Retire===false);
function factSchema(facts,criteria){return Array.isArray(facts)&&Array.isArray(criteria)&&facts.every(r=>typeof r.Retire==='boolean'&&(r.Motif_Retrait===null||typeof r.Motif_Retrait==='string'))&&criteria.every(r=>typeof r.Retire==='boolean');}
function factsWritable(d,facts=state.faits,criteria=state.discriminations){return initialWritable(d)&&factSchema(facts,criteria);}
function factFingerprint(d,facts,criteria){const f=factsOf(facts,d.id).sort((a,b)=>a.id-b.id);const ids=new Set(f.map(r=>Number(r.id)));return JSON.stringify([initialFingerprint(d),f.map(r=>[r.id,r.Categorie,r.Date_Fait??null,r.Commentaire_Non_Nominatif??'',r.Retire,r.Motif_Retrait]),criteria.filter(r=>ids.has(Number(r.Fait))).sort((a,b)=>a.id-b.id).map(r=>[r.id,r.Fait,r.Critere,r.Retire])]);}
function planFactActions({d,facts,criteria,id=null,category,date=null,comment='',selected=[],retire=false,reason=''}){
 if(!factsWritable(d,facts,criteria))throw Error('Dossier verrouillé ou configuration des faits indisponible.');
 const all=factsOf(facts,d.id),active=activeFacts(all),old=id===null?null:active.find(r=>sameId(r.id,id));
 if(id!==null&&!old)throw Error('Fait absent ou déjà retiré.');
 const previous=old?criteriaOf(criteria,old.id).filter(r=>r.Retire===false):[];
 if(retire){if(!old||active.length<=1)throw Error('Conservez au moins un fait actif. Corrigez le dernier fait si nécessaire.');reason=String(reason).trim();if(!reason||reason.length>500)throw Error('Motif de retrait obligatoire (500 caractères maximum).');return [['UpdateRecord',SIGMA_FAITS_TABLE,old.id,{Retire:true,Motif_Retrait:reason}],...previous.map(r=>['UpdateRecord',SIGMA_DISCRIMINATION_TABLE,r.id,{Retire:true}])];}
 if(!MOTIFS.includes(category))throw Error('Choisissez une qualification valide.');
 if(typeof comment!=='string'||comment.length>500)throw Error('Commentaire limité à 500 caractères.');
 if(date!==null&&!Number.isSafeInteger(date))throw Error('Date du fait invalide.');
 if(!Array.isArray(selected)||selected.some(x=>!CRITERES.includes(x))||new Set(selected).size!==selected.length)throw Error('Critères de discrimination invalides.');
 if(category==='Discrimination'&&!selected.length)throw Error('Précisez au moins un critère de discrimination.');
 if(category!=='Discrimination'&&selected.length)throw Error('Critères réservés aux faits de discrimination.');
 const others=active.filter(r=>!old||r.id!==old.id).map(r=>r.Categorie),categories=[...others,category];
 if(new Set(categories).size!==categories.length)throw Error('Cette qualification est déjà présente dans le dossier.');
 if(categories.length>1&&categories.some(x=>['Hors champ','Non précisé'].includes(x)))throw Error('Hors champ et Non précisé doivent être choisis seuls. Corrigez le fait existant.');
 const fields={Categorie:category,Date_Fait:date,Commentaire_Non_Nominatif:comment};
 const actions=[],fid=old?old.id:-1;
 if(old){const changes=Object.fromEntries(Object.entries(fields).filter(([k,v])=>(old[k]??(k==='Commentaire_Non_Nominatif'?'':null))!==v));if(Object.keys(changes).length)actions.push(['UpdateRecord',SIGMA_FAITS_TABLE,fid,changes]);}
 else actions.push(['AddRecord',SIGMA_FAITS_TABLE,fid,{Dossier:d.id,...fields,Retire:false,Motif_Retrait:''}]);
 const retained=new Set(),retired=[];
 for(const row of previous){if(selected.includes(row.Critere)&&!retained.has(row.Critere))retained.add(row.Critere);else retired.push(['UpdateRecord',SIGMA_DISCRIMINATION_TABLE,row.id,{Retire:true}]);}
 // Ajouter les remplacements avant de retirer les anciens critères : le dernier
 // critère d'une discrimination active ne doit pas disparaître, même transitoirement.
 for(const critere of selected)if(!retained.has(critere))actions.push(['AddRecord',SIGMA_DISCRIMINATION_TABLE,null,{Fait:fid,Critere:critere,Retire:false}]);
 return [...actions,...retired];
}
function renderFacts(d){const root=$('dossier-faits');root.replaceChildren();const writable=factsWritable(d);$('fact-add').hidden=!writable;if(!Array.isArray(state.faits)||!Array.isArray(state.discriminations)){empty(root,'Faits ou critères indisponibles.');return;}
 const rows=factsOf(state.faits,d.id),schema=factSchema(state.faits,state.discriminations);if(!schema&&manageDossier(d))empty(root,'Configuration du retrait logique indisponible. Modification des faits désactivée.');
 const active=rows.filter(r=>r.Retire!==true),retired=rows.filter(r=>r.Retire===true);
 function card(r,archived){const el=node('div','fact-card');const left=node('div','record-main');left.append(node('strong',null,val(r.Categorie)),node('small',null,childLabel(r,'Fait #'+r.id)+' · '+C.formatDate(r.Date_Fait)),node('small',null,factTrace(r)));
 const cs=criteriaOf(state.discriminations,r.id).filter(x=>archived||x.Retire!==true).map(x=>val(x.Critere));if(cs.length)left.append(node('small',null,(archived?'Critères conservés : ':'Critères : ')+cs.join(', ')));if(!archived){const removed=criteriaOf(state.discriminations,r.id).filter(x=>x.Retire===true).map(x=>val(x.Critere));if(removed.length)left.append(node('small',null,'Critères retirés : '+removed.join(', ')));}if(r.Commentaire_Non_Nominatif)left.append(node('p','fact-comment',r.Commentaire_Non_Nominatif));if(archived)left.append(node('small',null,'Retiré · '+val(r.Motif_Retrait)));el.append(left);
 if(writable&&!archived){const tools=node('div','form-actions');const edit=node('button','btn btn-light','Modifier');edit.type='button';edit.addEventListener('click',()=>openFact(r.id));tools.append(edit);const remove=node('button','btn btn-light','Retirer');remove.type='button';remove.disabled=active.length<=1;remove.title=remove.disabled?'Le dernier fait doit être corrigé plutôt que retiré.':'';remove.addEventListener('click',()=>openFact(r.id,true));tools.append(remove);el.append(tools);}return el;}
 for(const r of active)root.append(card(r,false));if(!active.length)empty(root,'Aucun fait actif accessible.');if(retired.length){const details=node('details','facts-retired');details.append(node('summary',null,retired.length+' fait(s) retiré(s) — historique des retraits'));for(const r of retired)details.append(card(r,true));root.append(details);}}
function factToggleCriteria(){const visible=$('fact-category').value==='Discrimination';$('fact-criteria-box').hidden=!visible;}
function closeFact(force=false){if(ui.busy&&!force)return;if(factEdit?.dirty&&!force&&!confirm('Abandonner les modifications non enregistrées ?'))return;factEdit=null;const dlg=$('fact-dialog');if(dlg.open)dlg.close();$('fact-form').reset();set($('fact-feedback'),'');}
function openFact(id=null,retire=false){const d=selectedDossier();if(ui.busy||!factsWritable(d))return;const old=id===null?null:activeFacts(factsOf(state.faits,d.id)).find(r=>sameId(r.id,id));if(id!==null&&!old)return;if(retire&&(!old||activeFacts(factsOf(state.faits,d.id)).length<=1))return;
 factEdit={id,dossier:d.id,retire,fingerprint:factFingerprint(d,state.faits,state.discriminations),dirty:false};$('fact-form').reset();$('fact-fields').hidden=retire;$('fact-retire-box').hidden=!retire;$('fact-reason').required=retire;$('fact-category').required=!retire;
 const select=$('fact-category');select.replaceChildren(new Option('— Choisir —',''));for(const motif of MOTIFS)select.append(new Option(motif,motif));select.value=old?.Categorie||'';
 $('fact-date').value=old?.Date_Fait?new Date(Number(old.Date_Fait)*1000).toISOString().slice(0,10):'';$('fact-comment').value=old?.Commentaire_Non_Nominatif||'';
 const cs=$('fact-criteria');cs.replaceChildren();const existing=old?criteriaOf(state.discriminations,old.id).filter(r=>r.Retire===false).map(r=>r.Critere):[];for(const critere of CRITERES){const label=node('label','check-option'),input=document.createElement('input');input.type='checkbox';input.value=critere;input.checked=existing.includes(critere);label.append(input,node('span',null,critere));cs.append(label);}
 factToggleCriteria();set($('fact-title'),(retire?'Retirer le fait #'+id:id===null?'Ajouter un fait':'Modifier le fait #'+id)+' · '+dossierLabel(d.id));set($('fact-save'),retire?'Confirmer le retrait':'Enregistrer');set($('fact-feedback'),retire?'Le fait et ses critères seront conservés, marqués comme retirés.':existing.some(c=>!CRITERES.includes(c))?'Un ancien critère hors liste existe : vérifiez la sélection avant enregistrement.':'Les documents associés restent inchangés.');$('fact-dialog').showModal();}
async function saveFact(ev){ev.preventDefault();if(ui.busy||!factEdit)return;const snap=factEdit;try{const d=selectedDossier();if(!factsWritable(d)||!sameId(d.id,snap.dossier))throw Error('Dossier non modifiable.');const data={id:snap.id,retire:snap.retire,category:$('fact-category').value,date:isoToEpoch($('fact-date').value),comment:$('fact-comment').value.trim(),selected:$('fact-category').value==='Discrimination'?[...$('fact-criteria').querySelectorAll('input:checked')].map(e=>e.value):[],reason:$('fact-reason').value};ui.busy=true;$('fact-save').disabled=true;
 const [ds,fs,cs]=await Promise.all([C.TABLES.dossiers,SIGMA_FAITS_TABLE,SIGMA_DISCRIMINATION_TABLE].map(t=>grist.docApi.fetchTable(t))).then(xs=>xs.map(C.rows));const fresh=ds.find(r=>sameId(r.id,snap.dossier));if(!factsWritable(fresh,fs,cs)||factFingerprint(fresh,fs,cs)!==snap.fingerprint||!sameId(ui.selected,snap.dossier))throw Error('Données ou droits modifiés depuis l’ouverture. Fermez et actualisez.');
 const actions=planFactActions({d:fresh,facts:fs,criteria:cs,...data});if(!actions.length){closeFact(true);status('Aucune modification à enregistrer.');return;}if(!historyReady())throw Error('Journal indisponible : correction non enregistrée.');await grist.docApi.applyUserActions([...actions,factHistoryAction(fresh.id,data,fs,cs)]);closeFact(true);await reload();status(snap.retire?'Fait retiré, historique des lignes conservé.':'Fait et critères enregistrés ensemble.');}catch(err){set($('fact-feedback'),'Opération refusée : '+(err?.message||err));}finally{finishMetierWrite();$('fact-save').disabled=false;}}

// V2.8.0.3.2 — consultation et modification ciblée, ACL Grist obligatoires.
const entretienFields=['Date_Entretien','Type','Modalite','Observation_Non_Nominative',...window.SigmaEntretienDetails.FIELDS.map(f=>f.key)];
let entretienEdit=null;
function entretienFingerprint(r){return JSON.stringify([...entretienFields,window.SigmaParticipantsEntretien.FIELD,'Dossier','EC_Email','Createur_Email','Date_Creation','EC_Email_ACL','EC_Habilite_ACL','Modifiable_ACL'].map(k=>r[k]??null));}
function entretienWritable(r,d){return window.SigmaEntretienDetails.available(r)&&activityWritable(d)&&quickEnabled()&&!ui.busy&&r?.Modifiable_ACL===true&&r.EC_Habilite_ACL===true&&d?.EC_Habilite_ACL===true&&r.EC_Email_ACL===d.EC_Email&&!!d.EC_Email;}
function closeEntretien(force=false){if(ui.busy&&!force)return;const dlg=$('entretien-dialog');if(!force&&entretienEdit?.dirty){$('entretien-abandon').hidden=false;set($('entretien-feedback'),'Des modifications ne sont pas enregistrées. Confirmez leur abandon ou enregistrez.');return;}entretienEdit=null;if(dlg.open)dlg.close();$('entretien-read-view').replaceChildren();window.SigmaParticipantsEntretien.clear($('edit-e-participants'));$('entretien-edit-form').reset();$('entretien-abandon').hidden=true;set($('entretien-meta'),'');set($('entretien-feedback'),'');}
function openEntretien(id){if(ui.busy||roleNavigation().entretiens!==true)return;const r=(state.entretiens||[]).find(x=>Number(x.id)===Number(id));const d=r&&(state.dossiers||[]).find(x=>Number(x.id)===Number(r.Dossier));if(!r||!d){status('Entretien ou dossier non accessible. Actualisez les données.',true);return;}if(entretienEdit?.dirty){set($('entretien-feedback'),'Enregistrez ou abandonnez la saisie en cours.');return;}closeEntretien(true);entretienEdit={id:r.id,dossier:d.id,fingerprint:entretienFingerprint(r),dirty:false};set($('entretien-title'),childLabel(r,'Entretien #'+r.id));set($('entretien-meta'),dossierLabel(d.id)+' · '+C.formatDate(r.Date_Entretien)+' · '+entretienTrace(r));const date=new Date(Number(r.Date_Entretien)*1000);$('edit-e-date').value=Number(r.Date_Entretien)>0&&Number.isFinite(date.getTime())?date.toISOString().slice(0,10):'';$('edit-e-type').value=r.Type||'';$('edit-e-modalite').value=r.Modalite||'';$('edit-e-observation').value=r.Observation_Non_Nominative||'';if(window.SigmaEntretienDetails.available(r))window.SigmaEntretienDetails.fill($,'edit-e',window.SigmaEntretienDetails.read(r));window.SigmaParticipantsEntretien.mount($('edit-e-participants'),r,d);const writable=entretienWritable(r,d);$('entretien-edit-fields').disabled=true;$('entretien-edit-save').hidden=true;$('entretien-edit-form').hidden=true;$('entretien-read-view').hidden=false;$('entretien-modify').hidden=!writable;const preview=$('entretien-read-view');preview.replaceChildren();for(const [label,value] of [['Date',C.formatDate(r.Date_Entretien)],['Type',r.Type],['Modalité',r.Modalite],['Observation non nominative',r.Observation_Non_Nominative],...window.SigmaEntretienDetails.preview(r),window.SigmaParticipantsEntretien.preview(r)]){const line=node('div','entretien-read-line');line.append(node('strong',null,label),node('div',null,val(value)));preview.append(line);}set($('entretien-feedback'),writable?'Consultation de l’entretien. Cliquez sur Modifier pour corriger les informations.':'Consultation seule : habilitation ou protection du document.');$('entretien-dialog').showModal();}
async function saveEntretienEdit(ev){ev.preventDefault();if(ui.busy||!entretienEdit||!quickEnabled())return;const snapshot=entretienEdit;const cached=(state.entretiens||[]).find(x=>Number(x.id)===Number(snapshot.id));const d=(state.dossiers||[]).find(x=>Number(x.id)===Number(snapshot.dossier));if(!entretienWritable(cached,d)){set($('entretien-feedback'),'Modification non autorisée.');return;}const values={Dossier:String(d.id),Date_Entretien:$('edit-e-date').value,Type:$('edit-e-type').value,Modalite:$('edit-e-modalite').value,Observation_Non_Nominative:$('edit-e-observation').value};let extra,participants;try{extra=window.SigmaEntretienDetails.form($,'edit-e');participants=window.SigmaParticipantsEntretien.selection($('edit-e-participants'));}catch(err){set($('entretien-feedback'),err.message);return;}quickBusy(true);$('entretien-edit-save').disabled=true;$('entretien-edit-fields').disabled=true;try{const [ds,es]=await Promise.all([grist.docApi.fetchTable(E.TABLES.dossiers),grist.docApi.fetchTable(E.TABLES.entretiens)]);const fresh=E.rows(es).find(x=>Number(x.id)===Number(snapshot.id));const fd=E.rows(ds).find(x=>Number(x.id)===Number(snapshot.dossier));if(!fresh||!activityWritable(fd)||fresh.Modifiable_ACL!==true||fresh.EC_Habilite_ACL!==true||fd.EC_Habilite_ACL!==true||fresh.EC_Email_ACL!==fd.EC_Email||entretienFingerprint(fresh)!==snapshot.fingerprint){throw Error('Droits ou entretien modifiés depuis l’ouverture. Fermez puis actualisez avant de reprendre.');}const validated={...E.entretien(values,[fd]),...extra};if(!window.SigmaEntretienDetails.available(fresh))throw Error('Données complémentaires indisponibles.');const payload=Object.fromEntries(entretienFields.map(k=>[k,validated[k]]));if(JSON.stringify(extra)!==JSON.stringify(window.SigmaEntretienDetails.form($,'edit-e')))throw Error('Saisie modifiée pendant l’enregistrement.');if(JSON.stringify(participants)!==JSON.stringify(window.SigmaParticipantsEntretien.selection($('edit-e-participants'))))throw Error('Sélection modifiée pendant l’enregistrement.');if(participants!==null)Object.assign(payload,window.SigmaParticipantsEntretien.plan(fresh,fd,participants));const entry=entretienCorrectionAction(fresh,payload);if(!entry){closeEntretien(true);status('Aucune modification à enregistrer.');return;}if(!historyReady()||!Object.prototype.hasOwnProperty.call(fresh,'Dernier_Modificateur_Email')||!Object.prototype.hasOwnProperty.call(fresh,'Date_Derniere_Modification'))throw Error('Configuration du journal des entretiens indisponible.');await grist.docApi.applyUserActions([['UpdateRecord',E.TABLES.entretiens,snapshot.id,payload],entry]);closeEntretien(true);await reload();status('Entretien mis à jour. Les comptes rendus associés sont conservés.');}catch(err){set($('entretien-feedback'),'Modification refusée : '+(err?.message||err));}finally{quickBusy(false);$('entretien-edit-save').disabled=false;$('entretien-edit-fields').disabled=false;}}

function quickEnabled(){return window.SIGMA_ESPACE_CONFIG?.TEST_WRITES_ENABLED===true && typeof grist!=='undefined' && typeof grist.docApi?.applyUserActions==='function';}
function quickMessage(message,error=false){const el=$('quick-entry-warning');set(el,message);el.classList.toggle('error',error);if(error||/créé|enregistré/i.test(message))status(message,error);}
function quickBusy(busy){if(busy){ui.busy=true;}else{finishMetierWrite();}updateQuickControls();syncEditors();}
function updateQuickControls(){const available=documentSeriesWritable(selectedDossier(),state.cr,'Entretien',$('quick-cr-entretien').value)&&quickEnabled()&&state.dossiers!==null&&state.entretiens!==null&&state.cr!==null&&!ui.busy&&ui.selected!==null;
 $('quick-r-save').disabled=!documentSeriesWritable(selectedDossier(),state.rapports,'Dossier',ui.selected)||!quickEnabled()||!window.SIGMA_RAPPORTS_CONFIG?.TEST_WRITES_ENABLED||!window.SigmaRapportsCore||!Array.isArray(state.rapports)||!Array.isArray(state.dossiers)||ui.busy||ui.selected===null;$('quick-e-save').disabled=!activityWritable(selectedDossier())||!quickEnabled()||!Array.isArray(state.entretiens)||!Array.isArray(state.cr)||ui.busy;const selected=Number($('quick-cr-entretien').value);$('quick-cr-save').disabled=!available||!Number.isSafeInteger(selected)||selected<1;
}
function renderQuickEntry(d,related){const select=$('quick-cr-entretien');const prior=select.value;select.replaceChildren(new Option('— Choisir un entretien de ce dossier —',''));
 for(const e of C.sorted(related.entretiens).filter(e=>window.SigmaParcoursMetier?.crWritable(e)))select.add(new Option(childLabel(e,'Entretien #'+e.id)+' · '+C.formatDate(e.Date_Entretien),String(e.id)));
 if(related.entretiens.some(e=>String(e.id)===prior))select.value=prior;
 const enabled=quickEnabled();
 if(!E){quickMessage('Le module Entretiens est indisponible. Saisie désactivée.',true);}else if(!enabled){quickMessage('La saisie est désactivée. Contactez l’administrateur si nécessaire.');}
 else if(state.entretiens===null||state.cr===null){quickMessage('Tables entretiens ou comptes rendus indisponibles : la saisie est désactivée.',true);}
 else if(!activityWritable(d)){quickMessage(documentSeriesWritable(d,state.rapports,'Dossier',d.id)?'Responsable de cellule habilité : rédaction du rapport autorisée. Les autres écritures restent soumises aux droits existants.':'Lecture seule : aucune écriture autorisée.');}else{quickMessage('Dossier '+dossierLabel(d.id)+' · Écoutante, écoutant affecté : '+val(d.EC_Email,'non renseigné')+'.');}
 ui.previousEntretien=select.value;updateQuickControls();quickVersionHint();
}
function correctionInfo(r){return {kind:'history',label:crDisplayStatus(r),observations:''};}
function crDisplayStatus(r){const e=(state.entretiens||[]).find(e=>sameId(e.id,r.Entretien)),d=e&&dossierById(e.Dossier);if(e?.Annule_ACL===true)return 'Entretien annulé — historique';if(r.Signature_Prouvee_ACL===true)return 'Signature historique';if(d?.Statut==='Clôturé')return 'Dossier clôturé';if(d?.Levee_Anonymat_Confirmee_ACL===true)return 'Anonymat levé';return 'En attente de signature';}
function crStatusClass(r){return crDisplayStatus(r)==='En attente de signature'?'cr-status-pending':'cr-status-history';}

const taskGroups=[['pending','En attente de signature'],['report-correction','Rapports à corriger']];
const taskOpened=new Set();let taskPage=1;
function crTaskDataAvailable(){return [state.dossiers,state.entretiens,state.cr].every(Array.isArray);}
function collectTasks(){const T=window.SigmaCRTasks;if(!T)return null;const corrections=reportCorrectionQueue();if(!crTaskDataAvailable()&&corrections===null)return null;const out=[];
 for(const e of (crTaskDataAvailable()?state.entretiens:[])){if(e.Annule_ACL!==false)continue;const d=dossierById(e.Dossier);if(!d||!ownDossier(d)||d.Statut==='Clôturé'||d.Archivee_ACL===true||d.Levee_Anonymat_Confirmee_ACL!==false)continue;const r=latestCR(e.id);if(r)out.push({kind:'pending',d,e,r,label:dossierLabel(d.id)+' · '+childLabel(e,'Entretien #'+e.id),date:'Échanges hors SIGMA',time:T.timestamp(r.Date_Creation)});}
 for(const {d,r} of (corrections||[]))out.push({kind:'report-correction',d,r,label:dossierLabel(d.id)+' · '+val(r.Titre,'Rapport'),date:'Correction demandée par le responsable de cellule',time:T.timestamp(r.Date_Creation)});return T.sort(out);}

function taskRow(t){const row=node('div','sigma-task-row'),info=node('div','sigma-task-info');info.append(node('strong',null,t.label),node('small',null,'Version '+t.r.Version+' · '+taskGroups.find(x=>x[0]===t.kind)[1]));if(t.date)info.append(node('small',null,t.date));const b=node('button','btn btn-light',t.kind==='correction'&&correctionInfo(t.r).kind==='reprise'?'Ouvrir pour reprendre':['correction','report-correction'].includes(t.kind)?'Ouvrir pour corriger':t.kind==='send'?'Ouvrir pour transmettre':'Consulter');b.type='button';b.addEventListener('click',()=>{if(ui.busy||((openedEditors.size||hasDraft())&&!abandonEditors()))return;if(t.kind==='report-correction'){if(!reportCorrectionQueue()?.some(x=>x.r.id===t.r.id)){status('Ce rapport n’est plus à corriger ou n’est plus accessible. Actualisez.',true);return;}openDocument('rapports',t.r.id);return;}if(showDossier(t.d.id,'entretiens')){const group=[...$('dossier-entretiens').querySelectorAll('details[data-entretien]')].find(g=>g.dataset.entretien===String(t.e.id));if(group)group.open=true;if(['send','pending','expiring','expired'].includes(t.kind)&&group){group.scrollIntoView?.({behavior:'smooth',block:'start'});group.querySelector('summary')?.focus();}else openDocument('cr',t.r.id);}});row.append(info,b);return row;}
function openTaskList(kind){const f=$('task-filter'),q=$('task-search');if(f)f.value=kind;if(q)q.value='';taskPage=1;nav('taches');}
function renderTaskHome(){const root=$('home-task-groups');if(!root)return;root.replaceChildren();const tasks=collectTasks();if(!tasks||!crTaskDataAvailable()){empty(root,'Suivi des comptes rendus indisponible. Actualisez les données.');return;}for(const [kind,title] of taskGroups){if(kind==='report-correction')continue;const rows=tasks.filter(t=>t.kind===kind),details=node('details','sigma-task-group'),summary=node('summary');summary.append(node('span',null,title),node('span','sigma-task-count task-'+kind,String(rows.length)));details.open=taskOpened.has(kind);details.addEventListener('toggle',()=>{if(details.open)taskOpened.add(kind);else taskOpened.delete(kind);});const content=node('div','sigma-task-content');for(const t of rows.slice(0,5))content.append(taskRow(t));if(!rows.length)empty(content,'Aucune tâche dans cette rubrique.');if(rows.length>5){const all=node('button','btn btn-light','Voir les '+rows.length+' éléments');all.type='button';all.addEventListener('click',()=>openTaskList(kind));content.append(all);}details.append(summary,content);root.append(details);}}
function renderTaskPage(){const root=$('task-list'),T=window.SigmaCRTasks;if(!root||!T)return;root.replaceChildren();const tasks=collectTasks();if(!tasks){empty(root,'Suivi indisponible. Actualisez les données.');set($('task-count'),'');set($('task-page'),'');$('task-prev').disabled=$('task-next').disabled=true;return;}const correctionUnavailable=reportCorrectionQueue()===null,crUnavailable=!crTaskDataAvailable();const rows=T.filter(tasks,$('task-filter').value,$('task-search').value),p=T.paginate(rows,taskPage,Number($('task-size').value));taskPage=p.page;set($('task-count'),rows.length+' élément(s)'+(correctionUnavailable?' · Rapports à corriger indisponibles':'')+(crUnavailable?' · Comptes rendus indisponibles':''));set($('task-page'),'Page '+p.page+' / '+p.pages);$('task-prev').disabled=p.page<=1;$('task-next').disabled=p.page>=p.pages;for(const t of p.items)root.append(taskRow(t));if(!rows.length)empty(root,correctionUnavailable&&['all','report-correction'].includes($('task-filter').value)?'Rapports à corriger indisponibles. Actualisez les données.':crUnavailable&&$('task-filter').value!=='report-correction'?'Comptes rendus indisponibles. Actualisez les données.':'Aucune tâche correspondante.');}
function initTaskPage(){for(const id of ['task-search','task-filter','task-size'])$(id)?.addEventListener(id==='task-search'?'input':'change',()=>{taskPage=1;renderTaskPage();});$('task-prev')?.addEventListener('click',()=>{taskPage--;renderTaskPage();});$('task-next')?.addEventListener('click',()=>{taskPage++;renderTaskPage();});}
function latestCR(id){if(!Array.isArray(state.cr))return null;const series=state.cr.filter(r=>Number(r.Entretien)===Number(id));const nums=series.map(r=>r.Version);if(nums.some(n=>!Number.isSafeInteger(n)||n<1)||new Set(nums).size!==nums.length)return null;return series.sort((a,b)=>b.Version-a.Version)[0]||null;}
function correctionContext(r){const panel=$("quick-cr-correction");if(!panel)return;panel.replaceChildren();panel.hidden=!r;if(!r)return;const info=correctionInfo(r);panel.append(node("strong",null,"Version "+r.Version+" reprise · "+info.label));if(info.observations){const obs=node("p",null,info.observations);obs.style.whiteSpace="pre-wrap";panel.append(node("p","hint","Observations historiques"),obs);}if(info.date)panel.append(node("p","hint",info.date));}
function quickVersionHint(){const id=Number($('quick-cr-entretien').value);const el=$('quick-cr-version');if(!id||!E||!state.cr){set(el,'Sélectionner un entretien pour créer une version.');return;}
 const v=E.versionState(state.cr,id);set(el,v.duplicateVersions.length?'ALERTE : versions en doublon, ne pas créer de nouvelle version.':'Prochaine version estimée : '+v.nextVersion+' (recontrôlée avant écriture).');}
async function saveQuickEntretien(ev){ev.preventDefault();if(ui.busy||!quickEnabled()||!E||ui.selected===null)return;
 const dossier=(state.dossiers||[]).find(d=>Number(d.id)===Number(ui.selected));if(!activityWritable(dossier))return;
 try{const withCR=combinedEntretien,metaBefore=combinedMeta();const texte=$('quick-e-cr-text').value.trim();if(withCR&&(!texte||!window.SigmaDocumentLimites.valid(texte,'CR')||!documentWritable(dossier)))throw Error('Compte rendu obligatoire, limite documentaire dépassée ou rédaction non autorisée.');const payload=E.entretien({Dossier:String(dossier.id),Date_Entretien:$('quick-e-date').value,Type:$('quick-e-type').value,Modalite:$('quick-e-modalite').value,Observation_Non_Nominative:$('quick-e-observation').value},state.dossiers);Object.assign(payload,window.SigmaEntretienDetails.form($,'quick-e'));
 quickBusy(true);quickMessage('Enregistrement de l’entretien…');const current=E.rows(await grist.docApi.fetchTable(E.TABLES.dossiers)).find(x=>sameId(x.id,dossier.id));if(!activityWritable(current)||!E.canCreateEntretien(current)||current.EC_Email!==dossier.EC_Email||(withCR&&!documentWritable(current)))throw Error('Dossier ou droits modifiés. Actualisez.');const linked=JSON.parse(metaBefore).rdv;if(linked){const [rd,ed,dd]=await Promise.all([grist.docApi.fetchTable(METIER_TABLES.rdv),grist.docApi.fetchTable(E.TABLES.entretiens),grist.docApi.fetchTable(E.TABLES.dossiers)]);const r=E.rows(rd).find(x=>sameId(x.id,linked)),fresh=E.rows(ed),fd=E.rows(dd).find(x=>sameId(x.id,dossier.id));if(!Object.prototype.hasOwnProperty.call(ed,'Rendez_Vous')&&!fresh.some(x=>Object.prototype.hasOwnProperty.call(x,'Rendez_Vous')))throw Error('Configuration du lien rendez-vous manquante.');if(!linkedRdvEligible(r,fd,fresh))throw Error('Rendez-vous modifié, déjà associé ou non autorisé. Actualisez.');payload.Rendez_Vous=linked;}const actions=withCR?[['AddRecord',E.TABLES.entretiens,-1,payload],['AddRecord',E.TABLES.cr,null,{Entretien:-1,Version:1,Etat:'Brouillon',Auteur_Email:payload.EC_Email,Texte:texte}]]:[['AddRecord',E.TABLES.entretiens,null,payload]];
 if(withCR)actions.push(...await draftFinalActions('quick-entretien'));
 if(metaBefore!==combinedMeta()||withCR!==combinedEntretien||(withCR&&texte!==$('quick-e-cr-text').value.trim()))throw Error('Saisie modifiée pendant l’enregistrement. Réessayez.');
 await grist.docApi.applyUserActions(actions);
 closeEditor('quick-entretien');await reload();showDossier(dossier.id,'entretiens');quickMessage(withCR?'Entretien et compte rendu V01 enregistrés.':'Entretien créé. Identité du créateur et droits à contrôler dans Grist.');
 }catch(err){quickMessage('Entretien refusé : '+(err?.message||err),true);}finally{quickBusy(false);}}
async function saveQuickCR(ev){ev.preventDefault();if(ui.busy||!quickEnabled()||!E||!documentSeriesWritable(selectedDossier(),state.cr,'Entretien',$('quick-cr-entretien').value))return;
 const entretienId=Number($('quick-cr-entretien').value),e=(state.entretiens||[]).find(e=>Number(e.id)===entretienId);
 if(!window.SigmaParcoursMetier?.crWritable(e)||!Number.isSafeInteger(entretienId)||entretienId<1||Number(e.Dossier)!==Number(ui.selected)){quickMessage('Entretien non accessible ou ne correspondant pas au dossier.',true);return;}
 const dossierId=Number(ui.selected);
 try{if(!Array.isArray(state.cr))throw Error('Comptes rendus non accessibles.');
 const baseline=E.versionState(state.cr,entretienId).fingerprint;if(ui.crCopy&&(ui.crCopy.entretien!==entretienId||ui.crCopy.fingerprint!==baseline))throw Error('La version de référence a changé. Conservez votre texte et actualisez.');quickBusy(true);quickMessage('Contrôle de la version la plus récente…');
 const [crData,dData,eData]=await Promise.all([grist.docApi.fetchTable(E.TABLES.cr),grist.docApi.fetchTable(E.TABLES.dossiers),grist.docApi.fetchTable(E.TABLES.entretiens)]);
 const fresh=E.rows(crData), ds=E.rows(dData), es=E.rows(eData);const fd=ds.find(x=>sameId(x.id,dossierId)),fe=es.find(x=>sameId(x.id,entretienId));if(!documentSeriesWritable(fd,fresh,'Entretien',entretienId)||!window.SigmaParcoursMetier?.crWritable(fe)||!sameId(fe.Dossier,dossierId)||fe.EC_Habilite_ACL!==true||fe.EC_Email_ACL!==fd.EC_Email)throw Error('Droits ou entretien modifiés. Actualisez.');
 const payload=E.prepareVersion({Entretien:String(entretienId),Texte:$('quick-cr-texte').value},es,fresh,baseline);
 const draftActions=await draftFinalActions('quick-cr');
 if(payload.Texte!==$('quick-cr-texte').value.trim()||!sameId($('quick-cr-entretien').value,entretienId))throw Error('Saisie modifiée pendant l’enregistrement. Réessayez.');
 await grist.docApi.applyUserActions([['AddRecord',E.TABLES.cr,null,payload],...draftActions]);
 closeEditor('quick-cr');await reload();showDossier(dossierId,'cr');
 const verified=E.versionState(state.cr||[],entretienId);quickMessage(verified.duplicateVersions.length?'ALERTE : doublons de versions détectés, suspendre les écritures.':'Compte rendu enregistré en brouillon — version '+payload.Version+'.',!!verified.duplicateVersions.length);
 }catch(err){quickMessage('Compte rendu refusé : '+(err?.message||err),true);}finally{quickBusy(false);}}
function fillEntry(kind){const s=$('entry-'+kind),prior=s.value;s.replaceChildren(new Option('— Choisir un dossier accessible —',''));for(const d of C.sorted(state.dossiers).filter(kind==='rapports'?d=>documentSeriesWritable(d,state.rapports,'Dossier',d.id):kind==='entretiens'?activityWritable:documentWritable))s.add(new Option(dossierLabel(d.id)+' · '+val(d.Statut),String(d.id)));if([...s.options].some(o=>o.value===prior))s.value=prior;const b=document.querySelector('[data-entry="'+kind+'"]');b.disabled=!quickEnabled()||!s.value||ui.busy;const panel=b.closest('.panel');if(panel)panel.hidden=!s.options.length||s.options.length===1||!quickEnabled();}
function documentRecord(kind,id){if(roleNavigation().dossiers!==true)return null;const r=(state[kind]||[]).find(x=>Number(x.id)===Number(id));if(!r)return null;const e=kind==='cr'?(state.entretiens||[]).find(x=>Number(x.id)===Number(r.Entretien)):null;const d=(state.dossiers||[]).find(x=>Number(x.id)===Number(kind==='cr'?e?.Dossier:r.Dossier));return d?{r,d,e}:null;}
function documentCopyWritable(x,kind){if(kind==='rapports')return !!(x&&documentSeriesWritable(x.d,state.rapports,'Dossier',x.d.id)&&window.SIGMA_RAPPORTS_CONFIG?.TEST_WRITES_ENABLED);if(kind==='cr'&&(!x||latestCR(x.e?.id)?.id!==x.r.id))return false;return Boolean(x&&documentSeriesWritable(x.d,state[kind],kind==='cr'?'Entretien':'Dossier',kind==='cr'?x.e?.id:x.d.id)&&(manageDossier(x.d)||explicitManager(x.d)||x.r.Etat==='Brouillon')&&x.d.EC_Habilite_ACL===true&&(kind!=='rapports'||window.SIGMA_RAPPORTS_CONFIG?.TEST_WRITES_ENABLED));}
function resetDocumentPrompt(){set($('document-feedback'),'');$('document-confirm-copy').hidden=true;}
function closeDocument(){ui.document=null;const dlg=$('document-dialog');window.SigmaRapportCircuitUI?.clear(dlg);if(dlg.open)dlg.close();resetDocumentPrompt();for(const id of ['document-title','document-meta','document-body'])set($(id),'');}
function openDocument(kind,id){const x=documentRecord(kind,id);if(!x){status('Document ou entretien lié non accessible. Actualisez les données.',true);return;}resetDocumentPrompt();ui.document={kind,id};const dialog=$('document-dialog'),body=$('document-body'),actions=$('document-version-actions');if(kind==='rapports')dialog.insertBefore(actions,body);else dialog.insertBefore(actions,$('document-feedback'));set($('document-title'),childLabel(x.r,(kind==='cr'?'Compte rendu':'Rapport')+' · version '+val(x.r.Version)));set($('document-meta'),dossierLabel(x.d.id)+' · '+(kind==='cr'?crDisplayStatus(x.r):window.SigmaRapportsCore.stateLabel(x.r))+(kind==='rapports'?' · '+val(x.r.Titre):' · '+childLabel(x.e,'Entretien #'+x.e.id))+' · '+versionTrace(x.r));window.SigmaRedaction ? window.SigmaRedaction.render($('document-body'),x.r.Texte||'Aucun contenu accessible.') : set($('document-body'),x.r.Texte||'Aucun contenu accessible.');$('document-copy-version').textContent=kind==='cr'&&correctionInfo(x.r).kind==='reprise'?'Reprendre le compte rendu après transfert':kind==='cr'&&correctionInfo(x.r).kind==='correction'?'Corriger le compte rendu':kind==='rapports'&&x.r.Etat_Circuit_ACL===window.SigmaCircuitRapport?.STATES.REJECTED&&x.r.Version_Courante_ACL===true?'Corriger le rapport — nouvelle version':kind==='rapports'&&x.r.Version_Courante_ACL===true?'Modifier le rapport — nouvelle version':"Utiliser comme base d'une nouvelle version";$('document-copy-version').hidden=!documentCopyWritable(x,kind);$('document-copy-version').disabled=!documentCopyWritable(x,kind)||!quickEnabled()||ui.busy;if(!$('document-dialog').open)$('document-dialog').showModal();if(kind==='rapports')dialog.scrollTop=0;window.SigmaRapportCircuitUI?.clear($('document-dialog'));if(kind==='rapports')window.SigmaRapportCircuitUI?.mount($('document-dialog'),grist.docApi,x.r.id,async()=>{const reopen=ui.document?.kind==='rapports'&&ui.document?.id===x.r.id;await reload();if(reopen&&documentRecord('rapports',x.r.id))openDocument('rapports',x.r.id);},{readOnly:ui.techOwner,before:actions});window.SigmaExportWord?.mount($('document-dialog'),kind==='cr'?'CR':'Rapport',x.r);if(window.SigmaExportPdf?.mount){window.SigmaExportPdf.mount($('document-dialog'),kind==='cr'?'CR':'Rapport',x.r);}else{const panel=$('document-dialog');panel.querySelector('.sigma-pdf-action')?.remove();const notice=document.createElement('p');notice.className='sigma-pdf-action hint';notice.setAttribute('role','status');notice.textContent='Export PDF indisponible : module non chargé. Actualisez SIGMA (Ctrl + F5).';const body=panel.querySelector('#document-body,#rapport-texte,#cr-detail-text,#report-body');if(body&&body.parentNode===panel)panel.insertBefore(notice,body);else panel.append(notice);}}
function copyReportVersion(){const k=ui.document;if(!k)return;const x=documentRecord(k.kind,k.id);if(!x||ui.busy||!quickEnabled()||!documentCopyWritable(x,k.kind))return;if(k.kind==='rapports'&&x.r.Version_Courante_ACL!==true&&!confirm('Cette version est historique. Utiliser son contenu comme base de la prochaine version ? Les versions existantes seront conservées.'))return;if(Number(ui.selected)===Number(x.d.id)&&(k.kind==='cr'?$('quick-cr-texte').value:($('quick-r-title').value||$('quick-r-text').value))&&!confirm('Remplacer la saisie non enregistrée ?'))return;if(!showDossier(x.d.id,k.kind))return;closeDocument();if(!openEditor(k.kind==='cr'?'quick-cr':'quick-report',false))return;dirtyEditors.add(k.kind==='cr'?'quick-cr':'quick-report');if(k.kind==='cr'){$('quick-cr-entretien').value=String(x.e.id);ui.previousEntretien=String(x.e.id);$('quick-cr-texte').value=x.r.Texte||'';quickVersionHint();updateQuickControls();$('quick-cr-texte').focus();}else{$('quick-r-title').value=x.r.Titre||'';$('quick-r-text').value=x.r.Texte||'';$('quick-r-text').focus();}}
function copyDocumentVersion(confirmed=false){
 const k=ui.document;if(!k)return;if(k.kind!=='cr'){copyReportVersion();return;}
 const x=documentRecord('cr',k.id),feedback=$('document-feedback');
 if(!x||!x.e||ui.busy||!quickEnabled()||!documentCopyWritable(x,k.kind)){set(feedback,'Reprise indisponible : vérifiez les droits et actualisez les données.');return;}
 const different=Number(ui.selected)!==Number(x.d.id);
 if(!confirmed&&(different?hasDraft():$('quick-cr-texte').value.trim())){set(feedback,different?'Une saisie du dossier précédent sera abandonnée. Confirmer la reprise ?':'Le texte non enregistré sera remplacé. Confirmer la reprise ?');$('document-confirm-copy').hidden=false;return;}
 // Fermer la modale avant la navigation et le focus du formulaire.
 closeDocument();
 try{
 if(!showDossier(x.d.id,'cr',confirmed))throw Error('Le dossier ne peut pas être ouvert.');
 if(!openEditor('quick-cr',false))throw Error('Rédaction non autorisée.');
 dirtyEditors.add('quick-cr');
 const select=$('quick-cr-entretien');
 if(!Array.from(select.options).some(o=>o.value===String(x.e.id)))throw Error('Entretien associé non proposé. Actualisez les données.');
 select.value=String(x.e.id);ui.previousEntretien=select.value;ui.crCopy={entretien:Number(x.e.id),fingerprint:E.versionState(state.cr,x.e.id).fingerprint};$('quick-cr-texte').value=x.r.Texte||'';correctionContext(x.r);quickVersionHint();updateQuickControls();
 quickMessage('Texte de la version '+val(x.r.Version)+' repris. Enregistrez pour créer une nouvelle version.');
 $('quick-cr').scrollIntoView?.({block:'start'});$('quick-cr-texte').focus();
 }catch(err){status('Reprise du compte rendu impossible : '+(err?.message||err),true);}
}
function linkedRdvEligible(r,d,entretiens){return Boolean(r&&d&&E.canCreateEntretien(d)&&Array.isArray(entretiens)&&quickEnabled()&&initialWritable(d)&&sameId(r.Dossier,d.id)&&r.Statut==='Terminé'&&r.Dossier_Modifiable_ACL===true&&Number(r.Debut)>0&&!entretiens.some(e=>sameId(e.Rendez_Vous,r.id)));}
function startLinkedEntretien(id,withCR=true){const d=selectedDossier(),r=(state.rdv||[]).find(x=>sameId(x.id,id));if(ui.busy||!linkedRdvEligible(r,d,state.entretiens)||!abandonEditors())return;selectDetail('entretiens');if(!openEditor('quick-entretien',false))return;setEntretienMode(withCR);const parts=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(Number(r.Debut)*1000));const part=k=>parts.find(p=>p.type===k).value;$('quick-e-date').value=part('year')+'-'+part('month')+'-'+part('day');$('quick-e-modalite').value=r.Modalite||'';$('quick-e-type').value=(state.entretiens||[]).some(e=>sameId(e.Dossier,d.id))?'Entretien de suivi':'Premier entretien';$('quick-e-heure-effective').value='';$('quick-e-rdv').value=String(r.id);set($('quick-e-rdv-label'),'Rendez-vous associé : '+childLabel(r,'RDV #'+r.id));dirtyEditors.add('quick-entretien');$('quick-e-date').focus();}
function startEntretienCR(id){const previous=latestCR(id);if(previous){openDocument('cr',previous.id);return;}const d=selectedDossier();if(ui.busy||!documentSeriesWritable(d,state.cr,'Entretien',id)||!abandonEditors())return;selectDetail('entretiens');if(!openEditor('quick-cr',false))return;const select=$('quick-cr-entretien');if(!Array.from(select.options).some(o=>o.value===String(id)))return;select.value=String(id);ui.previousEntretien=select.value;quickVersionHint();updateQuickControls();$('quick-cr-texte').focus();}
function renderCombinedEntretiens(d,related){const root=$('dossier-entretiens');const open=new Set([...root.querySelectorAll('details[open]')].map(x=>x.dataset.entretien));root.replaceChildren();if(!Array.isArray(state.entretiens)){empty(root,'Entretiens non accessibles.');return;}if(!related.entretiens.length){empty(root,'Aucun entretien accessible.');return;}for(const e of [...related.entretiens].sort((a,b)=>Number(b.Date_Entretien)-Number(a.Date_Entretien)||b.id-a.id)){const group=node('details','cr-history-group');group.dataset.entretien=String(e.id);group.open=open.has(String(e.id));const versions=Array.isArray(state.cr)?related.cr.filter(r=>sameId(r.Entretien,e.id)).sort((a,b)=>Number(b.Version)-Number(a.Version)||b.id-a.id):null;const summary=node('summary','entretien-summary');const header=node('span','entretien-summary-main');header.append(node('strong',null,childLabel(e,'Entretien #'+e.id)),node('span','entretien-summary-meta',[C.formatDate(e.Date_Entretien),val(e.Type)].join(' · ')));const docStatus=e.Annule_ACL===true?'Annulé — historique conservé':versions===null?'CR indisponibles':versions.length?versions.length+(versions.length===1?' version':' versions')+' · '+crDisplayStatus(versions[0]):'CR à rédiger';summary.append(header,node('span','entretien-summary-status '+(versions?.length?crStatusClass(versions[0]):''),docStatus));group.append(summary,item('Consulter l’entretien',[e.Modalite,entretienTrace(e)].filter(Boolean).join(' · '),null,()=>openEntretien(e.id)));const quality=node('div');window.SigmaCompletudeMetier?.mount(quality,window.SigmaCompletudeMetier.entretien(e),{title:'Modalité et date',note:'Les valeurs historiques libres sont conservées. Les modalités proposées servent uniquement d’aide à la saisie.'});renderAnnulation(group,d,e);if(versions===null)empty(group,'Comptes rendus non accessibles.');else{for(const [i,r] of versions.entries()){const row=item(childLabel(r,'Version '+r.Version), (i===0?'Dernière version visible':'Historique')+' · '+versionTrace(r),crDisplayStatus(r),()=>openDocument('cr',r.id));row.querySelector('.chip')?.classList.add(crStatusClass(r));group.append(row);}if(documentSeriesWritable(d,state.cr,'Entretien',e.id)&&quickEnabled()){const last=versions[0],info=last?correctionInfo(last):null;if(info){group.append(node('p','cr-status '+crStatusClass(last),info.label));if(info.observations){const obs=node('p','hint',info.observations);obs.style.whiteSpace='pre-wrap';group.append(obs);}}const b=node('button',info?.kind==='correction'?'btn cr-correct-action':'btn btn-light',info?.kind==='correction'?'Corriger le compte rendu':versions.length?'Reprendre le dernier compte rendu':'Rédiger le compte rendu');b.hidden=!!last&&(!documentCopyWritable({r:last,d,e},'cr'));b.type='button';b.addEventListener('click',()=>startEntretienCR(e.id));group.append(b);}}if(quality.children.length)group.append(quality);root.append(group);}}
function renderCRGroups(root,entretiens,versions){
 const opened=new Set([...root.querySelectorAll('details[open]')].map(e=>e.dataset.entretien));
 root.replaceChildren();if(!Array.isArray(entretiens)){empty(root,'Entretiens non accessibles.');return;}
 for(const e of C.sorted(entretiens)){
  const d=dossierById(e.Dossier);if(!d)continue;
  const rows=Array.isArray(versions)?versions.filter(r=>sameId(r.Entretien,e.id)).sort((a,b)=>Number(b.Version)-Number(a.Version)||Number(b.id)-Number(a.id)):null;
  const group=node('details','cr-history-group');group.dataset.entretien=String(e.id);group.open=opened.has(String(e.id));
  const summary=node('summary','entretien-summary'),head=node('span','entretien-summary-main');
  head.append(node('strong',null,childLabel(e,'Entretien #'+e.id)+' · '+dossierLabel(d.id)),node('span','entretien-summary-meta',[C.formatDate(e.Date_Entretien),val(e.Type)].join(' · ')));
  summary.append(head,node('span','entretien-summary-status',e.Annule_ACL===true?'Annulé — historique conservé':rows===null?'CR indisponibles':rows.length?rows.length+' version(s) · '+crDisplayStatus(rows[0]):'CR à rédiger'));
  group.append(summary,item('Consulter l’entretien',[e.Modalite,entretienTrace(e)].filter(Boolean).join(' · '),null,()=>openEntretien(e.id)));
  if(rows===null)empty(group,'Comptes rendus non accessibles.');else if(!rows.length)empty(group,'Aucun compte rendu accessible pour cet entretien.');
  else for(const [i,r] of rows.entries()){const row=item('Version '+val(r.Version)+(i===0?' · Dernière version visible':' · Historique'),childLabel(r,'Compte rendu #'+r.id)+' · '+versionTrace(r),crDisplayStatus(r),()=>openDocument('cr',r.id));row.querySelector('.chip')?.classList.add(crStatusClass(r));group.append(row);}
  root.append(group);
 }if(!root.children.length)empty(root,'Aucun entretien accessible.');
}
function renderCR(){fillEntry('cr');renderCRGroups($('cr-list'),state.entretiens,state.cr||[]);}
async function saveQuickReport(ev){ev.preventDefault();const R=window.SigmaRapportsCore;if(ui.busy||!quickEnabled()||!window.SIGMA_RAPPORTS_CONFIG?.TEST_WRITES_ENABLED||!R||!Array.isArray(state.rapports))return;const id=Number(ui.selected),d=(state.dossiers||[]).find(x=>Number(x.id)===id);if(!documentSeriesWritable(d,state.rapports,'Dossier',id))return;try{const session=reportEditBaseline;if(!session||session.dossier!==id||session.actor!==shareIdentity())throw Error('Contexte de rédaction modifié. Rouvrez le rapport.');const baseline=session.fingerprint;quickBusy(true);const fresh=R.rows(await grist.docApi.fetchTable(R.TABLES.rapports));const ds=R.rows(await grist.docApi.fetchTable(R.TABLES.dossiers));if(!documentSeriesWritable(ds.find(x=>Number(x.id)===id),fresh,'Dossier',id))throw Error('Dossier non modifiable ou dernière version protégée.');const payload=R.prepare({Dossier:String(id),Titre:$('quick-r-title').value,Texte:$('quick-r-text').value},ds,fresh,baseline,session.actor);const draftActions=await draftFinalActions('quick-report');if(payload.Texte!==$('quick-r-text').value.trim()||payload.Titre!==$('quick-r-title').value.trim())throw Error('Saisie modifiée pendant l’enregistrement. Réessayez.');await grist.docApi.applyUserActions([['AddRecord',R.TABLES.rapports,null,payload],...draftActions]);closeEditor('quick-report');await reload();showDossier(id,'rapports');const duplicates=R.versionState(state.rapports||[],id).duplicates;quickMessage(duplicates.length?'ALERTE : versions en doublon. Suspendre les écritures.':'Rapport enregistré — version '+payload.Version,!!duplicates.length);}catch(e){quickMessage('Rapport refusé : '+(e?.message||e),true);}finally{quickBusy(false);}}
// R12.45.88 — accès directs : présentation uniquement, sans changement des droits ni des actions.
const directDocUI={};
function directDocInit(kind){
 if(directDocUI[kind])return directDocUI[kind];
 const tab=$('tab-'+kind),list=$(kind==='entretiens'?'cr-list':'rapports-list');
 const listPanel=list.closest('.panel'),detail=kind==='rapports'?$('rapport-detail'):null;
 const modes=kind==='entretiens'?[['entretiens','Nouvel entretien'],['cr','Nouveau compte rendu']]:[['rapports','Nouveau rapport']];
 const nav=node('div','dossier-category-tabs direct-doc-tabs');nav.setAttribute('role','group');nav.setAttribute('aria-label','Rubriques '+(kind==='entretiens'?'entretiens et comptes rendus':'rapports'));
 const entries={};
 const add=(key,label,panels)=>{const b=node('button','btn btn-light',label);b.type='button';b.dataset.directDocMode=key;b.setAttribute('aria-pressed','false');const pane=node('div','direct-doc-pane');pane.id='direct-doc-'+kind+'-'+key;pane.hidden=true;b.setAttribute('aria-controls',pane.id);for(const panel of panels)if(panel)pane.append(panel);tab.append(pane);nav.append(b);entries[key]={b,pane,panels};b.addEventListener('click',()=>directDocSelect(kind,key));};
 add('consult','Consulter',[listPanel,detail]);for(const [key,label] of modes)add(key,label,[$('entry-'+key).closest('.panel')]);tab.prepend(nav);
 const toolbar=node('div','direct-doc-toolbar'),label=node('label','field','Rechercher un dossier ou un document'),search=node('input');search.type='search';search.placeholder='Référence, titre…';label.append(search);toolbar.append(label);list.before(toolbar);
 const footer=node('div','direct-doc-footer'),prev=node('button','btn btn-light','Précédent'),next=node('button','btn btn-light','Suivant'),info=node('span','hint');prev.type=next.type='button';info.setAttribute('aria-live','polite');footer.append(prev,info,next);list.after(footer);
 const model={entries,search,footer,prev,next,info,list,page:0,mode:'consult'};directDocUI[kind]=model;
 search.addEventListener('input',()=>{model.page=0;if(ui.tab===kind&&roleNavigation()[kind]===true)directDocRender(kind);});
 for(const [b,step] of [[prev,-1],[next,1]])b.addEventListener('click',()=>{if(ui.tab!==kind||roleNavigation()[kind]!==true)return;model.page=Math.max(0,model.page+step);directDocRender(kind);});
 return model;
}
function directDocSelect(kind,key){const m=directDocUI[kind];if(!m||ui.tab!==kind||roleNavigation()[kind]!==true)return;const e=m.entries[key];if(!e||e.b.hidden||e.b.disabled)return;m.mode=key;for(const [k,v] of Object.entries(m.entries)){const active=k===key;v.pane.hidden=!active;v.b.classList.toggle('active',active);v.b.setAttribute('aria-pressed',String(active));}}
function directDocSync(kind){const m=directDocInit(kind);for(const [key,e] of Object.entries(m.entries)){const allowed=key==='consult'||e.panels.some(p=>p&&!p.hidden);e.b.hidden=!allowed;e.b.disabled=!allowed; }if(m.entries[m.mode].b.hidden)m.mode='consult';directDocSelect(kind,m.mode);}
function directDocRender(kind){
 const m=directDocInit(kind),root=m.list,rows=state[kind],opened=new Set([...root.querySelectorAll('details[data-doc-dossier][open]')].map(e=>e.dataset.docDossier)),interviews=new Set([...root.querySelectorAll('details[data-entretien][open]')].map(e=>e.dataset.entretien));
 root.replaceChildren();m.footer.hidden=true;
 if(!Array.isArray(rows)){empty(root,kind==='entretiens'?'Entretiens non accessibles.':'Rapports non accessibles selon vos habilitations.');return;}
 const byDossier=new Map();for(const r of C.sorted(rows)){const d=dossierById(r.Dossier);if(!d)continue;const key=String(d.id);if(!byDossier.has(key))byDossier.set(key,{id:key,label:dossierLabel(d.id),rows:[]});byDossier.get(key).rows.push(r);}
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const q=norm(m.search.value.trim());
 const groups=[...byDossier.values()].filter(g=>!q||norm(g.label).includes(q)||g.rows.some(r=>norm([r.Identifiant_Metier,r.Titre,r.Type,kind==='entretiens'?C.formatDate(r.Date_Entretien):''].filter(Boolean).join(' ')).includes(q)));
 const size=10,pages=Math.max(1,Math.ceil(groups.length/size));m.page=Math.min(m.page,pages-1);m.footer.hidden=!groups.length;m.prev.disabled=m.page===0;m.next.disabled=m.page>=pages-1;set(m.info,groups.length?`${m.page*size+1}–${Math.min(groups.length,(m.page+1)*size)} sur ${groups.length} dossier(s)`:'');
 if(!groups.length){empty(root,q?'Aucun dossier ne correspond à la recherche.':kind==='entretiens'?'Aucun entretien accessible.':'Aucun rapport accessible.');return;}
 for(const g of groups.slice(m.page*size,(m.page+1)*size)){
  const detail=node('details','direct-doc-group');detail.dataset.docDossier=g.id;detail.open=opened.has(g.id)||groups.length===1;
  const summary=node('summary');summary.append(node('strong',null,g.label),node('span','hint',kind==='entretiens'?g.rows.length+' entretien(s)':g.rows.length+' version(s) de rapport'));detail.append(summary);const body=node('div','direct-doc-body');detail.append(body);
  if(kind==='entretiens'){renderCRGroups(body,g.rows,state.cr);for(const e of body.querySelectorAll('details[data-entretien]'))e.open=interviews.has(e.dataset.entretien);}
  else for(const r of [...g.rows].sort((a,b)=>Number(b.Version)-Number(a.Version)||Number(b.id)-Number(a.id)))body.append(item(childLabel(r,'Rapport #'+r.id+' · version '+val(r.Version)),val(r.Titre,'Sans titre')+' · '+versionTrace(r),window.SigmaRapportsCore.stateLabel(r),()=>openDocument('rapports',r.id)));
  root.append(detail);
 }
}
function renderEntretiens(){directDocInit('entretiens');fillEntry('entretiens');fillEntry('cr');const arr=state.entretiens;set($('entretien-counter'),arr===null?'Indisponible':arr.length+' entretien(s)');directDocSync('entretiens');directDocRender('entretiens');}
function showReport(id){const r=(state.rapports||[]).find(x=>Number(x.id)===Number(id));if(!r)return;ui.report=id;nav('rapports');directDocSelect('rapports','consult');const detail=$('rapport-detail');detail.hidden=false;set($('rapport-titre'),childLabel(r,'Rapport #'+r.id+' · version '+val(r.Version))+' · '+val(r.Titre,'Sans titre'));window.SigmaRedaction ? SigmaRedaction.render($('rapport-texte'),r.Texte||'Aucun contenu accessible.') : set($('rapport-texte'),r.Texte||'Aucun contenu accessible.');window.SigmaExportWord?.mount(detail,'Rapport',r);if(window.SigmaExportPdf?.mount){window.SigmaExportPdf.mount(detail,'Rapport',r);}else{const panel=detail;panel.querySelector('.sigma-pdf-action')?.remove();const notice=document.createElement('p');notice.className='sigma-pdf-action hint';notice.setAttribute('role','status');notice.textContent='Export PDF indisponible : module non chargé. Actualisez SIGMA (Ctrl + F5).';const body=panel.querySelector('#document-body,#rapport-texte,#cr-detail-text,#report-body');if(body&&body.parentNode===panel)panel.insertBefore(notice,body);else panel.append(notice);}detail.scrollIntoView?.({behavior:'smooth',block:'nearest'});}
function renderRapports(){directDocInit('rapports');fillEntry('rapports');const arr=state.rapports;set($('rapport-counter'),arr===null?'Indisponible':arr.length+' rapport(s)');directDocSync('rapports');directDocRender('rapports');const selected=(arr||[]).find(x=>x.id===ui.report);if(selected){$('rapport-detail').hidden=false;set($('rapport-titre'),childLabel(selected,'Rapport #'+selected.id+' · version '+val(selected.Version))+' · '+val(selected.Titre,'Sans titre'));set($('rapport-texte'),selected.Texte||'Aucun contenu accessible.');}else $('rapport-detail').hidden=true;}
function configLink(title){const x=(window.SIGMA_ESPACE_CONFIG?.links||[]).find(x=>x.title===title);if(!x||typeof x.url!=='string')return null;try{const u=new URL(x.url);return u.protocol==='https:'?u.href:null;}catch{return null;}}
function makeLink(title,url,cls){const a=node('a',cls,title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function positiveCount(value){const n=Number(value);return Number.isSafeInteger(n)&&n>=0?n:null;}
function renderRC(){
 renderAnonymes();
 const root=$('rc-syntheses'),feedback=$('rc-feedback');root.replaceChildren();feedback.replaceChildren();
 const rows=state.rc;
 if(rows===null){empty(feedback,'Les synthèses de cellule ne sont pas disponibles pour votre compte.');return;}
 if(!rows.length){empty(feedback,'Aucune synthèse du responsable de cellule autorisée. Le propriétaire du document doit créer une synthèse avec le courriel du responsable habilité, sans données nominatives.');return;}
 // Les ACL Grist sont seules responsables du filtrage ; le navigateur ne sélectionne pas d’utilisateur à partir d’un paramètre d’URL.
 const unique=new Set();
 for(const r of [...rows].sort((a,b)=>Number(b.Date_MAJ||0)-Number(a.Date_MAJ||0))){
  const ident=String(r.Cellule_Code||'').trim();
  if(!ident||unique.has(ident))continue;unique.add(ident);
  const card=node('section','rc-cell');
  const title=node('h3',null,'Cellule '+ident);
  const last=node('p','hint','Situation déclarée au '+C.formatDate(r.Date_MAJ)+' · données renseignées et vérifiées par Owner');
  card.append(title,last);
  const fields=[['Dossiers suivis','Nb_Dossiers'],['Nouveaux','Nb_Nouveaux'],['En cours','Nb_En_Cours'],['Clôturés','Nb_Clotures'],['Sans écoutante ou écoutant désigné','Nb_Sans_EC']];
  const metrics=node('div','rc-metrics');
  for(const [label,key] of fields){const count=positiveCount(r[key]);metrics.append(metric(label,count===null?'—':String(count),'Synthèse autorisée'));}
  card.append(metrics);
  const numbers=fields.map(([,key])=>positiveCount(r[key]));
  if(numbers[0]!==null&&numbers.slice(1,4).every(x=>x!==null)&&numbers.slice(1,4).reduce((a,v)=>a+v,0)!==numbers[0]){
   card.append(node('p','rc-alert','Attention : le total ne correspond pas à la somme des statuts ; vérifier la synthèse avant diffusion.'));
  }
  root.append(card);
 }
 if(!root.childNodes.length)empty(feedback,'Synthèse vide ou invalide. Vérifier le code de cellule.');
 const assign=$('rc-assignment-link');assign.replaceChildren();
 const a=configLink('Dossiers et faits');if(a)assign.append(makeLink('Ouvrir le module des dossiers',a,'inline-link'));else empty(assign,'Module à configurer dans espace-metier-config.js.');
 const org=$('rc-organisation-link');org.replaceChildren();
 const o=configLink('Organisation et habilitations');if(o)org.append(makeLink('Ouvrir le module organisation',o,'inline-link'));else empty(org,'Module à configurer dans espace-metier-config.js.');
}
// V2.6.6 — le référentiel RC est la source de délégation. La synthèse RC ne donne aucun droit.
function activeHabilitation(row){
 return row&&row.Actif===true&&row.Mode_Manuel_ACL===true&&!row.Date_Fin;
}
function managedRcCells(){
 if(ui.techOwner||!Array.isArray(state.cellules))return [];
 return state.cellules.filter(c=>c.Archivee===false&&c.Composition_RC_UI_ACL===true);
}
// V2.6.9 — création contrôlée d'une cellule par l'administration centrale.
// Le widget ne transmet que Code/Nom ; l'ACL Grist sur SIGMA_CELLULES reste obligatoire.
// V2.7.1 — référentiel cellules : code immuable, nom modifiable, archivage réversible.
// Ne jamais effacer une cellule référencée : l'archivage conserve les identifiants Grist.
const ENT_TYPES=['Académie','Administration centrale','Établissement ESR','Établissement public national','Jeunesse et sports','Autre'];
const ENT_MIN=['Éducation nationale','Enseignement supérieur et recherche','Jeunesse et sports','Multi-ministériel'];
function centralOptions(id,values){const el=$(id);el.replaceChildren(new Option('— Choisir —',''));for(const v of values)el.add(new Option(v,v));}
function entityLabel(e){return e?`${e.Nom||e.Code} · ${e.Type_Entite||'Type non renseigné'}`:'Entité non renseignée';}
function entityById(id){return (state.entites||[]).find(e=>Number(e.id)===Number(id));}
function centralError(id,msg){const el=$(id);el.setAttribute('aria-invalid','true');el.focus();throw Error(msg);}
function clearCentralErrors(form){for(const el of $(form).querySelectorAll('[aria-invalid]'))el.removeAttribute('aria-invalid');}
function resetCentralEntite(){ $('central-entite-form').reset();$('central-entite-id').value='';$('central-entite-code').readOnly=false;$('central-entite-cancel').hidden=true;set($('central-entite-save'),'Créer l’entité');clearCentralErrors('central-entite-form');}
function editCentralEntite(e){if(!ui.centralAllowed||ui.busy)return;resetCentralEntite();$('central-entite-id').value=e.id;for(const [id,key] of [['code','Code'],['nom','Nom'],['type','Type_Entite'],['ministere','Ministere'],['territoire','Territoire']])$('central-entite-'+id).value=e[key]||'';$('central-entite-code').readOnly=true;$('central-entite-cancel').hidden=false;set($('central-entite-save'),'Enregistrer l’entité');$('central-entite-nom').focus();}
function renderCentralEntites(){const panel=$('central-entites-panel'),list=$('central-entites-list');panel.hidden=!ui.centralAllowed;list.replaceChildren();if(!ui.centralAllowed){resetCentralEntite();return;}const ok=Array.isArray(state.entites)&&quickEnabled()&&!ui.busy;$('central-entite-save').disabled=!ok;if(!Array.isArray(state.entites)){empty(list,'Référentiel des entités inaccessible.');return;}for(const e of [...state.entites].sort((a,b)=>String(a.Nom).localeCompare(String(b.Nom),'fr'))){const row=node('div','record'),info=node('span','record-main'),actions=node('div','record-aside');info.append(node('strong',null,entityLabel(e)),node('small',null,[e.Code,e.Ministere,e.Territoire,e.Actif===true?'Active':'Inactive'].filter(Boolean).join(' · ')));row.append(info,actions);for(const [label,fn] of [['Modifier',()=>editCentralEntite(e)],[e.Actif===true?'Désactiver':'Réactiver',()=>toggleCentralEntite(e)]]){const b=node('button','btn btn-light',label);b.type='button';b.disabled=!ok;b.addEventListener('click',fn);actions.append(b);}list.append(row);}if(!state.entites.length)empty(list,'Aucune entité enregistrée.');}
async function saveCentralEntite(ev){ev.preventDefault();if(ui.busy)return;const msg=$('central-entite-message');clearCentralErrors('central-entite-form');try{if(!ui.centralAllowed||!quickEnabled()||!Array.isArray(state.entites))throw Error('Référentiel inaccessible.');const id=Number($('central-entite-id').value||0),old=id?entityById(id):null,Code=$('central-entite-code').value.trim().toUpperCase(),Nom=$('central-entite-nom').value.trim(),Type_Entite=$('central-entite-type').value,Ministere=$('central-entite-ministere').value,Territoire=$('central-entite-territoire').value.trim();if(id&&!old)throw Error('Entité introuvable. Actualisez.');if(!/^[A-Z][A-Z0-9_-]{1,39}$/.test(Code)||old&&Code!==old.Code||state.entites.some(e=>e.id!==id&&String(e.Code).toUpperCase()===Code))centralError('central-entite-code','Code invalide, déjà utilisé ou modifié.');if(Nom.length<3||Nom.length>150)centralError('central-entite-nom','Nom : 3 à 150 caractères.');if(!ENT_TYPES.includes(Type_Entite))centralError('central-entite-type','Sélectionnez le type d’entité.');if(!ENT_MIN.includes(Ministere))centralError('central-entite-ministere','Sélectionnez le ministère.');if(Territoire.length>150)centralError('central-entite-territoire','Territoire : 150 caractères au maximum.');const data={Nom,Type_Entite,Ministere,Territoire};ui.busy=true;await grist.docApi.applyUserActions([old?['UpdateRecord',METIER_TABLES.entites,id,data]:['AddRecord',METIER_TABLES.entites,null,{Code,...data,Actif:true}]]);resetCentralEntite();await reload();set(msg,old?'Entité modifiée.':'Entité créée.');}catch(e){set(msg,'Enregistrement refusé : '+(e?.message||e));}finally{finishCentralWrite();}}
async function toggleCentralEntite(e){if(ui.busy||!ui.centralAllowed||!quickEnabled())return;const msg=$('central-entite-message');try{if(e.Actif===true&&(!Array.isArray(state.cellules)||state.cellules.some(c=>Number(c.Entite)===Number(e.id))))throw Error('Désactivation impossible : une cellule est rattachée ou les dépendances sont indisponibles.');if(!confirm((e.Actif===true?'Désactiver ':'Réactiver ')+e.Nom+' ?'))return;ui.busy=true;await grist.docApi.applyUserActions([['UpdateRecord',METIER_TABLES.entites,e.id,{Actif:e.Actif!==true}]]);await reload();set(msg,'État de l’entité actualisé.');}catch(e){set(msg,e.message||e);}finally{finishCentralWrite();}}
function fillCentralEntites(){const sel=$('central-cellule-entite'),prev=sel.value;sel.replaceChildren(new Option('— Choisir une entité —',''));for(const e of state.entites||[])if(e.Actif===true||String(e.id)===prev)sel.add(new Option(entityLabel(e)+(e.Actif===true?'':' · inactive'),String(e.id)));sel.value=prev;}
function centralDate(v){return Number(v)>0?new Date(Number(v)*1000).toISOString().slice(0,10):'';}
function resetCentralCelluleEditor(){
 $('central-cellule-form').reset();$('central-cellule-edit-id').value='';
 $('central-cellule-code').readOnly=false;clearCentralErrors('central-cellule-form');fillCentralEntites();
 set($('central-cellule-save'),'Créer la cellule');
 $('central-cellule-cancel').hidden=true;
}
function editCentralCellule(c){
 if(!ui.centralAllowed||ui.busy)return;
 $('central-cellule-edit-id').value=String(c.id);
 $('central-cellule-code').value=String(c.Code||'');
 $('central-cellule-code').readOnly=true;
 $('central-cellule-nom').value=String(c.Nom||'');
 fillCentralEntites();if(c.Entite&&!Array.from($('central-cellule-entite').options).some(o=>Number(o.value)===Number(c.Entite)))$('central-cellule-entite').add(new Option(entityLabel(entityById(c.Entite))+' · inactive ou indisponible',String(c.Entite)));$('central-cellule-entite').value=c.Entite||''; $('central-cellule-date').value=centralDate(c.Date_Creation);$('central-cellule-service').value=centralDate(c.Date_Service);$('central-cellule-perimetre').value=c.Perimetre||'';$('central-cellule-email').value=c.Contact_Email||'';$('central-cellule-tel').value=c.Contact_Telephone||'';set($('central-cellule-save'),'Enregistrer la cellule');
 $('central-cellule-cancel').hidden=false;
 $('central-cellule-nom').focus();
}
function renderCentralCellules(){
 const panel=$('central-cellules-panel'),list=$('central-cellules-list'),message=$('central-cellules-message');
 panel.hidden=!ui.centralAllowed;
 if(!ui.centralAllowed)return;
 const available=Array.isArray(state.cellules);fillCentralEntites();
 $('central-cellule-save').disabled=ui.busy||!quickEnabled()||!available||!Array.isArray(state.entites);
 list.replaceChildren();
 if(!available){empty(list,'Le référentiel des cellules n’est pas accessible.');return;}
 const records=[...state.cellules].sort((a,b)=>String(a.Code||'').localeCompare(String(b.Code||''),'fr'));
 for(const c of records){
  const code=String(c.Code||''),name=String(c.Nom||'');
  const el=node('div','record'),info=node('span','record-main');
  info.append(node('strong',null,code||'Code manquant'),node('small',null,(name||'Nom non renseigné')+(cellActive(c)?'':' · ARCHIVÉE')));info.append(node('small',null,entityLabel(entityById(c.Entite))),node('small',null,[c.Contact_Email,c.Contact_Telephone].filter(Boolean).join(' · ')));el.append(info);
  const btn=node('button','btn btn-light','Modifier');btn.type='button';btn.disabled=ui.busy||!quickEnabled();btn.addEventListener('click',()=>editCentralCellule(c));el.append(btn);
  const archive=node('button','btn btn-light',cellActive(c)?'Archiver':'Réactiver');archive.type='button';archive.disabled=ui.busy||!quickEnabled();archive.addEventListener('click',()=>setCelluleArchive(c,cellActive(c)));el.append(archive);
  // Droit de suppression exclusivement pour l'Owner technique. Un Editor AN
  // ne peut jamais obtenir D via une condition de dépendances côté widget.
  if(ui.techOwner){
   const del=node('button','btn btn-light','Supprimer définitivement');del.type='button';
   del.disabled=ui.busy||!quickEnabled()||!CELL_DELETE;
   del.addEventListener('click',()=>deleteCentralCellule(c));el.append(del);
  }
  list.append(el);
 }
 if(!records.length)empty(list,'Aucune cellule enregistrée.');
 if(!message.textContent.trim())set(message,'« Supprimer définitivement » est réservé au compte Owner et uniquement après vérification des dépendances. Sinon, archiver la cellule.');
}
async function saveCentralCellule(event){event.preventDefault();if(ui.busy)return;const message=$('central-cellules-message');clearCentralErrors('central-cellule-form');
 try{
  if(!ui.centralAllowed||!quickEnabled()||!Array.isArray(state.cellules)||!Array.isArray(state.entites))throw Error('Administration centrale non autorisée ou référentiel inaccessible.');
  const editId=Number($('central-cellule-edit-id').value||0),code=$('central-cellule-code').value.trim().toUpperCase(),nom=$('central-cellule-nom').value.trim(),previous=editId?state.cellules.find(c=>Number(c.id)===editId):null;
  if(editId&&!previous)throw Error('Cellule introuvable : actualiser.');
  if(!/^[A-Z][A-Z0-9_-]{1,39}$/.test(code)||previous&&code!==previous.Code||state.cellules.some(c=>Number(c.id)!==editId&&String(c.Code||'').toUpperCase()===code))centralError('central-cellule-code','Code invalide, déjà utilisé ou modifié.');
  if(nom.length<3||nom.length>150)centralError('central-cellule-nom','Nom : entre 3 et 150 caractères.');
  const Entite=Number($('central-cellule-entite').value),ent=entityById(Entite);if(!ent||ent.Actif!==true)centralError('central-cellule-entite','Sélectionnez une entité active.');
  const Date_Creation=isoToEpoch($('central-cellule-date').value),Date_Service=isoToEpoch($('central-cellule-service').value);if(Date_Creation!==null&&Date_Service!==null&&Date_Service<Date_Creation)centralError('central-cellule-service','La mise en service ne peut précéder la création.');
  const Perimetre=$('central-cellule-perimetre').value.trim(),Contact_Email=$('central-cellule-email').value.trim(),Contact_Telephone=$('central-cellule-tel').value.trim();if(Perimetre.length>4000)centralError('central-cellule-perimetre','Périmètre : 4000 caractères maximum.');if(Contact_Email.length>254||Contact_Email&&!$('central-cellule-email').validity.valid)centralError('central-cellule-email','Courriel de contact invalide.');if(Contact_Telephone.length>50)centralError('central-cellule-tel','Téléphone : 50 caractères maximum.');
  const data={Nom:nom,Entite,Date_Creation,Date_Service,Perimetre,Contact_Email,Contact_Telephone};
  if(previous&&!cellActive(previous))throw Error('Réactivez la cellule avant de la modifier.');
  if(!confirm((previous?'Modifier':'Créer')+' la cellule « '+code+' — '+nom+' » dans SIGMA ?'))return;
  ui.busy=true;await grist.docApi.applyUserActions([previous?['UpdateRecord',METIER_TABLES.cellules,editId,data]:['AddRecord',METIER_TABLES.cellules,null,{Code:code,...data,Archivee:false,Active:true}]]);
  resetCentralCelluleEditor();await reload();set(message,previous?'Cellule mise à jour.':'Cellule créée. Elle est disponible pour les habilitations des responsables de cellule.');
 }catch(e){set(message,'Enregistrement de cellule refusé : '+(e?.message||e));}
 finally{finishCentralWrite();}
}
async function setCelluleArchive(c,archive){if(ui.busy)return;const message=$('central-cellules-message');
 try{
  if(!ui.centralAllowed||ui.busy||!quickEnabled()||!Array.isArray(state.cellules))throw Error('Opération non autorisée.');
  if(!c||!Number.isSafeInteger(Number(c.id)))throw Error('Cellule invalide.');
  if(archive){
   // Empêcher l'archivage d'une cellule utilisée par un dossier/habilitation
   // visible. Un accès partiel aux données sensibles ne doit pas être interprété
   // comme une absence de dépendance.
   if(!Array.isArray(state.dossiers)||!Array.isArray(state.rcHabilitations)||!Array.isArray(state.habilitations))throw Error('Archivage bloqué : vérifier toutes les dépendances avec le compte technique Owner.');
   const tables=[state.dossiers,state.rcHabilitations,state.habilitations];
   if(tables.some(rows=>rows.some(r=>Number(r.Cellule)===Number(c.id))))throw Error('Archivage bloqué : cellule utilisée par un dossier ou une habilitation (même inactive).');
  }
  if(!confirm((archive?'Archiver':'Réactiver')+' '+String(c.Code||'')+' ? '+(archive?'La cellule disparaîtra des nouveaux choix, mais ses données seront conservées.':'Elle pourra être à nouveau sélectionnée.')))return;
  ui.busy=true;
  await grist.docApi.applyUserActions([['UpdateRecord',METIER_TABLES.cellules,Number(c.id),{Archivee:archive}]]);
  await reload();set(message,archive?'Cellule archivée sans suppression des données.':'Cellule réactivée.');
 }catch(e){set(message,'Changement de statut refusé : '+(e?.message||e));}
 finally{finishCentralWrite();}
}
async function deleteCentralCellule(c){
 if(ui.busy)return;const message=$('central-cellules-message');
 try{
  if(!ui.techOwner||!ui.centralAllowed||ui.busy||!quickEnabled()||!CELL_DELETE)
   throw Error('Suppression physique réservée à l’administration technique (Owner).');
  if(!c||!Number.isSafeInteger(Number(c.id))||Number(c.id)<=0)throw Error('Cellule invalide.');
  ui.busy=true;renderCentralCellules();
  let check;
  try{check=await CELL_DELETE.verify(grist.docApi,c);}
  catch(e){throw Error('Contrôle préalable impossible : '+(e?.message||e));}
  // Confirmation exigeant de recopier le code, pas un simple OK.
  const typed=prompt('Suppression DÉFINITIVE de « '+check.code+' ».\n'+
   'Contrôles effectués : '+check.checkedTables+' table(s), '+check.checkedColumns+' colonne(s) de dépendance.\n'+
   'Cette opération est irréversible et exige un examen des références.\nRecopier exactement le code pour confirmer :','');
  if(typed===null){set(message,'Suppression annulée.');return;}
  if(typed.trim()!==check.code)throw Error('Code de confirmation incorrect. Aucune suppression.');
  // Re-vérification juste avant l’action, réduction (non suppression) de la fenêtre de concurrence.
  await CELL_DELETE.verify(grist.docApi,c);
  await grist.docApi.applyUserActions([['RemoveRecord',METIER_TABLES.cellules,Number(c.id)]]);
  resetCentralCelluleEditor();await reload();
  set(message,'Cellule '+check.code+' supprimée définitivement dans SIGMA.');
 }catch(e){set(message,'Suppression refusée : '+(e?.message||e));}
 finally{finishCentralWrite();}
}
function identityRetryButton(kind,row){const b=node('button','btn btn-light','Finaliser l’inscription');b.type='button';b.disabled=ui.busy||!quickEnabled();b.addEventListener('click',async()=>{if(ui.busy||!quickEnabled())return;const msg=$(kind==='RC'?'central-rc-message':'rc-hab-message');ui.busy=true;b.disabled=true;try{await window.SigmaIdentites.ensureForGrant(grist.docApi,kind,Number(row.id),row.Email,{owner:ui.techOwner});await reload();set(msg,'Identité confirmée.');}catch(e){set(msg,String(e.message||e));}finally{if(kind==='RC')finishCentralWrite();else finishMetierWrite();b.disabled=false;}});return b;}
function renderCentralHabilitations(){if(!ui.centralAllowed)return;
 const panel=$('central-habilitations-panel'),msg=$('central-rc-message'),sel=$('central-rc-cellule'),list=$('central-rc-list');
 const old=sel.value;sel.replaceChildren(new Option('— Choisir une cellule —',''));
 for(const c of (state.cellules||[]).filter(cellActive))sel.add(new Option(cellLabel(c)+' · '+entityLabel(entityById(c.Entite)),String(c.id)));
 if([...sel.options].some(o=>o.value===old))sel.value=old;
 panel.hidden=!Array.isArray(state.rcHabilitations)||!Array.isArray(state.cellules);
 $('central-rc-save').disabled=ui.busy||!quickEnabled()||!Array.isArray(state.rcHabilitations)||!Array.isArray(state.cellules);
 list.replaceChildren();
 if(!Array.isArray(state.rcHabilitations)){empty(list,'Référentiel des responsables de cellule absent ou non accessible.');return;}
 for(const r of state.rcHabilitations){
  const c=(state.cellules||[]).find(c=>Number(c.id)===Number(r.Cellule));
  const el=node('div','record'),info=node('span','record-main');
  info.append(node('strong',null,String(r.Email||'')),node('small',null,cellLabel(c)+' · '+entityLabel(entityById(c?.Entite))+' · '+(activeHabilitation(r)?'Active':'Inactive')));el.append(info);
  if(activeHabilitation(r)&&r.Identite_Cible_Valide_ACL===false)el.append(identityRetryButton('RC',r));
  if(r.Actif===true){const btn=node('button','btn btn-light','Révoquer le responsable de cellule');btn.type='button';btn.disabled=ui.busy||!quickEnabled();btn.addEventListener('click',()=>revokeCentralHabilitation(r));el.append(btn);}
  list.append(el);
 }
 if(!state.rcHabilitations.length)empty(list,'Aucun responsable de cellule encore habilité.');
 set(msg,'Les administrateurs centraux habilités gèrent les responsables de cellule.');
}
async function saveCentralHabilitation(event){event.preventDefault();if(ui.busy)return;const msg=$('central-rc-message');
 try{
  if(!ui.centralAllowed||!quickEnabled()||ui.busy||!Array.isArray(state.rcHabilitations))throw Error('Administration centrale non autorisée ou référentiel des responsables de cellule indisponible.');
  const cell=Number($('central-rc-cellule').value),c=(state.cellules||[]).find(x=>Number(x.id)===cell&&cellActive(x)),email=$('central-rc-email').value.trim().toLowerCase();
  const motif=UX.value($('central-rc-motif').value);
  if(!c||!validEmail(email)||motif.length<8||motif.length>500)throw Error('Cellule, adresse du responsable de cellule ou motif incorrect.');
  const debut=isoToEpoch(manualGrantDay()),fin=null;
  if(state.rcHabilitations.some(h=>Number(h.Cellule)===cell&&h.Role==='RC'&&String(h.Email||'').trim().toLowerCase()===email&&activeHabilitation(h)))throw Error('Ce responsable possède déjà une habilitation manuelle active dans cette cellule.');
  if(!confirm('Habiliter '+email+' comme responsable de cellule de '+cellLabel(c)+' ?'))return;
  ui.busy=true;
  const result=await grist.docApi.applyUserActions([['AddRecord',METIER_TABLES.rcHabilitations,null,{Email:email,Cellule:cell,Role:'RC',Actif:true,Mode_Manuel_ACL:true,Date_Debut:debut,Date_Fin:null,Motif:motif}]]);
  $('central-rc-form').reset();
  try{await window.SigmaIdentites.ensureForGrant(grist.docApi,'RC',result?.retValues?.[0],email,{owner:ui.techOwner});}catch(e){await reload();set(msg,'Habilitation du responsable de cellule enregistrée ; identité non confirmée. Utilisez « Finaliser l’inscription » sur la ligne. '+String(e.message||e));return;}
  await reload();set(msg,'Habilitation du responsable de cellule créée et identité confirmée. Accès Grist requis.');
 }catch(e){set(msg,'Habilitation centrale refusée : '+(e?.message||e));}finally{finishCentralWrite();}
}
async function revokeCentralHabilitation(h){if(ui.busy)return;const msg=$('central-rc-message');
 try{
  if(!ui.centralAllowed||ui.busy||!quickEnabled()||h.Actif!==true)throw Error('Révocation indisponible.');
  const motif=UX.ask('Motif de retrait du rôle de responsable de cellule (8 à 500 caractères) :','Fin de responsabilité sur la cellule');
  if(motif===null)return;
  if(motif.trim().length<8||motif.trim().length>500)throw Error('Motif de 8 à 500 caractères obligatoire.');
  if(!confirm('Révoquer '+h.Email+' ? Le responsable de cellule ne pourra plus administrer les écoutantes et écoutants de cette cellule.'))return;
  ui.busy=true;
  // Les ACL Grist contrôlent U pour les administrateurs centraux habilités.
  // Le motif n'est pas un audit serveur infalsifiable.
  await grist.docApi.applyUserActions([['UpdateRecord',METIER_TABLES.rcHabilitations,Number(h.id),{Actif:false,...(UX.manual?{Motif:motif.trim()}:{})}]]);
  await reload();set(msg,'Habilitation du responsable révoquée. Vérifiez les habilitations des écoutantes et écoutants concernés.');
 }catch(e){set(msg,'Révocation du responsable de cellule refusée : '+(e?.message||e));}finally{finishCentralWrite();}
}
// V2.7.0 — Le responsable technique peut déléguer la gestion centrale
// sans céder ses droits Owner Grist. La table des administrateurs est Owner-write.
// Gestion technique Owner : correction de motif, réactivation, changement d'adresse
// (avec confirmation forte). Suppression physique volontairement non proposée :
// une habilitation inactive peut être utile à l'audit des décisions passées.
function renderCentralAdmins(){
 const panel=$('central-admins-panel'),list=$('central-admins-list'),message=$('central-admins-message');
 panel.hidden=!ui.techOwner;
 if(!ui.techOwner)return;
 list.replaceChildren();
 const available=Array.isArray(state.adminsCentraux);
 $('central-admin-save').disabled=ui.busy||!quickEnabled()||!available;
 if(!available){empty(list,'Habilitations centrales indisponibles.');return;}
 for(const a of state.adminsCentraux){
  const enabled=a.Actif===true&&a.Role==='AN';
  const el=node('div','record'),info=node('span','record-main');
  info.append(node('strong',null,String(a.Email||'')),node('small',null,enabled?'Administration centrale active':'Habilitation inactive'));
  el.append(info);
  const edit=node('button','btn btn-light','Modifier');edit.type='button';edit.disabled=ui.busy||!quickEnabled();edit.addEventListener('click',()=>editCentralAdmin(a));el.append(edit);
  const statusBtn=node('button','btn btn-light',enabled?'Désactiver':'Réactiver');statusBtn.type='button';statusBtn.disabled=ui.busy||!quickEnabled();statusBtn.addEventListener('click',()=>setCentralAdminStatus(a,!enabled));el.append(statusBtn);
  list.append(el);
 }
 if(!state.adminsCentraux.length)empty(list,'Aucun administrateur central métier habilité.');
 if(!message.textContent.trim())set(message,'Owner technique : modifier, désactiver et réactiver les administrateurs. L’historique est préservé (aucune suppression physique).');
}
function resetCentralAdminEditor(){
 $('central-admin-form').reset();$('central-admin-edit-id').value='';
 set($('central-admin-save'),'Habiliter l’administrateur central');
 $('central-admin-cancel').hidden=true;
}
function editCentralAdmin(a){
 if(!ui.techOwner||ui.busy)return;
 $('central-admin-edit-id').value=String(a.id);
 $('central-admin-email').value=String(a.Email||'');
 $('central-admin-motif').value=String(a.Motif||'');
 set($('central-admin-save'),'Enregistrer les modifications');
 $('central-admin-cancel').hidden=false;
 (UX.manual?$('central-admin-motif'):$('central-admin-email')).focus();
}
async function saveCentralAdmin(event){event.preventDefault();if(ui.busy)return;const msg=$('central-admins-message');
 try{
  if(!ui.techOwner||ui.busy||!quickEnabled()||!Array.isArray(state.adminsCentraux))throw Error('Administration technique non autorisée.');
  const editId=Number($('central-admin-edit-id').value||0),email=$('central-admin-email').value.trim().toLowerCase();
  const before=editId?state.adminsCentraux.find(x=>Number(x.id)===editId):null;
  const motif=before?UX.existing($('central-admin-motif').value,before.Motif):UX.value($('central-admin-motif').value);
  if(!validEmail(email))throw Error('Adresse professionnelle invalide.');
  if((!before||UX.manual)&&(motif.length<8||motif.length>500))throw Error('Motif obligatoire de 8 à 500 caractères.');
  if(editId&&!before)throw Error('Habilitation à modifier introuvable.');
  if(state.adminsCentraux.some(x=>Number(x.id)!==editId&&String(x.Email||'').trim().toLowerCase()===email))throw Error('Adresse déjà présente dans une autre habilitation.');
  if(before){
   const oldEmail=String(before.Email||'').trim().toLowerCase();
   if(oldEmail===email&&String(before.Motif||'')===motif){set(msg,'Aucune modification.');return;}
   if(!confirm('Modifier l’habilitation de '+oldEmail+' ?'+(oldEmail!==email?' ATTENTION : le changement d’adresse transfère immédiatement le rôle métier à '+email+'.':'')))return;
   ui.busy=true;
   await window.SigmaIdentites.ensureOwner(grist.docApi,email);
   await grist.docApi.applyUserActions([['UpdateRecord',CENTRAL_ADMINS_TABLE,editId,{Email:email,...(UX.manual?{Motif:motif}:{})}]]);
  }else{
   if(!confirm('Accorder le profil administrateur central métier à '+email+' ?'))return;
   ui.busy=true;
   await window.SigmaIdentites.ensureOwner(grist.docApi,email);
   await grist.docApi.applyUserActions([['AddRecord',CENTRAL_ADMINS_TABLE,null,{Email:email,Role:'AN',Actif:true,Motif:motif}]]);
  }
  resetCentralAdminEditor();await reload();set(msg,before?'Habilitation centrale modifiée. Recontrôler les accès des comptes concernés.':'Administrateur central habilité. Accès Grist Editor requis.');
 }catch(e){set(msg,'Enregistrement du profil central refusé : '+(e?.message||e));}
 finally{finishCentralWrite();}
}
async function setCentralAdminStatus(row,activate){if(ui.busy)return;const msg=$('central-admins-message');
 try{
  if(!ui.techOwner||ui.busy||!quickEnabled()||!row||row.Role!=='AN')throw Error('Gestion centrale non autorisée.');
  if(!confirm((activate?'Réactiver':'Désactiver')+' le rôle central de '+row.Email+' ? Les droits seront modifiés immédiatement.'))return;
  ui.busy=true;
  if(activate)await window.SigmaIdentites.ensureOwner(grist.docApi,String(row.Email));
  await grist.docApi.applyUserActions([['UpdateRecord',CENTRAL_ADMINS_TABLE,Number(row.id),{Actif:activate}]]);
  await reload();set(msg,activate?'Habilitation réactivée : vérifier les droits avec le compte concerné.':'Habilitation désactivée : vérifier immédiatement la perte de droits.');
 }catch(e){set(msg,'Changement de statut refusé : '+(e?.message||e));}
 finally{finishCentralWrite();}
}
function editCompositionFor(cell,email,role,start,host,knownName=''){
 if(ui.busy||!compositionCanWrite(managedRcCells().find(c=>Number(c.id)===Number(cell))))return;
 const day=isoToEpoch(localDate(new Date())),m=window.SigmaComposition.profile(state.membres,cell,email,day);
 if(m.state==='conflict'||m.state==='unavailable'){status('Fiche de composition ambiguë ou inaccessible. Actualisez ; si le problème persiste, contactez l’administration technique pour vérifier les fiches existantes.',true);return;}
 openComposition(m.row,{cell:Number(cell),email:window.SigmaComposition.email(email),role,start:Number(start)||day,host,knownName});
}
function compositionButton(cell,email,role,start,host){const b=node('button','btn btn-light','Informations de composition');b.type='button';b.disabled=!compositionCanWrite(managedRcCells().find(c=>Number(c.id)===Number(cell)))||ui.busy;b.addEventListener('click',()=>editCompositionFor(cell,email,role,start,host));return b;}
let orgCompositionSeq=0;
async function renderRcOwnComposition(){const seq=++orgCompositionSeq;const root=$('rc-own-composition');root.replaceChildren();if(ui.tab!=='organisation')return;const actor=shareIdentity(),cell=Number($('org-cell').value),c=managedRcCells().find(x=>Number(x.id)===cell),day=isoToEpoch(localDate(new Date()));if(!actor||!c)return;const seen=new Set();for(const [rows,role,storedRole] of [[state.rcHabilitations,'RC','Responsable de cellule'],[state.habilitations,'EC','Écoutante/Écoutant']]){for(const h of rows||[]){if(Number(h.Cellule)!==cell||h.Role!==role||!activeHabilitation(h)||!h.Email)continue;const key=h.Email+'|'+role;if(seen.has(key))continue;seen.add(key);const line=node('div','record');line.append(node('span','record-main',h.Email+' · '+(role==='RC'?'Responsable de cellule':'Écoutante, écoutant')),compositionButton(cell,h.Email,storedRole,h.Date_Debut||day,'rc-composition-host'));root.append(line);}}try{const hs=C.rows(await grist.docApi.fetchTable('SIGMA_V2_EXPERTS_TEST'));if(seq!==orgCompositionSeq||ui.tab!=='organisation'||Number($('org-cell').value)!==cell||shareIdentity()!==actor||!managedRcCells().some(x=>Number(x.id)===cell))return;for(const h of hs){if(Number(h.Cellule)!==cell||h.Structure_Active_ACL!==true||h.Unique_Active_ACL!==true||!h.Email)continue;const key=h.Email+'|Expert';if(seen.has(key))continue;seen.add(key);const line=node('div','record');const b=node('button','btn btn-light','Informations de composition');b.type='button';b.disabled=!compositionCanWrite(c)||ui.busy;b.addEventListener('click',()=>editCompositionFor(cell,h.Email,'Expert',Math.floor(Number(h.Date_Creation)/86400)*86400,'rc-composition-host',h.Nom||''));line.append(node('span','record-main',h.Email+' · Experte, expert'),b);root.append(line);}if(!root.children.length)empty(root,'Aucune habilitation active accessible.');}catch(e){if(seq===orgCompositionSeq&&ui.tab==='organisation'&&Number($('org-cell').value)===cell)root.append(node('p','hint','Composition des expertes et experts indisponible. Actualisez.'));}}

function renderRCHabilitations(){
 const box=$('rc-habilitations-panel'),sel=$('rc-hab-cellule'),list=$('rc-habilitations-list'),msg=$('rc-hab-message');
 const cells=managedRcCells();box.hidden=!cells.length;
 const prev=sel.value;sel.replaceChildren(new Option('— Choisir une cellule gérée —',''));
 for(const c of cells)sel.add(new Option(cellLabel(c),String(c.id)));
 if([...sel.options].some(o=>o.value===prev))sel.value=prev;
 if(cells.length===1)sel.value=String(cells[0].id);
 const enabled=quickEnabled()&&!ui.busy&&cells.length>0&&Array.isArray(state.habilitations)&&Array.isArray(state.habJournal);
 $('rc-hab-save').disabled=!enabled;renderMemberPicker(enabled);list.replaceChildren();
 if(!Array.isArray(state.habilitations)){empty(list,'Habilitations des écoutantes et écoutants indisponibles.');return;}
 const ids=new Set(cells.map(c=>Number(c.id)));
 const rows=state.habilitations.filter(h=>ids.has(Number(h.Cellule))&&h.Role==='EC');
 for(const h of rows){
  const el=node('div','record');const info=node('span','record-main');info.append(node('strong',null,String(h.Email||'')),node('small',null,cellLabel(state.cellules.find(c=>Number(c.id)===Number(h.Cellule)))+' · '+(activeHabilitation(h)?'Active':'Inactive')));el.append(info);
  if(activeHabilitation(h)&&h.Identite_Cible_Valide_ACL===false)el.append(identityRetryButton('EC',h));
  if(h.Actif===true){const btn=node('button','btn btn-light','Révoquer');btn.type='button';btn.disabled=!enabled;btn.addEventListener('click',()=>revokeRCHabilitation(h));el.append(btn);}
  list.append(el);
 }
 if(!rows.length)empty(list,'Aucune écoutante, aucun écoutant habilité visible dans les cellules gérées.');
 if(!cells.length)set(msg,'Aucune cellule sous votre responsabilité n’est accessible.');
}
// V2.8.0.4.2 : une nouvelle période crée toujours une nouvelle ligne.
function ecPeriodConflict(rows,cell,email,debut,fin){
 return rows.some(h=>Number(h.Cellule)===cell&&String(h.Email||'').trim().toLowerCase()===email&&h.Role==='EC'&&activeHabilitation(h));
}
async function saveRCHabilitation(ev){ev.preventDefault();if(ui.busy)return;const msg=$('rc-hab-message');
 try{
  if(ui.busy||!quickEnabled()||!Array.isArray(state.habilitations)||!Array.isArray(state.habJournal))throw Error('Référentiel, journal ou écriture indisponible.');
  const cell=Number($('rc-hab-cellule').value),c=managedRcCells().find(x=>Number(x.id)===cell);
  if(!c)throw Error('Cellule non déléguée au responsable de cellule.');
  const email=$('rc-hab-email').value.trim().toLowerCase(),motif=UX.value($('rc-hab-motif').value);
  if(!validEmail(email))throw Error('Adresse de l’écoutante ou de l’écoutant incorrecte.');
  if(motif.length<8||motif.length>500)throw Error('Motif obligatoire entre 8 et 500 caractères.');
  const debut=isoToEpoch(manualGrantDay()),fin=null;
  if(ecPeriodConflict(state.habilitations,cell,email,debut,fin))throw Error('Une habilitation manuelle active existe déjà pour cette personne.');
  if(!confirm('Habiliter '+email+' sur '+cellLabel(c)+' ?'))return;
  ui.busy=true;
  // Relecture avant écriture ; le contrôle ACL Grist reste obligatoire.
  const fresh=C.rows(await grist.docApi.fetchTable(METIER_TABLES.habilitations));
  if(ecPeriodConflict(fresh,cell,email,debut,fin))throw Error('Une habilitation manuelle active existe déjà pour cette personne. Actualisez les données.');
  // Ajout atomique habilitation + événement : référence temporaire Grist.
  const result=await grist.docApi.applyUserActions([
   ['AddRecord',METIER_TABLES.habilitations,-1,{Email:email,Cellule:cell,Role:'EC',Actif:true,Mode_Manuel_ACL:true,Date_Debut:debut,Date_Fin:null,Motif:motif}],
   ['AddRecord',METIER_TABLES.habJournal,null,{Habilitation:-1,Action:'Creation',Motif:motif,Nouvel_Actif:true}]
  ]);
  $('rc-habilitation-form').reset();
  try{await window.SigmaIdentites.ensureForGrant(grist.docApi,'EC',result?.retValues?.[0],email);}catch(e){await reload();set(msg,'Habilitation d’écoutante ou d’écoutant enregistrée et journalisée ; identité non confirmée. Utilisez « Finaliser l’inscription » sur la ligne. '+String(e.message||e));return;}
  await reload();set(msg,'Nouvelle habilitation créée et journalisée, identité confirmée. Accès Grist requis.');
 }catch(e){set(msg,'Habilitation refusée : '+(e?.message||e));}
 finally{finishMetierWrite();renderRCHabilitations();}
}
async function revokeRCHabilitation(h){if(ui.busy)return;const msg=$('rc-hab-message');
 try{
  if(ui.busy||!quickEnabled()||h.Actif!==true||!managedRcCells().some(c=>Number(c.id)===Number(h.Cellule)))throw Error('Révocation non autorisée.');
  const motif=UX.ask('Motif de révocation (8 à 500 caractères) :','Fin de mission d’écoute');
  if(motif===null)return;
  if(motif.trim().length<8||motif.trim().length>500)throw Error('Motif requis entre 8 et 500 caractères.');
  if(!confirm('Révoquer '+h.Email+' ? Cette action doit couper ses droits sur la cellule.'))return;
  ui.busy=true;
  // Le journal widget ne remplace pas une preuve serveur obligatoire d’audit pour PROD.
  await grist.docApi.applyUserActions([
   ['UpdateRecord',METIER_TABLES.habilitations,Number(h.id),{Actif:false}],
   ['AddRecord',METIER_TABLES.habJournal,null,{Habilitation:Number(h.id),Action:'Revocation',Motif:motif.trim(),Ancien_Actif:true,Nouvel_Actif:false}]
  ]);
  await reload();set(msg,'Révocation enregistrée. Vérifiez le retrait des droits de la personne concernée.');
 }catch(e){set(msg,'Révocation refusée : '+(e?.message||e));}finally{finishMetierWrite();renderRCHabilitations();}
}
function renderRCAffectations(){
 const form=$('rc-affectation-form'),sel=$('rc-cible'),msg=$('rc-affectation-message'),history=$('rc-demandes');
 const selected=sel.value;sel.replaceChildren(new Option('— Choisir une affectation autorisée —',''));
 history.replaceChildren();
 if(state.rc===null||!state.rc.length){form.hidden=true;set(msg,'Espace réservé aux responsables de cellule disposant d’une synthèse autorisée.');return;}
 form.hidden=false;
 if(state.rcCibles===null||state.rcDemandes===null){set(msg,'Les demandes d’affectation sont indisponibles.');$('rc-affectation-save').disabled=true;empty(history,'Historique indisponible.');return;}
 const knownCells=new Set(state.rc.map(x=>String(x.Cellule_Code||'').trim()));
 const candidates=state.rcCibles.filter(x=>x.Eligible===true&&knownCells.has(String(x.Cellule_Code||'').trim())&&Number.isSafeInteger(Number(x.Dossier_ID))&&Number(x.Dossier_ID)>0);
 for(const x of candidates){sel.add(new Option('Cellule '+x.Cellule_Code+' · '+dossierLabel(x.Dossier_ID)+' → '+val(x.EC_Email_Cible),String(x.id)));}
 if(candidates.some(x=>String(x.id)===selected))sel.value=selected;
 const can=!!window.SIGMA_ESPACE_CONFIG?.TEST_WRITES_ENABLED&&!ui.busy&&candidates.length>0;
 $('rc-affectation-save').disabled=!can;sel.disabled=!can;$('rc-motif').disabled=!can;
 if(!candidates.length)set(msg,'Aucune combinaison autorisée. Owner doit préparer la table des cibles, après contrôle des habilitations.');else if(msg.classList.contains('error')){}else set(msg,'Choisir une proposition. Owner devra ensuite appliquer ou refuser la demande dans le module de gestion existant.');
 for(const r of [...state.rcDemandes].sort((a,b)=>Number(b.id)-Number(a.id))){
   const cible=state.rcCibles.find(x=>Number(x.id)===Number(r.Cible));
   const desc=cible?'Cellule '+cible.Cellule_Code+' · '+dossierLabel(cible.Dossier_ID)+' → '+val(cible.EC_Email_Cible):'Cible non accessible (référence #'+val(r.Cible)+')';
   const wrapper=node('div','record');const left=node('span','record-main');left.append(node('strong',null,'Demande #'+r.id+' · '+desc),node('small',null,'Motif : '+val(r.Motif)+' · Créée par '+val(r.Createur_Email,'non tracé')));const badge=node('span','request-badge '+(r.Statut==='Appliquée'?'done':r.Statut==='Refusée'?'refused':''),val(r.Statut,'En attente'));
   wrapper.append(left,badge);history.append(wrapper);
 }
 if(!state.rcDemandes.length)empty(history,'Aucune demande enregistrée.');
}
async function submitRCAffectation(event){event.preventDefault();if(ui.busy)return;
 const msg=$('rc-affectation-message');msg.classList.remove('error');
 try{
  if(!Array.isArray(state.rc)||!state.rc.length||!Array.isArray(state.rcCibles)||!Array.isArray(state.rcDemandes))throw Error('Données des responsables de cellule indisponibles.');
  if(!window.SIGMA_ESPACE_CONFIG?.TEST_WRITES_ENABLED)throw Error('Les modifications sont désactivées.');
  const id=Number($('rc-cible').value),cible=state.rcCibles.find(x=>Number(x.id)===id);
  if(!Number.isSafeInteger(id)||id<=0||!cible||cible.Eligible!==true||!state.rc.some(x=>String(x.Cellule_Code||'')===String(cible.Cellule_Code||'')))throw Error('Proposition non autorisée ou expirée.');
  const motif=UX.value($('rc-motif').value);if(motif.length<8||motif.length>500)throw Error('Motif obligatoire entre 8 et 500 caractères.');
  if(state.rcDemandes.some(r=>Number(r.Cible)===id&&r.Statut==='En attente'))throw Error('Une demande en attente existe déjà pour cette proposition.');
  const fresh=C.rows(await grist.docApi.fetchTable(RC_TABLES.cibles));if(!fresh.some(x=>Number(x.id)===id&&x.Eligible===true))throw Error('Proposition désactivée entretemps. Actualiser.');
  if(!confirm('Envoyer cette demande d’affectation ? Le dossier ne sera pas modifié automatiquement.'))return;
  ui.busy=true;$('rc-affectation-save').disabled=true;
  await grist.docApi.applyUserActions([['AddRecord',RC_TABLES.demandes,null,{Cible:id,Motif:motif,Action:'Demande',Statut:'En attente'}]]);
  $('rc-affectation-form').reset();await reload();set(msg,'Demande enregistrée. L’affectation du dossier reste à appliquer par Owner après vérification.');
 }catch(e){msg.classList.add('error');set(msg,'Demande refusée : '+(e?.message||e));}finally{const message=msg.textContent,wasError=msg.classList.contains('error');finishMetierWrite();renderRCAffectations();set(msg,message);msg.classList.toggle('error',wasError);}
}
// V2.6.5 : les ACL Grist restent la seule frontière de sécurité.
function manualGrantDay(){return new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function localDate(d){const parts=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')];return parts.join('-');}
function validEmail(e){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e||''));}
function cellLabel(c){return String(c?.Nom||c?.Code||('Cellule #'+c?.id));}
function isoToEpoch(s){if(!s)return null;if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error('Date invalide.');const date=new Date(s+'T00:00:00Z');if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==s)throw Error('Date invalide.');return Math.floor(date.getTime()/1000);}
function authorizedEcCells(){
 if(ui.techOwner)return [];
 if(!Array.isArray(state.cellules))return null;
 return state.cellules.filter(c=>c.Archivee===false&&c.Creation_Dossier_UI_ACL===true);
}
function initFirstContactChoices(){
 const facts=$('new-faits'),discrim=$('new-discriminations');
 if(facts.children.length)return;
 for(const [parent,values,name] of [[facts,MOTIFS,'motif'],[discrim,CRITERES,'critere']]){
  for(const value of values){const label=node('label','check-option');const input=document.createElement('input');input.type='checkbox';input.name=name;input.value=value;label.append(input,node('span',null,value));parent.append(label);}
 }
 facts.addEventListener('change',event=>{const x=event.target,exclusive=['Non précisé','Hors champ'];if(x.checked){for(const other of facts.querySelectorAll('input:checked'))if(other!==x&&(exclusive.includes(x.value)||exclusive.includes(other.value)))other.checked=false;}const hasDiscrimination=[...facts.querySelectorAll('input:checked')].some(x=>x.value==='Discrimination');$('new-discrimination-box').hidden=!hasDiscrimination;if(!hasDiscrimination)for(const c of discrim.querySelectorAll('input:checked'))c.checked=false;});
}
function renderNewDossier(){
 initFirstContactChoices();
 const sel=$('new-cellule'),old=sel.value;sel.replaceChildren(new Option('— Aucune cellule habilitée —',''));
 const eligible=authorizedEcCells();
 for(const c of eligible||[])sel.add(new Option(cellLabel(c),String(c.id)));
 if([...sel.options].some(o=>o.value===old))sel.value=old;
 if(eligible?.length===1)sel.value=String(eligible[0].id);
 $('new-cellule-wrap').hidden=false;
 set($('new-cellule-info'),eligible?.length===1?'Cellule attribuée automatiquement.':eligible?.length>1?'Plusieurs habilitations actives : sélectionne la cellule concernée.':'Aucune cellule habilitée disponible.');
 const enabled=quickEnabled()&&Array.isArray(eligible)&&eligible.length>0&&Array.isArray(state.dossiers)&&Array.isArray(state.faits)&&Array.isArray(state.discriminations)&&!ui.busy;
 for(const id of ['new-date','new-heure','new-canal','new-cellule','new-auteur','new-save'])$(id).disabled=!enabled;
 sel.disabled=!enabled||eligible?.length===1;syncSignalementPrecisions('new');$('new-person-add').disabled=!enabled;for(const f of $('new-person-list').querySelectorAll('.person-fields'))f.disabled=!enabled;
 if(!enabled)set($('new-message'),'Création indisponible pour votre compte. Vérifiez vos habilitations.');
}
function selectedValues(container){return [...$(container).querySelectorAll('input:checked')].map(x=>x.value);}
function firstContactActions({cell,stamp,heure,canal,auteur,precisionCanal,precisionAuteur,motifs,criteres,commentaire}){
 if(!Number.isSafeInteger(cell)||cell<1)throw Error('Cellule non autorisée.');
 if(!['Courriel','Téléphone','Présentiel','Courrier','Formulaire','Autre'].includes(canal))throw Error('Canal invalide.');
 if(!['Victime','Témoin','Autre'].includes(auteur))throw Error('Auteur du contact obligatoire.');
 if(!motifs.length||motifs.some(x=>!MOTIFS.includes(x)))throw Error('Sélectionner au moins un motif valide.');
 if(motifs.includes('Non précisé')&&motifs.length>1)throw Error('« Non précisé » doit être choisi seul.');
 if(motifs.includes('Hors champ')&&motifs.length>1)throw Error('« Hors champ » doit être choisi seul.');
 if(motifs.includes('Discrimination')&&(!criteres.length||criteres.some(x=>!CRITERES.includes(x))))throw Error('Préciser au moins un critère de discrimination.');
 if(!motifs.includes('Discrimination')&&criteres.length)throw Error('Critères de discrimination sans motif correspondant.');
 if(commentaire.length>500)throw Error('Description non nominative limitée à 500 caractères.');
 if(!Number.isSafeInteger(stamp)||stamp<=0)throw Error('Date invalide.');
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(heure))throw Error('Heure de saisine obligatoire.');
 const actions=[['AddRecord','SIGMA_V2_DOSSIERS_TEST',-1,{Cellule:cell,Date_Saisine:stamp,Heure_Saisine:heure,Canal:canal,Statut:'Nouveau',Anonyme:true,Auteur_Contact:auteur,Precision_Canal:window.SigmaMoaFormulaires.precision(canal,precisionCanal),Precision_Auteur_Contact:window.SigmaMoaFormulaires.precision(auteur,precisionAuteur)}]];
 const factIds=new Map();
 motifs.forEach((motif,index)=>{
  const factId=-(index+2);factIds.set(motif,factId);
  actions.push(['AddRecord',SIGMA_FAITS_TABLE,factId,{Dossier:-1,Categorie:motif,Commentaire_Non_Nominatif:commentaire,Numero_Dossier:index+1}]);
 });
 for(const critere of criteres)actions.push(['AddRecord',SIGMA_DISCRIMINATION_TABLE,null,{Fait:factIds.get('Discrimination'),Critere:critere}]);
 return actions;
}
async function saveNewDossier(ev){ev.preventDefault();const msg=$('new-message');if(ui.busy)return;let submitted=false,committed=false;
 try{
  if(!quickEnabled()||ui.busy||!Array.isArray(state.dossiers)||!Array.isArray(state.faits)||!Array.isArray(state.discriminations))throw Error('Tables ou droits indisponibles.');
  const cell=Number($('new-cellule').value),eligible=authorizedEcCells();
  if(!Array.isArray(eligible)||!eligible.some(c=>Number(c.id)===cell))throw Error('Cette cellule ne figure pas dans vos habilitations personnelles de responsable de cellule, d’écoutante ou d’écoutant.');
  for(const id of ['new-date','new-heure','new-canal','new-auteur'])if(!$(id).reportValidity())return;
  const actions=firstContactActions({cell,stamp:isoToEpoch($('new-date').value),heure:$('new-heure').value,canal:$('new-canal').value,auteur:$('new-auteur').value,precisionCanal:$('new-canal-precision').value,precisionAuteur:$('new-auteur-precision').value,motifs:selectedValues('new-faits'),criteres:selectedValues('new-discriminations'),commentaire:$('new-faits-commentaire').value.trim()});
  const people=collectNewPersons();
  if(!confirm('Créer un dossier et ses '+(actions.filter(a=>a[1]===SIGMA_FAITS_TABLE).length)+' motif(s) et '+people.length+' personne(s) ? L’identité du référent, responsable de cellule, écoutante ou écoutant, sera attribuée automatiquement.'))return;
  ui.busy=true;$('new-save').disabled=true;$('new-person-add').disabled=true;for(const f of $('new-person-list').querySelectorAll('.person-fields'))f.disabled=true;
  // Transaction unique Grist avec IDs temporaires négatifs : aucune création partielle si l'une des ACL refuse.
  // Ne transmettre ni EC_Email ni auteur technique : déclenchement côté Grist sous l'identité réelle.
  if(!historyReady())throw Error('Journal indisponible : création non enregistrée.');
  const initial=Object.fromEntries(initialFields.map(k=>[k,actions[0][3][k]??null]));initial.Faits=actions.filter(a=>a[1]===SIGMA_FAITS_TABLE).map(a=>a[3].Categorie);initial.Criteres=actions.filter(a=>a[1]===SIGMA_DISCRIMINATION_TABLE).map(a=>a[3].Critere);
  const batch=[...actions,historyAction(-1,'Création du signalement',{},initial),...newPersonActions(people,actions)];
  submitted=true;await grist.docApi.applyUserActions(batch);committed=true;
  $('new-dossier-form').reset();syncSignalementPrecisions('new');$('new-person-list').replaceChildren();$('new-person-block').open=false;initFirstContactChoices();$('new-discrimination-box').hidden=true;
  await reload();set(msg,'Dossier, faits et personnes enregistrés ensemble.');
 }catch(e){set(msg,committed?'Signalement enregistré. Actualisez pour afficher les nouvelles données.':submitted?('Création non confirmée. Vérifiez la liste des signalements avant toute nouvelle tentative. Détail : '+String(e?.message||e||'Erreur inconnue').replace(/[\r\n]+/g,' ').slice(0,800)):('Création refusée : '+(e?.message||e)));}
 finally{finishMetierWrite();const outcome=msg.textContent;renderNewDossier();set(msg,outcome);}
}
// V2.8.0.4 TEST — préparation uniquement : aucune ACL de lecture du dossier n'est ouverte.
function shareEmails(v){return Array.isArray(v)?v.filter(x=>typeof x==='string'&&validEmail(x)):[];}
function shareIdentity(){
 if(ui.techOwner)return '';
 if(state.identity!==undefined){try{return window.SigmaRapportGrist.actorFrom(state.identity||[]);}catch{return '';}}
 if(ui.centralAllowed){
  const emails=[...new Set((state.adminsCentraux||[]).filter(h=>h.Role==='AN'&&h.Actif===true).map(h=>h.Email).filter(validEmail))];
  return emails.length===1?emails[0]:'';
 }
 if(!Array.isArray(state.rcHabilitations)||!Array.isArray(state.habilitations))return '';
 const rc=state.rcHabilitations.filter(h=>h.Role==='RC');
 const emails=[...new Set((rc.length?rc:state.habilitations.filter(h=>h.Role==='EC')).map(h=>h.Email).filter(validEmail))];
 return emails.length===1?emails[0]:'';
}
// R12.21 : le partage explicite avec un RC est distinct de son accès automatique.
// Le marqueur d'activation provient de Grist ; en son absence, refus par défaut.
function shareCell(d){return (state.cellules||[]).find(x=>Number(x.id)===Number(d?.Cellule));}
function shareRecipientIsRC(d,email){return shareEmails(shareCell(d)?.RC_Emails_ACL).includes(email);}
function explicitManager(d,actor=shareIdentity()){return Boolean(d&&!ui.techOwner&&!ui.centralAllowed&&actor&&d.EC_Habilite_ACL===true&&d.Archivee_ACL!==true&&(d.EC_Email===actor&&d.Gestion_UI_ACL===true||shareEmails(d.Delegues_Cycle_ACL).includes(actor)));}
function shareParent(d,actor=shareIdentity(),rows=state.dossierPartages){if(d?.EC_Email===actor)return 0;if(!Array.isArray(rows)||!shareEmails(d?.Delegues_Cycle_ACL).includes(actor))return null;const p=rows.filter(r=>sameId(r.Dossier,d.id)&&r.Destinataire_Email===actor&&r.Droit==='Collaboration'&&r.Valide_ACL===true&&r.Actif===true);return p.length===1?p[0]:null;}
function shareCandidates(d){
 if(!explicitManager(d)||shareParent(d)===null)return null;
 const c=shareCell(d);
 if(!c||c.Archivee!==false||!cellActive(c))return null;
 const rc=shareEmails(c.RC_Emails_ACL),ec=shareEmails(c.EC_Emails_ACL);if(!rc.includes(shareIdentity())&&!ec.includes(shareIdentity()))return null;
 return [...new Set([...ec,...rc])].filter(e=>e!==d.EC_Email&&e!==shareIdentity()&&(!rc.includes(e)||d.Partage_RC_Anticipe_Active_ACL===true)).sort();
}
function shareRows(d){return (state.dossierPartages||[]).filter(r=>Number(r.Dossier)===Number(d.id));}
function explicitRCShare(r){const m=typeof r?.Motif_Partage_RC==='string'?r.Motif_Partage_RC.trim():'';return r?.Confirmation_Partage_RC===true&&m.length>=8&&m.length<=500;}
function shareStatus(d,r){
 if(r.Actif!==true)return 'Révoqué';
 if(r.Affectation_Courante_ACL===false)return 'Invalidé par transfert';
 if(r.Valide_ACL!==true)return 'Invalide';
 if(shareRecipientIsRC(d,r.Destinataire_Email)){
  if(d.Partage_RC_Anticipe_Active_ACL===true&&explicitRCShare(r)&&shareEmails(d.Partages_Lecture_Effective_ACL).includes(r.Destinataire_Email))return 'Partage volontaire actif';
  if(shareEmails(d.RC_Acteurs_ACL).includes(r.Destinataire_Email))return 'Accès automatique du responsable de cellule (indépendant)';
  return 'Partage ancien ou non confirmé — révoquer puis recréer';
 }
 return shareEmails(d.Partages_Lecture_Effective_ACL).includes(r.Destinataire_Email)?'Accessible':'En attente des conditions';
}
function syncShareRCFields(d){
 const sel=$('dossier-share-email'),box=$('dossier-share-rc-confirmation'),motif=$('dossier-share-rc-motif'),consent=$('dossier-share-rc-consent');
 if(!box||!motif||!consent)return;
 const needed=!!d&&d.Partage_RC_Anticipe_Active_ACL===true&&shareRecipientIsRC(d,sel.value);
 box.hidden=!needed;motif.disabled=!needed||ui.busy;consent.disabled=!needed||ui.busy;motif.required=needed;consent.required=needed;
 if(!needed){motif.value='';consent.checked=false;}
}
function sharePayload(d,email,droit,date,motif,confirmed){
 if(!shareCandidates(d)?.includes(email)||!['Consultation','Collaboration'].includes(droit))throw Error('Destinataire ou droit non autorisé.');
 const parent=shareParent(d);if(parent===null)throw Error('Partage parent indisponible.');
 if(date||parent&&parent.Date_Expiration)throw Error('Le partage doit être manuel, sans date de fin.');
 const payload={Dossier:Number(d.id),Destinataire_Email:email,Droit:droit,Actif:true,Mode_Manuel_ACL:true,Date_Expiration:null,Partage_Parent_Id:parent?parent.id:0};
 if(d.Generation_Affectation!==undefined){if(!Number.isSafeInteger(d.Generation_Affectation)||d.Generation_Affectation<0)throw Error('Génération d’affectation indisponible.');payload.Generation_Affectation_Initiale=d.Generation_Affectation;}
 if(shareRecipientIsRC(d,email)){
  const reason=String(motif||'').trim();if(d.Partage_RC_Anticipe_Active_ACL!==true||confirmed!==true||reason.length<8||reason.length>500)throw Error('Confirmation et motif de 8 à 500 caractères obligatoires pour partager avec un responsable de cellule.');
  payload.Confirmation_Partage_RC=true;payload.Motif_Partage_RC=reason;
 }
 return payload;
}
function renderDossierExperts(d){
 const root=$('dossier-experts-root'),section=$('dossier-experts-section');
 const allowed=canOpenDossierExperts(d),writable=explicitManager(d);
 section.hidden=!allowed;$('dossier-professional-shares').hidden=!writable;
 $('dossier-privacy-section').hidden=!writable&&!window.SigmaDossierCloture?.authorized(d,shareIdentity());
 window.SigmaDossierExperts?.clear(root);
 if(!allowed)return;
 window.SigmaDossierExperts?.prepare(root,{
  api:grist.docApi,id:d.id,cell:d.Cellule,actor:shareIdentity(),
  active:()=>ui.tab==='dossiers'&&ui.detailTab==='partages'&&sameId(selectedDossier()?.id,d.id)&&shareIdentity()===root._expertActor&&canOpenDossierExperts(selectedDossier()),
  canWrite:()=>quickEnabled()&&!ui.busy,setBusy:quickBusy,openOpinions:()=>showDossier(d.id,'avis-experts'),
 });
}
function renderDossierPartages(d){
 const sel=$('dossier-share-email'),list=$('dossier-share-list'),old=sel.value;
 const candidates=shareCandidates(d),rows=shareRows(d),enabled=quickEnabled()&&!ui.busy&&candidates!==null&&Array.isArray(state.dossierPartages);
 sel.replaceChildren(new Option('— Choisir un destinataire —',''));list.replaceChildren();
 for(const email of candidates||[])if(!rows.some(r=>r.Candidat_Valide_ACL===true&&r.Destinataire_Email===email))sel.add(new Option(email+(shareRecipientIsRC(d,email)?' · Responsable de cellule':' · Écoutante, écoutant'),email));
 if([...sel.options].some(o=>o.value===old))sel.value=old;
 sel.onchange=()=>{if($('dossier-share-rc-motif'))$('dossier-share-rc-motif').value='';if($('dossier-share-rc-consent'))$('dossier-share-rc-consent').checked=false;syncShareRCFields(d);};syncShareRCFields(d);
 $('dossier-share-fields').disabled=!enabled;$('dossier-share-save').disabled=!enabled||sel.options.length<2;
 if(!enabled){empty(list,'Gestion indisponible : référent ou collaborateur explicitement habilité et table des partages requis.');return;}
 if(!rows.length)empty(list,'Aucun partage préparé.');
 for(const r of C.sorted(rows)){
  const el=item(r.Destinataire_Email,(r.Droit==='Collaboration'?'Collaboration':'Consultation')+' · '+(r.Date_Expiration?'Ancienne échéance (historique) : '+C.formatDate(r.Date_Expiration):'Sans échéance')+' · '+creationTrace(r,'Auteur_Email')+' · révocation : '+C.formatDate(r.Date_Revocation)+(r.Auteur_Revocation_Email?' · par '+r.Auteur_Revocation_Email:'')+(r.Partage_Parent_Id?' · délégation #'+r.Partage_Parent_Id:'')+(explicitRCShare(r)?' · motif du partage RC : '+r.Motif_Partage_RC:''),shareStatus(d,r));
  if(r.Actif===true&&r.Affectation_Courante_ACL!==false){const btn=node('button','btn btn-light','Révoquer');btn.type='button';btn.addEventListener('click',()=>revokeDossierPartage(d,r));el.append(btn);}list.append(el);
 }
}
async function saveDossierPartage(ev){ev.preventDefault();if(ui.busy)return;
 const d=(state.dossiers||[]).find(x=>Number(x.id)===Number(ui.selected)),email=$('dossier-share-email').value,droit=$('dossier-share-right').value,msg=$('dossier-share-message');
 if(!quickEnabled()||!shareCandidates(d)?.includes(email)||!Array.isArray(state.dossierPartages))return;
 let started=false;
 try{const date=null;
 const payload=sharePayload(d,email,droit,date,$('dossier-share-rc-motif')?.value,$('dossier-share-rc-consent')?.checked);
 if(payload.Confirmation_Partage_RC&&!confirm('Confirmer le partage volontaire du dossier avec '+email+' ? Cet accès confidentiel est indépendant de la levée de l’anonymat.'))return;
 ui.busy=true;started=true;renderDossierPartages(d);
 const fresh=C.rows(await grist.docApi.fetchTable(DOSSIER_PARTAGES_TABLE));
 if(fresh.some(r=>Number(r.Dossier)===Number(d.id)&&r.Destinataire_Email===email&&r.Candidat_Valide_ACL===true))throw Error('Partage actif déjà présent. Révoquez l’ancien partage avant d’en créer un nouveau.');
 const [ds,cs]=await Promise.all([grist.docApi.fetchTable('SIGMA_V2_DOSSIERS_TEST'),grist.docApi.fetchTable('SIGMA_CELLULES')]);
 const fd=C.rows(ds).find(x=>sameId(x.id,d.id)),fc=C.rows(cs).find(x=>sameId(x.id,d.Cellule));
 if(!fd||!fc||fd.Generation_Affectation!==d.Generation_Affectation||fd.Preuve_Transfert_Id!==d.Preuve_Transfert_Id||!explicitManager(fd)||fd.EC_Habilite_ACL!==true||!sameId(fd.Cellule,d.Cellule)||fc.Archivee!==false)throw Error('Référent ou cellule modifié. Actualisez.');
 const parent=shareParent(fd,shareIdentity(),fresh);if(parent===null||(parent?parent.id:0)!==payload.Partage_Parent_Id||(parent&&parent.Date_Expiration))throw Error('Partage parent modifié. Actualisez.');
 const rc=shareEmails(fc.RC_Emails_ACL),ec=shareEmails(fc.EC_Emails_ACL);
 if(!rc.includes(email)&&!ec.includes(email))throw Error('Destinataire non habilité. Actualisez.');
 if(rc.includes(email)!==!!payload.Confirmation_Partage_RC||(rc.includes(email)&&fd.Partage_RC_Anticipe_Active_ACL!==true))throw Error('Conditions de partage avec le responsable de cellule modifiées. Actualisez.');
 await grist.docApi.applyUserActions([['AddRecord',DOSSIER_PARTAGES_TABLE,null,payload]]);
 closeEditor('dossier-share-form');await reload();set(msg,'Partage enregistré. Vérifiez son état effectif dans la liste.');
 }catch(e){set(msg,'Création refusée ou non confirmée : '+(e?.message||e));}finally{if(started){finishMetierWrite();const current=(state.dossiers||[]).find(x=>Number(x.id)===Number(ui.selected));if(current)renderDossierPartages(current);syncEditors();}}
}
async function revokeDossierPartage(d,r){if(ui.busy||!quickEnabled()||shareCandidates(d)===null||r.Actif!==true||Number(ui.selected)!==Number(d.id))return;
 if(!confirm('Révoquer le partage de '+r.Destinataire_Email+' ? Les partages délégués qui en dépendent seront également invalidés.'))return;
 const msg=$('dossier-share-message');try{ui.busy=true;renderDossierPartages(d);
 await grist.docApi.applyUserActions([['UpdateRecord',DOSSIER_PARTAGES_TABLE,Number(r.id),{Actif:false,Date_Revocation:Math.floor(Date.now()/1000),Auteur_Revocation_Email:shareIdentity()}]]);
 await reload();set(msg,'Partage révoqué.');
 }catch(e){set(msg,'Révocation refusée : '+(e?.message||e));}finally{finishMetierWrite();const current=(state.dossiers||[]).find(x=>Number(x.id)===Number(ui.selected));if(current)renderDossierPartages(current);syncEditors();}
}
// R12.22B : aucune application métier par Owner. La preuve Grist fait autorité.
function eligibleTransferEmails(d,cells=state.cellules){return (window.SigmaTransfertAutonome?.candidates(d,cells||[])||[]).filter(e=>e!==shareIdentity());}
function transferOpenDossier(d){return Boolean(d&&['Nouveau','En cours'].includes(d.Statut)&&!d.Date_Cloture&&d.Rapport_Signe_Declarant===false&&d.Levee_Anonymat_Confirmee_ACL===false);}
function transferActorAllowed(d){return explicitManager(d);}
function transferAvailable(d){return Boolean(quickEnabled()&&transferActorAllowed(d)&&window.SigmaTransfertAutonome?.allowed(d,shareIdentity())&&Array.isArray(state.transferProofs)&&eligibleTransferEmails(d).length);}
function transferRoleLabel(d,email){const c=(state.cellules||[]).find(x=>sameId(x.id,d?.Cellule));return [shareEmails(c?.RC_Emails_ACL).includes(email)?'RC':'',shareEmails(c?.EC_Emails_ACL).includes(email)?'EC':''].filter(Boolean).join(' / ');}
function renderTransfer(d){
 if(!d)return;
 const av=$('suivi-avancement');av.replaceChildren(pill('Avancement',dossierStageLabel(dossierProgress(d))),pill('Statut administratif',d.Statut),pill('Création',traceDate(d.Date_Creation)),pill('Saisine',C.formatDate(d.Date_Saisine)),pill('Clôture',d.Date_Cloture?C.formatDate(d.Date_Cloture):'Non clôturé'),pill('Levée confirmée',d.Levee_Anonymat_Confirmee_ACL===true?'Oui':d.Levee_Anonymat_Confirmee_ACL===false?'Non':'Indisponible'),pill('Rapport final validé',d.Rapport_Final_Valide_ACL===true?'Oui':d.Rapport_Final_Valide_ACL===false?'Non':'Indisponible'));
 for(const [label,rows] of [['Entretiens',state.entretiens],['Rendez-vous',state.rdv],['Versions de rapports',state.rapports]])av.append(pill(label,Array.isArray(rows)?String(rows.filter(r=>sameId(r.Dossier,d.id)).length):'Indisponible'));
 const rcInfo=$('rc-access-explanation');if(rcInfo)set(rcInfo,(d.RC_Eligible_ACL===true?'Accès automatique du responsable de cellule : levée de l’anonymat confirmée.':'Accès automatique du responsable de cellule : la levée de l’anonymat doit être confirmée.')+(d.Partage_RC_Anticipe_Active_ACL===true?' Le référent peut aussi accorder un partage volontaire, indépendamment de ces conditions.':' Le partage volontaire anticipé avec un responsable de cellule est désactivé dans ce document.'));
 const ref=$('suivi-referent');ref.replaceChildren(pill('Référent actuel',d.EC_Email||'Non affecté'));
 const box=$('transfer-section'),sel=$('transfer-cible');box.hidden=!transferActorAllowed(d);if(box.hidden)return;
 const prev=sel.value,candidates=eligibleTransferEmails(d);sel.replaceChildren(new Option('— Choisir une personne habilitée (responsable de cellule, écoutante ou écoutant) —',''));for(const email of candidates)sel.add(new Option(email+' — '+transferRoleLabel(d,email),email));if(candidates.includes(prev))sel.value=prev;
 const enabled=transferAvailable(d)&&!ui.busy;$('transfer-save').disabled=!enabled;$('open-transfer-form').disabled=!enabled;$('open-transfer-form').textContent='Transférer le dossier';
 set($('transfer-message'),d.Transfert_Autonome_Actif_ACL!==true?'Transfert autonome désactivé dans ce document.':!Array.isArray(state.transferProofs)?'Preuves de transfert indisponibles.':!transferOpenDossier(d)?'Transfert non proposé pour un dossier clôturé, un rapport signé ou une levée de l’anonymat confirmée.':!candidates.length?'Aucun autre responsable de cellule, écoutante ou écoutant actif et habilité dans cette cellule.':!enabled&&!ui.busy?'Affectation non vérifiable. Actualisez.':'Le transfert change immédiatement le référent et invalide les anciens partages.');
 const req=$('transfer-requests');req.replaceChildren();
 if(Array.isArray(state.transferRequests)){const rows=state.transferRequests.filter(r=>sameId(r.Dossier,d.id));if(!rows.length)empty(req,'Aucune demande historique.');for(const r of rows)req.append(item('Ancienne demande #'+r.id+' · '+val(r.Nouvel_EC),val(r.Motif)+' · '+traceDate(r.Date_Demande),r.Statut==='En attente'?'Historique — non applicable ; refaire le transfert':val(r.Statut)));}
 const hist=$('transfer-history');hist.replaceChildren();const history=window.SigmaTransfertAutonome?.classifyHistory(d,state.transferProofs);
 if(!history)empty(hist,'Historique des preuves indisponible ou incohérent. Actualisez.');else{
  const {applied,unlinked}=history;
  if(!applied.length)empty(hist,'Aucun transfert autonome appliqué.');
  for(const r of applied)hist.append(item(val(r.Ancien_EC)+' → '+val(r.Nouvel_EC),traceDate(r.Date_Demande)+' · '+val(r.Motif)+' · Auteur : '+val(r.Auteur_Email,'non tracé'),'Appliqué · Affectation '+(r.Generation_Precedente+1)));
  if(unlinked.length){const group=document.createElement('details');const summary=node('summary',null,'Preuves non rattachées à l’affectation lue ('+unlinked.length+')');group.append(summary,node('p','hint','Ces préparations ne prouvent pas un transfert appliqué. Une opération peut être en cours ou avoir échoué. Actualisez pour vérifier. Ne pas les compter comme des transferts.'));for(const r of unlinked)group.append(item(val(r.Ancien_EC)+' → '+val(r.Nouvel_EC),traceDate(r.Date_Demande)+' · '+val(r.Motif)+' · Auteur : '+val(r.Auteur_Email,'non tracé'),'Non rattachée'));hist.append(group);}
 }
}
async function saveTransfer(ev){ev.preventDefault();if(ui.busy)return;const d=selectedDossier(),target=$('transfer-cible').value,motif=UX.value($('transfer-motif').value);let attempted=false,ok=false;
 try{if(!transferAvailable(d)||!eligibleTransferEmails(d).includes(target))throw Error('Transfert indisponible ou cible non habilitée.');if(motif.length<8||motif.length>500)throw Error('Motif : 8 à 500 caractères.');if(!confirm('Transférer immédiatement le dossier à '+target+' ? Vous perdrez les droits liés à votre affectation. Les anciens partages et préparations seront invalidés.'))return;
 ui.busy=true;attempted=true;await window.SigmaTransfertAutonome.apply(grist.docApi,d,shareIdentity(),target,motif);ok=true;
 }catch(e){if(!attempted)set($('transfer-message'),'Action refusée : '+e.message);else status('Transfert refusé ou non confirmé. Vérifiez l’affectation après actualisation. '+e.message,true);}
 finally{if(attempted){try{closeEditor('transfer-form');clearDrafts();resetRdv();closeDocument();ui.selected=null;$('dossier-detail').hidden=true;for(const id of ['dossier-title','dossier-meta','dossier-meta-complement','dossier-cloture','dossier-corrections','dossier-faits','dossier-entretiens','dossier-cr','dossier-rapports','dossier-rdv-list','dossier-rdv-history','suivi-avancement','dossier-signatures','suivi-referent','transfer-requests','transfer-history','dossier-share-list','cr-list','entretien-list','rapports-list','task-list','home-task-groups'])$(id)?.replaceChildren();$('transfer-cible').replaceChildren();$('dossier-share-email').replaceChildren();for(const k of ['dossiers','entretiens','cr','rapports','dossierPartages','transferProofs','transferRequests','crPublications','crDecisions','crPreps','crRevocations','crRenewals','crPersons','rdv','rdvHist','faits','discriminations','corrections'])state[k]=null;await reload();if(ok)status('Transfert confirmé par Grist. Actualisez si nécessaire pour vérifier les droits.');else status('Transfert refusé ou non confirmé. Contrôlez le référent avant toute nouvelle tentative.',true);}finally{finishMetierWrite();syncEditors();}}}
}
function appointmentAllowed(r){return Array.isArray(state.dossiers)&&state.dossiers.some(d=>Number(d.id)===Number(r.Dossier));}
function rdvDate(t){return Number.isFinite(Number(t))&&Number(t)>0?new Date(Number(t)*1000):null;}
function formatRdv(t){const d=rdvDate(t);return d?d.toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Paris'}):'Date invalide';}
function sortRdv(list){return [...list].sort((a,b)=>Number(a.Debut)-Number(b.Debut));}
function rdvContext(){return ui.tab==='dossiers' ? selectedDossier():null;}
function placeRdvForm(){const panel=$('rdv-editor-panel'),target=ui.tab==='dossiers'?$('dossier-rdv-editor'):$('agenda-rdv-editor');if(panel.parentElement!==target){resetRdv();target.append(panel);}}
function rdvCanFinish(r){return Boolean(r&&['Prévu','Confirmé','Reporté'].includes(r.Statut)&&quickEnabled()&&!ui.busy&&Array.isArray(state.rdvHist)&&appointmentAllowed(r)&&activityWritable(dossierById(r.Dossier)));}
function rdvFinishButton(r){const b=node('button','btn btn-light','Marquer comme terminé');b.type='button';b.dataset.rdvFinish=String(r.id);b.setAttribute('aria-label','Marquer le rendez-vous '+childLabel(r,'#'+r.id)+' comme terminé');b.addEventListener('click',()=>finishRdv(r));return b;}
async function finishRdv(old){if(!rdvCanFinish(old))return;if(hasDraft()||openedEditors.size||ui.editRdv){status('Enregistrez ou fermez le rendez-vous en cours de modification.',true);return;}if(!confirm('Marquer ce rendez-vous comme terminé ?'))return;ui.busy=true;try{const [rs,ds]=await Promise.all([grist.docApi.fetchTable(METIER_TABLES.rdv),grist.docApi.fetchTable(C.TABLES.dossiers)]);const fresh=C.rows(rs).find(r=>sameId(r.id,old.id)),d=C.rows(ds).find(d=>sameId(d.id,old.Dossier));if(!fresh||!activityWritable(d)||['Debut','Fin','Statut','Modalite','Dossier','Lieu','Note_Non_Nominative'].some(k=>String(fresh[k])!==String(old[k])))throw Error('Rendez-vous ou autorisation modifiés. Actualisez.');await grist.docApi.applyUserActions([['UpdateRecord',METIER_TABLES.rdv,old.id,{Statut:'Terminé'}],['AddRecord',METIER_TABLES.rdvHist,null,{RDV:old.id,Action:'Modification',Ancien_Debut:Number(old.Debut),Ancien_Fin:Number(old.Fin),Ancien_Statut:String(old.Statut),Nouveau_Debut:Number(old.Debut),Nouveau_Fin:Number(old.Fin),Nouveau_Statut:'Terminé'}]]);await reload();status('Rendez-vous terminé.');}catch(e){status('Modification non confirmée : '+String(e?.message||e),true);}finally{finishMetierWrite();if(ui.tab==='agenda')renderAgenda();else if(ui.tab==='dossiers'&&selectedDossier())renderDossierRdv(selectedDossier());}}
function renderDossierRdv(d){placeRdvForm();const root=$('dossier-rdv-list');root.replaceChildren();const hist=$('dossier-rdv-history');hist.replaceChildren();const writable=activityWritable(d);$('dossier-rdv-editor').hidden=!writable;$('rdv-new-from-dossier').hidden=!writable;
 if(!Array.isArray(state.rdv)){empty(root,'Rendez-vous indisponibles.');return;}
 const rows=sortRdv(state.rdv.filter(r=>Number(r.Dossier)===Number(d.id)));if(!rows.length)empty(root,'Aucun rendez-vous.');
 for(const r of rows){root.append(item(childLabel(r,'RDV #'+r.id)+' · '+formatRdv(r.Debut)+' – '+formatRdv(r.Fin),[r.Modalite,r.Lieu,r.Note_Non_Nominative,rdvTrace(r)].filter(Boolean).join(' · '),val(r.Statut),writable?()=>editRdv(r.id,true):undefined));if(rdvCanFinish(r))root.append(rdvFinishButton(r));if(linkedRdvEligible(r,d,state.entretiens)){const b=node('button','btn btn-primary','Enregistrer l’entretien avec compte rendu');b.type='button';b.addEventListener('click',()=>startLinkedEntretien(r.id,true));const alone=node('button','btn btn-light','Enregistrer l’entretien seul');alone.type='button';alone.addEventListener('click',()=>startLinkedEntretien(r.id,false));const actions=node('div','rdv-entretien-actions');actions.append(b,alone);root.append(actions);}else if(Array.isArray(state.entretiens)&&state.entretiens.some(e=>sameId(e.Rendez_Vous,r.id))){root.append(node('p','hint','Entretien associé : '+state.entretiens.filter(e=>sameId(e.Rendez_Vous,r.id)).map(e=>childLabel(e,'Entretien #'+e.id)).join(', ')));}for(const x of (state.rdvHist||[]).filter(x=>Number(x.RDV)===Number(r.id)))hist.append(item(childLabel(r,'RDV #'+r.id)+' · '+val(x.Action),val(x.Ancien_Statut)+' → '+val(x.Nouveau_Statut)+' · '+formatRdv(x.Nouveau_Debut)+' · Auteur : '+traceEmail(x.Auteur_Email)+' · '+traceDate(x.Date_Action)));}
 if(!hist.children.length)empty(hist,Array.isArray(state.rdvHist)?'Aucun historique accessible.':'Historique indisponible.');
 if(!writable){resetRdv();}if(writable){if(ui.editRdv&&!rows.some(r=>Number(r.id)===Number(ui.editRdv)))resetRdv();renderAgenda();}
}
function resetRdv(){openedEditors.delete('rdv-form');dirtyEditors.delete('rdv-form');ui.editRdv=null;$('rdv-form').reset();set($('rdv-message'),'');set($('rdv-form-title'),'Nouveau rendez-vous');$('rdv-save').textContent='Enregistrer le rendez-vous';}
function editRdv(id,inDossier=false){const r=(state.rdv||[]).find(x=>Number(x.id)===Number(id));if(!r||!appointmentAllowed(r)||!activityWritable(dossierById(r.Dossier)))return;
 if(!inDossier&&ui.tab!=='agenda'){if(openedEditors.size&&!abandonEditors())return;nav('agenda');}else if(dirtyEditors.has('rdv-form')&&!confirm('Abandonner le rendez-vous non enregistré ?'))return;resetRdv();ui.editRdv=id;$('rdv-dossier').value=String(r.Dossier);$('rdv-dossier').disabled=true;
 for(const [id,k] of [['rdv-modalite','Modalite'],['rdv-statut','Statut'],['rdv-lieu','Lieu'],['rdv-note','Note_Non_Nominative']])$(id).value=String(r[k]||'');
 const paris=(ts)=>{const d=rdvDate(ts);if(!d)return '';const x=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d);return x.replace(' ','T');};
 $('rdv-debut').value=paris(r.Debut);$('rdv-fin').value=paris(r.Fin);
 set($('rdv-form-title'),'Modifier le rendez-vous #'+id);$('rdv-save').textContent='Enregistrer la modification';updateRdvSaveControl();openEditor('rdv-form',false);$('rdv-form').scrollIntoView?.({block:'start',behavior:'smooth'});
}
function parisStamp(s){if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s))throw Error('Date/heure invalide.');
 const [year,month,day,hour,min]=s.match(/\d+/g).map(Number);
 const naive=Date.UTC(year,month-1,day,hour,min);if(!Number.isFinite(naive))throw Error('Date invalide.');
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const candidates=[1,2].map(offset=>naive-offset*3600000).filter(timestamp=>fmt.format(new Date(timestamp)).replace(' ','T')===s);
 if(candidates.length!==1)throw Error(candidates.length?'Heure ambiguë au passage à l’heure d’hiver. Choisir une autre heure.':'Heure inexistante ou date invalide à Paris.');
 return Math.floor(candidates[0]/1000);
}
function fmtParisDate(ts){const d=new Date(ts);return new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',dateStyle:'short'}).format(d);}
function dateBounds(date,mode){let [y,m,d]=date.split('-').map(Number);let first=new Date(Date.UTC(y,m-1,d));if(Number.isNaN(first.getTime()))return null;
 if(mode==='semaine')first.setUTCDate(first.getUTCDate()-(first.getUTCDay()+6)%7);
 if(mode==='mois')first.setUTCDate(1);
 const last=new Date(first);if(mode==='jour')last.setUTCDate(last.getUTCDate()+1);else if(mode==='semaine')last.setUTCDate(last.getUTCDate()+7);else last.setUTCMonth(last.getUTCMonth()+1);
 const key=x=>x.toISOString().slice(0,10);
 return {begin:parisStamp(key(first)+'T00:00'),end:parisStamp(key(last)+'T00:00'),first:last&&first,last};
}

function updateRdvSaveControl(){const ds=$('rdv-dossier');$('rdv-save').disabled=!quickEnabled()||!Array.isArray(state.rdv)||!Array.isArray(state.rdvHist)||!Array.isArray(state.dossiers)||ui.busy||!activityWritable(dossierById(ds.value));}
function renderAgenda(){if(ui.tab==='agenda')placeRdvForm();$('rdv-editor-panel').hidden=!quickEnabled()||!(state.dossiers||[]).some(d=>activityWritable(d)&&(!rdvContext()||Number(d.id)===Number(rdvContext().id)));const root=$('agenda-list');root.replaceChildren();const ds=$('rdv-dossier'),prev=ds.value;ds.replaceChildren(new Option('— Choisir un dossier accessible —',''));
 for(const d of (state.dossiers||[]).filter(d=>activityWritable(d)&&(!rdvContext()||Number(d.id)===Number(rdvContext().id))))ds.add(new Option(dossierLabel(d.id)+' · '+val(d.Statut),String(d.id)));
 if([...ds.options].some(o=>o.value===prev))ds.value=prev;
 if(ui.editRdv){const r=(state.rdv||[]).find(x=>Number(x.id)===Number(ui.editRdv));if(r)ds.value=String(r.Dossier);}
 if(rdvContext()&&activityWritable(rdvContext()))ds.value=String(rdvContext().id);ds.disabled=!!rdvContext()||!!ui.editRdv||!quickEnabled();updateRdvSaveControl();syncEditors();
 if(state.rdv===null){empty(root,'Les rendez-vous sont indisponibles.');return;}
 const date=$('agenda-date').value||localDate(new Date()),mode=$('agenda-mode').value;
 let range;try{range=dateBounds(date,mode);}catch(e){set($('agenda-period'),'Date invalide : '+e.message);return;}if(!range)return;
 const rows=sortRdv(state.rdv.filter(r=>appointmentAllowed(r)&&Number(r.Debut)<range.end&&Number(r.Fin)>=range.begin));
 set($('agenda-period'),fmtParisDate(range.begin)+' — '+fmtParisDate((range.end-1)*1000)+' · '+rows.length+' rendez-vous');
 if(!rows.length)empty(root,'Aucun rendez-vous accessible sur cette période.');
 for(const r of rows){root.append(item(childLabel(r,'RDV #'+r.id)+' · '+formatRdv(r.Debut)+' → '+new Date(Number(r.Fin)*1000).toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'}),dossierLabel(r.Dossier)+' · '+(ownDossier(dossierById(r.Dossier))?'Personnel':collaborateDossier(dossierById(r.Dossier))?'Collaboration':'Consultation')+' · '+val(r.Modalite)+' · '+val(r.Lieu,'Lieu non précisé')+' · '+rdvTrace(r),val(r.Statut,'Prévu'),activityWritable(dossierById(r.Dossier))?()=>editRdv(r.id):()=>showDossier(r.Dossier,'rdv')));if(rdvCanFinish(r))root.append(rdvFinishButton(r));}
}
function shiftAgenda(delta){const d=new Date(($('agenda-date').value||localDate(new Date()))+'T12:00:00');const mode=$('agenda-mode').value;if(mode==='jour')d.setDate(d.getDate()+delta);else if(mode==='semaine')d.setDate(d.getDate()+7*delta);else d.setMonth(d.getMonth()+delta);$('agenda-date').value=localDate(d);renderAgenda();}
async function saveRdv(ev){ev.preventDefault();if(ui.busy)return;const msg=$('rdv-message');
 try{if(!quickEnabled()||ui.busy||!Array.isArray(state.rdv)||!Array.isArray(state.rdvHist))throw Error('Rendez-vous/historique non accessibles.');
 const dossier=Number($('rdv-dossier').value);if(!Number.isSafeInteger(dossier)||!activityWritable(dossierById(dossier)))throw Error('Dossier non accessible.');
 const start=parisStamp($('rdv-debut').value),end=parisStamp($('rdv-fin').value);
 if(end<=start||end-start>12*3600)throw Error('Fin après début et durée maximale de 12 heures.');
 const modalite=$('rdv-modalite').value,statut=$('rdv-statut').value,validModes=['Présentiel','Téléphone','Visioconférence','Autre'],validStats=['Prévu','Confirmé','Reporté','Annulé','Terminé'];
 if(!validModes.includes(modalite)||!validStats.includes(statut))throw Error('Modalité ou statut invalide.');
 const lieu=$('rdv-lieu').value.trim(),note=$('rdv-note').value.trim();if(lieu.length>120||note.length>500)throw Error('Champ trop long.');
 const record={Dossier:dossier,Debut:start,Fin:end,Modalite:modalite,Statut:statut,Lieu:lieu,Note_Non_Nominative:note};
 const old=ui.editRdv?(state.rdv||[]).find(x=>Number(x.id)===Number(ui.editRdv)):null;
 if(ui.editRdv&&!old)throw Error('Rendez-vous modifié ou inaccessible.');
 if(old&&Number(old.Dossier)!==dossier)throw Error('Changement de dossier interdit.');
 ui.busy=true;$('rdv-save').disabled=true;
 if(old){const fresh=C.rows(await grist.docApi.fetchTable(METIER_TABLES.rdv)).find(r=>Number(r.id)===Number(old.id));
  if(!fresh||['Debut','Fin','Statut','Modalite','Dossier','Lieu','Note_Non_Nominative'].some(k=>String(fresh[k])!==String(old[k])))throw Error('Rendez-vous modifié entretemps : actualiser.');}
 if(!confirm(old?'Enregistrer le changement de rendez-vous et son historique ?':'Créer ce rendez-vous ?'))return;
 const {Dossier:unchangedDossier,...changes}=record;
 const actions=old?[['UpdateRecord',METIER_TABLES.rdv,old.id,changes],['AddRecord',METIER_TABLES.rdvHist,null,{RDV:old.id,Action:'Modification',Ancien_Debut:Number(old.Debut),Ancien_Fin:Number(old.Fin),Ancien_Statut:String(old.Statut||''),Nouveau_Debut:start,Nouveau_Fin:end,Nouveau_Statut:statut}]]:[['AddRecord',METIER_TABLES.rdv,null,record]];
 await grist.docApi.applyUserActions(actions);resetRdv();await reload();set(msg,'Rendez-vous enregistré par Grist.');status('Rendez-vous enregistré par Grist.');
 }catch(e){set(msg,'Rendez-vous refusé : '+(e?.message||e));}finally{finishMetierWrite();renderAgenda();if(ui.tab==='dossiers'&&selectedDossier())renderDossierRdv(selectedDossier());}
}

// V2.8.0.5.4 — Composition : ACL Grist distinctes des habilitations d’accès.
const MEMBER_TABLE='SIGMA_MEMBRES_CELLULE', MEMBER_HISTORY='SIGMA_V2_MEMBRES_HISTORIQUE_TEST';
const MOA=window.SigmaMoaFormulaires;
const memberFields=[
 ['Nom','Nom','text',true],['Prenom','Prénom','text',true],['Genre','Genre','select',false,['Femme','Homme','Non binaire','Non renseigné']],
 ['Fonction','Fonction','select',true,MOA.FONCTIONS],['Precision_Fonction','Préciser la fonction','text',false],['Role','Rôle dans la cellule','select',true,MOA.ROLES],['Precision_Role','Préciser le rôle','text',false],['Statut_Professionnel','Statut professionnel','text',false],['Email_Professionnel','Courriel professionnel','email',false],['Telephone_Professionnel','Téléphone professionnel','tel',false],
 ['Date_Entree','Date d’entrée','date',true],['Date_Sortie','Date de sortie (facultatif)','date',false],['Modalite_Exercice','Modalité d’exercice','select',false,MOA.MODALITES],['Precision_Modalite_Exercice','Préciser la modalité d’exercice','text',false],['Quotite','Temps consacré en ETP (estimation si adjonction de service)','number',false],['Unite_Quotite','Unité','select',false,['ETP','Heures/semaine','Jours/an','Autre']],['Periode_Quotite','Période de référence','text',false],['Formation_Recue','Formation reçue','checkbox',false],['Date_Formation_Prealable','Date de formation préalable','date',false],['Date_Derniere_Formation','Date de dernière formation continue','date',false],['Formations_Details','Formations suivies / précisions','textarea',false],['Besoins_Formation','Identifier les besoins de formation','textarea',false]
];
// R12.11 — Période de quotité conservée dans Grist et le journal, masquée dans la fiche.
const memberEditableFields=memberFields.filter(([key])=>!['Periode_Quotite','Statut_Professionnel','Unite_Quotite'].includes(key));
const MEMBER_PRECISIONS={Precision_Fonction:'Fonction',Precision_Role:'Role',Precision_Modalite_Exercice:'Modalite_Exercice'};
function syncMemberPrecisions(root){for(const [p,k] of Object.entries(MEMBER_PRECISIONS)){const el=root.querySelector('[name="'+p+'"]'),choice=root.querySelector('[name="'+k+'"]');if(el&&choice){const show=choice.value===MOA.OTHER;el.parentElement.hidden=!show;el.disabled=!show;el.required=show;}}}
// R12.10 — Détails conditionnels de la formation, sans suppression des données existantes.
const memberTrainingFields=['Date_Formation_Prealable','Date_Derniere_Formation','Formations_Details'];
function syncMemberTraining(root){const received=root.querySelector('[name="Formation_Recue"]')?.checked===true;for(const key of memberTrainingFields){const el=root.querySelector('[name="'+key+'"]');if(el){el.parentElement.hidden=!received;el.disabled=!received;}}}
let compositionEdit=null;
function compositionCells(){return (state.cellules||[]).filter(c=>c.Archivee===false&&(ui.techOwner||c.Composition_Lecture_UI_ACL===true));}
function compositionCanWrite(c){return Boolean(c&&c.Archivee===false&&!ui.techOwner&&c.Composition_RC_UI_ACL===true&&quickEnabled()&&Array.isArray(state.membres)&&Array.isArray(state.membresHist));}
function refreshCompositionNavigation(){if(ui.tab==='composition'){closeComposition();nav('accueil');}}
function memberName(r){return [r.Prenom,r.Nom].filter(Boolean).join(' ')||r.Nom_Fonction||'Fiche à compléter';}
function memberStatus(r,today){if(!r.Nom||!r.Prenom||!r.Date_Entree)return 'À compléter';if(Number(r.Date_Entree)>today)return 'À venir';if(r.Date_Sortie&&Number(r.Date_Sortie)<today)return 'Ancien membre';return 'Actif';}
function memberSnapshot(r){return r?Object.fromEntries(['Cellule','Nom_Fonction',...memberFields.map(f=>f[0])].map(k=>[k,r[k]??null])):{};}
function memberFingerprint(r){return JSON.stringify(memberSnapshot(r));}
function memberDateInput(v){if(!v)return '';const d=new Date(Number(v)*1000);return Number.isFinite(d.valueOf())?d.toISOString().slice(0,10):'';}
function memberPayload(cell,values,previousTraining={},previous={}){const data={Cellule:Number(cell)};if(!Number.isSafeInteger(data.Cellule)||data.Cellule<=0)throw Error('Cellule invalide.');
 for(const [key,label,type,required,options] of memberEditableFields){if(values.Formation_Recue!==true&&memberTrainingFields.includes(key)){data[key]=previousTraining[key]??(type==='date'?null:'');continue;}let v=values[key];if(type==='checkbox')v=v===true;else if(type==='date')v=isoToEpoch(String(v||''));else if(type==='number'){v=MOA.decimal(v);}else{v=String(v??'').trim();if(v.length>(type==='textarea'?1000:200))throw Error(label+' trop long.');if(options&&v&&!options.includes(v)&&v!==previous[key])throw Error(label+' invalide.');if(type==='email'&&v&&!validEmail(v))throw Error('Courriel professionnel invalide.');}if(required&&!v)throw Error(label+' obligatoire.');data[key]=v;}
 if(data.Date_Sortie&&data.Date_Sortie<data.Date_Entree)throw Error('La date de sortie précède la date d’entrée.');
 for(const [p,k] of Object.entries(MEMBER_PRECISIONS))data[p]=data[k]===MOA.OTHER?MOA.precision(data[k],data[p],200,MOA.OTHER):(previous[k]===data[k]?previous[p]||'':'');
 data.Statut_Professionnel=previous.Statut_Professionnel??'';
 if(previous.Unite_Quotite&&previous.Unite_Quotite!=='ETP'&&String(values.Quotite??'').trim()===''){data.Quotite=previous.Quotite??0;data.Unite_Quotite=previous.Unite_Quotite;}else{data.Unite_Quotite=String(values.Quotite??'').trim()===''?'':'ETP';}
 if(data.Formation_Recue&&data.Date_Formation_Prealable&&data.Date_Derniere_Formation&&data.Date_Derniere_Formation<data.Date_Formation_Prealable)throw Error('Dates de formation incohérentes.');
 data.Nom_Fonction=data.Prenom+' '+data.Nom;return data;
}
function closeComposition(){compositionEdit=null;$('composition-editor').hidden=true;$('composition-fields').replaceChildren();}
function openComposition(row,context=null){const cell=compositionCells().find(c=>Number(c.id)===Number(context?.cell||$('composition-cell').value));if(ui.busy||!compositionCanWrite(cell)||row&&Number(row.Cellule)!==Number(cell.id))return;if(!confirmDiscard(compositionChanged()))return;
 const original=row;row=row|| (context?{Email_Professionnel:context.email,Role:context.role,Date_Entree:context.start||isoToEpoch(localDate(new Date()))}:{});const host=context?$(context.host):$('tab-composition');host.append($('composition-editor'),$('composition-message'));set($('composition-message'),'');compositionEdit={cell:Number(cell.id),id:original?Number(original.id):null,fingerprint:original?memberFingerprint(original):null,previousTraining:Object.fromEntries(memberTrainingFields.map(k=>[k,row?.[k]])),previous:row,context};const root=$('composition-fields');root.replaceChildren();set($('composition-title'),context?'Informations de composition — '+context.email:(original?'Modifier la fiche historique #'+original.id:'Fiche historique'));
 for(const [key,label,type,required,options] of memberEditableFields){const wrap=node('label','field',label+(required?' *':''));const el=node(type==='select'?'select':type==='textarea'?'textarea':'input');el.name=key;el.required=required;if(type==='select'){el.add(new Option('— Non renseigné —',''));for(const v of options)el.add(new Option(v,v));if(row?.[key]&&!options.includes(row[key]))el.add(new Option(row[key]+' (ancienne valeur)',row[key]));}else if(type==='textarea'){el.rows=3;el.maxLength=1000;}else{el.type=type;if(type==='number'){el.type='text';el.inputMode='decimal';el.placeholder='Ex. 0,1';}else if(type!=='date'&&type!=='checkbox')el.maxLength=200;}
 if(type==='checkbox'){el.checked=row?.[key]===true;wrap.classList.add('member-check');if(key==='Formation_Recue')el.addEventListener('change',()=>syncMemberTraining(root));}else el.value=type==='date'?memberDateInput(row?.[key]):key==='Quotite'&&row?.Unite_Quotite!=='ETP'?'':String(row?.[key]??'');wrap.append(el);if(key==='Quotite'&&row?.Unite_Quotite&&row.Unite_Quotite!=='ETP')wrap.append(node('small','hint','Ancienne quotité : '+row.Quotite+' '+row.Unite_Quotite+'. Laisser vide pour la conserver ou saisir explicitement son équivalent en ETP.'));if(['Fonction','Role','Modalite_Exercice'].includes(key))el.addEventListener('change',()=>syncMemberPrecisions(root));root.append(wrap);}
 if(context?.knownName){root.prepend(node('p','hint','Nom et prénom enregistrés dans l’habilitation : '+context.knownName+'. Renseignez les champs séparés si la fiche ne les contient pas encore.'));}if(context){const em=root.querySelector('[name=Email_Professionnel]'),role=root.querySelector('[name=Role]');em.readOnly=true;role.disabled=true;role.parentElement.hidden=true;const pr=root.querySelector('[name=Precision_Role]');pr.parentElement.hidden=true;pr.disabled=true;}syncMemberTraining(root);syncMemberPrecisions(root);if(context){const pr=root.querySelector('[name=Precision_Role]');pr.parentElement.hidden=true;pr.disabled=true;}compositionEdit.uiBaseline=formSnapshot(root);$('composition-editor').hidden=false;$('composition-editor').scrollIntoView?.({block:'start'});}
function renderComposition(){const cells=compositionCells(),sel=$('composition-cell'),prev=sel.value;sel.replaceChildren();for(const c of cells)sel.add(new Option(cellLabel(c),String(c.id)));if(cells.some(c=>String(c.id)===prev))sel.value=prev;const cell=cells.find(c=>Number(c.id)===Number(sel.value));const writable=compositionCanWrite(cell),root=$('composition-list'),hist=$('composition-history');root.replaceChildren();hist.replaceChildren();$('composition-metrics').replaceChildren();$('composition-new').hidden=true;$('composition-new').disabled=ui.busy;$('composition-history-panel').hidden=!cell||!(writable||ui.techOwner);set($('composition-mode'),writable?'Responsable de cellule · rapprochement des anciennes fiches uniquement':cell?'Lecture seule · données autorisées':'Aucune cellule accessible.');
 if(!cell||!Array.isArray(state.membres)){empty(root,'Répertoire indisponible ou accès non autorisé.');return;}
 const today=isoToEpoch(localDate(new Date())),rows=state.membres.filter(r=>Number(r.Cellule)===Number(cell.id));const active=rows.filter(r=>memberStatus(r,today)==='Actif');$('composition-metrics').append(metric('Fiches historiques visibles',String(rows.length),'Ne constitue pas un effectif de cellule'));
 const term=$('composition-search').value.trim().toLocaleLowerCase('fr');const filtered=rows.filter(r=>[memberName(r),r.Fonction,r.Role].join(' ').toLocaleLowerCase('fr').includes(term));for(const r of filtered.sort((a,b)=>memberName(a).localeCompare(memberName(b),'fr'))){const el=node('div','record'),info=node('div','record-main');info.append(node('strong',null,memberName(r)),node('small',null,[r.Fonction,r.Role,r.Modalite_Exercice].filter(Boolean).join(' · ')||'Fonction non renseignée'),node('small',null,'Entrée : '+C.formatDate(r.Date_Entree)+' · Sortie : '+C.formatDate(r.Date_Sortie)),node('small',null,'Quotité : '+(r.Unite_Quotite?String(r.Quotite??0)+' '+r.Unite_Quotite:'Non renseignée')),node('small',null,'Formation : '+(r.Formation_Recue===true?'Oui':'Non renseignée ou non reçue')));const details=node('details');details.append(node('summary',null,'Informations complémentaires'));for(const [key,label,type] of memberFields){if(['Nom','Prenom','Fonction','Role','Statut_Professionnel','Date_Entree','Date_Sortie','Quotite','Unite_Quotite','Periode_Quotite','Formation_Recue'].includes(key))continue;details.append(node('small',null,label+' : '+(type==='date'?C.formatDate(r[key]):val(r[key]))));}info.append(details);el.append(info);const aside=node('div','record-aside');aside.append(chip(memberStatus(r,today)));if(writable){const b=node('button','btn btn-light','Modifier');b.type='button';b.disabled=ui.busy;b.addEventListener('click',()=>openComposition(r));aside.append(b);}el.append(aside);root.append(el);}if(!filtered.length)empty(root,'Aucun membre correspondant.');
 if(!$('composition-history-panel').hidden){if(!Array.isArray(state.membresHist)){empty(hist,'Journal indisponible : écriture bloquée.');return;}const logs=state.membresHist.filter(r=>Number(r.Cellule_ACL)===Number(cell.id)).sort((a,b)=>Number(b.id)-Number(a.id));for(const r of logs){const block=node('div','record'),info=node('div','record-main');info.append(node('strong',null,val(r.Action)+' · Membre #'+r.Membre),node('small',null,traceEmail(r.Auteur_Email)+' · '+traceDate(r.Date_Action)));const det=node('details');det.append(node('summary',null,'Valeurs avant / après'));try{const before=JSON.parse(r.Avant_JSON),after=JSON.parse(r.Apres_JSON);for(const [key,label,type] of memberFields){if(JSON.stringify(before[key]??null)===JSON.stringify(after[key]??null))continue;const fmt=v=>type==='date'?C.formatDate(v):typeof v==='boolean'?(v?'Oui':'Non'):val(v);det.append(node('small',null,label+' : '+fmt(before[key])+' → '+fmt(after[key])));}}catch{det.append(node('small',null,'Détail non lisible.'));}info.append(det);block.append(info);hist.append(block);}if(!logs.length)empty(hist,'Aucune modification journalisée.');}
}
async function saveComposition(ev){ev.preventDefault();if(ui.busy||!compositionEdit)return;const snapshot=compositionEdit,msg=$('composition-message');const cell=compositionCells().find(c=>Number(c.id)===snapshot.cell);if(!compositionCanWrite(cell)){set(msg,'Écriture non autorisée. Actualiser.');return;}try{const values=Object.fromEntries([...$('composition-fields').querySelectorAll('[name]')].map(el=>[el.name,el.type==='checkbox'?el.checked:el.value]));const data=memberPayload(snapshot.cell,values,snapshot.previousTraining,snapshot.previous);ui.busy=true;$('composition-save').disabled=true;const [rawCells,rawMembers]=await Promise.all([grist.docApi.fetchTable('SIGMA_CELLULES'),grist.docApi.fetchTable(MEMBER_TABLE)]);const freshCell=C.rows(rawCells).find(c=>Number(c.id)===snapshot.cell);if(!compositionCanWrite(freshCell))throw Error('Habilitation du responsable de cellule ou cellule devenue indisponible.');const freshRows=C.rows(rawMembers);if(snapshot.context){const ctx=snapshot.context,day=isoToEpoch(localDate(new Date()));const match=window.SigmaComposition.profile(freshRows,ctx.cell,ctx.email,day);if(match.state==='conflict'||match.state==='unavailable'||(snapshot.id?match.row?.id!==snapshot.id:match.state!=='missing'))throw Error('Fiche de composition modifiée ou dupliquée : actualisez.');if(window.SigmaComposition.email(data.Email_Professionnel)!==ctx.email)throw Error('Courriel de rapprochement différent.');const table=ctx.role==='Expert'?'SIGMA_V2_EXPERTS_TEST':ctx.role==='Responsable de cellule'?'SIGMA_V2_RC_HABILITATIONS_TEST':'SIGMA_V2_EC_HABILITATIONS_TEST';const grants=C.rows(await grist.docApi.fetchTable(table));if(!grants.some(h=>Number(h.Cellule)===ctx.cell&&window.SigmaComposition.email(h.Email)===ctx.email&&(ctx.role==='Expert'?h.Structure_Active_ACL===true&&h.Unique_Active_ACL===true:activeHabilitation(h)&&h.Role===(ctx.role==='Responsable de cellule'?'RC':'EC'))))throw Error('Habilitation devenue inactive.');}const fresh=snapshot.id?freshRows.find(r=>Number(r.id)===snapshot.id):null;if(snapshot.id&&(!fresh||memberFingerprint(fresh)!==snapshot.fingerprint))throw Error('Fiche modifiée ou devenue inaccessible : actualiser avant de reprendre.');data.Periode_Quotite=fresh?(fresh.Periode_Quotite??null):'';if(fresh&&memberFingerprint(fresh)===memberFingerprint(data)){set(msg,'Aucune modification.');return;}
 const {Cellule,Periode_Quotite,Statut_Professionnel,...fields}=data;const id=snapshot.id||-1;const actions=[fresh?['UpdateRecord',MEMBER_TABLE,id,fields]:['AddRecord',MEMBER_TABLE,id,data],['AddRecord',MEMBER_HISTORY,null,{Membre:id,Action:fresh?'Correction':'Création',Avant_JSON:JSON.stringify(memberSnapshot(fresh)),Apres_JSON:JSON.stringify(memberSnapshot(data))}]];await grist.docApi.applyUserActions(actions);closeComposition();await reload();set(msg,'Fiche membre enregistrée et journalisée.');}catch(e){set(msg,'Enregistrement refusé : '+(e?.message||e));}finally{finishMetierWrite();$('composition-save').disabled=false;renderComposition();}}
function initComposition(){$('composition-cell').addEventListener('change',()=>{if(ui.busy||!confirmDiscard(compositionChanged())){if(compositionEdit)$('composition-cell').value=String(compositionEdit.cell);return;}closeComposition();set($('composition-message'),'');renderComposition();});$('composition-search').addEventListener('input',renderComposition);$('composition-new').addEventListener('click',()=>{});$('composition-cancel').addEventListener('click',()=>{if(!ui.busy&&confirmDiscard(compositionChanged()))closeComposition();});$('composition-form').addEventListener('submit',saveComposition);}


// V2.8.0.5.5 : identités séparées, chargées uniquement dans leur onglet.
const PERSON_TABLE='SIGMA_V2_PERSONNES_TEST', PERSON_LOG='SIGMA_V2_PERSONNES_HISTORIQUE_TEST';
const PERSON_ROLES=['Victime','Témoin','Personne mise en cause','Autre'];
const PERSON_LEGACY_ROLE='Déclarant';
const PERSON_ALL_ROLES=[PERSON_LEGACY_ROLE,...PERSON_ROLES];
const PERSON_FIELDS=[
 ['Precision_Qualites','Préciser (Autre)','text',250],
 ['Nom','Nom','text',120],['Prenom','Prénom','text',120],
 ['Genre','Genre',['Femme','Homme','Autre (à préciser)','Non connue']],['Precision_Genre','Précision du genre','text',120],
 ['Categorie','Catégorie professionnelle',['A+','A','B','C','Autre (à préciser)','Non connue']],['Precision_Categorie','Précision de la catégorie','text',120],
 ['Qualite_Professionnelle','Qualité professionnelle',['Fonctionnaire','Contractuelle','Stagiaire','Apprenti','Retraitée',"Ancien personne ayant quitté le ministère depuis moins d'un an",'Étudiant/usager','Autre (à préciser)','Non connue']],['Precision_Qualite','Précision de la qualité','text',120],
 ['Age','Tranche d’âge',['<30 ans','30-39 ans','40-49 ans','50 et plus','Non connue']],
 ['Lieu_Activite','Lieu d’activité','text',250],['Departement','Département (code ou libellé)','text',100],
 ['Courriel','Courriel 1','email',254],['Courriel_2','Courriel 2','email',254],['Telephone','Téléphone 1','tel',50],['Telephone_2','Téléphone 2','tel',50],
 ['Relation_Hierarchique','Relation de la personne mise en cause',['Supérieur(e) hiérarchique','Collègue','Autre (à préciser)']],['Precision_Relation','Précision de la relation','text',120]
];
let personRows=[],personLogs=[],personSeq=0,personEdit=null,personLoaded=false;
const personList=v=>Array.isArray(v)?v.filter(x=>x!=='L'):[];
const personWritable=d=>Boolean(initialWritable(d));
function personSnapshot(r){return Object.fromEntries([['Qualites',PERSON_ALL_ROLES.filter(x=>personList(r?.Qualites).includes(x))],...PERSON_FIELDS.map(([k])=>[k,String(r?.[k]??'')])]);}
function personFingerprint(r){return JSON.stringify(personSnapshot(r));}
function personPayload(raw,legacy=false){const roles=PERSON_ROLES.filter(x=>personList(raw.Qualites).includes(x));if(legacy)roles.unshift(PERSON_LEGACY_ROLE);if(!roles.length)throw Error('Sélectionnez au moins une qualité dans le dossier.');const out={Qualites:['L',...roles]};for(const [k,label,type,max] of PERSON_FIELDS){const v=String(raw[k]??'').trim();if(Array.isArray(type)){if(v&&!type.includes(v))throw Error(label+' : modalité invalide.');}else if(v.length>max)throw Error(label+' : longueur excessive.');out[k]=v;}if(roles.includes('Autre')&&!out.Precision_Qualites)throw Error('Précisez la qualité Autre.');if(!roles.includes('Autre'))out.Precision_Qualites='';if(!out.Genre)throw Error('Renseignez le genre ou Non connue.');for(const [k,p] of [['Genre','Precision_Genre'],['Categorie','Precision_Categorie'],['Qualite_Professionnelle','Precision_Qualite'],['Relation_Hierarchique','Precision_Relation']]){if(out[k]==='Autre (à préciser)'&&!out[p])throw Error('Précision obligatoire : '+k);if(out[k]!=='Autre (à préciser)')out[p]='';}if(!roles.includes('Personne mise en cause')){out.Relation_Hierarchique='';out.Precision_Relation='';}return out;}
const PERSON_PRECISIONS=[['Genre','Precision_Genre'],['Categorie','Precision_Categorie'],['Qualite_Professionnelle','Precision_Qualite'],['Relation_Hierarchique','Precision_Relation']];
function personField(key,fields=$('person-fields')){return fields.querySelector('[name="'+key+'"]');}
function personConditional(fields=$('person-fields')){
 const cause=[...fields.querySelectorAll('[name="Qualites"]')].some(el=>el.checked&&el.value==='Personne mise en cause');
 function toggle(key,visible,required=false){const el=personField(key,fields);el.parentElement.hidden=!visible;el.disabled=!visible;el.required=visible&&required;if(!visible){el.value='';el.removeAttribute('aria-invalid');}}
 toggle('Precision_Qualites',[...fields.querySelectorAll('[name="Qualites"]')].some(el=>el.checked&&el.value==='Autre'),true);
 toggle('Relation_Hierarchique',cause);
 for(const [key,precision] of PERSON_PRECISIONS)toggle(precision,(key!=='Relation_Hierarchique'||cause)&&personField(key,fields).value==='Autre (à préciser)',true);
}
function clearPersonErrors(fields=$('person-fields')){for(const el of fields.querySelectorAll('[aria-invalid]'))el.removeAttribute('aria-invalid');for(const el of fields.querySelectorAll('.person-field-error'))el.remove();}
function personValidate(fields=$('person-fields'),feedback=$('person-feedback')){
 clearPersonErrors(fields);
 const fail=(el,msg)=>{el.setAttribute('aria-invalid','true');const err=node('small','person-field-error',msg);el.parentElement.append(err);set(feedback,msg);el.focus();el.scrollIntoView({block:'nearest'});return false;};
 const roles=[...fields.querySelectorAll('[name="Qualites"]')];if(!roles.some(el=>el.checked)&&fields.dataset.legacyRole!=='true')return fail(roles[0],'Sélectionnez au moins une qualité dans le dossier.');
 if(!personField('Genre',fields).value)return fail(personField('Genre',fields),'Renseignez le genre ou sélectionnez « Non connue ».');
 const other=personField('Precision_Qualites',fields);if(!other.disabled&&!other.value.trim())return fail(other,'Précisez la qualité Autre.');
 for(const [key,precision] of PERSON_PRECISIONS){const el=personField(precision,fields);if(!el.disabled&&el.required&&!el.value.trim())return fail(el,'Veuillez renseigner : '+PERSON_FIELDS.find(f=>f[0]===precision)[1]+'.');}
 for(const el of fields.querySelectorAll('input, select'))if(!el.disabled&&!el.validity.valid)return fail(el,PERSON_FIELDS.find(f=>f[0]===el.name)?.[1]+ ' : '+el.validationMessage);
 set(feedback,'');return true;
}
function closePerson(){personEdit=null;const dlg=$('person-dialog');if(dlg.open)dlg.close();$('person-form').reset();delete $('person-fields').dataset.legacyRole;$('person-fields').querySelector('.person-legacy-note').hidden=true;personConditional();set($('person-feedback'),'');}
function clearPersons(){personSeq++;personLoaded=false;personRows=[];personLogs=[];closePerson();$('person-list').replaceChildren();$('person-add').hidden=true;set($('person-status'),'');}
function renderPersons(){const root=$('person-list');root.replaceChildren();const d=selectedDossier();const writable=personLoaded&&personWritable(d);$('person-add').hidden=!writable;if(!personLoaded)return;for(const r of personRows){const card=node('div','record'),info=node('div','record-main');info.append(node('strong',null,childLabel(r,'Personne #'+r.id)+' · '+([r.Prenom,r.Nom].filter(Boolean).join(' ')||'Identité non renseignée')),node('small',null,personList(r.Qualites).filter(x=>x!==PERSON_LEGACY_ROLE).join(' · ')||(personList(r.Qualites).includes(PERSON_LEGACY_ROLE)?'Qualité historique conservée':'Qualité non renseignée')));for(const [k,label] of PERSON_FIELDS){if(!['Nom','Prenom'].includes(k)&&r[k])info.append(node('small',null,label+' : '+r[k]));}info.append(node('small',null,'Créé par : '+traceEmail(r.Createur_Email)+' · '+traceDate(r.Date_Creation)));const log=personLogs.filter(x=>Number(x.Personne)===Number(r.id)&&x.Action==='Correction').sort((a,b)=>Number(b.id)-Number(a.id))[0];if(log)info.append(node('small',null,'Dernière correction journalisée : '+traceEmail(log.Auteur_Email)+' · '+traceDate(log.Date_Action)+' · '+val(log.Champs)));const quality=node('div');window.SigmaCompletudeMetier?.mount(quality,window.SigmaCompletudeMetier.person(r),{title:'Données statistiques de la personne',note:'Uniquement si les informations sont connues et nécessaires. Aucune obligation de renseigner l’identité ni de lever l’anonymat.'});card.append(info);if(writable){const b=node('button','btn btn-light','Modifier');b.type='button';b.addEventListener('click',()=>openPerson(r));card.append(b);}quality.classList.add('sigma-person-quality');card.append(quality);card.style.flexWrap='wrap';root.append(card);}if(!personRows.length)empty(root,'Aucune fiche personne accessible. Une saisine peut rester anonyme.');}
// V2.9.3.1.1.2 — synchronise la lecture des personnes et le bloc de transmission.
function syncTransmissionPersons(rows){state.crPersons=rows;const d=selectedDossier();if(d&&ui.tab==='dossiers'&&ui.detailTab==='personnes')renderCombinedEntretiens(d,C.relation(state,d.id));}
async function loadPersons(){clearPersons();const d=selectedDossier();if(!d||ui.tab!=='dossiers'||ui.detailTab!=='personnes')return;const id=Number(d.id),seq=personSeq;set($('person-status'),'Chargement des informations autorisées…');try{const [ds,ps,ls]=await Promise.all([grist.docApi.fetchTable(C.TABLES.dossiers),grist.docApi.fetchTable(PERSON_TABLE),grist.docApi.fetchTable(PERSON_LOG)]);if(seq!==personSeq||ui.tab!=='dossiers'||ui.detailTab!=='personnes'||Number(ui.selected)!==id)return;const fresh=C.rows(ds).find(x=>Number(x.id)===id);if(!fresh)throw Error('Dossier inaccessible.');const fields=['Dossier','Qualites','Createur_Email','Date_Creation',...PERSON_FIELDS.map(x=>x[0])];if(fields.some(k=>!Array.isArray(ps[k])))throw Error('Configuration des personnes indisponible.');const freshPersons=C.rows(ps);syncTransmissionPersons(freshPersons);personRows=freshPersons.filter(r=>Number(r.Dossier)===id);personLogs=C.rows(ls).filter(r=>personRows.some(p=>Number(p.id)===Number(r.Personne)));personLoaded=true;set($('person-status'),'Ne recopiez pas les informations nominatives dans les champs non nominatifs.');renderPersons();$('person-add').hidden=!personWritable(fresh);}catch(e){if(seq===personSeq){syncTransmissionPersons(null);clearPersons();set($('person-status'),'Données indisponibles ou accès refusé. Vérifiez la configuration et les habilitations.');}}}
function openPerson(r=null){const d=selectedDossier();if(!personLoaded||!personWritable(d)||ui.busy)return;personEdit={id:r?.id||0,dossier:d.id,fingerprint:r?personFingerprint(r):''};$('person-form').reset();const legacy=personList(r?.Qualites).includes(PERSON_LEGACY_ROLE);$('person-fields').dataset.legacyRole=String(legacy);$('person-fields').querySelector('.person-legacy-note').hidden=!legacy;for(const el of $('person-fields').querySelectorAll('[name]')){if(el.name==='Qualites')el.checked=personList(r?.Qualites).includes(el.value);else el.value=String(r?.[el.name]??(el.name==='Genre'?'Non connue':''));}personConditional();personEdit.uiBaseline=formSnapshot($('person-fields'));clearPersonErrors();set($('person-feedback'),'');$('person-dialog').showModal();}
async function savePerson(ev){ev.preventDefault();if(ui.busy||!personEdit||!personWritable(selectedDossier()))return;personConditional();if(!personValidate())return;const snap=personEdit;try{const payload=readPersonFields($('person-fields'));ui.busy=true;$('person-save').disabled=true;$('person-fields').disabled=true;const [ds,ps]=await Promise.all([grist.docApi.fetchTable(C.TABLES.dossiers),grist.docApi.fetchTable(PERSON_TABLE)]);const freshD=C.rows(ds).find(d=>Number(d.id)===Number(snap.dossier));if(!personWritable(freshD)||Number(ui.selected)!==Number(snap.dossier)||personEdit!==snap)throw Error('Droits ou dossier modifiés. Actualisez.');const fresh=snap.id?C.rows(ps).find(r=>Number(r.id)===Number(snap.id)&&Number(r.Dossier)===Number(snap.dossier)):null;if(snap.id&&(!fresh||personFingerprint(fresh)!==snap.fingerprint))throw Error('Fiche modifiée ou inaccessible. Actualisez.');const changes=Object.keys(payload).filter(k=>!fresh||JSON.stringify(personSnapshot(fresh)[k])!==JSON.stringify(personSnapshot(payload)[k]));if(!changes.length){closePerson();set($('person-status'),'Aucune modification.');return;}const id=snap.id||-1;const actions=[fresh?['UpdateRecord',PERSON_TABLE,id,Object.fromEntries(changes.map(k=>[k,payload[k]]))]:['AddRecord',PERSON_TABLE,id,{Dossier:snap.dossier,...payload}],['AddRecord',PERSON_LOG,null,{Personne:id,Action:fresh?'Correction':'Création',Champs:changes.join(', ')}]];await grist.docApi.applyUserActions(actions);syncTransmissionPersons(null);closePerson();await loadPersons();}catch(e){set($('person-feedback'),'Enregistrement refusé. Vérifiez les droits et la saisie, puis actualisez si nécessaire.');}finally{ui.busy=false;$('person-save').disabled=false;$('person-fields').disabled=false;}}
function buildPersonFields(fields,feedback){fields.classList.add("person-fields");const group=node('fieldset','motif-fieldset');group.append(node('legend',null,'Qualités dans le dossier (plusieurs possibles)'));for(const role of PERSON_ROLES){const label=node('label','field'),input=node('input');input.type='checkbox';input.name='Qualites';input.value=role;label.append(input,document.createTextNode(' '+role));group.append(label);}const note=node('p','hint person-legacy-note','Une qualité historique est conservée sans modification. Vous pouvez compléter les autres qualités.');note.hidden=true;group.append(note);fields.append(group);for(const [key,title,type,max] of PERSON_FIELDS){const label=node('label','field',title),el=node(Array.isArray(type)?'select':'input');el.name=key;if(Array.isArray(type)){el.append(new Option('— Non renseigné —',''));for(const v of type)el.append(new Option(v,v));}else{el.type=type;el.maxLength=max;el.autocomplete='off';}label.append(el);fields.append(label);} fields.addEventListener('change',()=>{personConditional(fields);set(feedback,'');clearPersonErrors(fields);});fields.addEventListener('input',e=>{e.target.removeAttribute('aria-invalid');e.target.parentElement.querySelector('.person-field-error')?.remove();set(feedback,'');});personField("Genre",fields).value="Non connue";personConditional(fields);}
function readPersonFields(fields){const raw={Qualites:[]};for(const el of fields.querySelectorAll('[name]')){if(el.name==='Qualites'){if(el.checked)raw.Qualites.push(el.value);}else raw[el.name]=el.value;}return personPayload(raw,fields.dataset.legacyRole==='true');}
function renumberNewPersons(){[...$('new-person-list').children].forEach((card,i)=>set(card.querySelector('.new-person-title'),'Personne '+(i+1)));}
function addNewPerson(){if(ui.busy||$('new-person-add').disabled)return;const card=node('section','new-person-card'),head=node('div','panel-head'),title=node('strong','new-person-title'),remove=node('button','btn btn-light','Retirer cette personne'),fields=node('fieldset','motif-fieldset'),feedback=node('p','new-person-feedback');remove.type='button';feedback.setAttribute('role','alert');head.append(title,remove);card.append(head,fields,feedback);$('new-person-list').append(card);buildPersonFields(fields,feedback);remove.addEventListener('click',()=>{if(!ui.busy&&confirm('Retirer cette fiche non enregistrée ?')){card.remove();renumberNewPersons();}});renumberNewPersons();}
function collectNewPersons(){const result=[];for(const card of $('new-person-list').children){const fields=card.querySelector('.person-fields'),feedback=card.querySelector('.new-person-feedback');personConditional(fields);if(!personValidate(fields,feedback)){$('new-person-block').open=true;fields.querySelector('[aria-invalid=true]')?.focus();throw Error('Complétez la fiche '+card.querySelector('.new-person-title').textContent+' ou retirez-la.');}result.push(readPersonFields(fields));}return result;}
function newPersonActions(payloads,existing){let id=Math.min(-1,...existing.map(a=>typeof a[2]==='number'?a[2]:0))-1;return payloads.flatMap((payload,index)=>{const personId=id--;return [['AddRecord',PERSON_TABLE,personId,{Dossier:-1,...payload,Numero_Dossier:index+1}],['AddRecord',PERSON_LOG,null,{Personne:personId,Action:'Création',Champs:Object.keys(payload).join(', ')}]];});}
function initPersons(){buildPersonFields($('person-fields'),$('person-feedback'));$('new-person-add').addEventListener("click",addNewPerson);$('new-dossier-form').noValidate=true;$('person-form').noValidate=true;personConditional(); $('person-add').addEventListener('click',()=>openPerson());$('person-close').addEventListener('click',()=>{if(!ui.busy&&confirmDiscard(personChanged()))closePerson();});$('person-dialog').addEventListener('cancel',e=>{e.preventDefault();if(!ui.busy&&confirmDiscard(personChanged()))closePerson();});$('person-form').addEventListener('submit',savePerson);}

const ORG_TABLE='SIGMA_FICHES_ORGANISATION',ORG_LOG='SIGMA_V2_ORGANISATION_HISTORIQUE_TEST';
const orgTri=['','Oui','Non'];
const orgChannels=['Courriel','Téléphone','Présentiel','Courrier','Formulaire','Autre (à préciser)'];
const orgModes=['Présentiel','Téléphone','Visioconférence','Autre (à préciser)'];
const orgInfo=['Affichage','Courriel','Sensibilisation dédiée','Réunion','Intranet','Documents/flyers'];
const orgChoices=['','Hebdomadaire','Tous les 15 jours','Mensuelle','Deux fois par mois','Trois fois ou plus par mois'];
const orgGroups=[
 ['Organisation générale',[['Dispositif_Reponse','Dispositif existant',orgTri],['Conformite_Reponse','Conformité déclarée au dispositif de 2023',orgTri],['Procedure_Locale','Procédure locale','text']]],
 ['Saisine et fonctionnement',[['Canaux_Saisine_Choix','Canaux de saisine proposés','multi',orgChannels],['Canaux_Saisine_Autre','Préciser les autres canaux','text'],['Canaux_Saisine','Complément / ancienne description des canaux','text'],['Modalites_Reception','Modalités de réception','text'],['Permanence_Telephonique','Permanence téléphonique',orgTri],['Modalites_Entretiens','Modalités d’entretien proposées','multi',orgModes],['Modalites_Entretiens_Autre','Préciser les autres modalités','text'],['Organisation_Entretiens','Organisation des entretiens','text'],['Delais_Internes','Délais internes','text'],['Suivi_Cloture','Modalités de suivi et de clôture','text'],['Reunions_Regulieres','Réunions régulières',orgTri],['Frequence_Reunions','Fréquence des réunions',orgChoices],['Reunion_Chaque_Saisine','Réunion à chaque saisine',orgTri]]],
 ['Information et moyens',[['Campagne_Reponse','Campagne annuelle d’information réalisée',orgTri],['Canaux_Information','Canaux de communication','multi',orgInfo],['Supports_Information','Supports et actions de sensibilisation','text'],['Moyens','Moyens mobilisés','text'],['Difficultes','Difficultés et besoins','text']]]];
// R12.12 : conserver les champs historiques sans les proposer à la saisie.
const orgHiddenFields=new Set(['Canaux_Saisine','Modalites_Reception','Delais_Internes','Suivi_Cloture']);
const orgAllFields=orgGroups.flatMap(g=>g[1]);
const orgFields=orgAllFields.filter(([k])=>!orgHiddenFields.has(k));
function orgJournalSnapshot(r){return Object.fromEntries(orgAllFields.map(([k])=>[k,r?.[k]??(orgHiddenFields.has(k)?'':null)]));}
let orgEdit=null,orgSeq=0,orgRows=[],orgLogs=[];
function orgCells(){return (state.cellules||[]).filter(c=>c.Archivee===false&&!ui.techOwner&&c.Composition_RC_UI_ACL===true);}
function orgClear(){orgCompositionSeq++;if(compositionEdit?.context?.host==='rc-composition-host')closeComposition();$('rc-own-composition')?.replaceChildren();conventionsController?.clear();conventionsController=null;const panel=$('org-conventions-panel');if(panel)panel.open=false;const qualityPanel=$('org-quality-panel');if(qualityPanel){qualityPanel.open=false;qualityPanel.hidden=true;}for(const d of $('tab-organisation').querySelectorAll('details'))d.open=false;orgFeedback('');orgSeq++;orgEdit=null;orgRows=[];orgLogs=[];$('org-fields').replaceChildren();$('org-quality')?.replaceChildren();$('org-history').replaceChildren();$('org-summary').replaceChildren();$('org-form').hidden=true;$('org-copy').hidden=true;}
function orgNavigation(){const b=document.querySelector('[data-tab="organisation"]');b.hidden=b.disabled=!orgCells().length;if(b.hidden&&ui.tab==='organisation'){orgClear();nav('accueil');}}
function orgValue(r,k,t,opts){if(t==='multi')return [...personList(r?.[k])].sort();return String(r?.[k]??'');}
function orgFingerprint(r){return JSON.stringify(orgAllFields.map(([k,l,t,o])=>orgValue(r,k,t,o)));}
function orgPayload(){return Object.fromEntries(orgFields.map(([k,l,t,o])=>{const e=$('org-'+k);return [k,t==='multi'?['L',...Array.from(e.querySelectorAll('input:checked'),x=>x.value)]:e.value.trim()];}));}
function orgQualityRefresh(){const target=$('org-quality');if(!target||!window.SigmaOrganisationQualite)return;try{window.SigmaOrganisationQualite.render(target,orgPayload(),key=>{const field=$('org-'+key);if(!field||field.hidden||field.disabled||field.parentElement.hidden)return;const group=field.closest('details');if(group)group.open=true;const focus=field.tagName==='FIELDSET'?field.querySelector('input:not(:disabled)'):field;focus?.focus();focus?.scrollIntoView?.({block:'center'});});}catch(_){target.textContent='Repères non évalués. Le formulaire de saisie reste disponible.';}}
function orgConditions(){const show=(k,visible)=>{const e=$('org-'+k);e.parentElement.hidden=!visible;e.disabled=!visible;};const has=(k)=>Array.from($('org-'+k).querySelectorAll('input:checked')).some(x=>x.value==='Autre (à préciser)');show('Canaux_Saisine_Autre',has('Canaux_Saisine_Choix'));show('Modalites_Entretiens_Autre',has('Modalites_Entretiens'));const r=$('org-Reunions_Regulieres').value;show('Frequence_Reunions',r==='Oui');show('Reunion_Chaque_Saisine',r==='Non');$('org-Canaux_Information').hidden=$('org-Campagne_Reponse').value!=='Oui';for(const x of $('org-Canaux_Information').querySelectorAll('input'))x.disabled=$('org-Campagne_Reponse').value!=='Oui';orgQualityRefresh();}
function orgFeedback(message,error=false,focus=false){const e=$('org-feedback');set(e,message);e.classList.toggle('error',error);e.hidden=!message;if(focus&&message){e.focus();e.scrollIntoView?.({block:'nearest'});}}
function orgClearErrors(){for(const e of $('org-fields').querySelectorAll('[data-org-error]'))e.remove();for(const e of $('org-fields').querySelectorAll('[aria-invalid]')){e.removeAttribute('aria-invalid');e.removeAttribute('aria-describedby');}orgFeedback('');}
function orgFieldError(k,message){const e=$('org-'+k);if(e){const group=e.closest('details');if(group)group.open=true;const target=e.tagName==='FIELDSET'?e.querySelector('input'):e;const msg=node('span','org-field-error',message);msg.id='org-error-'+k;msg.dataset.orgError='true';if(e.tagName==='FIELDSET')e.append(msg);else e.after(msg);if(target){target.setAttribute('aria-invalid','true');target.setAttribute('aria-describedby',msg.id);target.focus();target.scrollIntoView?.({block:'center'});}}throw Error(message);}
function orgValidate(p){
 for(const [k,l,t,o] of orgFields){if(t==='multi'&&(!personList(p[k]).every(v=>o.includes(v))||new Set(personList(p[k])).size!==personList(p[k]).length))orgFieldError(k,l+' : choix invalide.');if(Array.isArray(t)&&!t.includes(p[k])&&!(k==='Frequence_Reunions'&&p.Reunions_Regulieres===''&&p[k]==='Pas de réunion régulière'))orgFieldError(k,l+' : choix invalide.');}
 for(const [k,other,label] of [['Canaux_Saisine_Choix','Canaux_Saisine_Autre','Veuillez préciser les autres canaux de saisine.'],['Modalites_Entretiens','Modalites_Entretiens_Autre','Veuillez préciser les autres modalités d’entretien.']]){if(personList(p[k]).includes('Autre (à préciser)')){if(!p[other])orgFieldError(other,label);}else p[other]='';}
 if(p.Reunions_Regulieres==='Oui'){if(!orgChoices.slice(1).includes(p.Frequence_Reunions))orgFieldError('Frequence_Reunions','Veuillez renseigner la fréquence des réunions régulières.');p.Reunion_Chaque_Saisine='';}else if(p.Reunions_Regulieres==='Non'){p.Frequence_Reunions='';}else{p.Reunion_Chaque_Saisine='';}
 if(p.Campagne_Reponse!=='Oui')p.Canaux_Information=['L'];
 for(const [k,l,t] of orgFields)if(t==='text'&&p[k].length>4000)orgFieldError(k,l+' : 4 000 caractères maximum.');
 return p;
}
function orgPopulate(r){for(const [k,l,t,o] of orgFields){const e=$('org-'+k),v=orgValue(r,k,t,o);if(t==='multi'){for(const x of e.querySelectorAll('input'))x.checked=v.includes(x.value);}else{if(e.tagName==='SELECT'&&v&&![...e.options].some(x=>x.value===v))e.add(new Option(v+' (ancienne valeur)',v));e.value=v;}}orgConditions();}
function orgBuild(){const root=$('org-fields');root.replaceChildren();for(const [title,fields] of orgGroups){const group=node('details','org-group');group.open=false;group.append(node('summary',null,title));const inner=node('div','sigma-form');for(const [k,l,t,o] of fields){if(orgHiddenFields.has(k))continue;if(t==='multi'){const fs=node('fieldset','motif-fieldset wide');fs.id='org-'+k;fs.append(node('legend',null,l));const grid=node('div','check-grid');for(const v of o){const label=node('label','check-option'),e=node('input');e.type='checkbox';e.value=v;label.append(e,document.createTextNode(v));grid.append(label);}fs.append(grid);inner.append(fs);continue;}const label=node('label','field'+(t==='text'?' wide':''),l);const e=node(t==='text'?'textarea':'select');e.id='org-'+k;if(t==='text'){e.rows=3;e.maxLength=4000;}else for(const v of t)e.add(new Option(v||'Non renseigné',v));label.append(e);inner.append(label);}group.append(inner);root.append(group);}root.onchange=()=>{orgClearErrors();orgConditions();};root.oninput=()=>{orgClearErrors();orgQualityRefresh();};}
function orgRenderComposition(cell,year){const root=$('org-summary');root.replaceChildren();const c=(state.cellules||[]).find(x=>Number(x.id)===Number(cell));const g=window.SigmaComposition.groups(c||{},year);if(!g){empty(root,'Composition unifiée non disponible pour cet exercice. Les anciennes fiches et relevés restent conservés.');return;}root.append(node('p','hint','Composition actuelle : responsables de cellule, écoutantes et écoutants, expertes et experts distincts dans la cellule. Informations agrégées, selon le seuil de confidentialité.'));for(const [key,title] of [['composition_total','Effectif'],['composition_roles','Rôles (non additifs)'],['composition','Fonction et genre'],['composition_formation','Formation'],['composition_completude','Complétude']]){root.append(node('strong',null,title));const v=g[key];root.append(node('p',null,v===null?'Masqué':v&&typeof v==='object'?Object.entries(v).map(([k,n])=>k+' : '+n).join(' · ')||'Aucune personne':'Indisponible'));}}

async function orgLoad(){orgClear();void renderRcOwnComposition();const seq=orgSeq,cell=Number($('org-cell').value),year=Number($('org-year').value);$('org-cell').dataset.loaded=$('org-cell').value;$('org-year').dataset.loaded=$('org-year').value;if(!orgCells().some(c=>Number(c.id)===cell)||!Number.isInteger(year)||year<1900||year>new Date().getFullYear()){set($('org-message'),'Sélectionnez une cellule habilitée et un exercice entier entre 1900 et '+new Date().getFullYear()+'.');return;}set($('org-message'),'Chargement…');if(orgCells().some(c=>Number(c.id)===cell&&c.Active===true)){conventionsController=window.SigmaConventions.mount($('org-conventions'),{api:grist.docApi,rows:C.rows,cell,currentCell:()=>Number($('org-cell').value),readOnly:false,allowed:()=>ui.tab==='organisation'&&orgCells().some(c=>Number(c.id)===cell),enabled:()=>quickEnabled()&&!ui.busy,changed:async()=>{state.cellules=C.rows(await grist.docApi.fetchTable(METIER_TABLES.cellules));}});}try{const [f,h]=await Promise.all([grist.docApi.fetchTable(ORG_TABLE),grist.docApi.fetchTable(ORG_LOG)]);if(seq!==orgSeq||ui.tab!=='organisation')return;if(['Cellule','Exercice',...orgAllFields.map(x=>x[0])].some(k=>!Array.isArray(f[k])))throw Error('Colonnes manquantes');orgRows=C.rows(f).filter(r=>Number(r.Cellule)===cell);orgLogs=C.rows(h);const matches=orgRows.filter(r=>Number(r.Exercice)===year);if(matches.length>1)throw Error('Plusieurs fiches pour cet exercice : contacter l’administrateur.');const row=matches[0];if(row&&orgFields.some(([k,l,t,o])=>t==='multi'&&personList(row[k]).some(v=>!o.includes(v))))throw Error('Une ancienne modalité non reconnue nécessite une correction administrative.');orgEdit={cell,year,id:row?.id||null,fingerprint:orgFingerprint(row)};orgBuild();orgPopulate(row);orgEdit.uiBaseline=formSnapshot($('org-fields'));if(row&&['Dispositif_Reponse','Conformite_Reponse','Campagne_Reponse'].some(k=>!row[k]))$('org-fields').prepend(node('p','hint','Anciennes valeurs (à confirmer) : dispositif '+(row.Dispositif_Existe===true?'coché':'non coché')+' ; conformité '+(row.Conformite_2023===true?'cochée':'non cochée')+' ; campagne '+(row.Campagne_Information===true?'cochée':'non cochée')+'. Une case non cochée ne distingue pas Non de Non renseigné.'));if(row?.Frequence_Reunions&&!row.Reunions_Regulieres)$('org-fields').prepend(node('p','hint','Fréquence ancienne conservée : '+row.Frequence_Reunions+'. Renseignez Réunions régulières pour actualiser cette réponse.'));$('org-form').hidden=false;$('org-quality-panel').hidden=false;$('org-save').disabled=!quickEnabled();$('org-copy').hidden=!!row||orgRows.filter(r=>Number(r.Exercice)===year-1).length!==1;set($('org-message'),row?'Fiche enregistrée — modification possible.':'Nouvelle fiche — aucun enregistrement avant validation.');orgRenderComposition(cell,year);for(const h of orgLogs.filter(h=>Number(h.Fiche)===Number(row?.id)).sort((a,b)=>b.id-a.id))$('org-history').append(item(h.Action,traceEmail(h.Auteur_Email)+' · '+traceDate(h.Date_Action),'',null));}catch(e){if(seq===orgSeq)set($('org-message'),'Fiche indisponible : '+e.message);}}
function renderOrganisation(){const sel=$('org-cell'),prev=sel.value;sel.replaceChildren();for(const c of orgCells())sel.add(new Option(cellLabel(c),String(c.id)));if([...sel.options].some(o=>o.value===prev))sel.value=prev;if(!$('org-year').value)$('org-year').value=new Date().getFullYear();$('org-year').max=new Date().getFullYear();if(!orgEdit||orgEdit.cell!==Number(sel.value)||orgEdit.year!==Number($('org-year').value))orgLoad();else void renderRcOwnComposition();}
async function orgSave(ev){ev.preventDefault();if(ui.busy||conventionsController?.busy())return;if(conventionsController?.dirty()){orgFeedback('Enregistrez d’abord les conventions, ou actualisez pour abandonner leurs modifications.',true,true);return;}if(!orgEdit||!quickEnabled()){orgFeedback('Enregistrement indisponible : vérifiez la sélection et les autorisations.',true,true);return;}orgClearErrors();const snap=orgEdit;let payload;try{payload=orgValidate(orgPayload());}catch(e){orgFeedback(e.message,true);return;}ui.busy=true;$('org-save').disabled=true;try{const [cells,raw]=await Promise.all([grist.docApi.fetchTable('SIGMA_CELLULES'),grist.docApi.fetchTable(ORG_TABLE)]);const c=C.rows(cells).find(c=>Number(c.id)===snap.cell);if(!c||c.Archivee!==false||c.Composition_RC_UI_ACL!==true||orgEdit!==snap)throw Error('Habilitation ou sélection modifiée.');const matches=C.rows(raw).filter(r=>Number(r.Cellule)===snap.cell&&Number(r.Exercice)===snap.year);const row=matches[0];if(matches.length>1||(row?.id||null)!==snap.id||orgFingerprint(row)!==snap.fingerprint)throw Error('Fiche modifiée depuis son ouverture. Actualisez.');const before=row?orgJournalSnapshot(row):{};const after=orgJournalSnapshot({...before,...payload});if(row&&orgFingerprint(row)===orgFingerprint(after)){orgFeedback('Aucune modification.');return;}const id=snap.id||-1;await grist.docApi.applyUserActions([row?['UpdateRecord',ORG_TABLE,id,payload]:['AddRecord',ORG_TABLE,id,{Cellule:snap.cell,Exercice:snap.year,...payload}],['AddRecord',ORG_LOG,null,{Fiche:id,Action:row?'Correction':'Création',Avant_JSON:JSON.stringify(before),Apres_JSON:JSON.stringify(after)}]]);await orgLoad();orgFeedback('Fiche enregistrée.');}catch(e){orgFeedback('Enregistrement refusé par Grist ou contrôle de sécurité : '+(e?.message||String(e))+'. Vos saisies sont conservées.',true,true);}finally{ui.busy=false;$('org-save').disabled=!quickEnabled();}}
function initOrganisation(){$('org-form').addEventListener('submit',orgSave);for(const id of ['org-cell','org-year'])$(id).addEventListener('change',()=>{const restore=()=>{const cell=$('org-cell'),year=$('org-year');if(cell.dataset.loaded!==undefined)cell.value=cell.dataset.loaded;if(year.dataset.loaded!==undefined)year.value=year.dataset.loaded;};if(ui.busy||conventionsController?.busy()){restore();return;}if(!confirmDiscard(compositionChanged()||orgChanged()||conventionsController?.dirty(),'Changer de fiche et abandonner les modifications non enregistrées ?')){restore();return;}closeComposition();orgLoad();});$('org-copy').addEventListener('click',()=>{if(!orgEdit||orgEdit.id||ui.busy)return;const rows=orgRows.filter(r=>Number(r.Exercice)===orgEdit.year-1);if(rows.length===1&&confirm('Reprendre les valeurs de l’année précédente ?'+(orgChanged()?' Les saisies actuelles seront remplacées.':'')))orgPopulate(rows[0]);});}

// Registre technique : création explicite par Owner uniquement. Aucun rôle attribué.
const CENTRAL_IDENTITY_TABLE='SIGMA_V2_UTILISATEURS_TEST';
function centralIdentityRows(data){
 if(!data||!['id','Email','Type_Utilisateur','Actif','Identite_Valide_ACL'].every(k=>Array.isArray(data[k])&&data[k].length===data.id?.length))throw Error('Registre des identités inaccessible ou incomplet.');
 return C.rows(data);
}
function renderCentralIdentities(){
 const panel=$('central-identity-block'),list=$('central-identity-list'),save=$('central-identity-save');
 panel.hidden=!ui.techOwner;list.replaceChildren();save.disabled=true;
 if(!ui.techOwner){$('central-identity-form').reset();set($('central-identity-message'),'');return;}
 const rows=state.identity;
 if(!Array.isArray(rows)){empty(list,'Registre indisponible. Actualisez ou contactez l’administrateur.');return;}
 save.disabled=ui.busy||!quickEnabled();
 for(const r of rows){const e=node('div','record'),info=node('span','record-main');info.append(node('strong',null,String(r.Email||'')),node('small',null,String(r.Type_Utilisateur||'')+' · '+(r.Identite_Valide_ACL===true?'Identité valide':'Identité non valide')));e.append(info);list.append(e);}
 if(!rows.length)empty(list,'Aucune identité enregistrée.');
}
async function saveCentralIdentity(event){
 event.preventDefault();if(ui.busy)return;const msg=$('central-identity-message');let started=false;
 try{
  if(!ui.techOwner||!ui.centralAllowed||!quickEnabled())throw Error('Inscription réservée au propriétaire technique.');
  const email=$('central-identity-email').value.trim().toLowerCase(),type=$('central-identity-type').value;
  if(!validEmail(email)||email==='anon@getgrist.com'||!['Professionnel','Externe'].includes(type))throw Error('Adresse ou type invalide.');
  if(!confirm('Inscrire '+email+' dans le registre technique, sans lui attribuer de rôle ?'))return;
  ui.busy=true;started=true;$('central-identity-save').disabled=true;
  const before=centralIdentityRows(await grist.docApi.fetchTable(CENTRAL_IDENTITY_TABLE));
  if(!ui.techOwner||!ui.centralAllowed)throw Error('Autorisation retirée.');
  if(before.some(r=>String(r.Email||'').trim().toLowerCase()===email))throw Error('Adresse déjà inscrite. Aucune modification effectuée.');
  await grist.docApi.applyUserActions([['AddRecord',CENTRAL_IDENTITY_TABLE,null,{Email:email,Type_Utilisateur:type,Actif:true}]]);
  const after=centralIdentityRows(await grist.docApi.fetchTable(CENTRAL_IDENTITY_TABLE));
  const matches=after.filter(r=>String(r.Email||'').trim().toLowerCase()===email);
  if(matches.length!==1||matches[0].Type_Utilisateur!==type||matches[0].Identite_Valide_ACL!==true)throw Error('Inscription non confirmée ou doublon. Actualisez et contrôlez le registre avant de réessayer.');
  $('central-identity-form').reset();await reload();set(msg,'Identité inscrite et valide. Aucun rôle métier ni partage Grist attribué.');
 }catch(e){set(msg,'Inscription : '+(e?.message||e));}
 finally{if(started)finishCentralWrite();}
}
// R12.6 — les contrôles dynamiques doivent être rendus après libération du verrou.
// Un échec sans actualisation ne reconstruit pas les formulaires ni les saisies.
let postWriteRenderPending=false;
const postWriteTabs=new Set(['dossiers','entretiens','cr','rapports','taches','accueil','agenda']);
function notePostWriteRender(){if(ui.busy&&ui.tab!=='administration')postWriteRenderPending=true;}
function finishMetierWrite(){
 ui.busy=false;
 const pending=postWriteRenderPending;postWriteRenderPending=false;
 if(!pending||!postWriteTabs.has(ui.tab))return;
 // Le rendu recalcule les droits à partir des données relues, jamais par activation globale.
 // Conserver le message de résultat seulement si le dossier est toujours accessible.
 const warning=$('quick-entry-warning'),message=warning?.textContent,error=warning?.classList.contains('error');
 const dossier=ui.selected;
 try{render();if(ui.tab==='dossiers'&&dossier!==null&&dossier===ui.selected&&selectedDossier()&&message&&(/enregistré|créé|refusé|ALERTE/i.test(message)||error)){set(warning,message);warning.classList.toggle('error',!!error);}}
 catch(e){status('Données actualisées, affichage incomplet. Actualisez avant toute nouvelle écriture. '+String(e?.message||e),true);}
}
// R12.5 : après reload() sous verrou, réévaluer tous les panneaux centraux.
function finishCentralWrite(){
 if(ui.tab!=='administration'){finishMetierWrite();return;}
 ui.busy=false;postWriteRenderPending=false;
 const rcMessage=$('central-rc-message'),feedback=rcMessage.textContent;
 renderCentralAdmins();renderCentralIdentities();renderCentralEntites();renderCentralCellules();renderCentralHabilitations();
 if(ui.centralAllowed&&feedback) set(rcMessage,feedback);
 syncCentralSections();
}
// R12.4 : navigation locale de l’administration, sans modification des droits.
// R12.19 : masquage de présentation réversible ; les modèles restent utilisés pour les courriels.
const CENTRAL_MAIL_TEMPLATES_VISIBLE=false;
let centralSection=null;
function syncCentralSections(){
 const allowed=ui.centralAllowed===true, owner=allowed&&ui.techOwner===true;
 const available=allowed?['entites','cellules','rc',...(CENTRAL_MAIL_TEMPLATES_VISIBLE?['courriels']:[]),...(owner?['admins']:[])]:[];
 const settings=$('central-settings');if(settings)settings.hidden=!allowed||!CENTRAL_MAIL_TEMPLATES_VISIBLE;
 if(!available.includes(centralSection))centralSection=owner&&centralSection===null?'admins':'entites';
 $('central-technical').hidden=!owner;
 for(const b of document.querySelectorAll('[data-central-choice]')){
  const key=b.dataset.centralChoice,visible=available.includes(key);
  b.hidden=!visible;b.disabled=!visible;b.setAttribute('aria-pressed',String(visible&&key===centralSection));
 }
 for(const view of document.querySelectorAll('[data-central-view]'))view.hidden=!available.includes(view.dataset.centralView)||view.dataset.centralView!==centralSection;
 const label=$('central-profile-label');label.hidden=!allowed;set(label,owner?'Owner technique':'Administration centrale métier');
 const title=$('central-purpose-title'),hint=$('central-purpose-hint');if(title)set(title,owner?'Administration technique du dispositif':'Organiser les dispositifs d’écoute');if(hint)set(hint,owner?'Habilitez directement les administrateurs métier ; leur identité est inscrite automatiquement. Les autres fonctions centrales sont conservées pour la maintenance technique, pas pour le traitement des signalements.':'Créez les structures de rattachement, les cellules, puis désignez leurs responsables. Sélectionnez une rubrique pour gérer ses informations.');
}
function initCentralSections(){
 for(const b of document.querySelectorAll('[data-central-choice]'))b.addEventListener('click',()=>{
  if(ui.busy||!ui.centralAllowed||b.hidden||b.disabled||(b.dataset.centralChoice==='admins'&&!ui.techOwner))return;
  centralSection=b.dataset.centralChoice;syncCentralSections();
 });
}
let archivesController=null;
function renderBilansHistoriques(national){
 const root=$(national?'central-bilans-historiques':'rc-bilans-historiques');if(!root)return;
 const tab=national?'pilotage-national':'pilotage';
 const context={api:grist.docApi,rows:C.rows,actor:shareIdentity(),national,
   allowed:()=>root.isConnected&&ui.tab===tab&&roleNavigation()[tab]===true&&!!shareIdentity(),
   cells:()=>national?state.cellules:managedRcCells()};
 Promise.resolve(window.SigmaBilansHistoriques?.mount(root,context))
   .catch(()=>{}).then(()=>window.SigmaBilansWorkflow?.mount(root,context)).catch(()=>{});
}
function renderWorkflowOnly(){const root=$('bilans-workflow-root');if(!root)return;window.SigmaBilansWorkflow?.mount(root,{api:grist.docApi,rows:C.rows,actor:shareIdentity(),national:false,workflowOnly:true,allowed:()=>root.isConnected&&ui.tab==='bilans-workflow'&&bilanWorkflowAllowed(),cells:()=>managedRcCells()}).catch(()=>{});}
function pilotageFresh(national){
 const tab=national?'pilotage-national':'pilotage';
 const allowed=()=>ui.tab===tab&&roleNavigation()[tab]===true&&!!shareIdentity();
 return async()=>{if(!allowed())throw Error('Session hors périmètre.');const cells=C.rows(await grist.docApi.fetchTable('SIGMA_CELLULES'));if(!allowed())throw Error('Session modifiée.');return national?cells:cells.filter(c=>c.Archivee===false&&c.Composition_RC_UI_ACL===true);};
}
function renderArchiveCentral(){if(!ui.centralAllowed)return;if(ui.tab==='stats-param'){const old=$('central-stats-param'),root=old.cloneNode(false);old.replaceWith(root);window.SigmaPilotageParam.mount(root,{api:grist.docApi,rows:C.rows,allowed:()=>ui.centralAllowed&&!ui.busy&&ui.tab==='stats-param',actor:shareIdentity,technicalOwner:()=>ui.techOwner,reload});}if(ui.tab==='archives-central'){const old=$('central-archives'),root=old.cloneNode(false);old.replaceWith(root);archivesController=window.SigmaArchives.mount(root,{api:grist.docApi,rows:C.rows,allowed:()=>ui.centralAllowed&&!ui.busy&&ui.tab==='archives-central'&&root.isConnected});archivesController.load();}if(ui.tab==='pilotage-national'){window.SigmaPilotage.dashboard($('central-pilotage'),state.cellules,true,{refresh:pilotageFresh(true)});renderBilansHistoriques(true);}}
function render(){
 if(ui.tab!=='bilans-workflow')window.SigmaBilansWorkflow?.clear($('bilans-workflow-root'));
 const clearBilans=(id)=>{const node=$(id);if(node){window.SigmaBilansHistoriques?.clear(node);window.SigmaBilansWorkflow?.clear(node);}};
 if(ui.tab!=='pilotage')clearBilans('rc-bilans-historiques');
 if(ui.tab!=='pilotage-national')clearBilans('central-bilans-historiques');
 if(roleNavigation()[ui.tab]!==true){window.SigmaBilansWorkflow?.clear($('bilans-workflow-root'));clearBilans('rc-bilans-historiques');clearBilans('central-bilans-historiques');return;}if(ui.tab==='bilans-workflow'){renderWorkflowOnly();return;}if(ui.tab==='archives-rc'){const old=$('rc-archives'),root=old.cloneNode(false);old.replaceWith(root);window.SigmaArchives.mountRc(root,{api:grist.docApi,rows:C.rows,actor:shareIdentity(),allowed:()=>root.isConnected&&ui.tab==='archives-rc'&&roleNavigation()['archives-rc']===true&&!!shareIdentity()&&quickEnabled()&&!ui.busy}).load();return;}if(ui.tab==='gestion-experts'){window.SigmaExpertsGestion?.mount($('experts-gestion-root'),{api:grist.docApi,cells:managedRcCells(),actor:shareIdentity(),allowed:()=>ui.tab==='gestion-experts'&&roleNavigation()['gestion-experts']===true&&!!shareIdentity()&&quickEnabled()&&!ui.busy,changed:reload,profileLookup:(cell,email)=>window.SigmaComposition.profile(state.membres,cell,email,isoToEpoch(localDate(new Date()))).row});return;}if(ui.tab==='gestion-at'){window.SigmaATGestion?.mount($('at-gestion-root'),{api:grist.docApi,cells:managedRcCells(),actor:shareIdentity(),allowed:()=>ui.tab==='gestion-at'&&roleNavigation()['gestion-at']===true&&!!shareIdentity()&&quickEnabled()&&!ui.busy,changed:reload});return;}updateRcReviewNav();updateReportCorrectionNav();if(ui.tab==='validation-rc')renderRcReview();if(ui.tab==='correction-rapport')renderReportCorrection();if(ui.tab==='organisation')renderOrganisation();if(ui.tab==='composition')renderComposition();if(ui.tab==='accueil')renderHome();if(ui.tab==='taches'){renderTaskPage();}if(ui.tab==='rc'){renderRC();renderRCAffectations();}if(ui.tab==='administration'){renderCentralAdmins();renderCentralIdentities();renderCentralEntites();renderCentralCellules();renderCentralHabilitations();syncCentralSections();}if(['archives-central','pilotage-national','stats-param'].includes(ui.tab))renderArchiveCentral();if(ui.tab==='pilotage'){window.SigmaPilotage.dashboard($('rc-pilotage'),managedRcCells(),false,{refresh:pilotageFresh(false)});renderBilansHistoriques(false);$('rc-pilotage-periode-visible')?.replaceChildren();}if(ui.tab==='gestion-ec')renderRCHabilitations();if(ui.tab==='dossiers')renderDossiers();if(ui.tab==='entretiens')renderEntretiens();if(ui.tab==='rapports')renderRapports();if(ui.tab==='cr')renderCR();if(ui.tab==='nouveau')renderNewDossier();if(ui.tab==='agenda')renderAgenda();}
function filters(){const select=$('status-filter'),prior=select.value;select.replaceChildren(new Option('Toutes les étapes',''));for(const s of [...new Set((state.dossiers||[]).map(d=>dossierProgress(d)))].sort())select.add(new Option(dossierStageLabel(s),s));select.value=[...select.options].some(x=>x.value===prior)?prior:'';}
async function reload(){state.bilansGrants=null;window.SigmaBilansWorkflow?.clear($('bilans-workflow-root'));for(const id of ['rc-bilans-historiques','central-bilans-historiques'])window.SigmaBilansHistoriques?.clear($(id));const archiveRoot=$('rc-archives');if(archiveRoot)archiveRoot.replaceWith(archiveRoot.cloneNode(false));state.anonTransmissions=null;for(const id of ['home-anon-transmissions','rc-anon-transmissions','rc-pilotage-periode-visible','dossier-signatures']){const h=$(id);if(h)h.replaceChildren();}expertAvis.invalidate();syncExpertAvis();window.SigmaDossierExperts?.clear($('dossier-experts-root'));state.identity=null;window.SigmaDossierBibliotheque?.clear($('dossier-bibliotheque'));$('dossier-qualification')?.replaceChildren();$('dossier-completude')?.replaceChildren();uxClearProjection();conventionsController?.clear();orgClear();clearPersons();const keys=Object.keys(C.TABLES);$('reload').disabled=true;status('Actualisation des données autorisées…');try{const results=await Promise.allSettled([...keys.map(k=>grist.docApi.fetchTable(C.TABLES[k])),grist.docApi.fetchTable('SIGMA_V2_RC_SYNTHESE_TEST'),grist.docApi.fetchTable(RC_TABLES.cibles),grist.docApi.fetchTable(RC_TABLES.demandes),...Object.values(METIER_TABLES).map(t=>grist.docApi.fetchTable(t)),grist.docApi.fetchTable(DOSSIER_PARTAGES_TABLE),grist.docApi.fetchTable(CENTRAL_ACCESS_TABLE),grist.docApi.fetchTable(CENTRAL_ADMINS_TABLE)]);for(let i=0;i<keys.length;i++){try{state[keys[i]]=results[i].status==='fulfilled'?C.rows(results[i].value):null;}catch{state[keys[i]]=null;}}try{state.rc=results[keys.length].status==='fulfilled'?C.rows(results[keys.length].value):null;}catch{state.rc=null;}for(const [index,key] of [[keys.length+1,'rcCibles'],[keys.length+2,'rcDemandes']]){try{state[key]=results[index].status==='fulfilled'?C.rows(results[index].value):null;}catch{state[key]=null;}}for(const [i,key] of Object.keys(METIER_TABLES).entries()){try{state[key]=results[keys.length+3+i].status==='fulfilled'?C.rows(results[keys.length+3+i].value):null;}catch{state[key]=null;}}// Refus, table absente ou témoin absent => menu central invisible (fail closed).
 try{state.identity=window.SigmaRapportGrist.rows(await grist.docApi.fetchTable(window.SigmaRapportGrist.T.identity),window.SigmaRapportGrist.fields.identity);}catch{state.identity=null;}
 await readATProgress();
 const shareResult=results[results.length-3];try{state.dossierPartages=shareResult.status==='fulfilled'?C.rows(shareResult.value):null;}catch{state.dossierPartages=null;}
 const accessResult=results[results.length-2],adminsResult=results[results.length-1];
 ui.techOwner=false;
 if(accessResult.status==='fulfilled'){
   try{ui.techOwner=C.rows(accessResult.value).some(r=>r.Autorisation==='ADMIN_CENTRAL');}catch{ui.techOwner=false;}
 }
 try{state.adminsCentraux=adminsResult.status==='fulfilled'?C.rows(adminsResult.value):null;}catch{state.adminsCentraux=null;}
 // Un administrateur métier ne doit voir que sa propre ligne active, imposée par les ACL.
 // En cas de refus, d'absence de ligne ou de table, l'interface reste fermée.
 ui.centralAllowed=ui.techOwner||(Array.isArray(state.adminsCentraux)&&state.adminsCentraux.some(r=>r.Role==='AN'&&r.Actif===true&&Boolean(r.Email)));
 if(!ui.techOwner)renderCentralIdentities();
 try{state.bilansGrants=ui.techOwner?[]:C.rows(await grist.docApi.fetchTable('SIGMA_V2_BILANS_HABILITATIONS_TEST'));}catch{state.bilansGrants=null;}
 await expertAvis.refresh(grist.docApi,expertAvisContext);
 closeComposition();closeFact(true);closeInitial(true);closeEntretien(true);closeDocument();ui.report=null;set($('rapport-texte'),'');for(const id of ['cr-list','entretien-list','rapports-list','dossier-cr','dossier-rapports','dossier-entretiens','dossier-faits'])$(id).replaceChildren();$('rapport-detail').hidden=true;if(ui.selected!==null&&!(state.dossiers||[]).some(d=>Number(d.id)===Number(ui.selected))){clearDrafts();resetRdv();ui.selected=null;$('dossier-detail').hidden=true;for(const id of ['dossier-meta','dossier-meta-complement','dossier-entretiens','dossier-cr','dossier-rapports','dossier-faits','dossier-corrections','dossier-rdv-list','dossier-rdv-history','dossier-title'])$(id).replaceChildren();}else if(ui.selected!==null){const selected=(state.dossiers||[]).find(d=>Number(d.id)===Number(ui.selected));if(!activityWritable(selected)){clearDrafts();resetRdv();}const eid=Number($('quick-cr-entretien').value);if(eid&&!(state.entretiens||[]).some(e=>Number(e.id)===eid&&Number(e.Dossier)===Number(ui.selected))){$('quick-cr').reset();}}refreshCentralNavigation();refreshCompositionNavigation();orgNavigation();refreshRoleNavigation();filters();refreshSearchOptions();render();syncExpertAvis();notePostWriteRender();const failed=keys.filter(k=>state[k]===null);const pr=portalRoles();const specialized=(pr.at||pr.expert)&&!roleNavigation().dossiers&&!managedRcCells().length&&!ui.centralAllowed;status(specialized?'Rouvrez l’Espace métier pour choisir votre espace.':failed.length?'Accès indisponible ou refusé sur : '+failed.map(k=>C.TABLES[k]).join(', ')+'. Aucune élévation de droits.':'Données actualisées.',false);}catch(err){status('Actualisation impossible : '+(err?.message||err),true);}finally{$('reload').disabled=false;}}
async function copyDossierIdentifier(){const d=selectedDossier();if(!d)return;const code=dossierLabel(d.id);try{if(!navigator.clipboard?.writeText)throw Error('Clipboard indisponible');await navigator.clipboard.writeText(code);status('Identifiant copié : '+code,false);}catch{window.prompt('Copiez cet identifiant (Ctrl+C) :',code);}}
function compositionCandidates(rows,cell,day){return Array.isArray(rows)?rows.filter(r=>Number(r.Cellule)===Number(cell)&&Number(r.Date_Entree)>0&&Number(r.Date_Entree)<=day&&(!r.Date_Sortie||Number(r.Date_Sortie)>=day)&&validEmail(String(r.Email_Professionnel||'').trim())&&window.SigmaComposition.profile(rows,cell,r.Email_Professionnel,day).state==='existing'):[];}
function renderMemberPicker(enabled=true){const sel=$('rc-hab-member'),cell=Number($('rc-hab-cellule').value),prior=sel.value;const allowed=managedRcCells().some(c=>Number(c.id)===cell);const rows=allowed?compositionCandidates(state.membres,cell,isoToEpoch(localDate(new Date()))):[];sel.replaceChildren(new Option('— Saisir le courriel manuellement —',''));for(const m of rows)sel.add(new Option(memberName(m)+' · '+m.Email_Professionnel,String(m.id)));if([...sel.options].some(o=>o.value===prior))sel.value=prior;sel.disabled=!enabled||!rows.length;}
function syncSignalementPrecisions(prefix){for(const k of ['canal','auteur']){const sel=$(prefix+'-'+k),input=$(prefix+'-'+k+'-precision'),wrap=$(prefix+'-'+k+'-precision-wrap');const show=sel.value==='Autre';wrap.hidden=!show;input.disabled=!show||sel.disabled;input.required=show&&!sel.disabled;}}
function initMoaForms(){for(const prefix of ['new','initial']){for(const k of ['canal','auteur'])$(prefix+'-'+k).addEventListener('change',()=>syncSignalementPrecisions(prefix));syncSignalementPrecisions(prefix);/* Les contrôles natifs date/heure utilisent le thème clair .84. */} $('rc-hab-cellule').addEventListener('change',()=>{$('rc-hab-member').value='';$('rc-hab-email').value='';renderMemberPicker(!ui.busy);});$('rc-hab-member').addEventListener('change',()=>{const cell=Number($('rc-hab-cellule').value);if(!managedRcCells().some(c=>Number(c.id)===cell))return;const m=compositionCandidates(state.membres,cell,isoToEpoch(localDate(new Date()))).find(r=>String(r.id)===$('rc-hab-member').value);if(m)$('rc-hab-email').value=String(m.Email_Professionnel).trim();});}
function init(){ $('home-expert-opinions-refresh').addEventListener('click',refreshExpertAvis); window.setInterval(()=>{if(!document.hidden)void refreshExpertAvis();},60000); initMoaForms();for(const id of ['central-rc-motif','central-admin-motif','rc-hab-motif','rc-motif','transfer-motif']){const input=$(id);UX.field(input,input?.closest('label'));}orientationsUI=window.SigmaOrientationsUI?.create({active:()=>ui.tab==='dossiers'&&ui.detailTab==='orientations',dossier:selectedDossier,dossierTable:C.TABLES.dossiers,email:shareIdentity,enabled:quickEnabled,owner:()=>ui.techOwner,busy:()=>ui.busy,setBusy:v=>{ui.busy=v;},api:()=>grist.docApi,rows:C.rows});initCentralSections();$('central-identity-form').addEventListener('submit',saveCentralIdentity);initTaskPage();initEditors();initDossierSearch();uxInit();$('dossier-copy-id')?.addEventListener('click',copyDossierIdentifier);centralOptions('central-entite-type',ENT_TYPES);centralOptions('central-entite-ministere',ENT_MIN);$('central-entite-form').addEventListener('submit',saveCentralEntite);$('central-entite-cancel').addEventListener('click',resetCentralEntite);initOrganisation();initPersons();initComposition();$('fact-add').addEventListener('click',()=>openFact());$('fact-category').addEventListener('change',factToggleCriteria);$('fact-form').addEventListener('input',()=>{if(factEdit)factEdit.dirty=true;});$('fact-form').addEventListener('submit',saveFact);$('fact-close').addEventListener('click',()=>closeFact());$('fact-dialog').addEventListener('cancel',ev=>{ev.preventDefault();closeFact();});$('initial-open').addEventListener('click',openInitial);$('dossier-start')?.addEventListener('click',startDossier);$('dossier-lift-shortcut')?.addEventListener('click',()=>{const d=selectedDossier();if(!ui.busy&&window.SigmaParcoursMetier?.canLift(d,shareIdentity())&&showDossier(d.id,'partages'))$('dossier-signatures')?.scrollIntoView?.({behavior:'smooth',block:'center'});});$('initial-form').addEventListener('submit',saveInitial);$('initial-form').addEventListener('input',()=>{if(initialEdit)initialEdit.dirty=true;});$('initial-close').addEventListener('click',()=>closeInitial());$('initial-dialog').addEventListener('cancel',ev=>{ev.preventDefault();closeInitial();});$('dossier-share-form').addEventListener('submit',saveDossierPartage);$('entretien-edit-form').addEventListener('submit',saveEntretienEdit);$('entretien-edit-form').addEventListener('input',()=>{if(entretienEdit)entretienEdit.dirty=true;});$('entretien-close').addEventListener('click',()=>closeEntretien());$('entretien-abandon').addEventListener('click',()=>closeEntretien(true));$('entretien-dialog').addEventListener('cancel',ev=>{ev.preventDefault();closeEntretien();});refreshCentralNavigation();syncNavGroups();if(!C||!E){status('Modules de calcul métier manquants. Vérifier leur chargement.',true);return;}for(const btn of document.querySelectorAll('[data-tab]'))btn.addEventListener('click',()=>{if(btn.dataset.tab===ui.tab||(!openedEditors.size&&!hasDraft())||abandonEditors())nav(btn.dataset.tab);});for(const btn of document.querySelectorAll('[data-goto]'))btn.addEventListener('click',()=>{if(btn.dataset.goto===ui.tab||(!openedEditors.size&&!hasDraft())||abandonEditors())nav(btn.dataset.goto);});$('dossier-scope').addEventListener('change',()=>{if(hasDraft()&&!confirm('Abandonner la saisie en cours ?')){if(selectedDossier())$('dossier-scope').value=ownDossier(selectedDossier())?'mine':'received';return;}clearDrafts();resetRdv();ui.selected=null;renderDossiers();});$('rdv-new-from-dossier').addEventListener('click',()=>{if(!activityWritable(selectedDossier()))return;if(dirtyEditors.has('rdv-form')&&!confirm('Abandonner la saisie du rendez-vous ?'))return;resetRdv();renderAgenda();openEditor('rdv-form');});$('rdv-dossier').addEventListener('change',renderAgenda);$('search').addEventListener('input',renderDossiers);$('status-filter').addEventListener('change',renderDossiers);$('close-detail').addEventListener('click',()=>{if(ui.busy||(hasDraft()&&!confirm('Abandonner les saisies non enregistrées ?')))return;const prior=ui.selected;clearDrafts();resetRdv();ui.selected=null;const index=uxView.rows.findIndex(d=>Number(d.id)===Number(prior));if(index>=0)uxView.page=Math.floor(index/uxPageSize())+1;renderDossiers();const target=[...$('dossiers').querySelectorAll('[data-case-id]')].find(el=>Number(el.dataset.caseId)===Number(prior));(target||$('search')).focus({preventScroll:true});window.scrollTo({top:0,behavior:'auto'});});$('reload').addEventListener('click',()=>{if(ui.busy)return;if(conventionsController?.busy()||!confirmDiscard(orgChanged()||compositionChanged()||conventionsController?.dirty(),'Actualiser et abandonner les modifications non enregistrées ?'))return;if(openedEditors.size&&!abandonEditors())return;closeComposition();reload();});for(const b of document.querySelectorAll('[data-detail-tab]'))b.addEventListener('click',()=>{if(normalizeDetailTab(b.dataset.detailTab)===ui.detailTab||(!openedEditors.size&&!hasDraft())||abandonEditors()){selectDetail(b.dataset.detailTab);syncEditors();if(b.closest('#dossier-quick-actions')){const id=({entretiens:'quick-entretien',cr:'quick-cr',rapports:'quick-report'})[b.dataset.detailTab];if(id){if(openedEditors.size&&!openedEditors.has(id)&&!abandonEditors())return;openEditor(id);}}}});for(const kind of ['entretiens','cr','rapports']){$('entry-'+kind).addEventListener('change',()=>fillEntry(kind));document.querySelector('[data-entry="'+kind+'"]').addEventListener('click',()=>{if(showDossier($('entry-'+kind).value,kind))openEditor({'entretiens':'quick-entretien',cr:'quick-cr',rapports:'quick-report'}[kind]);});}$('document-close').addEventListener('click',closeDocument);$('document-dialog').addEventListener('cancel',ev=>{ev.preventDefault();closeDocument();});$('document-copy-version').addEventListener('click',()=>copyDocumentVersion());$('document-confirm-copy').addEventListener('click',()=>copyDocumentVersion(true));$('quick-report').addEventListener('submit',saveQuickReport);$('quick-cr-entretien').addEventListener('change',()=>{if($('quick-cr-texte').value && !confirm('Abandonner le texte saisi pour cet entretien ?')){$('quick-cr-entretien').value=ui.previousEntretien||'';}else{ui.crCopy=null;correctionContext(null);$('quick-cr-texte').value='';}ui.previousEntretien=$('quick-cr-entretien').value;quickVersionHint();updateQuickControls();});$('rc-affectation-form').addEventListener('submit',submitRCAffectation);$('rc-habilitation-form').addEventListener('submit',saveRCHabilitation);$('central-rc-form').addEventListener('submit',saveCentralHabilitation);$('central-cellule-form').addEventListener('submit',saveCentralCellule);$('central-admin-form').addEventListener('submit',saveCentralAdmin);$('central-admin-cancel').addEventListener('click',resetCentralAdminEditor);$('central-cellule-cancel').addEventListener('click',resetCentralCelluleEditor);$('quick-entretien').addEventListener('submit',saveQuickEntretien);$('quick-cr').addEventListener('submit',saveQuickCR);$('new-dossier-form').addEventListener('submit',saveNewDossier);$('rdv-form').addEventListener('submit',saveRdv);$('rdv-reset').addEventListener('click',()=>{if(ui.busy||(dirtyEditors.has('rdv-form')&&!confirm('Abandonner cette saisie ?')))return;resetRdv();renderAgenda();});$('agenda-mode').addEventListener('change',renderAgenda);$('agenda-date').addEventListener('change',renderAgenda);$('agenda-prev').addEventListener('click',()=>shiftAgenda(-1));$('agenda-next').addEventListener('click',()=>shiftAgenda(1));$('agenda-today').addEventListener('click',()=>{$('agenda-date').value=localDate(new Date());renderAgenda();});$('transfer-form').addEventListener('submit',saveTransfer);if(typeof grist==='undefined'){status('Widget à ouvrir dans Grist. Aucune donnée distante chargée.',true);render();return;}if(!window.SigmaPortailDirect?.embedded)grist.ready({requiredAccess:'full'});$('agenda-date').value=localDate(new Date());reload();}
if(window.SigmaPortailDirect?.embedded)init();else window.addEventListener('DOMContentLoaded',init);
})();
