const fs = require('fs');
const files = fs.readdirSync('.').filter((f) => /\.html$/.test(f) && !f.startsWith('templates'));
const oldStr = '<a href="services.html">Services</a><a href="about.html">About Us</a><a href="portfolio.html">Portfolio</a><a href="templates.html">Templates</a><a href="faq.html">FAQ</a><a href="checkup.html">Free online checkup</a><a href="quote.html">Get in touch</a>';
const newStr = '<a href="services.html">Services</a><a href="about.html">About Us</a><a href="portfolio.html">Portfolio</a><a href="templates.html">Templates</a><a href="faq.html">FAQ</a><a href="checkup.html">Free online checkup</a><a href="quote.html">Get in touch</a><a href="privacy-policy.html">Privacy Policy</a>';
for (const f of files) {
  let t = fs.readFileSync(f, 'utf8');
  if (!t.includes(oldStr)) { console.log(f + ': pattern not found'); continue; }
  t = t.replace(oldStr, newStr);
  fs.writeFileSync(f, t);
  console.log(f + ': updated');
}
