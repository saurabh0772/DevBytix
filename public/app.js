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
const FLAME_SVG='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.7 2.3c.2 2.4-.9 4.2-2.3 5.7-1.2 1.3-2.4 2.6-2.4 4.7a4 4 0 0 0 8 0c0-1.6-.8-2.9-1.6-4.1.9.4 2.1 1.4 2.9 2.7.5.9.8 2 .8 3.2A6.5 6.5 0 1 1 5.5 14c0-2.5 1.3-4.6 3.1-6.5 1.6-1.7 3.4-3.2 4.1-5.2Z"/></svg>';

let cfg={googleEnabled:false,resetEnabled:false,otpEmailConfigured:false},cfgLoaded=false,currentUser=null,mode='signin',recovery=false,resetToken=null,forgotIdentifier='',forgotResetToken=null,loadedUser=null,loadingUser=null,loadGeneration=0,toastTimer;
let guestTotalProblems=566,pendingRoute=null;
const isSignedIn=()=>Boolean(loadedUser);
let categories=[],problems=[],progress=new Map(),pending=new Set(),expanded=new Set(),expandedPatterns=new Set();
let companies=[],companyCache=new Map(),companyProgressAll=[],activeCompanySlug=null;
let compSection='Core',compFilters={query:'',topic:'all',difficulty:'all',platform:'all',status:'all'},compExpanded=new Set(),compPatterns=new Set();
let cpPlatforms=[],cpSheetCache=new Map(),cpProgressAll=[],activeCpPlatform=null,activeCpSheetKey=null;
let cpSection='Pupil',cpFilters={query:'',rating:'all',difficulty:'all',mode:'all',status:'all'},cpExpanded=new Set(),cpRevealed=new Set();
let socialData=null,profileTab='overview',friendQuery='',friendResults=[],activeProfileUsername=null,viewedProfile=null,viewedTab='overview',friendSearchTimer;
let leaderboardData=null,leaderboardSort='solved',leaderboardQuery='';
let page='home',savedTab='all',sheetView='table',showAllTopics=false;
let filters={query:'',topic:'all',level:'all',status:'all',sort:'learning'},showControls=true;

const defaultProgress=()=>({status:'Not started',bookmarked:false});
const getProgress=id=>progress.get(id)||defaultProgress();
const defaultCompProgress=()=>({status:'Not started',bookmarked:false,revision:false});
const getCompProgress=(slug,id)=>companyCache.get(slug)?.progress.get(id)||defaultCompProgress();
const getCpProgress=(key,id)=>cpSheetCache.get(key)?.progress.get(id)||defaultCompProgress();
const safeUrl=u=>{try{const a=new URL(u);return a.protocol==='https:'?a.href:'#'}catch{return '#'}};
function toast(msg){$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',4000)}
function show(which){for(const x of ['loading','auth','workspace'])$(x).hidden=x!==which}

function authMode(m){
  mode=m;
  const reset=m==='reset',resetVerify=m==='reset-verify',resetNew=m==='reset-new',update=m==='update',signup=m==='signup';
  const isResetFlow=reset||resetVerify||resetNew||update;
  if(m==='signin'||m==='signup'){forgotIdentifier='';forgotResetToken=null}
  $('auth-tabs').hidden=isResetFlow;
  document.querySelectorAll('[data-auth-tab]').forEach(t=>{
    const active=t.dataset.authTab===(signup?'signup':'signin');
    t.classList.toggle('active',active);
    t.setAttribute('aria-selected',String(active));
  });
  $('auth-title').textContent=reset
    ?'Reset your password'
    :resetVerify
      ?'Verify OTP'
      :resetNew||update
        ?'Create new password'
        :signup
          ?'Create your account'
          :'Welcome back';
  $('auth-subtitle').textContent=reset
    ?'Enter your registered Gmail / email or username to receive a 6-digit OTP.'
    :resetVerify
      ?`Enter the 6-digit OTP sent to the Gmail linked to ${forgotIdentifier}.`
      :resetNew||update
        ?'OTP verified. Choose a strong new password (at least 8 characters).'
        :signup
          ?'Create an account with your username, email, and password.'
          :'Sign in with your username or email to continue.';
  $('auth-submit').textContent=reset
    ?'Send OTP'
    :resetVerify
      ?'Verify OTP'
      :resetNew||update
        ?'Change password'
        :signup
          ?'Create account'
          :'Sign in';
  $('username-label').hidden=!signup;$('username').required=signup;
  $('email-label').hidden=resetVerify||resetNew||update;$('email').required=!(resetVerify||resetNew||update);
  $('email-label-text').textContent=signup?'Email address':reset?'Registered Gmail / email or username':'Username or email';
  $('email').type=signup?'email':'text';
  $('email').autocomplete=signup?'email':'username';
  $('email').placeholder=signup?'you@example.com':reset?'you@gmail.com or username':'username or you@example.com';
  if($('otp-label'))$('otp-label').hidden=!resetVerify;
  if($('otp-code')){$('otp-code').required=resetVerify;if(resetVerify)$('otp-code').value=''}
  $('password-label').hidden=reset||resetVerify;$('password').required=!(reset||resetVerify);
  if($('password-label-text'))$('password-label-text').textContent=(resetNew||update)?'New password':'Password';
  $('password').autocomplete=signup||resetNew||update?'new-password':'current-password';
  if($('confirm-password-label'))$('confirm-password-label').hidden=!(resetNew||update);
  if($('confirm-password')){$('confirm-password').required=resetNew||update;$('confirm-password').value=''}
  $('forgot').hidden=m!=='signin';
  $('auth-switch-row').hidden=!isResetFlow;
  $('switch-copy').textContent=isResetFlow?'Remembered your password?':'New to DevBytix?';
  $('switch').textContent=isResetFlow?'Back to sign in':'Create an account';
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

function parseRoute(){
  let clean=location.pathname.replace(/^\/+|\/+$/g,'');
  if(!clean&&location.hash)clean=location.hash.replace(/^#\/?/,'').replace(/\/+$/,'');
  if(clean==='sheet'||clean==='master-sheet'||clean==='saved'||clean==='companies'||clean==='cp'||clean==='leaderboard'||clean==='profile')return {page:clean,slug:null};
  if(clean==='master-dsa-sheet')return {page:'master-sheet',slug:null};
  const m=clean.match(/^companies\/([a-z0-9-]+)$/);
  if(m)return {page:'company',slug:m[1]};
  const cpSheet=clean.match(/^cp\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
  if(cpSheet)return {page:'cp-sheet',platformSlug:cpSheet[1],sheetSlug:cpSheet[2]};
  const cpPlat=clean.match(/^cp\/([a-z0-9-]+)$/);
  if(cpPlat)return {page:'cp-platform',platformSlug:cpPlat[1]};
  const uProf=clean.match(/^u\/([a-zA-Z0-9_.-]+)$/);
  if(uProf)return {page:'user-profile',username:uProf[1].toLowerCase()};
  return {page:'home',slug:null};
}

function updateAuthNav(){
  const signedIn=isSignedIn();
  if($('guest-auth'))$('guest-auth').hidden=signedIn;
  if($('profile-wrap'))$('profile-wrap').hidden=!signedIn;
}

function openAuthScreen(targetMode='signin',msg=''){
  closeSignInGate();
  show('auth');
  authMode(targetMode);
  if(msg)$('auth-message').textContent=msg;
}

function closeSignInGate(){
  if($('signin-gate'))$('signin-gate').hidden=true;
}

function requireSignIn(message='Please sign in to open questions, view sheets, and track your progress.'){
  if($('gate-desc'))$('gate-desc').textContent=message;
  if($('signin-gate'))$('signin-gate').hidden=false;
}

async function load(user){
  currentUser=user;
  if(recovery){show('auth');authMode('update');return}
  if(!user){
    loadGeneration++;loadedUser=null;loadingUser=null;categories=[];problems=[];progress.clear();
    companies=[];companyCache.clear();companyProgressAll=[];activeCompanySlug=null;
    cpPlatforms=[];cpSheetCache.clear();cpProgressAll=[];activeCpPlatform=null;activeCpSheetKey=null;
    pending.clear();expanded.clear();expandedPatterns.clear();compExpanded.clear();compPatterns.clear();
    cpExpanded.clear();cpRevealed.clear();
    socialData=null;viewedProfile=null;activeProfileUsername=null;friendQuery='';friendResults=[];profileTab='overview';viewedTab='overview';leaderboardData=null;
    const generation=loadGeneration;
    show('loading');$('retry').hidden=true;$('loading-text').textContent='Preparing workspace…';
    try{
      const exp=await api('explore');
      if(generation!==loadGeneration)return;
      categories=exp.categories||[];
      guestTotalProblems=Number(exp.totalProblems||566);
      companies=exp.companies||[];
      cpPlatforms=exp.cpPlatforms||[];
      updateAuthNav();
      show('workspace');
      const route=parseRoute();
      if(route.page==='cp-platform')openCpPlatform(route.platformSlug,false);
      else if(route.page==='companies'||route.page==='cp'||route.page==='leaderboard'||route.page==='home')navigate(route.page,false);
      else{
        pendingRoute=route;
        navigate('home',false);
        requireSignIn('Please sign in or create an account to open questions, view sheets, and save your progress.');
      }
    }catch(e){
      if(generation!==loadGeneration)return;
      $('loading-text').textContent=e.message;$('retry').hidden=false;
    }
    return;
  }
  const uid=user.id;
  if(loadedUser===uid){updateAuthNav();show('workspace');return}
  if(loadingUser===uid)return;
  if(loadedUser&&loadedUser!==uid){
    progress.clear();companyCache.clear();companyProgressAll=[];cpSheetCache.clear();cpProgressAll=[];pending.clear();
    expanded.clear();expandedPatterns.clear();compExpanded.clear();compPatterns.clear();
    cpExpanded.clear();cpRevealed.clear();loadedUser=null;
    socialData=null;viewedProfile=null;activeProfileUsername=null;friendQuery='';friendResults=[];profileTab='overview';viewedTab='overview';leaderboardData=null;
  }
  loadingUser=uid;const generation=++loadGeneration;
  show('loading');$('retry').hidden=true;$('loading-text').textContent='Loading your workspace…';
  try{
    const [cat,pr,compData,compPr,cpData,cpPr]=await Promise.all([
      api('catalog'),api('progress'),api('companies'),api('company-progress'),api('cp'),api('cp-progress')
    ]);
    if(generation!==loadGeneration)return;
    categories=cat.categories;problems=cat.problems;
    progress=new Map(pr.map(p=>[p.problem_id,p]));
    companies=compData.companies||[];
    companyProgressAll=compPr||[];
    cpPlatforms=cpData.platforms||[];
    cpProgressAll=cpPr||[];
    loadedUser=uid;
    updateAuthNav();
    const displayName=user.username?`@${user.username}`:(user.email||'Learner');
    $('profile-email').textContent=displayName;$('avatar').textContent=(user.username||user.email||'U')[0].toUpperCase();
    $('pm-name').textContent=displayName;$('pm-email').textContent=user.email||'';
    show('workspace');
    const route=pendingRoute||parseRoute();
    pendingRoute=null;
    if(route.page==='company')await openCompany(route.slug,Boolean(pendingRoute));
    else if(route.page==='cp-platform')openCpPlatform(route.platformSlug,false);
    else if(route.page==='cp-sheet')await openCpSheet(route.platformSlug,route.sheetSlug,false);
    else if(route.page==='user-profile')await openUserProfile(route.username,false);
    else navigate(route.page,true);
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
    if(urlReset||authError)history.replaceState(null,'',location.pathname);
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
$('forgot').onclick=()=>{
  const prefill=$('email').value.trim();
  authMode('reset');
  if(prefill)$('email').value=prefill;
};
if($('resend-otp'))$('resend-otp').onclick=async()=>{
  if(!forgotIdentifier){authMode('reset');return}
  const btn=$('resend-otp');
  btn.disabled=true;$('auth-message').textContent='';
  try{
    await api('auth/forgot/send-otp',{method:'POST',body:JSON.stringify({identifier:forgotIdentifier})});
    $('auth-message').textContent='A new 6-digit OTP has been sent to your registered Gmail.';
    toast('OTP resent.');
  }catch(e){$('auth-message').textContent=e.message}finally{btn.disabled=false}
};
$('toggle-pass').onclick=()=>{
  const inp=$('password');
  const showPass=inp.type==='password';
  inp.type=showPass?'text':'password';
  $('toggle-pass').setAttribute('aria-label',showPass?'Hide password':'Show password');
  $('toggle-pass').title=showPass?'Hide password':'Show password';
};
$('auth-form').onsubmit=async e=>{
  e.preventDefault();
  const username=$('username').value.trim(),identifier=$('email').value.trim(),password=$('password').value,button=$('auth-submit');
  const confirmPassword=$('confirm-password')?$('confirm-password').value:'';
  const otpCode=$('otp-code')?$('otp-code').value.trim():'';
  button.disabled=true;$('auth-message').textContent='';
  try{
    if(mode==='signup'){
      const r=await api('auth/signup',{method:'POST',body:JSON.stringify({username,email:identifier,password})});
      await load(r.user);
    }else if(mode==='reset'){
      await api('auth/forgot/send-otp',{method:'POST',body:JSON.stringify({identifier})});
      forgotIdentifier=identifier;
      authMode('reset-verify');
      $('auth-message').textContent='OTP sent! Check your Gmail inbox (and spam folder) and enter the 6-digit code.';
      if($('otp-code'))$('otp-code').focus();
    }else if(mode==='reset-verify'){
      const r=await api('auth/forgot/verify-otp',{method:'POST',body:JSON.stringify({identifier:forgotIdentifier,otp:otpCode})});
      forgotResetToken=r.resetToken;
      authMode('reset-new');
      $('password').focus();
    }else if(mode==='reset-new'){
      if(password!==confirmPassword)throw Error('New passwords do not match.');
      const r=await api('auth/forgot/reset-password',{method:'POST',body:JSON.stringify({resetToken:forgotResetToken,password})});
      forgotIdentifier='';forgotResetToken=null;loadedUser=null;
      await load(r.user);toast('Password changed successfully.');
    }else if(mode==='update'){
      if(confirmPassword&&password!==confirmPassword)throw Error('New passwords do not match.');
      const r=await api('auth/update-password',{method:'POST',body:JSON.stringify({token:resetToken,password})});
      recovery=false;resetToken=null;loadedUser=null;
      await load(r.user);toast('Password updated.');
    }else{
      const r=await api('auth/signin',{method:'POST',body:JSON.stringify({identifier,password})});
      await load(r.user);
    }
    $('password').value='';
    if($('confirm-password'))$('confirm-password').value='';
  }catch(e){$('auth-message').textContent=e.message}finally{button.disabled=false}
};
async function doSignout(){
  closeProfileMenu();
  try{await api('auth/signout',{method:'POST'});history.replaceState(null,'','/');await load(null)}catch(e){toast(e.message)}
}
function closeProfileMenu(){
  const menu=$('profile-menu'),btn=$('profile-btn');
  if(menu)menu.hidden=true;
  if(btn)btn.setAttribute('aria-expanded','false');
}
if($('signout'))$('signout').onclick=doSignout;
$('menu-signout').onclick=doSignout;
if($('nav-progress-pill'))$('nav-progress-pill').onclick=()=>navigate('profile');
$('menu-profile').onclick=()=>{closeProfileMenu();navigate('profile')};
$('menu-saved').onclick=()=>{closeProfileMenu();navigate('saved')};
if($('nav-signin'))$('nav-signin').onclick=()=>openAuthScreen('signin');
if($('nav-signup'))$('nav-signup').onclick=()=>openAuthScreen('signup');
if($('auth-explore'))$('auth-explore').onclick=()=>{
  if(isSignedIn())show('workspace');
  else{show('workspace');navigate('home',false)}
};
if($('gate-signin'))$('gate-signin').onclick=()=>openAuthScreen('signin','Please sign in to open questions and sheets.');
if($('gate-signup'))$('gate-signup').onclick=()=>openAuthScreen('signup');
if($('gate-close'))$('gate-close').onclick=closeSignInGate;
if($('signin-gate'))$('signin-gate').onclick=e=>{if(e.target===$('signin-gate'))closeSignInGate()};
$('profile-btn').onclick=e=>{
  e.stopPropagation();
  const open=$('profile-menu').hidden;
  $('profile-menu').hidden=!open;
  $('profile-btn').setAttribute('aria-expanded',String(open));
};
document.addEventListener('click',e=>{
  if(!$('profile-menu').hidden&&!e.target.closest('.profile-wrap'))closeProfileMenu();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeProfileMenu();closeSignInGate()}
});

function setTheme(t){
  document.documentElement.dataset.theme=t;
  localStorage.setItem('dsa-theme',t);
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=t==='dark'?'#1a1a1a':'#f7f8fa';
}
setTheme(localStorage.getItem('dsa-theme')||'dark');
$('theme').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
$('menu').onclick=()=>$('lc-links').classList.toggle('open');

function hasActiveFilter(){
  return !!(filters.query.trim()||filters.topic!=='all'||filters.level!=='all'||filters.status!=='all');
}

function navigate(p,push=true){
  if(!isSignedIn()&&['sheet','master-sheet','saved','profile','user-profile'].includes(p)){
    pendingRoute={page:p,username:activeProfileUsername};
    requireSignIn(p==='saved'||p==='profile'||p==='user-profile'
      ?'Please sign in to view profiles, saved questions, and progress.'
      :'Please sign in to open questions and sheets.');
    return;
  }
  if(p==='saved'&&page!=='saved'){filters={query:'',topic:'all',level:'all',status:'all',sort:'learning'};expanded.clear();expandedPatterns.clear()}
  if(p==='sheet')sheetView='table';
  else if(p==='master-sheet')sheetView='topics';
  page=p;
  if(p!=='company')activeCompanySlug=null;
  if(p!=='cp-platform'&&p!=='cp-sheet')activeCpPlatform=null;
  if(p!=='cp-sheet')activeCpSheetKey=null;
  if(p!=='user-profile')activeProfileUsername=null;
  let targetPath=p==='home'?'/':`/${p}`;
  if(p==='company'&&activeCompanySlug)targetPath=`/companies/${activeCompanySlug}`;
  else if(p==='cp-platform'&&activeCpPlatform)targetPath=`/cp/${activeCpPlatform}`;
  else if(p==='cp-sheet'&&activeCpSheetKey)targetPath=`/cp/${activeCpSheetKey}`;
  else if(p==='user-profile'&&activeProfileUsername)targetPath=`/u/${activeProfileUsername}`;
  if(push){
    if(location.pathname!==targetPath||location.hash)history.pushState(null,'',targetPath);
  }else if(location.hash||location.pathname==='/home'){
    history.replaceState(null,'',targetPath);
  }
  const navKey=p==='company'?'companies':(p==='cp-platform'||p==='cp-sheet')?'cp':p;
  closeProfileMenu();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===navKey));
  $('lc-links').classList.remove('open');
  const compName=activeCompanySlug?(companyCache.get(activeCompanySlug)?.company?.name||companies.find(c=>c.slug===activeCompanySlug)?.name||activeCompanySlug):'';
  const cpPlatObj=activeCpPlatform?cpPlatforms.find(pl=>pl.slug===activeCpPlatform):null;
  const cpPlatName=cpPlatObj?.name||activeCpPlatform||'';
  const cpSheetObj=activeCpSheetKey?(cpSheetCache.get(activeCpSheetKey)?.sheet||cpPlatObj?.sheets?.find(s=>`${s.platform_slug}/${s.slug}`===activeCpSheetKey)):null;
  const cpSheetName=cpSheetObj?.name||'';
  $('breadcrumb').textContent=p==='company'
    ?`Workspace / Company Wise Preparation / ${compName}`
    :p==='cp-platform'
      ?`Workspace / Competitive Programming / ${cpPlatName}`
      :p==='cp-sheet'
        ?`Workspace / Competitive Programming / ${cpPlatName} / ${cpSheetName}`
        :p==='user-profile'
          ?`Workspace / Profile / @${activeProfileUsername}`
          :'Workspace / '+({home:'Explore',sheet:'Problems', 'master-sheet':'Master DSA Sheet',companies:'Company Wise',saved:'Saved & Revision',cp:'Competitive Programming',leaderboard:'Leaderboard',profile:'Profile'}[p]);
  render();
  window.scrollTo(0,0);
}

async function openCompany(slug,push=true){
  if(!isSignedIn()){
    pendingRoute={page:'company',slug};
    requireSignIn('Please sign in to open the company sheet and practice questions.');
    return;
  }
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

function openCpPlatform(platformSlug,push=true){
  const plat=cpPlatforms.find(p=>p.slug===platformSlug);
  if(!plat){
    toast('Platform not found.');
    navigate('cp',push);
    return;
  }
  activeCpPlatform=platformSlug;
  navigate('cp-platform',push);
}

async function openCpSheet(platformSlug,sheetSlug,push=true){
  if(!isSignedIn()){
    pendingRoute={page:'cp-sheet',platformSlug,sheetSlug};
    requireSignIn('Please sign in to open the Codeforces sheet and solve questions.');
    return;
  }
  const key=`${platformSlug}/${sheetSlug}`;
  if(!cpSheetCache.has(key)){
    try{
      const d=await api(`cp/${platformSlug}/${sheetSlug}`);
      cpSheetCache.set(key,{
        platform:d.platform,
        sheet:d.sheet,
        sections:d.sections||[],
        categories:d.categories||[],
        problems:d.problems||[],
        progress:new Map((d.progress||[]).map(p=>[p.problem_id,p]))
      });
    }catch(e){
      toast(e.message);
      if(cpPlatforms.some(p=>p.slug===platformSlug))openCpPlatform(platformSlug,push);
      else navigate('cp',push);
      return;
    }
  }
  activeCpPlatform=platformSlug;
  activeCpSheetKey=key;
  const cached=cpSheetCache.get(key);
  cpSection=cached?.sections?.[0]?.name||'Pupil';
  cpFilters={query:'',rating:'all',difficulty:'all',mode:'all',status:'all'};
  cpExpanded.clear();
  navigate('cp-sheet',push);
}

document.querySelectorAll('[data-page]').forEach(x=>x.onclick=()=>navigate(x.dataset.page));
document.querySelector('.lc-nav .brand')?.addEventListener('click',e=>{e.preventDefault();navigate('home')});
window.addEventListener('popstate',async()=>{
  const r=parseRoute();
  if(r.page==='company')await openCompany(r.slug,false);
  else if(r.page==='cp-platform')openCpPlatform(r.platformSlug,false);
  else if(r.page==='cp-sheet')await openCpSheet(r.platformSlug,r.sheetSlug,false);
  else if(r.page==='user-profile')await openUserProfile(r.username,false);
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
  if($('side-count'))$('side-count').textContent=`${c.solved} / ${c.total}`;
}

function stats(){
  const c=counts();
  return `<div class="stats">${[['Total problems',c.total],['Solved',c.solved],['Attempted',c.attempted],['Completion',Math.round(c.solved/(c.total||1)*100)+'%']].map(([k,v])=>`<div class="stat"><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>`;
}

function topActions(){
  const host=$('top-actions');
  if(page==='home'||page==='companies'||page==='saved'||page==='cp'||page==='cp-platform'||page==='profile'||page==='user-profile'||page==='sheet'||page==='master-sheet'){host.innerHTML='';return}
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
  if(page==='cp-sheet'){
    host.innerHTML=`<button class="icon-btn" id="act-expand-cp" title="Expand or collapse all rating bands" aria-label="Expand or collapse all rating bands">${EXPAND_SVG}</button>`;
    $('act-expand-cp').onclick=()=>{
      const data=cpSheetCache.get(activeCpSheetKey);if(!data)return;
      const anyOpen=data.categories.some(c=>cpExpanded.has(c.id));
      cpExpanded.clear();
      if(!anyOpen)for(const c of data.categories)cpExpanded.add(c.id);
      drawCpTopics();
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
  const signedIn=isSignedIn();
  const c=counts();
  const dsaTotal=c.total||guestTotalProblems;
  const attemptedProb=signedIn?problems.find(p=>getProgress(p.id).status==='Attempted'):null;
  const nextProb=signedIn?(attemptedProb||problems.find(p=>getProgress(p.id).status!=='Solved')):null;
  const nextCat=nextProb?categories.find(x=>x.id===nextProb.category_id)?.name:'';
  const nextIsAttempted=nextProb&&getProgress(nextProb.id).status==='Attempted';
  const firstComp=companies[0];
  const firstCpPlat=cpPlatforms[0];
  const firstCpSheet=firstCpPlat?.sheets?.[0];
  const visibleCats=showAllTopics?categories:categories.slice(0,12);

  $('content').innerHTML=`
    <div class="lc-explore-layout">
      <div class="lc-main-col">
        <div class="dash-search-wrap">
          <div class="dash-search-box">
            ${SEARCH_SVG}
            <input id="dash-search" type="search" placeholder="${signedIn?'Search questions, topics, or patterns across DSA Master Sheet…':'Search questions, topics, or patterns (sign in to open questions)…'}" aria-label="Search DSA questions">
            <button type="button" class="dash-search-clear" id="dash-search-clear" hidden>Clear</button>
          </div>
          <div class="dash-search-results" id="dash-search-results" hidden></div>
        </div>

        <div>
          <div class="sheet-bar">
            <h2 class="section-title" style="margin:0">Study Plans</h2>
            <button class="btn-pick" id="home-random">${SHUFFLE_SVG} Pick One</button>
          </div>
          <div class="lc-plans-grid">
            <button type="button" class="lc-plan-card" id="open-sheet">
              <div class="lc-plan-top">
                <div class="lc-plan-icon dsa">566</div>
                <div>
                  <div class="lc-plan-title">DSA Master Sheet</div>
                  <div class="lc-plan-sub">31 topics · 5 skill levels</div>
                </div>
              </div>
              <div class="meter"><i style="width:${signedIn&&dsaTotal?Math.round(100*c.solved/dsaTotal):0}%"></i></div>
              <div class="lc-plan-foot"><span>${signedIn?`${c.solved} / ${dsaTotal} solved`:`${dsaTotal} problems`}</span><span>${signedIn?'Explore →':'Sign in →'}</span></div>
            </button>

            ${firstComp?`
              <button type="button" class="lc-plan-card" data-open-company="${esc(firstComp.slug)}">
                <div class="lc-plan-top">
                  <div class="lc-plan-icon comp">OA</div>
                  <div>
                    <div class="lc-plan-title">${esc(firstComp.name)} SP / DSE</div>
                    <div class="lc-plan-sub">Core ${firstComp.core_count} · Stretch ${firstComp.stretch_count}</div>
                  </div>
                </div>
                <div class="meter"><i style="width:${signedIn&&firstComp.total_count?Math.round(100*liveCompanyStats(firstComp).solved/firstComp.total_count):0}%"></i></div>
                <div class="lc-plan-foot"><span>${signedIn?`${liveCompanyStats(firstComp).solved} / ${firstComp.total_count} solved`:`${firstComp.total_count} questions`}</span><span>${signedIn?'Explore →':'Sign in →'}</span></div>
              </button>`:''}

            ${firstCpPlat&&firstCpSheet?`
              <button type="button" class="lc-plan-card" id="home-open-cf">
                <div class="lc-plan-top">
                  <div class="lc-plan-icon cf">CF</div>
                  <div>
                    <div class="lc-plan-title">${esc(firstCpSheet.name)}</div>
                    <div class="lc-plan-sub">1000–1800 Rated · ${firstCpSheet.reserve_count} reserve</div>
                  </div>
                </div>
                <div class="meter"><i style="width:${signedIn&&firstCpSheet.total_count?Math.round(100*liveCpSheetStats(firstCpSheet).solved/firstCpSheet.total_count):0}%"></i></div>
                <div class="lc-plan-foot"><span>${signedIn?`${liveCpSheetStats(firstCpSheet).solved} / ${firstCpSheet.total_count} solved`:`${firstCpSheet.total_count} + ${firstCpSheet.reserve_count} problems`}</span><span>${signedIn?'Explore →':'Sign in →'}</span></div>
              </button>`:''}
          </div>
        </div>

        <div>
          <div class="sheet-bar">
            <h2 class="section-title" style="margin:0">Topics (${categories.length})</h2>
            <button class="text-button" id="home-toggle-topics" style="font-size:12.5px">${showAllTopics?'Show less':`Show all ${categories.length} topics`}</button>
          </div>
          <div class="lc-topic-strip">
            ${visibleCats.map(cat=>{
              const arr=signedIn?problems.filter(p=>p.category_id===cat.id):[];
              const solved=arr.filter(p=>getProgress(p.id).status==='Solved').length;
              const done=arr.length>0&&solved===arr.length;
              return `<button type="button" class="lc-topic-pill ${done?'done':''}" data-start="${cat.id}">${esc(cat.name)} <span>${cat.problem_count}</span></button>`;
            }).join('')}
          </div>
        </div>

        ${nextProb?`
          <div class="lc-cal-card">
            <div class="lc-cal-head">
              <strong>${nextIsAttempted?'Resume Attempted Problem':'Recommended Next Problem'}</strong>
              <span class="level ${nextProb.level.toLowerCase()}">${esc(LABEL[nextProb.level])}</span>
            </div>
            <div class="lc-potd-title">${nextProb.sort_order}. ${esc(nextProb.title)}</div>
            <div class="lc-potd-meta"><span>${esc(nextCat)}</span><span>·</span><span>${esc(nextProb.pattern)}</span><span>·</span><span>${esc(nextProb.platform)}</span></div>
            <div class="lc-potd-btns">
              <button type="button" class="primary" id="continue">Solve in Sheet →</button>
              <a class="btn-secondary" href="${esc(safeUrl(nextProb.url))}" target="_blank" rel="noopener noreferrer">Open on ${esc(nextProb.platform)} ↗</a>
            </div>
          </div>`:`
          <div class="lc-cal-card">
            <div class="lc-cal-head">
              <strong>What DevBytix Provides</strong>
              <span class="comp-badge">FREE ROADMAP</span>
            </div>
            <div class="lc-potd-title">Structured DSA, Company OAs &amp; Codeforces Ladders</div>
            <div class="lc-potd-meta"><span>566 DSA Problems</span><span>·</span><span>179 Infosys OA Questions</span><span>·</span><span>361 Codeforces Problems</span></div>
            <div class="lc-potd-btns">
              <button type="button" class="primary" id="guest-cta-signin">Sign in to Start Practicing →</button>
              <button type="button" class="btn-secondary" id="guest-cta-signup">Create Free Account</button>
            </div>
          </div>`}
      </div>

      <aside class="lc-side-col">
        <section class="lc-cal-card">
          <div class="lc-cal-head">
            <strong>Quick Access</strong>
            <button class="text-button" id="home-profile" style="font-size:12px">${signedIn?'Profile →':'Sign in →'}</button>
          </div>
          <div class="lc-prof-stats" style="border-top:0;padding-top:0">
            <div class="lc-prof-stat-row"><span>DSA Master Sheet</span><strong>${signedIn?`${c.solved} / ${dsaTotal}`:`${dsaTotal} problems`}</strong></div>
            ${firstComp?`<div class="lc-prof-stat-row"><span>${esc(firstComp.name)} OA</span><strong>${signedIn?`${liveCompanyStats(firstComp).solved} / ${firstComp.total_count}`:`${firstComp.total_count} questions`}</strong></div>`:''}
            ${firstCpSheet?`<div class="lc-prof-stat-row"><span>Codeforces Ladder</span><strong>${signedIn?`${liveCpSheetStats(firstCpSheet).solved} / ${firstCpSheet.total_count}`:`${firstCpSheet.total_count} + ${firstCpSheet.reserve_count}`}</strong></div>`:''}
          </div>
          <button type="button" class="btn-secondary" id="home-saved" style="width:100%;justify-content:center">${signedIn?'Open Saved & Revision':'Sign in to Track Progress'}</button>
        </section>
      </aside>
    </div>
  `;

  const resetAndGoSheet=(level='all')=>{
    filters={query:'',topic:'all',level,status:'all',sort:'learning'};
    expanded.clear();expandedPatterns.clear();
    navigate('master-sheet');
  };
  $('home-random').onclick=()=>{
    if(!signedIn){requireSignIn('Please sign in to pick and solve problems.');return}
    const pool=problems.filter(p=>getProgress(p.id).status!=='Solved');
    const src=pool.length?pool:problems;
    if(!src.length)return;
    const pick=src[Math.floor(Math.random()*src.length)];
    openTopic(pick.category_id,pick.id,pick.pattern);
  };
  $('home-profile').onclick=()=>navigate('profile');
  $('home-saved').onclick=()=>navigate('saved');
  $('open-sheet').onclick=()=>resetAndGoSheet('all');
  $('home-toggle-topics').onclick=()=>{showAllTopics=!showAllTopics;home()};
  bindCompanyCards();
  if($('home-open-cf')&&firstCpPlat&&firstCpSheet){
    $('home-open-cf').onclick=()=>openCpSheet(firstCpPlat.slug,firstCpSheet.slug);
  }
  if($('guest-cta-signin'))$('guest-cta-signin').onclick=()=>openAuthScreen('signin');
  if($('guest-cta-signup'))$('guest-cta-signup').onclick=()=>openAuthScreen('signup');
  if(nextProb&&$('continue'))$('continue').onclick=()=>openTopic(nextProb.category_id,nextProb.id,nextProb.pattern);
  document.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>{
    const id=Number(b.dataset.start);
    if(!signedIn){
      pendingRoute={page:'master-sheet'};
      requireSignIn('Please sign in to open questions in this topic.');
      return;
    }
    filters={query:'',topic:String(id),level:'all',status:'all',sort:'learning'};
    expanded=new Set([id]);
    expandedPatterns.clear();
    navigate('master-sheet');
  });

  bindQuickSearch();
}

function bindQuickSearch(){
  const searchInp=$('dash-search'),resBox=$('dash-search-results'),clearBtn=$('dash-search-clear');
  if(!searchInp)return;
  const runDashSearch=()=>{
    const q=searchInp.value.trim().toLowerCase();
    clearBtn.hidden=!q;
    if(!q){resBox.hidden=true;resBox.innerHTML='';return}
    if(!isSignedIn()){
      resBox.hidden=false;
      resBox.innerHTML='<button type="button" class="dash-search-item" id="guest-search-signin"><div><strong>Please sign in</strong><small>Sign in or create an account to search and open questions.</small></div><span class="comp-badge">Sign in →</span></button>';
      $('guest-search-signin').onclick=()=>requireSignIn('Please sign in to search and open questions.');
      return;
    }
    const matches=problems.filter(p=>{
      const catName=categories.find(x=>x.id===p.category_id)?.name||'';
      return [p.title,p.pattern,catName,p.platform].join(' ').toLowerCase().includes(q);
    }).slice(0,8);
    resBox.hidden=false;
    if(!matches.length){
      resBox.innerHTML='<div class="dash-search-item"><span>No matching questions found in DSA Master Sheet.</span></div>';
      return;
    }
    resBox.innerHTML=matches.map(p=>{
      const catName=categories.find(x=>x.id===p.category_id)?.name||'';
      const st=getProgress(p.id).status;
      return `<button type="button" class="dash-search-item" data-jump-prob="${esc(p.id)}"><div><strong>${esc(p.title)}</strong><small>${esc(catName)} · ${esc(p.pattern)}</small></div><div class="dash-search-meta"><span class="level ${p.level.toLowerCase()}">${esc(LABEL[p.level])}</span><span class="meta-chip">${esc(st)}</span></div></button>`;
    }).join('');
    resBox.querySelectorAll('[data-jump-prob]').forEach(b=>b.onclick=()=>{
      const p=problems.find(x=>x.id===b.dataset.jumpProb);
      if(p)openTopic(p.category_id,p.id,p.pattern);
    });
  };
  searchInp.addEventListener('input',runDashSearch);
  clearBtn.onclick=()=>{searchInp.value='';runDashSearch();searchInp.focus()};
}

function utcDayKey(d=new Date()){
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
}

function shiftUtcDayKey(key,deltaDays){
  const [y,m,d]=key.split('-').map(Number);
  return utcDayKey(new Date(Date.UTC(y,m-1,d+deltaDays)));
}

function computeStreakFromHeatmap(heatmapObj={}){
  const keys=Object.entries(heatmapObj).filter(([k,v])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number(v)>0).map(([k])=>k).sort();
  let maxStreak=0,run=0,prev=null;
  for(const k of keys){
    if(prev&&k===shiftUtcDayKey(prev,1))run++;
    else run=1;
    if(run>maxStreak)maxStreak=run;
    prev=k;
  }
  const todayKey=utcDayKey(new Date());
  const yestKey=shiftUtcDayKey(todayKey,-1);
  const solvedToday=Number(heatmapObj[todayKey]||0);
  let currentStreak=0;
  let cur=solvedToday>0?todayKey:(Number(heatmapObj[yestKey]||0)>0?yestKey:null);
  while(cur&&Number(heatmapObj[cur]||0)>0){currentStreak++;cur=shiftUtcDayKey(cur,-1)}
  return {
    currentStreak,
    maxStreak,
    activeDays:keys.length,
    solvedToday,
    lastActiveDay:keys.length?keys[keys.length-1]:null,
    streakStatus:solvedToday>0?'active_today':(currentStreak>0?'at_risk':'inactive')
  };
}

function streakSectionHtml(heatmapObj={},streakObj=null,isOwn=true,username=''){
  const st=streakObj||computeStreakFromHeatmap(heatmapObj);
  const todayKey=utcDayKey(new Date());
  const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const weekDays=[];
  for(let offset=6;offset>=0;offset--){
    const key=shiftUtcDayKey(todayKey,-offset);
    const [y,m,d]=key.split('-').map(Number);
    const dt=new Date(Date.UTC(y,m-1,d));
    const cnt=Number(heatmapObj[key]||0);
    weekDays.push({
      key,
      label:DOW[dt.getUTCDay()],
      dayNum:d,
      cnt,
      active:cnt>0,
      isToday:offset===0
    });
  }
  const badge=st.streakStatus==='active_today'
    ?`<span class="lc-streak-badge active">Active today</span>`
    :st.streakStatus==='at_risk'
      ?`<span class="lc-streak-badge risk">${isOwn?'Solve 1 today to keep streak':'Active yesterday'}</span>`
      :`<span class="lc-streak-badge">${isOwn?'Solve 1 today to start':'No active streak'}</span>`;
  const plural=n=>n===1?'day':'days';
  return `
    <section class="lc-streak-card">
      <div class="lc-streak-head">
        <div class="lc-streak-title">
          <span class="lc-flame-icon ${st.currentStreak>0?'lit':''}">${FLAME_SVG}</span>
          <div>
            <h2>${isOwn?'Coding Streak':`@${esc(username)}'s Streak`}</h2>
            <p>${st.currentStreak>0?`${st.currentStreak}-${plural(st.currentStreak)} consecutive solving streak`:'Solve at least 1 problem daily to build a streak'}</p>
          </div>
        </div>
        ${badge}
      </div>
      <div class="lc-streak-metrics">
        <div class="lc-streak-stat accent"><small>Current Streak</small><strong>${st.currentStreak} <span>${plural(st.currentStreak)}</span></strong></div>
        <div class="lc-streak-stat"><small>Max Streak</small><strong>${st.maxStreak} <span>${plural(st.maxStreak)}</span></strong></div>
        <div class="lc-streak-stat"><small>Total Active Days</small><strong>${st.activeDays} <span>${plural(st.activeDays)}</span></strong></div>
        <div class="lc-streak-stat"><small>Solved Today</small><strong>${st.solvedToday} <span>${st.solvedToday===1?'problem':'problems'}</span></strong></div>
      </div>
      <div class="lc-streak-week" aria-label="Last 7 days activity">
        ${weekDays.map(w=>`
          <div class="lc-streak-day ${w.active?'active':''} ${w.isToday?'today':''}" title="${esc(`${w.cnt} solved on ${w.key}`)}">
            <span class="dow">${w.label}</span>
            <span class="dot">${w.active?CHECK_SVG:w.dayNum}</span>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

function heatmapHtml(heatmapObj={},streakObj=null){
  const now=new Date();
  const end=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));
  const start=new Date(end);
  start.setUTCDate(start.getUTCDate()-364);
  const padStart=start.getUTCDay();
  const gridStart=new Date(start);
  gridStart.setUTCDate(gridStart.getUTCDate()-padStart);

  let totalYear=0;
  for(let i=0;i<365;i++){
    const d=new Date(start);
    d.setUTCDate(start.getUTCDate()+i);
    totalYear+=Number(heatmapObj[utcDayKey(d)]||0);
  }
  const st=streakObj||computeStreakFromHeatmap(heatmapObj);

  const cells=[];
  const monthLabels=[];
  let lastMonth=-1;
  const totalDays=Math.round((end-gridStart)/86400000)+1;
  const totalWeeks=Math.ceil(totalDays/7);
  const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  for(let w=0;w<totalWeeks;w++){
    const weekStart=new Date(gridStart);
    weekStart.setUTCDate(gridStart.getUTCDate()+w*7);
    const m=weekStart.getUTCMonth();
    const label=weekStart>=start&&m!==lastMonth?MONTHS[m]:'';
    if(label)lastMonth=m;
    monthLabels.push(`<span>${label}</span>`);
    for(let r=0;r<7;r++){
      const d=new Date(gridStart);
      d.setUTCDate(gridStart.getUTCDate()+w*7+r);
      if(d<start||d>end){
        cells.push('<span class="lc-hm-cell pad"></span>');
        continue;
      }
      const key=utcDayKey(d);
      const cnt=Number(heatmapObj[key]||0);
      const lvl=cnt===0?0:cnt===1?1:cnt<=2?2:cnt<=4?3:4;
      const dateStr=d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
      const tip=`${cnt} submission${cnt===1?'':'s'} on ${dateStr}`;
      cells.push(`<span class="lc-hm-cell ${lvl?`lvl-${lvl}`:''}" title="${esc(tip)}" aria-label="${esc(tip)}"></span>`);
    }
  }

  return `
    <section class="lc-heatmap-card">
      <div class="lc-hm-head">
        <h2><strong>${totalYear}</strong> submission${totalYear===1?'':'s'} in the past one year</h2>
        <div class="lc-hm-metrics">
          <span>Current streak: <b>${st.currentStreak}</b></span>
          <span>Total active days: <b>${st.activeDays}</b></span>
          <span>Max streak: <b>${st.maxStreak}</b></span>
        </div>
      </div>
      <div class="lc-hm-scroll">
        <div class="lc-hm-wrap">
          <div class="lc-hm-months">${monthLabels.join('')}</div>
          <div class="lc-hm-days"><span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span></div>
          <div class="lc-hm-grid">${cells.join('')}</div>
        </div>
      </div>
      <div class="lc-hm-foot">
        <span>Counts solved problems across DSA Master Sheet, Company Wise &amp; Codeforces</span>
        <div class="lc-hm-legend">
          <span>Less</span>
          <span class="lc-hm-cell"></span>
          <span class="lc-hm-cell lvl-1"></span>
          <span class="lc-hm-cell lvl-2"></span>
          <span class="lc-hm-cell lvl-3"></span>
          <span class="lc-hm-cell lvl-4"></span>
          <span>More</span>
        </div>
      </div>
    </section>
  `;
}

function formatSolvedDate(iso){
  if(!iso)return '';
  const d=new Date(String(iso).includes('T')?iso:String(iso).replace(' ','T')+'Z');
  if(Number.isNaN(d.getTime()))return String(iso).slice(0,10);
  const diffMin=Math.round((Date.now()-d.getTime())/60000);
  if(diffMin>=0&&diffMin<1)return 'Just now';
  if(diffMin>0&&diffMin<60)return `${diffMin}m ago`;
  const diffHr=Math.round(diffMin/60);
  if(diffHr>0&&diffHr<24)return `${diffHr}h ago`;
  return d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
}

function historyHtml(historyList=[],emptyMsg='No submitted problems yet. Mark any problem as Solved to record it here.'){
  if(!historyList.length)return `<div class="empty">${esc(emptyMsg)}</div>`;
  return `<div class="lc-hist-list">${historyList.map(h=>{
    const url=safeUrl(h.url);
    const lvCls=(h.level||'Easy').toLowerCase();
    return `<div class="lc-hist-row">
      <span class="lc-hist-check" title="Solved">${CHECK_SVG}</span>
      <div class="lc-hist-main">
        <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(h.title)}</a>
        <div class="lc-hist-sub"><span>${esc(h.track)}</span><span>·</span><span>${esc(h.category_name||'')}</span>${h.pattern?`<span>·</span><span>${esc(h.pattern)}</span>`:''}</div>
      </div>
      <span class="level ${lvCls}">${esc(h.difficulty||LABEL[h.level]||h.level)}</span>
      <span class="lc-hist-time" title="${esc(h.solved_at||'')}">${esc(formatSolvedDate(h.solved_at))}</span>
    </div>`;
  }).join('')}</div>`;
}

function friendRowHtml(u){
  const uname=u.username||'learner';
  const init=uname[0].toUpperCase();
  return `<div class="lc-friend-row">
    <button type="button" class="lc-friend-link" data-open-user="${esc(uname)}">
      <span class="lc-friend-av">${esc(init)}</span>
      <span class="lc-friend-info">
        <strong>@${esc(uname)}</strong>
        <small>${u.solvedCount||0} solved${u.isSelf?' · You':''}</small>
      </span>
    </button>
    ${u.isSelf?'':`<button type="button" class="lc-follow-btn ${u.isFollowing?'is-following':''}" data-toggle-follow="${esc(uname)}" data-following="${u.isFollowing?'1':'0'}">${u.isFollowing?'Following':'Follow'}</button>`}
  </div>`;
}

function friendSearchResultsHtml(){
  if(!friendQuery.trim()&&!friendResults.length){
    return '<p style="font-size:12px;color:var(--dim);margin:8px 0 0">Type a username to find friends and view their submissions &amp; heatmap.</p>';
  }
  if(!friendResults.length){
    return `<div class="empty" style="padding:18px;margin-top:8px">No user found matching "${esc(friendQuery.trim())}".</div>`;
  }
  return `<div class="lc-friend-list" style="margin-top:10px">${friendResults.map(friendRowHtml).join('')}</div>`;
}

async function runFriendSearch(q,resultsHostId){
  friendQuery=q;
  const host=$(resultsHostId);
  if(!q.trim()){
    friendResults=[];
    if(host)host.innerHTML=friendSearchResultsHtml();
    bindUserCards();
    return;
  }
  try{
    const res=await api(`users/search?q=${encodeURIComponent(q.trim())}`);
    if(friendQuery!==q)return;
    friendResults=res.users||[];
    if(host)host.innerHTML=friendSearchResultsHtml();
    bindUserCards();
  }catch(e){toast(e.message)}
}

async function toggleFollowUser(username,currentlyFollowing){
  try{
    const res=await api(`users/${encodeURIComponent(username)}/follow`,{method:currentlyFollowing?'DELETE':'POST'});
    socialData=null;
    leaderboardData=null;
    friendResults=friendResults.map(u=>u.username===username?{...u,isFollowing:res.following,followersCount:res.followersCount}:u);
    if(viewedProfile&&viewedProfile.user.username===username){
      viewedProfile.user.isFollowing=res.following;
      viewedProfile.user.followersCount=res.followersCount;
      const myUname=currentUser?.username;
      if(myUname){
        if(res.following&&!viewedProfile.followers.some(f=>f.username===myUname)){
          viewedProfile.followers.unshift({id:currentUser.id,username:myUname,solvedCount:counts().solved,isFollowing:false,isSelf:true});
        }else if(!res.following){
          viewedProfile.followers=viewedProfile.followers.filter(f=>f.username!==myUname);
        }
      }
    }
    toast(res.following?`Following @${username}`:`Unfollowed @${username}`);
    render();
  }catch(e){toast(e.message)}
}

function bindUserCards(){
  document.querySelectorAll('[data-open-user]').forEach(b=>b.onclick=()=>openUserProfile(b.dataset.openUser));
  document.querySelectorAll('[data-toggle-follow]').forEach(b=>b.onclick=()=>{
    b.disabled=true;
    toggleFollowUser(b.dataset.toggleFollow,b.dataset.following==='1');
  });
}

async function ensureSocialLoaded(){
  if(socialData)return socialData;
  try{
    const d=await api('social');
    socialData=d;
    return d;
  }catch(e){
    toast(e.message);
    return {followersCount:0,followingCount:0,followers:[],following:[],heatmap:{},history:[]};
  }
}

async function openUserProfile(username,push=true){
  const uname=String(username||'').trim().toLowerCase();
  if(!uname){navigate('profile',push);return}
  if(!isSignedIn()){
    activeProfileUsername=uname;
    pendingRoute={page:'user-profile',username:uname};
    requireSignIn(`Please sign in to view @${uname}'s profile, submissions, and heatmap.`);
    return;
  }
  if(currentUser?.username&&uname===currentUser.username){
    navigate('profile',push);
    return;
  }
  try{
    const data=await api(`users/${encodeURIComponent(uname)}`);
    viewedProfile=data;
    viewedTab='overview';
    activeProfileUsername=data.user.username;
    navigate('user-profile',push);
  }catch(e){
    toast(e.message);
    navigate('profile',push);
  }
}

function profilePage(){
  topActions();
  if(!socialData){
    $('content').innerHTML='<div class="empty">Loading profile, activity heatmap &amp; friends…</div>';
    ensureSocialLoaded().then(()=>{if(page==='profile')profilePage()});
    return;
  }
  const c=counts();
  const compTotals=companies.reduce((a,co)=>({
    total:a.total+(co.total_count||0),
    solved:a.solved+liveCompanyStats(co).solved,
    attempted:a.attempted+liveCompanyStats(co).attempted,
    bookmarked:a.bookmarked+liveCompanyStats(co).bookmarked,
    revision:a.revision+liveCompanyStats(co).revision
  }),{total:0,solved:0,attempted:0,bookmarked:0,revision:0});
  const cpSheets=cpPlatforms.flatMap(pl=>pl.sheets||[]);
  const cpTotals=cpSheets.reduce((a,sh)=>{
    const st=liveCpSheetStats(sh);
    return {
      total:a.total+(sh.total_count||0),
      solved:a.solved+st.solved,
      attempted:a.attempted+st.attempted,
      bookmarked:a.bookmarked+st.bookmarked,
      revision:a.revision+st.revision
    };
  },{total:0,solved:0,attempted:0,bookmarked:0,revision:0});

  const combinedTotal=c.total+compTotals.total+cpTotals.total;
  const combinedSolved=c.solved+compTotals.solved+cpTotals.solved;
  const combinedPct=combinedTotal?Math.round(100*combinedSolved/combinedTotal):0;

  const dsaPct=c.total?Math.round(100*c.solved/c.total):0;
  const ringR=44,ringC=2*Math.PI*ringR,ringOffset=ringC*(1-(c.total?c.solved/c.total:0));
  const totalBookmarks=c.saved+compTotals.bookmarked+cpTotals.bookmarked;
  const totalRevision=compTotals.revision+cpTotals.revision;

  const levelBreakdown=LEVELS.map(lv=>{
    const arr=problems.filter(p=>p.level===lv);
    const solved=arr.filter(p=>getProgress(p.id).status==='Solved').length;
    const pct=arr.length?Math.round(100*solved/arr.length):0;
    return {lv,label:LABEL[lv],total:arr.length,solved,pct};
  });

  const handle=currentUser?.username?`@${currentUser.username}`:(currentUser?.email?.split('@')[0]||'Learner');
  const initial=(currentUser?.username||currentUser?.email||'U')[0].toUpperCase();
  const followers=socialData.followers||[];
  const following=socialData.following||[];
  const history=socialData.history||[];
  const heatmap=socialData.heatmap||{};
  const streak=socialData.streak||computeStreakFromHeatmap(heatmap);

  const tabBody=(()=>{
    if(profileTab==='security'){
      return `<section class="dash-card lc-security-card">
        <div class="dash-card-head">
          <h2>Change Password</h2>
          <span>Account Security</span>
        </div>
        <p class="lc-sec-sub">Enter your current password to verify your identity, then choose a new password (8–128 characters).</p>
        <form id="change-password-form" class="lc-sec-form">
          <label>Current password
            <div class="pass-wrap">
              <input id="cpw-current" type="password" autocomplete="current-password" required placeholder="Enter current password">
              <button type="button" class="pass-toggle" data-toggle-input="cpw-current" aria-label="Show password" title="Show password"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
            </div>
          </label>
          <label>New password
            <div class="pass-wrap">
              <input id="cpw-new" type="password" autocomplete="new-password" required minlength="8" maxlength="128" placeholder="At least 8 characters">
              <button type="button" class="pass-toggle" data-toggle-input="cpw-new" aria-label="Show password" title="Show password"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
            </div>
          </label>
          <label>Confirm new password
            <div class="pass-wrap">
              <input id="cpw-confirm" type="password" autocomplete="new-password" required minlength="8" maxlength="128" placeholder="Re-enter new password">
              <button type="button" class="pass-toggle" data-toggle-input="cpw-confirm" aria-label="Show password" title="Show password"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
            </div>
          </label>
          <p id="cpw-message" class="lc-sec-msg" role="status"></p>
          <div class="lc-sec-actions">
            <button type="submit" id="cpw-submit" class="primary">Update Password</button>
          </div>
        </form>
      </section>`;
    }
    if(profileTab==='history'){
      return `<section class="dash-card"><div class="dash-card-head"><h2>Submitted Problems History</h2><span>${history.length} recent solved</span></div>${historyHtml(history)}</section>`;
    }
    if(profileTab==='following'||profileTab==='followers'){
      const list=profileTab==='following'?following:followers;
      const title=profileTab==='following'?'Following':'Followers';
      return `<section class="dash-card">
        <div class="dash-card-head">
          <h2>${title} (${list.length})</h2>
          <span>Search friends by username below</span>
        </div>
        <div class="lc-friend-search-box" style="margin-bottom:12px">
          ${SEARCH_SVG}
          <input id="tab-friend-search" type="search" placeholder="Search friends by username…" value="${esc(friendQuery)}" aria-label="Search friends by username">
        </div>
        <div id="tab-friend-results">${friendQuery.trim()?friendSearchResultsHtml():''}</div>
        ${!friendQuery.trim()?(list.length?`<div class="lc-friend-list">${list.map(friendRowHtml).join('')}</div>`:`<div class="empty">No ${title.toLowerCase()} yet. Search a friend's username above to connect!</div>`):''}
      </section>`;
    }
    return `
      <div class="lc-analytics-top">
        <section class="lc-donut-card">
          <div class="dash-card-head" style="margin:0">
            <h2>Solved Problems (DSA Master Sheet)</h2>
            <span>${dsaPct}%</span>
          </div>
          <div class="lc-donut-body">
            <div class="lc-ring-lg" aria-label="${dsaPct}% DSA solved">
              <svg viewBox="0 0 108 108">
                <circle class="lc-ring-bg" cx="54" cy="54" r="${ringR}"/>
                <circle class="lc-ring-fg" cx="54" cy="54" r="${ringR}" stroke-dasharray="${ringC.toFixed(2)}" stroke-dashoffset="${ringOffset.toFixed(2)}"/>
              </svg>
              <div class="lc-ring-center"><strong>${c.solved}</strong><small>/ ${c.total} Solved</small></div>
            </div>
            <div class="lc-diff-bars">
              ${levelBreakdown.map(d=>`
                <button type="button" class="lc-diff-btn" data-dash-level="${esc(d.lv)}">
                  <div class="lc-diff-top">
                    <span class="lc-diff-lbl level ${d.lv.toLowerCase()}">${esc(d.label)}</span>
                    <strong>${d.solved} <span>/ ${d.total}</span></strong>
                  </div>
                  <div class="lc-bar-track"><i class="${d.lv.toLowerCase()}" style="width:${d.pct}%"></i></div>
                </button>
              `).join('')}
            </div>
          </div>
        </section>

        <section class="lc-donut-card">
          <div class="dash-card-head" style="margin:0">
            <h2>Overall Activity</h2>
            <span>All Tracks</span>
          </div>
          <div class="lc-prof-stats" style="border-top:0;padding-top:0">
            <div class="lc-prof-stat-row"><span>Combined Solved</span><strong>${combinedSolved} / ${combinedTotal}</strong></div>
            <div class="lc-prof-stat-row"><span>Attempted (DSA)</span><strong>${c.attempted}</strong></div>
            <div class="lc-prof-stat-row"><span>Attempted (Company &amp; CP)</span><strong>${compTotals.attempted+cpTotals.attempted}</strong></div>
            <div class="lc-prof-stat-row"><span>Saved Bookmarks</span><strong>${totalBookmarks}</strong></div>
            <div class="lc-prof-stat-row"><span>Revision Queue</span><strong>${totalRevision}</strong></div>
          </div>
          <button type="button" class="primary" id="prof-go-sheet">Continue DSA Master Sheet →</button>
        </section>
      </div>

      ${streakSectionHtml(heatmap,streak,true)}

      ${heatmapHtml(heatmap,streak)}

      <section class="dash-card">
        <div class="dash-card-head">
          <h2>Recent Submitted Problems</h2>
          <button class="text-button" id="prof-all-history" style="font-size:12px">View all (${history.length}) →</button>
        </div>
        ${historyHtml(history.slice(0,8))}
      </section>
    `;
  })();

  $('content').innerHTML=`
    <div class="lc-profile-grid">
      <aside class="lc-prof-side">
        <section class="lc-prof-card">
          <div class="lc-prof-identity">
            <div class="lc-avatar-lg">${esc(initial)}</div>
            <div style="min-width:0">
              <h1>${esc(handle)}</h1>
              <small>${esc(currentUser?.email||'')}</small>
            </div>
          </div>
          <div class="lc-follow-strip">
            <button type="button" class="lc-follow-stat ${profileTab==='following'?'active':''}" data-prof-tab="following"><strong>${following.length}</strong><span>Following</span></button>
            <button type="button" class="lc-follow-stat ${profileTab==='followers'?'active':''}" data-prof-tab="followers"><strong>${followers.length}</strong><span>Followers</span></button>
          </div>
          <div class="lc-prof-stats">
            <div class="lc-prof-stat-row"><span>All Tracks Solved</span><strong>${combinedSolved} / ${combinedTotal} (${combinedPct}%)</strong></div>
            <div class="lc-prof-stat-row"><span>DSA Master Sheet</span><strong>${c.solved} / ${c.total}</strong></div>
            <div class="lc-prof-stat-row"><span>Company Wise</span><strong>${compTotals.solved} / ${compTotals.total}</strong></div>
            <div class="lc-prof-stat-row"><span>Codeforces Ladder</span><strong>${cpTotals.solved} / ${cpTotals.total}</strong></div>
            <div class="lc-prof-stat-row"><span>Bookmarked</span><strong>${totalBookmarks}</strong></div>
            <div class="lc-prof-stat-row"><span>Marked for Revision</span><strong>${totalRevision}</strong></div>
          </div>
          <div class="lc-prof-actions">
            <button type="button" class="btn-secondary" id="prof-saved" style="width:100%;justify-content:center">Saved &amp; Revision (${totalBookmarks+totalRevision})</button>
            <button type="button" class="btn-secondary" id="prof-security" style="width:100%;justify-content:center">Change Password</button>
            <button type="button" class="btn-secondary" id="prof-signout" style="width:100%;justify-content:center">Sign out</button>
          </div>
        </section>

        <section class="lc-prof-card">
          <div class="dash-card-head" style="margin:0">
            <h2 style="font-size:14px">Find Friends</h2>
            <span>By username</span>
          </div>
          <div class="lc-friend-search-box">
            ${SEARCH_SVG}
            <input id="side-friend-search" type="search" placeholder="Search username…" value="${esc(friendQuery)}" aria-label="Search friends by username">
          </div>
          <div id="side-friend-results">${friendSearchResultsHtml()}</div>
        </section>
      </aside>

      <div class="lc-prof-main">
        <div class="lc-prof-tabs" role="tablist" aria-label="Profile sections">
          <button type="button" class="lc-prof-tab ${profileTab==='overview'?'active':''}" data-prof-tab="overview">Overview</button>
          <button type="button" class="lc-prof-tab ${profileTab==='history'?'active':''}" data-prof-tab="history">History <span class="cnt">${history.length}</span></button>
          <button type="button" class="lc-prof-tab ${profileTab==='following'?'active':''}" data-prof-tab="following">Following <span class="cnt">${following.length}</span></button>
          <button type="button" class="lc-prof-tab ${profileTab==='followers'?'active':''}" data-prof-tab="followers">Followers <span class="cnt">${followers.length}</span></button>
          <button type="button" class="lc-prof-tab ${profileTab==='security'?'active':''}" data-prof-tab="security">Change Password</button>
        </div>
        ${tabBody}
      </div>
    </div>
  `;

  const resetAndGoSheet=(level='all')=>{
    filters={query:'',topic:'all',level,status:'all',sort:'learning'};
    expanded.clear();expandedPatterns.clear();
    navigate('master-sheet');
  };
  document.querySelectorAll('[data-prof-tab]').forEach(b=>b.onclick=()=>{profileTab=b.dataset.profTab;profilePage()});
  $('prof-saved').onclick=()=>navigate('saved');
  if($('prof-security'))$('prof-security').onclick=()=>{profileTab='security';profilePage()};
  $('prof-signout').onclick=doSignout;
  if($('change-password-form')){
    document.querySelectorAll('[data-toggle-input]').forEach(b=>b.onclick=()=>{
      const inp=$(b.dataset.toggleInput);
      if(!inp)return;
      const showPass=inp.type==='password';
      inp.type=showPass?'text':'password';
      b.setAttribute('aria-label',showPass?'Hide password':'Show password');
      b.title=showPass?'Hide password':'Show password';
    });
    $('change-password-form').onsubmit=async e=>{
      e.preventDefault();
      const cur=$('cpw-current').value,nextPw=$('cpw-new').value,confirmPw=$('cpw-confirm').value;
      const msg=$('cpw-message'),btn=$('cpw-submit');
      msg.className='lc-sec-msg';msg.textContent='';
      if(nextPw!==confirmPw){msg.textContent='New passwords do not match.';return}
      btn.disabled=true;
      try{
        await api('auth/change-password',{method:'POST',body:JSON.stringify({currentPassword:cur,newPassword:nextPw})});
        $('cpw-current').value='';$('cpw-new').value='';$('cpw-confirm').value='';
        msg.className='lc-sec-msg ok';
        msg.textContent='Password updated successfully.';
        toast('Password updated successfully.');
      }catch(err){
        msg.textContent=err.message;
      }finally{btn.disabled=false}
    };
  }
  if($('prof-all-history'))$('prof-all-history').onclick=()=>{profileTab='history';profilePage()};
  if($('prof-go-sheet'))$('prof-go-sheet').onclick=()=>resetAndGoSheet('all');
  document.querySelectorAll('[data-dash-level]').forEach(b=>b.onclick=()=>resetAndGoSheet(b.dataset.dashLevel));
  bindUserCards();

  const wireFriendInput=(inputId,resultsId,mirrorInputId)=>{
    const inp=$(inputId);
    if(!inp)return;
    inp.oninput=()=>{
      const val=inp.value;
      if(mirrorInputId&&$(mirrorInputId))$(mirrorInputId).value=val;
      clearTimeout(friendSearchTimer);
      friendSearchTimer=setTimeout(()=>{
        runFriendSearch(val,resultsId);
        if(mirrorInputId&&$(`${mirrorInputId==='side-friend-search'?'side':'tab'}-friend-results`)){
          const mirrorRes=$(mirrorInputId==='side-friend-search'?'side-friend-results':'tab-friend-results');
          if(mirrorRes)mirrorRes.innerHTML=val.trim()?friendSearchResultsHtml():'';
        }
      },160);
    };
  };
  wireFriendInput('side-friend-search','side-friend-results','tab-friend-search');
  wireFriendInput('tab-friend-search','tab-friend-results','side-friend-search');
}

function userProfilePage(){
  topActions();
  const data=viewedProfile;
  if(!data){navigate('profile',false);return}
  const {user:u,stats:st,heatmap={},streak=null,history=[],followers=[],following=[]}=data;
  const resolvedStreak=streak||computeStreakFromHeatmap(heatmap);
  const dsaPct=st.dsa.total?Math.round(100*st.dsa.solved/st.dsa.total):0;
  const combinedPct=st.combinedTotal?Math.round(100*st.combinedSolved/st.combinedTotal):0;
  const ringR=44,ringC=2*Math.PI*ringR,ringOffset=ringC*(1-(st.dsa.total?st.dsa.solved/st.dsa.total:0));
  const initial=u.username[0].toUpperCase();

  const tabBody=(()=>{
    if(viewedTab==='history'){
      return `<section class="dash-card"><div class="dash-card-head"><h2>@${esc(u.username)}'s Submitted Problems</h2><span>${history.length} recent solved</span></div>${historyHtml(history,`@${u.username} hasn't submitted any solved problems yet.`)}</section>`;
    }
    if(viewedTab==='following'||viewedTab==='followers'){
      const list=viewedTab==='following'?following:followers;
      const title=viewedTab==='following'?'Following':'Followers';
      return `<section class="dash-card">
        <div class="dash-card-head"><h2>${title} (${list.length})</h2></div>
        ${list.length?`<div class="lc-friend-list">${list.map(friendRowHtml).join('')}</div>`:`<div class="empty">No ${title.toLowerCase()} yet.</div>`}
      </section>`;
    }
    return `
      <div class="lc-analytics-top">
        <section class="lc-donut-card">
          <div class="dash-card-head" style="margin:0">
            <h2>Solved Problems (DSA Master Sheet)</h2>
            <span>${dsaPct}%</span>
          </div>
          <div class="lc-donut-body">
            <div class="lc-ring-lg" aria-label="${dsaPct}% DSA solved">
              <svg viewBox="0 0 108 108">
                <circle class="lc-ring-bg" cx="54" cy="54" r="${ringR}"/>
                <circle class="lc-ring-fg" cx="54" cy="54" r="${ringR}" stroke-dasharray="${ringC.toFixed(2)}" stroke-dashoffset="${ringOffset.toFixed(2)}"/>
              </svg>
              <div class="lc-ring-center"><strong>${st.dsa.solved}</strong><small>/ ${st.dsa.total} Solved</small></div>
            </div>
            <div class="lc-diff-bars">
              ${(st.dsa.byLevel||[]).map(d=>{
                const pct=d.total?Math.round(100*d.solved/d.total):0;
                return `<div class="lc-diff-btn" style="cursor:default">
                  <div class="lc-diff-top">
                    <span class="level ${d.level.toLowerCase()}">${esc(LABEL[d.level]||d.level)}</span>
                    <strong>${d.solved} <span>/ ${d.total}</span></strong>
                  </div>
                  <div class="lc-bar-track"><i class="${d.level.toLowerCase()}" style="width:${pct}%"></i></div>
                </div>`;
              }).join('')}
            </div>
          </div>
        </section>

        <section class="lc-donut-card">
          <div class="dash-card-head" style="margin:0">
            <h2>Total Questions Solved</h2>
            <span>${combinedPct}%</span>
          </div>
          <div class="lc-prof-stats" style="border-top:0;padding-top:0">
            <div class="lc-prof-stat-row"><span>All Tracks Combined</span><strong>${st.combinedSolved} / ${st.combinedTotal}</strong></div>
            <div class="lc-prof-stat-row"><span>DSA Master Sheet</span><strong>${st.dsa.solved} / ${st.dsa.total}</strong></div>
            <div class="lc-prof-stat-row"><span>Company Wise</span><strong>${st.company.solved} / ${st.company.total}</strong></div>
            <div class="lc-prof-stat-row"><span>Codeforces Ladder</span><strong>${st.cp.solved} / ${st.cp.total}</strong></div>
          </div>
        </section>
      </div>

      ${streakSectionHtml(heatmap,resolvedStreak,false,u.username)}

      ${heatmapHtml(heatmap,resolvedStreak)}

      <section class="dash-card">
        <div class="dash-card-head">
          <h2>Last Submitted Problems</h2>
          <button class="text-button" id="uprof-all-history" style="font-size:12px">View all (${history.length}) →</button>
        </div>
        ${historyHtml(history.slice(0,10),`@${u.username} hasn't submitted any solved problems yet.`)}
      </section>
    `;
  })();

  $('content').innerHTML=`
    <button class="comp-back" id="back-my-profile">← Back to My Profile</button>
    <div class="lc-profile-grid">
      <aside class="lc-prof-side">
        <section class="lc-prof-card">
          <div class="lc-prof-identity">
            <div class="lc-avatar-lg">${esc(initial)}</div>
            <div style="min-width:0">
              <h1>@${esc(u.username)}</h1>
              <small>${st.combinedSolved} total problems solved</small>
            </div>
          </div>
          <div class="lc-follow-strip">
            <button type="button" class="lc-follow-stat ${viewedTab==='following'?'active':''}" data-uprof-tab="following"><strong>${u.followingCount}</strong><span>Following</span></button>
            <button type="button" class="lc-follow-stat ${viewedTab==='followers'?'active':''}" data-uprof-tab="followers"><strong>${u.followersCount}</strong><span>Followers</span></button>
          </div>
          ${u.isSelf?'':`<button type="button" class="lc-follow-btn ${u.isFollowing?'is-following':''}" id="uprof-follow" style="width:100%;padding:9px 12px">${u.isFollowing?'Following ✓':'+ Follow'}</button>`}
          <div class="lc-prof-stats">
            <div class="lc-prof-stat-row"><span>All Tracks Solved</span><strong>${st.combinedSolved} / ${st.combinedTotal}</strong></div>
            <div class="lc-prof-stat-row"><span>DSA Master Sheet</span><strong>${st.dsa.solved} / ${st.dsa.total}</strong></div>
            <div class="lc-prof-stat-row"><span>Company Wise</span><strong>${st.company.solved} / ${st.company.total}</strong></div>
            <div class="lc-prof-stat-row"><span>Codeforces Ladder</span><strong>${st.cp.solved} / ${st.cp.total}</strong></div>
          </div>
        </section>
      </aside>

      <div class="lc-prof-main">
        <div class="lc-prof-tabs" role="tablist" aria-label="User profile sections">
          <button type="button" class="lc-prof-tab ${viewedTab==='overview'?'active':''}" data-uprof-tab="overview">Overview</button>
          <button type="button" class="lc-prof-tab ${viewedTab==='history'?'active':''}" data-uprof-tab="history">History <span class="cnt">${history.length}</span></button>
          <button type="button" class="lc-prof-tab ${viewedTab==='following'?'active':''}" data-uprof-tab="following">Following <span class="cnt">${u.followingCount}</span></button>
          <button type="button" class="lc-prof-tab ${viewedTab==='followers'?'active':''}" data-uprof-tab="followers">Followers <span class="cnt">${u.followersCount}</span></button>
        </div>
        ${tabBody}
      </div>
    </div>
  `;

  $('back-my-profile').onclick=()=>navigate('profile');
  document.querySelectorAll('[data-uprof-tab]').forEach(b=>b.onclick=()=>{viewedTab=b.dataset.uprofTab;userProfilePage()});
  if($('uprof-all-history'))$('uprof-all-history').onclick=()=>{viewedTab='history';userProfilePage()};
  if($('uprof-follow'))$('uprof-follow').onclick=()=>toggleFollowUser(u.username,u.isFollowing);
  bindUserCards();
}

async function ensureLeaderboardLoaded(force=false){
  if(leaderboardData&&!force&&leaderboardData.sort===leaderboardSort)return leaderboardData;
  const d=await api(`leaderboard?sort=${encodeURIComponent(leaderboardSort)}`);
  leaderboardData=d;
  return d;
}

function leaderboardPage(){
  topActions();
  if(!leaderboardData||leaderboardData.sort!==leaderboardSort){
    $('content').innerHTML='<div class="empty">Loading leaderboard rankings…</div>';
    ensureLeaderboardLoaded().then(()=>{if(page==='leaderboard')leaderboardPage()}).catch(e=>{
      if(page==='leaderboard')$('content').innerHTML=`<div class="empty">${esc(e.message)}</div>`;
    });
    return;
  }
  const allUsers=leaderboardData.users||[];
  const summary=leaderboardData.summary||{totalUsers:allUsers.length,activeStreaks:0,solvedTodayUsers:0};
  const myEntry=leaderboardData.myEntry||null;
  const q=leaderboardQuery.trim().toLowerCase();
  const visible=q
    ?allUsers.filter(u=>(u.username||u.displayName||'').toLowerCase().includes(q))
    :allUsers;
  const top3=!q?allUsers.slice(0,3):[];

  const medalCls=r=>r===1?'gold':r===2?'silver':r===3?'bronze':'';
  const streakLabel=u=>{
    if(u.currentStreak>0)return `<span class="lb-streak-pill active" title="${u.solvedToday>0?'Solved today':'Solve 1 today to keep streak'}">${FLAME_SVG} ${u.currentStreak}d</span>`;
    return `<span class="lb-streak-pill">0d</span>`;
  };
  const userCellHtml=u=>{
    const initial=(u.displayName||u.username||'U')[0].toUpperCase();
    const handle=u.username?`@${u.username}`:u.displayName;
    const clickable=Boolean(u.username);
    return `
      <div class="lb-user-cell">
        ${clickable
          ?`<button type="button" class="lb-user-btn" data-lb-user="${esc(u.username)}"><span class="lc-friend-av">${esc(initial)}</span><span class="lb-user-meta"><strong>${esc(handle)}${u.isSelf?' <em class="lb-you-badge">You</em>':''}</strong><small>${u.activeDays} active day${u.activeDays===1?'':'s'}</small></span></button>`
          :`<div class="lb-user-static"><span class="lc-friend-av">${esc(initial)}</span><span class="lb-user-meta"><strong>${esc(handle)}${u.isSelf?' <em class="lb-you-badge">You</em>':''}</strong><small>${u.activeDays} active day${u.activeDays===1?'':'s'}</small></span></div>`}
      </div>
    `;
  };

  $('content').innerHTML=`
    <div class="page-head">
      <div>
        <div class="eyebrow">COMMUNITY RANKINGS</div>
        <h1>Leaderboard</h1>
        <p>All DevBytix learners ranked by total problems solved and current solving streak across DSA, Company OA, and Codeforces.</p>
      </div>
      <div class="lb-head-stats">
        <div class="lb-mini-stat"><small>Learners</small><strong>${summary.totalUsers}</strong></div>
        <div class="lb-mini-stat"><small>Active Streaks</small><strong>${summary.activeStreaks}</strong></div>
        <div class="lb-mini-stat"><small>Active Today</small><strong>${summary.solvedTodayUsers}</strong></div>
      </div>
    </div>

    ${myEntry?`
      <section class="lb-my-banner">
        <div class="lb-my-left">
          <span class="lb-rank-badge ${medalCls(myEntry.rank)}">#${myEntry.rank}</span>
          <div>
            <strong>Your Standing (@${esc(myEntry.username||myEntry.displayName)})</strong>
            <small>Ranked #${myEntry.rank} of ${summary.totalUsers} users by ${leaderboardSort==='streak'?'current streak':leaderboardSort==='max_streak'?'longest streak':'questions solved & current streak'}</small>
          </div>
        </div>
        <div class="lb-my-metrics">
          <div><small>Solved</small><strong>${myEntry.solvedCount}</strong></div>
          <div><small>Current Streak</small><strong>${myEntry.currentStreak}d</strong></div>
          <div><small>Max Streak</small><strong>${myEntry.maxStreak}d</strong></div>
          <button type="button" class="btn-secondary" id="lb-open-profile">View Profile →</button>
        </div>
      </section>`:''}

    ${top3.length?`
      <div class="lb-podium">
        ${top3.map(u=>`
          <article class="lb-podium-card ${medalCls(u.rank)} ${u.isSelf?'is-self':''}">
            <div class="lb-podium-top">
              <span class="lb-rank-badge ${medalCls(u.rank)}">#${u.rank}</span>
              ${streakLabel(u)}
            </div>
            <div class="lb-podium-user">
              <div class="lc-friend-av">${esc((u.displayName||u.username||'U')[0].toUpperCase())}</div>
              <div style="min-width:0">
                ${u.username
                  ?`<button type="button" class="lb-podium-name" data-lb-user="${esc(u.username)}">@${esc(u.username)}${u.isSelf?' (You)':''}</button>`
                  :`<div class="lb-podium-name">${esc(u.displayName)}${u.isSelf?' (You)':''}</div>`}
                <small>${u.activeDays} active day${u.activeDays===1?'':'s'} · Max streak ${u.maxStreak}d</small>
              </div>
            </div>
            <div class="lb-podium-score">
              <strong>${u.solvedCount}</strong>
              <span>questions solved</span>
            </div>
            <div class="lb-track-pills">
              <span>DSA ${u.dsaSolved}</span>
              <span>OA ${u.companySolved}</span>
              <span>CF ${u.cpSolved}</span>
            </div>
          </article>
        `).join('')}
      </div>`:''}

    <section class="dash-card" style="padding:0;overflow:hidden">
      <div class="lb-toolbar">
        <div class="lb-sort-tabs" role="tablist" aria-label="Leaderboard ranking mode">
          <button type="button" class="lb-sort-tab ${leaderboardSort==='solved'?'active':''}" data-lb-sort="solved">Solved &amp; Streak</button>
          <button type="button" class="lb-sort-tab ${leaderboardSort==='streak'?'active':''}" data-lb-sort="streak">Current Streak</button>
          <button type="button" class="lb-sort-tab ${leaderboardSort==='max_streak'?'active':''}" data-lb-sort="max_streak">Max Streak</button>
        </div>
        <div class="lc-friend-search-box lb-search">
          ${SEARCH_SVG}
          <input id="lb-search" type="search" placeholder="Filter by username…" value="${esc(leaderboardQuery)}" aria-label="Filter leaderboard by username">
        </div>
      </div>

      ${visible.length?`
        <div class="lb-table-wrap">
          <table class="lb-table">
            <thead>
              <tr>
                <th class="col-rank">Rank</th>
                <th>User</th>
                <th class="col-num">Solved</th>
                <th class="col-num">Current Streak</th>
                <th class="col-num">Max Streak</th>
                <th class="col-tracks">Tracks (DSA · OA · CF)</th>
                ${isSignedIn()?'<th class="col-act"></th>':''}
              </tr>
            </thead>
            <tbody>
              ${visible.map(u=>`
                <tr class="${u.isSelf?'is-self':''}">
                  <td class="col-rank"><span class="lb-rank-badge ${medalCls(u.rank)}">#${u.rank}</span></td>
                  <td>${userCellHtml(u)}</td>
                  <td class="col-num"><strong>${u.solvedCount}</strong></td>
                  <td class="col-num">${streakLabel(u)}</td>
                  <td class="col-num"><span class="lb-max-streak">${u.maxStreak}d</span></td>
                  <td class="col-tracks"><span class="lb-tracks-text">${u.dsaSolved} · ${u.companySolved} · ${u.cpSolved}</span></td>
                  ${isSignedIn()?`<td class="col-act">${u.username&&!u.isSelf?`<button type="button" class="lc-follow-btn ${u.isFollowing?'is-following':''}" data-lb-follow="${esc(u.username)}" data-following="${u.isFollowing?'1':'0'}">${u.isFollowing?'Following':'+ Follow'}</button>`:''}</td>`:''}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>`:`<div class="empty" style="margin:14px">No users match "${esc(leaderboardQuery)}".</div>`}
    </section>
  `;

  if($('lb-open-profile'))$('lb-open-profile').onclick=()=>navigate('profile');
  document.querySelectorAll('[data-lb-sort]').forEach(b=>b.onclick=()=>{
    const next=b.dataset.lbSort;
    if(next===leaderboardSort)return;
    leaderboardSort=next;
    leaderboardData=null;
    leaderboardPage();
  });
  const lbSearch=$('lb-search');
  if(lbSearch){
    lbSearch.oninput=()=>{
      leaderboardQuery=lbSearch.value;
      const pos=lbSearch.selectionStart;
      leaderboardPage();
      const el=$('lb-search');
      if(el){el.focus();if(pos!==null)el.setSelectionRange(pos,pos)}
    };
  }
  document.querySelectorAll('[data-lb-user]').forEach(b=>b.onclick=()=>openUserProfile(b.dataset.lbUser));
  document.querySelectorAll('[data-lb-follow]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    await toggleFollowUser(b.dataset.lbFollow,b.dataset.following==='1');
  });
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
  navigate('master-sheet');
  if(problem)setTimeout(()=>document.getElementById(problem)?.scrollIntoView({block:'center',behavior:'smooth'}),20);
}

function options(items,selected){
  return items.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(selected)?'selected':''}>${esc(l)}</option>`).join('');
}

function sheet(){
  topActions();
  const isTopics=page==='master-sheet'||sheetView==='topics';
  const visibleCats=showAllTopics?categories:categories.slice(0,12);
  $('content').innerHTML=`
    <div class="page-head">
      <div>
        <div class="eyebrow">${isTopics?'MASTER DSA SHEET · 31 TOPICS':'PROBLEMSET · 566 PROBLEMS'}</div>
        <h1>${isTopics?'Master DSA Sheet':'Problems'}</h1>
        <p>${isTopics?'31 topics · structured by pattern · synced across devices':'All 566 curated DSA problems · synced across devices'}</p>
      </div>
      <div class="lc-view-switch" role="tablist" aria-label="Sheet view">
        <button type="button" class="lc-view-btn ${!isTopics?'active':''}" data-sheet-view="table">Table</button>
        <button type="button" class="lc-view-btn ${isTopics?'active':''}" data-sheet-view="topics">Topic Tree</button>
      </div>
    </div>

    <div class="lc-topic-strip" style="margin-bottom:14px">
      <button type="button" class="lc-topic-pill ${filters.topic==='all'?'active':''}" data-pill-topic="all">All Topics <span>${problems.length}</span></button>
      ${visibleCats.map(c=>`<button type="button" class="lc-topic-pill ${String(filters.topic)===String(c.id)?'active':''}" data-pill-topic="${c.id}">${esc(c.name)} <span>${c.problem_count}</span></button>`).join('')}
      <button type="button" class="text-button" id="sheet-toggle-topics" style="font-size:12px;padding:0 6px">${showAllTopics?'Less ▲':`+${categories.length-12} more`}</button>
    </div>

    <div class="lc-toolbar">
      <input id="search" type="search" placeholder="Search questions, patterns or platforms…" aria-label="Search questions" value="${esc(filters.query)}">
      <select id="topic-filter" aria-label="Topic">${options([['all','All topics'],...categories.map(c=>[c.id,c.name])],filters.topic)}</select>
      <select id="level-filter" aria-label="Difficulty">${options([['all','Difficulty'],...LEVELS.map(l=>[l,LABEL[l]])],filters.level)}</select>
      <select id="status-filter" aria-label="Status">${options([['all','Status'],...['Not started','Attempted','Solved'].map(s=>[s,s])],filters.status)}</select>
      <select id="sort-filter" aria-label="Sort order">${options([['learning','Order: Default'],['difficulty','Order: Difficulty']],filters.sort)}</select>
      <button type="button" class="btn-pick" id="sheet-pick">${SHUFFLE_SVG} Pick One</button>
      <button type="button" class="btn-secondary" id="clear">Reset</button>
    </div>
    <div class="result-line" id="result-count"></div>
    <div id="topics"></div>
    <p class="note">Difficulty labels map to curated stages (Medium = Intermediate; Hard = Advanced).</p>
  `;

  document.querySelectorAll('[data-sheet-view]').forEach(b=>b.onclick=()=>{
    navigate(b.dataset.sheetView==='topics'?'master-sheet':'sheet');
  });
  document.querySelectorAll('[data-pill-topic]').forEach(b=>b.onclick=()=>{filters.topic=b.dataset.pillTopic;$('topic-filter').value=filters.topic;sheet()});
  $('sheet-toggle-topics').onclick=()=>{showAllTopics=!showAllTopics;sheet()};
  $('sheet-pick').onclick=()=>{
    const candidates=problems.filter(p=>getProgress(p.id).status!=='Solved');
    const src=candidates.length?candidates:problems;
    if(!src.length)return;
    const pick=src[Math.floor(Math.random()*src.length)];
    openTopic(pick.category_id,pick.id,pick.pattern);
  };
  const bind=(id,key,event)=>$(id).addEventListener(event,e=>{filters[key]=e.target.value;if(key==='topic')sheet();else drawTopics()});
  bind('search','query','input');bind('topic-filter','topic','change');bind('level-filter','level','change');bind('status-filter','status','change');bind('sort-filter','sort','change');
  $('clear').onclick=()=>{filters={query:'',topic:'all',level:'all',status:'all',sort:'learning'};expanded.clear();expandedPatterns.clear();sheet()};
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

function tableRow(p){
  const s=getProgress(p.id),url=safeUrl(p.url),isSolved=s.status==='Solved',isAtt=s.status==='Attempted';
  const catName=categories.find(c=>c.id===p.category_id)?.name||'';
  const chkCls=isSolved?'checked':isAtt?'attempted':'';
  return `<div class="lc-row" id="${esc(p.id)}">
    <button class="lc-check ${chkCls}" data-check="${esc(p.id)}" aria-label="Mark ${esc(p.title)} as ${isSolved?'not started':'solved'}" aria-pressed="${isSolved}" ${pending.has(p.id)?'disabled':''}>${isSolved?CHECK_SVG:(isAtt?'•':'')}</button>
    <div class="lc-row-title">
      <a class="${isSolved?'is-solved':''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${p.sort_order}. ${esc(p.title)}</a>
      ${p.track==='Core practice'?'<span class="tag-core">Core</span>':''}
    </div>
    <div class="lc-row-cat" title="${esc(catName)} · ${esc(p.pattern)}">${esc(catName)} · ${esc(p.pattern)}</div>
    <div>${logo(p)}</div>
    <span class="level ${p.level.toLowerCase()}">${esc(LABEL[p.level])}</span>
    <div class="lc-row-actions">
      <button class="act-btn ${s.bookmarked?'saved':''}" data-star="${esc(p.id)}" title="${s.bookmarked?'Remove bookmark':'Bookmark'}" aria-pressed="${s.bookmarked}" ${pending.has(p.id)?'disabled':''}>${s.bookmarked?BOOKMARK_FILLED_SVG:BOOKMARK_SVG}</button>
      <a class="act-btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="Open problem">${EXT_SVG}</a>
    </div>
  </div>`;
}

function drawTopics(){
  const query=filters.query.trim().toLowerCase();
  const matched=problems.filter(p=>(filters.topic==='all'||String(p.category_id)===filters.topic)&&(filters.level==='all'||p.level===filters.level)&&(filters.status==='all'||getProgress(p.id).status===filters.status)&&(!query||[p.title,p.pattern,p.platform,categories.find(c=>c.id===p.category_id)?.name].join(' ').toLowerCase().includes(query)));
  const forced=!!query||filters.topic!=='all'||filters.level!=='all'||filters.status!=='all';
  const totalSolved=matched.filter(p=>getProgress(p.id).status==='Solved').length;
  $('result-count').textContent=forced?`${matched.length} matching problems · ${totalSolved} solved`:`${totalSolved} / ${matched.length} solved across ${categories.length} topics`;

  if(sheetView==='table'){
    const sorted=filters.sort==='difficulty'
      ?[...matched].sort((a,b)=>(LEVELS.indexOf(a.level)-LEVELS.indexOf(b.level))||(a.sort_order-b.sort_order))
      :matched;
    $('topics').innerHTML=sorted.length
      ?`<div class="lc-table"><div class="lc-table-head"><span>Status</span><span>Title</span><span>Topic · Pattern</span><span>Judge</span><span>Difficulty</span><span style="text-align:right">Actions</span></div>${sorted.map(tableRow).join('')}</div>`
      :'<div class="empty">No matching problems. Try changing your filters.</div>';
    hydrateLogos();
    document.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>{
      const id=b.dataset.check;
      save(id,{status:getProgress(id).status==='Solved'?'Not started':'Solved'});
    });
    document.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>save(b.dataset.star,{bookmarked:!getProgress(b.dataset.star).bookmarked}));
    return;
  }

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
  if(page==='sheet'||page==='master-sheet')drawTopics();
  try{
    const p=await api('progress/'+id,{method:'PUT',body:JSON.stringify(next)});
    if(loadedUser===user){progress.set(id,p);socialData=null;leaderboardData=null;toast('Progress saved.')}
  }catch(e){if(loadedUser===user)toast(e.message)}
  finally{
    if(loadedUser===user){
      pending.delete(id);sidebar();
      if(page==='sheet'||page==='master-sheet')drawTopics();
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
      socialData=null;
      leaderboardData=null;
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

/* ---------------- Competitive Programming Views ---------------- */
const CP_MODE_ORDER=['Guided','Mixed','Timed'];

function liveCpSheetStats(sh){
  const key=`${sh.platform_slug}/${sh.slug}`;
  const cached=cpSheetCache.get(key);
  if(cached){
    let solved=0,attempted=0,pupilSolved=0,specialistSolved=0,expertSolved=0,reserveSolved=0,bookmarked=0,revision=0;
    for(const p of cached.problems){
      const s=getCpProgress(key,p.id);
      if(p.is_reserve){
        if(s.status==='Solved')reserveSolved++;
      }else{
        if(s.status==='Solved'){
          solved++;
          if(p.section==='Pupil')pupilSolved++;
          else if(p.section==='Specialist')specialistSolved++;
          else if(p.section==='Expert')expertSolved++;
        }else if(s.status==='Attempted')attempted++;
      }
      if(s.bookmarked)bookmarked++;
      if(s.revision)revision++;
    }
    return {solved,attempted,pupilSolved,specialistSolved,expertSolved,reserveSolved,bookmarked,revision};
  }
  const rows=cpProgressAll.filter(r=>r.sheet_id===sh.id);
  let solved=0,attempted=0,pupilSolved=0,specialistSolved=0,expertSolved=0,reserveSolved=0,bookmarked=0,revision=0;
  for(const r of rows){
    if(r.is_reserve){
      if(r.status==='Solved')reserveSolved++;
    }else{
      if(r.status==='Solved'){
        solved++;
        if(r.section==='Pupil')pupilSolved++;
        else if(r.section==='Specialist')specialistSolved++;
        else if(r.section==='Expert')expertSolved++;
      }else if(r.status==='Attempted')attempted++;
    }
    if(r.bookmarked)bookmarked++;
    if(r.revision)revision++;
  }
  return {solved,attempted,pupilSolved,specialistSolved,expertSolved,reserveSolved,bookmarked,revision};
}

function cpPlatformCardHtml(plat){
  const sheets=plat.sheets||[];
  const total=sheets.reduce((acc,s)=>acc+(s.total_count||0),0);
  const reserve=sheets.reduce((acc,s)=>acc+(s.reserve_count||0),0);
  const solved=sheets.reduce((acc,s)=>acc+liveCpSheetStats(s).solved,0);
  const pct=total?Math.round(100*solved/total):0;
  const [logoKey,domain,abbr]=PLATFORMS[plat.name]||[plat.slug,'',plat.name.slice(0,2).toUpperCase()];
  return `<article class="comp-card"><div class="comp-card-top"><div><span class="comp-badge">COMPETITIVE PROGRAMMING</span><div class="cp-plat-head"><img data-domain="${esc(domain)}" data-abbr="${esc(abbr)}" src="/logos/${esc(logoKey)}.svg" alt="${esc(plat.name)}" loading="lazy"><h3>${esc(plat.name)}</h3></div><p>${sheets.map(s=>esc(s.name)).join(' · ')}</p></div><span class="meta-chip">${sheets.length} ${sheets.length===1?'sheet':'sheets'}</span></div><p>${esc(plat.description)}</p><div class="comp-meta-row"><span class="meta-chip">${total} main problems</span>${reserve?`<span class="meta-chip">${reserve} reserve</span>`:''}<span class="meta-chip">1000–1800 Rated</span></div><div class="comp-prog-block"><div class="comp-prog-label"><span>Overall progress</span><strong>${solved} / ${total} (${pct}%)</strong></div><div class="meter"><i style="width:${pct}%"></i></div></div><button class="primary" data-open-cp-plat="${esc(plat.slug)}">Open ${esc(plat.name)} →</button></article>`;
}

function cpSheetCardHtml(plat,sh){
  const st=liveCpSheetStats(sh);
  const total=sh.total_count||1;
  const pct=Math.round(100*st.solved/total);
  const secCounts=new Map((sh.sections||[]).map(s=>[s.name,s.problem_count]));
  const pupilTot=secCounts.get('Pupil')||0,specTot=secCounts.get('Specialist')||0,expTot=secCounts.get('Expert')||0;
  return `<article class="comp-card"><div class="comp-card-top"><div><span class="comp-badge">${esc(plat.name.toUpperCase())} SHEET</span><h3>${esc(sh.name)}</h3><p>${esc(sh.subtitle)}</p></div><span class="meta-chip">${sh.total_count} main${sh.reserve_count?` · ${sh.reserve_count} reserve`:''}</span></div><p>${esc(sh.description)}</p><div class="comp-meta-row"><span class="meta-chip">Pupil: ${pupilTot}</span><span class="meta-chip">Specialist: ${specTot}</span><span class="meta-chip">Expert: ${expTot}</span>${sh.reserve_count?`<span class="meta-chip">Reserve: ${sh.reserve_count}</span>`:''}</div><div class="comp-prog-block"><div class="comp-prog-label"><span>Overall progress</span><strong>${st.solved} / ${sh.total_count} (${pct}%)</strong></div><div class="meter"><i style="width:${pct}%"></i></div><div class="comp-prog-label"><span>Pupil ${st.pupilSolved}/${pupilTot} · Spec ${st.specialistSolved}/${specTot}</span><span>Expert ${st.expertSolved}/${expTot}</span></div></div><button class="primary" data-open-cp-sheet="${esc(plat.slug)}/${esc(sh.slug)}">Open ${esc(sh.name)} →</button></article>`;
}

function bindCpPlatformCards(){
  document.querySelectorAll('[data-open-cp-plat]').forEach(b=>b.onclick=()=>openCpPlatform(b.dataset.openCpPlat));
}

function cpPage(){
  topActions();
  $('content').innerHTML=`<div class="page-head"><div><div class="eyebrow">COMPETITIVE PROGRAMMING</div><h1>Competitive Programming</h1><p>Rating-first competitive programming ladders and curated problem sheets.</p></div></div>${cpPlatforms.length?`<div class="comp-grid">${cpPlatforms.map(cpPlatformCardHtml).join('')}</div>`:'<div class="empty">No competitive programming platforms imported yet.</div>'}`;
  bindCpPlatformCards();
  hydrateLogos();
}

function cpPlatformPage(){
  const plat=cpPlatforms.find(p=>p.slug===activeCpPlatform);
  if(!plat){navigate('cp',false);return}
  topActions();
  const sheets=plat.sheets||[];
  $('content').innerHTML=`<button class="comp-back" id="back-cp">← Back to Competitive Programming</button><div class="page-head"><div><div class="eyebrow">COMPETITIVE PROGRAMMING · ${esc(plat.name.toUpperCase())}</div><h1>${esc(plat.name)}</h1><p>${esc(plat.description)}</p></div></div>${sheets.length?`<div class="comp-grid">${sheets.map(sh=>cpSheetCardHtml(plat,sh)).join('')}</div>`:'<div class="empty">No sheets available for this platform yet.</div>'}`;
  $('back-cp').onclick=()=>navigate('cp');
  document.querySelectorAll('[data-open-cp-sheet]').forEach(b=>b.onclick=()=>{
    const [pSlug,sSlug]=b.dataset.openCpSheet.split('/');
    openCpSheet(pSlug,sSlug);
  });
}

function cpProgressHtml(data){
  const key=`${data.platform.slug}/${data.sheet.slug}`;
  const main=data.problems.filter(p=>!p.is_reserve);
  const countSolved=arr=>arr.filter(p=>getCpProgress(key,p.id).status==='Solved').length;
  const ovS=countSolved(main);
  const bar=(label,s,tot,sub)=>{
    const pct=tot?Math.round(100*s/tot):0;
    return `<div class="comp-prog-card"><div class="head"><small>${label}</small><strong>${s} / ${tot}</strong></div><div class="meter"><i style="width:${pct}%"></i></div><div class="sub">${pct}% complete · ${sub}</div></div>`;
  };
  const mainSections=(data.sections||[]).filter(s=>!s.is_reserve);
  return `<div class="cp-progress-grid">${bar(`Overall (${data.platform.name})`,ovS,main.length,`${data.sheet.reserve_count||0} reserve excluded`)}${mainSections.map(sec=>{
    const arr=main.filter(p=>p.section===sec.name);
    const sub=sec.target_rating?`Target ${sec.target_rating} rating`:sec.track;
    return bar(sec.name,countSolved(arr),arr.length,sub);
  }).join('')}</div>`;
}

function cpRow(key,p){
  const s=getCpProgress(key,p.id);
  const url=safeUrl(p.url);
  const isSolved=s.status==='Solved';
  const statusClass=s.status==='Solved'?'is-solved':s.status==='Attempted'?'is-attempted':'';
  const diffLabel=p.difficulty||LABEL[p.level]||p.level;
  const modeCls=p.practice_mode==='Timed'?'timed':p.practice_mode==='Guided'?'guided':'';
  const revealed=!p.hide_pattern_by_default||cpRevealed.has(p.id);
  const subHtml=revealed
    ?`<span>${esc(p.pattern)}${p.selection_role?` · ${esc(p.selection_role)}`:''}</span>${p.hide_pattern_by_default?`<button type="button" class="reveal-btn" data-cp-reveal="${esc(p.id)}">Hide pattern</button>`:''}`
    :`<span>Pattern hidden for ${esc(p.practice_mode.toLowerCase())} practice</span><button type="button" class="reveal-btn" data-cp-reveal="${esc(p.id)}">Reveal pattern</button>`;
  return `<div class="problem is-company" id="${esc(p.id)}"><button class="prob-check ${isSolved?'checked':''}" data-cp-check="${esc(p.id)}" aria-label="Mark ${esc(p.title)} as ${isSolved?'not started':'solved'}" aria-pressed="${isSolved}" ${pending.has(p.id)?'disabled':''}>${isSolved?CHECK_SVG:''}</button><div class="prob-col"><div class="prob-main"><a class="problem-name ${isSolved?'is-solved':''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a>${p.codeforces_id?`<span class="tag-cfid">CF ${esc(p.codeforces_id)}</span>`:''}<span class="tag-rating">${p.rating}</span>${p.is_reserve?'<span class="tag-reserve">Reserve</span>':`<span class="tag-mode ${modeCls}">${esc(p.practice_mode)}</span>`}<span class="level ${p.level.toLowerCase()}">${esc(diffLabel)}</span>${p.time_limit_minutes?`<span class="tag-time" title="Estimated solving time">⏱ ${p.time_limit_minutes}m</span>`:''}</div><div class="prob-sub">${subHtml}</div></div>${platformLinksHtml(p)}<select class="status ${statusClass}" data-cp-status="${esc(p.id)}" aria-label="Status for ${esc(p.title)}" ${pending.has(p.id)?'disabled':''}>${options(['Not started','Attempted','Solved'].map(x=>[x,x]),s.status)}</select><button class="act-btn ${s.revision?'rev-on':''}" data-cp-rev="${esc(p.id)}" title="${s.revision?'Remove revision mark':'Mark for revision'}" aria-label="${s.revision?'Remove revision mark':'Mark for revision'} ${esc(p.title)}" aria-pressed="${s.revision}" ${pending.has(p.id)?'disabled':''}>${REVISION_SVG}</button><button class="act-btn ${s.bookmarked?'saved':''}" data-cp-star="${esc(p.id)}" title="${s.bookmarked?'Remove bookmark':'Bookmark'}" aria-label="${s.bookmarked?'Remove bookmark':'Bookmark'} ${esc(p.title)}" aria-pressed="${s.bookmarked}" ${pending.has(p.id)?'disabled':''}>${s.bookmarked?BOOKMARK_FILLED_SVG:BOOKMARK_SVG}</button></div>`;
}

function cpSheetPage(){
  const data=cpSheetCache.get(activeCpSheetKey);
  if(!data){navigate('cp',false);return}
  topActions();
  const {platform,sheet:sh,sections,categories:cats,problems:probs}=data;
  const tabDefs=sections.map(s=>({
    name:s.name,
    count:probs.filter(p=>p.section===s.name).length
  }));
  const srcHtml=sh.sources?.length
    ?`<details class="oa-details"><summary>Sheet Methodology &amp; Sources (${sh.sources.length})</summary><div class="oa-list">${sh.sources.map(src=>`<div class="oa-item"><div><strong>${esc(src.name)}</strong><small>${esc(src.purpose)}</small></div><a class="plat-pill primary-link" href="${esc(safeUrl(src.url))}" target="_blank" rel="noopener noreferrer">Open source ↗</a></div>`).join('')}</div></details>`
    :'';

  $('content').innerHTML=`<button class="comp-back" id="back-cp-plat">← Back to ${esc(platform.name)}</button><div class="page-head"><div><div class="eyebrow">COMPETITIVE PROGRAMMING · ${esc(platform.name.toUpperCase())}</div><h1>${esc(sh.name)}</h1><p>${esc(sh.description)}</p></div></div><div id="cp-prog-host">${cpProgressHtml(data)}</div><div class="sec-tabs" role="tablist" aria-label="Sheet rank section">${tabDefs.map(t=>`<button type="button" class="sec-tab ${cpSection===t.name?'active':''}" data-cp-sec="${esc(t.name)}">${esc(t.name)} <span class="cnt">${t.count}</span></button>`).join('')}<button type="button" class="sec-tab ${cpSection==='All'?'active':''}" data-cp-sec="All">All <span class="cnt">${probs.length}</span></button></div><div class="filters"><input id="cp-search" type="search" placeholder="Search title, CF ID (e.g. 230A), pattern, or rating…" aria-label="Search Codeforces questions" value="${esc(cpFilters.query)}"><select id="cp-rating" aria-label="Rating band">${options([['all','All ratings'],...cats.map(c=>[c.id,c.name])],cpFilters.rating)}</select><select id="cp-diff" aria-label="Difficulty">${options([['all','All difficulties'],['Easy','Easy'],['Medium','Medium'],['Hard','Hard']],cpFilters.difficulty)}</select><select id="cp-mode" aria-label="Practice mode">${options([['all','All modes'],...CP_MODE_ORDER.map(m=>[m,m])],cpFilters.mode)}</select><select id="cp-status" aria-label="Status">${options([['all','All statuses'],['Not started','Not started'],['Attempted','Attempted'],['Solved','Solved'],['bookmarked','Bookmarked'],['revision','Marked for revision']],cpFilters.status)}</select><button id="cp-clear">Reset</button></div><div class="result-line" id="cp-result-count"></div><div id="cp-topics"></div>${srcHtml}<p class="note">${esc(sh.link_verification||sh.level_definition)}</p>`;

  $('back-cp-plat').onclick=()=>openCpPlatform(platform.slug);
  document.querySelectorAll('[data-cp-sec]').forEach(b=>b.onclick=()=>{
    cpSection=b.dataset.cpSec;
    cpExpanded.clear();
    cpSheetPage();
  });
  const bind=(id,key,ev)=>$(id).addEventListener(ev,e=>{cpFilters[key]=e.target.value;drawCpTopics()});
  bind('cp-search','query','input');bind('cp-rating','rating','change');
  bind('cp-diff','difficulty','change');bind('cp-mode','mode','change');bind('cp-status','status','change');
  $('cp-clear').onclick=()=>{cpFilters={query:'',rating:'all',difficulty:'all',mode:'all',status:'all'};cpExpanded.clear();cpSheetPage()};
  drawCpTopics();
}

function drawCpTopics(){
  const key=activeCpSheetKey;
  const data=cpSheetCache.get(key);
  if(!data)return;
  const {categories:cats,problems:probs}=data;
  const q=cpFilters.query.trim().toLowerCase();
  const sectionProbs=cpSection==='All'?probs:probs.filter(p=>p.section===cpSection);

  const matched=sectionProbs.filter(p=>{
    const s=getCpProgress(key,p.id);
    if(cpFilters.rating!=='all'&&String(p.category_id)!==cpFilters.rating)return false;
    if(cpFilters.difficulty!=='all'&&p.difficulty!==cpFilters.difficulty)return false;
    if(cpFilters.mode!=='all'&&p.practice_mode!==cpFilters.mode)return false;
    if(cpFilters.status==='bookmarked'&&!s.bookmarked)return false;
    else if(cpFilters.status==='revision'&&!s.revision)return false;
    else if(!['all','bookmarked','revision'].includes(cpFilters.status)&&s.status!==cpFilters.status)return false;
    if(q){
      const catName=cats.find(c=>c.id===p.category_id)?.name||'';
      const hay=[p.title,p.codeforces_id,p.pattern,catName,p.rating,p.practice_mode,p.selection_role,p.section].join(' ').toLowerCase();
      if(!hay.includes(q))return false;
    }
    return true;
  });

  const forced=!!q||cpFilters.rating!=='all'||cpFilters.difficulty!=='all'||cpFilters.mode!=='all'||cpFilters.status!=='all';
  const solvedMatched=matched.filter(p=>getCpProgress(key,p.id).status==='Solved').length;
  $('cp-result-count').textContent=`${matched.length} questions in ${cpSection} · ${solvedMatched} solved`;

  let html='';
  for(const c of cats){
    const list=matched.filter(p=>p.category_id===c.id);
    if(!list.length)continue;
    const allInCat=sectionProbs.filter(p=>p.category_id===c.id);
    const solved=allInCat.filter(p=>getCpProgress(key,p.id).status==='Solved').length;
    const pct=allInCat.length?(100*solved/allInCat.length):0;
    const open=cpExpanded.has(c.id)||(forced&&!cpExpanded.has(-c.id));

    let body='';
    if(open){
      body=`<div class="topic-body">${c.prerequisites?`<div class="prereq" style="padding-left:0">Guidance: ${esc(c.prerequisites)}</div>`:''}<div class="problem-box">${list.map(p=>cpRow(key,p)).join('')}</div></div>`;
    }

    html+=`<section class="topic"><button class="topic-toggle" data-cp-topic="${c.id}" aria-expanded="${open}"><span class="chev">${CHEVRON_SVG}</span><span class="topic-text"><strong>${esc(c.name)}</strong>${list.length!==allInCat.length?`<small>${list.length} matching</small>`:''}</span><span class="prog-wrap"><span class="prog-bar"><i style="width:${pct}%"></i></span><span class="prog-count">${solved} / ${allInCat.length}</span></span></button>${body}</section>`;
  }

  $('cp-topics').innerHTML=html||'<div class="empty">No matching questions in this section. Try resetting filters.</div>';
  bindCpTopicEvents(key);
}

function bindCpTopicEvents(key){
  document.querySelectorAll('[data-cp-topic]').forEach(b=>b.onclick=()=>{
    const id=Number(b.dataset.cpTopic);
    if(b.getAttribute('aria-expanded')==='true'){cpExpanded.delete(id);cpExpanded.add(-id)}
    else{cpExpanded.delete(-id);cpExpanded.add(id)}
    drawCpTopics();
    document.querySelector(`[data-cp-topic="${id}"]`)?.focus({preventScroll:true});
  });

  document.querySelectorAll('[data-cp-reveal]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.cpReveal;
    if(cpRevealed.has(id))cpRevealed.delete(id);
    else cpRevealed.add(id);
    drawCpTopics();
  });

  hydrateLogos();
  document.querySelectorAll('[data-cp-check]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.cpCheck;
    saveCpProgress(key,id,{status:getCpProgress(key,id).status==='Solved'?'Not started':'Solved'});
  });
  document.querySelectorAll('[data-cp-status]').forEach(s=>s.onchange=()=>saveCpProgress(key,s.dataset.cpStatus,{status:s.value}));
  document.querySelectorAll('[data-cp-rev]').forEach(b=>b.onclick=()=>saveCpProgress(key,b.dataset.cpRev,{revision:!getCpProgress(key,b.dataset.cpRev).revision}));
  document.querySelectorAll('[data-cp-star]').forEach(b=>b.onclick=()=>saveCpProgress(key,b.dataset.cpStar,{bookmarked:!getCpProgress(key,b.dataset.cpStar).bookmarked}));
}

async function saveCpProgress(key,id,patch){
  if(pending.has(id))return;
  const user=loadedUser;
  const cached=cpSheetCache.get(key);
  const existingRow=cpProgressAll.find(r=>r.problem_id===id);
  const prev=cached?.progress.get(id)||(existingRow?{status:existingRow.status,bookmarked:existingRow.bookmarked,revision:existingRow.revision}:defaultCompProgress());
  const next={...prev,...patch};
  pending.add(id);
  if(page==='cp-sheet')drawCpTopics();
  try{
    const saved=await api('cp-progress/'+id,{method:'PUT',body:JSON.stringify(next)});
    if(loadedUser===user){
      if(cached)cached.progress.set(id,saved);
      const idx=cpProgressAll.findIndex(r=>r.problem_id===id);
      if(idx!==-1)cpProgressAll[idx]={...cpProgressAll[idx],...saved};
      else{
        const prob=cached?.problems.find(p=>p.id===id);
        if(prob){
          const catName=cached.categories.find(c=>c.id===prob.category_id)?.name||'';
          cpProgressAll.push({
            ...prob,
            platform_slug:cached.platform.slug,
            platform_name:cached.platform.name,
            sheet_slug:cached.sheet.slug,
            sheet_name:cached.sheet.name,
            category_name:catName,
            ...saved
          });
        }
      }
      socialData=null;
      leaderboardData=null;
      toast('Progress saved.');
    }
  }catch(e){if(loadedUser===user)toast(e.message)}
  finally{
    if(loadedUser===user){
      pending.delete(id);
      if(page==='cp-sheet'){
        const host=$('cp-prog-host'),data=cpSheetCache.get(key);
        if(host&&data)host.innerHTML=cpProgressHtml(data);
        drawCpTopics();
      }else if(page==='saved'){
        savedPage();
      }else if(page==='cp'||page==='cp-platform'||page==='home'){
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
  const cpSaved=cpProgressAll.filter(r=>r.bookmarked||r.revision);
  const filterTab=arr=>savedTab==='all'?arr:savedTab==='bookmarked'?arr.filter(r=>r.bookmarked):arr.filter(r=>r.revision);
  const showMaster=savedTab!=='revision';
  const showComp=filterTab(compSaved);
  const showCp=filterTab(cpSaved);

  const masterHtml=showMaster&&masterSaved.length
    ?`<h2 class="section-title">DSA Master Sheet Bookmarks (${masterSaved.length})</h2><div class="problem-box">${masterSaved.map(row).join('')}</div>`
    :'';

  const compHtml=showComp.length
    ?`<h2 class="section-title">Company Wise Bookmarks &amp; Revision (${showComp.length})</h2><div class="problem-box">${showComp.map(r=>{
      const url=safeUrl(r.url),isSolved=r.status==='Solved';
      const statusClass=r.status==='Solved'?'is-solved':r.status==='Attempted'?'is-attempted':'';
      return `<div class="problem is-company" id="saved-${esc(r.problem_id)}"><button class="prob-check ${isSolved?'checked':''}" data-sv-check="${esc(r.problem_id)}" data-sv-slug="${esc(r.company_slug)}" aria-pressed="${isSolved}" ${pending.has(r.problem_id)?'disabled':''}>${isSolved?CHECK_SVG:''}</button><div class="prob-col"><div class="prob-main"><a class="problem-name ${isSolved?'is-solved':''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a><span class="tag-core">${esc(r.company_name)} · ${esc(r.section)}</span><span class="level ${r.level.toLowerCase()}">${esc(r.difficulty||LABEL[r.level])}</span>${r.time_limit_minutes?`<span class="tag-time">⏱ ${r.time_limit_minutes}m</span>`:''}</div><div class="prob-sub"><span>${esc(r.category_name)} · ${esc(r.pattern)}</span></div></div>${platformLinksHtml(r)}<select class="status ${statusClass}" data-sv-status="${esc(r.problem_id)}" data-sv-slug="${esc(r.company_slug)}" ${pending.has(r.problem_id)?'disabled':''}>${options(['Not started','Attempted','Solved'].map(x=>[x,x]),r.status)}</select><button class="act-btn ${r.revision?'rev-on':''}" data-sv-rev="${esc(r.problem_id)}" data-sv-slug="${esc(r.company_slug)}" title="${r.revision?'Remove revision mark':'Mark for revision'}" ${pending.has(r.problem_id)?'disabled':''}>${REVISION_SVG}</button><button class="act-btn ${r.bookmarked?'saved':''}" data-sv-star="${esc(r.problem_id)}" data-sv-slug="${esc(r.company_slug)}" title="${r.bookmarked?'Remove bookmark':'Bookmark'}" ${pending.has(r.problem_id)?'disabled':''}>${r.bookmarked?BOOKMARK_FILLED_SVG:BOOKMARK_SVG}</button></div>`;
    }).join('')}</div>`
    :'';

  const cpHtml=showCp.length
    ?`<h2 class="section-title">Competitive Programming Bookmarks &amp; Revision (${showCp.length})</h2><div class="problem-box">${showCp.map(r=>{
      const url=safeUrl(r.url),isSolved=r.status==='Solved';
      const key=`${r.platform_slug}/${r.sheet_slug}`;
      const statusClass=r.status==='Solved'?'is-solved':r.status==='Attempted'?'is-attempted':'';
      return `<div class="problem is-company" id="saved-cp-${esc(r.problem_id)}"><button class="prob-check ${isSolved?'checked':''}" data-sv-cp-check="${esc(r.problem_id)}" data-sv-cp-key="${esc(key)}" aria-pressed="${isSolved}" ${pending.has(r.problem_id)?'disabled':''}>${isSolved?CHECK_SVG:''}</button><div class="prob-col"><div class="prob-main"><a class="problem-name ${isSolved?'is-solved':''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a>${r.codeforces_id?`<span class="tag-cfid">CF ${esc(r.codeforces_id)}</span>`:''}<span class="tag-rating">${r.rating}</span><span class="tag-core">${esc(r.platform_name)} · ${esc(r.section)}</span><span class="level ${r.level.toLowerCase()}">${esc(r.difficulty||LABEL[r.level])}</span></div><div class="prob-sub"><span>${esc(r.sheet_name)} · ${esc(r.category_name)} · ${esc(r.pattern)}</span></div></div>${platformLinksHtml(r)}<select class="status ${statusClass}" data-sv-cp-status="${esc(r.problem_id)}" data-sv-cp-key="${esc(key)}" ${pending.has(r.problem_id)?'disabled':''}>${options(['Not started','Attempted','Solved'].map(x=>[x,x]),r.status)}</select><button class="act-btn ${r.revision?'rev-on':''}" data-sv-cp-rev="${esc(r.problem_id)}" data-sv-cp-key="${esc(key)}" title="${r.revision?'Remove revision mark':'Mark for revision'}" ${pending.has(r.problem_id)?'disabled':''}>${REVISION_SVG}</button><button class="act-btn ${r.bookmarked?'saved':''}" data-sv-cp-star="${esc(r.problem_id)}" data-sv-cp-key="${esc(key)}" title="${r.bookmarked?'Remove bookmark':'Bookmark'}" ${pending.has(r.problem_id)?'disabled':''}>${r.bookmarked?BOOKMARK_FILLED_SVG:BOOKMARK_SVG}</button></div>`;
    }).join('')}</div>`
    :'';

  const allCount=masterSaved.length+compSaved.length+cpSaved.length;
  const bmCount=masterSaved.length+compSaved.filter(r=>r.bookmarked).length+cpSaved.filter(r=>r.bookmarked).length;
  const revCount=compSaved.filter(r=>r.revision).length+cpSaved.filter(r=>r.revision).length;

  $('content').innerHTML=`<div class="page-head"><div><div class="eyebrow">YOUR REVISION SPACE</div><h1>Saved &amp; Revision</h1><p>Revisit bookmarked questions and problems marked for revision.</p></div></div><div class="sec-tabs"><button type="button" class="sec-tab ${savedTab==='all'?'active':''}" data-sv-tab="all">All <span class="cnt">${allCount}</span></button><button type="button" class="sec-tab ${savedTab==='bookmarked'?'active':''}" data-sv-tab="bookmarked">Bookmarked <span class="cnt">${bmCount}</span></button><button type="button" class="sec-tab ${savedTab==='revision'?'active':''}" data-sv-tab="revision">Revision <span class="cnt">${revCount}</span></button></div>${masterHtml}${compHtml}${cpHtml}${!masterHtml&&!compHtml&&!cpHtml?'<div class="empty">No saved or revision-marked problems yet.</div>':''}`;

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

  const findCpRow=id=>cpProgressAll.find(r=>r.problem_id===id)||{status:'Not started',bookmarked:false,revision:false};
  const updateSavedCp=async(key,id,patch)=>{
    const cur=findCpRow(id);
    const next={status:cur.status,bookmarked:cur.bookmarked,revision:cur.revision,...patch};
    await saveCpProgress(key,id,next);
  };
  document.querySelectorAll('[data-sv-cp-check]').forEach(b=>b.onclick=()=>{
    const cur=findCpRow(b.dataset.svCpCheck);
    updateSavedCp(b.dataset.svCpKey,b.dataset.svCpCheck,{status:cur.status==='Solved'?'Not started':'Solved'});
  });
  document.querySelectorAll('[data-sv-cp-status]').forEach(s=>s.onchange=()=>updateSavedCp(s.dataset.svCpKey,s.dataset.svCpStatus,{status:s.value}));
  document.querySelectorAll('[data-sv-cp-rev]').forEach(b=>b.onclick=()=>{
    const cur=findCpRow(b.dataset.svCpRev);
    updateSavedCp(b.dataset.svCpKey,b.dataset.svCpRev,{revision:!cur.revision});
  });
  document.querySelectorAll('[data-sv-cp-star]').forEach(b=>b.onclick=()=>{
    const cur=findCpRow(b.dataset.svCpStar);
    updateSavedCp(b.dataset.svCpKey,b.dataset.svCpStar,{bookmarked:!cur.bookmarked});
  });
}

function render(){
  sidebar();
  if(page==='home')home();
  else if(page==='profile')profilePage();
  else if(page==='user-profile')userProfilePage();
  else if(page==='companies')companiesPage();
  else if(page==='company')companyPage();
  else if(page==='cp')cpPage();
  else if(page==='cp-platform')cpPlatformPage();
  else if(page==='cp-sheet')cpSheetPage();
  else if(page==='leaderboard')leaderboardPage();
  else if(page==='saved')savedPage();
  else sheet();
}

init();
