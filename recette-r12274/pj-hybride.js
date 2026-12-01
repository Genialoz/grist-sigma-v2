'use strict';
const CATEGORIES=['Convention / avenant','Organisation de la cellule','Bilan / statistiques','Formation','Consigne / modèle','Autre document administratif'];
const validId=x=>Number.isSafeInteger(x)&&x>0;
function ids(v){if(!Array.isArray(v))return [];return (v[0]==='L'?v.slice(1):v[0]==='r'&&v[1]==='_grist_Attachments'&&Array.isArray(v[2])?v[2]:v).filter(validId);}
function records(t){if(!t||!Array.isArray(t.id))throw Error('Table inaccessible');return t.id.map((id,i)=>Object.fromEntries(Object.keys(t).map(k=>[k,k==='id'?id:t[k][i]])));}
function directions(r){if(!r||r.Eligible_ACL!==true)return [];return [r.Envoi_RC_UI===true?'RC vers AN':null,r.Envoi_AN_UI===true?'AN vers RC':null].filter(Boolean);}
/* Préparation uniquement : aucune requête, aucun jeton, aucune écriture. */
function eligibleRecipients(scopes){
 if(!Array.isArray(scopes))return [];
 const idCounts=new Map(),cellCounts=new Map();
 for(const r of scopes){if(!r||r.Eligible_ACL!==true)continue;if(validId(r.id))idCounts.set(r.id,(idCounts.get(r.id)||0)+1);if(validId(r.Cellule))cellCounts.set(r.Cellule,(cellCounts.get(r.Cellule)||0)+1);}
 return scopes.filter(r=>r&&r.Eligible_ACL===true&&r.Envoi_AN_UI===true&&validId(r.id)&&validId(r.Cellule)&&idCounts.get(r.id)===1&&cellCounts.get(r.Cellule)===1)
 .map(r=>({id:r.id,cell:r.Cellule,label:typeof r.Libelle==='string'&&r.Libelle.trim()?r.Libelle.trim():'Cellule de test'}))
 .sort((a,b)=>a.label.localeCompare(b.label,'fr')||a.id-b.id);
}
function prepareDistribution(scopes,mode,selection=[]){
 const available=eligibleRecipients(scopes);
 if(mode==='all')return available;
 if(mode!=='selection'||!Array.isArray(selection)||selection.some(x=>!validId(x)))throw Error('Sélection invalide');
 const wanted=new Set(selection);
 if([...wanted].some(id=>!available.some(r=>r.id===id)))throw Error('Destinataire non autorisé ou devenu indisponible');
 return available.filter(r=>wanted.has(r.id));
}
const PROBE={scope:'SIGMA_V2_PJ_PROBE_PERIMETRES_TEST',docs:'SIGMA_V2_PJ_PROBE_DOCUMENTS_TEST'};
const ADMIN={scope:'SIGMA_V2_PJ_ADMIN_PERIMETRES_TEST',docs:'SIGMA_V2_PJ_ADMIN_DOCUMENTS_TEST'};
function makeDraft(scope,title,note,admin=false,direction='',category=''){
 if(!validId(scope)||typeof title!=='string'||!title.trim()||title.trim().length>200||typeof note!=='string'||note.length>2000)throw Error('Saisie invalide');
 const r={Perimetre:scope,Titre:title.trim(),Note:note.trim()};
 if(admin){if(!['RC vers AN','AN vers RC'].includes(direction)||!CATEGORIES.includes(category))throw Error('Catégorie ou sens invalide');Object.assign(r,{Sens:direction,Categorie:category});}
 return r;
}
function state(r){const n=ids(r.Fichier).length;return n===0?'pending':n===1?'done':'invalid';}
function visibleScopes(rows,admin){return rows.filter(r=>validId(r.id)&&(admin?r.Eligible_ACL===true:r.Valide_ACL===true));}
function createdRowId(result){const ids=result?.retValues;return Array.isArray(ids)&&ids.length===1&&validId(ids[0])?ids[0]:null;}
function visibleRows(rows,scope,filter=''){if(!validId(scope))return [];return rows.filter(r=>validId(r.id)&&r.Perimetre===scope&&(!filter||state(r)===filter)).sort((a,b)=>b.id-a.id);}
if(typeof module!=='undefined')module.exports={ids,records,directions,eligibleRecipients,prepareDistribution,makeDraft,state,visibleScopes,visibleRows,createdRowId,CATEGORIES,PROBE,ADMIN};
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);const admin=new URLSearchParams(location.search).get('mode')==='admin';const config=admin?ADMIN:PROBE;
 let scopes=[],rows=[],busy=false,uncertain=false,ready=false,selection=new Set(),selectedId=null,formOpen=false,linkStatus="";
 $('heading').textContent=admin?'Échanges administratifs':'Mes documents — TEST';$('subtitle').textContent=admin?'RC ↔ ADMINISTRATION MÉTIER':'ÉCHANGES DOCUMENTAIRES FICTIFS';$('admin-fields').hidden=!admin;
 function status(msg,error=false){$('status').textContent=msg;$('status').classList.toggle('error',error);}
 function el(tag,text){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;}
 function opt(s,v,label){const o=el('option',label);o.value=String(v);s.append(o);}
 function current(){return scopes.find(x=>x.id===Number($('scope').value));}
 function distribution(){const available=admin?eligibleRecipients(scopes):[];$('distribution').hidden=!available.length;selection=new Set([...selection].filter(id=>available.some(r=>r.id===id)));const list=$('distribution-recipients');list.replaceChildren();const all=$('distribution-mode').value==='all';list.hidden=all;
  if(!all)for(const r of available){const l=el('label');l.className='check recipient';const i=el('input');i.type='checkbox';i.checked=selection.has(r.id);i.onchange=()=>{i.checked?selection.add(r.id):selection.delete(r.id);summary();};l.append(i,el('span',r.label));list.append(l);} summary();}
 function summary(){const planned=admin?prepareDistribution(scopes,$('distribution-mode').value,[...selection]):[];$('distribution-count').textContent=String(planned.length);$('distribution-preview').replaceChildren(...planned.map(r=>el('li',r.label)));}
 function chosen(){return visibleRows(rows,current()?.id,$('filter').value).find(x=>x.id===selectedId);}
 function renderSelected(){const x=chosen();$('selected-reference').textContent=x?(x.Reference_Depot||'Référence '+x.id)+' — '+(x.Titre||'Sans intitulé'):'Aucun document sélectionné';$('selected-hint').textContent=x?((state(x)==='pending'?'À joindre : cliquer sur le trombone à droite.':'Pièce jointe : ouvrir ou télécharger à droite.')+' Vérifier la référence native. '+linkStatus):'Sélectionner un document dans l’historique pour afficher sa pièce jointe à droite.';$('sync').hidden=!x;$('sync').disabled=busy||!ready;}
 async function syncNative(){const x=chosen();linkStatus='';try{if(typeof grist.setSelectedRows!=='function')throw Error('Liaison indisponible');await grist.setSelectedRows(x?[x.id]:[]);if(x&&typeof grist.setCursorPos==='function')await grist.setCursorPos({rowId:x.id});linkStatus=x?'Sélection demandée à Grist.':'';}catch(e){linkStatus='Synchronisation indisponible : actualiser et vérifier la référence avant toute action.';}renderSelected();}
 function render(){const r=current(),allowed=admin?directions(r):r?['test']:[],old=$('direction').value;$('direction').replaceChildren();for(const d of allowed)opt($('direction'),d,d);if(allowed.includes(old))$('direction').value=old;$('form').hidden=!formOpen||!allowed.length;$('new-draft').disabled=busy||uncertain||!ready||!allowed.length;$('new-draft').textContent=formOpen?'Replier le dépôt':'+ Nouveau dépôt';$('scope-hint').textContent=r?(admin?(allowed.length?'Transmission de TEST autorisée.':'Consultation seulement.'):'Dépôt réservé au compte habilité en écriture. Les ACL contrôlent la création.'):'Aucun périmètre actif sélectionné.';$('send').disabled=busy||uncertain||!ready||!allowed.length;$('scope').disabled=busy||!scopes.length;const list=visibleRows(rows,r?.id,$('filter').value);$('count').textContent=String(list.length);$('rows').replaceChildren();for(const x of list){const wrap=el('article');wrap.className='doc'+(x.id===selectedId?' selected':'');const content=el('div');const h=el('h3',x.Titre||'Sans intitulé');const ref=el('p',x.Reference_Depot||'Référence '+x.id);ref.className='ref';const info=el('p',[x.Sens,x.Categorie,x.Auteur_Email].filter(v=>typeof v==='string'&&v).join(' · '));info.className='muted';content.append(h,ref,info);if(typeof x.Note==='string'&&x.Note)content.append(el('p',x.Note));const s=state(x),tag=el('span',s==='done'?'Déposé':s==='pending'?'À joindre':'À vérifier');tag.className='state '+s;const controls=el('div');controls.className='doc-actions';const b=el('button',x.id===selectedId?'Sélectionné':s==='pending'?'Joindre le fichier':'Voir la pièce');b.type='button';b.className='secondary';b.setAttribute('aria-pressed',String(x.id===selectedId));b.disabled=busy||!ready;b.onclick=()=>run(async()=>{selectedId=x.id;await syncNative();});controls.append(tag,b);wrap.append(content,controls);$('rows').append(wrap);}if(!list.length)$('rows').append(el('p','Aucun dépôt visible pour ce périmètre.'));renderSelected();distribution();}
 async function refresh(){ready=false;const old=$('scope').value;scopes=[];rows=[];render();const [a,b]=await Promise.all([grist.docApi.fetchTable(config.scope),grist.docApi.fetchTable(config.docs)]);scopes=visibleScopes(records(a),admin);rows=records(b);$('scope').replaceChildren();opt($('scope'),'','Sélectionner');for(const r of scopes)opt($('scope'),r.id,r.Libelle||'Périmètre fictif');if(scopes.some(r=>String(r.id)===old))$('scope').value=old;else if(scopes.length===1)$('scope').value=String(scopes[0].id);ready=true;if(!chosen())selectedId=null;render();await syncNative();status(`${scopes.length} périmètre(s) actif(s) visible(s).`);}
 async function prepare(){const r=current();if(!r||!$('confirm-fake').checked)throw Error('Saisie incomplète');const fields=makeDraft(r.id,$('title').value,$('note').value,admin,$('direction').value,$('category').value);const fresh=visibleScopes(records(await grist.docApi.fetchTable(config.scope)),admin).find(x=>x.id===r.id);if(!fresh||(admin&&!directions(fresh).includes(fields.Sens)))throw Error('Habilitation retirée');
  // Only metadata; no Fichier, no Auteur_Email, no Date_Action, no token.
  let result;try{result=await grist.docApi.applyUserActions([['AddRecord',config.docs,null,fields]]);}catch(e){uncertain=true;status('Création refusée ou résultat incertain. Aucun fichier envoyé. Vérifier la table native avant de recommencer, puis Actualiser.',true);return;}
  $('title').value='';$('note').value='';$('confirm-fake').checked=false;formOpen=false;selectedId=createdRowId(result);$('filter').value='';try{await refresh();status(chosen()?'Dépôt préparé. Vérifier la référence à droite puis joindre un seul TXT fictif.':'Dépôt préparé. Sélectionner la nouvelle référence dans l’historique avant de joindre le fichier.');}catch(e){uncertain=true;status('Dépôt préparé, actualisation impossible. Vérifier la table native avant de recommencer.',true);}}
 async function run(fn){if(busy)return;busy=true;for(const e of document.querySelectorAll('button,input,textarea,select'))e.disabled=true;try{await fn();}catch(e){ready=false;scopes=[];rows=[];selectedId=null;await syncNative();$('scope').replaceChildren();opt($('scope'),'','Sélectionner');status('Action refusée ou erreur Grist. Contrôler les habilitations puis Actualiser.',true);}finally{busy=false;for(const e of document.querySelectorAll('button,input,textarea,select'))e.disabled=false;render();}}
 $('category').replaceChildren();opt($('category'),'','Sélectionner');for(const c of CATEGORIES)opt($('category'),c,c);$('scope').onchange=()=>run(async()=>{selectedId=null;await syncNative();});$('filter').onchange=()=>run(async()=>{if(!chosen())selectedId=null;await syncNative();});$('new-draft').onclick=()=>{formOpen=!formOpen;render();if(formOpen)$('title').focus();};$('cancel-draft').onclick=()=>{formOpen=false;render();};$('sync').onclick=()=>run(syncNative);$('distribution-mode').onchange=distribution;
 $('refresh').onclick=()=>run(async()=>{if(uncertain&&!confirm('As-tu vérifié la table native avant de recommencer ?'))return;uncertain=false;selection.clear();await refresh();});$('form').onsubmit=e=>{e.preventDefault();if(!uncertain&&ready)run(prepare);};
 if(typeof grist==='undefined')status('Ouvrir cette page dans le document Grist TEST.',true);else{grist.ready({requiredAccess:'full',allowSelectBy:true});run(refresh);grist.onRecords(()=>{if(!busy&&!uncertain)run(refresh);});}
}
