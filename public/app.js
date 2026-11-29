const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LEVELS=['Foundation','Easy','Intermediate','Advanced','Expert'];
const LABEL={Foundation:'Foundation',Easy:'Easy',Intermediate:'Medium',Advanced:'Hard',Expert:'Expert'};
const PLATFORMS={'LeetCode':['leetcode','leetcode.com','LC'],'GeeksforGeeks':['gfg','geeksforgeeks.org','GFG'],'CSES':['cses','cses.fi','CS'],'AtCoder':['atcoder','atcoder.jp','AC'],'Naukri Code360':['code360','naukri.com','C360'],'Library Checker':['library','judge.yosupo.jp','LC']};

const CHEVRON_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
const CHECK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
const BOOKMARK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>';
const BOOKMARK_FILLED_SVG='<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>';
const EXT_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
const SEARCH_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
const FILTER_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>';
const EXPAND_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
const SHUFFLE_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>';

let cfg={googleEnabled:false,resetEnabled:false},cfgLoaded=false,currentUser=null,mode='signin',recovery=false,resetToken=null,loadedUser=null,loadingUser=null,loadGeneration=0,toastTimer;
let categories=[],problems=[],progress=new Map(),pending=new Set(),expanded=new Set(),expandedPatterns=new Set(),page='home';
let filters={query:'',topic:'all',level:'all',status:'all',sort:'learning'},showControls=false;
const defaultProgress=()=>({status:'Not started',bookmarked:false});
const getProgress=id=>progress.get(id)||defaultProgress();
const safeUrl=u=>{try{const a=new URL(u);return a.protocol==='https:'?a.href:'#'}catch{return '#'}};
function toast(msg){$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',4000)}
function show(which){for(const x of ['loading','auth','workspace'])$(x).hidden=x!==which}

function authMode(m){
  mode=m;const reset=m==='reset',update=m==='update',signup=m==='signup';
  $('auth-tabs').hidden=reset||update;
  document.querySelectorAll('[data-auth-tab]').forEach(t=>{
    const active=t.dataset.authTab===(signup?'signup':'signin');
    t.classList.toggle('active',active);
    t.setAttribute('aria-selected',String(active));
  });
  $('auth-title').textContent=reset?'Reset your password':update?'Choose a new password':signup?'Create your account':'Welcome back';
  $('auth-subtitle').textContent=reset?'We will email you a password reset link.':update?'Choose a strong password for your DevBytix account.':signup?'Start tracking your 566-problem DSA roadmap.':'Sign in to your DevBytix account to continue.';
  $('auth-submit').textContent=reset?'Send reset link':update?'Update password':signup?'Create account':'Sign in';
  $('email').closest('label').hidden=update;$('email').required=!update;
  $('password-label').hidden=reset;$('password').required=!reset;
  $('password').autocomplete=signup||update?'new-password':'current-password';
  $('google').hidden=reset||update;
  document.querySelector('.or').hidden=reset||update;
  $('forgot').hidden=!cfg.resetEnabled||m!=='signin';
  $('auth-switch-row').hidden=!reset&&!update;
  $('switch-copy').textContent=reset||update?'Remembered your password?':'New to DevBytix?';
  $('switch').textContent=reset||update?'Back to sign in':'Create an account';
  $('auth-message').textContent='';
}

async function api(path,opts={}){
  const h=new Headers(opts.headers||{});
  if(opts.body)h.set('Content-Type','application/json');
  const r=await fetch('/api/'+path,{...opts,headers:h,credentials:'same-origin'});
  const data=await r.json();
  if(!r.ok)throw Error(data.error||'Request failed.');
  return data;
}

async function load(user){
  currentUser=user;
  if(recovery){show('auth');authMode('update');return}
  if(!user){loadGeneration++;loadedUser=null;loadingUser=null;categories=[];problems=[];progress.clear();pending.clear();expanded.clear();expandedPatterns.clear();show('auth');authMode('signin');return}
  const uid=user.id;
  if(loadedUser===uid){show('workspace');return}
  if(loadingUser===uid)return;
  if(loadedUser&&loadedUser!==uid){progress.clear();pending.clear();expanded.clear();expandedPatterns.clear();loadedUser=null;}
  loadingUser=uid;const generation=++loadGeneration;
  show('loading');$('retry').hidden=true;$('loading-text').textContent='Loading your roadmap…';
  try{
    const [cat,pr]=await Promise.all([api('catalog'),api('progress')]);
    if(generation!==loadGeneration)return;
    categories=cat.categories;problems=cat.problems;
    progress=new Map(pr.map(p=>[p.problem_id,p]));
    loadedUser=uid;
    const email=user.email||'Learner';
    $('profile-email').textContent=email;$('avatar').textContent=email[0].toUpperCase();
    show('workspace');
    navigate(['sheet','saved'].includes(location.hash.slice(1))?location.hash.slice(1):'home',false);
  }catch(e){
    if(generation!==loadGeneration)return;
    $('loading-text').textContent=e.message;$('retry').hidden=false;
  }finally{if(generation===loadGeneration)loadingUser=null}
}

async function init(){
  try{
    const params=new URLSearchParams(location.search);
    const urlReset=params.get('reset_token');
    const authError=params.get('auth_error');
    if(urlReset||authError)history.replaceState(null,'',location.pathname+location.hash);
    if(urlReset){recovery=true;resetToken=urlReset}
    const [loadedCfg,sess]=await Promise.all([api('config'),api('auth/session')]);
    cfg=loadedCfg;cfgLoaded=true;
    await load(sess.user);
    if(authError)$('auth-message').textContent=authError;
  }catch(e){show('loading');$('loading-text').textContent=e.message;$('retry').hidden=false}
}

$('retry').onclick=()=>{if(cfgLoaded)load(currentUser);else init()};
document.querySelectorAll('[data-auth-tab]').forEach(t=>t.onclick=()=>{if(recovery){recovery=false;resetToken=null}authMode(t.dataset.authTab)});
$('switch').onclick=()=>{if(recovery){recovery=false;resetToken=null}authMode(mode==='signin'?'signup':'signin')};
$('forgot').onclick=()=>authMode('reset');
$('toggle-pass').onclick=()=>{
  const inp=$('password');
  const showPass=inp.type==='password';
  inp.type=showPass?'text':'password';
  $('toggle-pass').setAttribute('aria-label',showPass?'Hide password':'Show password');
  $('toggle-pass').title=showPass?'Hide password':'Show password';
};
$('google').onclick=()=>{
  if(!cfg.googleEnabled){
    $('auth-message').textContent='Google sign-in is ready once GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are added in Cloudflare Pages settings.';
    return;
  }
  $('google').disabled=true;
  location.href='/api/auth/google';
};
$('auth-form').onsubmit=async e=>{
  e.preventDefault();
  const email=$('email').value.trim(),password=$('password').value,button=$('auth-submit');
  button.disabled=true;$('auth-message').textContent='';
  try{
    if(mode==='signup'){
      const r=await api('auth/signup',{method:'POST',body:JSON.stringify({email,password})});
      await load(r.user);
    }else if(mode==='reset'){
      await api('auth/reset',{method:'POST',body:JSON.stringify({email})});
      $('auth-message').textContent='If the account exists, a reset link has been sent.';
    }else if(mode==='update'){
      const r=await api('auth/update-password',{method:'POST',body:JSON.stringify({token:resetToken,password})});
      recovery=false;resetToken=null;loadedUser=null;
      await load(r.user);toast('Password updated.');
    }else{
      const r=await api('auth/signin',{method:'POST',body:JSON.stringify({email,password})});
      await load(r.user);
    }
    $('password').value='';
  }catch(e){$('auth-message').textContent=e.message}finally{button.disabled=false}
};
$('signout').onclick=async()=>{try{await api('auth/signout',{method:'POST'});history.replaceState(null,'','#home');await load(null)}catch(e){toast(e.message)}};

function setTheme(t){
  document.documentElement.dataset.theme=t;
  localStorage.setItem('dsa-theme',t);
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=t==='dark'?'#0e0e10':'#f5f6f8';
}
setTheme(localStorage.getItem('dsa-theme')||'dark');
$('theme').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
$('menu').onclick=()=>document.querySelector('.sidebar').classList.toggle('open');

function hasActiveFilter(){
  return !!(filters.query.trim()||filters.topic!=='all'||filters.level!=='all'||filters.status!=='all');
}

function navigate(p,hash=true){
  if(p==='saved'&&page!=='saved'){filters={query:'',topic:'all',level:'all',status:'all',sort:'learning'};expanded.clear();expandedPatterns.clear()}
  page=p;
  if(hash&&location.hash!=='#'+p)history.pushState(null,'','#'+p);
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===p));
  document.querySelector('.sidebar').classList.remove('open');
  $('breadcrumb').textContent='Workspace / '+({home:'Overview',sheet:'Master sheet',saved:'Saved problems'}[p]);
  render();
  window.scrollTo(0,0);
}

document.querySelectorAll('[data-page]').forEach(x=>x.onclick=()=>navigate(x.dataset.page));
window.addEventListener('popstate',()=>{if(loadedUser)navigate(['sheet','saved'].includes(location.hash.slice(1))?location.hash.slice(1):'home',false)});

function counts(){
  let solved=0,attempted=0,saved=0;
  for(const p of problems){
    const s=getProgress(p.id);
    if(s.status==='Solved')solved++;
    if(s.status==='Attempted')attempted++;
    if(s.bookmarked)saved++;
  }
  return {solved,attempted,saved,total:problems.length};
}

function sidebar(){
  const c=counts();
  const pct=c.total?Math.round(100*c.solved/c.total):0;
  $('side-count').textContent=`${c.solved} / ${c.total} solved`;
  $('side-bar').style.width=`${c.total?100*c.solved/c.total:0}%`;
  $('side-pct').textContent=`${pct}% complete · ${c.saved} saved`;
}

function stats(){
  const c=counts();
  return `<div class="stats">${[['Total problems',c.total],['Solved',c.solved],['Attempted',c.attempted],['Completion',Math.round(c.solved/(c.total||1)*100)+'%']].map(([k,v])=>`<div class="stat"><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>`;
}

function topActions(){
  const host=$('top-actions');
  if(page==='home'){host.innerHTML='';return}
  const activeFilter=hasActiveFilter();
  host.innerHTML=`<button class="icon-btn ${showControls&&!activeFilter?'active':''}" id="act-search" title="Search problems" aria-label="Search problems">${SEARCH_SVG}</button><button class="icon-btn ${activeFilter||showControls?'active':''}" id="act-filter" title="Toggle filters" aria-label="Toggle filters">${FILTER_SVG}</button><button class="icon-btn" id="act-next" title="Jump to next unsolved problem" aria-label="Jump to next unsolved problem">${SHUFFLE_SVG}</button><button class="icon-btn" id="act-expand" title="Expand or collapse all topics" aria-label="Expand or collapse all topics">${EXPAND_SVG}</button>`;
  $('act-search').onclick=()=>{showControls=!showControls||!$('search');if(page==='sheet'||page==='saved'){sheet();if(showControls)$('search')?.focus()}};
  $('act-filter').onclick=()=>{showControls=!showControls;sheet()};
  $('act-next').onclick=()=>{
    const candidates=problems.filter(p=>getProgress(p.id).status!=='Solved'&&(page!=='saved'||getProgress(p.id).bookmarked));
    if(!candidates.length){toast('All matching problems are solved!');return}
    const pick=candidates[Math.floor(Math.random()*Math.min(candidates.length,25))];
    openTopic(pick.category_id,pick.id,pick.pattern);
  };
  $('act-expand').onclick=()=>{
    const anyOpen=categories.some(c=>expanded.has(c.id));
    expanded.clear();expandedPatterns.clear();
    if(!anyOpen){
      for(const c of categories)expanded.add(c.id);
    }
    drawTopics();
  };
}

function home(){
  topActions();
  const first=problems.find(p=>getProgress(p.id).status!=='Solved');
  const top=categories.slice(0,3);
  $('content').innerHTML=`<div class="page-head"><div><div class="eyebrow">YOUR PERSONAL ROADMAP</div><h1>Welcome to DevBytix.</h1><p>Build a solid foundation. Master one pattern at a time.</p></div></div>${stats()}<h2 class="section-title">Choose your sheet</h2><section class="hero"><div><span class="hero-badge">COMPLETE LEARNING PATH · 566 PROBLEMS</span><h2>DSA Mastery 566</h2><p>From programming foundations to expert-level algorithms. Organized into 31 topics and structured patterns with progress synced to Cloudflare D1.</p><button class="primary" id="open-sheet">Explore master sheet →</button></div><div class="hero-art" aria-hidden="true">&lt;/&gt;</div></section>${first?`<h2 class="section-title">Pick up where you left off</h2><button class="quick" id="continue"><strong>${esc(first.title)} →</strong><small>${esc(categories.find(c=>c.id===first.category_id)?.name)} · ${esc(first.pattern)}</small></button>`:''}<h2 class="section-title">Start with the fundamentals</h2><div class="quick-grid">${top.map(c=>`<button class="quick" data-start="${c.id}"><strong>${esc(c.name)} →</strong><small>${c.problem_count} problems</small></button>`).join('')}</div>`;
  $('open-sheet').onclick=()=>{filters={query:'',topic:'all',level:'all',status:'all',sort:'learning'};expanded.clear();expandedPatterns.clear();navigate('sheet')};
  if(first)$('continue').onclick=()=>openTopic(first.category_id,first.id,first.pattern);
  document.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>openTopic(Number(b.dataset.start)));
}

function openTopic(id,problem,pattern){
  filters={query:'',topic:problem?'all':String(id),level:'all',status:'all',sort:'learning'};
  expanded=new Set([id]);
  expandedPatterns=pattern?new Set([`${id}::${pattern}`]):new Set();
  navigate('sheet');
  if(problem)setTimeout(()=>document.getElementById(problem)?.scrollIntoView({block:'center',behavior:'smooth'}),20);
}

function options(items,selected){
  return items.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(selected)?'selected':''}>${esc(l)}</option>`).join('');
}

function sheet(){
  const saved=page==='saved';
  const controlsVisible=showControls||hasActiveFilter();
  topActions();
  $('content').innerHTML=`<div class="page-head"><div><div class="eyebrow">${saved?'YOUR REVISION SPACE':'DSA MASTERY 566'}</div><h1>${saved?'Saved problems':'Master sheet'}</h1><p>${saved?'Revisit questions you bookmarked.':'31 topics · structured by pattern · synced across devices'}</p></div></div>${controlsVisible?`<div class="filters"><input id="search" type="search" placeholder="Search questions, patterns or platforms…" aria-label="Search questions" value="${esc(filters.query)}"><select id="topic-filter" aria-label="Topic">${options([['all','All topics'],...categories.map(c=>[c.id,c.name])],filters.topic)}</select><select id="level-filter" aria-label="Difficulty">${options([['all','All levels'],...LEVELS.map(l=>[l,LABEL[l]])],filters.level)}</select><select id="status-filter" aria-label="Status">${options([['all','All statuses'],...['Not started','Attempted','Solved'].map(s=>[s,s])],filters.status)}</select><select id="sort-filter" aria-label="Sort order">${options([['learning','Learning order'],['difficulty','Difficulty order']],filters.sort)}</select><button id="clear">Reset</button></div>`:''}<div class="result-line" id="result-count"></div><div id="topics"></div><p class="note">Difficulty is a curated learning stage (Medium = Intermediate; Hard = Advanced). Expand any topic to explore its patterns.</p>`;
  if(controlsVisible){
    const bind=(id,key,event)=>$(id).addEventListener(event,e=>{filters[key]=e.target.value;drawTopics()});
    bind('search','query','input');bind('topic-filter','topic','change');bind('level-filter','level','change');bind('status-filter','status','change');bind('sort-filter','sort','change');
    $('clear').onclick=()=>{filters={query:'',topic:'all',level:'all',status:'all',sort:'learning'};expanded.clear();expandedPatterns.clear();showControls=false;sheet()};
  }
  drawTopics();
}

function logo(p){
  const [key,domain,abbr]=PLATFORMS[p.platform]||['','',p.platform.slice(0,2)];
  const url=safeUrl(p.url);
  return `<a class="logo-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="Solve on ${esc(p.platform)}" aria-label="Solve ${esc(p.title)} on ${esc(p.platform)}"><img data-domain="${esc(domain)}" data-abbr="${esc(abbr)}" src="/logos/${esc(key)}.svg" alt="${esc(p.platform)}" loading="lazy"></a>`;
}

function row(p){
  const s=getProgress(p.id),url=safeUrl(p.url),isSolved=s.status==='Solved';
  const noteText=[p.link_type!=='Direct problem'?p.link_type:null,p.link_note].filter(Boolean).join(' · ');
  const trackTag=p.track==='Core practice'?'<span class="tag-core">Core</span>':'';
  const statusClass=s.status==='Solved'?'is-solved':s.status==='Attempted'?'is-attempted':'';
  return `<div class="problem" id="${esc(p.id)}"><button class="prob-check ${isSolved?'checked':''}" data-check="${esc(p.id)}" aria-label="Mark ${esc(p.title)} as ${isSolved?'not started':'solved'}" aria-pressed="${isSolved}" ${pending.has(p.id)?'disabled':''}>${isSolved?CHECK_SVG:''}</button><div class="prob-main"><a class="problem-name ${isSolved?'is-solved':''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a>${trackTag}<span class="level ${p.level.toLowerCase()}">${LABEL[p.level]}</span>${noteText?`<span class="prob-note-icon" title="${esc(noteText)}">ⓘ</span>`:''}</div><select class="status ${statusClass}" data-status="${esc(p.id)}" aria-label="Status for ${esc(p.title)}" ${pending.has(p.id)?'disabled':''}>${options(['Not started','Attempted','Solved'].map(x=>[x,x]),s.status)}</select>${logo(p)}<button class="act-btn ${s.bookmarked?'saved':''}" data-star="${esc(p.id)}" title="${s.bookmarked?'Remove bookmark':'Bookmark'}" aria-label="${s.bookmarked?'Remove bookmark':'Bookmark'} ${esc(p.title)}" aria-pressed="${s.bookmarked}" ${pending.has(p.id)?'disabled':''}>${s.bookmarked?BOOKMARK_FILLED_SVG:BOOKMARK_SVG}</button><a class="act-btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="Open problem" aria-label="Open ${esc(p.title)} in new tab">${EXT_SVG}</a></div>`;
}

function groupByPattern(list){
  const map=new Map();
  for(const p of list){
    const key=p.pattern||'General';
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(p);
  }
  if(filters.sort==='difficulty'){
    for(const arr of map.values()){
      arr.sort((a,b)=>(LEVELS.indexOf(a.level)-LEVELS.indexOf(b.level))||(a.sort_order-b.sort_order));
    }
  }
  return Array.from(map.entries());
}

function drawTopics(){
  const query=filters.query.trim().toLowerCase();
  const matched=problems.filter(p=>(page!=='saved'||getProgress(p.id).bookmarked)&&(filters.topic==='all'||String(p.category_id)===filters.topic)&&(filters.level==='all'||p.level===filters.level)&&(filters.status==='all'||getProgress(p.id).status===filters.status)&&(!query||[p.title,p.pattern,p.platform,categories.find(c=>c.id===p.category_id)?.name].join(' ').toLowerCase().includes(query)));
  const forced=!!query||filters.topic!=='all'||filters.level!=='all'||filters.status!=='all'||page==='saved';
  const totalSolved=matched.filter(p=>getProgress(p.id).status==='Solved').length;
  $('result-count').textContent=forced?`${matched.length} matching problems · ${totalSolved} solved`:`${totalSolved} / ${matched.length} solved across ${categories.length} topics`;

  let html='';
  for(const c of categories){
    const list=matched.filter(p=>p.category_id===c.id);
    if(!list.length)continue;
    const all=problems.filter(p=>p.category_id===c.id);
    const solved=all.filter(p=>getProgress(p.id).status==='Solved').length;
    const pct=all.length?(100*solved/all.length):0;
    const open=expanded.has(c.id)||(forced&&!expanded.has(-c.id));

    let body='';
    if(open){
      const allPatterns=groupByPattern(all);
      const matchedPatterns=groupByPattern(list);
      const patternHtml=matchedPatterns.map(([patName,patProblems])=>{
        const patKey=`${c.id}::${patName}`;
        const patOpen=expandedPatterns.has(patKey)||(forced&&!expandedPatterns.has('-'+patKey));
        const patAll=allPatterns.find(([n])=>n===patName)?.[1]||patProblems;
        const patSolved=patAll.filter(p=>getProgress(p.id).status==='Solved').length;
        const patPct=patAll.length?(100*patSolved/patAll.length):0;
        return `<div class="pattern-group ${patOpen?'is-open':''}"><button class="pattern-toggle" data-pattern="${esc(patKey)}" aria-expanded="${patOpen}"><span class="chev">${CHEVRON_SVG}</span><span class="pattern-name">${esc(patName)}</span><span class="prog-wrap"><span class="prog-bar"><i style="width:${patPct}%"></i></span><span class="prog-count">${patSolved} / ${patAll.length}</span></span></button>${patOpen?`<div class="problem-box">${patProblems.map(row).join('')}</div>`:''}</div>`;
      }).join('');
      body=`<div class="topic-body">${c.prerequisites&&c.prerequisites!=='None'?`<div class="prereq">Prerequisites: ${esc(c.prerequisites)}</div>`:''}<div class="pattern-list">${patternHtml}</div></div>`;
    }

    html+=`<section class="topic"><button class="topic-toggle" data-topic="${c.id}" aria-expanded="${open}"><span class="chev">${CHEVRON_SVG}</span><span class="topic-text"><strong>${esc(c.name)}</strong>${list.length!==all.length?`<small>${list.length} matching</small>`:''}</span><span class="prog-wrap"><span class="prog-bar"><i style="width:${pct}%"></i></span><span class="prog-count">${solved} / ${all.length}</span></span></button>${body}</section>`;
  }

  $('topics').innerHTML=html||'<div class="empty">No matching problems. Try changing your filters.</div>';

  document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{
    const id=Number(b.dataset.topic);
    if(b.getAttribute('aria-expanded')==='true'){expanded.delete(id);expanded.add(-id)}
    else{expanded.delete(-id);expanded.add(id)}
    drawTopics();
    document.querySelector(`[data-topic="${id}"]`)?.focus({preventScroll:true});
  });

  document.querySelectorAll('[data-pattern]').forEach(b=>b.onclick=()=>{
    const key=b.dataset.pattern;
    if(b.getAttribute('aria-expanded')==='true'){expandedPatterns.delete(key);expandedPatterns.add('-'+key)}
    else{expandedPatterns.delete('-'+key);expandedPatterns.add(key)}
    drawTopics();
    document.querySelector(`[data-pattern="${CSS.escape(key)}"]`)?.focus({preventScroll:true});
  });

  document.querySelectorAll('.logo-link img').forEach(img=>{
    const fallback=()=>{
      if(img.dataset.fallback){
        const span=document.createElement('span');
        span.className='logo-fallback';
        span.textContent=img.dataset.abbr||'↗';
        img.replaceWith(span);
        return;
      }
      img.dataset.fallback='1';
      if(img.dataset.domain)img.src=`https://www.google.com/s2/favicons?domain=${encodeURIComponent(img.dataset.domain)}&sz=32`;
      else{img.dataset.fallback='2';fallback()}
    };
    img.addEventListener('error',fallback);
    if(img.complete&&!img.naturalWidth)fallback();
  });

  document.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.check;
    const next=getProgress(id).status==='Solved'?'Not started':'Solved';
    save(id,{status:next});
  });
  document.querySelectorAll('[data-status]').forEach(s=>s.onchange=()=>save(s.dataset.status,{status:s.value}));
  document.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>save(b.dataset.star,{bookmarked:!getProgress(b.dataset.star).bookmarked}));
}

async function save(id,patch){
  if(pending.has(id))return;
  const user=loadedUser;
  const next={...getProgress(id),...patch};
  pending.add(id);drawTopics();
  try{
    const p=await api('progress/'+id,{method:'PUT',body:JSON.stringify(next)});
    if(loadedUser===user){progress.set(id,p);toast('Progress saved.')}
  }catch(e){if(loadedUser===user)toast(e.message)}
  finally{
    if(loadedUser===user){
      pending.delete(id);sidebar();
      if(page==='sheet'||page==='saved')drawTopics();else render();
    }
  }
}

function render(){sidebar();if(page==='home')home();else sheet()}
init();
