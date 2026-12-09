/* SIGMA R12.45.4 TEST — copie de référence du CR publié, non signée. */
(function(root){'use strict';
let generation=0;root.addEventListener('pagehide',()=>{generation++;});
function mount(host,{expected,read,alive=()=>true}){
 const H=root.SigmaEmpreinteDocument,I=root.SigmaPortailImpression;
 if(!H||!I||expected?.role!=='declarant')return;
 try{H.canonical(expected);}catch{return;}
 const project=r=>({role:r.role,ref:r.ref,version:r.version,text:r.text,title:'',response:''});
 const source=Object.freeze(project(expected)),gen=generation;
 const doc=host.ownerDocument,el=(tag,text)=>{const x=doc.createElement(tag);if(text!==undefined)x.textContent=text;return x;};
 const box=el('details');box.className='sigma-reference-cr';box.append(el('summary','Préparer le PDF de référence non signé'));
 box.append(el('p','Copie du CR publié, avec le même rendu que la copie de consultation externe. Enregistrez le PDF dans un emplacement institutionnel autorisé. Choisissez A4 et désactivez les en-têtes et pieds de page du navigateur. Les paramètres d’impression peuvent modifier le rendu. Cette copie ne constitue pas une signature.'));
 const button=el('button','Imprimer / enregistrer le CR de référence');button.type='button';button.className='btn btn-light';const status=el('p');status.setAttribute('role','status');
 const available=()=>box.isConnected&&box.open&&generation===gen&&alive();
 button.addEventListener('click',async()=>{
  if(button.disabled||!available())return;button.disabled=true;status.textContent='Vérification de la publication…';
  try{
   await I.run({kind:'document',expected:source,read:async()=>project(await read()),current:()=>available()?source:null,same:H.same,reference:true,alive:available});
   if(available())status.textContent='Commande d’impression ouverte. SIGMA ne vérifie pas l’enregistrement du PDF. Conservez la référence avant de recevoir un document signé.';
  }catch{if(available())status.textContent='Copie indisponible : vérifiez la publication, la version, les droits et le calcul local de l’empreinte, puis actualisez.';}
  finally{button.disabled=false;}
 });
 box.addEventListener('toggle',()=>{if(!box.open)status.textContent='';});box.append(button,status);host.append(box);
 root.SigmaBordereauReference?.mount(host,{expected:source,read,alive:()=>generation===gen&&alive()});
}
root.SigmaReferenceCR=Object.freeze({mount});
})(window);
