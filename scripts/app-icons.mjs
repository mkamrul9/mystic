import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {browserOptions} from '../tests/browser-runtime.js';
const browser=await chromium.launch(await browserOptions());
try{
 const mark=await readFile('src/assets/mystic-mark.svg','utf8');
 const draw=async(name,size,scale,background)=>{
  const page=await browser.newPage({viewport:{width:size,height:size},deviceScaleFactor:1});
  await page.setContent(`<style>html,body{margin:0;width:100%;height:100%;background:${background};}body{display:grid;place-items:center;}svg{display:block;width:${scale*100}%;height:${scale*100}%;}</style>${mark}`);
  await page.screenshot({path:`src/assets/${name}.png`,omitBackground:background==='transparent'});await page.close();
 };
 // Phones cut their own shape out of the 180 and maskable icons, so those fill the whole square.
 await draw('mystic-180',180,1,'#ff9b59');
 for(const size of [192,512])await draw(`mystic-${size}`,size,1,'transparent');
 await draw('mystic-maskable-512',512,.75,'#ff9b59');
}finally{await browser.close();}
