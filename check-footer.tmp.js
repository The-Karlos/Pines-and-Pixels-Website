const fs = require('fs');
for (const f of fs.readdirSync('.')) {
  if (!/\.html$/.test(f)) continue;
  if (f.startsWith('templates')) continue;
  const t = fs.readFileSync(f, 'utf8');
  const m = t.match(/<div class="footer-links">[\s\S]*?<\/div>/);
  if (m) console.log(f + ' :: ' + JSON.stringify(m[0].replace(/\s+/g, ' ')));
}
