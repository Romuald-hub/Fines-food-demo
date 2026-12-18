const { test, expect } = require('@playwright/test');
for (const width of [320,360,390,430,768,1024,1440]) {
 test(\`mobile and desktop layout at \${width}px\`, async ({page}) => {
  await page.setViewportSize({width,height:900}); await page.goto('/');
  await expect(page.locator('header .logo')).toBeVisible();
  await expect(page.locator('header .cartbtn')).toBeVisible();
  const r=await page.evaluate(()=>({
   viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,
   logo:document.querySelector('header .logo').getBoundingClientRect().toJSON(),
   cart:document.querySelector('header .cartbtn').getBoundingClientRect().toJSON(),
   nav:getComputedStyle(document.querySelector('header nav')).display,
   links:[...document.querySelectorAll('header nav a.link')].map(a=>({display:getComputedStyle(a).display,rect:a.getBoundingClientRect().toJSON()}))
  }));
  expect(r.scroll,JSON.stringify(r)).toBeLessThanOrEqual(r.viewport+1);
  expect(r.logo.left).toBeGreaterThanOrEqual(8);
  expect(r.cart.right).toBeLessThanOrEqual(r.viewport-3);
  for(const a of r.links){expect(a.display).not.toBe('none');expect(a.rect.left).toBeGreaterThanOrEqual(0);expect(a.rect.right).toBeLessThanOrEqual(r.viewport+1);}
  if(width<=760){expect(r.nav).toBe('grid');expect(r.logo.right).toBeLessThanOrEqual(r.cart.left+1);}
  for(const section of ['menu','order','contact']){
   await page.locator('header nav a[data-v="'+section+'"]').click();
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
   expect(overflow).toBeLessThanOrEqual(1);
  }
 });
}