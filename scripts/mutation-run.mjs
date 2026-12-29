#!/usr/bin/env node
// Mutation run: change one token at a time in a throwaway copy, run test.js, print the changes no test noticed.
//   node scripts/mutation-run.mjs                 every target (about 2 minutes)
//   node scripts/mutation-run.mjs alarm.js        one target file
// The repo itself is never edited. A survivor is a hint, not a verdict: some changes make no difference.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const WORKERS = Math.max(1, Math.floor(os.availableParallelism() / 2));
const TARGETS = [ // [file, from this text, to this text]
  ['alarm.js'], ['functions/_middleware.js', 'const hit'], ['scripts/dawn-chrome.mjs', 'const SRC'],
  ['index.html', "(function () {\n  'use strict'", '</script>'], ['index.html', '<script>var b', '</script>']
];
const RULES = [[/===/g, '!=='], [/!==/g, '==='], [/&&/g, '||'], [/\|\|/g, '&&'], [/\btrue\b/g, 'false'], [/\bfalse\b/g, 'true'],
  [/ < /g, ' <= '], [/ <= /g, ' < '], [/ > /g, ' >= '], [/ >= /g, ' > '], [/\breturn;/g, ';'], [/ \+ 1\b/g, ' + 2'], [/ - /g, ' + '], [/if \(!/g, 'if ('],
  [/^[ \t]+(?!var|return|function|\/\/|\*|if|else|for|try|while|switch)[A-Za-z_.]+\(.*\);[ \t]*$/gm, ''], [/'[^'\n]{2,}'/g, "'MUT'"], [/\b\d{2,}\b/g, '7']];

const only = process.argv[2], mutants = [];
for (const [file, from, to] of TARGETS) {
  if (only && only !== file) continue;
  const s = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const a = from ? s.indexOf(from) : 0, b = to ? s.indexOf(to, a) : s.length;
  if (a < 0 || b < 0) { console.error('mutation-run: target text not found in ' + file); process.exit(2); }
  for (const [re, sub] of RULES) for (const m of s.matchAll(re)) {
    if (m.index < a || m.index >= b) continue;
    const start = s.lastIndexOf('\n', m.index) + 1, before = s.slice(start, m.index), line = s.slice(start).split('\n', 1)[0];
    if (/^\s*(\/\/|\/?\*)/.test(line) || /(^|\s)\/\/ /.test(before)) continue; // comment
    mutants.push({ file, s, at: m.index, was: m[0], sub, ln: s.slice(0, m.index).split('\n').length });
  }
}
if (!mutants.length) { console.error('mutation-run: no such target: ' + only); process.exit(2); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mutation-run-'));
const test = dir => new Promise(done => {
  const p = spawn(process.execPath, ['test.js'], { cwd: dir, stdio: 'ignore', timeout: 30000 });
  p.on('close', code => done(code === 0));
});
const sh = (cmd, args, cwd) => new Promise((done, fail) => spawn(cmd, args, { cwd, stdio: 'ignore' }).on('close', c => (c ? fail(new Error(cmd + ' ' + args[0] + ' failed')) : done())));
const survivors = [];
let next = 0, exit = 0;
try {
  await Promise.all(Array.from({ length: WORKERS }, async (_, i) => {
    const dir = path.join(tmp, String(i));
    fs.cpSync(ROOT, dir, { recursive: true, filter: f => !['.git', '.claude', '.codegraph', 'node_modules'].includes(path.relative(ROOT, f).split(path.sep)[0]) });
    await sh('git', ['init', '-q'], dir); await sh('git', ['add', '-A'], dir); // test.js reads git ls-files
    if (!(await test(dir))) throw new Error('test.js fails before any change; fix that first');
    while (next < mutants.length) {
      const m = mutants[next++], f = path.join(dir, m.file);
      fs.writeFileSync(f, m.s.slice(0, m.at) + m.sub + m.s.slice(m.at + m.was.length));
      if (await test(dir)) survivors.push(m);
      fs.writeFileSync(f, m.s);
    }
  }));
  survivors.sort((x, y) => x.file.localeCompare(y.file) || x.at - y.at)
    .forEach(m => console.log(`${m.file}:${m.ln} [${m.was.trim().slice(0, 90)}] -> [${m.sub}]`));
  console.log(`mutants ${mutants.length}, survived ${survivors.length}`);
} catch (e) { console.error('mutation-run: ' + e.message); exit = 1; } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
process.exit(exit);
