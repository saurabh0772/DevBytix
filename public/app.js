const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LEVELS=['Foundation','Easy','Intermediate','Advanced','Expert'];
const LABEL={Foundation:'Foundation',Easy:'Easy',Intermediate:'Medium',Advanced:'Hard',Expert:'Expert'};
const PLATFORMS={
  'LeetCode':['leetcode','leetcode.com','LC'],
  'GeeksforGeeks':['gfg','geeksforgeeks.org','GFG'],
  'CSES':['cses','cses.fi','CS'],
  'AtCoder':['atcoder','atcoder.jp','AC'],
  'Naukri Code360':['code360','naukri.com','C360'],
  'Library Checker':['library','judge.yosupo.jp','LC'],
  'Codeforces':['codeforces','codeforces.com','CF'],
  'HackerRank':['hackerrank','hackerrank.com','HR'],
  'NeetCode':['','neetcode.io','NC'],
  'USACO Guide':['','usaco.guide','UG']
};

const CHEVRON_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
const CHECK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
const BOOKMARK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>';
const BOOKMARK_FILLED_SVG='<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>';
const REVISION_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>';
const EXT_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
const SEARCH_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
const FILTER_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>';
const EXPAND_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
const SHUFFLE_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>';

let cfg={googleEnabled:false,resetEnabled:false},cfgLoaded=false,currentUser=null,mode='signin',recovery=false,resetToken=null,loadedUser=null,loadingUser=null,loadGeneration=0,toastTimer;
let categories=[],problems=[],progress=new Map(),pending=new Set(),expanded=new Set(),expandedPatterns=new Set();
let companies=[],companyCache=new Map(),companyProgressAll=[],activeCompanySlug=null;
let compSection='Core',compFilters={query:'',topic:'all',difficulty:'all',platform:'all',status:'all'},compExpanded=new Set(),compPatterns=new Set();
let page='home',savedTab='all';
let filters={query:'',topic:'all',level:'all',status:'all',sort:'learning'},showControls=false;

const defaultProgress=()=>({status:'Not started',bookmarked:false});
const getProgress=id=>progress.get(id)||defaultProgress();
const defaultCompProgress=()=>({status:'Not started',bookmarked:false,revision:false});
const getCompProgress=(slug,id)=>companyCache.get(slug)?.progress.get(id)||defaultCompProgress();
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

function parseHash(h){
  const clean=String(h||'').replace(/^#/,'');
  if(clean==='sheet'||clean==='saved'||clean==='companies')return {page:clean,slug:null};
  const m=clean.match(/^companies\/([a-z0-9-]+)$/);
  if(m)return {page:'company',slug:m[1]};
  return {page:'home',slug:null};
}

async function load(user){
  currentUser=user;
  if(recovery){show('auth');authMode('update');return}
  if(!user){
    loadGeneration++;loadedUser=null;loadingUser=null;categories=[];problems=[];progress.clear();
    companies=[];companyCache.clear();companyProgressAll=[];activeCompanySlug=null;
    pending.clear();expanded.clear();expandedPatterns.clear();compExpanded.clear();compPatterns.clear();
    show('auth');authMode('signin');return;
  }
  const uid=user.id;
  if(loadedUser===uid){show('workspace');return}
  if(loadingUser===uid)return;
  if(loadedUser&&loadedUser!==uid){
    progress.clear();companyCache.clear();companyProgressAll=[];pending.clear();
    expanded.clear();expandedPatterns.clear();compExpanded.clear();compPatterns.clear();loadedUser=null;
  }
  loadingUser=uid;const generation=++loadGeneration;
  show('loading');$('retry').hidden=true;$('loading-text').textContent='Loading your workspace…';
  try{
    const [cat,pr,compData,compPr]=await Promise.all([
      api('catalog'),api('progress'),api('companies'),api('company-progress')
    ]);
    if(generation!==loadGeneration)return;
    categories=cat.categories;problems=cat.problems;
    progress=new Map(pr.map(p=>[p.problem_id,p]));
    companies=compData.companies||[];
    companyProgressAll=compPr||[];
    loadedUser=uid;
    const email=user.email||'Learner';
    $('profile-email').textContent=email;$('avatar').textContent=email[0].toUpperCase();
    show('workspace');
    const route=parseHash(location.hash);
    if(route.page==='company')await openCompany(route.slug,false);
    else navigate(route.page,false);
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
  if(p!=='company')activeCompanySlug=null;
  const targetHash=p==='company'&&activeCompanySlug?`#companies/${activeCompanySlug}`:`#${p}`;
  if(hash&&location.hash!==targetHash)history.pushState(null,'',targetHash);
  const navKey=p==='company'?'companies':p;
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===navKey));
  document.querySelector('.sidebar').classList.remove('open');
  const compName=activeCompanySlug?(companyCache.get(activeCompanySlug)?.company?.name||companies.find(c=>c.slug===activeCompanySlug)?.name||activeCompanySlug):'';
  $('breadcrumb').textContent=p==='company'
    ?`Workspace / Company Wise Preparation / ${compName}`
    :'Workspace / '+({home:'Overview',sheet:'Master sheet',companies:'Company Wise Preparation',saved:'Saved & Revision'}[p]);
  render();
  window.scrollTo(0,0);
}

async function openCompany(slug,push=true){
  if(!companyCache.has(slug)){
    try{
      const d=await api(`companies/${slug}`);
      companyCache.set(slug,{
        company:d.company,
        sections:d.sections||[],
        categories:d.categories||[],
        problems:d.problems||[],
        progress:new Map((d.progress||[]).map(p=>[p.problem_id,p]))
      });
    }catch(e){
      toast(e.message);
      navigate('companies',push);
      return;
    }
  }
  activeCompanySlug=slug;
  compSection='Core';
  compFilters={query:'',topic:'all',difficulty:'all',platform:'all',status:'all'};
  compExpanded.clear();compPatterns.clear();
  navigate('company',push);
}

document.querySelectorAll('[data-page]').forEach(x=>x.onclick=()=>navigate(x.dataset.page));
window.addEventListener('popstate',async()=>{
  if(!loadedUser)return;
  const r=parseHash(location.hash);
  if(r.page==='company')await openCompany(r.slug,false);
  else navigate(r.page,false);
});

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
  $('side-pct').textContent=`${pct}% master · ${c.saved} saved`;
}

function stats(){
  const c=counts();
  return `<div class="stats">${[['Total problems',c.total],['Solved',c.solved],['Attempted',c.attempted],['Completion',Math.round(c.solved/(c.total||1)*100)+'%']].map(([k,v])=>`<div class="stat"><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>`;
}

function topActions(){
  const host=$('top-actions');
  if(page==='home'||page==='companies'||page==='saved'){host.innerHTML='';return}
  if(page==='company'){
    host.innerHTML=`<button class="icon-btn" id="act-expand-comp" title="Expand or collapse all topics" aria-label="Expand or collapse all topics">${EXPAND_SVG}</button>`;
    $('act-expand-comp').onclick=()=>{
      const data=companyCache.get(activeCompanySlug);if(!data)return;
      const anyOpen=data.categories.some(c=>compExpanded.has(c.id));
      compExpanded.clear();compPatterns.clear();
      if(!anyOpen)for(const c of data.categories)compExpanded.add(c.id);
      drawCompanyTopics();
    };
    return;
  }
  const activeFilter=hasActiveFilter();
  host.innerHTML=`<button class="icon-btn ${showControls&&!activeFilter?'active':''}" id="act-search" title="Search problems" aria-label="Search problems">${SEARCH_SVG}</button><button class="icon-btn ${activeFilter||showControls?'active':''}" id="act-filter" title="Toggle filters" aria-label="Toggle filters">${FILTER_SVG}</button><button class="icon-btn" id="act-next" title="Jump to next unsolved problem" aria-label="Jump to next unsolved problem">${SHUFFLE_SVG}</button><button class="icon-btn" id="act-expand" title="Expand or collapse all topics" aria-label="Expand or collapse all topics">${EXPAND_SVG}</button>`;
  $('act-search').onclick=()=>{showControls=!showControls||!$('search');if(page==='sheet'){sheet();if(showControls)$('search')?.focus()}};
  $('act-filter').onclick=()=>{showControls=!showControls;sheet()};
  $('act-next').onclick=()=>{
    const candidates=problems.filter(p=>getProgress(p.id).status!=='Solved');
    if(!candidates.length){toast('All matching problems are solved!');return}
    const pick=candidates[Math.floor(Math.random()*Math.min(candidates.length,25))];
    openTopic(pick.category_id,pick.id,pick.pattern);
  };
  $('act-expand').onclick=()=>{
    const anyOpen=categories.some(c=>expanded.has(c.id));
    expanded.clear();expandedPatterns.clear();
    if(!anyOpen)for(const c of categories)expanded.add(c.id);
    drawTopics();
  };
}

function liveCompanyStats(c){
  const cached=companyCache.get(c.slug);
  if(cached){
    let solved=0,attempted=0,coreSolved=0,stretchSolved=0,bookmarked=0,revision=0;
    for(const p of cached.problems){
      const s=getCompProgress(c.slug,p.id);
      if(s.status==='Solved'){solved++;if(p.section==='Core')coreSolved++;else if(p.section==='Stretch')stretchSolved++}
      else if(s.status==='Attempted')attempted++;
      if(s.bookmarked)bookmarked++;
      if(s.revision)revision++;
    }
    return {solved,attempted,coreSolved,stretchSolved,bookmarked,revision};
  }
  const rows=companyProgressAll.filter(r=>r.company_slug===c.slug);
  let solved=0,attempted=0,coreSolved=0,stretchSolved=0,bookmarked=0,revision=0;
  for(const r of rows){
    if(r.status==='Solved'){solved++;if(r.section==='Core')coreSolved++;else if(r.section==='Stretch')stretchSolved++}
    else if(r.status==='Attempted')attempted++;
    if(r.bookmarked)bookmarked++;
    if(r.revision)revision++;
  }
  return {solved,attempted,coreSolved,stretchSolved,bookmarked,revision};
}

function companyCardHtml(c){
  const st=liveCompanyStats(c);
  const total=c.total_count||1;
  const pct=Math.round(100*st.solved/total);
  const corePct=c.core_count?Math.round(100*st.coreSolved/c.core_count):0;
  const stretchPct=c.stretch_count?Math.round(100*st.stretchSolved/c.stretch_count):0;
  return `<article class="comp-card"><div class="comp-card-top"><div><span class="comp-badge">COMPANY WISE PREPARATION</span><h3>${esc(c.name)}</h3><p>${esc(c.sheet_name)}</p></div><span class="meta-chip">${c.total_count} questions</span></div><p>${esc(c.description)}</p><div class="comp-meta-row"><span class="meta-chip">Core: ${c.core_count}</span><span class="meta-chip">Stretch: ${c.stretch_count}</span><span class="meta-chip">${c.coding_count} coding · ${c.guide_count} guides</span></div><div class="comp-prog-block"><div class="comp-prog-label"><span>Overall progress</span><strong>${st.solved} / ${c.total_count} (${pct}%)</strong></div><div class="meter"><i style="width:${pct}%"></i></div><div class="comp-prog-label"><span>Core ${st.coreSolved}/${c.core_count} (${corePct}%)</span><span>Stretch ${st.stretchSolved}/${c.stretch_count} (${stretchPct}%)</span></div></div><button class="primary" data-open-company="${esc(c.slug)}">Open ${esc(c.name)} preparation →</button></article>`;
}

function bindCompanyCards(){
  document.querySelectorAll('[data-open-company]').forEach(b=>b.onclick=()=>openCompany(b.dataset.openCompany));
}

function home(){
  topActions();
  const first=problems.find(p=>getProgress(p.id).status!=='Solved');
  const top=categories.slice(0,3);
  $('content').innerHTML=`<div class="page-head"><div><div class="eyebrow">YOUR PERSONAL ROADMAP</div><h1>Welcome to DevBytix.</h1><p>Build a solid foundation. Master one pattern at a time.</p></div></div>${stats()}<h2 class="section-title">Choose your sheet</h2><section class="hero"><div><span class="hero-badge">COMPLETE LEARNING PATH · 566 PROBLEMS</span><h2>DSA Mastery 566</h2><p>From programming foundations to expert-level algorithms. Organized into 31 topics and structured patterns with progress synced to Cloudflare D1.</p><button class="primary" id="open-sheet">Explore master sheet →</button></div><div class="hero-art" aria-hidden="true">&lt;/&gt;</div></section>${companies.length?`<div class="sheet-bar" style="margin-top:24px"><h2 class="section-title" style="margin:0">Company Wise Preparation</h2><button class="text-button" id="all-companies">View all →</button></div><div class="comp-grid">${companies.map(companyCardHtml).join('')}</div>`:''}${first?`<h2 class="section-title">Pick up where you left off</h2><button class="quick" id="continue"><strong>${esc(first.title)} →</strong><small>${esc(categories.find(c=>c.id===first.category_id)?.name)} · ${esc(first.pattern)}</small></button>`:''}<h2 class="section-title">Start with the fundamentals</h2><div class="quick-grid">${top.map(c=>`<button class="quick" data-start="${c.id}"><strong>${esc(c.name)} →</strong><small>${c.problem_count} problems</small></button>`).join('')}</div>`;
  $('open-sheet').onclick=()=>{filters={query:'',topic:'all',level:'all',status:'all',sort:'learning'};expanded.clear();expandedPatterns.clear();navigate('sheet')};
  if($('all-companies'))$('all-companies').onclick=()=>navigate('companies');
  bindCompanyCards();
  if(first)$('continue').onclick=()=>openTopic(first.category_id,first.id,first.pattern);
  document.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>openTopic(Number(b.dataset.start)));
}

function companiesPage(){
  topActions();
  $('content').innerHTML=`<div class="page-head"><div><div class="eyebrow">TARGETED INTERVIEW TRACKS</div><h1>Company Wise Preparation</h1><p>Structured company-specific OA &amp; interview roadmaps with priority Core and Stretch tracks.</p></div></div>${companies.length?`<div class="comp-grid">${companies.map(companyCardHtml).join('')}</div>`:'<div class="empty">No company sheets imported yet.</div>'}`;
  bindCompanyCards();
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
  const controlsVisible=showControls||hasActiveFilter();
  topActions();
  $('content').innerHTML=`<div class="page-head"><div><div class="eyebrow">DSA MASTERY 566</div><h1>Master sheet</h1><p>31 topics · structured by pattern · synced across devices</p></div></div>${controlsVisible?`<div class="filters"><input id="search" type="search" placeholder="Search questions, patterns or platforms…" aria-label="Search questions" value="${esc(filters.query)}"><select id="topic-filter" aria-label="Topic">${options([['all','All topics'],...categories.map(c=>[c.id,c.name])],filters.topic)}</select><select id="level-filter" aria-label="Difficulty">${options([['all','All levels'],...LEVELS.map(l=>[l,LABEL[l]])],filters.level)}</select><select id="status-filter" aria-label="Status">${options([['all','All statuses'],...['Not started','Attempted','Solved'].map(s=>[s,s])],filters.status)}</select><select id="sort-filter" aria-label="Sort order">${options([['learning','Learning order'],['difficulty','Difficulty order']],filters.sort)}</select><button id="clear">Reset</button></div>`:''}<div class="result-line" id="result-count"></div><div id="topics"></div><p class="note">Difficulty is a curated learning stage (Medium = Intermediate; Hard = Advanced). Expand any topic to explore its patterns.</p>`;
  if(controlsVisible){
    const bind=(id,key,event)=>$(id).addEventListener(event,e=>{filters[key]=e.target.value;drawTopics()});
    bind('search','query','input');bind('topic-filter','topic','change');bind('level-filter','level','change');bind('status-filter','status','change');bind('sort-filter','sort','change');
    $('clear').onclick=()=>{filters={query:'',topic:'all',level:'all',status:'all',sort:'learning'};expanded.clear();expandedPatterns.clear();showControls=false;sheet()};
  }
  drawTopics();
}

function hydrateLogos(){
  document.querySelectorAll('img[data-domain]').forEach(img=>{
    if(img.dataset.bound)return;
    img.dataset.bound='1';
    const fallback=()=>{
      if(img.dataset.fallback){
        const span=document.createElement('span');
        span.className=img.dataset.fallbackClass||'logo-fallback';
        span.textContent=img.dataset.abbr||'↗';
        img.replaceWith(span);
        return;
      }
      img.dataset.fallback='1';
      if(img.dataset.domain)img.src=`https://www.google.com/s2/favicons?domain=${encodeURIComponent(img.dataset.domain)}&sz=32`;
      else{img.dataset.fallback='2';fallback()}
    };
    if(!img.getAttribute('src')||img.getAttribute('src')==='/logos/.svg'){img.dataset.fallback='1';fallback();return}
    img.addEventListener('error',fallback);
    if(img.complete&&!img.naturalWidth)fallback();
  });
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

function groupByPattern(list,sortMode='learning'){
  const map=new Map();
  for(const p of list){
    const key=p.pattern||'General';
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(p);
  }
  if(sortMode==='difficulty'){
    for(const arr of map.values()){
      arr.sort((a,b)=>(LEVELS.indexOf(a.level)-LEVELS.indexOf(b.level))||(a.sort_order-b.sort_order));
    }
  }
  return Array.from(map.entries());
}

function drawTopics(){
  const query=filters.query.trim().toLowerCase();
  const matched=problems.filter(p=>(filters.topic==='all'||String(p.category_id)===filters.topic)&&(filters.level==='all'||p.level===filters.level)&&(filters.status==='all'||getProgress(p.id).status===filters.status)&&(!query||[p.title,p.pattern,p.platform,categories.find(c=>c.id===p.category_id)?.name].join(' ').toLowerCase().includes(query)));
  const forced=!!query||filters.topic!=='all'||filters.level!=='all'||filters.status!=='all';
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
      const allPatterns=groupByPattern(all,filters.sort);
      const matchedPatterns=groupByPattern(list,filters.sort);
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

  hydrateLogos();
  document.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.check;
    save(id,{status:getProgress(id).status==='Solved'?'Not started':'Solved'});
  });
  document.querySelectorAll('[data-status]').forEach(s=>s.onchange=()=>save(s.dataset.status,{status:s.value}));
  document.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>save(b.dataset.star,{bookmarked:!getProgress(b.dataset.star).bookmarked}));
}

async function save(id,patch){
  if(pending.has(id))return;
  const user=loadedUser;
  const next={...getProgress(id),...patch};
  pending.add(id);
  if(page==='sheet')drawTopics();
  try{
    const p=await api('progress/'+id,{method:'PUT',body:JSON.stringify(next)});
    if(loadedUser===user){progress.set(id,p);toast('Progress saved.')}
  }catch(e){if(loadedUser===user)toast(e.message)}
  finally{
    if(loadedUser===user){
      pending.delete(id);sidebar();
      if(page==='sheet')drawTopics();
      else if(page==='saved')savedPage();
      else render();
    }
  }
}

/* ---------------- Company Wise Preparation Detail View ---------------- */
function platformLinksHtml(p){
  const list=Array.isArray(p.links)&&p.links.length
    ?p.links
    :[{platform:p.platform,url:p.url,linkType:p.link_type,isPrimary:true}];
  return `<div class="plat-links">${list.map(l=>{
    const [key,domain,abbr]=PLATFORMS[l.platform]||['','',String(l.platform||'').slice(0,2).toUpperCase()];
    const url=safeUrl(l.url);
    const label=l.platform||'Link';
    return `<a class="plat-pill ${l.isPrimary?'primary-link':''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(label)}${l.linkType?` (${l.linkType})`:''}"><img data-domain="${esc(domain)}" data-abbr="${esc(abbr)}" data-fallback-class="abbr" src="/logos/${esc(key)}.svg" alt="${esc(label)}" loading="lazy"><span>${esc(label)}</span></a>`;
  }).join('')}</div>`;
}

function isGuideProblem(p){
  return p.exercise_type==='Guide + tasks'||p.link_type==='Reference guide';
}

function companyRow(slug,p){
  const s=getCompProgress(slug,p.id);
  const url=safeUrl(p.url);
  const isSolved=s.status==='Solved';
  const guide=isGuideProblem(p);
  const statusClass=s.status==='Solved'?'is-solved':s.status==='Attempted'?'is-attempted':'';
  const diffLabel=p.difficulty||LABEL[p.level]||p.level;
  return `<div class="problem is-company" id="${esc(p.id)}"><button class="prob-check ${isSolved?'checked':''}" data-comp-check="${esc(p.id)}" aria-label="Mark ${esc(p.title)} as ${isSolved?'not started':'solved'}" aria-pressed="${isSolved}" ${pending.has(p.id)?'disabled':''}>${isSolved?CHECK_SVG:''}</button><div class="prob-col"><div class="prob-main"><a class="problem-name ${isSolved?'is-solved':''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a>${guide?'<span class="tag-guide">Reference Guide</span>':`<span class="${p.section==='Stretch'?'tag-stretch':'tag-core'}">${esc(p.section)}</span>`}<span class="level ${p.level.toLowerCase()}">${esc(diffLabel)}</span>${p.time_limit_minutes?`<span class="tag-time" title="Estimated solving time">⏱ ${p.time_limit_minutes}m</span>`:''}${p.link_note?`<span class="prob-note-icon" title="${esc(p.link_note)}">ⓘ</span>`:''}</div>${p.learning_objective||guide?`<div class="prob-sub">${p.learning_objective?`<span>${esc(p.learning_objective)}</span>`:''}${guide?'<span>Guide + linked exercises (not a single judge problem)</span>':''}</div>`:''}</div>${platformLinksHtml(p)}<select class="status ${statusClass}" data-comp-status="${esc(p.id)}" aria-label="Status for ${esc(p.title)}" ${pending.has(p.id)?'disabled':''}>${options(['Not started','Attempted','Solved'].map(x=>[x,x]),s.status)}</select><button class="act-btn ${s.revision?'rev-on':''}" data-comp-rev="${esc(p.id)}" title="${s.revision?'Remove revision mark':'Mark for revision'}" aria-label="${s.revision?'Remove revision mark':'Mark for revision'} ${esc(p.title)}" aria-pressed="${s.revision}" ${pending.has(p.id)?'disabled':''}>${REVISION_SVG}</button><button class="act-btn ${s.bookmarked?'saved':''}" data-comp-star="${esc(p.id)}" title="${s.bookmarked?'Remove bookmark':'Bookmark'}" aria-label="${s.bookmarked?'Remove bookmark':'Bookmark'} ${esc(p.title)}" aria-pressed="${s.bookmarked}" ${pending.has(p.id)?'disabled':''}>${s.bookmarked?BOOKMARK_FILLED_SVG:BOOKMARK_SVG}</button></div>`;
}

function companyProgressHtml(data){
  const all=data.problems;
  const core=all.filter(p=>p.section==='Core');
  const stretch=all.filter(p=>p.section==='Stretch');
  const countSolved=arr=>arr.filter(p=>getCompProgress(data.company.slug,p.id).status==='Solved').length;
  const ovS=countSolved(all),coS=countSolved(core),stS=countSolved(stretch);
  const bar=(label,s,tot,sub)=>{
    const pct=tot?Math.round(100*s/tot):0;
    return `<div class="comp-prog-card"><div class="head"><small>${label}</small><strong>${s} / ${tot}</strong></div><div class="meter"><i style="width:${pct}%"></i></div><div class="sub">${pct}% complete · ${sub}</div></div>`;
  };
  return `<div class="comp-progress-grid">${bar(`Overall ${data.company.name}`,ovS,all.length,`${data.company.coding_count} coding · ${data.company.guide_count} guides`)}${bar('Core (Must-do)',coS,core.length,'Priority OA foundation')}${bar('Stretch (Advanced)',stS,stretch.length,'Extended practice & guides')}</div>`;
}

function companyPage(){
  const data=companyCache.get(activeCompanySlug);
  if(!data){navigate('companies',false);return}
  topActions();
  const {company,categories:cats,problems:probs}=data;
  const platforms=[...new Set(probs.flatMap(p=>[p.platform,...(p.links||[]).map(l=>l.platform)].filter(Boolean)))].sort();
  const coreCount=probs.filter(p=>p.section==='Core').length;
  const stretchCount=probs.filter(p=>p.section==='Stretch').length;
  const oaHtml=company.oa_references?.length
    ?`<details class="oa-details"><summary>OA References &amp; Sample Papers (${company.oa_references.length})</summary><div class="oa-list">${company.oa_references.map(r=>`<div class="oa-item"><div><strong>${esc(r.id)} · ${esc(r.title)}</strong><small>${esc(r.paper)} · ${esc(r.skills)} · ${esc(r.note)} (${esc(r.practiceMethod)})</small></div><a class="plat-pill primary-link" href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener noreferrer">Open reference ↗</a></div>`).join('')}</div></details>`
    :'';

  $('content').innerHTML=`<button class="comp-back" id="back-companies">← Back to Company Wise Preparation</button><div class="page-head"><div><div class="eyebrow">COMPANY WISE PREPARATION · ${esc(company.name)}</div><h1>${esc(company.sheet_name)}</h1><p>${esc(company.description)}</p></div></div><div id="comp-prog-host">${companyProgressHtml(data)}</div><div class="sec-tabs" role="tablist" aria-label="Preparation section"><button type="button" class="sec-tab ${compSection==='Core'?'active':''}" data-sec="Core">Core <span class="cnt">${coreCount}</span></button><button type="button" class="sec-tab ${compSection==='Stretch'?'active':''}" data-sec="Stretch">Stretch <span class="cnt">${stretchCount}</span></button><button type="button" class="sec-tab ${compSection==='All'?'active':''}" data-sec="All">All <span class="cnt">${probs.length}</span></button></div><div class="filters"><input id="comp-search" type="search" placeholder="Search questions, subtopics, objectives or platforms…" aria-label="Search company questions" value="${esc(compFilters.query)}"><select id="comp-topic" aria-label="Topic">${options([['all','All topics'],...cats.map(c=>[c.id,c.name])],compFilters.topic)}</select><select id="comp-diff" aria-label="Difficulty">${options([['all','All difficulties'],['Easy','Easy'],['Medium','Medium'],['Hard','Hard']],compFilters.difficulty)}</select><select id="comp-plat" aria-label="Platform">${options([['all','All platforms'],...platforms.map(p=>[p,p])],compFilters.platform)}</select><select id="comp-status" aria-label="Status">${options([['all','All statuses'],['Not started','Not started'],['Attempted','Attempted'],['Solved','Solved'],['bookmarked','Bookmarked'],['revision','Marked for revision']],compFilters.status)}</select><button id="comp-clear">Reset</button></div><div class="result-line" id="comp-result-count"></div><div id="comp-topics"></div>${oaHtml}<p class="note">${esc(company.link_verification||company.level_definition)}</p>`;

  $('back-companies').onclick=()=>navigate('companies');
  document.querySelectorAll('[data-sec]').forEach(b=>b.onclick=()=>{
    compSection=b.dataset.sec;
    compExpanded.clear();compPatterns.clear();
    companyPage();
  });
  const bind=(id,key,ev)=>$(id).addEventListener(ev,e=>{compFilters[key]=e.target.value;drawCompanyTopics()});
  bind('comp-search','query','input');bind('comp-topic','topic','change');
  bind('comp-diff','difficulty','change');bind('comp-plat','platform','change');bind('comp-status','status','change');
  $('comp-clear').onclick=()=>{compFilters={query:'',topic:'all',difficulty:'all',platform:'all',status:'all'};compExpanded.clear();compPatterns.clear();companyPage()};
  drawCompanyTopics();
}

function drawCompanyTopics(){
  const data=companyCache.get(activeCompanySlug);
  if(!data)return;
  const {company,categories:cats,problems:probs}=data;
  const slug=company.slug;
  const q=compFilters.query.trim().toLowerCase();
  const sectionProbs=compSection==='All'?probs:probs.filter(p=>p.section===compSection);

  const matched=sectionProbs.filter(p=>{
    const s=getCompProgress(slug,p.id);
    if(compFilters.topic!=='all'&&String(p.category_id)!==compFilters.topic)return false;
    if(compFilters.difficulty!=='all'&&p.difficulty!==compFilters.difficulty)return false;
    if(compFilters.platform!=='all'){
      const plats=new Set([p.platform,...(p.links||[]).map(l=>l.platform)]);
      if(!plats.has(compFilters.platform))return false;
    }
    if(compFilters.status==='bookmarked'&&!s.bookmarked)return false;
    else if(compFilters.status==='revision'&&!s.revision)return false;
    else if(!['all','bookmarked','revision'].includes(compFilters.status)&&s.status!==compFilters.status)return false;
    if(q){
      const catName=cats.find(c=>c.id===p.category_id)?.name||'';
      const plats=(p.links||[]).map(l=>l.platform).join(' ');
      const hay=[p.title,p.pattern,catName,p.platform,plats,p.learning_objective,p.link_type].join(' ').toLowerCase();
      if(!hay.includes(q))return false;
    }
    return true;
  });

  const forced=!!q||compFilters.topic!=='all'||compFilters.difficulty!=='all'||compFilters.platform!=='all'||compFilters.status!=='all';
  const solvedMatched=matched.filter(p=>getCompProgress(slug,p.id).status==='Solved').length;
  $('comp-result-count').textContent=`${matched.length} questions in ${compSection} · ${solvedMatched} solved`;

  let html='';
  for(const c of cats){
    const list=matched.filter(p=>p.category_id===c.id);
    if(!list.length)continue;
    const allInCat=sectionProbs.filter(p=>p.category_id===c.id);
    const solved=allInCat.filter(p=>getCompProgress(slug,p.id).status==='Solved').length;
    const pct=allInCat.length?(100*solved/allInCat.length):0;
    const open=compExpanded.has(c.id)||(forced&&!compExpanded.has(-c.id));

    let body='';
    if(open){
      const allPats=groupByPattern(allInCat,'learning');
      const matchedPats=groupByPattern(list,'learning');
      const patHtml=matchedPats.map(([patName,patProbs])=>{
        const patKey=`${c.id}::${patName}`;
        const patOpen=compPatterns.has(patKey)||(forced&&!compPatterns.has('-'+patKey));
        const patAll=allPats.find(([n])=>n===patName)?.[1]||patProbs;
        const patSolved=patAll.filter(p=>getCompProgress(slug,p.id).status==='Solved').length;
        const patPct=patAll.length?(100*patSolved/patAll.length):0;
        return `<div class="pattern-group ${patOpen?'is-open':''}"><button class="pattern-toggle" data-comp-pat="${esc(patKey)}" aria-expanded="${patOpen}"><span class="chev">${CHEVRON_SVG}</span><span class="pattern-name">${esc(patName)}</span><span class="prog-wrap"><span class="prog-bar"><i style="width:${patPct}%"></i></span><span class="prog-count">${patSolved} / ${patAll.length}</span></span></button>${patOpen?`<div class="problem-box">${patProbs.map(p=>companyRow(slug,p)).join('')}</div>`:''}</div>`;
      }).join('');
      body=`<div class="topic-body">${c.prerequisites?`<div class="prereq">Prerequisites: ${esc(c.prerequisites)}</div>`:''}<div class="pattern-list">${patHtml}</div></div>`;
    }

    html+=`<section class="topic"><button class="topic-toggle" data-comp-topic="${c.id}" aria-expanded="${open}"><span class="chev">${CHEVRON_SVG}</span><span class="topic-text"><strong>${esc(c.name)}</strong>${list.length!==allInCat.length?`<small>${list.length} matching</small>`:''}</span><span class="prog-wrap"><span class="prog-bar"><i style="width:${pct}%"></i></span><span class="prog-count">${solved} / ${allInCat.length}</span></span></button>${body}</section>`;
  }

  $('comp-topics').innerHTML=html||'<div class="empty">No matching questions in this section. Try resetting filters.</div>';
  bindCompanyTopicEvents(slug);
}

function bindCompanyTopicEvents(slug){
  document.querySelectorAll('[data-comp-topic]').forEach(b=>b.onclick=()=>{
    const id=Number(b.dataset.compTopic);
    if(b.getAttribute('aria-expanded')==='true'){compExpanded.delete(id);compExpanded.add(-id)}
    else{compExpanded.delete(-id);compExpanded.add(id)}
    drawCompanyTopics();
    document.querySelector(`[data-comp-topic="${id}"]`)?.focus({preventScroll:true});
  });

  document.querySelectorAll('[data-comp-pat]').forEach(b=>b.onclick=()=>{
    const key=b.dataset.compPat;
    if(b.getAttribute('aria-expanded')==='true'){compPatterns.delete(key);compPatterns.add('-'+key)}
    else{compPatterns.delete('-'+key);compPatterns.add(key)}
    drawCompanyTopics();
    document.querySelector(`[data-comp-pat="${CSS.escape(key)}"]`)?.focus({preventScroll:true});
  });

  hydrateLogos();
  document.querySelectorAll('[data-comp-check]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.compCheck;
    saveCompanyProgress(slug,id,{status:getCompProgress(slug,id).status==='Solved'?'Not started':'Solved'});
  });
  document.querySelectorAll('[data-comp-status]').forEach(s=>s.onchange=()=>saveCompanyProgress(slug,s.dataset.compStatus,{status:s.value}));
  document.querySelectorAll('[data-comp-rev]').forEach(b=>b.onclick=()=>saveCompanyProgress(slug,b.dataset.compRev,{revision:!getCompProgress(slug,b.dataset.compRev).revision}));
  document.querySelectorAll('[data-comp-star]').forEach(b=>b.onclick=()=>saveCompanyProgress(slug,b.dataset.compStar,{bookmarked:!getCompProgress(slug,b.dataset.compStar).bookmarked}));
}

async function saveCompanyProgress(slug,id,patch){
  if(pending.has(id))return;
  const user=loadedUser;
  const prev=companyCache.get(slug)?.progress.get(id)||defaultCompProgress();
  const next={...prev,...patch};
  pending.add(id);
  if(page==='company')drawCompanyTopics();
  try{
    const saved=await api('company-progress/'+id,{method:'PUT',body:JSON.stringify(next)});
    if(loadedUser===user){
      const cached=companyCache.get(slug);
      if(cached)cached.progress.set(id,saved);
      const idx=companyProgressAll.findIndex(r=>r.problem_id===id);
      if(idx!==-1)companyProgressAll[idx]={...companyProgressAll[idx],...saved};
      else{
        const prob=cached?.problems.find(p=>p.id===id);
        if(prob){
          const catName=cached.categories.find(c=>c.id===prob.category_id)?.name||'';
          companyProgressAll.push({...prob,company_name:cached.company.name,category_name:catName,...saved});
        }
      }
      toast('Progress saved.');
    }
  }catch(e){if(loadedUser===user)toast(e.message)}
  finally{
    if(loadedUser===user){
      pending.delete(id);
      if(page==='company'){
        const host=$('comp-prog-host'),data=companyCache.get(slug);
        if(host&&data)host.innerHTML=companyProgressHtml(data);
        drawCompanyTopics();
      }else if(page==='saved'){
        savedPage();
      }else if(page==='companies'||page==='home'){
        render();
      }
    }
  }
}

/* ---------------- Saved & Revision Page ---------------- */
function savedPage(){
  topActions();
  const masterSaved=problems.filter(p=>getProgress(p.id).bookmarked);
  const compSaved=companyProgressAll.filter(r=>r.bookmarked||r.revision);
  const showMaster=savedTab!=='revision';
  const showComp=savedTab==='all'
    ?compSaved
    :savedTab==='bookmarked'
      ?compSaved.filter(r=>r.bookmarked)
      :compSaved.filter(r=>r.revision);

  const masterHtml=showMaster&&masterSaved.length
    ?`<h2 class="section-title">Master Sheet Bookmarks (${masterSaved.length})</h2><div class="problem-box">${masterSaved.map(row).join('')}</div>`
    :'';

  const compHtml=showComp.length
    ?`<h2 class="section-title">Company Wise Bookmarks &amp; Revision (${showComp.length})</h2><div class="problem-box">${showComp.map(r=>{
      const url=safeUrl(r.url),isSolved=r.status==='Solved';
      const statusClass=r.status==='Solved'?'is-solved':r.status==='Attempted'?'is-attempted':'';
      return `<div class="problem is-company" id="saved-${esc(r.problem_id)}"><button class="prob-check ${isSolved?'checked':''}" data-sv-check="${esc(r.problem_id)}" data-sv-slug="${esc(r.company_slug)}" aria-pressed="${isSolved}" ${pending.has(r.problem_id)?'disabled':''}>${isSolved?CHECK_SVG:''}</button><div class="prob-col"><div class="prob-main"><a class="problem-name ${isSolved?'is-solved':''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a><span class="tag-core">${esc(r.company_name)} · ${esc(r.section)}</span><span class="level ${r.level.toLowerCase()}">${esc(r.difficulty||LABEL[r.level])}</span>${r.time_limit_minutes?`<span class="tag-time">⏱ ${r.time_limit_minutes}m</span>`:''}</div><div class="prob-sub"><span>${esc(r.category_name)} · ${esc(r.pattern)}</span></div></div>${platformLinksHtml(r)}<select class="status ${statusClass}" data-sv-status="${esc(r.problem_id)}" data-sv-slug="${esc(r.company_slug)}" ${pending.has(r.problem_id)?'disabled':''}>${options(['Not started','Attempted','Solved'].map(x=>[x,x]),r.status)}</select><button class="act-btn ${r.revision?'rev-on':''}" data-sv-rev="${esc(r.problem_id)}" data-sv-slug="${esc(r.company_slug)}" title="${r.revision?'Remove revision mark':'Mark for revision'}" ${pending.has(r.problem_id)?'disabled':''}>${REVISION_SVG}</button><button class="act-btn ${r.bookmarked?'saved':''}" data-sv-star="${esc(r.problem_id)}" data-sv-slug="${esc(r.company_slug)}" title="${r.bookmarked?'Remove bookmark':'Bookmark'}" ${pending.has(r.problem_id)?'disabled':''}>${r.bookmarked?BOOKMARK_FILLED_SVG:BOOKMARK_SVG}</button></div>`;
    }).join('')}</div>`
    :'';

  $('content').innerHTML=`<div class="page-head"><div><div class="eyebrow">YOUR REVISION SPACE</div><h1>Saved &amp; Revision</h1><p>Revisit bookmarked questions and company problems marked for revision.</p></div></div><div class="sec-tabs"><button type="button" class="sec-tab ${savedTab==='all'?'active':''}" data-sv-tab="all">All <span class="cnt">${masterSaved.length+compSaved.length}</span></button><button type="button" class="sec-tab ${savedTab==='bookmarked'?'active':''}" data-sv-tab="bookmarked">Bookmarked <span class="cnt">${masterSaved.length+compSaved.filter(r=>r.bookmarked).length}</span></button><button type="button" class="sec-tab ${savedTab==='revision'?'active':''}" data-sv-tab="revision">Revision <span class="cnt">${compSaved.filter(r=>r.revision).length}</span></button></div>${masterHtml}${compHtml}${!masterHtml&&!compHtml?'<div class="empty">No saved or revision-marked problems yet.</div>':''}`;

  document.querySelectorAll('[data-sv-tab]').forEach(b=>b.onclick=()=>{savedTab=b.dataset.svTab;savedPage()});
  hydrateLogos();
  document.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>save(b.dataset.check,{status:getProgress(b.dataset.check).status==='Solved'?'Not started':'Solved'}));
  document.querySelectorAll('[data-status]').forEach(s=>s.onchange=()=>save(s.dataset.status,{status:s.value}));
  document.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>save(b.dataset.star,{bookmarked:!getProgress(b.dataset.star).bookmarked}));

  const findRow=id=>companyProgressAll.find(r=>r.problem_id===id)||{status:'Not started',bookmarked:false,revision:false};
  const updateSavedComp=async(slug,id,patch)=>{
    const cur=findRow(id);
    const next={status:cur.status,bookmarked:cur.bookmarked,revision:cur.revision,...patch};
    await saveCompanyProgress(slug,id,next);
  };
  document.querySelectorAll('[data-sv-check]').forEach(b=>b.onclick=()=>{
    const cur=findRow(b.dataset.svCheck);
    updateSavedComp(b.dataset.svSlug,b.dataset.svCheck,{status:cur.status==='Solved'?'Not started':'Solved'});
  });
  document.querySelectorAll('[data-sv-status]').forEach(s=>s.onchange=()=>updateSavedComp(s.dataset.svSlug,s.dataset.svStatus,{status:s.value}));
  document.querySelectorAll('[data-sv-rev]').forEach(b=>b.onclick=()=>{
    const cur=findRow(b.dataset.svRev);
    updateSavedComp(b.dataset.svSlug,b.dataset.svRev,{revision:!cur.revision});
  });
  document.querySelectorAll('[data-sv-star]').forEach(b=>b.onclick=()=>{
    const cur=findRow(b.dataset.svStar);
    updateSavedComp(b.dataset.svSlug,b.dataset.svStar,{bookmarked:!cur.bookmarked});
  });
}

function render(){
  sidebar();
  if(page==='home')home();
  else if(page==='companies')companiesPage();
  else if(page==='company')companyPage();
  else if(page==='saved')savedPage();
  else sheet();
}

init();
