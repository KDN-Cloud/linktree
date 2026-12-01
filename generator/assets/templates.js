'use strict';

const templates = {
  ak: {fields: ['icon', 'suffix']},
  minimal: {fields: []},
  bold: {fields: ['prefix']},
  glass: {fields: ['icon']},
  retro: {fields: ['icon']},
  pill: {fields: ['icon']},
  editorial: {fields: []},
  corporate: {fields: ['icon', 'sublabel']},
};

const linkFields = ['label', 'url', 'icon', 'suffix', 'divider', 'prefix', 'sublabel'];

function cleanLink(input) {
  return Object.fromEntries([
    ...linkFields.map(field => [field, typeof input?.[field] === 'string' ? input[field] : '']),
    ['featured', input?.featured === true],
  ]);
}

function buildLink(values, template, preview = false) {
  const fields = templates[template].fields;
  const icon = fields.includes('icon') && safeIcon(values.icon);
  const classes = ['link', 'link-' + template];
  if (icon) classes.push('with-icon');
  if (values.featured) classes.push('main-hq');

  const label = escapeHtml(values.label);
  let detail = '';
  if (template === 'ak' && values.suffix) {
    detail = ' <span class="link-detail"><span class="divider" aria-hidden="true">' +
      escapeHtml(values.divider || '//') + '</span>&nbsp;' + escapeHtml(values.suffix) + '</span>';
  } else if (template === 'corporate' && values.sublabel) {
    detail = ' <span class="sublabel">' + escapeHtml(values.sublabel) + '</span>';
  }

  const prefix = template === 'bold' && values.prefix
    ? escapeHtml(values.prefix) + ' '
    : template === 'minimal' ? '<span class="arrow" aria-hidden="true">→</span> ' : '';
  const suffix = template === 'editorial' ? ' <span class="arrow" aria-hidden="true">→</span>' :
    template === 'retro' ? '<span class="cursor" aria-hidden="true">_</span>' : '';
  const content = (icon ? '<i class="' + icon + '" aria-hidden="true"></i> ' : '') +
    prefix + label + detail + suffix;
  const className = classes.join(' ');

  if (preview) return '<span class="' + className + '">' + content + '</span>';
  const url = safeUrl(values.url, true);
  if (!url || !values.label) return '';
  return '<a class="' + className + '" href="' + escapeHtml(url) +
    '" target="_blank" rel="noopener noreferrer">\n  ' + content + '\n</a>';
}

function buildFull(values, template, category) {
  const link = buildLink(values, template);
  return link && '<h2 class="category-label">' + escapeHtml(category) + '</h2>\n' + link;
}
