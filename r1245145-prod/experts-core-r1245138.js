/* SIGMA R12.45.138 TEST — API Grist native. Les ACL sont souveraines. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.SigmaExpertsCore=v;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
const P='SIGMA_V2_';
const T=Object.freeze({habil:P+'EXPERTS',shares:P+'EXPERTS_PARTAGES',opinions:P+'EXPERTS_AVIS',pieces:P+'EXPERTS_PJ',revocations:P+'EXPERTS_REVOCATIONS',identities:P+'UTILISATEURS',cells:'SIGMA_CELLULES',dossiers:P+'DOSSIERS',documents:P+'PJ_DOSSIERS_DOCUMENTS',scopes:P+'PJ_DOSSIERS_AUTORISATIONS',currentDocuments:P+'DOSSIERS_DOCUMENTS'});
const id=x=>Number.isSafeInteger(x)&&x>0;
const ok=x=>x===true;
const str=x=>typeof x==='string'?x:'';
const emails=x=>Array.isArray(x)?x.filter(v=>typeof v==='string'&&v!=='L'):[];
const isEmail=x=>typeof x==='string'&&x===x.trim().toLowerCase()&&x.length<=200&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)&&!['anon@getgrist.com','everyone@getgrist.com'].includes(x);
function rows(v){if(!v||!Array.isArray(v.id)||v.id.some(x=>!id(x))||new Set(v.id).size!==v.id.length)throw Error('Table Grist indisponible ou incohérente.');return v.id.map((n,i)=>Object.fromEntries([['id',n],...Object.entries(v).filter(([k,a])=>k!=='id'&&Array.isArray(a)&&a.length===v.id.length).map(([k,a])=>[k,a[i]])]));}
function actor(rs){const valid=(rs||[]).filter(r=>ok(r.Identite_Valide_ACL)&&isEmail(r.Email));return valid.length===1?{email:valid[0].Email,historic:ok(valid[0].Natif_Acces_Actif_ACL),expert:ok(valid[0].Expert_Acces_Actif_ACL),professional:valid[0].Type_Utilisateur==='Professionnel'}:null;}
function todayParis(){return new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function dateValue(value,today=todayParis()){if(!value)return null;if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<today)throw Error('La date de fin ne peut pas être antérieure à aujourd’hui.');const ts=Date.parse(value+'T00:00:00Z');if(!Number.isFinite(ts)||new Date(ts).toISOString().slice(0,10)!==value)throw Error('Date de fin invalide.');return ts/1000;}
function endLabel(v){if(!Number.isFinite(v)||v<=0)return 'Sans échéance';return new Intl.DateTimeFormat('fr-FR',{timeZone:'UTC'}).format(new Date(v*1000));}
function timeLabel(v){if(!Number.isFinite(v)||v<=0)return 'Date non disponible';return new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'short'}).format(new Date(v*1000));}
function json(v,fallback){if(typeof v!=='string')return fallback;try{return JSON.parse(v);}catch{return fallback;}}
// Gestion du dossier partagée explicitement ; ne pas confondre RC automatique et collaboration.
function explicitCollaborator(d,email){return Boolean(d&&isEmail(email)&&id(d.Cellule)&&d.Archivee_ACL===false&&d.EC_Habilite_ACL===true&&['Nouveau','En cours'].includes(d.Statut)&&!d.Date_Cloture&&emails(d.Partages_Collaboration_Emails_ACL).includes(email)&&emails(d.Partages_Collaboration_Effective_ACL).includes(email));}
function dossierManager(d,email,cells){if(!d||!isEmail(email)||!id(d.Cellule)||d.Archivee_ACL===true)return false;return (d.EC_Email===email&&ok(d.EC_Habilite_ACL))||explicitCollaborator(d,email)||(cells||[]).some(c=>c.id===d.Cellule&&ok(c.Active)&&c.Archivee!==true&&emails(c.RC_Emails_ACL).includes(email));}
function roleContext(data){const me=actor(data.identities);const rc=[],managed=new Map();if(me?.historic&&me.professional){for(const c of data.cells||[]){if(ok(c.Active)&&c.Archivee!==true&&emails(c.RC_Emails_ACL).includes(me.email)){rc.push(c);const list=json(c.Experts_Dossiers_RC_JSON,[]);if(Array.isArray(list))for(const d of list)if(id(d?.id))managed.set(d.id,{id:d.id,cell:c.id,reference:str(d.reference)||'Dossier #'+d.id,statut:str(d.statut),role:'RC',assignable:true});}}
 for(const d of data.dossiers||[]){if(!dossierManager(d,me.email,[]))continue;managed.set(d.id,{id:d.id,cell:d.Cellule,reference:str(d.Identifiant_Dossier)||'Dossier #'+d.id,statut:str(d.Statut),role:d.EC_Email===me.email?'EC référent':'Collaborateur',assignable:true});}}
 if(me?.historic&&me.professional)for(const s of data.shares||[]){if(id(s.Dossier_Id)&&!managed.has(s.Dossier_Id)&&canManage(me,s))managed.set(s.Dossier_Id,{id:s.Dossier_Id,cell:s.Cellule_Id,reference:str(s.Reference_Dossier)||'Dossier #'+s.Dossier_Id,statut:'Historique',role:'Historique',assignable:false});}
 const myShares=me?.expert?(data.shares||[]).filter(s=>s.Expert_Email===me.email&&ok(s.Valide_ACL)):[];
 return {me,rc,managed:[...managed.values()],myShares};}
function canManage(me,s){return Boolean(me?.historic&&me.professional&&emails(s?.Gestionnaires_ACL).includes(me.email));}
function grantAction(ctx,{cell,email,name,end},today){if(end)throw Error('Les échéances automatiques ne sont plus autorisées.');const a=ctx.me;email=str(email).trim().toLowerCase();name=str(name).trim();if(!a?.historic||!a.professional||!ctx.rc.some(c=>c.id===cell)||!isEmail(email)||!name||name.length>200)throw Error('Habilitation Expert non autorisée ou incomplète.');return ['AddRecord',T.habil,null,{Cellule:cell,Email:email,Nom:name,Date_Fin:null,Mode_Manuel_ACL:true}];}
function shareActions(ctx,data,{dossier,habilitations,end},today){const d=ctx.managed.find(x=>x.id===dossier);if(!d||d.assignable!==true||!Array.isArray(habilitations)||!habilitations.length||new Set(habilitations).size!==habilitations.length)throw Error('Choisissez un dossier et au moins un expert.');if(end)throw Error('Les échéances automatiques ne sont plus autorisées.');return habilitations.map(hid=>{const h=(data.habil||[]).find(x=>x.id===hid);if(!h||h.Cellule!==d.cell||!ok(h.Valide_ACL)||(data.shares||[]).some(s=>s.Dossier_Id===dossier&&s.Expert_Email===h.Email&&ok(s.Valide_ACL)))throw Error('Expert indisponible ou déjà autorisé. Actualisez.');return ['AddRecord',T.shares,null,{Habilitation:hid,Dossier:dossier,Date_Fin:null,Mode_Manuel_ACL:true}];});}
function opinionAction(ctx,data,{share,text,confirmed}){const s=ctx.myShares.find(x=>x.id===share);const a=ctx.me;const v=str(text).trim();if(!s||!a?.expert||!v||v.length>30000)throw Error('Avis incomplet ou consultation non autorisée.');const lifted=ok(s.Anonymat_Leve_ACL);if(!lifted&&confirmed!==true)throw Error('Confirmez que votre avis ne contient aucune donnée nominative.');const prior=(data.opinions||[]).filter(x=>x.Dossier_Id===s.Dossier_Id&&x.Expert_Email===a.email).map(x=>x.Version).sort((x,y)=>x-y);if(prior.some((n,i)=>n!==i+1))throw Error('Historique des avis incohérent. Actualisez.');return ['AddRecord',T.opinions,null,{Partage:s.id,Version:prior.length+1,Texte:v,Non_Nominatif_Confirme:!lifted}];}
function revocationAction(ctx,data,nature,target){if(!id(target)||!ctx.me?.historic||!ctx.me.professional)throw Error('Révocation non autorisée.');let key,allow=false;
 if(nature==='Habilitation'){key='Habilitation';const h=(data.habil||[]).find(x=>x.id===target);allow=!!h&&ctx.rc.some(c=>c.id===h.Cellule);}
 if(nature==='Consultation'){key='Partage';allow=canManage(ctx.me,(data.shares||[]).find(x=>x.id===target));}
 if(nature==='Pièce jointe'){key='Piece';allow=canManage(ctx.me,(data.pieces||[]).find(x=>x.id===target));}
 if(!allow||!key||(data.revocations||[]).some(r=>r.Nature===nature&&r[key]===target))throw Error('Révocation impossible ou déjà enregistrée.');return ['AddRecord',T.revocations,null,{Nature:nature,[key]:target}];}
function pieceKey(j){const legacy=id(j?.Document),current=id(j?.Document_Dossier);return legacy===current?null:(current?'current:'+j.Document_Dossier:'legacy:'+j.Document);}
function blankDate(v){return v===null||v===0||v==='';}
function currentDossier(data,s){const d=(data.dossiers||[]).find(x=>x.id===s.Dossier_Id);if(!d||!id(d.Cellule)||d.Cellule!==s.Cellule_Id||d.Archivee_ACL!==false||!ok(d.EC_Habilite_ACL)||!ok(d.Levee_Anonymat_Confirmee_ACL)||!['Nouveau','En cours'].includes(d.Statut)||!blankDate(d.Date_Cloture)||!Number.isSafeInteger(d.Generation_Affectation)||d.Generation_Affectation<0||!(blankDate(d.Date_Reouverture)||(typeof d.Date_Reouverture==='number'&&Number.isFinite(d.Date_Reouverture)&&d.Date_Reouverture>0)))return null;return d;}
function documentsFor(ctx,data,share){
 const s=(data.shares||[]).find(x=>x.id===share);
 if(!canManage(ctx.me,s)||!ok(s.Valide_ACL)||!ok(s.Anonymat_Leve_ACL)||!emails(s.Gestionnaires_Contenu_ACL).includes(ctx.me.email)||!Array.isArray(data.pieces))return [];
 const active=new Set(data.pieces.filter(j=>j.Partage===s.id&&ok(j.Valide_ACL)).map(pieceKey).filter(Boolean));
 const scopes=new Set((data.scopes||[]).filter(x=>x.Dossier===s.Dossier_Id&&ok(x.Valide_ACL)).map(x=>x.id));
 const describe=(x,source)=>({id:x.id,key:source+':'+x.id,source,Titre:str(x.Titre),Reference_Depot:str(x.Reference_Depot)||(source==='current'?'PJ-':'DOC-')+String(x.id).padStart(6,'0')});
 const legacy=(data.documents||[]).filter(x=>id(x.id)&&scopes.has(x.Perimetre)&&ok(x.A_Fichier_ACL)&&emails(x.Lecteurs_ACL).includes(ctx.me.email)&&!active.has('legacy:'+x.id)).map(x=>describe(x,'legacy'));
 // Pour un gestionnaire de contenu de ce même dossier, les droits natifs de lecture
 // découlent du référent EC / RC après levée / collaboration effective. Le serveur
 // vérifie de nouveau leur intersection avec Lecteurs_ACL lors de l'AddRecord.
 const d=currentDossier(data,s);
 const current=d?(data.currentDocuments||[]).filter(x=>id(x.id)&&x.Dossier===d.id&&ok(x.A_Fichier_ACL)&&!active.has('current:'+x.id)).map(x=>describe(x,'current')):[];
 return [...current,...legacy];
}
function pieceAction(ctx,data,share,key){
 if(typeof key!=='string')throw Error('Choisissez une source documentaire explicite.');
 const item=documentsFor(ctx,data,share).find(x=>x.key===key);if(!item)throw Error('Pièce non autorisée ou devenue indisponible. Actualisez.');
 if(item.source==='legacy')return ['AddRecord',T.pieces,null,{Partage:share,Document:item.id,Document_Dossier:0}];
 const s=data.shares.find(x=>x.id===share),d=currentDossier(data,s);if(!d)throw Error('Cycle du dossier non confirmé.');
 return ['AddRecord',T.pieces,null,{Partage:share,Document:0,Document_Dossier:item.id,Generation_Initiale_Document:d.Generation_Affectation,Reouverture_Initiale_Document:blankDate(d.Date_Reouverture)?null:d.Date_Reouverture}];
}
async function ensureIdentity(api,hid,address){if(!id(hid)||!isEmail(address))throw Error('Identité Expert invalide.');const get=async()=>rows(await api.fetchTable(T.habil)).find(x=>x.id===hid&&x.Email===address);let h=await get();if(!h||!ok(h.Structure_Active_ACL)||!ok(h.Unique_Active_ACL))throw Error('Habilitation active introuvable.');if(ok(h.Identite_Cible_Valide_ACL))return true;try{await api.applyUserActions([['AddRecord',T.identities,null,{Email:address,Type_Utilisateur:'Professionnel',Actif:true,Origine_Delegation:'EXPERT',Preuve_Delegation:hid}]]);}catch(e){h=await get();if(!ok(h?.Identite_Cible_Valide_ACL))throw Error('Inscription de l’identité non confirmée. Ne créez pas de doublon ; vérifiez le compte Grist, puis réessayez.');}if(!ok((await get())?.Identite_Cible_Valide_ACL))throw Error('Identité non confirmée. Actualisez.');return true;}
function pageUrl(ref,page){if(![29,82,88].includes(page))return null;try{const u=new URL(ref);if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)))return null;const m=u.pathname.match(/^(\/o\/[a-z0-9_-]+)?\/doc\/([a-z0-9_-]+)(?:\/|$)/i);if(!m)return null;return new URL((m[1]||'')+'/doc/'+m[2]+'/p/'+page,u.origin).href;}catch{return null;}}
return Object.freeze({T,id,ok,str,emails,isEmail,rows,actor,todayParis,dateValue,endLabel,timeLabel,json,explicitCollaborator,dossierManager,roleContext,canManage,grantAction,shareActions,opinionAction,revocationAction,pieceKey,currentDossier,documentsFor,pieceAction,ensureIdentity,pageUrl});});
