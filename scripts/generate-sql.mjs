import fs from 'node:fs';

const COMPANY_FILES = ['data/infosys-sheet.json'];
const CP_SHEETS = [
  {
    file: 'data/codeforces-sheet-data.json',
    platformSlug: 'codeforces',
    platformName: 'Codeforces',
    platformDescription: 'Rating-based competitive programming ladders and curated Codeforces problem sheets.',
    sheetSlug: 'newbie-to-expert',
    sheetName: 'NewBie to Expert Sheet'
  }
];

const sqlStr = v => "'" + String(v ?? '').replace(/'/g, "''") + "'";
const sqlNullableStr = v => (v === null || v === undefined ? 'null' : sqlStr(v));
const sqlNullableInt = v => (v === null || v === undefined ? 'null' : Number(v));

const master = JSON.parse(fs.readFileSync('data/master-sheet.json', 'utf8'));
const masterCatMap = new Map(master.categories.map(c => [c.name, c.order]));

const lines = [
  '-- DevBytix: Cloudflare D1 (SQLite) schema & idempotent seed. Safe to rerun; preserves user accounts and progress.',
  'create table if not exists dsa_users (',
  '  id text primary key,',
  '  username text unique,',
  '  email text unique not null,',
  '  password_hash text,',
  '  google_sub text unique,',
  "  created_at text not null default (datetime('now'))",
  ');',
  'create table if not exists dsa_sessions (',
  '  token_hash text primary key,',
  '  user_id text not null references dsa_users(id) on delete cascade,',
  '  expires_at text not null,',
  "  created_at text not null default (datetime('now'))",
  ');',
  'create index if not exists idx_dsa_sessions_user on dsa_sessions(user_id);',
  'create table if not exists dsa_password_resets (',
  '  token_hash text primary key,',
  '  user_id text not null references dsa_users(id) on delete cascade,',
  '  expires_at text not null,',
  "  created_at text not null default (datetime('now'))",
  ');',
  'create table if not exists dsa_password_otps (',
  '  id text primary key,',
  '  user_id text not null references dsa_users(id) on delete cascade,',
  '  email text not null,',
  '  otp_hash text not null,',
  '  attempts integer not null default 0,',
  '  verified integer not null default 0,',
  '  reset_token_hash text,',
  '  expires_at text not null,',
  "  created_at text not null default (datetime('now'))",
  ');',
  'create index if not exists idx_dsa_password_otps_user on dsa_password_otps(user_id);',
  'create table if not exists dsa_follows (',
  '  follower_id text not null references dsa_users(id) on delete cascade,',
  '  following_id text not null references dsa_users(id) on delete cascade,',
  "  created_at text not null default (datetime('now')),",
  '  primary key(follower_id, following_id),',
  '  check(follower_id != following_id)',
  ');',
  'create index if not exists idx_dsa_follows_following on dsa_follows(following_id);',
  'create table if not exists dsa_categories (',
  '  id integer primary key,',
  '  name text unique not null,',
  '  prerequisites text not null,',
  '  problem_count integer not null check(problem_count >= 0)',
  ');',
  'create table if not exists dsa_problems (',
  '  id text primary key,',
  '  sort_order integer unique not null,',
  '  topic_order integer not null,',
  '  category_id integer not null references dsa_categories(id),',
  '  pattern text not null,',
  '  title text not null,',
  "  level text not null check(level in ('Foundation','Easy','Intermediate','Advanced','Expert')),",
  '  track text not null,',
  '  platform text not null,',
  "  url text not null check(url like 'https://%'),",
  '  link_type text not null,',
  "  link_note text not null default ''",
  ');',
  'create table if not exists dsa_progress (',
  '  user_id text not null references dsa_users(id) on delete cascade,',
  '  problem_id text not null references dsa_problems(id) on delete cascade,',
  "  status text not null default 'Not started' check(status in ('Not started','Attempted','Solved')),",
  '  bookmarked integer not null default 0 check(bookmarked in (0, 1)),',
  "  updated_at text not null default (datetime('now')),",
  '  primary key(user_id, problem_id)',
  ');',
  'create index if not exists idx_dsa_progress_user on dsa_progress(user_id);',
  '',
  'create table if not exists dsa_companies (',
  '  slug text primary key,',
  '  name text not null,',
  '  sheet_id text unique not null,',
  '  sheet_name text not null,',
  "  description text not null default '',",
  "  level_definition text not null default '',",
  "  link_verification text not null default '',",
  '  total_count integer not null default 0,',
  '  core_count integer not null default 0,',
  '  stretch_count integer not null default 0,',
  '  coding_count integer not null default 0,',
  '  guide_count integer not null default 0,',
  "  oa_references_json text not null default '[]',",
  '  sort_order integer not null default 1',
  ');',
  'create table if not exists dsa_company_sections (',
  '  company_slug text not null references dsa_companies(slug) on delete cascade,',
  '  id text not null,',
  '  name text not null,',
  '  sort_order integer not null,',
  '  problem_count integer not null check(problem_count >= 0),',
  "  track text not null default '',",
  "  description text not null default '',",
  '  primary key(company_slug, id)',
  ');',
  'create table if not exists dsa_company_categories (',
  '  company_slug text not null references dsa_companies(slug) on delete cascade,',
  '  id integer not null,',
  '  name text not null,',
  "  prerequisites text not null default '',",
  '  problem_count integer not null check(problem_count >= 0),',
  '  core_count integer not null default 0,',
  '  stretch_count integer not null default 0,',
  '  primary key(company_slug, id)',
  ');',
  'create table if not exists dsa_company_problems (',
  '  id text primary key,',
  '  company_slug text not null references dsa_companies(slug) on delete cascade,',
  '  sheet_id text not null,',
  '  sort_order integer not null,',
  '  topic_order integer not null,',
  '  section text not null,',
  '  section_order integer not null,',
  '  category_id integer not null,',
  '  pattern text not null,',
  '  title text not null,',
  "  level text not null check(level in ('Foundation','Easy','Intermediate','Advanced','Expert')),",
  '  difficulty text not null,',
  '  track text not null,',
  '  platform text not null,',
  "  url text not null check(url like 'https://%'),",
  '  fallback_url text,',
  "  links_json text not null default '[]',",
  '  link_type text not null,',
  "  link_note text not null default '',",
  "  learning_objective text not null default '',",
  '  time_limit_minutes integer,',
  '  study_day integer,',
  '  scheduled_date text,',
  "  exercise_type text not null default 'Coding problem',",
  '  foreign key(company_slug, category_id) references dsa_company_categories(company_slug, id)',
  ');',
  'create index if not exists idx_company_problems_slug on dsa_company_problems(company_slug, sort_order);',
  'create table if not exists dsa_company_progress (',
  '  user_id text not null references dsa_users(id) on delete cascade,',
  '  problem_id text not null references dsa_company_problems(id) on delete cascade,',
  "  status text not null default 'Not started' check(status in ('Not started','Attempted','Solved')),",
  '  bookmarked integer not null default 0 check(bookmarked in (0, 1)),',
  '  revision integer not null default 0 check(revision in (0, 1)),',
  "  updated_at text not null default (datetime('now')),",
  '  primary key(user_id, problem_id)',
  ');',
  'create index if not exists idx_dsa_company_progress_user on dsa_company_progress(user_id);',
  '',
  'create table if not exists dsa_cp_platforms (',
  '  slug text primary key,',
  '  name text not null,',
  "  description text not null default '',",
  '  sort_order integer not null default 1',
  ');',
  'create table if not exists dsa_cp_sheets (',
  '  id text primary key,',
  '  platform_slug text not null references dsa_cp_platforms(slug) on delete cascade,',
  '  slug text not null,',
  '  name text not null,',
  "  subtitle text not null default '',",
  "  description text not null default '',",
  "  level_definition text not null default '',",
  "  link_verification text not null default '',",
  '  total_count integer not null default 0,',
  '  reserve_count integer not null default 0,',
  '  candidate_count integer not null default 0,',
  "  sources_json text not null default '[]',",
  "  display_hints_json text not null default '{}',",
  '  sort_order integer not null default 1,',
  '  unique(platform_slug, slug)',
  ');',
  'create table if not exists dsa_cp_sections (',
  '  sheet_id text not null references dsa_cp_sheets(id) on delete cascade,',
  '  id text not null,',
  '  name text not null,',
  '  sort_order integer not null,',
  '  problem_count integer not null check(problem_count >= 0),',
  "  track text not null default '',",
  "  description text not null default '',",
  '  target_rating integer,',
  '  is_reserve integer not null default 0 check(is_reserve in (0, 1)),',
  '  primary key(sheet_id, id)',
  ');',
  'create table if not exists dsa_cp_categories (',
  '  sheet_id text not null references dsa_cp_sheets(id) on delete cascade,',
  '  id integer not null,',
  '  name text not null,',
  '  rating integer not null,',
  "  prerequisites text not null default '',",
  '  problem_count integer not null check(problem_count >= 0),',
  '  reserve_count integer not null default 0,',
  '  primary key(sheet_id, id)',
  ');',
  'create table if not exists dsa_cp_problems (',
  '  id text primary key,',
  '  sheet_id text not null references dsa_cp_sheets(id) on delete cascade,',
  '  sort_order integer not null,',
  '  topic_order integer not null,',
  '  section text not null,',
  '  section_order integer not null,',
  '  category_id integer not null,',
  '  pattern text not null,',
  '  title text not null,',
  "  level text not null check(level in ('Foundation','Easy','Intermediate','Advanced','Expert')),",
  '  difficulty text not null,',
  '  track text not null,',
  '  platform text not null,',
  "  url text not null check(url like 'https://%'),",
  "  links_json text not null default '[]',",
  '  link_type text not null,',
  "  link_note text not null default '',",
  "  learning_objective text not null default '',",
  '  time_limit_minutes integer,',
  '  rating integer not null,',
  "  codeforces_id text not null default '',",
  '  contest_id integer,',
  "  problem_index text not null default '',",
  "  practice_mode text not null default 'Guided',",
  '  hide_pattern_by_default integer not null default 0 check(hide_pattern_by_default in (0, 1)),',
  "  selection_role text not null default '',",
  '  is_reserve integer not null default 0 check(is_reserve in (0, 1)),',
  '  foreign key(sheet_id, category_id) references dsa_cp_categories(sheet_id, id)',
  ');',
  'create index if not exists idx_cp_problems_sheet on dsa_cp_problems(sheet_id, sort_order);',
  'create table if not exists dsa_cp_progress (',
  '  user_id text not null references dsa_users(id) on delete cascade,',
  '  problem_id text not null references dsa_cp_problems(id) on delete cascade,',
  "  status text not null default 'Not started' check(status in ('Not started','Attempted','Solved')),",
  '  bookmarked integer not null default 0 check(bookmarked in (0, 1)),',
  '  revision integer not null default 0 check(revision in (0, 1)),',
  "  updated_at text not null default (datetime('now')),",
  '  primary key(user_id, problem_id)',
  ');',
  'create index if not exists idx_dsa_cp_progress_user on dsa_cp_progress(user_id);',
  '',
  'insert into dsa_categories (id,name,prerequisites,problem_count) values',
  master.categories.map(c => '(' + [c.order, sqlStr(c.name), sqlStr(c.prerequisites), c.count].join(',') + ')').join(',\n'),
  'on conflict (id) do update set name=excluded.name, prerequisites=excluded.prerequisites, problem_count=excluded.problem_count;',
  ''
];

const masterChunk = 100;
for (let i = 0; i < master.problems.length; i += masterChunk) {
  const chunk = master.problems.slice(i, i + masterChunk);
  lines.push('insert into dsa_problems (id,sort_order,topic_order,category_id,pattern,title,level,track,platform,url,link_type,link_note) values');
  lines.push(chunk.map(p => {
    const cid = masterCatMap.get(p.category);
    if (!cid) throw new Error('Unknown master category: ' + p.category);
    return '(' + [
      sqlStr(p.id), p.order, p.topicOrder, cid,
      sqlStr(p.pattern), sqlStr(p.title), sqlStr(p.level),
      sqlStr(p.track), sqlStr(p.platform), sqlStr(p.url),
      sqlStr(p.linkType), sqlStr(p.linkNote || '')
    ].join(',') + ')';
  }).join(',\n'));
  lines.push('on conflict (id) do update set sort_order=excluded.sort_order, topic_order=excluded.topic_order, category_id=excluded.category_id, pattern=excluded.pattern, title=excluded.title, level=excluded.level, track=excluded.track, platform=excluded.platform, url=excluded.url, link_type=excluded.link_type, link_note=excluded.link_note;');
  lines.push('');
}

COMPANY_FILES.forEach((filePath, idx) => {
  const comp = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const slug = comp.companySlug;
  const catMap = new Map(comp.categories.map(c => [c.name, c.order]));

  lines.push('insert into dsa_companies (slug,name,sheet_id,sheet_name,description,level_definition,link_verification,total_count,core_count,stretch_count,coding_count,guide_count,oa_references_json,sort_order) values');
  lines.push('(' + [
    sqlStr(slug),
    sqlStr(comp.company),
    sqlStr(comp.id),
    sqlStr(comp.name),
    sqlStr(comp.description || ''),
    sqlStr(comp.levelDefinition || ''),
    sqlStr(comp.linkVerification || ''),
    comp.counts?.total ?? comp.problems.length,
    comp.counts?.core ?? comp.problems.filter(p => p.section === 'Core').length,
    comp.counts?.stretch ?? comp.problems.filter(p => p.section === 'Stretch').length,
    comp.counts?.codingProblems ?? comp.problems.filter(p => p.exerciseType === 'Coding problem').length,
    comp.counts?.guides ?? comp.problems.filter(p => p.exerciseType !== 'Coding problem').length,
    sqlStr(JSON.stringify(comp.oaReferences || [])),
    idx + 1
  ].join(',') + ')');
  lines.push('on conflict (slug) do update set name=excluded.name, sheet_id=excluded.sheet_id, sheet_name=excluded.sheet_name, description=excluded.description, level_definition=excluded.level_definition, link_verification=excluded.link_verification, total_count=excluded.total_count, core_count=excluded.core_count, stretch_count=excluded.stretch_count, coding_count=excluded.coding_count, guide_count=excluded.guide_count, oa_references_json=excluded.oa_references_json, sort_order=excluded.sort_order;');
  lines.push('');

  lines.push('insert into dsa_company_sections (company_slug,id,name,sort_order,problem_count,track,description) values');
  lines.push((comp.sections || []).map(s => '(' + [
    sqlStr(slug), sqlStr(s.id), sqlStr(s.name), s.order, s.count, sqlStr(s.track || ''), sqlStr(s.description || '')
  ].join(',') + ')').join(',\n'));
  lines.push('on conflict (company_slug, id) do update set name=excluded.name, sort_order=excluded.sort_order, problem_count=excluded.problem_count, track=excluded.track, description=excluded.description;');
  lines.push('');

  lines.push('insert into dsa_company_categories (company_slug,id,name,prerequisites,problem_count,core_count,stretch_count) values');
  lines.push(comp.categories.map(c => '(' + [
    sqlStr(slug), c.order, sqlStr(c.name), sqlStr(c.prerequisites || ''), c.count, c.coreCount || 0, c.stretchCount || 0
  ].join(',') + ')').join(',\n'));
  lines.push('on conflict (company_slug, id) do update set name=excluded.name, prerequisites=excluded.prerequisites, problem_count=excluded.problem_count, core_count=excluded.core_count, stretch_count=excluded.stretch_count;');
  lines.push('');

  const compChunk = 60;
  for (let i = 0; i < comp.problems.length; i += compChunk) {
    const chunk = comp.problems.slice(i, i + compChunk);
    lines.push('insert into dsa_company_problems (id,company_slug,sheet_id,sort_order,topic_order,section,section_order,category_id,pattern,title,level,difficulty,track,platform,url,fallback_url,links_json,link_type,link_note,learning_objective,time_limit_minutes,study_day,scheduled_date,exercise_type) values');
    lines.push(chunk.map(p => {
      const cid = catMap.get(p.category);
      if (!cid) throw new Error('Unknown company category: ' + p.category);
      return '(' + [
        sqlStr(p.id),
        sqlStr(slug),
        sqlStr(p.sheetId || comp.id),
        p.order,
        p.topicOrder,
        sqlStr(p.section),
        p.sectionOrder,
        cid,
        sqlStr(p.pattern),
        sqlStr(p.title),
        sqlStr(p.level),
        sqlStr(p.difficulty || p.level),
        sqlStr(p.track),
        sqlStr(p.platform),
        sqlStr(p.url),
        sqlNullableStr(p.fallbackUrl || null),
        sqlStr(JSON.stringify(p.links || [])),
        sqlStr(p.linkType),
        sqlStr(p.linkNote || ''),
        sqlStr(p.learningObjective || ''),
        sqlNullableInt(p.timeLimitMinutes),
        sqlNullableInt(p.studyDay),
        sqlNullableStr(p.scheduledDate || null),
        sqlStr(p.exerciseType || 'Coding problem')
      ].join(',') + ')';
    }).join(',\n'));
    lines.push('on conflict (id) do update set company_slug=excluded.company_slug, sheet_id=excluded.sheet_id, sort_order=excluded.sort_order, topic_order=excluded.topic_order, section=excluded.section, section_order=excluded.section_order, category_id=excluded.category_id, pattern=excluded.pattern, title=excluded.title, level=excluded.level, difficulty=excluded.difficulty, track=excluded.track, platform=excluded.platform, url=excluded.url, fallback_url=excluded.fallback_url, links_json=excluded.links_json, link_type=excluded.link_type, link_note=excluded.link_note, learning_objective=excluded.learning_objective, time_limit_minutes=excluded.time_limit_minutes, study_day=excluded.study_day, scheduled_date=excluded.scheduled_date, exercise_type=excluded.exercise_type;');
    lines.push('');
  }
});

const seenCpPlatforms = new Set();
CP_SHEETS.forEach((entry, idx) => {
  const cp = JSON.parse(fs.readFileSync(entry.file, 'utf8'));
  const sheetId = cp.id;
  const catMap = new Map(cp.categories.map(c => [c.name, c.order]));

  if (!seenCpPlatforms.has(entry.platformSlug)) {
    seenCpPlatforms.add(entry.platformSlug);
    lines.push('insert into dsa_cp_platforms (slug,name,description,sort_order) values');
    lines.push('(' + [sqlStr(entry.platformSlug), sqlStr(entry.platformName), sqlStr(entry.platformDescription || ''), seenCpPlatforms.size].join(',') + ')');
    lines.push('on conflict (slug) do update set name=excluded.name, description=excluded.description, sort_order=excluded.sort_order;');
    lines.push('');
  }

  const mainProblems = cp.problems || [];
  const reserveProblems = cp.reserveProblems || [];
  const allProblems = [...mainProblems, ...reserveProblems];

  lines.push('insert into dsa_cp_sheets (id,platform_slug,slug,name,subtitle,description,level_definition,link_verification,total_count,reserve_count,candidate_count,sources_json,display_hints_json,sort_order) values');
  lines.push('(' + [
    sqlStr(sheetId),
    sqlStr(entry.platformSlug),
    sqlStr(entry.sheetSlug),
    sqlStr(entry.sheetName),
    sqlStr(cp.name || ''),
    sqlStr(cp.description || ''),
    sqlStr(cp.levelDefinition || ''),
    sqlStr(cp.linkVerification || ''),
    cp.counts?.total ?? mainProblems.length,
    cp.counts?.reserve ?? reserveProblems.length,
    cp.counts?.candidateBank ?? allProblems.length,
    sqlStr(JSON.stringify(cp.sources || [])),
    sqlStr(JSON.stringify(cp.displayHints || {})),
    idx + 1
  ].join(',') + ')');
  lines.push('on conflict (id) do update set platform_slug=excluded.platform_slug, slug=excluded.slug, name=excluded.name, subtitle=excluded.subtitle, description=excluded.description, level_definition=excluded.level_definition, link_verification=excluded.link_verification, total_count=excluded.total_count, reserve_count=excluded.reserve_count, candidate_count=excluded.candidate_count, sources_json=excluded.sources_json, display_hints_json=excluded.display_hints_json, sort_order=excluded.sort_order;');
  lines.push('');

  const sections = [...(cp.sections || [])];
  if (reserveProblems.length) {
    sections.push({
      id: 'reserve',
      name: 'Reserve',
      order: sections.length + 1,
      count: reserveProblems.length,
      track: 'Reserve practice',
      description: 'Extra reserve problems per rating band; excluded from primary 300-problem totals.',
      targetRating: null,
      isReserve: true
    });
  }

  lines.push('insert into dsa_cp_sections (sheet_id,id,name,sort_order,problem_count,track,description,target_rating,is_reserve) values');
  lines.push(sections.map(s => '(' + [
    sqlStr(sheetId),
    sqlStr(s.id),
    sqlStr(s.name),
    s.order,
    s.count,
    sqlStr(s.track || ''),
    sqlStr(s.description || ''),
    sqlNullableInt(s.targetRating),
    s.isReserve ? 1 : 0
  ].join(',') + ')').join(',\n'));
  lines.push('on conflict (sheet_id, id) do update set name=excluded.name, sort_order=excluded.sort_order, problem_count=excluded.problem_count, track=excluded.track, description=excluded.description, target_rating=excluded.target_rating, is_reserve=excluded.is_reserve;');
  lines.push('');

  lines.push('insert into dsa_cp_categories (sheet_id,id,name,rating,prerequisites,problem_count,reserve_count) values');
  lines.push(cp.categories.map(c => '(' + [
    sqlStr(sheetId),
    c.order,
    sqlStr(c.name),
    Number(c.rating),
    sqlStr(c.prerequisites || ''),
    c.count,
    c.reserveCount || 0
  ].join(',') + ')').join(',\n'));
  lines.push('on conflict (sheet_id, id) do update set name=excluded.name, rating=excluded.rating, prerequisites=excluded.prerequisites, problem_count=excluded.problem_count, reserve_count=excluded.reserve_count;');
  lines.push('');

  const cpChunk = 60;
  for (let i = 0; i < allProblems.length; i += cpChunk) {
    const chunk = allProblems.slice(i, i + cpChunk);
    lines.push('insert into dsa_cp_problems (id,sheet_id,sort_order,topic_order,section,section_order,category_id,pattern,title,level,difficulty,track,platform,url,links_json,link_type,link_note,learning_objective,time_limit_minutes,rating,codeforces_id,contest_id,problem_index,practice_mode,hide_pattern_by_default,selection_role,is_reserve) values');
    lines.push(chunk.map(p => {
      const cid = catMap.get(p.category);
      if (!cid) throw new Error('Unknown CP category: ' + p.category);
      const isRes = p.isReserve ? 1 : 0;
      const sortOrder = p.isReserve ? mainProblems.length + p.order : p.order;
      return '(' + [
        sqlStr(p.id),
        sqlStr(sheetId),
        sortOrder,
        p.topicOrder,
        sqlStr(p.section),
        p.sectionOrder,
        cid,
        sqlStr(p.pattern),
        sqlStr(p.title),
        sqlStr(p.level),
        sqlStr(p.difficulty || p.level),
        sqlStr(p.track),
        sqlStr(p.platform),
        sqlStr(p.url),
        sqlStr(JSON.stringify(p.links || [])),
        sqlStr(p.linkType),
        sqlStr(p.linkNote || ''),
        sqlStr(p.learningObjective || ''),
        sqlNullableInt(p.timeLimitMinutes),
        Number(p.rating),
        sqlStr(p.codeforcesId || ''),
        sqlNullableInt(p.contestId),
        sqlStr(p.problemIndex || ''),
        sqlStr(p.practiceMode || 'Guided'),
        p.hidePatternByDefault ? 1 : 0,
        sqlStr(p.selectionRole || ''),
        isRes
      ].join(',') + ')';
    }).join(',\n'));
    lines.push('on conflict (id) do update set sheet_id=excluded.sheet_id, sort_order=excluded.sort_order, topic_order=excluded.topic_order, section=excluded.section, section_order=excluded.section_order, category_id=excluded.category_id, pattern=excluded.pattern, title=excluded.title, level=excluded.level, difficulty=excluded.difficulty, track=excluded.track, platform=excluded.platform, url=excluded.url, links_json=excluded.links_json, link_type=excluded.link_type, link_note=excluded.link_note, learning_objective=excluded.learning_objective, time_limit_minutes=excluded.time_limit_minutes, rating=excluded.rating, codeforces_id=excluded.codeforces_id, contest_id=excluded.contest_id, problem_index=excluded.problem_index, practice_mode=excluded.practice_mode, hide_pattern_by_default=excluded.hide_pattern_by_default, selection_role=excluded.selection_role, is_reserve=excluded.is_reserve;');
    lines.push('');
  }
});

fs.writeFileSync('sql/setup.sql', lines.join('\n'));
console.log('Generated sql/setup.sql successfully.');

