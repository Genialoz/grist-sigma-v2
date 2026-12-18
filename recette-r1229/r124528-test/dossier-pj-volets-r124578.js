/* SIGMA R12.45.78 TEST — sélection uniquement ; Grist effectue le dépôt natif et applique les ACL. */
(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else m.start(root);})(typeof window==='undefined'?globalThis:window,function(){'use strict';
 const TABLE='SIGMA_V2_DOSSIERS_DOCUMENTS_TEST';const idOK=x=>Number.isSafeInteger(x)&&x>0;
 function records(t){if(!t||!Array.isArray(t.id))throw Error('Table indisponible');return t.id.map((id,i)=>Object.fromEntries(Object.keys(t).map(k=>[k,k==='id'?id:t[k]?.[i]]))).filter(r=>idOK(r.id)&&idOK(r.Dossier)&&typeof r.Reference_Depot==='string'&&typeof r.Titre==='string'&&typeof r.Dossier_Libelle==='string');}
 function dossiers(rows){return [...new Map(rows.map(r=>[r.Dossier,r.Dossier_Libelle])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'fr'));}
 function chosen(rows,id,dossier){return rows.find(r=>r.id===id&&r.Dossier===dossier)||null;}
 // Serialize native selection requests. A newer request always clears/replaces an older one.
 function createLink(grist){let queue=Promise.resolve(),version=0;return function select(id,move=false){const seq=++version;const work=async()=>{if(seq!==version)return false;try{await grist.setSelectedRows(idOK(id)?[id]:[]);if(seq!==version)return false;if(idOK(id)&&move)await grist.setCursorPos({rowId:id});return seq===version;}catch{try{await grist.setSelectedRows([]);}catch{}return false;}};queue=queue.then(work,work);return queue;};}
 function start(win){const doc=win.document,$=id=>doc.getElementById(id),g=win.grist;if(!g){$('status').textContent='Ouvrir dans Grist.';return;}
  const link=createLink(g);let rows=[],scope=null,selected=null,suggested=null,nativeId=null,seq=0,loading=false,pending=false,manual=false;
  const el=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
  function render(){
   const s=$('dossier');s.replaceChildren();let opt=el('option','Sélectionner un dossier');opt.value='';s.append(opt);
   for(const [id,label] of dossiers(rows)){opt=el('option',label);opt.value=String(id);s.append(opt);}
   s.value=scope?String(scope):'';s.disabled=loading||!rows.length;
   const list=$('rows');list.replaceChildren();const visible=rows.filter(r=>r.Dossier===scope).sort((a,b)=>Number(b.id===suggested)-Number(a.id===suggested)||b.id-a.id);$('count').textContent=String(visible.length);
   for(const r of visible){const wrap=el('article',undefined,'doc'+(r.id===selected||r.id===suggested?' selected':''));const content=el('div');content.append(el('h3',r.Titre),el('p',r.Reference_Depot,'ref'),el('p',[r.Origine,r.Categorie].filter(x=>typeof x==='string').join(' · '),'muted'));if(r.id===suggested&&r.id!==selected)content.append(el('p','Document à vérifier et sélectionner','muted'));
    const controls=el('div',undefined,'doc-actions');const state=r.A_Fichier_ACL===true?'Déposé':r.A_Fichier_ACL===false?'À joindre':'État indisponible';controls.append(el('span',state,'state '+(r.A_Fichier_ACL===true?'done':r.A_Fichier_ACL===false?'pending':'invalid')));
    const b=el('button',r.id===selected?'Sélectionné':r.A_Fichier_ACL===true?'Voir le fichier':'Sélectionner le dépôt','secondary');b.type='button';b.disabled=loading||typeof r.A_Fichier_ACL!=='boolean';b.setAttribute('aria-pressed',String(r.id===selected));b.onclick=()=>{manual=true;selected=r.id;suggested=null;refresh(true);};controls.append(b);wrap.append(content,controls);list.append(wrap);}
   if(!visible.length)list.append(el('p','Aucun document visible pour ce dossier.'));
   const r=chosen(rows,selected,scope),hint=chosen(rows,suggested,scope);$('reference').textContent=r?r.Reference_Depot+' — '+r.Titre:hint?'À sélectionner : '+hint.Reference_Depot+' — '+hint.Titre:'Aucun document sélectionné';$('refresh').disabled=loading;
  }
  async function refresh(move=false){
   if(doc.hidden)return;const token=++seq;const wanted=selected;const wantedScope=scope;const hint=suggested;loading=true;rows=[];render();$('status').textContent='Vérification des documents autorisés…';
   // Clear the native panel before changing target. Keep a still-current panel steady on ordinary refreshes.
   if(wanted!==nativeId||wanted===null){nativeId=null;const cleared=await link(null);if(token!==seq)return;if(!cleared){selected=null;rows=[];loading=false;render();$('status').textContent='Impossible de vider le volet natif. Ne pas agir dans la fiche ; actualiser.';return;}}
   try{
    const fresh=records(await g.docApi.fetchTable(TABLE));if(token!==seq||doc.hidden)return;
    const h=fresh.find(x=>x.id===hint&&x.Dossier===wantedScope);scope=wantedScope;
    if((hint&&!h)||!fresh.some(x=>x.Dossier===scope))scope=null;
    const r=chosen(fresh,wanted,scope);selected=r&&typeof r.A_Fichier_ACL==='boolean'?r.id:null;suggested=h?h.id:null;
    if(selected!==nativeId||move){const ok=await link(selected,move&&selected!==null);if(token!==seq)return;nativeId=ok?selected:null;if(!ok){selected=null;rows=[];scope=null;suggested=null;loading=false;render();$('status').textContent='Liaison indisponible. Ne pas agir dans la fiche native ; actualiser.';return;}}
    rows=fresh;loading=false;render();const current=chosen(rows,selected,scope);$('status').textContent=current?(current.A_Fichier_ACL===true?'Déposé : vérifiez la référence '+current.Reference_Depot+' dans le volet Pièce jointe, puis cliquez sur le fichier pour l’ouvrir ou le télécharger.':'À joindre : vérifiez la référence '+current.Reference_Depot+' dans le volet Pièce jointe, puis cliquez sur le trombone si vous êtes autorisé à déposer. Attendez l’affichage du nom du fichier, puis actualisez si nécessaire.'):suggested?'Cliquez sur Sélectionner le dépôt ou Voir le fichier pour confirmer le document proposé.':'Choisissez un signalement puis sélectionnez un document pour afficher sa pièce jointe.';
   }catch{if(token!==seq)return;rows=[];selected=null;suggested=null;scope=null;nativeId=null;await link(null);if(token!==seq)return;loading=false;render();$('status').textContent='Accès indisponible. Actualisez après contrôle des habilitations.';}
  }
  function suspend(){++seq;rows=[];nativeId=null;loading=false;render();$('status').textContent='Actualisation nécessaire.';link(null);}
  $('dossier').onchange=()=>{manual=true;scope=Number($('dossier').value)||null;selected=null;suggested=null;refresh();};$('refresh').onclick=()=>refresh();
  g.ready({requiredAccess:'full',allowSelectBy:true});
  // An anchor can fall back to another cursor when a row is inaccessible. Never use an initial cursor to arm the file pane automatically.
  // Only explicit selection; an initial Grist cursor is never treated as a requested deposit.
  g.onRecord(()=>{});
  win.addEventListener('message',e=>{const m=win.SigmaPJLocal?.accept(win,e);if(!m)return;manual=true;selected=null;suggested=null;scope=null;if(m.action==='select'){scope=m.dossier;suggested=m.id;}refresh();});
  g.onRecords(()=>{if(!pending){pending=true;win.setTimeout(()=>{pending=false;if(!doc.hidden&&!loading)refresh();},150);}});
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)suspend();else refresh();});win.addEventListener('focus',()=>{if(!loading)refresh();});win.setInterval(()=>{if(!doc.hidden&&!loading)refresh();},60000);
  if(!loading)refresh();
 }
 return {TABLE,records,dossiers,chosen,createLink,start};});
