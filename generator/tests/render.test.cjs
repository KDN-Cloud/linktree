'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const context = vm.createContext({URL});
for (const file of ['common.js', 'templates.js', 'seo.js', 'page.js']) {
  const filename = path.join(__dirname, '..', 'assets', file);
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, {filename});
}
const {safeUrl, cleanLink, buildLink, buildFull, buildMetaTags, buildSchema, buildPage} =
  vm.runInContext('({ safeUrl, cleanLink, buildLink, buildFull, buildMetaTags, buildSchema, buildPage })', context);

test('link URLs support web and contact destinations with protocol and credential checks', () => {
  assert.equal(safeUrl('https://example.com/a?x=1&y=2', true), 'https://example.com/a?x=1&y=2');
  assert.equal(safeUrl('mailto:hello@example.com', true), 'mailto:hello@example.com');
  assert.equal(safeUrl('tel:+15555550123', true), 'tel:+15555550123');
  assert.equal(safeUrl('mailto:hello@example.com'), '');
  for (const invalid of ['example.com', 'https:example.com', 'ftp://example.com', 'file:///sample', 'https://a:b@example.com', 'https://exa mple.com']) {
    assert.equal(safeUrl(invalid, true), '', invalid);
  }
});

test('snippet and preview retain literal user text and encode HTML attributes', () => {
  const values = cleanLink({
    label: 'A <draft> & "quote"',
    url: 'https://example.com/?a=1&b=2',
    icon: 'fa-solid fa-link',
    suffix: 'Notes <today>',
    divider: '>',
  });
  const snippet = buildFull(values, 'ak', 'Links & projects');
  assert.match(snippet, /<h2 class="category-label">Links &amp; projects<\/h2>/);
  assert.match(snippet, /href="https:\/\/example.com\/\?a=1&amp;b=2"/);
  assert.match(snippet, /A &lt;draft&gt; &amp; &quot;quote&quot;/);
  assert.match(snippet, /Notes &lt;today&gt;/);
  assert.doesNotMatch(buildLink(values, 'ak', true), /\shref=/);
  assert.doesNotMatch(buildLink({...values, icon: 'fa-link " extra'}, 'ak'), /with-icon/);
});

test('SEO separates the profile image from a share image and keeps structured data as data', () => {
  const profile = {
    name: 'Example </script> & Co',
    image: 'https://example.com/avatar.jpg',
    'share-image': 'https://example.com/social.jpg',
    'share-alt': 'Example in a data center',
    'image-w': '1200',
    'image-h': '630',
  };
  const tags = buildMetaTags(profile);
  assert.match(tags, /rel="icon" href="https:\/\/example.com\/avatar.jpg"/);
  assert.match(tags, /property="og:image" content="https:\/\/example.com\/social.jpg"/);
  assert.match(tags, /property="og:image:width" content="1200"/);
  assert.match(tags, /name="twitter:card" content="summary_large_image"/);
  assert.doesNotMatch(tags, /rel="canonical"/);
  const schema = buildSchema(profile, ['https://example.com/me', 'https://example.com/me', '']);
  assert.equal((schema.match(/<\/script>/g) || []).length, 1);
  const parsed = JSON.parse(schema.slice(schema.indexOf('\n') + 1, schema.lastIndexOf('\n')));
  assert.equal(parsed.mainEntity.name, profile.name);
  assert.equal(parsed.mainEntity.image, profile.image);
  assert.deepEqual(parsed.mainEntity.sameAs, ['https://example.com/me']);
});

test('standalone export preserves 26 links, every template, category order, and jump targets', () => {
  const templates = ['ak', 'minimal', 'bold', 'glass', 'retro', 'pill', 'editorial', 'corporate'];
  const links = Array.from({length: 26}, (_, index) => ({
    category: index < 13 ? 'constructor' : '__proto__',
    template: templates[index % templates.length],
    values: cleanLink({label: 'Link ' + index, url: 'https://example.com/' + index, featured: index === 0}),
  }));
  const page = buildPage({username: '@demo', intro: 'Projects · Music', hashtag: '#hello'}, [], links);
  assert.equal((page.match(/href="https:\/\/example.com\/\d+"/g) || []).length, 26);
  assert.ok(page.indexOf('Link 0') < page.indexOf('Link 12'));
  assert.ok(page.indexOf('>constructor</h2>') < page.indexOf('>__proto__</h2>'));
  assert.match(page, /href="#section-2">__proto__/);
  assert.match(page, /id="section-2" tabindex="-1">__proto__/);
  assert.match(page, /id="userName">@demo</);
  assert.match(page, /class="link link-ak main-hq"/);
  assert.match(page, /prefers-reduced-motion/);
  assert.doesNotMatch(page, /href="style\.css"/);
  for (const template of templates) assert.ok(page.includes('.link-' + template));
});
