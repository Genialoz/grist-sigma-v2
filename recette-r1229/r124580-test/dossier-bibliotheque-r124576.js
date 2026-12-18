/* SIGMA R12.45.76 TEST — bibliothèque interne. Le serveur Grist décide des droits. */
(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.SigmaDossierBibliotheque=m;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
 const TABLE='SIGMA_V2_DOSSIERS_DOCUMENTS_TEST',DOSSIERS='SIGMA_V2_DOSSIERS_TEST',PAGE=89,SECTION=254,FILE_COL=1205;
 const ORIGINS=Object.freeze(['Déclarant','Cellule d’écoute','Expert','Autorité de traitement','Autre']);
 const CATEGORIES=Object.freeze(['Courriel','Courrier','Document','Capture d’écran','Photographie','Autre document']);
 const controllers=new WeakMap(), RECHECK_MS=60000;
 const idOK=id=>Number.isSafeInteger(id)&&id>0;
 function canDeposit(d,actor,manage,collaborate){return !!(d&&idOK(d.id)&&typeof actor==='string'&&actor&&d.EC_Habilite_ACL===true&&d.Archivee_ACL===false&&['Nouveau','En cours'].includes(d.Statut)&&!d.Date_Cloture&&((manage===true&&d.EC_Email===actor)||collaborate===true));}
 function receiptDate(day){if(!day)return null;if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('Date invalide');const t=Date.parse(day+'T00:00:00Z');if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==day)throw Error('Date invalide');return t/1000;}
 function today(){const parts=Object.fromEntries(new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return `${parts.year}-${parts.month}-${parts.day}`;}
 function draft(id,values){const title=String(values.Titre||'').trim(),note=String(values.Note||'').trim(),day=values.Date_Reception||'';if(!idOK(id)||!title||title.length>200||note.length>2000||!ORIGINS.includes(values.Origine)||!CATEGORIES.includes(values.Categorie)||day>today())throw Error('Vérifier le titre, la catégorie, l’origine et la date de réception.');return {Dossier:id,Titre:title,Origine:values.Origine,Categorie:values.Categorie,Date_Reception:receiptDate(day),Note:note};}
 function selectRows(rows,id){return (Array.isArray(rows)&&idOK(id)?rows:[]).filter(r=>idOK(r.id)&&r.Dossier===id&&typeof r.Titre==='string'&&typeof r.Reference_Depot==='string').sort((a,b)=>b.id-a.id);}
 function nativeUrl(pageUrl,id){if(!idOK(id))throw Error('Référence invalide');const u=new URL(pageUrl);if(!(u.protocol==='https:'||(u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)))||u.username||u.password||!u.pathname.endsWith('/p/'+PAGE))throw Error('URL Grist invalide');u.search='';u.hash=`a1.s${SECTION}.r${id}.c${FILE_COL}`;return u.href;}
 function createdId(res){const a=res?.retValues;return Array.isArray(a)&&a.length===1&&idOK(a[0])?a[0]:null;}
 function fmtDate(v,receipt=false){if(typeof v!=='number'||!Number.isFinite(v)||(!receipt&&v<=0))return '—';try{return new Intl.DateTimeFormat('fr-FR',{timeZone:receipt?'UTC':'Europe/Paris',dateStyle:'short',...(receipt?{}:{timeStyle:'short'})}).format(new Date(v*1000));}catch{return '—';}}
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 function clear(host){if(!host)return;const previous=controllers.get(host);if(previous){previous.cancelled=true;previous.dispose?.();}controllers.delete(host);host.replaceChildren();}
 function mount(host,opts){if(!host||!opts?.api||!idOK(opts.dossier?.id))return;const old=controllers.get(host);if(old&&old.id===opts.dossier.id&&!old.cancelled)return;clear(host);const ctl={id:opts.dossier.id,cancelled:false,seq:0,busy:false,loading:false,uncertain:false};controllers.set(host,ctl);
 const active=()=>!ctl.cancelled&&controllers.get(host)===ctl&&opts.active()===true;
 const heading=el('h3','Pièces jointes du dossier');const lead=el('p','Conservez les documents reçus hors SIGMA. Aucun fichier n’est envoyé au déclarant, aux experts ou aux AT depuis cette bibliothèque.','hint');const warning=el('p','TEST privé : utilisez uniquement des documents fictifs. Le dépôt et l’ouverture du fichier se font dans une vue dédiée, avec le trombone à droite. Vérifiez la référence.','sigma-bib-warning');
 const toolbar=el('div',undefined,'sigma-bib-actions');const refresh=el('button','Actualiser','btn btn-light');refresh.type='button';const count=el('span','—','counter');toolbar.append(refresh,count);
 const status=el('p','Chargement des pièces autorisées…','hint');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const form=el('form',undefined,'sigma-bib-form');form.hidden=true;form.autocomplete='off';const legend=el('h4','Préparer un nouveau dépôt');form.append(legend);
 const field=(label,control)=>{const l=el('label',label,'field');l.append(control);form.append(l);return control;};
 const title=field('Titre du document (obligatoire)',el('input'));title.required=true;title.maxLength=200;
 const choice=(label,options)=>{const s=el('select');for(const v of options){const o=el('option',v);o.value=v;s.append(o);}return field(label,s);};
 const origin=choice('Origine',ORIGINS),category=choice('Catégorie',CATEGORIES);category.value='Document';
 const date=field('Date de réception (facultative)',el('input'));date.type='date';date.max=today();
 const note=field('Description (facultative)',el('textarea'));note.maxLength=2000;note.rows=3;
 const submit=el('button','Préparer le dépôt','btn btn-primary');submit.type='submit';form.append(el('p','Une fiche par fichier. Après préparation, utilisez le bouton Joindre le fichier, puis confirmez la référence dans la liste de la page Documents. Les métadonnées et le fichier sont ensuite conservés sans écrasement.','hint'),submit);
 const list=el('div',undefined,'sigma-bib-list record-list');host.append(heading,lead,warning,toolbar,status,form,list);
 let nativeBase=null,items=[],writable=false;
 function resetDraft(){form.reset();category.value='Document';}
 function hideList(discard=false){
  items=[];nativeBase=null;writable=false;
  if(discard)resetDraft();
  list.replaceChildren();count.textContent='—';toggle();
 }
 function message(t){if(active())status.textContent=t;}
 function toggle(){form.hidden=!writable;for(const e of form.querySelectorAll('input,select,textarea,button'))e.disabled=ctl.busy||ctl.uncertain||!writable;refresh.disabled=ctl.busy||ctl.loading;}
 function display(){if(!active())return;list.replaceChildren();count.textContent=items.length+' document(s)';if(!items.length)list.append(el('p','Aucun document visible pour ce dossier.','hint'));for(const r of items){const article=el('article',undefined,'sigma-bib-item');const h=el('div',undefined,'sigma-bib-item-head');h.append(el('strong',r.Titre),el('span',r.Reference_Depot,'sigma-bib-ref'));article.append(h,el('p',[r.Origine,r.Categorie,'Reçu : '+fmtDate(r.Date_Reception,true)].filter(v=>typeof v==='string'&&v).join(' · '),'hint'));if(typeof r.Note==='string'&&r.Note)article.append(el('p',r.Note,'sigma-bib-note'));article.append(el('p','Préparé le '+fmtDate(r.Date_Depot)+(typeof r.Auteur_Email==='string'&&r.Auteur_Email?' par '+r.Auteur_Email:''),'hint'));
 const a=el('div',undefined,'sigma-bib-actions');const done=r.A_Fichier_ACL===true,pending=r.A_Fichier_ACL===false;const mayAttach=pending&&writable&&r.Auteur_Email===opts.actor();a.append(el('span',done?'Déposé':pending?'À joindre':'État indisponible',done?'sigma-bib-state done':'sigma-bib-state'));
 if((done||mayAttach)&&nativeBase){try{const link=el('a',done?'Ouvrir / télécharger':'Joindre le fichier','btn btn-light');link.href=nativeUrl(nativeBase,r.id);link.target='_blank';link.rel='noopener noreferrer';a.append(link);}catch{a.append(el('span','Ouvrir la page Pièces jointes du dossier (89), sélectionner le document et vérifier sa référence.','hint'));}}
 else if(done||mayAttach)a.append(el('span','Ouvrir la page Pièces jointes du dossier (89), sélectionner le document et vérifier sa référence.','hint'));
 article.append(a);list.append(article);}}
 // Les résultats et les liens ne deviennent visibles qu'après une lecture cohérente.
 // Une réponse ancienne ne doit jamais réafficher un dossier après une révocation.
 const visible=()=>active()&&!document.hidden;
 async function load(){
  if(!visible())return false;
  const seq=++ctl.seq,actor=opts.actor();ctl.loading=true;hideList();message('Actualisation des documents autorisés…');
  const current=()=>visible()&&seq===ctl.seq&&opts.actor()===actor;
  try{
   const [docs,ds]=await Promise.all([opts.api.fetchTable(TABLE),opts.api.fetchTable(DOSSIERS)]);
   if(!current())return false;
   const fresh=opts.rows(ds).find(d=>d.id===ctl.id);
   if(!fresh||!actor){hideList(true);message('Dossier inaccessible ou habilitation retirée.');return false;}
   const nextItems=selectRows(opts.rows(docs),ctl.id),nextWritable=opts.canWrite(fresh)===true;
   let nextBase=null;try{nextBase=await window.SigmaPJAccess.getLink(opts.api,PAGE,false);}catch{}
   if(!current())return false;
   items=nextItems;writable=nextWritable;nativeBase=nextBase;
   if(!writable)resetDraft();
   display();message('Le volet natif s’ouvre dans la page Documents. Vérifier la référence sélectionnée. En simulation « Voir en tant que », utiliser le menu de la même session plutôt qu’un nouvel onglet.');return true;
  }catch{if(current()){hideList(true);message('Documents indisponibles. Vérifier la connexion et les habilitations, puis actualiser.');}return false;}
  finally{if(active()&&seq===ctl.seq){ctl.loading=false;toggle();}}
 }
 function recheck(){if(visible()&&!ctl.busy&&!ctl.loading)load();}
 function suspend(){if(!active())return;++ctl.seq;ctl.loading=false;hideList();message('Actualisation nécessaire avant consultation.');}
 function onVisibility(){if(document.hidden)suspend();else recheck();}
 document.addEventListener('visibilitychange',onVisibility);
 window.addEventListener('focus',recheck);
 const interval=window.setInterval(recheck,RECHECK_MS);
 ctl.dispose=()=>{window.clearInterval(interval);document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('focus',recheck);};
 refresh.addEventListener('click',()=>{if(!visible()||ctl.busy||ctl.loading)return;ctl.uncertain=false;load();});
 form.addEventListener('submit',async e=>{e.preventDefault();if(!visible()||ctl.busy||ctl.loading||ctl.uncertain||!writable)return;let payload;try{payload=draft(ctl.id,{Titre:title.value,Origine:origin.value,Categorie:category.value,Date_Reception:date.value,Note:note.value});}catch(err){message(err.message);return;}ctl.busy=true;toggle();try{const fresh=opts.rows(await opts.api.fetchTable(DOSSIERS)).find(d=>d.id===ctl.id);if(!visible())return;if(!fresh||opts.canWrite(fresh)!==true){hideList(true);message('Dépôt refusé : vérifier les habilitations.');return;}
 let result;try{result=await opts.api.applyUserActions([['AddRecord',TABLE,null,payload]]);}catch{hideList(true);ctl.uncertain=true;message('Création refusée ou résultat incertain. Vérifier la liste après actualisation avant de recommencer. Aucun fichier envoyé.');return;}
 if(!active())return;const id=createdId(result);resetDraft();const loaded=await load();if(active()&&loaded===true)message(id?'Fiche préparée. Rechercher la référence PJ-'+String(id).padStart(6,'0')+' et cliquer sur Joindre le fichier.':'Fiche préparée ou résultat incertain. Vérifier la liste avant de recommencer.');if(!id||loaded!==true)ctl.uncertain=true;
 }catch{if(!active())return;hideList(true);message('Dépôt impossible : vérifier les habilitations.');}finally{ctl.busy=false;if(active()){toggle();if(visible()&&!writable&&!ctl.loading&&!ctl.uncertain)recheck();}}});
 load();
 }
 return {TABLE,DOSSIERS,PAGE,SECTION,FILE_COL,ORIGINS,CATEGORIES,canDeposit,receiptDate,draft,selectRows,nativeUrl,createdId,fmtDate,mount,clear};
});
