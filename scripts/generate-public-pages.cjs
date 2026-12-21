// Generate public, login-free HTML pages from the same content shown in the app.
const fs = require('node:fs');
const path = require('node:path');
const content = require('../src/content/publicPages.json');

const publicDir = path.resolve(__dirname, '../public');
const fontDir = path.join(publicDir, 'legal-assets');
fs.mkdirSync(fontDir, { recursive: true });
for (const font of ['Nunito_400Regular', 'Nunito_700Bold', 'Nunito_900Black']) {
  fs.copyFileSync(
    require.resolve(`@expo-google-fonts/nunito/${font}.ttf`),
    path.join(fontDir, `${font}.ttf`)
  );
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

const pageUrl = (page) => `/${page.slug}/`;
const business = content.business;
const businessRows = [
  ['Enterprise name', business.name],
  ['Udyam registration', business.registrationNumber],
  ['Classification', business.classification],
  ['Business location', business.location],
  ['Support email', business.supportEmail, `mailto:${business.supportEmail}`],
  ['Support phone', business.supportPhone, `tel:${business.supportPhone.replace(/\s/g, '')}`],
];

function renderBusinessDetails() {
  return `<section class="business-details">
    <h2>Registered enterprise details</h2>
    <dl>${businessRows.map(([label, value, href]) =>
      `<div><dt>${escapeHtml(label)}</dt><dd>${href ? `<a href="${escapeHtml(href)}">${escapeHtml(value)}</a>` : escapeHtml(value)}</dd></div>`
    ).join('')}</dl>
  </section>`;
}

function renderSection(section) {
  const paragraphs = (section.paragraphs || []).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('');
  const items = section.items?.length
    ? `<ul>${section.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
    : '';
  return `<section><h2>${escapeHtml(section.heading)}</h2>${paragraphs}${items}</section>`;
}

for (const page of content.pages) {
  const links = content.pages.map((item) =>
    `<a href="${pageUrl(item)}"${item.slug === page.slug ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`
  ).join('');
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#1E5B45">
  <meta name="description" content="${escapeHtml(page.intro)}">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <link rel="canonical" href="${business.website}${pageUrl(page)}">
  <link rel="icon" href="/icons/icon-192.png">
  <link rel="stylesheet" href="/public-pages.css">
  <title>${escapeHtml(page.title)} | ${escapeHtml(content.brandName)}</title>
</head>
<body>
  <header class="topbar">
    <a class="brand" href="/" aria-label="${escapeHtml(content.appName)} home"><img class="brand-mark" src="/brand-mark.png" alt="" width="44" height="44"><span><strong>${escapeHtml(content.appName)}</strong><small>Secular Connect</small></span></a>
    <a class="open-app" href="/">Open app <span aria-hidden="true">↗</span></a>
  </header>
  <div class="page-layout">
    <aside>
      <nav aria-label="Help and legal pages" class="page-nav">
        <h2>Help &amp; legal</h2>
        ${links}
      </nav>
    </aside>
    <main id="main-content">
      <article>
        <h1>${escapeHtml(page.title)}</h1>
        <p class="intro">${escapeHtml(page.intro)}</p>
        <p class="updated">Last updated ${escapeHtml(content.lastUpdated)}</p>
        ${page.sections.map(renderSection).join('')}
        ${page.showBusinessDetails ? renderBusinessDetails() : ''}
        ${page.action ? `<a class="primary-action" href="${escapeHtml(page.action.href)}">${escapeHtml(page.action.label)}</a>` : ''}
      </article>
    </main>
  </div>
  <footer>
    <p>${escapeHtml(content.brandName)} · <a href="mailto:${escapeHtml(business.supportEmail)}">${escapeHtml(business.supportEmail)}</a> · <a href="tel:${escapeHtml(business.supportPhone.replace(/\s/g, ''))}">${escapeHtml(business.supportPhone)}</a></p>
    <a href="/">Return to ${escapeHtml(content.appName)}</a>
  </footer>
</body>
</html>`;

  const pageDir = path.join(publicDir, page.slug);
  fs.mkdirSync(pageDir, { recursive: true });
  fs.writeFileSync(path.join(pageDir, 'index.html'), html, 'utf8');
}

console.log(`Generated ${content.pages.length} public information and policy pages.`);
