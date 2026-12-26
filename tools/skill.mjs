#!/usr/bin/env node
/* Assemble the Claude skill from dist/, templates/, cli/ and skill/, then install it.
   node tools/skill.mjs [--no-install]   -> skills/jk-design/ (committed, installable from GitHub) , build/jk-design.zip , ~/.claude/skills/jk-design */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { ROOT } from './build.mjs';
const out = path.join(ROOT, 'skills/jk-design'), R = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist/registry.json')));
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(ROOT, 'skill'), out, { recursive: true }); fs.cpSync(path.join(ROOT, 'dist'), path.join(out, 'dist'), { recursive: true }); fs.cpSync(path.join(ROOT, 'templates'), path.join(out, 'templates'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'cli/gyeol.mjs'), path.join(out, 'gyeol.mjs'));
const use = { css: (i) => '.gy-' + i.name, element: (i) => `<gy-${i.name}>`, behavior: (i) => 'data-gy-' + i.name, fx: () => 'gy-fx', chart: () => 'gy-chart', media: () => 'gy-media', asset: () => 'css' };
let md = `# 전체 항목 ${R.items.length}개\n\n자세한 사용법은 \`gyeol.mjs show <이름>\`.\n`; for (const c of [...new Set(R.items.map((i) => i.category))]) md += `\n## ${c}\n` + R.items.filter((i) => i.category === c).map((i) => `- **${i.name}** (${use[i.kind](i)}) ${i.title}: ${i.summary}`).join('\n') + '\n';
fs.writeFileSync(path.join(out, 'references/index.md'), md);
/* DESIGN.md: {{theme.mode.token}} -> the resolved value, so the guide never drifts from the tokens */
const T = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist/tokens.json'))).themes, dm = path.join(out, 'DESIGN.md');
fs.writeFileSync(dm, fs.readFileSync(dm, 'utf8').replace(/\{\{([\w-]+)\.(\w+)\.([\w-]+)\}\}/g, (m, t, mode, k) => { const v = T[t]?.[mode]?.[k]; if (!v) throw new Error('DESIGN.md: unknown token ' + m); return v; }));
const zip = path.join(ROOT, 'build/jk-design.zip'); fs.mkdirSync(path.dirname(zip), { recursive: true }); fs.rmSync(zip, { force: true }); execFileSync('python3', ['-c', 'import shutil,sys; shutil.make_archive(sys.argv[1][:-4],"zip",sys.argv[2],"jk-design")', zip, path.join(ROOT, 'skills')]);
console.log(`${out}\n${zip} ${(fs.statSync(zip).size / 1048576).toFixed(1)} MB`);
if (!process.argv.includes('--no-install')) { const to = path.join(os.homedir(), '.claude/skills/jk-design'); if (fs.existsSync(to) && !fs.existsSync(path.join(to, 'gyeol.mjs'))) throw new Error(to + ' is not a Gyeol skill; left untouched'); fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(out, to, { recursive: true }); console.log('installed ' + to); }
