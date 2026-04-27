#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

function parseFrontMatter(text) {
  const fm = {};
  const frontStart = text.indexOf('---');
  if (frontStart !== 0) return { fm: null, body: text };
  // find ending '---'
  const second = text.indexOf('---', frontStart + 3);
  if (second <= frontStart) return { fm: null, body: text };
  const block = text.substring(frontStart + 3, second).trim();
  const lines = block.split(/\r?\n/);
  for (const line of lines) {
    const t = line.trim();
    if (!t) continue;
    const idx = t.indexOf(':');
    if (idx > -1) {
      const key = t.substring(0, idx).trim();
      const val = t.substring(idx + 1).trim();
      if (val.startsWith('[') && val.endsWith(']')) {
        const items = val.substring(1, val.length - 1).split(',').map(s => s.trim()).filter(s => s.length>0);
        fm[key] = items;
      } else if (/^\d+$/.test(val)) {
        fm[key] = parseInt(val, 10);
      } else {
        fm[key] = val;
      }
    }
  }
  const body = text.substring(second + 3);
  return { fm, body };
}

function extractPlanTitle(planContent) {
  const m = planContent.match(/# Plan\s+(\d+):\s*(.*)/i);
  if (m) return { planNo: m[1], title: m[2].trim() };
  return null;
}

function findPlanFiles(phaseRoot) {
  const plans = [];
  if (fs.existsSync(phaseRoot) && fs.statSync(phaseRoot).isDirectory()) {
    const ents = fs.readdirSync(phaseRoot, { withFileTypes: true });
    for (const en of ents) {
      if (en.isFile() && en.name.match(/^[0-9]{2}-PLAN\.md$/)) {
        plans.push(path.join(phaseRoot, en.name));
      }
    }
    for (const en of ents) {
      if (en.isDirectory()) {
        const subdir = path.join(phaseRoot, en.name);
        const subPlans = findPlanFiles(subdir);
        plans.push(...subPlans);
      }
    }
  }
  return plans;
}

async function executePlan(planPath) {
  return new Promise((resolve, reject) => {
    const worker = spawn(process.execPath, [path.resolve(__dirname, 'execute_plan_worker.js'), planPath], { stdio: 'inherit' });
    worker.on('error', reject);
    worker.on('close', (code) => resolve({ planPath, code }));
  });
}

async function main() {
  const argv = process.argv.slice(2);
  let waveFilter = null;
  const waveIdx = argv.indexOf('--wave');
  if (waveIdx !== -1 && argv.length > waveIdx + 1) {
    const w = parseInt(argv[waveIdx + 1], 10);
    if (!isNaN(w)) waveFilter = w;
  }
  const phaseRoot = process.cwd();
  const planPaths = findPlanFiles(phaseRoot);

  const plans = [];
  for (const p of planPaths) {
    try {
      const content = fs.readFileSync(p, 'utf8');
      const { fm, body } = parseFrontMatter(content);
      let wave = fm && fm.wave ? fm.wave : 1;
      const titleInfo = extractPlanTitle(body);
      const planNo = titleInfo ? titleInfo.planNo : path.basename(p).split('-')[0];
      const title = titleInfo ? titleInfo.title : '';
      plans.push({ path: p, wave, planNo, title });
    } catch (e) {
      // ignore unreadable plan
    }
  }

  const waves = {};
  for (const pl of plans) {
    const w = pl.wave;
    if (!waves[w]) waves[w] = [];
    waves[w].push(pl);
  }
  const waveNumbers = Object.keys(waves).map(n => parseInt(n, 10)).sort((a,b)=>a-b);

  for (const w of waveNumbers) {
    if (waveFilter !== null && w !== waveFilter) continue;
    const items = waves[w] || [];
    if (items.length === 0) continue;
    console.log(`Executing Wave ${w} with ${items.length} plan(s)`);
    const execs = items.map(it => executePlan(it.path));
    const results = await Promise.all(execs);
    results.forEach(res => {
      console.log(`Plan ${path.basename(res.planPath)} finished with code ${res.code}`);
    });
  }

  console.log('Execute-phase: wave execution complete.');
}

main().catch(err => {
  console.error('Execute-phase failed:', err);
  process.exit(1);
});
