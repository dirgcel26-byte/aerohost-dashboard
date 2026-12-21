# AeroHost Dashboard

**Version:** 0.1.0  
**Status:** Prototype  
**Hosting:** GitHub Pages (dashboard only)

AeroHost is a free-first website builder and hosting-platform prototype with a Frutiger Aero-inspired interface.

## Features in 0.1.0

- Responsive dashboard
- Create blank, portfolio, and landing-page projects
- Import ZIP websites (top-level `index.html` required)
- Browse project files and edit text-based files
- Preview a project's HTML entry page
- Export projects as ZIP files
- Save projects in browser localStorage
- Optional connection check for an existing AeroHost Cloudflare Worker

## Important limitations

This version is **not yet a public multi-tenant hosting platform**.

- Projects are stored in the current browser's localStorage.
- Clearing browser data can remove projects. Export ZIP backups regularly.
- Preview opens the HTML entry file as a local blob. Relative assets may not resolve in this first version.
- The Worker connection setting only checks `/api/status`; it does not upload or publish sites.
- No customer accounts, cloud file storage, unique customer subdomains, or public customer-site deployment are implemented.
- Do not store secrets or API keys in this public repository or in frontend JavaScript.

## Run locally

Open `index.html` in a modern browser. ZIP import/export uses JSZip from a CDN, so those features require an internet connection.

## Publish the dashboard with GitHub Pages

1. Open the repository's **Settings**.
2. Select **Pages** in the sidebar.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose branch `main` and folder `/ (root)`.
5. Save and wait for the Pages deployment to finish.

The dashboard will be available at a URL similar to:

`https://YOUR-USERNAME.github.io/aerohost-dashboard/`

## Project structure

```
aerohost-dashboard/
├── index.html
├── styles/
│   └── main.css
├── js/
│   └── app.js
└── README.md
```

## Roadmap

- [x] Dashboard prototype
- [x] Local project creation and ZIP import/export
- [x] Local file editor and preview
- [ ] Persistent cloud storage
- [ ] Authenticated project ownership
- [ ] Secure website deployment and public routing
- [ ] Custom domains and deployment history

AeroHost must enforce upload limits, path validation, isolation between customer sites, authentication, and abuse prevention before accepting public uploads.
