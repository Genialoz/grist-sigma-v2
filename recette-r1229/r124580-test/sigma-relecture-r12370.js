/* SIGMA R12.37.0 TEST — relecture partagée, sans accès ni écriture. */
(function(root){'use strict';
function open(host,{title,meta,note,render,confirmLabel='Confirmer le dépôt',onConfirm}){
 if(host.querySelector('dialog.sigma-review-common'))return null;
 const doc=host.ownerDocument,el=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const d=el('dialog',undefined,'portal-review sigma-review-common'),heading=el('h3',title),body=el('div'),buttons=el('div',undefined,'review-actions');heading.id='sigma-review-title';d.setAttribute('aria-labelledby',heading.id);
 const back=el('button','Modifier ma réponse','review-back'),send=el('button',confirmLabel,'portal-submit');back.type=send.type='button';const opener=doc.activeElement;
 const close=()=>{if(d.open)d.close();d.remove();if(opener?.isConnected)opener.focus();};
 render(body);d.append(heading);if(meta)d.append(el('p',meta,'meta'));if(note)d.append(el('p',note,'reply-note'));d.append(body,buttons);buttons.append(back,send);
 back.addEventListener('click',close);d.addEventListener('cancel',e=>{e.preventDefault();close();});send.addEventListener('click',()=>{if(!d.isConnected)return;close();onConfirm();});
 host.append(d);try{d.showModal();back.focus();}catch(e){d.remove();throw e;}return d;
}
function clear(host){if(!host)return;for(const d of host.querySelectorAll('dialog.sigma-review-common')){if(d.open)d.close();d.remove();}}
root.SigmaRelecture=Object.freeze({open,clear});})(window);
