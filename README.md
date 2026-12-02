# KDN-Cloud Linktree

A self-hosted Linktree alternative for building a personal link-in-bio page. This fork pairs a dark terminal-style link hub with a browser-based page generator. GitHub Pages serves the HTML, CSS, and JavaScript directly.

[Live demo](https://linktree.aklein.pro/) · [Page generator](https://linktree.aklein.pro/generator/)

## Contents

- [Features](#features)
- [Use the generator](#use-the-generator)
- [Deploy to GitHub Pages](#deploy-to-github-pages)
- [Customize the demo](#customize-the-demo)
- [Repository layout](#repository-layout)
- [License](#license)

## Features

- **Responsive link hub.** Two-column sections on desktop, a single column on phones, and shortcuts to jump between sections.
- **Dark terminal theme.** An animated starfield and 12 rotating data-center backgrounds. The site respects Reduce Motion.
- **Browser-based generator.** Preview eight link templates, organize and reorder links, save drafts in your browser, and export a standalone `index.html`.
- **Social previews.** Set a share image independently of your profile photo. The generator builds Open Graph tags, X Card tags, and JSON-LD profile metadata.

![Live Linktree desktop layout with two-column link groups, a starfield, and a dark data-center backdrop](screenshot.png)

## Use the generator

Open the [hosted generator](https://linktree.aklein.pro/generator/) or open [`generator/index.html`](generator/index.html) directly in your browser.

1. In **Page Setup & SEO**, add your profile, page title, description, and optional social preview image.
2. In **Link Generator**, choose a template, enter a label and URL, and save the link in a category. Select a saved link to edit it, or use the arrows to reorder it. Web, email (`mailto:`), and phone (`tel:`) destinations are supported.
3. Choose **Export index.html** to download your profile and saved links. Use **Copy** to grab an individual snippet or a metadata block.

The export embeds a responsive layout, section shortcuts, a starfield, and all eight link styles. Profile photos and icon fonts load from their referenced URLs. Templates include AK / Terminal, Minimal, Bold Dark, Glassmorphism, Retro Terminal, Pill / Rounded, Editorial, and Corporate.

For icons, use [Font Awesome Free](https://fontawesome.com/search?m=free) or [Bootstrap Icons](https://icons.getbootstrap.com/).

## Deploy to GitHub Pages

1. Fork this repository.
2. Replace the root `index.html` with a generator export, or edit the demo in place.
3. For a default GitHub Pages URL, remove the inherited [`CNAME`](CNAME) file from your fork.
4. In your fork, open **Settings → Pages**, choose **Deploy from a branch**, then select your publishing branch and **/ (root)**. This repository publishes from `master`. [GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
5. For a custom domain, configure it in **Settings → Pages**, update your DNS records, and enable **Enforce HTTPS** when available. [GitHub Pages custom-domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

## Customize the demo

If you edit the demo in place, update the profile and links in [`index.html`](index.html), along with the canonical URL, share metadata, JSON-LD profile, and footer source link. Replace the demo email and OpenPGP download with your own contact details. For analytics, replace the tag ID in `index.html` and [`gtag.js`](gtag.js). Use a relative `gtag.js` script path when hosting under a subdirectory. Remove the two analytics script tags to skip tracking.

Add a terminal-style card after the relevant category heading:

```html
<a class="link" href="https://example.com/projects" target="_blank" rel="noopener noreferrer">
    <i class="fa-solid fa-code" aria-hidden="true"></i> Projects
    <span class="link-detail"><span class="divider" aria-hidden="true">//</span>&nbsp;PORTFOLIO</span>
</a>
```

The generator's **Full block** output includes a category heading. To add one by hand, use an `h2.category-label` with a unique ID and point its shortcut at that ID.

## Repository layout

| Path | Purpose |
| --- | --- |
| [`index.html`](index.html) · [`style.css`](style.css) | Link hub, responsive layout, and starfield |
| [`backgrounds.js`](backgrounds.js) · [`backgrounds/`](backgrounds/) | Random background selection and 12 WebP scenes |
| [`social/`](social/) | Share card artwork |
| [`generator/`](generator/) | Generator UI, templates, SEO output, and standalone page export |
| [`CNAME`](CNAME) | Custom domain for this deployment |

Run the generator tests:

```sh
node --test generator/tests/render.test.cjs
```

## License

MIT — see [LICENSE.md](LICENSE.md)

Copyright (c) 2021 John Emerson — original project at [johnggli/linktree](https://github.com/johnggli/linktree)  
Copyright (c) 2026 Anthony Klein / [KDN-Cloud](https://github.com/KDN-Cloud) — fork, generator, and extensions
