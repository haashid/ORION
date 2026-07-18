const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  page.on('console', msg => {
    console.log(`[BROWSER CONSOLE] ${msg.type()}: ${msg.text()}`);
  });
  page.on('response', response => {
    if (!response.ok()) {
      console.log(`[RESPONSE ERROR] ${response.url()} - ${response.status()}`);
    }
  });
  page.on('pageerror', err => {
    console.log(`[PAGE ERROR] ${err.toString()}`);
  });
  
  console.log("Fetching real auth token...");
  const response = await fetch('http://localhost:8080/api/v1/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'orion_admin', password: 'orion_admin_pass' })
  });
  const data = await response.json();
  const token = data.access_token;
  
  await page.goto('http://localhost:3000');
  await page.evaluate((token) => {
      localStorage.setItem('orion_token', token);
  }, token);

  console.log("Navigating to Mission Control...");
  await page.goto('http://localhost:3000/mission-control');

  await new Promise(r => setTimeout(r, 6000));
  await page.screenshot({ path: 'map_screenshot.png' });

  await browser.close();
})();
