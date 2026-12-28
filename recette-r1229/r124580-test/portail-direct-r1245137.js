/* SIGMA R12.45.137 TEST — sélection d'interface uniquement. Les ACL Grist restent souveraines. */
(function(){'use strict';
const $=id=>document.getElementById(id);
const assetBase=document.currentScript?.src;
const labels={metier:['Espace métier','Gestion des dossiers, organisation et pilotage.'],at:['Espace autorité de traitement','Consulter les rapports transmis et renseigner les suites.'],expert:['Espace expertes et experts','Consulter les dossiers confiés et transmettre vos avis.']};
const tables={identity:'SIGMA_V2_UTILISATEURS_TEST',owner:'SIGMA_V2_UI_ACCES_CENTRAL_TEST',central:'SIGMA_V2_ADMINS_CENTRAUX_TEST',cells:'SIGMA_CELLULES'};
let mounting=false,started=false,manifest,templates;
function rows(raw){
 if(!raw||!Array.isArray(raw.id)||raw.id.some(id=>!Number.isSafeInteger(id)||id<=0)||new Set(raw.id).size!==raw.id.length)throw Error('Table Grist indisponible');
 const cols=Object.entries(raw).filter(([k,a])=>k!=='id'&&Array.isArray(a)&&a.length===raw.id.length);
 return raw.id.map((id,i)=>Object.fromEntries([['id',id],...cols.map(([k,a])=>[k,a[i]])]));
}
async function read(table){try{return rows(await grist.docApi.fetchTable(table));}catch{return [];}}
const validEmail=s=>typeof s==='string'&&s===s.trim().toLowerCase()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)&&!['anon@getgrist.com','everyone@getgrist.com'].includes(s);
function hasCell(c,actor){
 // Les ACL des cellules ne retournent que les cellules autorisées. Vérifier également l'identité.
 return c.Archivee===false&&(c.Composition_RC_UI_ACL===true||c.Creation_Dossier_UI_ACL===true||
  (c.Composition_Lecture_UI_ACL===true&&[c.RC_Emails_ACL,c.EC_Emails_ACL].some(x=>Array.isArray(x)&&x.includes(actor))));
}
async function available(){
 const [identity,owner,central]=await Promise.all([read(tables.identity),read(tables.owner),read(tables.central)]);
 // Priorité historique Owner / administration centrale, inchangée.
 if(owner.some(r=>r.Autorisation==='ADMIN_CENTRAL')||central.some(r=>r.Role==='AN'&&r.Actif===true&&Boolean(r.Email)))return ['metier'];
 const own=identity.filter(r=>r.Type_Utilisateur==='Professionnel'&&r.Identite_Valide_ACL===true&&validEmail(r.Email));
 if(own.length!==1)return ['metier']; // le widget métier conserve ses contrôles et refus existants
 const actor=own[0].Email;
 const roles=window.SigmaPortailProfils.roles({identity,actor});
 if(!roles.at&&!roles.expert)return ['metier'];
 // Expert seul : aucune lecture des dossiers ou cellules métier. AT : seules les cellules
 // ACL-visibles peuvent prouver un autre rôle RC/EC. Aucun fetch des dossiers au routage.
 const metier=own[0].Natif_Acces_Actif_ACL===true&&((await read(tables.cells)).some(c=>hasCell(c,actor))||(await read('SIGMA_V2_BILANS_HABILITATIONS_TEST')).some(h=>h.Email===actor&&h.Actuelle_ACL===true&&['PREPARATEUR','VALIDATEUR','PUBLIEUR'].includes(h.Role))); 
 return [...(metier?['metier']:[]),...(roles.at?['at']:[]),...(roles.expert?['expert']:[])];
}
function showError(message){
 const root=document.createElement('main');root.id='sigma-entry';root.setAttribute('aria-labelledby','sigma-entry-title');
 const version=document.createElement('div');version.className='sig-version';version.textContent='Σ SIGMA · R12.45.137';
 const h=document.createElement('h1');h.id='sigma-entry-title';h.textContent='Espace indisponible';
 const p=document.createElement('p');p.className='sig-error';p.setAttribute('role','alert');p.textContent=message;
 const b=document.createElement('button');b.type='button';b.className='sig-retry';b.textContent='Réessayer';b.onclick=()=>window.location.reload();
 root.append(version,h,p,b);document.body.className='';document.body.removeAttribute('style');document.body.replaceChildren(root);
}
function localAsset(value,type){
 const ext=type==='script'?'js':'css';
 if(typeof value!=='string'||!new RegExp('^[A-Za-z0-9._-]+\\.'+ext+'(?:\\?v=[A-Za-z0-9._-]+)?$').test(value))throw Error('Ressource SIGMA invalide');
 return new URL(value,assetBase).href;
}
function load(value,type){return new Promise((resolve,reject)=>{
 const element=document.createElement(type==='script'?'script':'link');const url=localAsset(value,type);
 element.onload=()=>resolve();element.onerror=()=>reject(Error('Ressource SIGMA non chargée'));
 if(type==='script'){element.src=url;element.async=false;}else{element.rel='stylesheet';element.href=url;}
 document.head.append(element);
});}
async function switchLink(key){
 const host=key==='metier'?document.querySelector('.topbar .form-actions'):key==='at'?document.querySelector('.at-topbar > div:last-child'):document.querySelector('header .actions');
 if(!host)return;
 const link=document.createElement('a');link.id='sigma-change-workspace';link.textContent='Changer d’espace';link.target='_blank';link.rel='noopener noreferrer';link.title='Ouvrir le choix des espaces dans un nouvel onglet sans interrompre les saisies en cours.';
 host.prepend(link);
 await window.SigmaNavigation.init();const url=window.SigmaNavigation.page(29);
 if(url){link.href=url;link.removeAttribute('aria-disabled');}
 else{link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.textContent='Rouvrir le lien Grist pour changer d’espace';}
}
async function mount(key,choices){
 if(mounting)return;mounting=true;
 try{
  const view=manifest[key],template=templates[key];if(!view||!template||!choices.includes(key))throw Error('Espace non disponible');
  $('sigma-entry-status').textContent='Ouverture de votre espace…';
  $('sigma-entry-choices').replaceChildren();
  // CSS dans l'ordre exact de la page spécialisée .85, y compris le correctif sombre .84.
  await Promise.all(view.styles.map(v=>load(v,'style')));
  // Les templates sont inertes : un seul DOM actif, aucun iframe supplémentaire, aucun ID en double entre espaces.
  document.title=view.title;document.body.className=view.bodyClass;document.body.removeAttribute('style');
  const fragment=template.content.cloneNode(true);
  Object.defineProperty(window,'SigmaPortailDirect',{value:Object.freeze({embedded:true,view:key}),writable:false,configurable:false});
  document.body.replaceChildren(fragment);
  // Exécution ordonnée des dépendances réelles. Le bridge Grist a déjà été initialisé.
  for(const src of view.scripts)await load(src,'script');
  if(choices.length>1)await switchLink(key);
 }catch{showError('Impossible de charger votre espace SIGMA. Actualisez ou contactez l’administrateur.');}
}
function choose(choices){
 if(choices.length===1){void mount(choices[0],choices);return;}
 $('sigma-entry-title').textContent='Choisissez votre espace';
 $('sigma-entry-status').textContent='Votre compte dispose de plusieurs espaces. Sélectionnez celui que vous souhaitez utiliser.';
 const host=$('sigma-entry-choices');host.replaceChildren();
 for(const key of choices){const b=document.createElement('button');b.type='button';b.dataset.workspace=key;
  const h=document.createElement('strong');h.textContent=labels[key][0];const p=document.createElement('span');p.textContent=labels[key][1];b.append(h,p);
  b.onclick=async()=>{if(mounting||started)return;started=true;for(const btn of host.querySelectorAll('button'))btn.disabled=true;
   try{const current=await available();if(!current.includes(key)){choose(current);return;}await mount(key,current);}catch{showError('Vérification de vos habilitations indisponible. Réessayez.');}finally{started=false;}};
  host.append(b);
 }
}
async function start(){
 try{
  if(!window.grist?.docApi||!window.SigmaPortailProfils||!window.SigmaNavigation)throw Error('API Grist absente');
  manifest=JSON.parse($('sigma-view-manifest').textContent);
  templates=Object.fromEntries(Object.keys(labels).map(key=>[key,$('sigma-template-'+key)]));
  grist.ready({requiredAccess:'full'});
  choose(await available());
 }catch{showError('Ouvrez SIGMA depuis votre document Grist. Si vous êtes déjà connecté, réessayez.');}
}
if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',start,{once:true});else void start();
})();
