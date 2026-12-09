# Chrome Web Store privacy declarations

## Single purpose

Help users stay away from unwanted sites by tracking time away from X and enforcing a blocklist they control.

## Permission justifications

| Manifest permission | Justification |
| --- | --- |
| `alarms` | Updates the toolbar badge when another full day has elapsed, even when the popup is closed. |
| `declarativeNetRequestWithHostAccess` | Redirects top-level requests matching the user's blocklist to the extension's local block page. The blocklist is empty by default. |
| `storage` | Saves the streak timestamp and user-added blocklist in the browser profile and shares them between the toolbar popup and the block page. |
| `webNavigation` | Detects top-level X visits to restart the streak and enforces blocks when requests are served without a network navigation, such as service-worker responses or in-page path changes. |
| Host access: `http://*/*`, `https://*/*` | Users may block any HTTP(S) site or URL prefix. The extension needs host access to redirect matching requests and identify already-open tabs that match. It does not read page contents. |

No remote code is used. The extension does not collect or transmit data, including web history. The developer does not receive the locally stored streak or blocklist.
