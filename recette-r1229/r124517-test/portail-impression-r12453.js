/* SIGMA R12.45.3 TEST — copies locales non signées. Aucune écriture ni service de conversion. */
(function(root){'use strict';
let busy=false;
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
function clear(){document.getElementById('sigma-print-area')?.remove();document.body.classList.remove('sigma-printing');}
function equivalent(a,b,same,kind){return same(a,b)&&a.title===b.title&&a.response===b.response&&(!['receipt','packet'].includes(kind)||Boolean(a.response)&&JSON.stringify(a.stamp??null)===JSON.stringify(b.stamp??null))&&(kind!=='history'||a.role==='at'&&a.history===b.history);}
async function run({kind,expected,read,current,same,appendReceipt,reference=false,alive=()=>true}){
 if(!alive()||reference&&(kind!=='document'||expected?.role!=='declarant')||busy||expected?.drift&&kind==='packet'||!['document','receipt','packet','history'].includes(kind))throw Error('Impression indisponible.');
 busy=true;clear();try{
  // Relecture de la projection seule ; jamais d'accès à une table métier directe.
  const fresh=await read();
  if(!alive())throw Error('Accès modifié.');
  if(!equivalent(fresh,expected,same,kind)||!equivalent(current(),fresh,same,kind)||!root.SigmaRedaction?.render)throw Error('Document modifié ou indisponible.');
  const area=el('article');area.id='sigma-print-area';if(kind==='document'&&fresh.role==='declarant')area.className='sigma-print-cr-reference';area.setAttribute('aria-hidden','true');
  const head=el('section');head.className='sigma-print-heading';head.append(el('h1',kind==='receipt'?'Justificatif de dépôt — non signé':kind==='packet'?'Document et réponse déposée — non signés':kind==='history'?'Historique officiel des suites AT — copie de consultation':fresh.role==='at'?'Rapport transmis — copie non signée':'Compte rendu transmis — copie non signée'),el('p','SIGMA · CONFIDENTIEL · TEST'),el('p',fresh.ref+' · Version document '+(kind==='receipt'?(fresh.responseVersion??fresh.version):fresh.version)+(fresh.role==='at'&&(!fresh.drift||kind==='receipt')?' · Suite V'+fresh.cycle:'')));
  area.append(head);
  if(['document','packet'].includes(kind)){
   const H=root.SigmaEmpreinteDocument;
   let digest='';try{if(H)digest=await H.fingerprint(fresh);}catch{/* Impression non signée toujours disponible. */}
   if(reference&&!digest)throw Error('Empreinte de référence indisponible.');
   if(!alive()||!equivalent(current(),fresh,same,kind))throw Error('Accès modifié.');
   // Une empreinte du texte source n'est pas une empreinte binaire du PDF.
   const note=el('p',digest?'Empreinte du contenu source — '+H.FORMAT+' · SHA-256 : '+digest:'Empreinte du contenu source indisponible.');note.style.overflowWrap='anywhere';head.append(note,el('p','Repère de rapprochement uniquement : ne certifie ni le fichier PDF, ni l’identité, ni une signature.'));
  }
  if(kind==='packet'){
   const content=el('section');content.append(el('h2',fresh.role==='at'?'Rapport transmis':'Compte rendu transmis'));const text=el('div');root.SigmaRedaction.render(text,fresh.text);content.append(text);area.append(content);
   const body=el('section');body.append(el('h2','Réponse déposée pour cette version'));appendReceipt(body,fresh);area.append(body,el('p','Copie de consultation et du dépôt enregistré. Ne constitue ni une signature, ni une validation authentifiée, ni une preuve d’intégration au circuit métier.'));
  }else if(kind==='history'){
   if(fresh.role!=='at'||!root.SigmaATCycle||!root.SigmaATMissionUI)throw Error('Historique indisponible.');
   const h=root.SigmaATCycle.history(fresh.history);if(!h.suites.length)throw Error('Aucun historique officiel.');const content=el('section');root.SigmaATCycle.append(content,h,root.SigmaATMissionUI);for(const d of content.querySelectorAll('details'))d.open=true;area.append(content,el('p','Cette copie reproduit les suites officielles et demandes de rectification visibles pour cette mission au moment de la relecture. Elle ne contient pas les brouillons ni le dépôt non intégré.'));
  }else if(kind==='receipt'){
   if(!fresh.response)throw Error('Aucun dépôt confirmé.');
   const body=el('section');appendReceipt(body,fresh);area.append(body,el('p','Ce justificatif reproduit le dépôt enregistré pour cette invitation. Il ne prouve pas l’identité du porteur du lien, ne constitue pas une signature ni une décision authentifiée et ne confirme pas son intégration au circuit métier.'));
  }else{
   const content=el('section');root.SigmaRedaction.render(content,fresh.text);area.append(content,el('p','Copie de consultation non signée. Ne constitue pas un document signé ni une preuve de validation.'));
  }
  area.append(el('p','Document confidentiel : conserver et partager uniquement dans le cadre autorisé. Une copie imprimée ou enregistrée localement ne peut pas être révoquée par SIGMA.'));
  if(!alive()||!equivalent(current(),fresh,same,kind))throw Error('Accès modifié.');
  // Relecture finale pour chaque type de copie, après toute attente asynchrone.
  const after=await read();
  if(!alive()||!equivalent(after,fresh,same,kind)||!equivalent(current(),after,same,kind))throw Error('Version ou accès modifié.');
  document.body.append(area);document.body.classList.add('sigma-printing');
  root.print();
 }finally{clear();busy=false;}
}
root.addEventListener('pagehide',clear);root.addEventListener('afterprint',clear);
root.SigmaPortailImpression=Object.freeze({run,clear});
})(window);
