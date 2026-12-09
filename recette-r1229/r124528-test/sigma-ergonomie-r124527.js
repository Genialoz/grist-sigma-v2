/* SIGMA R12.45.27 TEST — saisie administrative réactivable. */
(function(root){'use strict';
 const SAISIE_MOTIFS_ADMINISTRATIFS = false;
 const MARQUEUR = 'Non renseigné — saisie administrative masquée';
 function value(manual){return SAISIE_MOTIFS_ADMINISTRATIFS?String(manual??'').trim():MARQUEUR;}
 function existing(manual,previous){return SAISIE_MOTIFS_ADMINISTRATIFS?value(manual):String(previous??'');}
 function ask(message,defaultValue){return SAISIE_MOTIFS_ADMINISTRATIFS?root.prompt(message,defaultValue):MARQUEUR;}
 function field(input,container){if(!input||!container||SAISIE_MOTIFS_ADMINISTRATIFS)return;input.required=false;container.hidden=true;container.style.display='none';}
 const api=Object.freeze({manual:SAISIE_MOTIFS_ADMINISTRATIFS,marker:MARQUEUR,value,existing,ask,field});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaErgonomie=api;
})(typeof window==='undefined'?globalThis:window);
