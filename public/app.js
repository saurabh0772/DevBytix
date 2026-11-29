const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LEVELS=['Foundation','Easy','Intermediate','Advanced','Expert'];
const LABEL={Foundation:'Foundation',Easy:'Easy',Intermediate:'Medium',Advanced:'Hard',Expert:'Expert'};
const PLATFORMS={'LeetCode':['leetcode','leetcode.com','LC'],'GeeksforGeeks':['gfg','geeksforgeeks.org','GFG'],'CSES':['cses','cses.fi','CS'],'AtCoder':['atcoder','atcoder.jp','AC'],'Naukri Code360':['code360','naukri.com','C360'],'Library Checker':['library','judge.yosupo.jp','LC']};
let cfg={googleEnabled:false,resetEnabled:false},cfgLoaded=false,currentUser=null,mode='signin',recovery=false,resetToken=null,loadedUser=null,loadingUser=null,loadGeneration=0,toastTimer;
let categories=[],problems=[],progress=new Map(),pending=new Set(),expanded=new Set(),page='home';
let filters={query:'',topic:'all',level:'all',status:'all',sort:'difficulty'};
const defaultProgress=()=>({status:'Not started',bookmarked:false});
const getProgress=id=>progress.get(id)||defaultProgress();
const safeUrl=u=>{try{const a=new URL(u);return a.protocol==='https:'?a.href:'#'}catch{return '#'}};
function toast(msg){$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',4000)}
function show(which){for(const x of ['loading','auth','workspace'])$(x).hidden=x!==which}
function authMode(m){
  mode=m;const reset=m==='reset',update=m==='update',signup=m==='signup';
  $('auth-title').textContent=reset?'Reset your password':update?'Choose a new password':signup?'Create your account':'Welcome back';
  $('auth-subtitle').textContent=reset?'We will email you a password reset link.':update?'Choose a strong password for your account.':signup?'Start your structured DSA journey.':'Sign in to continue your DSA journey.';
  $('auth-submit').textContent=reset?'Send reset link':update?'Update password':signup?'Create account':'Sign in';
  $('email').closest('label').hidden=update;$('email').required=!update;
  $('password-label').hidden=reset;$('password').required=!reset;
  $('password').autocomplete=signup||update?'new-password':'current-password';
  $('google').hidden=!cfg.googleEnabled||reset||update;
  document.querySelector('.or').hidden=!cfg.googleEnabled||reset||update;
  $('forgot').hidden=!cfg.resetEnabled||m!=='signin';
  $('switch-copy').textContent=signup||reset||update?'Already have an account?':'New here?';
  $('switch').textContent=signup||reset||update?'Sign in':'Create an account';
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
  if(!user){loadGeneration++;loadedUser=null;loadingUser=null;categories=[];problems=[];progress.clear();pending.clear();expanded.clear();show('auth');authMode('signin');return}
  const uid=user.id;
  if(loadedUser===uid){show('workspace');return}
  if(loadingUser===uid)return;
  if(loadedUser&&loadedUser!==uid){progress.clear();pending.clear();expanded.clear();loadedUser=null;}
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
$('switch').onclick=()=>{if(recovery){recovery=false;resetToken=null}authMode(mode==='signin'?'signup':'signin')};
$('forgot').onclick=()=>authMode('reset');
$('google').onclick=()=>{$('google').disabled=true;location.href='/api/auth/google'};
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
function setTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem('dsa-theme',t)}setTheme(localStorage.getItem('dsa-theme')||'light');$('theme').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');$('menu').onclick=()=>document.querySelector('.sidebar').classList.toggle('open');
function navigate(p,hash=true){if(p==='saved'&&page!=='saved'){filters={query:'',topic:'all',level:'all',status:'all',sort:'difficulty'};expanded.clear()}page=p;if(hash&&location.hash!=='#'+p)history.pushState(null,'','#'+p);document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===p));document.querySelector('.sidebar').classList.remove('open');$('breadcrumb').textContent='Workspace / '+({home:'Overview',sheet:'Master sheet',saved:'Saved problems'}[p]);render();window.scrollTo(0,0)}
document.querySelectorAll('[data-page]').forEach(x=>x.onclick=()=>navigate(x.dataset.page));window.addEventListener('popstate',()=>{if(loadedUser)navigate(['sheet','saved'].includes(location.hash.slice(1))?location.hash.slice(1):'home',false)});
function counts(){let solved=0,attempted=0,saved=0;for(const p of problems){const s=getProgress(p.id);if(s.status==='Solved')solved++;if(s.status==='Attempted')attempted++;if(s.bookmarked)saved++}return {solved,attempted,saved,total:problems.length}}
function sidebar(){const c=counts();$('side-count').textContent=`${c.solved} / ${c.total} solved`;$('side-bar').style.width=`${c.total?100*c.solved/c.total:0}%`}
function stats(){const c=counts();return `<div class="stats">${[['Total problems',c.total],['Solved',c.solved],['Attempted',c.attempted],['Completion',Math.round(c.solved/(c.total||1)*100)+'%']].map(([k,v])=>`<div class="stat"><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>`}
function home(){const first=problems.find(p=>getProgress(p.id).status!=='Solved');const top=categories.slice(0,3);$('content').innerHTML=`<div class="page-head"><div class="eyebrow">YOUR PERSONAL ROADMAP</div><h1>Welcome to DSA Compass.</h1><p>Build a solid foundation. Master one pattern at a time.</p></div>${stats()}<h2 class="section-title">Choose your sheet</h2><section class="hero"><div><span class="hero-badge">COMPLETE LEARNING PATH · 566 PROBLEMS</span><h2>DSA Mastery 566</h2><p>From programming foundations to expert-level algorithms. A hand-curated roadmap of 31 topics, with direct practice links and progress that follows you.</p><button class="primary" id="open-sheet">Explore master sheet →</button></div><div class="hero-art" aria-hidden="true">&lt;/&gt;</div></section>${first?`<h2 class="section-title">Pick up where you left off</h2><button class="quick" id="continue"><strong>${esc(first.title)} →</strong><small>${esc(categories.find(c=>c.id===first.category_id)?.name)} · Next unsolved in learning order</small></button>`:''}<h2 class="section-title">Start with the fundamentals</h2><div class="quick-grid">${top.map(c=>`<button class="quick" data-start="${c.id}"><strong>${esc(c.name)} →</strong><small>${c.problem_count} problems</small></button>`).join('')}</div>`;$('open-sheet').onclick=()=>{filters={query:'',topic:'all',level:'all',status:'all',sort:'difficulty'};expanded.clear();navigate('sheet')};if(first)$('continue').onclick=()=>openTopic(first.category_id,first.id);document.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>openTopic(Number(b.dataset.start)))}
function openTopic(id,problem){filters={query:'',topic:String(id),level:'all',status:'all',sort:'learning'};expanded=new Set([id]);navigate('sheet');if(problem)document.getElementById(problem)?.scrollIntoView({block:'center'})}
function options(items,selected){return items.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(selected)?'selected':''}>${esc(l)}</option>`).join('')}
function sheet(){const saved=page==='saved';$('content').innerHTML=`<div class="page-head"><div class="eyebrow">${saved?'YOUR REVISION SPACE':'THE COMPLETE ROADMAP'}</div><h1>${saved?'Saved problems':'DSA Mastery 566'}</h1><p>${saved?'Revisit questions you bookmarked.':'31 topics · 566 curated problems · Beginner to expert'}</p></div>${stats()}<div class="filters"><input id="search" type="search" placeholder="Search questions, patterns or platforms…" aria-label="Search questions" value="${esc(filters.query)}"><select id="topic-filter" aria-label="Topic">${options([['all','All topics'],...categories.map(c=>[c.id,c.name])],filters.topic)}</select><select id="level-filter" aria-label="Difficulty">${options([['all','All levels'],...LEVELS.map(l=>[l,LABEL[l]])],filters.level)}</select><select id="status-filter" aria-label="Status">${options([['all','All statuses'],...['Not started','Attempted','Solved'].map(s=>[s,s])],filters.status)}</select><select id="sort-filter" aria-label="Sort order">${options([['difficulty','Difficulty order'],['learning','Learning order']],filters.sort)}</select><button id="clear">Reset</button></div><div class="result-line" id="result-count"></div><div id="topics"></div><p class="note">Difficulty is a curated learning stage. Medium = Intermediate; Hard = Advanced. Use Learning order to follow the original pattern sequence. Practice variants and reference links are identified on each problem.</p>`;const bind=(id,key,event)=>$(id).addEventListener(event,e=>{filters[key]=e.target.value;drawTopics()});bind('search','query','input');bind('topic-filter','topic','change');bind('level-filter','level','change');bind('status-filter','status','change');bind('sort-filter','sort','change');$('clear').onclick=()=>{filters={query:'',topic:'all',level:'all',status:'all',sort:'difficulty'};expanded.clear();sheet()};drawTopics()}
function logo(p){const [key,domain,abbr]=PLATFORMS[p.platform]||['','',p.platform.slice(0,2)];return `<span class="logo-wrap" title="${esc(p.platform)}">${esc(abbr)}<img data-domain="${esc(domain)}" src="/logos/${esc(key)}.svg" alt="${esc(p.platform)} logo" loading="lazy"></span>`}
function row(p){const s=getProgress(p.id),url=safeUrl(p.url),note=[p.pattern,p.platform,p.link_type!=='Direct problem'?p.link_type:null,p.link_note].filter(Boolean).join(' · ');return `<div class="problem" id="${esc(p.id)}"><span class="order">${String(p.topic_order).padStart(2,'0')}</span>${logo(p)}<div><a class="problem-name" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a><div class="problem-meta">${esc(note)}</div></div><span class="level ${p.level.toLowerCase()}">${LABEL[p.level]}</span><select class="status" data-status="${esc(p.id)}" aria-label="Status for ${esc(p.title)}" ${pending.has(p.id)?'disabled':''}>${options(['Not started','Attempted','Solved'].map(x=>[x,x]),s.status)}</select><button class="star ${s.bookmarked?'saved':''}" data-star="${esc(p.id)}" aria-label="${s.bookmarked?'Remove bookmark':'Bookmark'} ${esc(p.title)}" aria-pressed="${s.bookmarked}" ${pending.has(p.id)?'disabled':''}>${s.bookmarked?'★':'☆'}</button><a class="out" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(p.title)} in new tab">↗</a></div>`}
function drawTopics(){const query=filters.query.trim().toLowerCase();const matched=problems.filter(p=>(page!=='saved'||getProgress(p.id).bookmarked)&&(filters.topic==='all'||String(p.category_id)===filters.topic)&&(filters.level==='all'||p.level===filters.level)&&(filters.status==='all'||getProgress(p.id).status===filters.status)&&(!query||[p.title,p.pattern,p.platform,categories.find(c=>c.id===p.category_id)?.name].join(' ').toLowerCase().includes(query)));const forced=!!query||filters.topic!=='all'||filters.level!=='all'||filters.status!=='all'||page==='saved';$('result-count').textContent=`${matched.length} matching problems · ${new Set(matched.map(p=>p.category_id)).size} topics`;let html='';for(const c of categories){const list=matched.filter(p=>p.category_id===c.id);if(!list.length)continue;const all=problems.filter(p=>p.category_id===c.id),solved=all.filter(p=>getProgress(p.id).status==='Solved').length;const open=expanded.has(c.id)||(forced&&!expanded.has(-c.id));let body='';if(open){body=`<div class="prereq">Prerequisites: ${esc(c.prerequisites)}</div>`;if(filters.sort==='difficulty'){for(const l of LEVELS){const group=list.filter(p=>p.level===l);if(group.length)body+=`<div class="level-heading">${LABEL[l]} · ${group.length}</div>${group.map(row).join('')}`}}else body+=list.map(row).join('');}html+=`<section class="topic"><button class="topic-toggle" data-topic="${c.id}" aria-expanded="${open}"><span class="topic-num">${String(c.id).padStart(2,'0')}</span><span class="topic-text"><strong>${esc(c.name)}</strong><small>${list.length} ${list.length===1?'problem':'problems'}${list.length!==all.length?' matching':''}</small></span><span class="topic-progress">${solved}/${all.length} solved<div class="meter"><i style="width:${solved/all.length*100}%"></i></div></span><span class="chev">${open?'⌃':'⌄'}</span></button>${open?`<div class="topic-body">${body}</div>`:''}</section>`}$('topics').innerHTML=html||'<div class="empty">No matching problems. Try changing your filters.</div>';document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{const id=Number(b.dataset.topic);if(b.getAttribute('aria-expanded')==='true'){expanded.delete(id);expanded.add(-id)}else{expanded.delete(-id);expanded.add(id)}drawTopics();document.querySelector(`[data-topic="${id}"]`)?.focus({preventScroll:true})});document.querySelectorAll('.logo-wrap img').forEach(img=>{const fallback=()=>{if(img.dataset.fallback){img.remove();return}img.dataset.fallback='1';if(img.dataset.domain)img.src=`https://www.google.com/s2/favicons?domain=${encodeURIComponent(img.dataset.domain)}&sz=32`;else img.remove()};img.addEventListener('error',fallback);if(img.complete&&!img.naturalWidth)fallback()});document.querySelectorAll('[data-status]').forEach(s=>s.onchange=()=>save(s.dataset.status,{status:s.value}));document.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>save(b.dataset.star,{bookmarked:!getProgress(b.dataset.star).bookmarked}))}
async function save(id,patch){if(pending.has(id))return;const user=loadedUser;const next={...getProgress(id),...patch};pending.add(id);drawTopics();try{const p=await api('progress/'+id,{method:'PUT',body:JSON.stringify(next)});if(loadedUser===user){progress.set(id,p);toast('Progress saved.')}}catch(e){if(loadedUser===user)toast(e.message)}finally{if(loadedUser===user){pending.delete(id);sidebar();if(page==='sheet'||page==='saved'){const old=document.querySelector('.stats');if(old)old.outerHTML=stats();drawTopics()}else render()}}}
function render(){sidebar();if(page==='home')home();else sheet()}
init();
