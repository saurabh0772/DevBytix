import * as icons from 'simple-icons';
import { mkdir, writeFile } from 'node:fs/promises';

await mkdir('public/logos', { recursive: true });
for (const [name, key] of Object.entries({
  leetcode: 'siLeetcode',
  gfg: 'siGeeksforgeeks',
  atcoder: 'siAtcoder',
  cses: 'siCses',
  code360: 'siNaukri',
  library: 'siLibrarychecker',
  google: 'siGoogle'
})) {
  const icon = icons[key];
  if (icon) await writeFile(`public/logos/${name}.svg`, icon.svg.replace('<svg ', `<svg fill="#${icon.hex}" `));
}
console.log('Frontend assets ready.');
