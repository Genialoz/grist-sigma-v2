/* SIGMA R12.45.95 TEST — sélection uniquement ; Grist effectue le dépôt natif et applique les ACL. */
(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else m.start(root);})(typeof window==='undefined'?globalThis:window,function(){'use strict';
 const TABLE='SIGMA_V2_DOSSIERS_DOCUMENTS_TEST';const idOK=x=>Number.isSafeInteger(x)&&x>0;
 function records(t){if(!t||!Array.isArray(t.id))throw Error('Table indisponible');return t.id.map((id,i)=>Object.fromEntries(Object.keys(t).map(k=>[k,k==='id'?id:t[k]?.[i]]))).filter(r=>idOK(r.id)&&idOK(r.Dossier)&&typeof r.Reference_Depot==='string'&&typeof r.Titre==='string'&&typeof r.Dossier_Libelle==='string');}
 function dossiers(rows){return [...new Map(rows.map(r=>[r.Dossier,r.Dossier_Libelle])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'fr'));}
 function chosen(rows,id,dossier){return rows.find(r=>r.id===id&&r.Dossier===dossier)||null;}
 // Native linking is serialized. Cursor movement can trigger Grist events; publish the
 // explicit selection AFTER the cursor has settled. A superseded operation clears its link.
 function createLink(grist){let queue=Promise.resolve(),version=0;return function select(id,move=false){const seq=++version;const work=async()=>{if(seq!==version)return false;try{if(idOK(id)&&move){await grist.setCursorPos({rowId:id});if(seq!==version)return false;}await grist.setSelectedRows(idOK(id)?[id]:[]);return seq===version;}catch{try{await grist.setSelectedRows([]);}catch{}return false;}};queue=queue.then(work,work);return queue;};}
 function start(win){const doc=win.document,$=id=>doc.getElementById(id),g=win.grist;if(!g){$('status').textContent='Ouvrir dans Grist.';return;}
  const link=createLink(g);let rows=[],scope=null,selected=null,suggested=null,nativeId=undefined,wanted=null,revision=0,dataRevision=0,loading=false,pending=false,forceMove=false,manual=false,timer=null,rendered=null;
  const el=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
  function render(){
   // Do not replace identical controls on background refresh/focus: a click may already be in progress.
   const signature=JSON.stringify([scope,selected,suggested,rows.map(r=>[r.id,r.Dossier,r.Dossier_Libelle,r.Titre,r.Reference_Depot,r.Origine,r.Categorie,r.A_Fichier_ACL])]);
   if(signature===rendered)return;rendered=signature;
   const s=$('dossier');s.replaceChildren();let opt=el('option','Sélectionner un dossier');opt.value='';s.append(opt);
   for(const [id,label] of dossiers(rows)){opt=el('option',label);opt.value=String(id);s.append(opt);}
   s.value=scope?String(scope):'';s.disabled=!rows.length;
   const list=$('rows');list.replaceChildren();const visible=rows.filter(r=>r.Dossier===scope).sort((a,b)=>Number(b.id===suggested)-Number(a.id===suggested)||b.id-a.id);$('count').textContent=String(visible.length);
   for(const r of visible){const wrap=el('article',undefined,'doc'+(r.id===selected||r.id===suggested?' selected':''));const content=el('div');content.append(el('h3',r.Titre),el('p',r.Reference_Depot,'ref'),el('p',[r.Origine,r.Categorie].filter(x=>typeof x==='string').join(' · '),'muted'));if(r.id===suggested&&r.id!==selected)content.append(el('p','Document à vérifier et sélectionner','muted'));
    const controls=el('div',undefined,'doc-actions');const state=r.A_Fichier_ACL===true?'Déposé':r.A_Fichier_ACL===false?'À joindre':'État indisponible';controls.append(el('span',state,'state '+(r.A_Fichier_ACL===true?'done':r.A_Fichier_ACL===false?'pending':'invalid')));
    const b=el('button',r.id===selected?'Sélectionné':r.A_Fichier_ACL===true?'Voir le fichier':'Sélectionner le dépôt','secondary');b.type='button';b.disabled=typeof r.A_Fichier_ACL!=='boolean';b.setAttribute('aria-pressed',String(r.id===selected));b.onclick=()=>{manual=true;wanted=r.id;selected=null;suggested=null;revision++;invalidateLink();render();request(true);};controls.append(b);wrap.append(content,controls);list.append(wrap);}
   if(!visible.length)list.append(el('p','Aucun document visible pour ce dossier.'));
   const r=chosen(rows,selected,scope),hint=chosen(rows,suggested,scope);$('reference').textContent=r?r.Reference_Depot+' — '+r.Titre:hint?'À sélectionner : '+hint.Reference_Depot+' — '+hint.Titre:'Aucun document sélectionné';$('refresh').disabled=false;
  }
  // One fetch/link operation at a time. Background signals are coalesced; explicit
  // choices invalidate in-flight results. Never infer an armed document from a cursor.
  function request(move=false){pending=true;forceMove=forceMove||move;if(!loading&&!doc.hidden)void drain();}
  function schedule(){if(timer!==null)return;timer=win.setTimeout(()=>{timer=null;if(!doc.hidden)request();},150);}
  function status(message){$('status').textContent=message;}
  function invalidateLink(){nativeId=undefined;status('Vérification des documents autorisés…');void link(null);}
  function reset(){rows=[];selected=null;wanted=null;suggested=null;scope=null;nativeId=undefined;render();}
  async function drain(){
   if(loading||doc.hidden)return;loading=true;
   try{
    while(pending&&!doc.hidden){
     pending=false;const move=forceMove;forceMove=false;const token=revision;const target=wanted;const targetScope=scope;const hint=suggested;
     const current=()=>token===revision&&!doc.hidden;
     // Close the previous link before authorizing a different target (or no target).
     if(target!==nativeId||target===null&&move){nativeId=undefined;const cleared=await link(null);if(!current())continue;if(!cleared){reset();status('Impossible de vider le volet natif. Ne pas agir dans la fiche ; actualiser.');continue;}nativeId=null;}
     status('Vérification des documents autorisés…');
     try{
      const readRevision=dataRevision;const fresh=records(await g.docApi.fetchTable(TABLE));if(!current())continue;
      // A data event during a read can invalidate that snapshot (e.g. a revocation).
      if(readRevision!==dataRevision){pending=true;forceMove=forceMove||move;continue;}
      const h=fresh.find(x=>x.id===hint);const nextScope=h&&!manual?h.Dossier:targetScope;
      const validScope=fresh.some(x=>x.Dossier===nextScope)?nextScope:null;
      const r=chosen(fresh,target,validScope);const next=r&&typeof r.A_Fichier_ACL==='boolean'?r.id:null;
      if(next!==nativeId||move){
       // A target is always taken from a fresh server-filtered response, never from a cached row.
       const ok=await link(next,move&&next!==null);if(!current()){nativeId=undefined;await link(null);continue;}
       if(!ok){reset();status('Liaison indisponible. Ne pas agir dans la fiche native ; actualiser.');continue;}
       nativeId=next;
      }
      scope=validScope;selected=next;wanted=next;suggested=h&&!manual?h.id:null;rows=fresh;render();
      const item=chosen(rows,selected,scope);status(item?(item.A_Fichier_ACL===true?'Déposé : vérifiez la référence '+item.Reference_Depot+' dans le volet Pièce jointe, puis cliquez sur le fichier pour l’ouvrir ou le télécharger.':'À joindre : vérifiez la référence '+item.Reference_Depot+' dans le volet Pièce jointe, puis cliquez sur le trombone si vous êtes autorisé à déposer. Attendez l’affichage du nom du fichier, puis actualisez si nécessaire.'):target!==null?'Document indisponible ou accès retiré. Choisissez un document autorisé.':suggested?'Cliquez sur Sélectionner le dépôt ou Voir le fichier pour confirmer le document proposé.':'Choisissez un signalement puis sélectionnez un document pour afficher sa pièce jointe.');
     }catch{
      if(!current())continue;reset();await link(null);if(!current())continue;status('Accès indisponible. Actualisez après contrôle des habilitations.');
     }
    }
   }finally{loading=false;if(pending&&!doc.hidden)void drain();}
  }
  function suspend(){revision++;pending=false;forceMove=false;rows=[];selected=null;nativeId=undefined;render();status('Actualisation nécessaire.');void link(null);}
  $('dossier').onchange=()=>{manual=true;scope=Number($('dossier').value)||null;selected=null;wanted=null;suggested=null;revision++;invalidateLink();render();request();};$('refresh').onclick=()=>request();
  g.ready({requiredAccess:'full',allowSelectBy:true});
  // An anchor can fall back to another cursor when a row is inaccessible. Never arm it automatically.
  g.onRecord(r=>{if(manual)return;const id=idOK(r?.id)?r.id:null;if(id!==suggested){suggested=id;scope=null;selected=null;wanted=null;revision++;request();}});
  g.onRecords(()=>{dataRevision++;schedule();});
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)suspend();else request(wanted!==null);});win.addEventListener('focus',schedule);win.setInterval(()=>{if(!doc.hidden)request();},60000);
  // Explicitly clear any default native link on initialization, before handling a suggestion.
  request();
 }
 return {TABLE,records,dossiers,chosen,createLink,start};});
