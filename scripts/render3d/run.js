const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const out = process.argv[2]; const jobs = JSON.parse(process.argv[3]);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.goto('http://localhost:8790/index.html');
  await p.waitForFunction(() => window.ready === true, null, { timeout: 20000 });
  for (const j of jobs) {
    const url = await p.evaluate((job) => window.renderJob(job), j);
    fs.writeFileSync(`${out}/${j.name}.png`, Buffer.from(url.split(',')[1], 'base64'));
    console.log('ok', j.name);
  }
  await b.close();
})();
