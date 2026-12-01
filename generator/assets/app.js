'use strict';

const byId = id => document.getElementById(id);
const defaults = ['The Command Center', 'Find the Frequency', 'Active Uplinks'];
const themes = ['light', 'dark', 'navy', 'purple'];
const workspaceKey = 'kdn-linktree-generator-v1';
const profileInputs = [...document.querySelectorAll('#page-seo input[id]')];
const draftInputs = Object.fromEntries([...linkFields, 'featured'].map(field => [field, byId('inp-' + field)]));

let categories = [...defaults];
let category = categories[0];
let links = [];
let sameAs = [];
let theme = 'dark';
let template = 'ak';
let page = 'seo';
let outputMode = 'snippet';
let seoMode = 'meta';
let editingId = null;
let savedSnapshot = null;

function profileValues() {
  return Object.fromEntries(profileInputs.map(input => [input.id.slice(4), input.value.trim()]));
}

function draftValues() {
  return Object.fromEntries(Object.entries(draftInputs).map(([field, input]) =>
    [field, field === 'featured' ? input.checked : input.value.trim()]
  ));
}

function setDraft(values) {
  const draft = cleanLink(values);
  for (const [field, input] of Object.entries(draftInputs)) {
    if (field === 'featured') input.checked = draft[field];
    else input.value = draft[field];
  }
}

function feedback(id, message, error = false) {
  const element = byId(id);
  element.textContent = message;
  element.classList.toggle('error', error);
}

function restoreWorkspace() {
  try {
    savedSnapshot = localStorage.getItem(workspaceKey);
    if (!savedSnapshot) return;
    const stored = JSON.parse(savedSnapshot);
    if (!stored || typeof stored !== 'object') return;

    if (Array.isArray(stored.categories)) {
      const names = [...new Set(stored.categories.filter(name => typeof name === 'string' && name.trim()))];
      if (names.length) categories = names;
    }
    if (Array.isArray(stored.links)) {
      const seen = new Set();
      for (const entry of stored.links) {
        if (!Number.isSafeInteger(entry?.id) || entry.id < 1 || seen.has(entry.id) ||
            !Object.hasOwn(templates, entry.template) || typeof entry.category !== 'string' || !entry.category.trim()) continue;
        const values = cleanLink(entry.values);
        if (!values.label.trim() || !safeUrl(values.url, true)) continue;
        links.push({id: entry.id, template: entry.template, category: entry.category, values});
        seen.add(entry.id);
        if (!categories.includes(entry.category)) categories.push(entry.category);
      }
    }
    if (Array.isArray(stored.sameAs)) sameAs = stored.sameAs.filter(url => typeof url === 'string');
    for (const input of profileInputs) {
      const value = stored.profile?.[input.id.slice(4)];
      if (typeof value === 'string') input.value = value;
    }
    setDraft(stored.draft);
    if (themes.includes(stored.theme)) theme = stored.theme;
    if (Object.hasOwn(templates, stored.template)) template = stored.template;
    if (categories.includes(stored.category)) category = stored.category;
    else category = categories[0];
    if (stored.page === 'links') page = 'links';
    if (stored.outputMode === 'full') outputMode = 'full';
    if (['schema', 'profile'].includes(stored.seoMode)) seoMode = stored.seoMode;
    if (links.some(link => link.id === stored.editingId)) editingId = stored.editingId;
  } catch {
    feedback('workspace-status', 'The saved draft could not be read. You can still build and export a page here.', true);
  }
}

function saveWorkspace() {
  try {
    const current = localStorage.getItem(workspaceKey);
    if (current !== savedSnapshot) {
      feedback('workspace-status', 'The saved draft changed in another tab. Export your work here or reload to use the other draft.', true);
      return;
    }
    const snapshot = JSON.stringify({
      categories, category, links, sameAs, theme, template, page, outputMode, seoMode, editingId,
      profile: profileValues(), draft: draftValues(),
    });
    localStorage.setItem(workspaceKey, snapshot);
    savedSnapshot = snapshot;
    feedback('workspace-status', '');
  } catch {
    feedback('workspace-status', 'This browser could not save your draft. Export a copy before closing this tab.', true);
  }
}

function markSelected(element, selected) {
  element.classList.toggle('active', selected);
  element.setAttribute('aria-pressed', String(selected));
}

function selects(selector, key, selected, change) {
  for (const button of document.querySelectorAll(selector)) {
    markSelected(button, button.dataset[key] === selected);
    button.addEventListener('click', () => {
      for (const peer of document.querySelectorAll(selector)) markSelected(peer, peer === button);
      change(button.dataset[key]);
      saveWorkspace();
    });
  }
}

function showPage(next) {
  byId('page-seo').hidden = next !== 'seo';
  byId('page-links').hidden = next !== 'links';
}

function showTemplate() {
  const fields = templates[template].fields;
  for (const name of ['icon', 'suffix', 'prefix', 'sublabel']) {
    byId(name + '-section').hidden = !fields.includes(name);
  }
  for (const button of document.querySelectorAll('[data-template]')) {
    markSelected(button, button.dataset.template === template);
  }
  renderLinkOutput();
}

function makeButton(text, className, action, label = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = text;
  if (label) button.setAttribute('aria-label', label);
  button.addEventListener('click', action);
  return button;
}

function renderCategories() {
  const list = byId('cat-chips');
  list.replaceChildren();
  for (const name of categories) {
    const chip = document.createElement('div');
    chip.className = 'chip';
    const select = makeButton(name, 'chip-select', () => {
      category = name;
      for (const item of list.querySelectorAll('.chip-select')) markSelected(item, item === select);
      renderLinkOutput();
      saveWorkspace();
    });
    markSelected(select, name === category);
    chip.append(select);

    if (categories.length > 1 && !links.some(link => link.category === name)) {
      chip.append(makeButton('×', 'chip-del', () => {
        categories = categories.filter(item => item !== name);
        if (category === name) category = categories[0];
        renderCategories();
        renderLinkOutput();
        saveWorkspace();
        byId('new-cat').focus();
      }, 'Remove category ' + name));
    }
    list.append(chip);
  }
}

function addCategory() {
  const input = byId('new-cat');
  const name = input.value.trim();
  if (!name) return;
  if (!categories.includes(name)) categories.push(name);
  category = name;
  input.value = '';
  renderCategories();
  renderLinkOutput();
  saveWorkspace();
}

function validatedDraft(values) {
  if (!values.label) return [draftInputs.label, 'Enter a display label.'];
  if (!safeUrl(values.url, true)) return [draftInputs.url, 'Enter a complete HTTP, HTTPS, mailto, or tel URL.'];
  if (templates[template].fields.includes('icon') && values.icon && !safeIcon(values.icon)) {
    return [draftInputs.icon, 'Use icon class names separated by spaces.'];
  }
  return null;
}

function renderLinkOutput() {
  const values = draftValues();
  const icon = safeIcon(values.icon);
  const iconPreview = byId('icon-prev');
  iconPreview.replaceChildren();
  if (icon) {
    const element = document.createElement('i');
    element.className = icon;
    element.setAttribute('aria-hidden', 'true');
    iconPreview.append(element);
  }

  // The rendering functions escape all user-provided text and validate class names.
  byId('live-preview').innerHTML = buildLink({...values, label: values.label || 'Example link'}, template, true);
  const problem = validatedDraft(values);
  for (const input of [draftInputs.label, draftInputs.url, draftInputs.icon]) {
    input.setAttribute('aria-invalid', String(problem?.[0] === input && Boolean(input.value.trim())));
  }
  byId('output-pre').textContent = problem ? 'Add a display label and valid URL to generate HTML.' :
    outputMode === 'full' ? buildFull(values, template, category) : buildLink(values, template);
  byId('save-link-label').textContent = editingId === null ? 'Save link' : 'Update link';
  byId('new-link').hidden = editingId === null;
}

function editLink(entry) {
  editingId = entry.id;
  template = entry.template;
  category = entry.category;
  setDraft(entry.values);
  renderCategories();
  showTemplate();
  feedback('link-feedback', 'Editing ' + entry.values.label + '.');
  saveWorkspace();
  draftInputs.label.focus();
}

function newLink() {
  editingId = null;
  setDraft({divider: '//'});
  renderLinkOutput();
  feedback('link-feedback', '');
  saveWorkspace();
  draftInputs.label.focus();
}

function renderLinks() {
  const list = byId('hist-list');
  list.replaceChildren();
  byId('saved-count').textContent = String(links.length);
  if (!links.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'No saved links yet.';
    list.append(empty);
  }

  links.forEach((entry, index) => {
    const row = document.createElement('div');
    row.className = 'hist-item';
    const edit = makeButton(entry.values.label, 'hist-lbl', () => editLink(entry), 'Edit ' + entry.values.label);
    const group = document.createElement('span');
    group.className = 'hist-cat';
    group.textContent = entry.category;
    row.append(edit, group);
    for (const [offset, symbol, direction] of [[-1, '↑', 'up'], [1, '↓', 'down']]) {
      const button = makeButton(symbol, 'hist-action', () => {
        const next = index + offset;
        [links[next], links[index]] = [links[index], links[next]];
        renderLinks();
        const moved = list.children[next].children;
        const sameDirection = moved[offset === -1 ? 2 : 3];
        (sameDirection.disabled ? moved[0] : sameDirection).focus();
        saveWorkspace();
      }, 'Move ' + entry.values.label + ' ' + direction);
      button.disabled = index + offset < 0 || index + offset >= links.length;
      row.append(button);
    }
    row.append(makeButton('×', 'hist-action', () => {
      links.splice(index, 1);
      if (editingId === entry.id) newLink();
      renderLinks();
      renderCategories();
      (list.children[Math.min(index, links.length - 1)]?.firstElementChild || draftInputs.label).focus();
      feedback('link-feedback', 'Removed ' + entry.values.label + '.');
      saveWorkspace();
    }, 'Remove ' + entry.values.label));
    list.append(row);
  });
}

function saveLink() {
  const values = draftValues();
  if (!checkDraft(values)) return;
  const id = editingId ?? links.reduce((max, link) => Math.max(max, link.id), 0) + 1;
  const edited = editingId !== null;
  const entry = {id, template, category, values};
  const index = links.findIndex(link => link.id === id);
  if (index >= 0) links[index] = entry;
  else links.push(entry);
  editingId = id;
  renderLinks();
  renderCategories();
  renderLinkOutput();
  saveWorkspace();
  feedback('link-feedback', edited ? 'Link updated.' : 'Link saved.');
}

function checkDraft(values) {
  const problem = validatedDraft(values);
  if (!problem) return true;
  const [input, message] = problem;
  input.setAttribute('aria-invalid', 'true');
  input.focus();
  feedback('link-feedback', message, true);
  return false;
}

function renderSameAs() {
  const list = byId('sameas-list');
  list.replaceChildren();
  sameAs.forEach((value, index) => {
    const row = document.createElement('div');
    row.className = 'sameas-item';
    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'url';
    input.value = value;
    input.placeholder = 'https://example.com/you';
    input.setAttribute('aria-label', 'Public profile URL ' + (index + 1));
    input.addEventListener('input', () => {
      sameAs[index] = input.value;
      renderSeo();
      saveWorkspace();
    });
    row.append(input, makeButton('×', 'sameas-del', () => {
      sameAs.splice(index, 1);
      renderSameAs();
      renderSeo();
      saveWorkspace();
      (list.children[index]?.firstElementChild || byId('add-sameas')).focus();
    }, 'Remove public profile URL ' + (index + 1)));
    list.append(row);
  });
}

function renderSeo() {
  const profile = profileValues();
  const sameAsInputs = [...byId('sameas-list').querySelectorAll('input')];
  const urls = [...seoUrlFields.map(field => byId('seo-' + field)), ...sameAsInputs];
  let invalid = null;
  for (const input of urls) {
    const bad = Boolean(input.value.trim() && !safeUrl(input.value));
    if (bad && !invalid) invalid = input;
    input.setAttribute('aria-invalid', String(bad));
  }
  for (const [field, limit] of Object.entries(seoLimits)) {
    const counter = byId('seo-' + field + '-count');
    const length = profile[field].length;
    counter.textContent = length + ' / ' + limit;
    counter.classList.toggle('over', length > limit);
  }
  byId('seo-output-pre').textContent = renderSeoOutput(seoMode, profile, sameAs);
  feedback('seo-feedback', invalid ? 'Use a complete HTTP or HTTPS URL in the highlighted field.' : '', Boolean(invalid));
  return invalid;
}

async function copyOutput(outputId, statusId) {
  const copied = await copyText(byId(outputId).textContent);
  feedback(statusId, copied ? 'Copied.' : 'Copy unavailable. Select and copy the output manually.', !copied);
}

function exportPage() {
  const invalid = renderSeo();
  if (invalid) {
    byId('page-tab-seo').click();
    invalid.focus();
    return;
  }
  if (!links.length) {
    byId('page-tab-links').click();
    feedback('workspace-status', 'Save at least one link before exporting.', true);
    draftInputs.label.focus();
    return;
  }

  try {
    const contents = buildPage(profileValues(), sameAs, links);
    const url = URL.createObjectURL(new Blob([contents], {type: 'text/html;charset=utf-8'}));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'index.html';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    feedback('workspace-status', 'Exported ' + links.length + (links.length === 1 ? ' saved link.' : ' saved links.'));
  } catch {
    feedback('workspace-status', 'The download could not start. Try exporting again.', true);
  }
}

function init() {
  restoreWorkspace();
  const previewStyles = document.createElement('style');
  previewStyles.textContent = linkStyles;
  document.head.append(previewStyles);
  for (const button of document.querySelectorAll('[data-template]')) {
    const example = cleanLink({label: 'Projects', icon: 'fa-solid fa-link', suffix: 'WORK', sublabel: 'Portfolio', prefix: '★'});
    button.querySelector('.tpl-prev').innerHTML = buildLink(example, button.dataset.template, true);
  }
  document.body.dataset.theme = theme;
  showPage(page);
  selects('[data-page]', 'page', page, value => { page = value; showPage(page); });
  selects('[data-t]', 't', theme, value => { theme = value; document.body.dataset.theme = theme; });
  selects('[data-template]', 'template', template, value => { template = value; showTemplate(); });
  selects('[data-output-tab]', 'outputTab', outputMode, value => { outputMode = value; renderLinkOutput(); });
  selects('[data-seo-tab]', 'seoTab', seoMode, value => { seoMode = value; renderSeo(); });
  for (const input of Object.values(draftInputs)) {
    input.addEventListener('input', () => {
      feedback('link-feedback', '');
      renderLinkOutput();
      saveWorkspace();
    });
  }
  for (const input of profileInputs) input.addEventListener('input', () => { renderSeo(); saveWorkspace(); });
  byId('add-category').addEventListener('click', addCategory);
  byId('new-cat').addEventListener('keydown', event => { if (event.key === 'Enter') addCategory(); });
  byId('add-sameas').addEventListener('click', () => {
    sameAs.push('');
    renderSameAs();
    byId('sameas-list').lastElementChild.firstElementChild.focus();
    saveWorkspace();
  });
  byId('copy-seo').addEventListener('click', () => {
    const invalid = renderSeo();
    if (invalid) invalid.focus();
    else copyOutput('seo-output-pre', 'seo-feedback');
  });
  byId('copy-link').addEventListener('click', () => {
    if (checkDraft(draftValues())) copyOutput('output-pre', 'link-feedback');
  });
  byId('save-link').addEventListener('click', saveLink);
  byId('new-link').addEventListener('click', newLink);
  byId('export-page').addEventListener('click', exportPage);
  window.addEventListener('storage', event => {
    if (event.key === workspaceKey && event.newValue !== savedSnapshot) {
      feedback('workspace-status', 'The saved draft changed in another tab. Export your work here or reload to use the other draft.', true);
    }
  });
  renderCategories();
  renderLinks();
  renderSameAs();
  renderSeo();
  showTemplate();
}

init();
