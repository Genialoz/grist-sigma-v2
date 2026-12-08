/* SIGMA R12.41.1 TEST — copies locales non signées. Aucune écriture ni service de conversion. */
(function(root){'use strict';
let busy=false;
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
function clear(){document.getElementById('sigma-print-area')?.remove();document.body.classList.remove('sigma-printing');}
function equivalent(a,b,same,kind){return same(a,b)&&a.title===b.title&&a.response===b.response&&(kind!=='receipt'||Boolean(a.response)&&JSON.stringify(a.stamp??null)===JSON.stringify(b.stamp??null));}
async function run({kind,expected,read,current,same,appendReceipt}){
 if(busy||!['document','receipt'].includes(kind))throw Error('Impression indisponible.');
 busy=true;clear();try{
  // Relecture de la projection seule ; jamais d'accès à une table métier directe.
  const fresh=await read();
  if(!equivalent(fresh,expected,same,kind)||!equivalent(current(),fresh,same,kind)||!root.SigmaRedaction?.render)throw Error('Document modifié ou indisponible.');
  const area=el('article');area.id='sigma-print-area';area.setAttribute('aria-hidden','true');
  const head=el('section');head.className='sigma-print-heading';head.append(el('h1',kind==='receipt'?'Justificatif de dépôt — non signé':fresh.role==='at'?'Rapport transmis — copie non signée':'Compte rendu transmis — copie non signée'),el('p','SIGMA · CONFIDENTIEL · TEST'),el('p',fresh.ref+' · Version document '+fresh.version+(fresh.role==='at'?' · Suite V'+fresh.cycle:'')));
  area.append(head);
  if(kind==='receipt'){
   if(!fresh.response)throw Error('Aucun dépôt confirmé.');
   const body=el('section');appendReceipt(body,fresh);area.append(body,el('p','Ce justificatif reproduit le dépôt enregistré pour cette invitation. Il ne prouve pas l’identité du porteur du lien, ne constitue pas une signature ni une décision authentifiée et ne confirme pas son intégration au circuit métier.'));
  }else{
   const content=el('section');root.SigmaRedaction.render(content,fresh.text);area.append(content,el('p','Copie de consultation non signée. Ne constitue pas un document signé ni une preuve de validation.'));
  }
  area.append(el('p','Document confidentiel : conserver et partager uniquement dans le cadre autorisé. Une copie imprimée ou enregistrée localement ne peut pas être révoquée par SIGMA.'));
  if(!equivalent(current(),fresh,same,kind))throw Error('Accès modifié.');
  document.body.append(area);document.body.classList.add('sigma-printing');
  root.print();
 }finally{clear();busy=false;}
}
root.addEventListener('pagehide',clear);root.addEventListener('afterprint',clear);
root.SigmaPortailImpression=Object.freeze({run,clear});
})(window);
