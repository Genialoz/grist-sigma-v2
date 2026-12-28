/* SIGMA R12.45.136 TEST — validation de cohérence des agrégats ; aucune lecture supplémentaire. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaPilotage=api;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
const VERSION='R12.45.145';
const metrics=[['total','Signalements reçus'],['new','Nouveaux'],['active','En cours'],['closed','Clôturés'],['archived','Dont archivés'],['outside','Dossiers avec uniquement des faits hors champ'],['facts','Faits non retirés'],['withInterview','Dossiers avec entretien'],['interviews','Entretiens datés, non annulés, à la date du jour'],['orientations','Orientations réalisées (dernière version)'],['aids','Aides réalisées (dernière version)'],['approved','Dossiers avec rapport final validé'],['transmitted','Dossiers avec au moins une transmission à une autorité de traitement']];
const groupLabels={themes:'Thèmes — dossiers distincts',criteria:'Critères de discrimination — dossiers distincts',orientations:'Orientations réalisées — dossiers distincts',aids:'Aides réalisées — dossiers distincts',suites:'Suites déclarées réalisées / terminées — dossiers distincts',at_measure_status:'Mesures par type et état (autorités de traitement) — dossiers distincts',at_legacy_status:'Suivis historiques — état global — dossiers distincts',at_victim_info:'Information du personnel victime — dossiers distincts',composition:'Organisation — composition (fonction et genre)',composition_total:'Organisation — effectif distinct par cellule',composition_roles:'Organisation — rôles de composition (non additifs)',composition_formation:'Organisation — formation des membres',composition_completude:'Organisation — fiches de composition'};
const roles=['Déclarant','Victime','Témoin','Personne mise en cause'];const dimensions={genre:'Genre',catégorie:'Catégorie professionnelle',âge:'Tranche d’âge',relation:'Relation hiérarchique','nature des faits':'Nature des faits','état du dossier':'État du dossier','critère de discrimination':'Critère de discrimination','orientation réalisée':'Orientation réalisée','aide réalisée':'Aide réalisée'};
const pairs=[['catégorie','genre'],['âge','genre'],['catégorie','âge'],['catégorie','relation'],['âge','relation'],['genre','relation'],['nature des faits','genre'],['nature des faits','catégorie'],['nature des faits','âge'],['nature des faits','relation'],['état du dossier','genre'],['état du dossier','catégorie'],['état du dossier','âge'],['état du dossier','relation'],['critère de discrimination','genre'],['critère de discrimination','catégorie'],['critère de discrimination','âge'],['critère de discrimination','relation'],['orientation réalisée','genre'],['orientation réalisée','catégorie'],['orientation réalisée','âge'],['orientation réalisée','relation'],['aide réalisée','genre'],['aide réalisée','catégorie'],['aide réalisée','âge'],['aide réalisée','relation']];
const contextAxes=section=>({activity:['état du dossier'],themes:['nature des faits','critère de discrimination'],persons:['genre','catégorie','âge','relation'],care:['orientation réalisée','aide réalisée']}[section]||[]);
const profileAxes=['genre','catégorie','âge','relation'];
const personAxes=['genre','catégorie','âge','relation','catégorie et genre','âge et genre'];
const axes=[...personAxes.slice(0,4),...pairs.map(x=>x.join(' et '))];
function crossKey(role,row,col){if(!roles.includes(role)||row===col||!Object.hasOwn(dimensions,row)||!Object.hasOwn(dimensions,col))throw Error('Croisement invalide.');const pair=pairs.find(x=>x.includes(row)&&x.includes(col));if(!pair)throw Error('Croisement indisponible.');return {key:role+' / '+pair.join(' et '),swap:pair[0]!==row};}
function crossMatrix(source,role,row,col){
 const {key,swap}=crossKey(role,row,col),dist=source?.[key];
 if(dist===null)return {status:MASK,rows:[],columns:[],values:[]};
 if(!dist||dist===UNAVAILABLE||typeof dist!=='object'||Array.isArray(dist))return {status:UNAVAILABLE,rows:[],columns:[],values:[]};
 const cells=new Map(),rows=new Set(),cols=new Set();
 for(const [label,n] of Object.entries(dist)){
  let parts=label.split(' · ');if(parts.length!==2||parts.some(x=>!x))throw Error('Modalité de croisement invalide.');
  if(!(integer(n)||typeof n==='string'&&/^(?:0|[1-9]\d*) à (?:0|[1-9]\d*)$/.test(n)))throw Error('Valeur de croisement non publiable.');
  if(swap)parts.reverse();const [r,c]=parts;rows.add(r);cols.add(c);cells.set(JSON.stringify([r,c]),n);
 }
 const rr=[...rows].sort((a,b)=>a.localeCompare(b,'fr')),cc=[...cols].sort((a,b)=>a.localeCompare(b,'fr'));
 return {status:rr.length?'Observé':'Aucune modalité renseignée',rows:rr,columns:cc,values:rr.map(r=>cc.map(c=>cells.get(JSON.stringify([r,c]))??0))};
}
const groups=[...Object.keys(groupLabels),...roles.flatMap(r=>axes.map(a=>r+' / '+a))];
const comparisonNote="Comparaison des cohortes par année de saisine, selon leur état actuel. Ne mesure ni les clôtures annuelles ni les stocks au 31 décembre. Année sans attestation complète : non observé (pas de zéro imputé). Année avec seulement certaines cellules observées : couverture incomplète, aucun total consolidé. Les données ne sont pas figées. La couverture est attestée séparément des dossiers ; aucun zéro sans attestation complète.";
const note='Politique de confidentialité enregistrée et couverture attestée par cellule et bloc ; les références renseignées ne valent pas certification automatique des remontées. Deux blocs annuels nécessaires pour conserver le masquage complémentaire. Les restitutions statistiques d’organisation et de conventions sont suspendues sans photographie dédiée. Année de saisine : état actuel des dossiers et actions associées, archives incluses. Un dossier peut relever de plusieurs thèmes, personnes ou actions ; les ventilations ne sont pas additives. Le délai utilise la date d’orientation saisie, pas un horodatage de réalisation. Les petits effectifs, leurs compléments, les ventilations et délais sont protégés dans Grist, par cellule et année. Un total consolidé reste masqué si une composante est masquée. Un résultat masqué n’est pas un zéro. Les ventilations par rôle comptent des dossiers distincts, et non des personnes. Les entretiens futurs ou sans date sont exclus. Les transmissions comptent les dossiers ayant une transmission enregistrée, pas nécessairement active. Ce pilotage ne constitue pas un bilan DGAFP certifié. Composition : aucune photographie historique déduite des habilitations actuelles. Politique de confidentialité à valider avec le DPO.';
const MASK='Masqué',UNAVAILABLE='Indisponible',EMPTY='Non renseigné',NOT_OBSERVED='Non observé',PARTIAL='Couverture incomplète';
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const failPolicy=()=>{throw Error('Pilotage suspendu : politique ou couverture explicite absente, révoquée ou en cours de recalcul.');};
const pairYears=a=>{if(!Array.isArray(a)||new Set(a).size!==a.length||a.some(k=>typeof k!=='string'||!/^\d{4}-(01|09)$/.test(k)))failPolicy();return [...new Set(a.filter(k=>a.includes(k.slice(0,4)+'-01')&&a.includes(k.slice(0,4)+'-09')).map(k=>k.slice(0,4)))].sort();};
function parse(s,detail=false){if(typeof s!=='string'||!s)failPolicy();let x;try{x=JSON.parse(s);}catch{failPolicy();}if(!x||typeof x!=='object'||Array.isArray(x))failPolicy();if(detail&&(x.version!==2||x.mode!=='PRODUCTION'||!x.years||typeof x.years!=='object'||Array.isArray(x.years)||!integer(x.threshold)||(x.threshold!==0&&x.threshold<5)||x.threshold>100||!integer(x.policyId)||x.policyId<=0||!/^[a-f0-9]{64}$/.test(x.policySha256||'')||JSON.stringify(Object.keys(x.years).sort())!==JSON.stringify(pairYears(x.attestedBlocks))))failPolicy();return detail?x.years:x;}
function policyOf(cells){let policy=null;for(const c of cells){parse(c.Pilotage_Detail_JSON,true);const {threshold,policyId,policySha256}=JSON.parse(c.Pilotage_Detail_JSON);if(policy&&(policy.threshold!==threshold||policy.policyId!==policyId||policy.policySha256!==policySha256))failPolicy();policy={threshold,policyId,policySha256,mode:'PRODUCTION'};const base=parse(c.Pilotage_JSON),detail=parse(c.Pilotage_Detail_JSON,true);if(JSON.stringify(Object.keys(base).sort())!==JSON.stringify(Object.keys(detail).sort()))failPolicy();}if(!policy)failPolicy();return policy;}
function snapshot(cells){validateScope(cells);policyOf(cells);return JSON.stringify(cells.map(c=>[c.id,c.Code,c.Active,c.Archivee,c.Nom,c.Pilotage_JSON,c.Pilotage_Detail_JSON,c.Pilotage_Periodes_JSON]).sort((a,b)=>a[0]-b[0]));}
async function verifyFresh(cells,ctx){if(typeof ctx?.refresh!=='function')throw Error('Actualisation Grist obligatoire avant export.');const raw=await ctx.refresh();if(snapshot(cells)!==snapshot(raw))throw Error('Politique, couverture, données ou droits modifiés. Actualisez le document avant tout nouvel export.');return true;}
function add(a,b){if(a===UNAVAILABLE||b===UNAVAILABLE||a===null||b===null)return UNAVAILABLE;if(a===MASK||b===MASK)return MASK;if(!integer(a)||!integer(b))throw Error('Valeur statistique invalide.');const n=a+b;if(!integer(n))throw Error('Total statistique hors limites.');return n;}
const baseKeys=['total','new','active','closed','archived'];
const detailKeys=metrics.map(([k])=>k).filter(k=>!baseKeys.includes(k));
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function validateScope(cells){
 if(!Array.isArray(cells)||!cells.length)throw Error('Aucune cellule accessible : aucun indicateur calculable.');
 const ids=new Set();for(const c of cells){if(!record(c)||!Number.isSafeInteger(c.id)||c.id<=0||ids.has(c.id))throw Error('Périmètre statistique incohérent.');ids.add(c.id);}
}
function validateYear(base,detail,y){
 const hasBase=Object.hasOwn(base,y),hasDetail=Object.hasOwn(detail,y);
 const b=hasBase?base[y]:{},d=hasDetail?detail[y]:null;
 const fail=()=>{throw Error('Agrégats incomplets ou incohérents pour '+y+'. Actualisez le document Grist.');};
 if(hasBase&&(!record(b)||baseKeys.some(k=>!Object.hasOwn(b,k)||(!integer(b[k])&&b[k]!==MASK))||(baseKeys.every(k=>integer(b[k]))&&(b.new+b.active+b.closed!==b.total||b.archived>b.closed))))fail();
 if(hasBase!==hasDetail)fail();if(!hasDetail)return {b,d};
 if(!record(d)||!record(d.counts)||!record(d.groups)||!record(d.org))fail();
 const counts=d.counts,received=Object.hasOwn(counts,'received')?counts.received:0;
 if((!integer(received)&&received!==MASK)||received!==(hasBase?b.total:0))fail();
 for(const k of detailKeys){if(!Object.hasOwn(counts,k)||(!integer(counts[k])&&counts[k]!==MASK&&!(counts[k]===null&&['orientations','aids'].includes(k))))fail();}
 if(received===0&&detailKeys.some(k=>counts[k]!==0))fail();
 if(integer(received)&&['outside','withInterview','approved','transmitted'].some(k=>integer(counts[k])&&counts[k]>received))fail();
 return {b,d};
}
function aggregate(cells,year){validateScope(cells);const policy=policyOf(cells),K=policy.threshold;const requested=year?[year]:annualYears(cells);if(!requested.length)throw Error('Non observé : aucune paire annuelle attestée.');requireAnnualCoverage(cells,requested);const totals=Object.fromEntries(metrics.map(([k])=>[k,0])),g=Object.fromEntries(groups.map(k=>[k,{}])),org={};let orgMasked=false,delaySum=0,delayN=0,delayMasked=false,delayUnavailable=false;for(const cell of cells){const base=parse(cell.Pilotage_JSON),detail=parse(cell.Pilotage_Detail_JSON,true);const ys=year?[year]:[...new Set([...Object.keys(base),...Object.keys(detail)])];for(const y of ys){if(!/^\d{4}$/.test(y))throw Error('Exercice invalide.');const {b,d}=validateYear(base,detail,y);for(const [k] of metrics){const v=Object.hasOwn(b,k)?b[k]:d&&Object.hasOwn(d.counts,k)?d.counts[k]:0;if(integer(v)&&v>0&&v<K)failPolicy();totals[k]=add(totals[k],v);}if(!d)continue;if(!d.counts||!d.groups||!d.org)throw Error('Agrégat incomplet.');for(const k of groups){const isComposition=k==='composition'||k.startsWith('composition_');if(isComposition&&!year&&d.compositionMethod!=='habilitations-actives-v1')continue;const v=d.groups[k];if(k.startsWith('at_')&&d.atDetailMethod!=='latest-mission-v1'){g[k]=UNAVAILABLE;continue;}if(isComposition&&k!=='composition'&&d.compositionMethod!=='habilitations-actives-v1'){g[k]=UNAVAILABLE;continue;}if(v===UNAVAILABLE){g[k]=UNAVAILABLE;continue;}if(g[k]===UNAVAILABLE)continue;if(v===null){g[k]=null;continue;}if(v===undefined){g[k]=UNAVAILABLE;continue;}if(g[k]===null)continue;if(typeof v!=='object'||Array.isArray(v))throw Error('Ventilation invalide.');for(const [label,n] of Object.entries(v)){if(!integer(n)||(n>0&&n<K))throw Error('Petit effectif non protégé.');g[k][label]=add(g[k][label]||0,n);}}if(Object.hasOwn(d.org,"Ventilation organisation masquée"))orgMasked=true;for(const [k,v] of Object.entries(d.org))org[k]=add(Object.hasOwn(org,k)?org[k]:0,v);if(d.delayStatus==='unavailable')delayUnavailable=true;else if(d.delayStatus==='masked')delayMasked=true;else if(d.delayStatus==='empty'&&d.delay===null){}else if(d.delayStatus==='available'&&Array.isArray(d.delay)&&integer(d.delay[0])&&integer(d.delay[1])&&d.delay[1]>0&&d.delay[1]>=K){delaySum+=d.delay[0];delayN+=d.delay[1];}else throw Error('Délai invalide.');}}
const compKeys=groups.filter(k=>k==='composition'||k.startsWith('composition_'));for(const k of compKeys){const missing=cells.some(cell=>{const d=parse(cell.Pilotage_Detail_JSON,true);const rows=year?[d[year]]:Object.values(d);return !rows.some(r=>r?.compositionMethod==='habilitations-actives-v1');});if(missing&&(!year||k!=='composition'))g[k]=UNAVAILABLE;}if(orgMasked){for(const k of Object.keys(org))if(k!=="fiches")delete org[k];org["Ventilation organisation masquée"]=null;}return {totals,groups:g,org,policy,delay:delayUnavailable||delayMasked||!delayN?null:Math.round(delaySum/delayN*10)/10,delayStatus:delayUnavailable?UNAVAILABLE:delayMasked?MASK:!delayN?EMPTY:null};}
function sliceYears(cells,from,to){
 validateScope(cells);policyOf(cells);
 if(typeof from!=='string'||typeof to!=='string'||!/^\d{4}$/.test(from)||!/^\d{4}$/.test(to)||from<'1900'||to>'9998'||from>to)throw Error('Période d’exercices invalide.');
 const keep=map=>{if(Object.keys(map).some(y=>!/^\d{4}$/.test(y)||y<'1900'||y>'9998'))throw Error('Exercice invalide.');return Object.fromEntries(Object.entries(map).filter(([y])=>y>=from&&y<=to));};
 return cells.map(c=>{const base=parse(c.Pilotage_JSON),detail=parse(c.Pilotage_Detail_JSON,true);const raw=JSON.parse(c.Pilotage_Detail_JSON);return {...c,Pilotage_JSON:JSON.stringify(keep(base)),Pilotage_Detail_JSON:JSON.stringify({...raw,attestedBlocks:raw.attestedBlocks.filter(k=>k.slice(0,4)>=from&&k.slice(0,4)<=to),years:keep(detail)})};});
}
// Présence dans les projections déjà autorisées, et non certification des remontées.
function annualCoverage(cells,years){
 validateScope(cells);policyOf(cells);
 if(!Array.isArray(years)||!years.length||new Set(years).size!==years.length||years.some(y=>typeof y!=='string'||!/^\d{4}$/.test(y)||y<'1900'||y>'9998'))throw Error('Exercices invalides.');
 const maps=cells.map(c=>[parse(c.Pilotage_JSON),parse(c.Pilotage_Detail_JSON,true)]);
 return years.map(year=>{let observed=0;for(const [base,detail] of maps){validateYear(base,detail,year);if(Object.hasOwn(base,year)||Object.hasOwn(detail,year))observed++;}return {year,observed,expected:cells.length,status:observed===0?NOT_OBSERVED:observed===cells.length?'Observé':PARTIAL};});
}
function coverageTable(coverage){return {title:'Couverture des projections annuelles',headers:['Exercice','Cellules observées / attendues'],rows:coverage.map(c=>[c.year,c.observed+' / '+c.expected+' — '+c.status])};}
function annualYears(cells){return [...new Set(cells.flatMap(c=>[...Object.keys(parse(c.Pilotage_JSON)),...Object.keys(parse(c.Pilotage_Detail_JSON,true))]))].sort();}
function requireAnnualCoverage(cells,years){const coverage=annualCoverage(cells,years);const missing=coverage.filter(c=>c.observed<c.expected);if(missing.length){const none=coverage.every(c=>c.observed===0);throw Error((none?'Non observé : aucun exercice attesté.':PARTIAL+'.')+' '+missing.length+' exercice(s) sur '+coverage.length+' sans couverture de toutes les cellules. Aucun bilan ni export disponible.');}return coverage;}
function hasObservation(cells,year){validateScope(cells);policyOf(cells);return cells.some(c=>{const b=parse(c.Pilotage_JSON),d=parse(c.Pilotage_Detail_JSON,true);return year?Object.hasOwn(b,year)||Object.hasOwn(d,year):Object.keys(b).length>0||Object.keys(d).length>0;});}
const fmt=n=>n===null?UNAVAILABLE:typeof n==='number'?n.toLocaleString('fr-FR'):String(n);
function tables(data){const table=(title,rows)=>({title,headers:['Indicateur / modalité','Valeur'],rows});const out=[table('Activité consolidée',[...metrics.map(([k,l])=>[l,data.totals[k]===null?UNAVAILABLE:data.totals[k]]),['Délai moyen saisine → date de la première orientation au statut Réalisée (jours)',data.delayStatus||data.delay]])];for(const [k,v] of Object.entries(data.groups)){out.push(table(groupLabels[k]||k,v===null?[['Distribution masquée',MASK]]:v===UNAVAILABLE?[['Distribution indisponible',UNAVAILABLE]]:Object.entries(v).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'fr'))));}out.push(table('Organisation — fiches par exercice',Object.keys(data.org).length?Object.entries(data.org).map(([k,v])=>[k,v===null?MASK:v]).sort((a,b)=>a[0].localeCompare(b[0],'fr')):[['Photographie attestée',UNAVAILABLE]]));return out;}
function comparison(cells,end,span=5){
 validateScope(cells);policyOf(cells);
 if(![3,5,10].includes(span))throw Error('Durée de comparaison invalide.');
 const observed=new Set();for(const c of cells){for(const y of [...Object.keys(parse(c.Pilotage_JSON)),...Object.keys(parse(c.Pilotage_Detail_JSON,true))]){if(!/^\d{4}$/.test(y)||Number(y)<1900||Number(y)>9998)throw Error('Exercice invalide.');observed.add(y);}}
 if(!end){if(!observed.size)return {years:[],rows:[],tables:[]};end=[...observed].sort().at(-1);}
 if(typeof end!=='string'||!/^\d{4}$/.test(end)||Number(end)<1900||Number(end)>9998)throw Error('Exercice invalide.');
 const years=Array.from({length:Math.min(span,Number(end)-1899)},(_,i)=>String(Number(end)-Math.min(span,Number(end)-1899)+1+i));
 const coverage=annualCoverage(cells,years);const annual=coverage.map(c=>c.observed===c.expected?aggregate(cells,c.year):null);
 const defs=[...metrics,['delay','Délai moyen de la première orientation (jours)']];
 const rows=defs.map(([k,label])=>({label,values:annual.map((a,i)=>a===null?coverage[i].status:k==='delay'?(a.delayStatus||a.delay):a.totals[k]===null?UNAVAILABLE:a.totals[k])}));
 return {years,rows,coverage,tables:[coverageTable(coverage),...years.map((y,i)=>({title:y+' — Cohorte de saisine',headers:['Indicateur','Valeur'],rows:rows.map(r=>[r.label,r.values[i]])}))]};
}
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
const sections=[['all','Vue d’ensemble'],['activity','Activité'],['themes','Faits et discriminations'],['persons','Personnes concernées'],['care','Accompagnement et suites'],['org','Organisation des cellules'],['compare','Comparaison annuelle']];
const labels=Object.fromEntries(metrics);
function dashboard(root,cells,national,ctx={}){
 if(!root)return;
 const oldY=root.querySelector('[data-pilotage-year]')?.value,oldC=root.querySelector('[data-pilotage-cell]')?.value;
 let which=root.querySelector('[data-pilotage-group][aria-pressed="true"]')?.dataset.pilotageGroup||'all',role=root.querySelector('[data-pilotage-role][aria-pressed="true"]')?.dataset.pilotageRole||roles[0];
 if(which==='cross')which='persons'; const choices={};let personAxis=root.querySelector('[data-pilotage-axis]')?.value||axes[0];if(!personAxes.includes(personAxis))personAxis=personAxes[0];let crossRow=root.querySelector('[data-cross-row]')?.value||'catégorie',crossCol=root.querySelector('[data-cross-col]')?.value||'genre';if(!dimensions[crossRow]||!dimensions[crossCol]||crossRow===crossCol){crossRow='catégorie';crossCol='genre';}
 const oldExport=root.querySelector('[data-pilotage-export-scope]')?.value||'all';
 const oldSpan=root.querySelector('[data-pilotage-span]')?.value||'5';
 const oldChart=root.querySelector('[data-pilotage-chart-metric]')?.value||'0';let chartMetric=oldChart;
 const oldFrom=root.querySelector('[data-pilotage-from]')?.value,oldTo=root.querySelector('[data-pilotage-to]')?.value;
 const oldPeriodFrom=root.querySelector('[data-period-from]')?.value,oldPeriodTo=root.querySelector('[data-period-to]')?.value,oldPeriodMode=root.querySelector('[data-period-mode]')?.value,oldSchoolYear=root.querySelector('[data-period-school-year]')?.value;
 root.replaceChildren(); const shell=el('div',undefined,'pilotage-shell');root.append(shell);
 const header=el('div',undefined,'pilotage-heading');header.append(el('h2',national?'Pilotage national VDHAS':'Pilotage de ma cellule'),el('span','R12.45.145','pilotage-version'));shell.append(header);
 const methodology=el('details',undefined,'pilotage-method');methodology.append(el('summary','Périmètre, méthode et confidentialité'),el('p',note,'hint'));// La méthode reste disponible sans occuper la première zone de lecture.
 try{
  validateScope(cells);
  policyOf(cells);
  const ys=[...new Set(cells.flatMap(c=>[...Object.keys(parse(c.Pilotage_JSON)),...Object.keys(parse(c.Pilotage_Detail_JSON,true))]))].filter(y=>/^\d{4}$/.test(y)).sort().reverse();
  const filters=el('section',undefined,'pilotage-filter-box');filters.append(el('h3','Période et périmètre'),el('p','Choisissez la période de saisine à analyser. Les dates sont incluses.','pilotage-filter-hint'));const quick=el('div',undefined,'pilotage-quick');quick.setAttribute('role','group');quick.setAttribute('aria-label','Choix rapide de la période');filters.append(quick);const toolbar=el('div',undefined,'pilotage-toolbar'),sel=el('select'),cs=el('select');sel.dataset.pilotageYear='';cs.dataset.pilotageCell='';
  sel.add(new Option('Toutes les années observées',''));for(const y of ys)sel.add(new Option(y,y));if(ys.length)sel.add(new Option('Période d’exercices complets','__range__'));sel.add(new Option('Année scolaire / dates personnalisées','__blocks__'));
  cs.add(new Option(national?'Toutes les cellules':'Toutes mes cellules',''));for(const c of cells)cs.add(new Option(c.Nom||c.Code||'Cellule '+c.id,String(c.id)));
  for(const [control,old] of [[sel,oldY],[cs,oldC]]){if(old&&![...control.options].some(o=>o.value===old))control.add(new Option('Sélection précédente indisponible',old));}
  for(const [label,control,old] of [['Année de saisine / exercice',sel,oldY],['Périmètre',cs,oldC]]){if([...control.options].some(o=>o.value===old))control.value=old;const lab=el('label',label,'field');lab.append(control);toolbar.append(lab);}
  const from=el('select'),to=el('select');from.dataset.pilotageFrom='';to.dataset.pilotageTo='';for(const y of ys){from.add(new Option(y,y));to.add(new Option(y,y));}for(const [control,old] of [[from,oldFrom],[to,oldTo]])if(old&&!ys.includes(old))control.add(new Option(old+' (non observé)',old));from.value=oldFrom||ys.at(-1)||'';to.value=oldTo||ys[0]||'';const fromLabel=el('label','Du 1er janvier','field'),toLabel=el('label','Au 31 décembre','field');fromLabel.append(from);toLabel.append(to);toolbar.append(fromLabel,toLabel);
  const periodMode=el('select'),schoolYear=el('select'),periodFrom=el('input'),periodTo=el('input');periodMode.dataset.periodMode='';schoolYear.dataset.periodSchoolYear='';periodFrom.dataset.periodFrom='';periodTo.dataset.periodTo='';periodFrom.type=periodTo.type='date';
  periodMode.add(new Option('Année scolaire','school'));periodMode.add(new Option('Année civile (blocs protégés)','calendar'));periodMode.add(new Option('Période personnalisée (blocs complets)','custom'));periodMode.add(new Option('Dates personnalisées (fourchettes protégées)','bounds'));
  const now=new Date(),currentYear=now.getFullYear(),school=now.getMonth()>=8?currentYear:currentYear-1;const periodYears=[...new Set([String(currentYear),String(school),...ys,...ys.map(y=>String(Number(y)-1))])].filter(y=>Number(y)>=1900&&Number(y)<9998).sort().reverse();for(const y of periodYears)schoolYear.add(new Option(y,y));schoolYear.value=periodYears.includes(oldSchoolYear)?oldSchoolYear:String(school);periodMode.value=['school','calendar','custom','bounds'].includes(oldPeriodMode)?oldPeriodMode:'school';periodFrom.value=oldPeriodFrom||school+'-09-01';periodTo.value=oldPeriodTo||(school+1)+'-08-31';
  const periodLabels=[[periodMode,'Type de période'],[schoolYear,'Année de début'],[periodFrom,'Du (inclus)'],[periodTo,'Au (inclus)']].map(([input,title])=>{const l=el('label',title,'field');l.append(input);toolbar.append(l);return l;});
  function usePreset(){if(['school','calendar'].includes(periodMode.value)){const [a,b]=window.SigmaPilotagePeriods.preset(periodMode.value,Number(schoolYear.value));periodFrom.value=a;periodTo.value=b;}draw();}
  periodMode.onchange=schoolYear.onchange=usePreset;periodFrom.onchange=periodTo.onchange=()=>{if(periodMode.value!=='bounds')periodMode.value='custom';draw();};
  const span=el('select');span.dataset.pilotageSpan='';for(const n of [3,5,10])span.add(new Option(n+' ans',String(n)));span.value=['3','5','10'].includes(oldSpan)?oldSpan:'5';const spanLabel=el('label','Durée de comparaison','field');spanLabel.append(span);toolbar.append(spanLabel);
  const periodHint=el('p','','pilotage-filter-hint');periodHint.setAttribute('role','status');filters.append(toolbar,periodHint);shell.append(filters);
  const shortcuts=[['civil','Année civile'],['school','Année scolaire'],['range','Plusieurs années'],['bounds','Dates personnalisées']];
  for(const [key,label] of shortcuts){const b=el('button',label,'pilotage-quick-button');b.type='button';b.dataset.periodShortcut=key;b.addEventListener('click',()=>{if(key==='civil'){sel.value=ys.includes(oldY)?oldY:(ys[0]||'');if(which==='compare'||which==='org'){draw();return;}draw();}else if(key==='range'){if(!ys.length)return;sel.value='__range__';draw();}else{sel.value='__blocks__';periodMode.value=key;if(['compare','org'].includes(which))which='all';if(key==='school')usePreset();else draw();}});if(key==='range'&&!ys.length)b.disabled=true;quick.append(b);}

  const nav=el('nav',undefined,'pilotage-tabs');nav.setAttribute('aria-label','Rubriques statistiques');
  for(const [k,l] of sections){const b=el('button',l,'pilotage-tab');b.type='button';b.dataset.pilotageGroup=k;b.addEventListener('click',()=>{which=k;draw();});nav.append(b);}shell.append(nav);
  const exports=el('div',undefined,'pilotage-exports'),scope=el('select');scope.dataset.pilotageExportScope='';scope.add(new Option('Rapport complet','all'));scope.add(new Option('Rubrique affichée','current'));scope.value=oldExport;const scopeLabel=el('label','Périmètre de l’export','field');scopeLabel.append(scope);
  const excel=el('button','Exporter Excel (.xlsx)','btn btn-light'),ppt=el('button','Exporter PowerPoint (.pptx)','btn btn-light'),analysis=el('button','Exporter base analystes (.xlsx)','btn btn-light pilotage-analyst-button');for(const b of [excel,ppt,analysis])b.type='button';const reportActions=el('div',undefined,'pilotage-export-actions');reportActions.append(el('strong','Bilans mis en forme'),excel,ppt);const dataActions=el('div',undefined,'pilotage-export-actions');dataActions.append(el('strong','Données pour analyse'),analysis,el('small','Une ligne par indicateur ou modalité publié(e). Agrégats uniquement, masquages conservés.','pilotage-export-hint'));exports.append(scopeLabel,reportActions,dataActions);shell.append(exports);
  const msg=el('p','','pilotage-message');msg.setAttribute('role','status');shell.append(msg);
  const context=el('div',undefined,'pilotage-context');context.setAttribute('role','status');shell.insertBefore(context,exports);
  const body=el('div',undefined,'pilotage-body');shell.append(body,methodology);let current=null,complete=null;
  function tablePanel(t,chart=true){
   const panel=el('details',undefined,'pilotage-card');panel.open=true;const heading=el('summary',t.title,'pilotage-card-title');panel.append(heading);if(t.rows.length>1)heading.append(el('span',t.rows.length+' lignes','pilotage-detail-count'));
   if(!t.rows.length){panel.append(el('p','Aucune donnée renseignée pour cette ventilation.','pilotage-empty'));return panel;}
   if(t.rows.length===1&&t.rows[0][1]===MASK&&t.rows[0][0]==='Distribution masquée'){panel.append(el('p','Distribution masquée','pilotage-empty'));return panel;}
   const scroll=el('div',undefined,'pilotage-table-scroll'),tbl=el('table',undefined,'pilotage-table'),head=el('thead'),tr=el('tr');for(const h of t.headers){const th=el('th',h);th.scope='col';tr.append(th);}head.append(tr);tbl.append(head);
   const tb=el('tbody'),max=Math.max(1,...t.rows.map(r=>typeof r[1]==='number'?r[1]:0));
   for(const [label,v] of t.rows){const row=el('tr'),td=el('th',label,'pilotage-row-label'),value=el('td',v===null||typeof v==='string'?'—':fmt(v));td.scope='row';if(v===null||typeof v==='string'){value.className='pilotage-muted';value.textContent=fmt(v);value.title=fmt(v);}if(chart&&typeof v==='number'&&v>0){const track=el('div',undefined,'pilotage-track'),bar=el('div');bar.style.width=(v/max*100)+'%';track.setAttribute('aria-hidden','true');track.append(bar);td.append(track);}row.append(td,value);tb.append(row);}
   tbl.append(tb);scroll.append(tbl);panel.append(scroll);if(chart&&t.rows.some(r=>typeof r[1]==='number'&&r[1]>0)){panel.classList.add('pilotage-count-chart');panel.append(el('p','Barres proportionnelles au maximum de cette ventilation, en effectifs.','pilotage-chart-caption'));}return panel;
  }
  function coveragePanel(coverage){const panel=tablePanel(coverageTable(coverage),false);panel.open=false;panel.classList.add('pilotage-coverage');const full=coverage.filter(c=>c.observed===c.expected).length;panel.firstChild.textContent='Couverture des projections annuelles — '+full+' / '+coverage.length+' exercice(s) entièrement observé(s)';return panel;}
  // Graphique exclusivement dérivé des valeurs déjà publiées dans la comparaison.
  // Un exercice incomplet/masqué/indisponible ne produit jamais de barre ni de zéro.
  function comparisonChart(comp){
   const panel=el('section',undefined,'pilotage-trend');panel.append(el('h4','Évolution de l’indicateur sélectionné'));
   const select=el('select');select.dataset.pilotageChartMetric='';const label=el('label','Indicateur','field');for(const [i,r] of comp.rows.entries())select.add(new Option(r.label,String(i)));select.value=comp.rows[Number(chartMetric)]?chartMetric:'0';label.append(select);panel.append(label);
   const chart=el('div',undefined,'pilotage-trend-chart');panel.append(chart);
   function render(){chartMetric=select.value;const r=comp.rows[Number(chartMetric)];chart.replaceChildren();if(!r)return;const nums=r.values.filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0);const max=Math.max(1,...nums);for(const [i,y] of comp.years.entries()){const v=r.values[i],line=el('div',undefined,'pilotage-trend-row');line.append(el('span',y,'pilotage-trend-year'));const track=el('div',undefined,'pilotage-trend-track');track.setAttribute('aria-hidden','true');if(typeof v==='number'&&Number.isFinite(v)&&v>=0){const bar=el('div',undefined,'pilotage-trend-bar');bar.style.width=(100*v/max)+'%';track.append(bar);}else{track.classList.add('pilotage-trend-gap');}line.append(track,el('strong',fmt(v),'pilotage-trend-value'));chart.append(line);}}
   select.addEventListener('change',render);render();panel.append(el('p','Années de saisine, état actuel. Les exercices incomplets, non renseignés ou indisponibles ne sont pas représentés par une valeur numérique.','pilotage-subtitle'));return panel;
  }
  function cards(data,keys){const grid=el('div',undefined,'pilotage-kpis');for(const k of keys){const v=data.totals[k],card=el('div',undefined,'pilotage-kpi');card.append(el('span',labels[k]),el('strong',v===null?'—':fmt(v),v===null||typeof v==='string'?'pilotage-muted':'pilotage-number'));if(v===null){card.append(el('small','Indisponible'));}grid.append(card);}return grid;}
  function group(title,desc){const node=el('section',undefined,'pilotage-section');node.append(el('h3',title));if(desc)node.append(el('p',desc,'pilotage-subtitle'));body.append(node);return node;}
  function panels(parent,ts,chart=true,wide=false){const grid=el('div',undefined,'pilotage-panels');if(wide)grid.classList.add('pilotage-panels-wide');for(const t of ts)grid.append(tablePanel(t,chart));parent.append(grid);}
  function roleControls(controls){
   const nav2=el('nav',undefined,'pilotage-role-tabs');nav2.setAttribute('aria-label','Rôle de la personne');
   for(const r of roles){const b=el('button',r,'pilotage-tab');b.type='button';b.dataset.pilotageRole=r;b.setAttribute('aria-pressed',String(r===role));b.onclick=()=>{role=r;draw();};nav2.append(b);}controls.append(el('span','Rôle de la personne','pilotage-control-label'),nav2);
  }
  function personPanels(parent,ts,chart,data){
   const controls=el('div',undefined,'pilotage-person-controls');roleControls(controls);
   const select=el('select');select.dataset.pilotageAxis='';const lab=el('label','Ventilation principale','field');for(const axis of profileAxes)select.add(new Option(dimensions[axis],axis));if(!profileAxes.includes(personAxis))personAxis='genre';select.value=personAxis;lab.append(select);controls.append(lab);parent.append(controls);
   select.onchange=()=>{personAxis=select.value;delete choices.persons;draw();};
   panels(parent,ts.filter(t=>t.title===role+' / '+personAxis),chart,true);
   crossPanels(parent,data,'persons',false);
  }
  function crossPanels(parent,data,section,withRole=true){
   const available=contextAxes(section);if(!available.length)return [];
   const state=choices[section]||(choices[section]={row:section==='persons'?personAxis:available[0],col:section==='persons'&&personAxis==='genre'?'catégorie':'genre',open:false});
   if(!available.includes(state.row))state.row=available[0];if(!profileAxes.includes(state.col)||state.col===state.row)state.col=profileAxes.find(d=>d!==state.row);
   crossRow=state.row;crossCol=state.col;
   const box=el('details',undefined,'pilotage-card');box.dataset.contextCross=section;box.open=state.open;box.ontoggle=()=>{state.open=box.open;};box.append(el('summary','Croiser les données de cette rubrique','pilotage-card-title'));parent.append(box);parent=box;
   const controls=el('div',undefined,'pilotage-person-controls');if(withRole)roleControls(controls);
   const fields=el('div',undefined,'pilotage-toolbar');for(const [k,value,title,options] of [['row',crossRow,'Lignes',available],['col',crossCol,'Colonnes',profileAxes]]){
    const lab=el('label',title,'field'),select=el('select');select.dataset[k==='row'?'crossRow':'crossCol']='';
    for(const d of options){const o=new Option(dimensions[d],d);if(k==='col')o.disabled=d===crossRow;select.add(o);}
    select.value=value;lab.append(select);fields.append(lab);select.onchange=()=>{state[k]=select.value;if(state.row===state.col)state.col=profileAxes.find(d=>d!==state.row);state.open=true;draw();};
   }controls.append(fields);parent.append(controls);
   const key=crossKey(role,crossRow,crossCol).key;
   const exportTables=tables(data).filter(t=>t.title===key);
   const m=crossMatrix(data.groups,role,crossRow,crossCol);if(m.status!=='Observé'){parent.append(el('p',m.status==='Masqué'?'Croisement masqué : une ou plusieurs modalités ne peuvent être diffusées selon la politique.':m.status,'pilotage-empty'));return exportTables;}
   const scroll=el('div',undefined,'pilotage-table-scroll'),tab=el('table',undefined,'pilotage-table');tab.dataset.crossMatrix='';
   const head=el('thead'),tr=el('tr');const corner=el('th',dimensions[crossRow]+' / '+dimensions[crossCol]);corner.scope='col';tr.append(corner);
   for(const c of m.columns){const th=el('th',c);th.scope='col';th.style.textAlign='right';tr.append(th);}head.append(tr);tab.append(head);
   const body2=el('tbody');for(const [i,r] of m.rows.entries()){const line=el('tr'),th=el('th',r);th.scope='row';line.append(th);for(const n of m.values[i]){const td=el('td',fmt(n));td.style.textAlign='right';line.append(td);}body2.append(line);}tab.append(body2);scroll.append(tab);parent.append(scroll,el('p','Nombre de dossiers distincts par combinaison ; un dossier peut relever de plusieurs modalités. Aucun total additif. Croisement : cooccurrence dans un même dossier, non attribution d’un fait ou d’une action à une personne.','hint'));return exportTables;
  }
  function carePanels(ts,chart){
   const actions=ts.filter(t=>[groupLabels.orientations,groupLabels.aids].includes(t.title));
   const suites=ts.filter(t=>[groupLabels.suites,groupLabels.at_measure_status,groupLabels.at_legacy_status,groupLabels.at_victim_info].includes(t.title));
   const detail=ts.filter(t=>!actions.includes(t)&&!suites.includes(t));
   if(detail.length)panels(group('Entretiens et rapports','Compteurs de prise en charge et de traitement.'),detail,false,true);
   if(actions.length)panels(group('Orientations et aides','Actions réalisées — dossiers distincts.'),actions,chart);
   if(suites.length)panels(group('Suites et autorités de traitement','Mesures, états de suivi et information du personnel victime. Les modalités peuvent se cumuler.'),suites,chart);
  }
  function makeTable(title,rows){return {title,headers:['Indicateur / modalité','Valeur'],rows};}
  let generation=0;
  async function draw(){
   const ticket=++generation;
   body.replaceChildren();msg.textContent='';current=complete=null;excel.disabled=ppt.disabled=analysis.disabled=true;
   for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.pilotageGroup===which));
   const blocks=sel.value==='__blocks__';spanLabel.hidden=which!=='compare'||blocks;span.disabled=which!=='compare'||blocks;scope.disabled=which==='compare';const ranged=sel.value==='__range__';fromLabel.hidden=toLabel.hidden=!ranged;from.disabled=!ranged||which==='compare';to.disabled=!ranged;periodLabels.forEach((l,i)=>{l.hidden=!blocks||(i===1&&['custom','bounds'].includes(periodMode.value));l.querySelector('input,select').disabled=l.hidden;});
   const shortcut=blocks?periodMode.value:ranged?'range':'civil';for(const b of quick.children)b.setAttribute('aria-pressed',String(b.dataset.periodShortcut===shortcut));
   filters.classList.toggle('pilotage-custom-active',blocks&&['bounds','custom'].includes(periodMode.value));
   periodLabels[2].classList.toggle('pilotage-date-emphasis',blocks);periodLabels[3].classList.toggle('pilotage-date-emphasis',blocks);
   const dateFR=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-').reverse().join('/'):'—';const periodText=blocks?'Du '+dateFR(periodFrom.value)+' au '+dateFR(periodTo.value):ranged?(which==='compare'?'Jusqu’à '+to.value+' · '+span.value+' ans':from.value+' – '+to.value):which==='compare'?(sel.value?'Jusqu’à '+sel.value:'Dernier exercice observé')+' · '+span.value+' ans':sel.value||'Toutes les années observées';
   context.replaceChildren();for(const [k,v] of [['Périmètre',cs.selectedOptions[0]?.textContent||'Indisponible'],['Période demandée',periodText],['Rubrique',sections.find(([k])=>k===which)?.[1]||'']]){const n=el('div');n.append(el('span',k),el('strong',v));context.append(n);}
   periodHint.textContent=blocks?(periodMode.value==='bounds'?'Dates libres : les résultats sont des fourchettes protégées si les bornes ne correspondent pas aux blocs disponibles.':periodMode.value==='custom'?'Période consolidée : bornes de blocs calendaires complets (janvier–août, septembre–décembre).':'Période consolidée sur les blocs disponibles.'):ranged?'Bilan sur des années civiles complètes.':'Bilan civil : choisissez un exercice ou toutes les observations disponibles.';
   try{
    await verifyFresh(cells,ctx);if(ticket!==generation||!shell.isConnected)return;
    const sourceSubset=cs.value?cells.filter(c=>String(c.id)===cs.value):cells;if(!sourceSubset.length)throw Error('La cellule précédemment sélectionnée n’est plus disponible. Choisissez un autre périmètre.');const subset=ranged&&which!=='compare'?sliceYears(sourceSubset,from.value,to.value):sourceSubset;const selectedYear=ranged?(from.value===to.value?from.value:''):sel.value;
    if(blocks&&['compare','org'].includes(which)){body.append(el('p',which==='org'?'Les statistiques d’organisation sont suspendues sans photographie dédiée et datée.':'La comparaison annuelle reste disponible avec les exercices civils. Sélectionnez une autre rubrique pour le bilan de période.','pilotage-empty'));return;}
    if(which==='compare'){
     const comp=comparison(subset,ranged?to.value:sel.value,Number(span.value));
     const g=group('Comparaison annuelle des cohortes',comparisonNote+' Le filtre année fixe le dernier exercice ; à défaut, le dernier exercice observé dans le périmètre.');
     if(!comp.years.length){g.append(el('p','Aucun exercice observé dans ce périmètre.','pilotage-empty'));return;}
     g.append(comparisonChart(comp));
     const scroll=el('div',undefined,'pilotage-table-scroll'),table=el('table',undefined,'pilotage-table'),thead=el('thead'),tr=el('tr');
     table.style.minWidth=(280+110*comp.years.length)+'px';const heading=el('th','Indicateur');heading.scope='col';heading.style.width='280px';tr.append(heading);for(const y of comp.years){const th=el('th',y);th.scope='col';th.style.width='110px';th.style.textAlign='right';tr.append(th);}thead.append(tr);table.append(thead);
     const tb=el('tbody');for(const r of comp.rows){const line=el('tr'),th=el('th',r.label);th.scope='row';line.append(th);for(const v of r.values){const td=el('td',fmt(v));td.style.textAlign='right';if(typeof v==='string')td.className='pilotage-muted';line.append(td);}tb.append(line);}table.append(tb);scroll.append(table);const detail=el('details',undefined,'pilotage-comparison-details');detail.append(el('summary','Tableau comparatif complet'),scroll);g.append(detail,coveragePanel(comp.coverage));
     const policy=policyOf(subset);const meta={statisticalMode:'PRODUCTION',threshold:policyOf(subset).threshold,policyId:policyOf(subset).policyId,policySha256:policyOf(subset).policySha256,version:'SIGMA '+VERSION,title:'Comparaison annuelle des cohortes',scope:cs.selectedOptions[0].textContent,year:comp.years[0]+' – '+comp.years.at(-1),note:comparisonNote+' Seuil de confidentialité du pilotage : '+policy.threshold+' .'};
     if(!comp.coverage.some(c=>c.status==='Observé')){msg.textContent='Aucun exercice entièrement observé : export non disponible.';return;}current=complete={...meta,tables:comp.tables};excel.disabled=ppt.disabled=analysis.disabled=meta.threshold===0;if(meta.threshold===0)msg.textContent='Consultation interne sans seuil : exports SIGMA désactivés.';if(meta.threshold!==0)msg.textContent='Exports limités à la comparaison affichée ; les exercices incomplets ne contiennent aucun total.';return;
    }
    let annualStatus=null;
    if(!blocks){
     if(ranged){const years=Array.from({length:Number(to.value)-Number(from.value)+1},(_,i)=>String(Number(from.value)+i));annualStatus=requireAnnualCoverage(sourceSubset,years);}
     else if(selectedYear)annualStatus=requireAnnualCoverage(sourceSubset,[selectedYear]);
     else{const years=annualYears(sourceSubset);if(!years.length){body.append(el('p','Non observé : aucun exercice attesté dans ce périmètre. Aucun zéro imputé ; export non disponible.','pilotage-empty'));return;}annualStatus=requireAnnualCoverage(sourceSubset,years);}
    }
    if(blocks&&periodMode.value==='bounds'){
     const r=window.SigmaPilotagePeriods.interval(subset,periodFrom.value,periodTo.value);
     const all=tables(r.data).filter(t=>!t.title.startsWith('Organisation'));
     const explain=r.exact?'Les bornes correspondent à des blocs complets ; les valeurs publiables sont exactes.':'Fourchettes calculées uniquement à partir des blocs calendaires déjà publiés. Le minimum inclut les blocs entièrement compris ; le maximum inclut tous les blocs qui recouvrent la période. Il ne s’agit pas d’un comptage exact des dates intermédiaires. Le délai moyen est indisponible sur les blocs partiels.';
     const noteRange=explain+' Blocs utilisés : '+r.coveringFrom+' au '+r.coveringTo+'. Date de saisine, bornes incluses ; état actuel des dossiers. Tous les blocs attendus sont présents dans les agrégats des cellules sélectionnées ; couverture attestée ; pas de certification automatique des remontées. 0 = aucun élément comptabilisé pour le compteur concerné dans les blocs observés ; masqué = protection ; indisponible = calcul non fiable. Les résultats masqués restent masqués. Organisation et conventions exclues.'+(periodTo.value>new Date().toISOString().slice(0,10)?' Période en cours ou future : bilan provisoire à la date d’actualisation.':'');
     const rangeNotice=el('details',undefined,'pilotage-method');rangeNotice.append(el('summary',r.exact?'Résultats consolidés sur les blocs complets':'Fourchettes protégées — pas de comptage exact'),el('p',noteRange,'hint'));body.append(rangeNotice);
     let selected=all;
     if(which==='all'){
      const a=group('Activité en un coup d’œil','Date de saisine, bornes incluses.');a.append(cards(r.data,['total','new','active','closed','archived']));
      const follow=group('Prise en charge','Indicateurs clés du traitement.');follow.append(cards(r.data,['withInterview','orientations','approved','transmitted']));
      const themes=all.filter(t=>t.title===groupLabels.themes);panels(group('Nature des signalements','Les thèmes peuvent se cumuler.'),themes,false);
      selected=[makeTable('Activité en un coup d’œil',all[0].rows.slice(0,5)),makeTable('Prise en charge',all[0].rows.filter(([l])=>['withInterview','orientations','approved','transmitted'].some(k=>labels[k]===l))),...themes];
     }else{
      if(which==='activity')selected=[all[0]];
      else if(which==='themes')selected=all.filter(t=>[groupLabels.themes,groupLabels.criteria].includes(t.title));
      else if(which==='persons')selected=all.filter(t=>t.title===role+' / '+personAxis);
      else if(which==='care')selected=[makeTable('Accompagnement et traitement',all[0].rows.slice(7)),...all.filter(t=>[groupLabels.orientations,groupLabels.aids,groupLabels.suites,groupLabels.at_measure_status,groupLabels.at_legacy_status,groupLabels.at_victim_info].includes(t.title))];
      const description=r.exact?'Valeurs consolidées.':'Fourchettes, valeurs masquées ou indisponibles.';
      if(which==='care'){carePanels(selected,r.exact);selected.push(...crossPanels(group('Ventilations de l’accompagnement'),r.data,'care'));}
      else{const a=group(sections.find(([k])=>k===which)?.[1]||'Résultats',description);if(which==='persons'){personPanels(a,selected,r.exact,r.data);selected.push(...all.filter(t=>t.title===crossKey(role,crossRow,crossCol).key));}else{panels(a,selected,r.exact&&which==='themes',which==='themes');selected.push(...crossPanels(a,r.data,which));}}
     }
     const meta={statisticalMode:'PRODUCTION',threshold:policyOf(subset).threshold,policyId:policyOf(subset).policyId,policySha256:policyOf(subset).policySha256,version:'SIGMA '+VERSION,title:r.exact?'Bilan consolidé':'Bilan par fourchettes (non exact)',scope:cs.selectedOptions[0].textContent,year:'Du '+periodFrom.value+' au '+periodTo.value,note:noteRange};
     complete={...meta,tables:all};current={...meta,tables:selected};excel.disabled=ppt.disabled=analysis.disabled=meta.threshold===0;if(meta.threshold===0)msg.textContent='Consultation interne sans seuil : exports SIGMA désactivés.';return;
    }
    const data=blocks?window.SigmaPilotagePeriods.aggregate(subset,periodFrom.value,periodTo.value):aggregate(subset,selectedYear),all=tables(data).filter(t=>!blocks||!t.title.startsWith('Organisation')),activity=all[0];const policyLabel='Politique de confidentialité n° '+data.policy.policyId+(data.policy.threshold===0?' · consultation interne sans seuil, exports désactivés':' · protection active');
    if(!blocks){body.append(el('p',selectedYear||ranged?'Tous les exercices demandés sont présents pour chaque cellule. Les paires de blocs disposent d’attestations explicites ; pas de certification automatique des remontées.':'Toutes les années observées : somme des observations disponibles, pas un bilan exhaustif sur une période commune. Les cellules et exercices absents ne sont pas imputés.','hint'));}
    if(!blocks){all.push({title:'Organisation — conventions',headers:['Indicateur','Valeur'],rows:[['Photographie attestée indisponible',UNAVAILABLE]]});}
    const themeTables=all.filter(t=>[groupLabels.themes,groupLabels.criteria].includes(t.title));
    const careTables=[makeTable('Accompagnement et traitement',activity.rows.slice(7)),...all.filter(t=>[groupLabels.orientations,groupLabels.aids,groupLabels.suites,groupLabels.at_measure_status,groupLabels.at_legacy_status,groupLabels.at_victim_info].includes(t.title))];
    const orgTables=all.filter(t=>t.title.startsWith('Organisation')||t.title===groupLabels.composition);
    let filtered=all;
    const extractionDate=new Date().toISOString().slice(0,10),provisional=blocks&&periodTo.value>extractionDate;
    const meta={statisticalMode:'PRODUCTION',threshold:policyOf(subset).threshold,policyId:policyOf(subset).policyId,policySha256:policyOf(subset).policySha256,version:'SIGMA '+VERSION,title:national?'Pilotage national VDHAS':'Pilotage de la cellule',scope:cs.selectedOptions[0].textContent,year:blocks?('Du '+periodFrom.value+' au '+periodTo.value):ranged?('Du 01/01/'+from.value+' au 31/12/'+to.value):(sel.value||'Toutes les années observées'),note:blocks?'Cohortes de saisine, bornes incluses. Tous les dossiers enregistrés des cellules du périmètre, selon leur état actuel. Blocs janvier–août et septembre–décembre. Masquage complémentaire des blocs d’une année, seuil '+data.policy.threshold+'. Les valeurs masquées restent masquées dans les totaux et exports. Tous les blocs attendus sont présents dans les agrégats ; couverture attestée ; pas de certification automatique des remontées. Organisation et conventions hors de ce bilan. Qualification de confidentialité à compléter.'+(provisional?' Période en cours ou future : bilan provisoire à la date d’actualisation.':''):note+' '+policyLabel+'. Bilan civil : couverture détaillée dans le tableau dédié. Les exercices sans observation ne sont pas imputés ; la présence de données ne certifie pas la complétude des remontées.'+(ranged?' Période composée exclusivement d’exercices complets ; organisation historique et conventions exclues.':'')};
    if(!blocks){all.push(coverageTable(annualStatus));if(!selectedYear&&!ranged)meta.note+=' Toutes les années observées : somme des observations disponibles, non exhaustive sur une période commune.';}
    complete={...meta,tables:all};
    body.append(el('p',policyLabel+' · 0 = zéro observé ; masqué = protection ; indisponible = calcul non fiable ; non renseigné = valeur manquante ; non observé = couverture absente.','pilotage-legend'));if(blocks)body.append(el('p','Bilan consolidé sur tous les signalements enregistrés des cellules sélectionnées, y compris les dossiers non accessibles individuellement. Les bornes doivent correspondre à des blocs calendaires complets. Tous les blocs attendus sont présents ; couverture attestée ; pas de certification automatique des remontées. Les données décrivent l’état actuel, pas un arrêté historique. Organisation et conventions statistiques suspendues sans photographie attestée.','hint'));if(provisional)body.append(el('p','Période en cours ou future : bilan provisoire à la date d’actualisation.','hint'));
    if(which==='all'){
     const overview=group('Activité en un coup d’œil','État actuel des signalements reçus sur le périmètre sélectionné.');overview.append(cards(data,['total','new','active','closed','archived']));
     const follow=group('Prise en charge','Indicateurs clés du traitement des signalements.');follow.append(cards(data,['withInterview','orientations','approved','transmitted']));
     const charts=group('Nature des signalements','Les thèmes peuvent se cumuler.');panels(charts,[themeTables[0]]);
     if(!blocks){const org=group('Organisation des cellules','Photographie historique indisponible : aucune composition actuelle imputée.');const jump=el('button','Consulter l’organisation des cellules','btn btn-light');jump.type='button';jump.addEventListener('click',()=>{which='org';draw();nav.querySelector('[data-pilotage-group=org]')?.focus();});org.append(jump);}
     filtered=[makeTable('Activité en un coup d’œil',activity.rows.slice(0,5)),themeTables[0],makeTable('Prise en charge',['withInterview','orientations','approved','transmitted'].map(k=>[labels[k],data.totals[k]===null?UNAVAILABLE:data.totals[k]]))];
    }else if(which==='activity'){
     const a=group('Activité consolidée','Suivi des dossiers et de leur état actuel.');a.append(cards(data,['total','new','active','closed','archived']));
     const t=makeTable('Activité détaillée',activity.rows.slice(5));panels(a,[makeTable('État des dossiers',['new','active','closed'].map(k=>[labels[k],data.totals[k]===null?UNAVAILABLE:data.totals[k]])),t],false);filtered=[makeTable('Activité consolidée',activity.rows.slice(0,5)),t,...crossPanels(a,data,'activity')];
    }else if(which==='themes'){
     const a=group('Faits et discriminations','Dossiers distincts par thème ou critère ; un dossier peut apparaître dans plusieurs modalités. Barres en effectifs, pas en pourcentage.');panels(a,themeTables,true,true);filtered=[...themeTables,...crossPanels(a,data,'themes')];
    }else if(which==='persons'){
     const a=group('Personnes concernées','Chaque modalité compte des dossiers distincts, pas des personnes. Un dossier peut figurer dans plusieurs modalités.');filtered=all.filter(t=>t.title===role+' / '+personAxis);personPanels(a,filtered,true,data);filtered.push(...all.filter(t=>t.title===crossKey(role,crossRow,crossCol).key));
    }else if(which==='care'){
     const a=group('Prise en charge en un coup d’œil','Indicateurs clés du traitement.');a.append(cards(data,['withInterview','interviews','orientations','aids']));carePanels(careTables,true);filtered=[...careTables,...crossPanels(group('Ventilations de l’accompagnement'),data,'care')];
    }else if(which==='org'){
     panels(group('Organisation des cellules','Photographie historique et conventions statistiques indisponibles sans attestation dédiée.'),orgTables);filtered=orgTables;
    }
    if(!blocks)body.append(coveragePanel(annualStatus));
    current={...meta,tables:blocks?filtered:[...filtered.filter(t=>t.title!=='Couverture des projections annuelles'),coverageTable(annualStatus)]};excel.disabled=ppt.disabled=analysis.disabled=meta.threshold===0;if(meta.threshold===0)msg.textContent='Consultation interne sans seuil : exports SIGMA désactivés.';
   }catch(e){if(ticket!==generation||!shell.isConnected)return;current=complete=null;excel.disabled=ppt.disabled=analysis.disabled=true;body.replaceChildren(el('p','Pilotage indisponible : '+String(e.message||e),'pilotage-empty'));}
  }
  for(const input of [sel,cs,span,from,to])input.addEventListener('change',draw);
  for(const [btn,ext] of [[excel,'xlsx'],[ppt,'pptx'],[analysis,'analyst-xlsx']])btn.addEventListener('click',async()=>{try{const model=scope.value==='all'?complete:current;if(!model)throw Error('Aucun agrégat disponible.');if(model.threshold===0||policyOf(cells).threshold===0)throw Error('Exports interdits lorsque le seuil est désactivé.');if(!window.SigmaPilotageExport)throw Error('Module d’export indisponible.');await verifyFresh(cells,ctx);if(!root.isConnected||model!==(scope.value==='all'?complete:current))throw Error('Affichage modifié. Actualisez avant export.');window.SigmaPilotageExport.download(model,ext,ext==='analyst-xlsx'?{profile:national?'National':'Cellule',selection:which==='compare'?'Comparaison annuelle':scope.selectedOptions[0].textContent}:undefined);msg.textContent=which==='compare'?'Export préparé : comparaison affichée.':'Export préparé : '+scope.selectedOptions[0].textContent+'.';}catch(e){current=complete=null;excel.disabled=ppt.disabled=analysis.disabled=true;body.replaceChildren(el('p','Actualisation nécessaire avant nouvelle consultation.','pilotage-empty'));msg.textContent='Export impossible : '+String(e.message||e);}});
  draw();
 }catch(e){shell.append(el('p','Pilotage indisponible : '+String(e.message||e),'pilotage-empty'));const setup=el('section',undefined,'pilotage-section');setup.append(el('h3','Pour afficher les tableaux de bord'),el('p',national?'1. Créez une entité et une cellule d’écoute active. 2. En tant qu’administrateur métier, paramétrez une politique et déclarez les périodes observées. 3. Revenez ici et choisissez le périmètre. Aucun dossier n’est nécessaire pour ouvrir le paramétrage.':'La cellule doit être habilitée et la politique statistique définie par l’administration métier. Contactez l’administrateur si le pilotage reste indisponible.','hint'),el('p','Rubriques disponibles après configuration : activité, faits, personnes, accompagnement, organisation et comparaison annuelle.','hint'));if(national){const go=el('button','Ouvrir le paramétrage statistique','btn btn-light');go.type='button';go.onclick=()=>document.querySelector('[data-tab="stats-param"]:not([disabled])')?.click();setup.append(go);}shell.append(setup);}
}
return Object.freeze({aggregate,tables,dashboard,metrics,groups,note,policyOf,comparison,comparisonNote,hasObservation,sliceYears,annualCoverage,requireAnnualCoverage,verifyFresh,crossMatrix,contextAxes});});
