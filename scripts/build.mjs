import * as icons from 'simple-icons';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';

await mkdir('public/logos', { recursive: true });
for (const [name, key] of Object.entries({
  leetcode: 'siLeetcode',
  gfg: 'siGeeksforgeeks',
  atcoder: 'siAtcoder',
  cses: 'siCses',
  code360: 'siNaukri',
  library: 'siLibrarychecker',
  codeforces: 'siCodeforces',
  hackerrank: 'siHackerrank',
  google: 'siGoogle'
})) {
  const icon = icons[key];
  if (icon) await writeFile(`public/logos/${name}.svg`, icon.svg.replace('<svg ', `<svg fill="#${icon.hex}" `));
}
await copyFile('src/worker.mjs', 'public/_worker.js');
await writeFile('public/_routes.json', JSON.stringify({ version: 1, include: ['/api/*'], exclude: [] }, null, 2) + '\n');
console.log('Frontend assets and Pages worker ready.');
