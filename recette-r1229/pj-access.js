/* SIGMA R12.29 — navigation documentaire. Ne confère aucun droit, ne transmet aucun jeton. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SigmaPJAccess=api;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
 const PAGES=Object.freeze({metier:29,cr:49,at:64,admin:73,dossier:77});
 const PAGE_LABELS={29:'Espace métier',49:'Mes comptes rendus',64:'Espace autorité de traitement',73:'Échanges administratifs — TEST',77:'Mes documents — dossiers TEST'};
 const COPY=Object.freeze({
  declarant:{title:'Mes documents',intro:'Vous souhaitez transmettre un justificatif ou un document complémentaire à votre écoutant ? Cet espace vous permet de le déposer et de consulter les fichiers que votre écoutant vous adresse.',hint:'Vous pouvez déposer un document indépendamment de votre décision sur le compte rendu. Ce dépôt ne valide pas et ne signe pas votre compte rendu. Si aucun échange n’est disponible, contactez votre écoutant.'},
  ec:{title:'Documents de mes dossiers',intro:'Déposez des pièces utiles au suivi de vos dossiers et consultez les documents transmis par les déclarants ou les interlocuteurs expressément habilités.',hint:'Choisissez le dossier et le sens d’échange autorisé. Une pièce n’est pas automatiquement partagée avec le RC ou une autorité de traitement.'},
  rc:{title:'Documents des dossiers',intro:'Consultez et transmettez les pièces expressément autorisées au titre de votre responsabilité de cellule.',hint:'L’accès documentaire dépend du dossier, de la levée de l’anonymat et des signatures applicables. Les documents administratifs sont dans un espace distinct.'},
  rcAdmin:{title:'Échanges administratifs',intro:'Transmettez vos conventions, avenants, bilans et documents d’organisation à l’administration métier. Consultez les consignes et modèles qu’elle vous adresse.',hint:'Réservez cet espace aux documents administratifs de votre cellule. N’y déposez aucune pièce nominative d’un signalement.'},
  an:{title:'Échanges administratifs',intro:'Consultez les documents transmis par les responsables de cellule et transmettez les consignes, modèles et documents administratifs à une cellule habilitée.',hint:'La diffusion à plusieurs cellules est un aperçu uniquement. Cet espace ne donne aucun droit sur les pièces nominatives des signalements.'},
  owner:{title:'Documents administratifs — supervision TEST',intro:'Consultez les échanges administratifs du laboratoire. Pour créer et déposer, utilisez un profil RC ou AN de recette habilité.',hint:'Les habilitations documentaires restent explicites. Ne pas utiliser le compte Owner pour prouver un refus d’accès.'},
  at:{title:'Pièces transmises pour traitement',intro:'Consultez les documents expressément joints à votre mission et transmettez les pièces de retour autorisées.',hint:'Vous n’accédez pas à l’ensemble du dossier. Les autorisations prennent fin selon le circuit de mission.'},
  generic:{title:'Documents autorisés',intro:'Consultez ou transmettez les pièces dans les échanges ouverts pour votre compte.',hint:'Si aucun échange n’est proposé, demandez à votre interlocuteur habilité de vérifier votre autorisation.'}
 });
 function roleCopy(role){return COPY[role]||COPY.generic;}
 function scopeRoles(scopes,mode){const roles=new Set();for(const s of scopes||[]){if(mode==='admin'){if(s.Role_RC_UI===true||s.Envoi_RC_UI===true)roles.add('rcAdmin');if(s.Role_AN_UI===true||s.Envoi_AN_UI===true)roles.add('an');continue;}if(mode!=='dossier')continue;const pair={'Déclarant vers EC':['declarant','ec'],'EC vers déclarant':['ec','declarant'],'EC vers RC':['ec','rc'],'RC vers EC':['rc','ec'],'RC vers AT':['rc','at'],'AT vers RC':['at','rc']}[s.Sens];if(!pair)continue;if(s.Emetteur_UI===true)roles.add(pair[0]);if(s.Destinataire_UI===true)roles.add(pair[1]);}return [...roles];}
 function resolveRole(scopes,mode){const roles=scopeRoles(scopes,mode);return roles.length===1?roles[0]:'generic';}
 function pageUrl(baseUrl,page,referrer='',single=false){if(!Object.values(PAGES).includes(page))throw Error('Page inconnue');const endpoint=new URL(baseUrl);if(endpoint.protocol!=='https:'&&!(endpoint.protocol==='http:'&&['localhost','127.0.0.1'].includes(endpoint.hostname)))throw Error('HTTPS requis');const match=endpoint.pathname.match(/^(.*?)\/api\/docs\/([a-z0-9_-]+)(?:\/|$)/i);if(!match)throw Error('Document indisponible');let origin=endpoint.origin;let org=match[1].match(/\/o\/[a-z0-9_-]+/i)?.[0]||'';if(referrer){const r=new URL(referrer);if(r.protocol!=='https:'&&!(r.protocol==='http:'&&['localhost','127.0.0.1'].includes(r.hostname)))throw Error('Origine invalide');origin=r.origin;org=org||r.pathname.match(/^\/o\/[a-z0-9_-]+/i)?.[0]||'';}const u=new URL(org+'/doc/'+match[2]+'/p/'+page,origin);if(single)u.searchParams.set('style','singlePage');return u.href;}
 function rows(t){if(!t||!Array.isArray(t.id))throw Error('Données indisponibles');return t.id.map((id,i)=>Object.fromEntries(Object.keys(t).map(k=>[k,k==='id'?id:t[k][i]])));}
 function countAttachments(v){if(!Array.isArray(v))return 0;return (v[0]==='L'?v.slice(1):v[0]==='r'&&Array.isArray(v[2])?v[2]:v).filter(x=>Number.isSafeInteger(x)&&x>0).length;}
 function stats(scopes,docs,mode){const active=new Set(scopes.filter(s=>mode==='admin'?s.Eligible_ACL===true:s.Valide_ACL===true).map(s=>s.id));const list=docs.filter(d=>active.has(d.Perimetre));return {scopes:active.size,total:list.length,pending:list.filter(d=>countAttachments(d.Fichier)===0).length,done:list.filter(d=>countAttachments(d.Fichier)===1).length};}
 const tables={dossier:['SIGMA_V2_PJ_DOSSIERS_AUTORISATIONS_TEST','SIGMA_V2_PJ_DOSSIERS_DOCUMENTS_TEST'],admin:['SIGMA_V2_PJ_ADMIN_PERIMETRES_TEST','SIGMA_V2_PJ_ADMIN_DOCUMENTS_TEST']};
 function pageUrlFromReferrer(referrer,page,single=false){if(!Object.values(PAGES).includes(page))throw Error('Page inconnue');if(!referrer)return null;const r=new URL(referrer);if(r.protocol!=='https:'&&!(r.protocol==='http:'&&['localhost','127.0.0.1'].includes(r.hostname)))return null;const m=r.pathname.match(/^(\/o\/[a-z0-9_-]+)?\/doc\/([a-z0-9_-]+)(?:\/|$)/i);if(!m)return null;const u=new URL((m[1]||'')+'/doc/'+m[2]+'/p/'+page,r.origin);if(single)u.searchParams.set('style','singlePage');return u.href;}
 function scopeLabel(scope,role,mode){if(mode!=='dossier'||role==='generic')return scope.Libelle||'Échange autorisé';const label=String(scope.Libelle||'Dossier').split(' — ')[0];const descriptions={'Déclarant vers EC':role==='declarant'?'Envoyer à mon écoutant':'Recevoir du déclarant','EC vers déclarant':role==='declarant'?'Recevoir de mon écoutant':'Envoyer au déclarant','EC vers RC':role==='ec'?'Envoyer au RC':'Recevoir de l’écoutant','RC vers EC':role==='ec'?'Recevoir du RC':'Envoyer à l’écoutant','RC vers AT':role==='at'?'Recevoir du RC':'Envoyer à l’autorité de traitement','AT vers RC':role==='at'?'Envoyer au RC':'Recevoir de l’autorité de traitement'};return descriptions[scope.Sens]?label+' — '+descriptions[scope.Sens]:scope.Libelle||label;}
 async function getLink(api,page,single){const direct=pageUrlFromReferrer(document.referrer,page,single);if(direct)return direct;const response=await api.getAccessToken({readOnly:true,route:{path:'/status',queryParams:[],method:'GET'}});return pageUrl(response.baseUrl,page,document.referrer,single);}
 // Navigation seulement : ne jamais déduire une identité d'une absence de lignes.
 // Le RC/EC revient à 29, le déclarant à 49, l'AT à 64. Si le profil est
 // inconnu ou multiple, proposer les espaces sans prétendre les autoriser.
 const RETURN_LABELS=Object.freeze({29:'Retour à l’espace métier',49:'Retour à mes comptes rendus',64:'Retour à mon espace de traitement'});
 function returnTargets(scopes,mode){
  if(mode==='admin')return {primary:PAGES.metier,pages:[PAGES.metier]};
  if(mode!=='dossier')return {primary:null,pages:[]};
  const known=[...new Set(scopeRoles(scopes,mode).map(r=>r==='declarant'?PAGES.cr:r==='at'?PAGES.at:PAGES.metier))];
  const all=[PAGES.metier,PAGES.cr,PAGES.at];
  return {primary:known.length===1?known[0]:null,pages:[...known,...all.filter(p=>!known.includes(p))]};
 }
 function mountReturn(host,{api,scopes=[],mode='dossier'}={}){
  if(!host||!api)return;
  const {primary,pages}=returnTargets(scopes,mode);
  host.hidden=!pages.length;
  if(!pages.length)return;
  const key=JSON.stringify([primary,pages]);
  if(host._pjReturnKey===key)return;
  host._pjReturnKey=key;
  const seq=(host._pjSeq||0)+1;host._pjSeq=seq;host.replaceChildren();
  const main=el('div',undefined,'sigma-pj-linkline');
  const note=el('p','Préparation des liens…','sigma-pj-note');note.setAttribute('role','status');
  if(!primary)host.append(el('strong','Choisissez votre espace de retour'));
  host.append(main);
  let other=main;
  if(primary&&pages.length>1){
   const details=el('details',undefined,'sigma-pj-help');details.append(el('summary','Autres espaces de retour'));
   other=el('div',undefined,'sigma-pj-linkline');details.append(other);host.append(details);
  }
  const links=pages.map(page=>{
   const a=el('a',RETURN_LABELS[page],'sigma-pj-link');a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-disabled','true');a.tabIndex=-1;
   (primary&&page!==primary?other:main).append(a);return {page,a};
  });
  host.append(note);
  presentationControls(host,links,mode);
  // Un seul appel de résolution d'URL. Ne conserver ni jeton ni identité.
  getLink(api,pages[0],true).then(url=>{
   if(host._pjSeq!==seq||!host.isConnected)return;
   const urls=links.map(({page})=>pageUrlFromReferrer(url,page,true));
   if(urls.some(u=>!u))throw Error('Document indisponible');
   links.forEach(({a},i)=>{a.href=urls[i];a.removeAttribute('aria-disabled');a.tabIndex=0;});
   note.textContent='Même document Grist · affichage épuré. Ces liens ne donnent aucun droit supplémentaire. En simulation « Voir en tant que », revenez à l’onglet initial : l’identité peut être perdue dans un nouvel onglet.';
  }).catch(()=>{
   if(host._pjSeq!==seq)return;
   host._pjReturnKey=null;
   note.textContent='Lien de retour indisponible. Revenez à l’onglet initial, ou cliquez sur Actualiser pour réessayer.';
  });
 }
 // Optional local presentation bridge. No identity, document data, or token is sent.
 // The normal links remain unchanged. The bridge only requests native Grist navigation.
 function presentationControls(host,links,mode){
  const box=el('details',undefined,'sigma-pj-help');
  box.append(el('summary','Présentation · Voir en tant que (même onglet) — R12.29.3'));
  const note=el('p','Activez le favori local Navigation SIGMA dans l’onglet Grist normal, puis utilisez un bouton ci-dessous. Sans ce favori, ouvrez la page via le menu Grist du même onglet.','sigma-pj-note');
  note.setAttribute('role','status');box.append(note);
  const line=el('div',undefined,'sigma-pj-linkline');box.append(line);
  const origin='https://grist.numerique.gouv.fr';
  for(const {page,a} of links){
   const b=el('button',PAGE_LABELS[page]||'Retour','sigma-pj-link');b.type='button';
   b.style.cursor='pointer';
   b.addEventListener('click',()=>{
    // Fail closed on missing link, unexpected origin, or an absent helper.
    let url;try{url=new URL(a.href);}catch(_){url=null;}
    if(!url||url.origin!==origin||window.parent===window){note.textContent='Navigation locale indisponible : utilisez le menu Grist de l’onglet initial. Aucun nouvel onglet ouvert.';return;}
    const requestId=globalThis.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2);
    b.disabled=true;note.textContent='Demande de navigation dans cet onglet…';
    let timer;
    function finish(message){clearTimeout(timer);window.removeEventListener('message',onReply);b.disabled=false;note.textContent=message;}
    function onReply(event){const x=event.data;if(event.source!==window.parent||event.origin!==origin||!x||x.type!=='sigma-pj-nav-result-v1'||x.requestId!==requestId)return;
     finish(x.ok===true?'Navigation demandée au menu Grist.':'Navigation non disponible : utilisez le menu Grist dans cet onglet.');}
    window.addEventListener('message',onReply);
    timer=setTimeout(()=>finish('Favori local non actif ou navigation indisponible. Utilisez le menu Grist du même onglet ; aucun nouvel onglet ouvert.'),1500);
    try{window.parent.postMessage({type:'sigma-pj-nav-v1',page,requestId},origin);}catch(_){finish('Navigation indisponible : utilisez le menu Grist du même onglet.');}
   });line.append(b);
  }
  host.append(box);
 }
 function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
 function mount(host,{api,role,mode='dossier',compact=false,single=true,returnOnly=false,page,label}={}){if(!host||!api)return;const seq=(host._pjSeq||0)+1;host._pjSeq=seq;host.replaceChildren();const copy=roleCopy(role),target=page||PAGES[mode];if(!returnOnly){host.append(el('h2',copy.title),el('p',copy.intro));const hint=el('p',copy.hint,'sigma-pj-note');host.append(hint);if(!compact){const m=el('div','Actualisation des échanges autorisés…','sigma-pj-stats');host.append(m);Promise.all(tables[mode].map(t=>api.fetchTable(t))).then(values=>{if(host._pjSeq!==seq||!host.isConnected)return;const s=stats(rows(values[0]),rows(values[1]),mode);m.replaceChildren();for(const [n,k] of [[s.total,'Documents'],[s.pending,'À joindre'],[s.done,'Déposés']]){const x=el('div',undefined,'sigma-pj-stat');x.append(el('strong',String(n)),el('span',k));m.append(x);}if(!s.scopes)m.append(el('p','Aucun échange actif pour ce compte.','sigma-pj-note'));}).catch(()=>{if(host._pjSeq===seq)m.textContent='Échanges non disponibles pour ce compte ou actualisation nécessaire.';});}
 const h=el('details',undefined,'sigma-pj-help');h.append(el('summary','Comment déposer une pièce jointe ?'));const ol=el('ol');for(const t of ['Ouvrez l’espace documentaire et choisissez « Nouveau dépôt ».','Indiquez un intitulé, puis cliquez sur « Préparer le dépôt ».','Dans le panneau de droite, vérifiez la référence et cliquez sur le trombone 📎 dans la colonne Pièce jointe. Choisissez un fichier TXT fictif, puis Ouvrir.','Vérifiez que l’état devient « Déposé » ; actualisez si nécessaire. Pour plusieurs fichiers, préparez un dépôt par fichier.'])ol.append(el('li',t));h.append(ol);host.append(h);}
 const line=el('div',undefined,'sigma-pj-linkline');const a=el('a',label||(returnOnly?'Retour à mon espace':'Ouvrir '+(mode==='admin'?'les échanges administratifs':'mes documents')),'sigma-pj-link');a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-disabled','true');a.tabIndex=-1;const info=el('span','Préparation du lien…','sigma-pj-note');line.append(a,info);host.append(line);presentationControls(host,[{page:target,a}],mode);getLink(api,target,single).then(url=>{if(host._pjSeq!==seq||!host.isConnected)return;a.href=url;a.removeAttribute('aria-disabled');a.tabIndex=0;info.textContent='Compte authentifié : ouverture en affichage épuré. En simulation « Voir en tant que », utilisez le mode Présentation ci-dessous ou le menu Grist du même onglet.';}).catch(()=>{if(host._pjSeq!==seq)return;info.textContent='Lien indisponible. Dans le menu Grist, ouvrez « '+PAGE_LABELS[target]+' ».';});
 }
 return {PAGES,COPY,roleCopy,resolveRole,pageUrl,pageUrlFromReferrer,scopeLabel,rows,stats,mount,returnTargets,mountReturn};
});
