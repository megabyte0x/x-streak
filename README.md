# X Streak

Count full 24-hour days without opening X. The number appears on the extension's toolbar icon when pinned. Click the icon to see the current streak.

## Install in Brave

1. Unzip `x-streak.zip` to a folder you can keep. If using this checkout, skip the ZIP and use the `extension/` folder instead.
2. Open `brave://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`.
4. Open the **Extensions** puzzle-piece menu and click the pin beside **X Streak**.

The streak starts at zero on installation. Opening any page on `x.com` or one of its subdomains restarts the clock, including when a redirect takes you to X. A link to X on another site does not count until you open it. Private windows are only tracked if you enable **Allow in Private** for the extension in Brave.

The extension stores one timestamp locally. It does not keep a list of URLs or send anything off-device.

## Develop

With Node.js 20+ and the `zip` command installed:

```sh
npm test
npm run build
```

There are no dependencies to install. The build writes `dist/x-streak.zip`.
