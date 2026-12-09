/* SIGMA R12.41.5 TEST — rapprochement documentaire local, jamais une signature. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaEmpreinteDocument=api;})(typeof window==='undefined'?globalThis:window,function(root){'use strict';
const FORMAT='SIGMA-CR-SOURCE-1';
function tuple(r){
 if(!r||!['declarant','at'].includes(r.role)||typeof r.ref!=='string'||!r.ref.trim()||r.ref.length>500||!Number.isSafeInteger(r.version)||r.version<1||typeof r.text!=='string'||!r.text.trim()||r.text.length>300000)throw Error('Document source indisponible.');
 return [FORMAT,r.role,r.ref,r.version,r.text];
}
function canonical(r){return JSON.stringify(tuple(r));}
function same(a,b){try{return canonical(a)===canonical(b);}catch{return false;}}
function consultation(s){return {role:'declarant',ref:s?.Identifiant_Document,version:s?.Version,text:s?.Texte};}
async function fingerprint(r,crypto=root.crypto){if(!crypto?.subtle?.digest)throw Error('Calcul local indisponible.');const bytes=new TextEncoder().encode(canonical(r));const digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');}
function normalize(v){if(typeof v!=='string'||v.length>150)throw Error('Empreinte invalide.');const s=v.trim().replace(/\s+/g,'').toLowerCase();if(!/^[a-f0-9]{64}$/.test(s))throw Error('Empreinte invalide : 64 caractères hexadécimaux attendus.');return s;}
async function compare({expected,read,alive=()=>true,input,crypto=root.crypto}){
 const supplied=normalize(input);const fresh=await read();if(!alive()||!same(expected,fresh))throw Error('Version ou accès modifié. Actualisez le panneau.');
 const digest=await fingerprint(fresh,crypto);if(!alive())throw Error('Panneau fermé.');
 // Relecture après calcul : ne pas conclure sur une consultation qui a changé entre-temps.
 const after=await read();if(!alive()||!same(fresh,after))throw Error('Version ou accès modifié. Actualisez le panneau.');
 return {match:digest===supplied,digest};
}
function mount(host,{expected,read,alive=()=>true}){
 try{canonical(expected);}catch{return;}
 const doc=host.ownerDocument,el=(tag,text)=>{const x=doc.createElement(tag);if(text!==undefined)x.textContent=text;return x;};
 const box=el('details');box.className='sigma-empreinte';box.append(el('summary','Comparer l’empreinte du contenu source'));
 box.append(el('p','Comparez le code imprimé sur une copie de la même version. Ce contrôle ne vérifie ni le PDF lui-même, ni son intégrité après impression, ni une signature, ni l’identité du signataire.'));
 const label=el('label','Empreinte SIGMA-CR-SOURCE-1 (SHA-256)'),input=el('textarea');input.rows=2;input.maxLength=150;input.autocomplete='off';input.spellcheck=false;label.append(input);
 const button=el('button','Comparer avec le CR publié');button.type='button';button.className='btn btn-light';const status=el('p');status.setAttribute('role','status');let locked=false;
 const available=()=>box.isConnected&&box.open&&alive();const update=()=>button.disabled=locked||!input.value.trim();
 input.addEventListener('input',()=>{status.textContent='';update();});box.addEventListener('toggle',()=>{if(!box.open){input.value='';status.textContent='';update();}});update();
 button.addEventListener('click',async()=>{if(button.disabled||!available())return;locked=true;input.disabled=true;update();status.textContent='Vérification de la version publiée…';try{const result=await compare({expected,read,alive:available,input:input.value});if(available())status.textContent=result.match?'Empreinte du contenu source concordante. La signature et le PDF restent à vérifier séparément.':'Empreinte différente : ne pas retenir cette copie comme correspondant au contenu source de cette version.';}catch{if(available())status.textContent='Contrôle indisponible : vérifiez le format, la version et l’accès, puis actualisez.';}finally{locked=false;input.disabled=false;update();}});
 box.append(label,button,status);host.append(box);
}
return Object.freeze({FORMAT,canonical,same,consultation,fingerprint,normalize,compare,mount});
});
