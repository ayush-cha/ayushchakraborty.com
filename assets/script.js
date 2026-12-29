const btn = document.querySelector('.menu-btn');
const links = document.querySelector('.nav-links');
if (btn && links) {
  const setOpen = (open) => {
    links.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  };
  btn.addEventListener('click', () => setOpen(!links.classList.contains('open')));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && links.classList.contains('open')) {
      setOpen(false);
      btn.focus();
    }
  });
  links.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
}

const y = document.querySelector('[data-year]');
if (y) y.textContent = new Date().getFullYear();

document.querySelectorAll('[data-tabs]').forEach((tabGroup) => {
  const buttons = [...tabGroup.querySelectorAll('[data-tab-button]')];
  const panels = document.querySelectorAll(`[data-tab-panel][data-tab-group="${tabGroup.dataset.tabs}"]`);

  const activate = (name) => {
    buttons.forEach((button) => {
      const active = button.dataset.tabButton === name;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
      button.setAttribute('tabindex', active ? '0' : '-1');
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.tabPanel !== name;
    });
  };

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      activate(button.dataset.tabButton);
      history.replaceState(null, '', `#${button.dataset.tabButton}`);
    });
    button.addEventListener('keydown', (event) => {
      let next = null;
      if (event.key === 'ArrowRight') next = (index + 1) % buttons.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = buttons.length - 1;
      if (next !== null) {
        event.preventDefault();
        buttons[next].click();
        buttons[next].focus();
      }
    });
  });

  const hashName = window.location.hash.slice(1);
  const initial = buttons.find((button) => button.dataset.tabButton === hashName) || buttons.find((button) => button.classList.contains('active')) || buttons[0];
  if (initial) activate(initial.dataset.tabButton);
});

const toc = document.querySelector('[data-article-toc]');
const draft = document.querySelector('#rough-draft');
if (toc && draft) {
  const headings = [...draft.querySelectorAll('h2')].filter((heading) => heading.textContent !== 'Rough draft');
  const list = document.createElement('ol');
  headings.forEach((heading, index) => {
    if (!heading.id) heading.id = `section-${index + 1}`;
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = `#${heading.id}`;
    link.textContent = heading.textContent;
    item.appendChild(link);
    list.appendChild(item);
  });
  toc.appendChild(list);
}

const filter = document.querySelector('#filter');
if (filter) {
  filter.parentElement.hidden = false;
  filter.onchange = () => {
    const mode = filter.value;
    const include = (...types) => !mode || types.includes(mode);
    document.querySelectorAll('#pitches,[data-model="tracker"]').forEach(el => el.hidden = !include('equity','pitch'));
    document.querySelector('#notes').hidden = !include('equity');
    document.querySelector('#reports').hidden = mode === 'pitch';
    document.querySelectorAll('[data-kind]').forEach(el => el.hidden = !include(el.dataset.kind));
  };
}

// ITC workbook, DCF row 12, in crore rupees.
const flows = [18452.779276,20258.884888281,22136.569073426,24054.344712575,25913.880988672];
const scenarios = {
  itc(wacc,growth) {
    const w = wacc/100, g = growth/100;
    const pv = flows.reduce((sum,cf,i) => sum + cf/(1+w)**(i+1),0);
    const terminal = flows[4]*(1+g)/(w-g)/(1+w)**5;
    const price = (pv+terminal+26648.61)/1252.95;
    return '₹'+price.toFixed(2)+' per share · '+((price/263.5-1)*100).toFixed(1)+'% vs ₹263.50';
  },
  'ocs-mitie'(premium,debt,rate,synergies) {
    const cash = 151*(1+premium/100)-3.1;
    const funded = 3100*cash/218.5*debt/100;
    const interest = funded*rate/100;
    return cash.toFixed(1)+'p cash · £'+funded.toFixed(0)+'m debt · £'+interest.toFixed(1)+'m annual interest · £'+(synergies-interest).toFixed(1)+'m annual synergies after interest';
  },
  'thames-water'(cut,coupon,years,rate) {
    const face = 15*(1-cut/100);
    const df = (1+rate/100)**(-years);
    const pv = face*(coupon/rate*(1-df)+df);
    return '£'+face.toFixed(2)+'bn retained → £'+pv.toFixed(2)+'bn present value · '+(pv/15*100).toFixed(1)+'% recovery';
  },
  tracker(start,end,base,last) {
    const stock = 100*(end/start-1), benchmark = 100*(last/base-1);
    return stock.toFixed(2)+'% stock · '+benchmark.toFixed(2)+'% benchmark · '+(stock-benchmark).toFixed(2)+' percentage points difference';
  }
};
document.querySelectorAll('[data-model]').forEach(form => {
  const controls = [...form.querySelectorAll('input,select')];
  function update() {
    controls.filter(c => c.type==='range').forEach(c => c.previousElementSibling.textContent=c.value+c.dataset.unit);
    form.querySelector('output').textContent = form.checkValidity()
      ? scenarios[form.dataset.model](...controls.map(c => Number(c.value)))
      : 'Enter valid prices and levels to compare returns.';
  }
  form.hidden=false;
  form.oninput=update;
  form.onreset=()=>requestAnimationFrame(update);
  form.onsubmit=e=>e.preventDefault();
  if (form.dataset.model==='tracker') controls[0].onchange=()=>{
    controls.slice(1).forEach(c=>c.value='');
    update();
  };
  update();
});

if (links) {
  const key=document.createElement('button');
  key.className='search-key';
  key.textContent='Search';
  key.title='Search pages (Ctrl or ⌘ K)';
  links.append(key);
  const palette=document.createElement('dialog');
  palette.setAttribute('aria-label','Search portfolio');
  palette.innerHTML='<button type="button">Close</button><strong>Find a page</strong><input type="search" aria-label="Search pages" placeholder="Company, project or page" autofocus><div></div>';
  document.body.append(palette);
  const field=palette.querySelector('input');
  const list=palette.querySelector('div');
  const pages=[['Home','/'],['Research','/research'],['Uber and Crocs pitches','/research#pitches'],['Novo Nordisk','/research#notes'],['ITC valuation','/research/itc'],['OCS / Mitie acquisition','/research/ocs-mitie'],['Thames Water restructuring','/research/thames-water'],['Projects · CEO Credibility Index and execution simulator','/projects'],['Writing','/writing'],['Singapore and UK public finance','/writing/singapore-uk'],['About and experience','/about#experience'],['Selected work','/selected-work'],['CV','/downloads/Ayush_Chakraborty_Portfolio_CV.pdf']];
  function render(){
    list.replaceChildren();
    for (const [name,path] of pages) {
      const query=field.value.trim().toLowerCase();
      if (!name.toLowerCase().split(/\s+/).some(word=>word.startsWith(query)) && !name.toLowerCase().startsWith(query)) continue;
      const a=document.createElement('a');
      a.href=path;
      a.textContent=name;
      a.onclick=()=>palette.close();
      list.append(a);
    }
    if (!list.childElementCount) list.textContent='No matching pages.';
  }
  field.oninput=render;
  field.onkeydown=e=>{if(e.key==='Enter') list.querySelector('a')?.click()};
  palette.querySelector('button').onclick=()=>palette.close();
  key.onclick=()=>{
    if(links.classList.contains('open')) btn.click();
    field.value='';
    render();
    palette.showModal();
    field.focus();
  };
  document.addEventListener('keydown',e=>{
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='k') {
      e.preventDefault();
      if(palette.open) palette.close(); else key.click();
    }
  });
}

// Keep the static links available when GitHub is unavailable or rate-limited.
document.querySelectorAll('#activity a').forEach(async link => {
  const repo=link.pathname.split('/')[2];
  try {
    const result=await fetch('https://api.github.com/repos/ayush-cha/'+repo+'/commits?per_page=1',{referrerPolicy:'no-referrer'});
    if(!result.ok) return;
    const [latest]=await result.json();
    const date=new Date(latest.commit.committer.date);
    if(Number.isFinite(date.getTime())) link.lastElementChild.textContent='Latest commit · '+date.toLocaleDateString('en-GB')+' →';
  } catch { /* Keep fallback. */ }
});
