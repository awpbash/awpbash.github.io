import { inject } from '@vercel/analytics';
import { products, summarize, snapshot } from '../lib/stats.mjs';
import history from '../history.json' with { type: 'json' };

if (location.hostname === 'status.junwei.ng') inject({ mode: 'production' });
const $ = selector => document.querySelector(selector);
const labels = {
  berlayer: ['Berlayar Rise', 'berlayer.junwei.ng', 'App loads and flat previews, with each preview counted as a content view', '#007e69','M2 21h20 M4 21V3h10v18 M14 9h6v12 M7 7h1 M10 7h1 M7 11h1 M10 11h1 M7 15h1 M10 15h1 M17 13h.5 M17 17h.5'],
  chencharu: ['Chencharu Acres', 'chencharu.junwei.ng', 'App loads and window previews, with each preview counted as a content view', '#98600b','M3 21h18 M5 21V6l8-3v18 M13 11l6 2v8 M9 8v1 M9 12v1 M9 16v1 M16 15v1'],
  portfolio: ['Portfolio', 'junwei.ng', 'Articles and project case studies', '#e94f20', 'M3 6h18v14H3z M8 6V3h8v3 M3 11h18 M10 11v2h4v-2'],
  labs: ['Labs', 'labs.junwei.ng', 'Individual experiments, including the original Fun stuff pages', '#5654c7', 'M8 3h8 M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3 M8 14h8'],
  opends: ['OpenDS', 'opends.junwei.ng', 'Individual data science lessons', '#157857','M5 17L12 4l7 13z M3 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M10 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M17 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
  simmer: ['Simmer', 'simmer.junwei.ng', 'Individual recipe pages', '#b84561','M3 12h18a9 8 0 0 1-18 0 M8 8c3-2-3-3 0-5 M13 8c3-2-3-3 0-5 M18 8c3-2-3-3 0-5'],
  travel: ['Joon’s Travels', 'travel.junwei.ng', 'Individual trip pages', '#196a9b','M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15'],
};
const fmt = new Intl.NumberFormat('en-SG');
const n = v => v == null ? '—' : fmt.format(v);
const date = (s, year = false) => new Date(s).toLocaleDateString('en-GB',{ timeZone:'UTC', day:'numeric',month:'short',year:year?'numeric':undefined });
const pct = (a,b) => b ? Math.round(100*a/b) + '%' : '—';
let period = 28, focus = null, rows = [];

function metric(label, value, caption) {
  return '<div><span>'+ label +'</span><b>'+ value +'</b><small>'+caption+'</small></div>';
}

function drawChart(days, selected) {
  const chart = $('#chart');
  const stats = days.map(d => summarize([d], selected));
  const max = Math.max(4, ...stats.map(x=>x.views));
  const step = Math.max(1, Math.ceil(max / 4));
  const scale = step * 4;
  const grid = [4,3,2,1,0].map(i=>'<div class="guide" style="bottom:'+25*i+'%"><span>'+n(i*step)+'</span></div>').join('');
  if (stats.every(d => !d.days)) {
    chart.innerHTML = '<p class="empty">Waiting for the first daily report for this product.</p>';
    return;
  }
  const bars=stats.map(({days:measured, views, details}, i)=>{
    const day = date(days[i].date);
    const label = measured ? n(views)+' views · '+n(details)+' content' : 'No coverage';
    const tick = (i % Math.ceil(period / (chart.offsetWidth < 480 ? 4 : 7)) === 0);
    return '<button class="bar" aria-label="'+day+', '+label+'"><span class="column" style="height:'+100*views/scale+'%"><i style="height:'+(views?100*details/views:0)+'%"></i></span>'+
      (tick?'<span class="tick">'+day+'</span>':'')+
      '<span class="tip" aria-hidden="true" style="--align:'+(-100*i/(period-1))+'%">'+day+'<br>'+label+'</span></button>';
  }).join('');
  chart.innerHTML = grid + bars;
  chart.querySelectorAll('.bar').forEach(b => b.onclick=()=>b.focus());
}

function spark(points) {
  const max = Math.max(1, ...points);
  const d = points.map((v,i) => v == null ? '' : (points[i-1] == null ? 'M' : 'L') + (2+i*96/(points.length-1))+' '+(27-v*23/max)).join(' ');
  const y = 27-points.at(-1)*23/max;
  return '<svg class="spark" viewBox="0 0 100 31" aria-hidden="true"><path d="'+d+'"/><circle cx="98" cy="'+y+'" r="2"/></svg>';
}

function render() {
  const current = rows.slice(-period), prior = rows.slice(-2*period,-period);
  const chosen = focus ? [focus] : products;
  const a = summarize(current, chosen), b = summarize(prior, chosen);
  const all = summarize(current, products);
  const comparable = prior.length === period && chosen.every(p => {
    const count = summarize([...prior, ...current], [p]).days;
    return count === 0 || count === 2*period;
  });
  const change = !a.days || !comparable ? 'Comparison pending' : b.views ? (a.views>b.views?'+':'')+pct(a.views-b.views,b.views)+' vs prior '+period+' days' : 'Prior period had 0 views';
  $('#selection').textContent = focus ? labels[focus][0] : 'All products';
  $('#clear').hidden = !focus;
  $('#range').textContent = date(current[0].date)+' – '+date(current.at(-1).date,true);
  $('#metrics').innerHTML = metric('Page views', n(a.days?a.views:null), change)
    +metric('Content views', n(a.days?a.details:null), a.views ? pct(a.details,a.views)+' of views' : 'No share yet')
    +metric('Active days', a.days ? a.active+'<em> / '+a.days+'</em>' : '—', 'Days with views');
  $('#context').textContent = focus ? labels[focus][2]+'.' :
    current.some(d=>d.chencharu == null || d.berlayer == null) ? 'Berlayar Rise and Chencharu Acres joined on 24 Dec 2026. Earlier totals cover the products tracked at the time.' : 'Across all seven products.';
  drawChart(current,chosen);
  $('#products').innerHTML=products.map(p=>{
    const [name, host,,color,path] = labels[p];
    const stats = summarize(current,[p]);
    return '<tr style="--tone:'+color+'" data-product="'+p+'" class="'+(focus === p?'selected':'')+'"><th scope="row"><button aria-pressed="'+(focus===p)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+name+'</button></th>'+
      '<td>'+(stats.days?spark(stats.points):'New')+'</td><td>'+n(stats.days?stats.views:null)+'</td><td>'+n(stats.days?stats.details:null)+'</td>'+
      '<td>'+(stats.days?pct(stats.views,all.views):'—')+'</td><td><a href="https://'+host+'/" aria-label="Open '+name+'">↗</a></td></tr>';
  }).join('');
  document.querySelectorAll('[data-period]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.period)===period)));
}

function display(data, offline) {
  rows = data.rows;
  const stale = Date.now()-Date.parse(data.updated)>36*3600*1000;
  $('#stamp').textContent = (offline ? 'Saved report' : stale ? 'Last report' : 'Updated daily')+' · Through '+date(rows.at(-1).date,true)+' UTC';
  $('#report').hidden = false;
  render();
}

document.querySelectorAll('[data-period]').forEach(button=>button.onclick=()=>{
  period = Number(button.dataset.period);
  render();
});
$('#products').onclick = event => {
  if(event.target.closest('a')) return;
  const key = event.target.closest('tr')?.dataset.product;
  if(!key) return;
  focus = focus === key ? null : key;
  render();
  $('tr[data-product="'+key+'"] button').focus({preventScroll:true});
  if($('.panel').getBoundingClientRect().top < 0) $('.panel').scrollIntoView({block:'start'});
};
$('#clear').onclick=()=>{ focus = null; render(); $('[data-period][aria-pressed=true]').focus({preventScroll:true}); };
let narrow = matchMedia('(max-width:600px)');
narrow.onchange=()=> { if(rows.length) render(); };
fetch('/api/summary', {signal:AbortSignal.timeout(8000)}).then(r => r.json()).then(data=>{
  if(!data.rows?.length) throw Error('Empty report');
  display(data,false);
}).catch(()=>display(snapshot({},history,new Date('2026-12-13T12:00:00Z')),true));
