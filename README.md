# X Streak

Count full 24-hour days without opening X. The pinned toolbar icon shows the day count, and the popup shows the live streak in days, hours, minutes, and seconds.

## Install in Brave

1. Unzip `x-streak.zip` to a folder you can keep. If using this checkout, skip the ZIP and use the `extension/` folder instead.
2. Open `brave://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`.
4. Open the **Extensions** puzzle-piece menu and click the pin beside **X Streak**.

The streak starts at zero on installation. Opening any page on `x.com` or one of its subdomains restarts the clock, including when a redirect takes you to X. A link to X on another site does not count until you open it. Private windows are only tracked if you enable **Allow in Private** for the extension in Brave.

## Block sites and URLs

Click **X Streak** in the toolbar and enter a domain or URL prefix under **Blocked URLs**. Nothing is blocked by default.

- `reddit.com` blocks the whole site and its subdomains.
- `youtube.com/shorts` blocks that path prefix on YouTube and its subdomains, including `www.youtube.com` and `m.youtube.com`. An entry with an explicit port matches only the named host and port. Path and query matching is case-sensitive and works with both HTTP and HTTPS.

Blocked pages show the URL and the live streak timer instead of the site. Adding an entry also redirects matching tabs that are already open. A blocked visit to X does not reset the streak. To unblock a site, click **Remove** beside its entry and revisit the URL.

Brave needs to grant site access to enforce the blocklist on arbitrary sites. The extension stores the streak timestamp and the block entries locally. It does not save browsing history or send data off-device.

## Develop

With Node.js 20+ and the `zip` command installed:

```sh
npm test
npm run build
```

There are no dependencies to install. The build writes `dist/x-streak.zip`.

## Chrome Web Store

See the [publishing guide](docs/PUBLISHING.md) for the one-time unlisted listing setup and automatic updates.

## Landing page

The single-page website lives in `site/` and is hosted on Cloudflare Workers at
<https://xstreak.megabyte.sh>. It has a live, resettable example timer and Chrome/Brave
installation instructions. The downloadable ZIP is built from `extension/`, not a
separately maintained release. The preview timer is illustrative and never tracks visits.

```sh
npm run build:site
npm run serve:site
```

Open <http://localhost:3000>. No npm dependencies are required. The site uses Google
Fonts with system font fallbacks; it has no analytics or cookies. The extension itself
does not make network requests.

`npm run build:site` bundles the small static assets and extension ZIP atomically into
`dist/site/worker.mjs`. Deploy that ES module with the Cloudflare MCP or Wrangler,
using `wrangler.jsonc` (Worker: `x-streak-landing`, custom domain: `xstreak.megabyte.sh`).
The Worker only serves exact known paths and supports GET/HEAD, with a restrictive CSP.

The build also emits server-rendered SoftwareApplication/WebPage/WebSite JSON-LD,
`robots.txt`, `sitemap.xml`, `llms.txt`, and a Markdown guide at `/index.md` generated
from the page's visible features, installation steps, and FAQs. The Markdown alternate
is `noindex` with a canonical header pointing to the homepage, so it is not a competing
search landing page. The extension version in the page and schema comes from its manifest.
The inline JSON-LD is allowed by an exact CSP hash rather than `unsafe-inline`.

The 1200×630 social preview is `assets/social-card.png`; its editable SVG source is
alongside it. The page's factual copy and metadata follow [Claude SEO](https://claude-seo.md/)
guidance. Discovery files and schema help describe the product; they do not guarantee
indexing, rich results, rankings, or AI citations. Software-app rich-result eligibility
requires genuine reviews or ratings; none are fabricated here.
