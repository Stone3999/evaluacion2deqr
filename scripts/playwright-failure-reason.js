const fs = require('node:fs');

function extractFailureReason(report) {
  const failures = [];

  function visitSuite(suite, parentTitles = []) {
    const suiteTitles = suite.title ? [...parentTitles, suite.title] : parentTitles;
    for (const spec of suite.specs || []) {
      const title = [...suiteTitles, spec.title].filter(Boolean).join(' > ');
      for (const test of spec.tests || []) {
        for (const result of test.results || []) {
          if (!['failed', 'timedOut', 'interrupted'].includes(result.status)) continue;
          const error = result.errors?.find((item) => item.message)?.message;
          failures.push(`${title}: ${error || result.status}`);
        }
      }
    }
    for (const child of suite.suites || []) visitSuite(child, suiteTitles);
  }

  for (const suite of report.suites || []) visitSuite(suite);
  return failures.join(' | ').replace(/\s+/g, ' ').slice(0, 1500);
}

if (require.main === module) {
  try {
    const report = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
    const reason = extractFailureReason(report);
    console.log(reason || 'Playwright failed without a test-level error; see GitHub Actions logs.');
  } catch (error) {
    console.error(`Could not read Playwright JSON report: ${error.message}`);
    console.log('Playwright failed and its JSON report was unavailable; see GitHub Actions logs.');
  }
}

module.exports = { extractFailureReason };
