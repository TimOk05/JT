import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import dictionary from 'dictionary-en-gb';
import nspell from 'nspell';
import writeGood from 'write-good';

const spelling = nspell(dictionary);
for (const word of ['JT', 'HQ', 'Northfields', 'Instagram', 'locs', 'line-up', 'line-ups', 'shape-up', 'shape-ups', 'walk-ins', 'close-up', "JT’s", "JT's"]) spelling.add(word);

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto(pathToFileURL(process.cwd() + '/dist/index.html').href);
  const lines = await page.evaluate(() => {
    const selectors = 'h1,h2,h3,p,a,button,figcaption,label,option,address,textarea,input,img';
    return [...document.querySelectorAll(selectors)].flatMap(node => [
      node.innerText?.trim(), node.getAttribute('aria-label'), node.getAttribute('placeholder'), node.getAttribute('alt')
    ]).filter(Boolean);
  });
  const app = await readFile('app.js', 'utf8');
  lines.push(...Array.from(app.matchAll(/(?:textContent = |setCustomValidity\()'([^']{14,})'/g), match => match[1]));
  const unique = [...new Set(lines)];
  const issues = new Set();
  for (const line of unique) {
    const tokens = line.replace(/@\w+|W13 9RT/g, '').match(/[A-Za-z]+(?:[’'-][A-Za-z]+)*/g) ?? [];
    for (const word of tokens) {
      const normalized = word.replaceAll('’', "'");
      if (!spelling.correct(normalized) && !spelling.correct(normalized.toLowerCase())) issues.add(word);
    }
  }
  console.log(`Reviewed ${unique.length} strings. British spelling candidates: ${[...issues].join(', ') || 'none'}.`);
  const advisories = unique.flatMap(line => writeGood(line).map(({ reason }) => ({ line, reason })));
  console.log(JSON.stringify(advisories, null, 2));
} finally {
  await browser.close();
}
