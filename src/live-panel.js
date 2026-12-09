import {displayed,eventStatus,localClock,formatPlatform} from './live.js';

function element(tag,text,cls){
 const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;
}
function link(text,url){
 const a=element('a',text);a.href=url;a.target='_blank';a.rel='noopener';return a;
}
export function livePanel(root,board,feeds,kind,now,actors){
 const sections=document.createDocumentFragment(),title=element('h2','Stazione live');
 const tabs=element('div',null,'boardTabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Direzione');
 for(const [id,label] of [['departure','Partenze'],['arrival','Arrivi']]){
  const btn=element('button',label);btn.dataset.kind=id;btn.setAttribute('aria-pressed',String(id===kind));tabs.append(btn);
 }
 sections.append(title,tabs);
 const rows=displayed(board.calls,kind,now);
 for(const c of rows){
  const ev=c[kind],actor=actors.find(a=>a.id===c.id);
  const el=element('button',null,'service');el.dataset.call=c.id;el.title='Fermate del treno '+c.number;
  if(actor){el.dataset.actor=c.id;if(actor.state==='dwell')el.dataset.stopped=''}
  el.append(element('strong',localClock(ev.plan??ev.when)),element('b',kind==='arrival'?c.from:c.to),
    element('small','Bin. '+formatPlatform(ev),'track'));
  const detail=[c.cat+' '+c.number,eventStatus(c,ev)];
  if(ev.estimate&&ev.plan!==ev.estimate)detail.push((ev.actual?'eff. ':'prev. ')+localClock(ev.estimate));
  el.append(element('small',detail.join(' · '),'sub'));sections.append(el);
 }
 if(!rows.length)sections.append(element('p',!feeds.revision?'Caricamento dei dati…':!feeds.index?'Orario di stazione non disponibile.':'Nessuna corsa disponibile nelle prossime sei ore.'));
 const source=element('p',null,'feedStatus');source.append('Dati ',link('BusOne','https://busone.app'),' · ',link('Trenitalia / ViaggiaTreno','https://proxy.busone.app/trenitalia/'),' · ',link('Italo In Viaggio','https://proxy.busone.app/italo/'),'.');
 const health=element('p',null,'feedStatus');
 for(const c of board.conditions){
  health.append((c.op==='italo'?'Italo':'Trenitalia')+' · '+(c.stamp?'feed '+localClock(c.stamp)+(c.ok?'':' · scaduto'):'in attesa')+(feeds.online[c.op]===false?' · collegamento interrotto':''),element('br'));
 }
 const stamp=feeds.feeds.platforms?.stamp;
 if(stamp||feeds.online.platforms===false)health.append('Binari Trenitalia · '+(stamp?localClock(stamp):'in attesa')+(stamp&&now-stamp>300?' · scaduto':'')+(feeds.online.platforms===false?' · collegamento interrotto':''),element('br'));
 health.append(link('Consulta '+(kind==='arrival'?'gli arrivi':'le partenze')+' sul monitor RFI ↗','https://iechub.rfi.it/ArriviPartenze/ArrivalsDepartures/Monitor?placeId=1325&arrivals='+String(kind==='arrival')),element('br'));
 const note=element('p','Ora di Firenze. «Da orario» indica una corsa senza previsione aggiornata. Binari: «prog.» programmato, «prev.» previsto, «eff.» effettivo. Il trattino indica un binario non comunicato. Posizioni, veicoli e imbarco in 3D sono ricostruzioni.','feedStatus');
 if(rows.length&&board.conditions.some(c=>c.ok)&&!actors.length){
  health.append('Nessun convoglio posizionabile in 3D con i dati attuali.');
 }
 tabs.after(health);sections.append(source,note);
 const oldScroll=root.parentElement.scrollTop,focus=root.contains(document.activeElement)?document.activeElement.dataset.kind:null;
 root.replaceChildren(sections);root.parentElement.scrollTop=oldScroll;
 if(focus)tabs.querySelector('[data-kind="'+focus+'"]')?.focus({preventScroll:true});
}
