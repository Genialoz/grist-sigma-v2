/* SIGMA V2.9.3.1.3 TEST — préparation locale, aucun envoi ni écriture Grist. */
(function(root,factory){const req=typeof module==='object'&&module.exports;const api=factory(req?require('./cr-partages-core.js'):root.SigmaCRPartagesCore,req?require('./cr-renouvellements.js'):root.SigmaCRRenewal,req?require('./cr-destinataires.js'):root.SigmaCRDestinataires);if(req)module.exports=api;else root.SigmaCRCourriels=api;})(typeof window==='undefined'?globalThis:window,function(C,R,D){'use strict';
const DEFAULT_PAGE='49';
const tables=[C.TABLES.cr,'SIGMA_V2_CONSULTATIONS_TEST','SIGMA_V2_DECISIONS_CR_TEST',C.TABLES.preps,C.TABLES.events,'SIGMA_V2_DOSSIERS_TEST','SIGMA_V2_ENTRETIENS_TEST','SIGMA_V2_PERSONNES_TEST'];
const ref=v=>Number.isSafeInteger(v)&&v>0?v:Array.isArray(v)&&v[0]==='R'?v[2]:0;
const TEMPLATE_TABLE='SIGMA_V2_MODELES_COURRIELS_TEST';
const DEFAULTS=Object.freeze({notification:Object.freeze({subject:'SIGMA – Document disponible dans votre espace personnel',intro:'Un document est disponible dans votre espace personnel.'}),relance:Object.freeze({subject:'SIGMA – Document disponible dans votre espace personnel',intro:'Un document reste en attente de votre retour dans votre espace personnel.'}),renouvellement:Object.freeze({subject:'SIGMA – Document disponible dans votre espace personnel',intro:'La période de consultation de votre document a été actualisée.'})});
function validateTemplate(subject,intro){if(typeof subject!=='string'||!subject.trim()||subject.length>160||/[\r\n\x00-\x1f\x7f]/.test(subject))throw Error('Objet : 1 à 160 caractères, sur une seule ligne.');if(typeof intro!=='string'||!intro.trim()||intro.length>1000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(intro))throw Error('Message : 1 à 1000 caractères.');if(/https?:|www\.|mailto:/i.test(subject+' '+intro))throw Error('Le lien officiel est ajouté automatiquement : aucun autre lien dans le modèle.');return {subject:subject.trim(),intro:intro.trim()};}
function templates(rows){if(!Array.isArray(rows)||rows.length!==3)throw Error('Les trois modèles nationaux doivent être présents une seule fois.');const out={};for(const r of rows){if(!Object.hasOwn(DEFAULTS,r.Type)||Object.hasOwn(out,r.Type))throw Error('Type de modèle invalide ou en double.');out[r.Type]={...validateTemplate(r.Objet,r.Message),id:r.id};}return out;}
function consultationLink(baseUrl,page,referrer){
 if(!/^[1-9]\d*$/.test(page||''))throw Error('Page de consultation Grist invalide.');
 const endpoint=new URL(baseUrl),origin=referrer?new URL(referrer):endpoint;
 const doc=endpoint.pathname.match(/^(.*?)\/api\/docs\/([a-z0-9_-]+)(?:\/|$)/i);
 if(!doc||!['https:','http:'].includes(origin.protocol))throw Error('Document de consultation Grist introuvable.');
 const org=doc[1].match(/\/o\/[a-z0-9_-]+/i)?.[0]||'';
 const link=new URL(org+'/doc/'+doc[2]+'/p/'+page,origin.origin);
 link.searchParams.set('style','singlePage');
 return link.href;
}
async function loadTemplates(api){return templates(C.rows(await api.fetchTable(TEMPLATE_TABLE)));}
async function mailModels(api){
 const models=await loadTemplates(api);
 const page=new URLSearchParams(location.search).get('pageConsultation')??DEFAULT_PAGE;
 const {baseUrl}=await api.getAccessToken({readOnly:true,route:{path:'/status',queryParams:[],method:'GET'}});
 models.link=consultationLink(baseUrl,page,document.referrer);
 return models;
}
function draft(email,expiry,kind,custom=DEFAULTS){if(typeof email!=='string'||email.length>254||!/^[a-z0-9.!#$&'*+\-\/=_^`{|}~]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)||email==='anon@getgrist.com')throw Error('Adresse de destination non utilisable.');if(!R.key(expiry)||!Object.hasOwn(DEFAULTS,kind))throw Error('Date ou type de courriel invalide.');const {subject,intro}=validateTemplate(custom[kind]?.subject,custom[kind]?.intro);const link=custom.link;if(!link)throw Error('Lien de consultation Grist indisponible.');const body=['Bonjour,','',intro,'Vous pouvez le consulter et transmettre votre décision jusqu’au '+expiry.split('-').reverse().join('/')+'.','','Pour consulter votre compte rendu, veuillez cliquer sur le lien suivant :',link,'','Pour accéder à votre espace, connectez-vous à Grist avec l’adresse électronique à laquelle ce message vous a été adressé. Si vous utilisez un autre compte, déconnectez-vous puis reconnectez-vous avec cette adresse.','', 'Bien cordialement,'].join('\r\n');return {email,subject,body,link,href:'mailto:'+encodeURIComponent(email).replace('%40','@')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)};}
function verify(data,expected,expectedInfo,kind,now=new Date(),custom=DEFAULTS){const [crs,pubs,ds,preps,events,dossiers,ents,people]=data;const r=crs.find(x=>x.id===expected.id);if(!r||['Version','Texte','Identifiant_Metier'].some(k=>r[k]!==expected[k])||ref(r.Entretien)!==ref(expected.Entretien))throw Error('Compte rendu modifié. Actualisez.');const e=ents.find(x=>x.id===ref(r.Entretien)),d=e&&dossiers.find(x=>x.id===ref(e.Dossier));if(!d||!['Nouveau','En cours'].includes(d.Statut)||d.Date_Cloture||d.Referent_UI_ACL!==true||d.Gestion_UI_ACL!==true||d.EC_Habilite_ACL!==true||crs.some(x=>ref(x.Entretien)===e.id&&x.Version>r.Version))throw Error('Dossier ou version non éligible.');const info=R.info(r,pubs,ds,preps,events,now);if(!info||info.kind==='expired'||info.suspended||info.pub.Acces_Actif_ACL!==true||info.pub.Publie_Par!==d.EC_Email||info.pub.id!==expectedInfo.pub.id||info.expiry!==expectedInfo.expiry||info.pub.Destinataire_Email!==expectedInfo.pub.Destinataire_Email)throw Error('Consultation inactive ou modifiée. Actualisez.');if(!D.recipients(r,ents,people,info.pub).some(x=>x.email===info.pub.Destinataire_Email))throw Error('Destinataire non confirmé.');return draft(info.pub.Destinataire_Email,info.expiry,kind,custom);}
async function prepare(api,r,info,kind){return verify(await Promise.all(tables.map(t=>api.fetchTable(t).then(C.rows))),r,info,kind,new Date(),await mailModels(api));}
// Une publication confirmée ne doit jamais être répétée si le courriel échoue.
function verifyPublished(data,r,payload,now=new Date(),custom=DEFAULTS){
 const [crs,pubs,ds,preps,events]=data;
 const info=R.info(r,pubs,ds,preps,events,now);
 if(!info||!payload||ref(info.pub.Preparation_Publication)!==payload.Preparation_Publication||info.pub.Identifiant_Document!==payload.Identifiant_Document||info.pub.Version!==payload.Version||info.pub.Texte!==payload.Texte||info.pub.Destinataire_Email!==payload.Destinataire_Email||R.key(info.pub.Date_Expiration)!==R.key(payload.Date_Expiration))throw Error('Publication ou destinataire non confirmé pour le courriel.');
 return verify(data,r,info,'notification',now,custom);
}
async function preparePublished(api,r,payload){return verifyPublished(await Promise.all(tables.map(t=>api.fetchTable(t).then(C.rows))),r,payload,new Date(),await mailModels(api));}
return {TEMPLATE_TABLE,DEFAULTS,consultationLink,validateTemplate,templates,loadTemplates,draft,verify,prepare,verifyPublished,preparePublished};});
