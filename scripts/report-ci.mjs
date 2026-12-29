// Render the CI coverage and mutation reports as Markdown for $GITHUB_STEP_SUMMARY.
//
// Usage:
//   node scripts/report-ci.mjs astronomy coverage >> "$GITHUB_STEP_SUMMARY"
//   node scripts/report-ci.mjs astronomy mutation >> "$GITHUB_STEP_SUMMARY"

import { existsSync, readFileSync } from "node:fs";

const [workspace, kind] = process.argv.slice(2);
if (
  !["astronomy", "ephemerides"].includes(workspace) ||
  !["coverage", "mutation"].includes(kind)
) {
  console.error(
    "usage: report-ci.mjs <astronomy|ephemerides> <coverage|mutation>",
  );
  process.exit(1);
}

const base = `js/${workspace}`;
const coveragePath = `${base}/coverage/coverage-summary.json`;
const mutationPath = `${base}/reports/mutation.json`;

function renderCoverage(summary) {
  const total = summary.total;
  const row = (key, label) =>
    `| ${label} | ${total[key].pct}% | ${total[key].covered}/${total[key].total} |`;
  return [
    `## Coverage (${workspace})`,
    "",
    "Report only: no threshold fails this job.",
    "",
    "| Metric | Percent | Covered |",
    "|---|---|---|",
    row("lines", "Lines"),
    row("statements", "Statements"),
    row("functions", "Functions"),
    row("branches", "Branches"),
  ].join("\n");
}

function renderMutation(report) {
  const counts = {};
  let total = 0;
  for (const entry of Object.values(report.files ?? {})) {
    for (const mutant of entry.mutants ?? []) {
      counts[mutant.status] = (counts[mutant.status] ?? 0) + 1;
      total += 1;
    }
  }
  const detected = (counts.Killed ?? 0) + (counts.Timeout ?? 0);
  const score = total ? (100 * detected) / total : 0;
  const lines = [
    `## Mutation testing (${workspace})`,
    "",
    "Report only: a low score does not fail this job.",
    "",
    "| | Mutants |",
    "|---|---|",
    `| Total | ${total} |`,
  ];
  for (const status of [
    "Killed",
    "Survived",
    "NoCoverage",
    "Timeout",
    "RuntimeError",
    "CompileError",
    "Ignored",
  ]) {
    if (counts[status]) lines.push(`| ${status} | ${counts[status]} |`);
  }
  lines.push(
    `| **Score** | **${score.toFixed(2)}%** (killed + timeout / all) |`,
  );
  return lines.join("\n");
}

if (kind === "coverage") {
  if (!existsSync(coveragePath)) {
    console.log(
      `## Coverage (${workspace})\n\nNo coverage summary was produced.`,
    );
  } else {
    console.log(renderCoverage(JSON.parse(readFileSync(coveragePath, "utf8"))));
  }
} else if (!existsSync(mutationPath)) {
  console.log(
    `## Mutation testing (${workspace})\n\nNo mutation report was produced.`,
  );
} else {
  console.log(renderMutation(JSON.parse(readFileSync(mutationPath, "utf8"))));
}
