/**
 * S3-M2 — Patient Search & Status Filtering
 * Cases: S3-SEL-11 … S3-SEL-20
 */
const {
  By, assert, SEED,
  createDriver, testIdFromTitle, takeScreenshot, waitFor, waitVisible, click, getText, bodyText,
  apiLogin, createPatient, setPatientStatus, uniquePhone,
} = require('../../helpers');
const {
  openPatientsList, tableRows, rowCells, waitRows, typeSearch, clickFilter, waitEmptySearch, waitPathMatches, jsValue, jsExists,
} = require('./s3-helpers');

describe('S3-M2 Patient Search & Status Filtering — Selenium', function () {
  let driver;
  let currentId;
  let tag;
  let fA;
  let fB;
  let fC;
  let fD;
  let fTrans;

  const names = () => [fA, fB, fC, fD].map((f) => f.name);

  before(async function () {
    const admin = await apiLogin(SEED.admin);
    const token = admin.token;
    tag = `S3Q${Date.now().toString(36).toUpperCase()}`;
    fA = await createPatient({
      name: `${tag} Alpha`, age: 31, job: 'Accountant', address: 'Cairo',
      referringDoctor: 'Dr. S3 Therapist', injuryDescription: 'S3 knee injury', selfPayPrice: 200,
    }, token);
    fB = await createPatient({ name: `${tag} Bravo`, age: 28, selfPayPrice: 150 }, token);
    fC = await createPatient({ name: `${tag} Charlie`, age: 35, selfPayPrice: 175 }, token);
    fD = await createPatient({ name: `${tag} Echo`, age: 40, selfPayPrice: 160 }, token);
    const hold = await setPatientStatus(fB.id, 'on_hold', token);
    const disch = await setPatientStatus(fC.id, 'discharged', token);
    if (hold.status !== 200 || disch.status !== 200) {
      throw new Error(`status fixture setup failed: ${hold.status}/${disch.status}`);
    }
  });

  beforeEach(async function () {
    currentId = testIdFromTitle(this.currentTest.title);
    driver = await createDriver(currentId);
  });

  afterEach(async function () {
    await takeScreenshot(driver, currentId);
    if (driver) await driver.quit();
  });

  function ourRow(cells, fixture) {
    return cells.find((c) => (c[0] || '').includes(fixture.name));
  }

  it('S3-SEL-11 Patients list renders controls/stats and our fixture row with all table columns', async function () {
    await openPatientsList(driver, SEED.admin);
    assert.strictEqual(await getText(driver, 'h1'), 'Patients');
    const placeholder = await driver.executeScript("return document.getElementById('input-patient-search').placeholder;");
    assert.strictEqual(placeholder, 'Search by name or phone…');
    for (const tab of ['All', 'Active', 'Inactive', 'Suspended']) {
      assert.ok(await waitVisible(driver, By.xpath(`//button[normalize-space()='${tab}']`)), `filter tab ${tab} missing`);
    }
    const text = await bodyText(driver);
    for (const label of ['Total Patients', 'Avg Sessions']) {
      assert.ok(text.includes(label), `stat label ${label} missing`);
    }
    assert.ok(await waitVisible(driver, By.id('btn-register-patient')), 'register button should be visible for admin');

    await typeSearch(driver, tag);
    await waitRows(driver, (cells) => cells.length === 4 && !!ourRow(cells, fA), 'fixture rows did not render');
    const cells = await rowCells(driver);
    const row = ourRow(cells, fA);
    assert.ok(row, 'Alpha fixture row missing');
    assert.strictEqual(row.length, 8, 'desktop table should have 8 columns');
    // [patient(name+phone), id, age, diagnosis, therapist, sessions, plan, status]
    assert.ok(row[0].includes(fA.name), 'patient cell should include name');
    assert.ok(row[0].includes(fA.phone), 'patient cell should include phone');
    assert.ok(/^PT-\d{4}-\d{4}$/.test(row[1]), `patient ID format unexpected: ${row[1]}`);
    assert.strictEqual(row[2], '31');
    assert.strictEqual(row[3], 'S3 knee injury');
    assert.strictEqual(row[4], 'Dr. S3 Therapist');
    assert.strictEqual(row[5], '0');
    assert.strictEqual(row[6], 'Standard');
    assert.strictEqual(row[7], 'Active');

    const rowB = ourRow(cells, fB);
    const rowC = ourRow(cells, fC);
    const rowD = ourRow(cells, fD);
    assert.strictEqual(rowB[7], 'Suspended');
    assert.strictEqual(rowC[7], 'Inactive');
    assert.strictEqual(rowD[7], 'Active');
  });

  it('S3-SEL-12 Name search is case-insensitive substring', async function () {
    await openPatientsList(driver, SEED.admin);
    await typeSearch(driver, `${tag.toLowerCase()} ALPHA`);
    await waitRows(driver, (cells) => cells.length === 1 && !!ourRow(cells, fA), 'single Alpha fixture not returned');
    const only = await rowCells(driver);
    assert.strictEqual(only.length, 1);
    assert.ok(only[0][0].includes(fA.name));
    for (const f of [fB, fC, fD]) assert.strictEqual(ourRow(only, f), undefined);

    await typeSearch(driver, tag);
    await waitRows(driver, (cells) => cells.length === 4 && names().every((n) => cells.some((c) => c[0].includes(n))), 'tag search did not return all four fixtures');
    const all = await rowCells(driver);
    assert.strictEqual(all.length, 4);
    for (const c of all) assert.ok(c[0].includes(tag), 'every result should contain the tag');
  });

  it('S3-SEL-13 Phone search matches full number and partial digits', async function () {
    await openPatientsList(driver, SEED.admin);
    await typeSearch(driver, fB.phone);
    await waitRows(driver, (cells) => cells.length === 1 && !!ourRow(cells, fB), 'full phone search did not return Bravo only');
    const full = await rowCells(driver);
    assert.strictEqual(full.length, 1);
    assert.ok(full[0][0].includes(fB.name) && full[0][0].includes(fB.phone));

    const partial = fC.phone.slice(1); // 10 of 11 digits: still a partial fragment
    await typeSearch(driver, partial);
    await waitRows(driver, (cells) => cells.length === 1 && !!ourRow(cells, fC), 'partial phone search did not return Charlie only');
    const part = await rowCells(driver);
    assert.strictEqual(part.length, 1);
    assert.ok(part[0][0].includes(fC.name) && part[0][0].includes(fC.phone));
    assert.ok(!part[0][0].includes(fA.name));
  });

  it('S3-SEL-14 Regex metacharacters in search are treated literally', async function () {
    await openPatientsList(driver, SEED.admin);
    // Baseline: plain tag returns the 4 fixtures
    await typeSearch(driver, tag);
    await waitRows(driver, (cells) => cells.length === 4, 'baseline tag search did not return 4 fixtures');

    // '^tag' as a regex would anchor-match all 4 fixtures; literally it matches none
    await typeSearch(driver, `^${tag}`);
    await waitEmptySearch(driver);
    assert.strictEqual(await tableRows(driver), 0);

    await typeSearch(driver, tag);
    await waitRows(driver, (cells) => cells.length === 4, 'tag search did not return to 4 fixtures');

    // 'tag.*' as a regex would match all 4 fixtures; literally it matches none
    await typeSearch(driver, `${tag}.*`);
    await waitEmptySearch(driver);
    assert.strictEqual(await tableRows(driver), 0);
  });

  it('S3-SEL-15 Search is not trimmed for whitespace and does not match non-name/phone fields', async function () {
    await openPatientsList(driver, SEED.admin);
    await typeSearch(driver, ` ${tag}`); // leading space: names start with the tag, so no match
    await waitEmptySearch(driver);

    await typeSearch(driver, `${tag} `); // trailing space: all 4 names are "<tag> <name>"
    await waitRows(driver, (cells) => cells.length === 4 && names().every((n) => cells.some((c) => c[0].includes(n))), 'trailing-space search did not return 4 fixtures');

    // Injury description / doctor / job are not searched
    await typeSearch(driver, 'S3 knee injury');
    await waitEmptySearch(driver);
    await typeSearch(driver, 'Dr. S3 Therapist');
    await waitEmptySearch(driver);
    await typeSearch(driver, 'Accountant');
    await waitEmptySearch(driver);
  });

  it('S3-SEL-16 Active tab shows only active patients and includes our active fixtures', async function () {
    await openPatientsList(driver, SEED.admin);
    await clickFilter(driver, 'Active');
    await waitRows(driver, (cells) =>
      cells.length > 0 &&
      cells.every((c) => c[7] === 'Active') &&
      !!ourRow(cells, fA) && !!ourRow(cells, fD) &&
      !ourRow(cells, fB) && !ourRow(cells, fC),
    'Active filter results incorrect');
  });

  it('S3-SEL-17 Suspended tab maps to on_hold and shows only suspended patients', async function () {
    await openPatientsList(driver, SEED.admin);
    await clickFilter(driver, 'Suspended');
    await waitRows(driver, (cells) =>
      cells.length > 0 &&
      cells.every((c) => c[7] === 'Suspended') &&
      !!ourRow(cells, fB) && !ourRow(cells, fA) && !ourRow(cells, fC) && !ourRow(cells, fD),
    'Suspended filter results incorrect');
  });

  it('S3-SEL-18 Inactive tab maps to discharged and shows only inactive patients', async function () {
    await openPatientsList(driver, SEED.admin);
    await clickFilter(driver, 'Inactive');
    await waitRows(driver, (cells) =>
      cells.length > 0 &&
      cells.every((c) => c[7] === 'Inactive') &&
      !!ourRow(cells, fC) && !ourRow(cells, fA) && !ourRow(cells, fB) && !ourRow(cells, fD),
    'Inactive filter results incorrect');
  });

  it('S3-SEL-19 Search text and status tab combine with AND semantics', async function () {
    await openPatientsList(driver, SEED.admin);
    await typeSearch(driver, tag);
    await waitRows(driver, (cells) => cells.length === 4, 'tag search did not return 4 fixtures');

    await clickFilter(driver, 'Active');
    await waitRows(driver, (cells) =>
      cells.length === 2 &&
      cells.every((c) => c[7] === 'Active') &&
      !!ourRow(cells, fA) && !!ourRow(cells, fD),
    'tag + Active did not return Alpha & Echo only');

    await clickFilter(driver, 'Suspended');
    await waitRows(driver, (cells) => cells.length === 1 && !!ourRow(cells, fB) && cells[0][7] === 'Suspended', 'tag + Suspended did not return Bravo only');

    await clickFilter(driver, 'Inactive');
    await waitRows(driver, (cells) => cells.length === 1 && !!ourRow(cells, fC) && cells[0][7] === 'Inactive', 'tag + Inactive did not return Charlie only');

    await clickFilter(driver, 'All');
    await waitRows(driver, (cells) => cells.length === 4, 'tag + All did not restore 4 fixtures');
  });

  it('S3-SEL-20 Unknown search shows empty state and the clear button resets the search', async function () {
    await openPatientsList(driver, SEED.admin);
    await typeSearch(driver, `zzz${tag}zzz`);
    await waitEmptySearch(driver);
    assert.strictEqual(await tableRows(driver), 0);
    assert.ok((await bodyText(driver)).includes('No patients match your search'));

    const clearBtn = await waitVisible(driver, By.css('div.relative.flex-1 > button'));
    // A global toast (balance/absence alerts from parallel suites) can overlay the top-right button; dispatch the click on the element itself.
    await driver.executeScript('arguments[0].click();', clearBtn);
    await waitFor(driver, async () => (await jsValue(driver, '#input-patient-search')) === '', 'clear button did not empty search input');
    await waitRows(driver, (cells) => cells.length > 0 && names().every((n) => cells.some((c) => c[0].includes(n))), 'clearing search did not restore fixture rows');
    await waitFor(driver, async () => !(await bodyText(driver)).includes('No patients match your search'), 'empty state did not disappear after clear');
  });
});
