/* SIGMA V2 R12.45.136 TEST — préparation, validation et rectification append-only.
   Les données importées sont exclusivement des agrégats et des empreintes de provenance.
   Aucun accès aux tables de dossiers, personnes, faits, entretiens ou pièces jointes.
*/
(function(root){
  'use strict';
  const VERSION='R12.45.136 TEST';
  const T={
    H:'SIGMA_V2_BILANS_HABILITATIONS_TEST',
    P:'SIGMA_V2_BILANS_PREPARATIONS_TEST',
    D:'SIGMA_V2_BILANS_DECISIONS_TEST',
    POL:'SIGMA_V2_BILANS_POLITIQUES_TEST',
    PUB:'SIGMA_V2_BILANS_HISTORIQUES_TEST'
  };
  const LABELS=[
    'Signalements reçus','Nouveaux','En cours','Clôturés','Dont archivés',
    'Dossiers avec uniquement des faits hors champ','Faits non retirés',
    'Dossiers avec entretien','Entretiens datés, non annulés, à la date du jour',
    'Orientations réalisées (dernière version)','Aides réalisées (dernière version)',
    'Dossiers avec rapport final validé',
    'Dossiers avec au moins une transmission à une autorité de traitement',
    'Délai moyen saisine → première orientation réalisée (jours)'
  ];
  const STATUS_LABEL={
    PUBLIE:'Valeur publiée',MASQUE:'Masqué',NON_RENSEIGNE:'Non renseigné',
    NON_OBSERVE:'Non observé',INDISPONIBLE:'Indisponible'
  };
  const HEX=/^[a-f0-9]{64}$/;
  const $=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;};
  const text=(node,value)=>{node.textContent=value==null?'':String(value);};
  const hash=async value=>{
    const bytes=new TextEncoder().encode(value);
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('');
  };
  const canon=value=>JSON.stringify(value);
  const scopeCodes=b=>{try{return JSON.parse(b.Codes_Cellules_JSON);}catch{return null;}};
  const dateOK=(a,b)=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(a||'')||!/^\d{4}-\d{2}-\d{2}$/.test(b||''))return false;
    const x=new Date(a+'T00:00:00Z'),y=new Date(b+'T00:00:00Z');
    if(!Number.isFinite(+x)||!Number.isFinite(+y))return false;
    return (a.endsWith('-01-01')&&b===a.slice(0,4)+'-12-31')||
      (a.endsWith('-09-01')&&b===String(+a.slice(0,4)+1)+'-08-31');
  };
  const provenanceFields=b=>[
    b.Version_Source,b.Version_Calcul,b.Niveau,b.Codes_Cellules_JSON,b.Debut,b.Fin,b.Date_Arrete_UTC,
    b.Source_Document_SHA256,b.Schema_SHA256,b.Agregats_SHA256,b.Extracteur_SHA256,b.Calcul_SHA256,
    b.Politique_Source_Id,b.Politique_Source_SHA256,b.Seuil_Source,b.Couverture,b.Donnees_JSON,b.Donnees_SHA256
  ];
  async function inspectBundle(b){
    const issues=[];
    const add=(code,message)=>issues.push({code,message});
    if(!b||b.format!=='SIGMA_BILAN_AGREGATS'||b.format_version!==1){add('FORMAT_INVALIDE','Format de fichier non reconnu.');return issues;}
    if(b.Version_Source!=='R12.45.136'||b.Version_Calcul!=='SIGMA_BILANS_G03_TEST_V1')add('SOURCE_G03_REQUIRED','Un nouveau bundle doit provenir des projections attestées .136 TEST.');
    const codes=scopeCodes(b);
    if(!Array.isArray(codes)||!codes.length||canon([...new Set(codes)].sort())!==b.Codes_Cellules_JSON||
      (b.Niveau==='CELLULE'&&codes.length!==1)||(b.Niveau==='NATIONAL'&&codes.length<2)||!['CELLULE','NATIONAL'].includes(b.Niveau))
      add('PERIMETRE_INVALIDE','Le périmètre du bilan est invalide ou non canonique.');
    if(!dateOK(b.Debut,b.Fin))add('PERIODE_INVALIDE','La période doit être une année civile ou scolaire complète.');
    if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(b.Date_Arrete_UTC||'')||b.Date_Arrete_UTC.slice(0,10)<=b.Fin)
      add('DATE_ARRETE_INVALIDE',"La date d'arrêté est invalide ou antérieure à la fin de période.");
    for(const k of ['Source_Document_SHA256','Schema_SHA256','Agregats_SHA256','Extracteur_SHA256','Calcul_SHA256'])
      if(!HEX.test(b[k]||''))add('PROVENANCE_INCOMPLETE','Empreinte absente ou invalide : '+k+'.');
    if(!/^R12\.45\.\d{3}$/.test(b.Version_Source||'')||!b.Version_Calcul)
      add('PROVENANCE_INCOMPLETE','Version source ou version de calcul absente.');
    if(!Number.isInteger(b.Politique_Source_Id)||b.Politique_Source_Id<=0||!HEX.test(b.Politique_Source_SHA256||'')||!Number.isInteger(b.Seuil_Source)||b.Seuil_Source<=0)
      add('POLITIQUE_SOURCE_ABSENTE','Politique statistique source non identifiable.');
    if(!['NON_CERTIFIEE','PARTIELLE','NON_OBSERVEE'].includes(b.Couverture))
      add('COUVERTURE_INVALIDE','État de couverture inconnu.');
    else if(b.Couverture==='PARTIELLE')add('COUVERTURE_INCOMPLETE','La période n’est pas observée pour tout le périmètre ; aucun total partiel ne sera publié.');
    else if(b.Couverture==='NON_OBSERVEE')add('AGREGATS_ABSENTS','Aucune observation disponible sur la période.');
    if(!Array.isArray(b.Donnees)||b.Donnees.length!==14)add('DONNEES_AGREGATS_INVALIDES','Le bilan doit contenir exactement 14 indicateurs agrégés.');
    else{
      b.Donnees.forEach((item,i)=>{
        if(!Array.isArray(item)||item.length!==2){add('DONNEES_AGREGATS_INVALIDES','Indicateur '+(i+1)+' : structure statut/valeur invalide.');return;}
        const [status,value]=item;
        if(!Object.prototype.hasOwnProperty.call(STATUS_LABEL,status)){add('DONNEES_AGREGATS_INVALIDES','Indicateur '+(i+1)+' : statut inconnu.');return;}
        if(status==='PUBLIE'){
          if(b.Couverture!=='NON_CERTIFIEE'||typeof value!=='number'||!Number.isFinite(value)||value<0)
            add('STATUT_VALEUR_INCOHERENT','Indicateur '+(i+1)+' : valeur publiée incompatible avec le statut ou la couverture.');
          else if(i<13&&(!Number.isInteger(value)||(value>0&&value<b.Seuil_Source)))
            add('VALEUR_SOUS_REGLE_SOURCE','Indicateur '+(i+1)+' : la valeur ne respecte pas le paramètre de protection source.');
        }else{
          if(value!==null)add('STATUT_VALEUR_INCOHERENT','Indicateur '+(i+1)+' : une valeur non publiée doit rester nulle.');
          if(status==='INDISPONIBLE')add('INDICATEUR_INDISPONIBLE','Indicateur '+(i+1)+' : les agrégats source sont indisponibles.');
          if(b.Couverture==='NON_OBSERVEE'&&status!=='NON_OBSERVE')add('STATUT_VALEUR_INCOHERENT','Une période non observée ne doit pas être assimilée à un zéro.');
        }
      });
      if(canon(b.Donnees)!==b.Donnees_JSON)add('EMPREINTE_DONNEES_INVALIDE','La représentation JSON des indicateurs n’est pas canonique.');
      if(await hash(canon(b.Donnees))!==b.Donnees_SHA256)add('EMPREINTE_DONNEES_INVALIDE','L’empreinte des indicateurs ne correspond pas au contenu.');
    }
    if(await hash(canon(provenanceFields(b)))!==b.Provenance_SHA256)add('EMPREINTE_PROVENANCE_INVALIDE','L’empreinte de provenance ne correspond pas aux métadonnées.');
    return issues;
  }
  function sourceMatches(bundle,cells){
    try{const codes=scopeCodes(bundle);if(!codes||!codes.length)return false;const selected=codes.map(code=>{const a=cells.filter(c=>c.Code===code&&c.Active===true&&!c.Archivee);if(a.length!==1)throw Error('scope');return a[0];});
      const p=window.SigmaPilotagePeriods.aggregate(selected,bundle.Debut,bundle.Fin).policy;
      return p.mode==='TEST_FICTIF'&&p.policyId===bundle.Politique_Source_Id&&p.policySha256===bundle.Politique_Source_SHA256&&p.threshold===bundle.Seuil_Source;
    }catch{return false;}
  }
  async function checkCurrentSource(ctx,bundle){try{const cells=await fetch(ctx,'SIGMA_CELLULES');return sourceMatches(bundle,cells);}catch{return false;}}
  function rows(ctx,raw){return ctx.rows?ctx.rows(raw):raw;}
  async function fetch(ctx,table){if(ctx.allowed&&!ctx.allowed())throw new Error('Session hors périmètre.');const raw=await ctx.api.fetchTable(table);if(ctx.allowed&&!ctx.allowed())throw new Error('Habilitation modifiée pendant la lecture.');return rows(ctx,raw);}
  async function addRecord(ctx,table,values){
    if(ctx.allowed&&!ctx.allowed())throw new Error('Habilitation modifiée : recharge le portail avant toute action.');
    const result=await ctx.api.applyUserActions([['AddRecord',table,null,values]]);
    if(ctx.allowed&&!ctx.allowed())throw new Error('Session modifiée pendant la confirmation. Vérifie le journal avant de recommencer.');
    return Array.isArray(result)?result[0]:result;
  }
  function grantFor(grants,role,niveau,codes){
    const wanted=canon(codes);
    const matches=grants.filter(g=>g.Actuelle_ACL===true&&g.Role===role&&g.Niveau===niveau&&g.Codes_Cellules_JSON===wanted);
    return matches.length===1?matches:[];
  }
  function activeCodes(ctx){
    const cells=(ctx.cells?ctx.cells():[])||[];
    return cells.filter(c=>c.Active===true&&!c.Archivee).map(c=>c.Code).filter(Boolean).sort();
  }
  function makePanel(title,description){
    const panel=$('section','sigma-bilan-workflow');
    const h=$('div','sigma-bilan-workflow__head');
    h.appendChild($('strong','',title));
    h.appendChild($('span','sigma-bilan-workflow__version',VERSION));
    panel.appendChild(h);
    panel.appendChild($('p','sigma-bilan-workflow__description',description));
    return panel;
  }
  function message(root,kind,msg){
    const n=$('div','sigma-bilan-workflow__message sigma-bilan-workflow__message--'+kind,msg);
    root.appendChild(n);return n;
  }
  function button(label,fn,disabled=false,cls=''){
    const b=$('button','sigma-bilan-workflow__button '+cls,label);b.type='button';b.disabled=disabled;b.addEventListener('click',async()=>{if(b.disabled)return;b.disabled=true;try{await fn();}finally{if(b.isConnected)b.disabled=disabled;}});return b;
  }
  function field(label,element){
    const w=$('label','sigma-bilan-workflow__field');w.appendChild($('span','',label));w.appendChild(element);return w;
  }
  function input(placeholder=''){
    const n=$('input','');n.type='text';n.placeholder=placeholder;return n;
  }
  function textarea(placeholder='Motif obligatoire'){
    const n=$('textarea','');n.rows=2;n.placeholder=placeholder;return n;
  }
  function section(title){
    const n=$('div','sigma-bilan-workflow__section');n.appendChild($('h4','',title));return n;
  }
  function statusLabel(status){return STATUS_LABEL[status]||status||'—';}
  function renderBundlePreview(panel,bundle,issues){
    const box=section('Aperçu du bilan agrégé');
    box.appendChild($('p','',`${bundle.Niveau} · ${scopeCodes(bundle)?.join(', ')||'Périmètre inconnu'} · ${bundle.Debut} → ${bundle.Fin}`));
    box.appendChild($('p','sigma-bilan-workflow__muted',`Source ${bundle.Version_Source} · calcul ${bundle.Version_Calcul} · politique statistique source n° ${bundle.Politique_Source_Id} · paramètre source ${bundle.Seuil_Source}`));
    const table=$('table','sigma-bilan-workflow__table');
    const head=$('tr');head.appendChild($('th','','Indicateur'));head.appendChild($('th','','Statut'));head.appendChild($('th','','Valeur'));table.appendChild(head);
    (issues.length?[]:(bundle.Donnees||[])).forEach((item,i)=>{
      const tr=$('tr');tr.appendChild($('td','',LABELS[i]||`Indicateur ${i+1}`));tr.appendChild($('td','',statusLabel(item[0])));tr.appendChild($('td','',item[1]===null?'—':item[1]));table.appendChild(tr);
    });
    box.appendChild(table);
    const prov=$('details','sigma-bilan-workflow__provenance');
    prov.appendChild($('summary','','Afficher les empreintes de provenance'));
    for(const k of ['Source_Document_SHA256','Schema_SHA256','Agregats_SHA256','Extracteur_SHA256','Calcul_SHA256','Politique_Source_SHA256','Donnees_SHA256','Provenance_SHA256'])
      prov.appendChild($('div','sigma-bilan-workflow__hash',k+': '+(bundle[k]||'—')));
    box.appendChild(prov);
    if(issues.length){
      const ul=$('ul','sigma-bilan-workflow__anomalies');
      issues.forEach(x=>{const li=$('li','');li.appendChild($('strong','',x.code+' — '));li.appendChild(document.createTextNode(x.message));});
      box.appendChild($('h5','','Anomalies et motifs de blocage'));box.appendChild(ul);
    }else box.appendChild($('p','sigma-bilan-workflow__success','Contrôles locaux du bundle réussis. La validation Grist reste obligatoire.'));
    panel.appendChild(box);
  }
  function renderRows(panel,preps,events,grants,policies,pubs,ctx,refresh){
    const myEmail=ctx.actor||'';
    const prepSection=section('Préparations et décisions');
    if(!preps.length)prepSection.appendChild($('p','sigma-bilan-workflow__muted','Aucune préparation accessible dans ce périmètre.'));
    preps.sort((a,b)=>b.id-a.id).forEach(p=>{
      const card=$('article','sigma-bilan-workflow__card');
      const code=scopeCodes(p)?.join(', ')||'Périmètre invalide';
      card.appendChild($('div','sigma-bilan-workflow__cardhead',`Bilan ${p.Bilan_Racine_Id} · préparation v${p.Version_Preparation} · ${p.Etat_ACL}`));
      card.appendChild($('p','',`${p.Niveau} · ${code} · ${p.Debut} → ${p.Fin} · qualité : ${p.Qualite_ACL?'conforme':'à corriger'}`));
      let anomalies=[];try{anomalies=JSON.parse(p.Anomalies_JSON||'[]');}catch{}
      if(anomalies.length){
        const ul=$('ul','sigma-bilan-workflow__anomalies');
        anomalies.forEach(a=>ul.appendChild($('li','',`${a.code||'ANOMALIE'} — ${a.message||'Motif non renseigné'}`)));
        card.appendChild(ul);
      }
      const ev=events.filter(e=>e.Preparation_Id===p.id).sort((a,b)=>a.id-b.id);
      if(ev.length){
        const history=$('details','');history.appendChild($('summary','','Historique des décisions'));
        ev.forEach(e=>history.appendChild($('p','',`${e.Action} · ${e.Date_Evenement_UTC||'date enregistrée par Grist'} · ${e.Motif||''}`)));
        card.appendChild(history);
      }
      if(p.Blocage_Habilitation){
        const labels={PREPARATEUR_ORIGINE_INACTIF:'Habilitation d’origine du préparateur retirée ou devenue indisponible.',ACTEUR_DECISION_ORIGINE_INACTIF:'Habilitation d’origine d’un acteur ayant pris une décision retirée ou devenue indisponible.'};
        message(card,'error',(labels[p.Blocage_Habilitation]||'Habilitation d’origine non vérifiable.')+' Préparation bloquée : aucun transfert automatique. Faire examiner la situation selon le circuit à arbitrer.');
        prepSection.appendChild(card);return;
      }
      const roleScope={niveau:p.Niveau,codes:scopeCodes(p)||[]};
      const preview=$('details','');preview.appendChild($('summary','','Examiner les 14 agrégats et la provenance'));
      if(p.Etat_ACL==='PUBLIEE'||p.Source_Actuelle_Test_ACL===true){try{renderBundlePreview(preview,{...p,Donnees:JSON.parse(p.Donnees_JSON)},anomalies);}catch{message(preview,'error','Agrégats non lisibles.');}}else message(preview,'warning','Source statistique absente, révoquée ou non attestée : valeurs et décisions de publication suspendues.');
      card.appendChild(preview);
      const preparers=grantFor(grants,'PREPARATEUR',roleScope.niveau,roleScope.codes);
      const validators=grantFor(grants,'VALIDATEUR',roleScope.niveau,roleScope.codes);
      const publishers=grantFor(grants,'PUBLIEUR',roleScope.niveau,roleScope.codes);
      const reason=textarea('Motif de la décision (obligatoire)');
      if(p.Source_Actuelle_Test_ACL===true&&p.Etat_ACL==='BROUILLON'&&p.Preparateur_Email===myEmail&&preparers.some(g=>g.id===p.Habilitation_Id)){
        card.appendChild(field('Motif de soumission',reason));
        card.appendChild(button('Soumettre à validation',async()=>{
          if(!reason.value.trim())return message(card,'error','Un motif est obligatoire.');
          try{
            const last=ev.length?ev[ev.length-1].id:0;
            const g=preparers.find(x=>x.id===p.Habilitation_Id);
            await addRecord(ctx,T.D,{Preparation_Id:p.id,Action:'SOUMETTRE',Motif:reason.value.trim(),Auteur_Email:ctx.actor,Habilitation_Id:g.id,Habilitation_SHA256:g.Habilitation_SHA256,Precedent_Decision_Id:last,Empreinte_Preparation:p.Provenance_SHA256});
            await refresh();
          }catch(e){message(card,'error','Soumission refusée par Grist : '+(e.message||e));}
        },!p.Qualite_ACL));
      }
      if(p.Source_Actuelle_Test_ACL===true&&p.Etat_ACL==='A_VALIDER'&&validators.length&&validators.every(g=>g.Email!==p.Preparateur_Email)){
        card.appendChild(field('Motif de validation ou de demande de correction',reason));
        card.appendChild(button('Valider la préparation',async()=>{
          if(!reason.value.trim())return message(card,'error','Un motif est obligatoire.');
          try{const g=validators[0];await addRecord(ctx,T.D,{Preparation_Id:p.id,Action:'VALIDER',Motif:reason.value.trim(),Auteur_Email:ctx.actor,Habilitation_Id:g.id,Habilitation_SHA256:g.Habilitation_SHA256,Precedent_Decision_Id:ev.length?ev[ev.length-1].id:0,Empreinte_Preparation:p.Provenance_SHA256});await refresh();}
          catch(e){message(card,'error','Validation refusée par Grist : '+(e.message||e));}
        }));
        card.appendChild(button('Demander une correction',async()=>{
          if(!reason.value.trim())return message(card,'error','Un motif est obligatoire.');
          try{const g=validators[0];await addRecord(ctx,T.D,{Preparation_Id:p.id,Action:'DEMANDER_CORRECTION',Motif:reason.value.trim(),Auteur_Email:ctx.actor,Habilitation_Id:g.id,Habilitation_SHA256:g.Habilitation_SHA256,Precedent_Decision_Id:ev.length?ev[ev.length-1].id:0,Empreinte_Preparation:p.Provenance_SHA256});await refresh();}
          catch(e){message(card,'error','Demande de correction refusée par Grist : '+(e.message||e));}
        },false,'secondary'));
      }
      if(p.Etat_ACL==='A_CORRIGER'&&p.Preparateur_Email===myEmail&&preparers.length===1&&!preps.some(x=>x.Bilan_Racine_Id===p.Bilan_Racine_Id&&x.Version_Preparation>p.Version_Preparation)){
        const correctionFile=$('input','');correctionFile.type='file';correctionFile.accept='application/json,.json';
        const correctionReason=textarea('Motif de correction demandé (obligatoire)');
        card.appendChild(field('Nouveau bundle agrégé corrigé',correctionFile));
        card.appendChild(field('Motif de correction',correctionReason));
        card.appendChild(button('Enregistrer une nouvelle préparation corrigée',async()=>{
          if(!correctionFile.files||!correctionFile.files[0]||!correctionReason.value.trim())return message(card,'error','Le bundle corrigé et le motif sont obligatoires.');
          try{
            const b=JSON.parse(await correctionFile.files[0].text());const issues=await inspectBundle(b);
            if(!await checkCurrentSource(ctx,b))issues.push({code:'SOURCE_G03_INACTIVE',message:'Politique source ou couverture actuelle non attestée.'});
            if(issues.length)throw new Error(issues.map(x=>x.message).join(' '));
            if(b.Niveau!==p.Niveau||b.Codes_Cellules_JSON!==p.Codes_Cellules_JSON||b.Debut!==p.Debut||b.Fin!==p.Fin)
              throw new Error('Une correction conserve le périmètre et la période de la préparation initiale.');
            const latestPrep=preps.filter(x=>x.Bilan_Racine_Id===p.Bilan_Racine_Id).sort((a,b)=>b.Version_Preparation-a.Version_Preparation)[0];
            const g=preparers[0];
            await addRecord(ctx,T.P,{
              Bilan_Racine_Id:p.Bilan_Racine_Id,Version_Preparation:(latestPrep?.Version_Preparation||0)+1,
              Precedent_Preparation_Id:latestPrep?.id||0,Version_Bilan_Cible:p.Version_Bilan_Cible,
              Precedent_Bilan_Id:p.Precedent_Bilan_Id||0,Motif_Preparation:correctionReason.value.trim(),
              Motif_Rectification:p.Motif_Rectification||'',Niveau:b.Niveau,Codes_Cellules_JSON:b.Codes_Cellules_JSON,
              Debut:b.Debut,Fin:b.Fin,Date_Arrete_UTC:b.Date_Arrete_UTC,Version_Source:b.Version_Source,
              Version_Calcul:b.Version_Calcul,Seuil_Source:b.Seuil_Source,Politique_Source_Id:b.Politique_Source_Id,Politique_Source_SHA256:b.Politique_Source_SHA256,
              Couverture:b.Couverture,Donnees_JSON:b.Donnees_JSON,Donnees_SHA256:b.Donnees_SHA256,
              Source_Document_SHA256:b.Source_Document_SHA256,Schema_SHA256:b.Schema_SHA256,Agregats_SHA256:b.Agregats_SHA256,
              Extracteur_SHA256:b.Extracteur_SHA256,Calcul_SHA256:b.Calcul_SHA256,Provenance_SHA256:b.Provenance_SHA256,
              Politique_Diffusion_Ref:p.Politique_Diffusion_Ref,Politique_Diffusion_Version:p.Politique_Diffusion_Version,
              Preparateur_Email:ctx.actor,Habilitation_Id:g.id,Habilitation_SHA256:g.Habilitation_SHA256
            });
            await refresh();
          }catch(e){message(card,'error','Correction refusée : '+(e.message||e));}
        }));
      }
      if(p.Etat_ACL==='VALIDEE'&&p.Publication_Autorisee_ACL&&publishers.length){
        card.appendChild(field('Motif de publication',reason));
        card.appendChild(button('Publier cette version',async()=>{
          if(!reason.value.trim())return message(card,'error','Un motif de publication est obligatoire.');
          try{
            const validation=[...ev].reverse().find(e=>e.Action==='VALIDER');
            if(!validation)throw new Error('Validation indépendante introuvable.');
            const publisher=publishers.length===1&&publishers.find(g=>g.id!==p.Habilitation_Id&&g.id!==validation.Habilitation_Id);
            if(!publisher)throw new Error('Une habilitation PUBLIEUR distincte est nécessaire. Le contrôle final des identités reste effectué par Grist.');
            const pol=policies.find(x=>x.Reference===p.Politique_Diffusion_Ref&&x.Version===p.Politique_Diffusion_Version);
            if(!pol||pol.Statut!=='TEST_FICTIF'||pol.Publication_Autorisee_ACL!==true)throw new Error('Aucune politique TEST fictive autorisée.');
            if(!Number.isSafeInteger(p.Habilitation_Id)||p.Habilitation_Id<=0||!HEX.test(p.Habilitation_SHA256||'')||!Number.isSafeInteger(validation.Habilitation_Id)||validation.Habilitation_Id<=0||!HEX.test(validation.Habilitation_SHA256||'')||new Set([p.Preparateur_Email,validation.Auteur_Email,ctx.actor]).size!==3)throw new Error('Les trois acteurs et habilitations d’origine doivent être distincts et vérifiables.');
            const vals={
              Preparation_Id:p.id,Bilan_Racine_Id:p.Bilan_Racine_Id,Precedent_Bilan_Id:p.Precedent_Bilan_Id||0,
              Motif_Rectification:p.Motif_Rectification||'',Niveau:p.Niveau,Codes_Cellules_JSON:p.Codes_Cellules_JSON,
              Debut:p.Debut,Fin:p.Fin,Date_Arrete_UTC:p.Date_Arrete_UTC,
              Version_Bilan:p.Version_Bilan_Cible,Version_Source:p.Version_Source,Version_Calcul:p.Version_Calcul,
              Seuil:p.Seuil_Source,Politique_Source_Id:p.Politique_Source_Id,Politique_Source_SHA256:p.Politique_Source_SHA256,Couverture:p.Couverture,Donnees_JSON:p.Donnees_JSON,
              Donnees_SHA256:p.Donnees_SHA256,Source_Document_SHA256:p.Source_Document_SHA256,Schema_SHA256:p.Schema_SHA256,
              Agregats_SHA256:p.Agregats_SHA256,Extracteur_SHA256:p.Extracteur_SHA256,Calcul_SHA256:p.Calcul_SHA256,
              Provenance_SHA256:p.Provenance_SHA256,Politique_Diffusion_Ref:p.Politique_Diffusion_Ref,
              Politique_Diffusion_Version:p.Politique_Diffusion_Version,Politique_SHA256:pol.Politique_SHA256,
              Mode_Publication:'TEST_FICTIF',
              Preparateur_Habilitation_Id:p.Habilitation_Id,
              Preparateur_Habilitation_SHA256:p.Habilitation_SHA256,
              Validateur_Habilitation_Id:validation.Habilitation_Id,
              Validateur_Habilitation_SHA256:validation.Habilitation_SHA256,
              Motif_Publication:reason.value.trim(),
              Publieur_Email:ctx.actor,Habilitation_Id:publisher.id,Habilitation_SHA256:publisher.Habilitation_SHA256
            };
            await addRecord(ctx,T.PUB,vals);
            await refresh();
          }catch(e){message(card,'error','Publication refusée par les contrôles Grist : '+(e.message||e));}
        }));
      }else if(p.Etat_ACL==='VALIDEE'&&!p.Publication_Autorisee_ACL){
        card.appendChild($('p','sigma-bilan-workflow__warning','Publication verrouillée : aucune politique MOA/DPO arbitrée et référencée ne permet cette diffusion.'));
      }
      prepSection.appendChild(card);
    });
    panel.appendChild(prepSection);

    const pubSection=section('Versions publiées — rectification sans écrasement');
    if(!pubs.length)pubSection.appendChild($('p','sigma-bilan-workflow__muted','Aucune version publiée accessible.'));
    pubs.sort((a,b)=>b.id-a.id).forEach(pub=>{
      const card=$('article','sigma-bilan-workflow__card');
      card.appendChild($('div','sigma-bilan-workflow__cardhead',`Bilan ${pub.Bilan_Racine_Id} · version ${pub.Version_Bilan}`));
      card.appendChild($('p','',`${pub.Niveau} · ${scopeCodes(pub)?.join(', ')} · ${pub.Debut} → ${pub.Fin}`));
      card.appendChild($('p','sigma-bilan-workflow__muted',`Empreinte ${pub.Empreinte_SHA256||'non calculée'} · politique ${pub.Politique_Diffusion_Ref||'—'} v${pub.Politique_Diffusion_Version||'—'}`));
      const rectifiers=grantFor(grants,'PREPARATEUR',pub.Niveau,scopeCodes(pub)||[]);
      if(rectifiers.length===1&&!pubs.some(x=>x.Bilan_Racine_Id===pub.Bilan_Racine_Id&&x.Version_Bilan>pub.Version_Bilan)&&!preps.some(x=>x.Bilan_Racine_Id===pub.Bilan_Racine_Id&&x.Version_Bilan_Cible>pub.Version_Bilan)){
        const reason=textarea('Motif précis de rectification (obligatoire)');
        const file=$('input','');file.type='file';file.accept='application/json,.json';
        card.appendChild(field('Nouveau bundle agrégé',file));
        card.appendChild(field('Motif de rectification',reason));
        card.appendChild(button('Préparer une nouvelle version',async()=>{
          if(!file.files||!file.files[0]||!reason.value.trim())return message(card,'error','Le bundle et le motif sont obligatoires.');
          try{
            const b=JSON.parse(await file.files[0].text());const issues=await inspectBundle(b);
            if(!await checkCurrentSource(ctx,b))issues.push({code:'SOURCE_G03_INACTIVE',message:'Politique source ou couverture actuelle non attestée.'});
            if(issues.length)throw new Error(issues.map(x=>x.message).join(' '));
            if(b.Niveau!==pub.Niveau||b.Codes_Cellules_JSON!==pub.Codes_Cellules_JSON||b.Debut!==pub.Debut||b.Fin!==pub.Fin)
              throw new Error('Une rectification conserve le périmètre et la période de la racine initiale.');
            const latestPrep=preps.filter(x=>x.Bilan_Racine_Id===pub.Bilan_Racine_Id).sort((a,b)=>b.Version_Preparation-a.Version_Preparation)[0];
            const g=rectifiers[0];
            await addRecord(ctx,T.P,{
              Bilan_Racine_Id:pub.Bilan_Racine_Id,Version_Preparation:(latestPrep?.Version_Preparation||0)+1,
              Precedent_Preparation_Id:latestPrep?.id||0,Version_Bilan_Cible:pub.Version_Bilan+1,Precedent_Bilan_Id:pub.id,
              Motif_Preparation:reason.value.trim(),Motif_Rectification:reason.value.trim(),Niveau:b.Niveau,Codes_Cellules_JSON:b.Codes_Cellules_JSON,
              Debut:b.Debut,Fin:b.Fin,Date_Arrete_UTC:b.Date_Arrete_UTC,Version_Source:b.Version_Source,
              Version_Calcul:b.Version_Calcul,Seuil_Source:b.Seuil_Source,Politique_Source_Id:b.Politique_Source_Id,Politique_Source_SHA256:b.Politique_Source_SHA256,
              Couverture:b.Couverture,Donnees_JSON:b.Donnees_JSON,Donnees_SHA256:b.Donnees_SHA256,
              Source_Document_SHA256:b.Source_Document_SHA256,Schema_SHA256:b.Schema_SHA256,Agregats_SHA256:b.Agregats_SHA256,
              Extracteur_SHA256:b.Extracteur_SHA256,Calcul_SHA256:b.Calcul_SHA256,Provenance_SHA256:b.Provenance_SHA256,
              Politique_Diffusion_Ref:pub.Politique_Diffusion_Ref,Politique_Diffusion_Version:pub.Politique_Diffusion_Version,
              Preparateur_Email:ctx.actor,Habilitation_Id:g.id,Habilitation_SHA256:g.Habilitation_SHA256
            });
            await refresh();
          }catch(e){message(card,'error','Rectification refusée : '+(e.message||e));}
        }));
      }
      pubSection.appendChild(card);
    });
    if(grants.some(g=>g.Role==='PREPARATEUR'))panel.appendChild(pubSection);
  }

  async function mount(root,ctx){
    if(!root||!ctx||!ctx.api||!ctx.allowed||!ctx.allowed()){clear(root);return;}
    clear(root);
    const host=$('div','sigma-bilan-workflow-root');root.appendChild(host);
    const parentAllowed=ctx.allowed;
    ctx={...ctx,allowed:()=>host.isConnected&&parentAllowed()};
    const panel=makePanel('Préparation, validation et publication des bilans historiques',
      'Circuit append-only en TEST. Les préparations et décisions sont versionnées ; aucune donnée individuelle n’est importée.');
    host.appendChild(panel);
    message(panel,'info','Les bilans historiques restent distincts du pilotage courant. Seule la publication fictive TEST sans diffusion est disponible dans cette candidate ; la publication réelle reste verrouillée.');
    const availableCells=(ctx.cells?ctx.cells():[]).filter(c=>c.Active===true&&!c.Archivee&&(ctx.national||c.Composition_RC_UI_ACL===true)).sort((a,b)=>String(a.Code).localeCompare(String(b.Code)));
    const readGrants=async()=> (await fetch(ctx,T.H)).filter(g=>g.Email===ctx.actor&&g.Actuelle_ACL===true);
    async function readData(g){
      const canPrep=g.some(x=>x.Role==='PREPARATEUR');
      const canPublish=g.some(x=>x.Role==='PUBLIEUR');
      const [p,d,pol,pub]=await Promise.all([fetch(ctx,T.P),fetch(ctx,T.D),(canPrep||canPublish)?fetch(ctx,T.POL):[],canPrep?fetch(ctx,T.PUB):[]]);
      const relevant=p.filter(x=>g.some(h=>h.Niveau===x.Niveau&&h.Codes_Cellules_JSON===x.Codes_Cellules_JSON));
      const ids=new Set(relevant.map(x=>x.id));
      return [relevant,d.filter(x=>ids.has(x.Preparation_Id)),pol,pub.filter(x=>g.some(h=>h.Role==='PREPARATEUR'&&h.Niveau===x.Niveau&&h.Codes_Cellules_JSON===x.Codes_Cellules_JSON))];
    }
    let grants=[],preps=[],events=[],policies=[],pubs=[];
    try{grants=await readGrants();if(!grants.length){message(panel,'info','Aucune habilitation active pour ce circuit.');return;}[preps,events,policies,pubs]=await readData(grants);}
    catch(e){if(ctx.allowed())message(panel,'error','Consultation du circuit indisponible ou refusée par Grist : '+(e.message||e));return;}
    if(!ctx.allowed()) return;
    const policyOptions=policies.filter(p=>p.Publication_Autorisee_ACL===true&&p.Statut==='TEST_FICTIF');
    const form=section('Nouvelle préparation');
    const scopeSelect=$('select','');
    if(ctx.national)scopeSelect.appendChild(new Option('National — ensemble des cellules actives','NATIONAL'));
    else availableCells.forEach(c=>scopeSelect.appendChild(new Option(`${c.Code} — ${c.Nom||'Cellule'}`,c.Code)));
    const file=$('input','');file.type='file';file.accept='application/json,.json';
    const currentScope=()=>{
      if(ctx.national){const codes=availableCells.map(c=>c.Code).sort();return {niveau:'NATIONAL',codes};}
      return {niveau:'CELLULE',codes:scopeSelect.value?[scopeSelect.value]:[]};
    };
    const policySelect=$('select','');policySelect.appendChild(new Option('Aucune politique de diffusion sélectionnée',''));
    policyOptions.forEach(p=>policySelect.appendChild(new Option(`${p.Reference} · v${p.Version} · ${p.Statut}`,`${p.Reference}|${p.Version}`)));
    const preview=$('div','sigma-bilan-workflow__preview');
    let loaded=null,issues=[];
    file.addEventListener('change',async()=>{
      preview.replaceChildren();loaded=null;issues=[];
      if(!file.files||!file.files[0])return;
      try{
        loaded=JSON.parse(await file.files[0].text());issues=await inspectBundle(loaded);
        const selected=currentScope();if(loaded.Niveau!==selected.niveau||loaded.Codes_Cellules_JSON!==canon(selected.codes))issues.push({code:'PERIMETRE_HORS_SESSION',message:'Le bundle ne correspond pas exactement au périmètre sélectionné dans cette session.'});
        if(!await checkCurrentSource(ctx,loaded))issues.push({code:'SOURCE_G03_INACTIVE',message:'Politique source ou couverture actuelle non attestée.'});
        renderBundlePreview(preview,loaded,issues);
      }catch(e){message(preview,'error','Fichier illisible : '+(e.message||e));}
    });
    if(!availableCells.length||(ctx.national&&availableCells.length<2))message(form,'warning','Aucun périmètre actif et exploitable n’est disponible pour cette identité.');
    form.appendChild(field(ctx.national?'Périmètre':'Cellule de préparation',scopeSelect));
    form.appendChild(field('Bundle JSON agrégé produit par preparer_bilan_136.py',file));
    form.appendChild(field('Politique fictive TEST (facultative pour préparer)',policySelect));
    form.appendChild(preview);
    form.appendChild(button('Enregistrer une préparation',async()=>{
      if(!loaded)return message(form,'error','Importe d’abord un bundle agrégé.');
      if(issues.length||!await checkCurrentSource(ctx,loaded))return message(form,'error','Le bundle présente des anomalies ou une source non attestée. Corrige la source puis régénère le bundle.');
      const selected=currentScope();const prepGrants=grantFor(grants,'PREPARATEUR',selected.niveau,selected.codes);if(!prepGrants.length)return message(form,'error','Aucune habilitation PREPARATEUR active pour ce périmètre.');
      try{
        const selected=policySelect.value?policySelect.value.split('|'):['',0];
        const g=prepGrants[0];
        await addRecord(ctx,T.P,{
          Bilan_Racine_Id:crypto.randomUUID(),Version_Preparation:1,Precedent_Preparation_Id:0,
          Version_Bilan_Cible:1,Precedent_Bilan_Id:0,Motif_Rectification:'',
          Niveau:loaded.Niveau,Codes_Cellules_JSON:loaded.Codes_Cellules_JSON,Debut:loaded.Debut,Fin:loaded.Fin,
          Date_Arrete_UTC:loaded.Date_Arrete_UTC,Version_Source:loaded.Version_Source,Version_Calcul:loaded.Version_Calcul,
          Seuil_Source:loaded.Seuil_Source,Politique_Source_Id:loaded.Politique_Source_Id,Politique_Source_SHA256:loaded.Politique_Source_SHA256,Couverture:loaded.Couverture,
          Donnees_JSON:loaded.Donnees_JSON,Donnees_SHA256:loaded.Donnees_SHA256,
          Source_Document_SHA256:loaded.Source_Document_SHA256,Schema_SHA256:loaded.Schema_SHA256,
          Agregats_SHA256:loaded.Agregats_SHA256,Extracteur_SHA256:loaded.Extracteur_SHA256,
          Calcul_SHA256:loaded.Calcul_SHA256,Provenance_SHA256:loaded.Provenance_SHA256,
          Politique_Diffusion_Ref:selected[0],Politique_Diffusion_Version:Number(selected[1])||0,
          Preparateur_Email:ctx.actor,Habilitation_Id:g.id,Habilitation_SHA256:g.Habilitation_SHA256
        });
        await refresh();
      }catch(e){message(form,'error','Création refusée par les ACL Grist : '+(e.message||e));}
    },!availableCells.length||(ctx.national&&availableCells.length<2)));
    if(grants.some(g=>g.Role==='PREPARATEUR'))panel.appendChild(form);
    const list=section('Suivi des préparations, validations et versions');
    panel.appendChild(list);
    const refresh=async()=>{
      if(!ctx.allowed())return;
      try{
        const g=await readGrants();
        if(!ctx.allowed())return;
        if(!g.length){host.replaceChildren();message(host,'info','Habilitation retirée. Actualisez le portail.');return;}
        const [p,d,pol,pub]=await readData(g);
        if(!ctx.allowed())return;
        list.replaceChildren();list.appendChild($('h4','','Suivi des préparations, validations et versions'));
        renderRows(list,p,d,g,pol,pub,ctx,refresh);
      }catch(e){if(ctx.allowed()){list.replaceChildren();message(list,'error','Actualisation interrompue : '+(e.message||e));}}
    };
    await refresh();
  }
  function clear(root){if(root){const host=root.querySelector('.sigma-bilan-workflow-root');if(host)host.remove();}}
  root.SigmaBilansWorkflow=Object.freeze({mount,clear,inspectBundle,VERSION});
})(typeof window!=='undefined'?window:globalThis);
