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
- `www.youtube.com/shorts` blocks that path prefix on that exact host. Path and query matching is case-sensitive and works with both HTTP and HTTPS.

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
