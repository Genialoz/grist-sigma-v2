/* SIGMA R12.45.4 TEST — bordereau local, données fictives. Aucune écriture ni transmission. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaBordereauReference=api;})(typeof window==='undefined'?globalThis:window,function(root){'use strict';
const MAX=10*1024*1024,SCHEMA='SIGMA-LAB-REFERENCE-1';
if(root.document)root.addEventListener('pagehide',()=>{root.document.querySelectorAll('.sigma-bordereau-reference').forEach(box=>box.dispatchEvent(new Event('sigma-clear')));});
async function create({file,expected,read,alive=()=>true,H=root.SigmaEmpreinteDocument,crypto=root.crypto}){
 if(!file||typeof file.name!=='string'||!file.name.toLowerCase().endsWith('.pdf')||!Number.isSafeInteger(file.size)||file.size<5||file.size>MAX||typeof file.arrayBuffer!=='function')throw Error('PDF fictif de 10 Mio maximum attendu.');
 const fresh=await read();if(!alive()||fresh?.role!=='declarant'||!H.same(expected,fresh))throw Error('Publication modifiée ou indisponible.');
 const data=new Uint8Array(await file.arrayBuffer());if(!alive()||data.length!==file.size||!data.subarray(0,5).every((v,i)=>v===[37,80,68,70,45][i]))throw Error('Fichier PDF invalide.');
 const source=await H.fingerprint(fresh,crypto);if(!alive())throw Error('Commande annulée.');
 const digest=await crypto.subtle.digest('SHA-256',data);if(!alive())throw Error('Commande annulée.');
 const sha=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 const last=await read();if(!alive()||!H.same(fresh,last))throw Error('Publication modifiée ou indisponible.');
 return {schema:SCHEMA,empreinte_source:source,sha256_reference:sha,taille_octets:data.length};
}
function mount(host,{expected,read,alive=()=>true}){
 const doc=host.ownerDocument,el=(tag,text)=>{const x=doc.createElement(tag);if(text!==undefined)x.textContent=text;return x;};
 const box=el('details');box.className='sigma-bordereau-reference';const summary=el('summary','Préparer le bordereau local de référence (LAB)');box.append(summary,el('p','TEST fictif uniquement. Sélectionnez la copie PDF de référence enregistrée avant réception du fichier signé. Ce bordereau contient seulement les empreintes et la taille. Il ne prouve ni l’origine du PDF sélectionné ni une signature. Conservez-le séparément dans un emplacement autorisé. Aucun fichier n’est envoyé à Grist.'));
 const label=el('label','PDF de référence non signé (10 Mio maximum)');const file=el('input');file.type='file';file.accept='.pdf,application/pdf';label.append(file);const button=el('button','Calculer le bordereau local');button.type='button';button.className='btn btn-light';button.disabled=true;
 const outputLabel=el('label','Bordereau JSON à copier dans un fichier local .json');const output=el('textarea');output.readOnly=true;output.rows=8;output.spellcheck=false;output.hidden=true;outputLabel.append(output);outputLabel.hidden=true;
 const status=el('p');status.setAttribute('role','status');let epoch=0,locked=false;
 const available=()=>box.isConnected&&box.open&&alive();const update=()=>button.disabled=locked||file.files.length!==1;
 function reset(){epoch++;output.value='';output.hidden=true;outputLabel.hidden=true;status.textContent='';}
 function clear(){reset();file.value='';update();}
 file.addEventListener('change',()=>{reset();update();});summary.addEventListener('click',()=>{if(box.open)clear();});box.addEventListener('toggle',()=>{if(!box.open)clear();});box.addEventListener('sigma-clear',clear);
 button.addEventListener('click',async()=>{if(button.disabled||!available())return;reset();const token=epoch,selected=file.files[0];locked=true;update();status.textContent='Calcul local et vérification de la publication…';const active=()=>available()&&token===epoch&&file.files[0]===selected;
  try{const result=await create({file:selected,expected,read,alive:active});if(active()){output.value=JSON.stringify(result,null,2);output.hidden=false;outputLabel.hidden=false;status.textContent='Bordereau calculé. Copiez-le et conservez la référence avant réception du PDF signé. Aucun contrôle de signature effectué.';}}
  catch{if(active())status.textContent='Bordereau indisponible : vérifiez le fichier, le calcul local et la publication.';}
  finally{locked=false;update();}
 });box.append(label,button,status,outputLabel);host.append(box);
}
return Object.freeze({create,mount,SCHEMA,MAX});
});
