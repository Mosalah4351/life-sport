#!/usr/bin/env node
// Simple prior-phases gap detector for GSD Next workflow
// Reads .planning/STATE.md and scans .planning/phases/* directories for incomplete work
// Output: JSON on stdout
// Structure: { "hasGaps": boolean, "gaps": [ { "type": string, "phase": number, "name": string, "details": string } ], "report": string }

const fs = require('fs');
const path = require('path');

function readFile(p) {
  try {
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  } catch (e) {
    return '';
  }
}

function getCurrentPhase(statePath) {
  const s = readFile(statePath);
  // Try to parse phase from STATE.md frontmatter, or fallback to current_position
  const phaseMatch = s.match(/Phase:\s*(\d+)/i);
  if (phaseMatch) return parseInt(phaseMatch[1], 10);
  // Fallback: default to 1
  return 1;
}

function hasFile(dir, patterns) {
  try {
    const items = fs.readdirSync(dir);
    return items.filter(i => patterns.some(p => i.endsWith(p))).length > 0;
  } catch (e) {
    return false;
  }
}

function collectPhases(baseDir) {
  const phases = [];
  if (!fs.existsSync(baseDir)) return phases;
  const entries = fs.readdirSync(baseDir, { withFileTypes: true });
  for (const e of entries) {
    if (e.isDirectory()) {
      // Expect folder named like 01-auth-security-foundation
      const m = e.name.match(/^([0-9]{2})-(.+)$/);
      if (m) {
        phases.push({ number: parseInt(m[1], 10), slug: m[2], dir: path.join(baseDir, e.name) });
      }
    }
  }
  return phases.sort((a,b)=>a.number-b.number);
}

function main() {
  const ROOT = path.resolve(__dirname, '..');
  const STATE_PATH = path.resolve(ROOT, '.planning', 'STATE.md');
  const PHASES_BASE = path.resolve(ROOT, '.planning', 'phases');

  const currentPhaseNum = getCurrentPhase(STATE_PATH);
  const phases = collectPhases(PHASES_BASE);

  const gaps = [];
  // Inspect prior phases (phases with number < currentPhaseNum)
  for (const p of phases) {
    if (p.number >= currentPhaseNum) continue;
    const dir = p.dir;
    const hasPlan = hasFile(dir, ['PLAN.md']);
    const hasSummary = hasFile(dir, ['SUMMARY.md', 'PLAN-SUMMARY.md']);
    const hasContextOrResearch = hasFile(dir, ['01-CONTEXT.md', 'RESEARCH.md', '01-RESEARCH.md', '01-DISCUSSION-LOG.md']);

    // Gap: Phase discussed but no plan yet
    if (!hasPlan && hasContextOrResearch) {
      gaps.push({ type: 'no-plan-after-discussion', phase: p.number, name: p.slug, details: 'Phase has discussion/context but no PLAN.md' });
      continue;
    }

    // Gap: Phase has a plan but no summary yet
    if (hasPlan && !hasSummary) {
      gaps.push({ type: 'plan-without-summary', phase: p.number, name: p.slug, details: 'PLAN.md exists but SUMMARY.md is missing' });
      continue;
    }

    // Gap: If a plan exists and there is a VERIFICATION.md that indicates failure (best-effort)
    const verPath = path.join(dir, 'PLAN.md');
    if (hasPlan) {
      // crude heuristic: if a VERIFICATION.md exists and contains FAIL/ERROR, treat as gap
      const verFiles = [];
      const items = fs.readdirSync(dir, { withFileTypes: true });
      for (const it of items) {
        if (it.isFile() && it.name.toUpperCase().includes('VERIFICATION')) verFiles.push(it.name);
      }
      if (verFiles.length > 0) {
        const verContent = readFile(path.join(dir, verFiles[0]));
        if (verContent && /FAILED|ERROR|ISSUES/gm.test(verContent)) {
          gaps.push({ type: 'verification-failure', phase: p.number, name: p.slug, details: 'Existing PLAN(s) have verification failures' });
        }
      }
    }
  }

  const hasGaps = gaps.length > 0;
  const reportLines = gaps.map(g => `- Phase ${g.phase} (${g.name}): ${g.details}`).join('\n');
  const output = {
    hasGaps,
    gaps,
    report: reportLines
  };
  console.log(JSON.stringify(output));
}

if (require.main === module) {
  main();
}
