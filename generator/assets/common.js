'use strict';

const htmlEntities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, character => htmlEntities[character]);
}

function safeUrl(value, allowContact = false) {
  const input = value.trim();
  if (!input || /[\u0000-\u0020\u007f]/u.test(input)) return '';
  try {
    const url = new URL(input);
    if (/^https?:\/\//i.test(input) && url.hostname && !url.username && !url.password) {
      return url.href;
    }
    if (allowContact && ['mailto:', 'tel:'].includes(url.protocol) &&
        url.pathname && !url.host && !/%00/i.test(input)) {
      return url.href;
    }
  } catch {
    return '';
  }
  return '';
}

function safeIcon(value) {
  const classes = value.trim().split(/\s+/);
  return classes.every(name => /^[a-z0-9_-]+$/i.test(name)) ? classes.join(' ') : '';
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const previousFocus = document.activeElement;
    const field = document.createElement('textarea');
    field.value = value;
    field.readOnly = true;
    field.className = 'clipboard-fallback';
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      previousFocus?.focus();
    }
  }
}
