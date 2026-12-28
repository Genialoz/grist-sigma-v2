/* SIGMA R12.45.135 TEST — consultation seule. Aucun calcul de pilotage ni écriture. */
(function(root){'use strict';
const TABLE='SIGMA_V2_BILANS_HISTORIQUES_TEST';
const FIELDS=['Niveau','Codes_Cellules_JSON','Debut','Fin','Date_Arrete_UTC','Version_Bilan','Version_Source','Version_Calcul','Seuil','Couverture','Donnees_JSON','Preparation_Id','Bilan_Racine_Id','Precedent_Bilan_Id','Motif_Rectification','Motif_Publication','Source_Document_SHA256','Schema_SHA256','Agregats_SHA256','Extracteur_SHA256','Calcul_SHA256','Donnees_SHA256','Provenance_SHA256','Politique_Source_Id','Politique_Source_SHA256','Politique_Diffusion_Ref','Politique_Diffusion_Version','Politique_SHA256','Mode_Publication','Habilitation_Id','Habilitation_SHA256','Preparateur_Habilitation_Id','Preparateur_Habilitation_SHA256','Validateur_Habilitation_Id','Validateur_Habilitation_SHA256'];
const PROVENANCE_FIELDS=['Version_Source','Version_Calcul','Niveau','Codes_Cellules_JSON','Debut','Fin','Date_Arrete_UTC','Source_Document_SHA256','Schema_SHA256','Agregats_SHA256','Extracteur_SHA256','Calcul_SHA256','Politique_Source_Id','Politique_Source_SHA256','Seuil','Couverture','Donnees_JSON','Donnees_SHA256'];
const LABELS=['Signalements reçus','Nouveaux','En cours','Clôturés','Dont archivés','Dossiers avec uniquement des faits hors champ','Faits non retirés','Dossiers avec entretien','Entretiens datés, non annulés, à la date du jour','Orientations réalisées (dernière version)','Aides réalisées (dernière version)','Dossiers avec rapport final validé','Dossiers avec au moins une transmission à une autorité de traitement','Délai moyen saisine → date de la première orientation au statut Réalisée (jours)'];
const STATUS={MASQUE:'Masqué',NON_RENSEIGNE:'Non renseigné',NON_OBSERVE:'Non observé',INDISPONIBLE:'Indisponible'};
const COVERAGE={NON_CERTIFIEE:'Couverture non certifiée',PARTIELLE:'Couverture partielle',NON_OBSERVEE:'Période non observée'};
function require_(ok){if(!ok)throw Error('Bilan invalide ou non autorisé.');}
function validDay(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
function parse(row,national,cells){
 require_(row&&row.Valide_ACL===true&&Number.isSafeInteger(row.id)&&row.id>0&&row.Niveau===(national?'NATIONAL':'CELLULE'));
 require_(typeof row.Codes_Cellules_JSON==='string'&&row.Codes_Cellules_JSON.length<=16000);
 const codes=JSON.parse(row.Codes_Cellules_JSON);require_(Array.isArray(codes)&&codes.length>=(national?2:1)&&codes.length<=(national?500:1)&&codes.every(c=>typeof c==='string'&&/^[A-Z0-9_-]{1,60}$/.test(c))&&JSON.stringify([...new Set(codes)].sort())===row.Codes_Cellules_JSON);
 if(!national){require_(Array.isArray(cells)&&cells.filter(c=>c.Code===codes[0]&&c.Active===true&&c.Archivee===false&&c.Composition_RC_UI_ACL===true).length===1);}
 require_(validDay(row.Debut)&&validDay(row.Fin));const y=Number(row.Debut.slice(0,4));require_(y>=1900&&y<=9998&&((row.Debut===`${y}-01-01`&&row.Fin===`${y}-12-31`)||(row.Debut===`${y}-09-01`&&row.Fin===`${y+1}-08-31`)));
 require_(typeof row.Date_Arrete_UTC==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(row.Date_Arrete_UTC)&&validDay(row.Date_Arrete_UTC.slice(0,10))&&row.Date_Arrete_UTC.slice(0,10)>row.Fin);
 const instant=new Date(row.Date_Arrete_UTC);require_(Number.isFinite(+instant)&&instant.toISOString()===row.Date_Arrete_UTC.replace('Z','.000Z'));
 require_(Number.isSafeInteger(row.Version_Bilan)&&row.Version_Bilan>=1&&/^R12\.45\.\d{3}$/.test(row.Version_Source||'')&&typeof row.Version_Calcul==='string'&&row.Version_Calcul.startsWith('SIGMA_BILANS_')&&Number.isSafeInteger(row.Seuil)&&row.Seuil>0&&Object.hasOwn(COVERAGE,row.Couverture));
 require_(Number.isSafeInteger(row.Preparation_Id)&&row.Preparation_Id>0&&typeof row.Bilan_Racine_Id==='string'&&row.Bilan_Racine_Id.length>=16&&Number.isSafeInteger(row.Precedent_Bilan_Id)&&row.Precedent_Bilan_Id>=0&&(row.Version_Bilan===1?row.Precedent_Bilan_Id===0:(row.Precedent_Bilan_Id>0&&typeof row.Motif_Rectification==='string'&&row.Motif_Rectification.trim().length>0)));
 require_(typeof row.Politique_Diffusion_Ref==='string'&&row.Politique_Diffusion_Ref.length>0&&Number.isSafeInteger(row.Politique_Diffusion_Version)&&row.Politique_Diffusion_Version>0&&row.Mode_Publication==='TEST_FICTIF'&&Number.isSafeInteger(row.Politique_Source_Id)&&row.Politique_Source_Id>0);
 require_(typeof row.Donnees_JSON==='string'&&row.Donnees_JSON.length<=3000);const data=JSON.parse(row.Donnees_JSON);
 require_(Array.isArray(data)&&data.length===LABELS.length);
 for(let i=0;i<data.length;i++){const item=data[i];require_(Array.isArray(item)&&item.length===2);const [status,value]=item;
  if(status==='PUBLIE'){require_(row.Couverture==='NON_CERTIFIEE'&&typeof value==='number'&&Number.isFinite(value)&&value>=0&&(i===13?true:(Number.isSafeInteger(value)&&(value===0||value>=row.Seuil))));}
  else require_(Object.hasOwn(STATUS,status)&&status!=='INDISPONIBLE'&&value===null);
  if(row.Couverture==='NON_OBSERVEE')require_(status==='NON_OBSERVE');if(row.Couverture==='PARTIELLE')require_(status!=='PUBLIE');
 }
 require_(typeof row.Empreinte_SHA256==='string'&&/^[a-f0-9]{64}$/.test(row.Empreinte_SHA256)&&typeof row.Provenance_SHA256==='string'&&/^[a-f0-9]{64}$/.test(row.Provenance_SHA256)&&row.Date_Publication_UTC!=null);
 return {id:row.id,row,codes,period:[row.Debut,row.Fin],instant:row.Date_Arrete_UTC,version:row.Version_Bilan,source:row.Version_Source,calcul:row.Version_Calcul,seuil:row.Seuil,coverage:COVERAGE[row.Couverture],data};
}
async function digest(value){const bytes=new TextEncoder().encode(JSON.stringify(value));return Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('');}
async function verify(row,national,cells){
 const result=parse(row,national,cells);require_(root.crypto?.subtle&&typeof TextEncoder==='function');
 const data=JSON.parse(row.Donnees_JSON);require_(JSON.stringify(data)===row.Donnees_JSON);
 require_(await digest(data)===row.Donnees_SHA256);
 require_(await digest(PROVENANCE_FIELDS.map(k=>row[k]))===row.Provenance_SHA256);
 require_(await digest(FIELDS.map(k=>row[k]))===row.Empreinte_SHA256);
 for(const k of ['Source_Document_SHA256','Schema_SHA256','Agregats_SHA256','Extracteur_SHA256','Calcul_SHA256','Donnees_SHA256','Provenance_SHA256','Politique_SHA256'])require_(/^[a-f0-9]{64}$/.test(row[k]||''));
 return result;
}
const active=new WeakMap();
function clear(node){if(!node)return;active.delete(node);node.replaceChildren();}
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);return n;}
function mount(node,ctx){if(!node)return;clear(node);const token={};active.set(node,token);
 const allowed=()=>active.get(node)===token&&node.isConnected&&ctx.allowed()===true;
 if(!allowed())return;
 const head=el('h2','Bilans historiques arrêtés — pilote TEST');const version=el('span','R12.45.135');version.className='pilotage-version';head.append(' ',version);node.append(head);
 node.append(el('p','Consultation distincte du pilotage courant. Indicateurs d’activité consolidée uniquement. Aucune publication, rectification, export historique ni élimination depuis ce module.'));
 const controls=el('div'),load=el('button','Consulter / actualiser les bilans');load.type='button';controls.append(load);node.append(controls);const out=el('div');out.setAttribute('aria-live','polite');node.append(out);
 // Requête déclenchée uniquement à la demande ; jamais de cache persistant ou téléchargement.
 let sequence=0;
 load.onclick=async()=>{if(!allowed()){clear(node);return;}const request=++sequence;out.replaceChildren(el('p','Vérification des droits et du registre…'));load.disabled=true;
  const current=()=>allowed()&&request===sequence;
  try{
   const rows=ctx.rows(await ctx.api.fetchTable(TABLE));if(!current())return;require_(Array.isArray(rows));const scopeCells=ctx.cells();const results=[];
   // L'ACL est la frontière de sécurité ; le filtre supplémentaire empêche mélange RC/AN en cumul.
   for(const row of rows){if(row.Niveau!==(ctx.national?'NATIONAL':'CELLULE'))continue;if(!ctx.national){let codes;try{codes=JSON.parse(row.Codes_Cellules_JSON);}catch{throw Error('Bilan invalide.');}if(!Array.isArray(scopeCells)||!Array.isArray(codes)||!scopeCells.some(c=>codes.length===1&&c.Code===codes[0]&&c.Active===true&&c.Archivee===false&&c.Composition_RC_UI_ACL===true))continue;}results.push(await verify(row,ctx.national,scopeCells));if(!current())return;}
   const byId=new Map(results.map(x=>[x.id,x]));
   const roots=new Map();
   for(const b of results){
    const row=b.row;const versions=roots.get(row.Bilan_Racine_Id)||new Set();require_(!versions.has(row.Version_Bilan));versions.add(row.Version_Bilan);roots.set(row.Bilan_Racine_Id,versions);
    require_(typeof row.Motif_Publication==='string'&&row.Motif_Publication.trim().length>0&&row.Motif_Publication.length<=1000);
    if(row.Version_Bilan===1)require_(row.Precedent_Bilan_Id===0);
    else{const prev=byId.get(row.Precedent_Bilan_Id);require_(prev&&prev.row.Bilan_Racine_Id===row.Bilan_Racine_Id&&prev.row.Version_Bilan===row.Version_Bilan-1&&!!row.Motif_Rectification);}
   }
   for(let i=0;i<results.length;i++)for(let j=i+1;j<results.length;j++){const a=results[i],b=results[j];if(a.row.Bilan_Racine_Id===b.row.Bilan_Racine_Id)continue;require_(!(a.codes.some(c=>b.codes.includes(c))&&a.period[0]<=b.period[1]&&b.period[0]<=a.period[1]));}
   if(!current())return;out.replaceChildren();
   if(!results.length){out.append(el('p','Aucun bilan historique disponible dans votre périmètre.'));return;}
   for(const b of results.sort((a,b)=>b.period[1].localeCompare(a.period[1])||a.id-b.id)){
    const details=el('details');details.append(el('summary',`${b.period[0]} — ${b.period[1]} · ${ctx.national?'Périmètre national figé':b.codes[0]} · v${b.version}`));
    details.append(el('p',`Périmètre institutionnel figé : ${b.codes.join(', ')}. Arrêté (UTC) : ${b.instant}. ${b.coverage}. Source ${b.source} ; calcul ${b.calcul} ; paramètre de protection source ${b.seuil}.`));
    details.append(el('p',`Motif de publication TEST : ${b.row.Motif_Publication}`));
    if(b.version>1)details.append(el('p',`Rectification de la version précédente. Motif : ${b.row?.Motif_Rectification||'motif non disponible'}.`));
    const prov=el('details');prov.append(el('summary','Provenance et politique de diffusion'));for(const k of ['Source_Document_SHA256','Schema_SHA256','Agregats_SHA256','Extracteur_SHA256','Calcul_SHA256','Donnees_SHA256','Provenance_SHA256','Politique_Diffusion_Ref','Politique_Diffusion_Version','Mode_Publication'])prov.append(el('p',`${k} : ${b.row?.[k]??'—'}`));details.append(prov);
    const table=el('table');const thead=el('thead'),hr=el('tr');for(const name of ['Indicateur','Valeur arrêtée']){const h=el('th',name);h.scope='col';hr.append(h);}thead.append(hr);table.append(thead);const tbody=el('tbody');
    b.data.forEach(([s,v],i)=>{const tr=el('tr');tr.append(el('td',LABELS[i]),el('td',s==='PUBLIE'?new Intl.NumberFormat('fr-FR',{maximumFractionDigits:20}).format(v):STATUS[s]));tbody.append(tr);});table.append(tbody);details.append(table);out.append(details);
   }
  }catch{if(current())out.replaceChildren(el('p','Bilans indisponibles : accès refusé ou intégrité non confirmée. Actualisez le portail.'));}
  finally{if(current())load.disabled=false;else if(active.get(node)===token&&!allowed())clear(node);}
 };
}
const api={TABLE,LABELS,parse,verify,mount,clear};root.SigmaBilansHistoriques=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
