const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  await page.setViewport({ width: 1920, height: 1080 });
  
  page.on('console', msg => {
    console.log(`[BROWSER CONSOLE] ${msg.text()}`);
  });
  
  page.on('requestfailed', request => {
    console.log(`[REQUEST FAILED] ${request.url()} - ${request.failure()?.errorText || 'unknown'}`);
  });
  page.on('response', response => {
    if (!response.ok()) {
      console.log(`[RESPONSE ERROR] ${response.url()} - ${response.status()}`);
    }
  });

  console.log("Fetching real auth token...");
  const response = await fetch('http://localhost:8080/api/v1/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'reservoir_engineer_user', password: 'reservoir_engineer_user_pass' })
  });
  const data = await response.json();
  const token = data.access_token;
  
  console.log("Navigating to Command Center...");
  await page.goto('http://localhost:3000');
  
  await page.evaluate((token) => {
      localStorage.setItem('orion_token', token);
  }, token);

  await page.reload();

  await new Promise(r => setTimeout(r, 6000));
  
  console.log("Taking screenshot before investigation...");
  await page.screenshot({ path: 'screenshot_before.png' });
  
  console.log("Running investigation...");
  
  await page.evaluate(() => {
     const wellInput = document.getElementById('well-id-input');
     const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
     nativeInputValueSetter.call(wellInput, '15/9-F-1 C');
     wellInput.dispatchEvent(new Event('input', { bubbles: true }));
     
     const qInput = document.getElementById('question-input');
     nativeInputValueSetter.call(qInput, 'What is the production rate of 15/9-F-1 C? Estimate it at 12000 bbl/day.');
     qInput.dispatchEvent(new Event('input', { bubbles: true }));

     const btn = document.getElementById('investigate-btn');
     btn.click();
  });

  console.log("Waiting 35 seconds for investigation SSE and fly-to...");
  await new Promise(r => setTimeout(r, 35000));
  
  console.log("Taking screenshot after investigation...");
  await page.screenshot({ path: 'screenshot_after.png' });

  await browser.close();
})();
