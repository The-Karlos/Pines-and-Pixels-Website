const fs = require('fs');
const t = fs.readFileSync('index.html', 'utf8');
const i = t.indexOf('rel="canonical"');
console.log(t.slice(i - 20, i + 80));
