'use strict';

// The same link styles power the preview and travel with the exported HTML.
const linkStyles = `
.link {
  position: relative; display: block; box-sizing: border-box; min-width: 0;
  padding: 13px 16px; border: 1px solid #455468; border-radius: 12px;
  background: #131d2a; color: #f4f7fb; text-decoration: none; text-align: start;
  font: 600 .875rem/1.45 system-ui, sans-serif; overflow-wrap: anywhere;
}
.link.with-icon { padding-inline-start: 44px; }
.link > i { position: absolute; inset-inline-start: 14px; top: 50%; transform: translateY(-50%); width: 20px; text-align: center; }
.link:hover { border-color: #71e4ff; }
.link:focus-visible { outline: 2px solid #71e4ff; outline-offset: 3px; }
.link.main-hq { grid-column: 1 / -1; border-color: #71e4ff; }
.link-ak { text-transform: uppercase; letter-spacing: .09em; }
.link-detail { display: inline-block; max-width: 100%; color: #c4d2df; }
.link .divider { color: #71e4ff; font-weight: 800; }
.link-minimal, .link-corporate { background: #f7f9fc; color: #182638; border-color: #c3cddd; }
.link-minimal .arrow { color: #465d77; }
.link-bold { background: #26272f; color: #fff; text-transform: uppercase; font-weight: 800; }
.link-glass { background: rgba(153, 163, 255, .19); border-color: #787dae; }
.link-retro { background: #0b180e; border-color: #447759; color: #9ff3ad; font-family: ui-monospace, monospace; text-transform: uppercase; }
.link-retro .cursor { margin-inline-start: .2em; animation: link-cursor 1s step-end infinite; }
@keyframes link-cursor { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .link-retro .cursor { animation: none; } }
.link-pill { background: linear-gradient(120deg, #3740a4, #6540a2); border-radius: 999px; }
.link-editorial { background: #f7f9fc; color: #1b2737; border-width: 0 0 1px; border-radius: 0; font: italic 1.05rem/1.45 Georgia, serif; }
.link-editorial .arrow { color: #465d77; }
.link-corporate .sublabel { display: block; color: #4c627a; font-size: .8rem; }
@media (min-width: 48rem) {
  .link:not(.main-hq) .link-detail { display: block; margin-top: 2px; font-size: .75rem; }
}
`;

const pageStyles = `
:root { color-scheme: dark; }
body {
  margin: 0; color: #f4f7fb; min-height: 100vh; font: 1rem/1.5 system-ui, sans-serif;
  background: radial-gradient(ellipse at bottom, #1b2735, #090a0f) fixed;
}
.stars { position: fixed; inset: 0; pointer-events: none; opacity: .72;
  background-image: radial-gradient(circle at 18px 31px, #fff 1px, transparent 1.6px),
    radial-gradient(circle at 78px 19px, #cbdcff .5px, transparent 1.1px),
    radial-gradient(circle at 29px 121px, #fff .8px, transparent 1.4px);
  background-size: 127px 163px, 173px 139px, 211px 227px;
  animation: stars 80s linear infinite;
}
@keyframes stars { to { background-position: 0 -163px, 0 -139px, 0 -227px; } }
.wrapper { position: relative; max-width: 720px; margin: 0 auto; padding: 40px 20px; text-align: center; }
.wrapper header { margin: 0 auto 28px; max-width: 46ch; overflow-wrap: anywhere; }
.profile-pic { width: 86px; height: 86px; object-fit: cover; border: 2px solid #fff; border-radius: 50%; }
#userName { margin: 6px 0; font-size: 2rem; }
.profile-intro { color: #d7e2ee; margin: 4px 0 14px; }
.quote { margin: 18px 0 0; font: italic 1.1rem/1.5 Georgia, serif; }
.section-nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 12px 0 0; }
.section-nav a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px;
  border: 1px solid #5a697a; border-radius: 999px; background: #101925; color: inherit; text-decoration: none; }
.section-nav a:hover, .section-nav a:focus-visible { color: #71e4ff; border-color: #71e4ff; }
.link-container { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.category-label { grid-column: 1 / -1; margin: 14px 0 0; color: #71e4ff; font-size: .85rem; letter-spacing: .12em;
  text-transform: uppercase; scroll-margin-top: 16px; overflow-wrap: anywhere; }
#hashtag { margin: 32px 0 0; color: #d7e2ee; overflow-wrap: anywhere; }
@media (min-width: 48rem) { .link-container { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (prefers-reduced-motion: reduce) { .stars { animation: none; } }
`;

function buildPage(profile, sameAsUrls, links) {
  const groups = new Map();
  for (const link of links) {
    if (!groups.has(link.category)) groups.set(link.category, []);
    groups.get(link.category).push(link);
  }
  const sections = Array.from(groups, ([name, items], index) => ({
    id: 'section-' + (index + 1), name, items,
  }));
  const linksHtml = sections.map(({id, name, items}) =>
    '      <h2 class="category-label" id="' + id + '" tabindex="-1">' + escapeHtml(name) + '</h2>\n' +
    items.map(({values, template}) => buildLink(values, template).replace(/^/gm, '      ')).join('\n')
  ).join('\n\n');
  const footer = buildFooter(profile);
  const usesIcons = links.some(({template, values}) => templates[template].fields.includes('icon') && safeIcon(values.icon));

  return [
    '<!DOCTYPE html>',
    '<html lang="en" prefix="og: https://ogp.me/ns#">',
    '<head>',
    '  <meta charset="UTF-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0">',
    '  <title>' + escapeHtml(profileTitle(profile)) + '</title>',
    buildMetaTags(profile),
    buildSchema(profile, sameAsUrls),
    usesIcons && '  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.2/css/all.min.css">',
    usesIcons && '  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">',
    '  <style>' + pageStyles + linkStyles + '  </style>',
    '</head>',
    '<body>',
    '  <div class="stars" aria-hidden="true"></div>',
    '  <div class="wrapper">',
    buildProfileBlock(profile, sections).replace(/^/gm, '    '),
    '    <main class="link-container">',
    linksHtml,
    '    </main>',
    footer && '    ' + footer,
    '  </div>',
    '</body>',
    '</html>',
    '',
  ].filter(line => line !== false).join('\n');
}
