import { renderShelf, resetShelfFilters, shelfState } from './shelf/shelf';
import { el, qa } from '../lib/dom';
import { byId } from '../data/works';
import { renderDialog } from './dialog';
import { updateBookHint, tributeState } from './tribute/wall';
import { loadCity } from './tribute/city';

const pages = ['home','admin','shelf','routes','series','moments','years','booklist','tribute'];
const aliases: Record<string,string> = {gallery:'shelf','stop-mystery':'moments','stop-heart':'moments','stop-years':'years'};
let origin: HTMLElement|null = null;
let offset = 0;
let last = '';
export function remember(element:HTMLElement|null){
  origin = element;
  offset = scrollY;
}
export function showPage(){
  const key = location.hash.slice(1);
  if(key==='main'){el('main').focus();return}
  const work = byId[Number(key.match(/^work\/(\d+)$/)?.[1])];
  const pick = byId[Number(key.match(/^tribute\/(\d+)$/)?.[1])];
  const page = work ? 'workDialog' : pick ? 'tribute' : pages.includes(key) ? key : Object.hasOwn(aliases,key) ? aliases[key] : 'home';
  for(const section of qa('main > section')) section.hidden = section.id !== page && !(page==='routes' && section.id==='series');
  for(const a of qa<HTMLAnchorElement>('.site-nav a')){
    if(a.hash === '#'+(page==='home'?'top':page==='series'?'routes':page)) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  document.title = work ? work.zh+' · 灯火' : (document.querySelector('.site-nav [aria-current]')?.textContent || '藏书')+' · 灯火 · 纪念东野圭吾';
  if(key==='gallery' && last!=='workDialog'){
    resetShelfFilters();
    shelfState.view='gallery';
    renderShelf();
  }
  if(work)renderDialog(work.id,'title');
  if(page!=='admin') el('review').replaceChildren();
  else void import('./review').then(({review})=>{if(!el('admin').hidden)review()});
  if(page==='tribute') {
    if(!el('consent').hidden)el('share').click();
    void loadCity();
    if(pick){
      const lit=tributeState.messages.find(m=>m.bookId===pick.id);
      el<HTMLInputElement>('tributeBook').value=lit?'':String(pick.id);
      el('lampHint').textContent=lit?'你已经为《'+pick.zh+'》留过一盏灯。':'';

      updateBookHint();
    }
  }
  if(origin && !origin.isConnected){
    const id=origin.dataset.work;
    origin=id?qa('main>section:not([hidden]) [data-work="'+Number(id)+'"]').find(x=>!x.closest('[hidden]'))||null:null;
  }
  const returning = last==='workDialog' && !work && origin && !origin.closest('[hidden]') && !pick;
  if(returning) origin?.focus({preventScroll:true});
  else if(!work && last) el('main').focus({preventScroll:true});
  window.scrollTo({top:returning?offset:0,behavior:'instant'});
  if(pick){
    const target=el('tributeList').querySelector<HTMLElement>('[data-work="'+pick.id+'"]')||el('tributeText');
    target.scrollIntoView({block:'center',behavior:'instant'});
    target.focus({preventScroll:true});
  }
  if(key.startsWith('stop-') && Object.hasOwn(aliases,key))el(key).scrollIntoView();
  if(key==='memories'){
    el('readerDesk').scrollIntoView({block:'start',behavior:'instant'});
    el('readerDesk').focus({preventScroll:true});
    document.title='我们读过的那些年 · 灯火';
  }
  last=page;
}
export function bindPages(){
  history.scrollRestoration='manual';
  window.addEventListener('hashchange',showPage);
  document.querySelector('.skip-link')?.addEventListener('click',e=>{
    e.preventDefault();el('main').focus({preventScroll:true});window.scrollTo(0,0);
  });
  const filters=el('filters');
  filters.onclick=()=>{
    const panel=el('filterPanel');
    panel.hidden=!panel.hidden;
    filters.setAttribute('aria-expanded',String(!panel.hidden));
  };
  document.addEventListener('keydown',e=>{
    if(e.isComposing || e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest('input,textarea,[contenteditable]'))return;
    if(e.key==='Escape' && last==='workDialog')el('wdClose').click();
    if(e.key==='/'){
      e.preventDefault();
      if(last!=='shelf'){history.pushState(null,'','#shelf');showPage()}
      el('shelfSearch').focus();
    }
  });
  showPage();
}
