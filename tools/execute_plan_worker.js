// worker to simulate plan execution
const fs = require('fs');
const path = require('path');

function readPlanTitle(planPath) {
  try {
    const content = fs.readFileSync(planPath, 'utf8');
    const m = content.match(/# Plan\s+(\d+):\s*(.+)/i);
    return m ? m[2].trim() : path.basename(planPath);
  } catch (e) { return path.basename(planPath); }
}

async function main() {
  const planPath = process.argv[2];
  if (!planPath) {
    console.error('No plan path provided to worker');
    process.exit(1);
  }
  const title = readPlanTitle(planPath);
  // simulate work time
  const t = 250 + Math.floor(Math.random() * 600);
  await new Promise(resolve => setTimeout(resolve, t));
  console.log(`PLAN_EXECUTE: ${path.basename(planPath)} - ${title} completed in ${t}ms`);
  process.exit(0);
}

main();
