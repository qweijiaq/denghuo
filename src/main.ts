import './styles/od-layout.css';
import './styles/tokens-base.css';
import './styles/site.css';
import './styles/hero.css';
import './styles/shelf.css';
import './styles/moments.css';
import './styles/tribute.css';
import './styles/footer.css';
import './styles/dialog.css';
import './styles/shelf-tools.css';
import './styles/series.css';
import './styles/routes.css';
import './styles/years.css';
import './styles/booklist.css';
import './styles/tribute-ext.css';
import './styles/dialog-ext.css';
import './styles/motion.css';

import { probeStorage } from './lib/storage';
import { buildSearchIndex } from './lib/filter';
import { loadMyShelf, onMarksChanged } from './lib/marks';
import { buildChips, renderShelf, bindShelf } from './ui/shelf/shelf';
import { renderSeriesGuide, bindSeriesGuide } from './ui/series-guide';
import { buildRoutes, bindRoutes } from './ui/routes';
import { mountFlips } from './ui/mystery';
import { buildThemes, bindThemes } from './ui/themes';
import { buildYearChart, bindYearChart } from './ui/years/chart';
import { buildPeriods, buildTimeline, bindTimeline } from './ui/years/periods';
import { initTribute } from './ui/tribute/form';
import { renderMyShelf, bindMyShelf } from './ui/booklist';
import { bindDialog, syncDialogMarks } from './ui/dialog';
import { markJs, initReveal } from './ui/nav';

import './styles/rooms.css';
import {bindPages} from './ui/pages';
import {initStories} from './ui/stories';
import {renderNotes} from './ui/keepsakes';
import {initRecollections} from './ui/recollections';
import './styles/album.css';
import './styles/reading.css';
import { initArchive } from './ui/archive';
import { initSouvenir } from './ui/souvenir';

function boot(): void {
  const direct=location.pathname.match(/^\/books\/(\d+)$/);
  if(direct && location.protocol.startsWith('http')){
    document.querySelector('#staticBook')?.remove();
    document.querySelector('base')?.remove();
    history.replaceState(null,'','/'+(location.hash||'#work/'+direct[1]));
  }
  document.querySelector('main')!.hidden=false;
  markJs();
  probeStorage();
  buildChips();
  buildSearchIndex();
  loadMyShelf();
  renderShelf();
  bindShelf();
  renderSeriesGuide();
  bindSeriesGuide();
  buildRoutes();
  bindRoutes();
  mountFlips();
  buildThemes();
  bindThemes();
  buildYearChart();
  bindYearChart();
  buildPeriods();
  buildTimeline();
  bindTimeline();
  initTribute();
  renderMyShelf();
  bindMyShelf();
  bindDialog();
  onMarksChanged(() => {
    renderShelf();
    renderSeriesGuide();
    renderMyShelf();
    syncDialogMarks();
  });
  initReveal();
  initStories();
  initRecollections();
  initArchive();
  initSouvenir();
  renderNotes();
  bindPages();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
