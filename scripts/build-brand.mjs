// Draws every logo file from src/utils/Brand.js, so they cannot drift apart.
import { writeFile } from 'node:fs/promises';
import { markShapes, wordShapes, spark } from '../src/utils/Brand.js';
const tagline = 'Files, hand to hand.';
await writeFile('src/assets/mystic-mark.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><title>Mystic</title>${markShapes()}</svg>\n`);
await writeFile('src/assets/mystic-logo.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="80" viewBox="0 0 300 80"><title>Mystic</title>${markShapes()}<g transform="translate(98 1) scale(1.200)">${wordShapes('#fff6ea', '#ff9b59')}</g></svg>\n`);
await writeFile('docs/images/mystic-banner.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="350" viewBox="0 0 1200 350" role="img" aria-labelledby="title desc">
<title id="title">Mystic</title><desc id="desc">${tagline} Private, resumable, verified.</desc>
<rect width="1200" height="350" rx="24" fill="#1b1826"/>
<g transform="translate(64 60)">${markShapes()}</g><g transform="translate(166 58) scale(1.360)">${wordShapes('#fff6ea', '#ff9b59')}</g>
<text x="62" y="224" font-family="ui-rounded,'Segoe UI',Arial,sans-serif" font-size="50" font-weight="700" letter-spacing="-1.500" fill="#fff6ea">${tagline}</text>
<text x="64" y="276" font-family="'Segoe UI',Arial,sans-serif" font-size="25" fill="#b9b2c4">Private. Resumable. Verified.</text>
<g fill="none" stroke-width="42" stroke-linecap="round"><path d="M762 390V214a66 66 0 0 1 132 0v176" stroke="#ff9b59"/><path d="M990 390V214a66 66 0 0 1 132 0v176" stroke="#fff6ea"/></g>
<path d="M828 104C872 26 1012 26 1056 104" fill="none" stroke="#6d6480" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 15"/>${spark(942, 47, 30, 'fill="#ffd27d"')}
</svg>\n`);
console.log('Logo files drawn from src/utils/Brand.js.');
