import { cp, mkdir } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'styles.css', 'app.js', 'robots.txt', 'assets']) {
  await cp(file, `dist/${file}`, { recursive: true });
}
