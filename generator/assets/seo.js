'use strict';

const seoUrlFields = ['canonical', 'image', 'share-image', 'website', 'org-url'];
const seoLimits = {title: 60, description: 160, 'og-desc': 160, 'tw-desc': 140};

function profileTitle(profile) {
  return profile.title || (profile.name ? profile.name + ' // Central Hub' : 'Links');
}

function profileHandle(profile) {
  return (profile.username || '').replace(/^@+/, '');
}

function buildProfileBlock(profile, sections = []) {
  const image = safeUrl(profile.image || '');
  const handle = profileHandle(profile);
  const name = handle ? '@' + handle : profile.name || 'Links';
  return [
    '<header>',
    image && '  <img src="' + escapeHtml(image) + '" class="profile-pic" alt="' +
      escapeHtml(profile['image-alt'] || (profile.name ? profile.name + ' profile photo' : 'Profile photo')) + '">',
    '  <h1 id="userName">' + escapeHtml(name) + '</h1>',
    profile.intro && '  <p class="profile-intro">' + escapeHtml(profile.intro) + '</p>',
    sections.length > 1 && [
      '  <nav class="section-nav" aria-label="Jump to link sections">',
      ...sections.map(({id, name}) => '    <a href="#' + id + '">' + escapeHtml(name) + '</a>'),
      '  </nav>',
    ].join('\n'),
    profile.quote && '  <p class="quote">"' + escapeHtml(profile.quote) + '"</p>',
    '</header>',
  ].filter(Boolean).join('\n');
}

function buildFooter(profile) {
  return profile.hashtag
    ? '<div id="hashtag">' + escapeHtml(profile.hashtag) + '</div>' : '';
}

function buildMetaTags(profile) {
  const title = profileTitle(profile);
  const canonical = safeUrl(profile.canonical || '');
  const image = safeUrl(profile.image || '');
  const shareImage = safeUrl(profile['share-image'] || '');
  const socialImage = shareImage || image;
  const alt = shareImage ? profile['share-alt'] :
    profile['image-alt'] || (profile.name ? profile.name + ' profile photo' : 'Profile photo');
  const dimension = value => /^\d{1,5}$/.test(value || '') && Number(value) > 0 ? String(Number(value)) : '';
  const meta = (attribute, name, value) => value && '<meta ' + attribute + '="' + name +
    '" content="' + escapeHtml(value) + '">';
  return [
    meta('name', 'description', profile.description),
    meta('name', 'author', profile.name),
    '<meta name="robots" content="index, follow">',
    canonical && '<link rel="canonical" href="' + escapeHtml(canonical) + '">',
    image && '<link rel="icon" href="' + escapeHtml(image) + '">',
    image && '<link rel="apple-touch-icon" href="' + escapeHtml(image) + '">',
    meta('property', 'og:title', title),
    meta('property', 'og:type', shareImage ? 'website' : 'profile'),
    meta('property', 'og:description', profile['og-desc'] || profile.description),
    meta('property', 'og:url', canonical),
    meta('property', 'og:site_name', profile['site-name'] || profile.name),
    !shareImage && meta('property', 'profile:first_name', profile['first-name']),
    !shareImage && meta('property', 'profile:last_name', profile['last-name']),
    !shareImage && meta('property', 'profile:username', profileHandle(profile)),
    socialImage && meta('property', 'og:image', socialImage),
    socialImage && meta('property', 'og:image:width', dimension(profile['image-w'])),
    socialImage && meta('property', 'og:image:height', dimension(profile['image-h'])),
    socialImage && meta('property', 'og:image:alt', alt),
    meta('name', 'twitter:card', shareImage ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', profile['tw-desc'] || profile.description),
    socialImage && meta('name', 'twitter:image', socialImage),
    socialImage && meta('name', 'twitter:image:alt', alt),
  ].filter(Boolean).join('\n');
}

function buildSchema(profile, sameAsUrls) {
  const person = {'@type': 'Person', name: profile.name || profileHandle(profile) || 'Links'};
  const website = safeUrl(profile.website || '');
  const image = safeUrl(profile.image || '');
  const canonical = safeUrl(profile.canonical || '');
  const sameAs = [...new Set(sameAsUrls.map(url => safeUrl(url)).filter(Boolean))];
  if (website) person.url = website;
  if (image) person.image = image;
  if (profile['job-title']) person.jobTitle = profile['job-title'];
  if (profile.bio) person.description = profile.bio;
  if (sameAs.length) person.sameAs = sameAs;
  if (profile['org-name']) {
    person.worksFor = {'@type': 'Organization', name: profile['org-name']};
    const orgUrl = safeUrl(profile['org-url'] || '');
    if (orgUrl) person.worksFor.url = orgUrl;
  }
  if (profile.city || profile.region || profile.country) {
    person.address = {'@type': 'PostalAddress'};
    if (profile.city) person.address.addressLocality = profile.city;
    if (profile.region) person.address.addressRegion = profile.region;
    if (profile.country) person.address.addressCountry = profile.country;
  }

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    name: profileTitle(profile),
    mainEntity: person,
  };
  if (canonical) schema.url = canonical;
  if (profile.description) schema.description = profile.description;
  return '<script type="application/ld+json">\n' +
    JSON.stringify(schema, null, 2).replace(/</g, '\\u003c') + '\n</script>';
}

function renderSeoOutput(mode, profile, sameAsUrls) {
  if (mode === 'schema') return buildSchema(profile, sameAsUrls);
  if (mode === 'profile') {
    return [buildProfileBlock(profile), buildFooter(profile)].filter(Boolean).join('\n\n');
  }
  return buildMetaTags(profile);
}
