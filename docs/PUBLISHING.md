# Publish X Streak to the Chrome Web Store

Publish once as an **unlisted** extension. Anyone with the store link can install it, but it won't appear in store search. After you install the store version in Brave, Brave handles updates automatically.

## 1. Set up the store listing once

1. Sign in to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) with the Google account that will own X Streak. Accept the developer agreement, pay the one-time developer registration fee (US$5), and [enable two-step verification](https://support.google.com/accounts/answer/185839) if required.
2. From the latest `main`, run `npm test` and `npm run build` with Node.js and `zip` installed. In the dashboard, choose **New item** and upload `dist/x-streak.zip`.
3. In **Store listing**, use the text and images in [store/LISTING.md](../store/LISTING.md). In **Privacy**, use [store/PERMISSIONS.md](../store/PERMISSIONS.md) for the single purpose and permission justifications. Declare no remote code and no data collection, and confirm the applicable data-use certifications. Use the [privacy policy on GitHub](https://github.com/megabyte0x/x-streak/blob/main/store/PRIVACY.md) as the policy URL; it must be publicly accessible without signing in.
4. In **Distribution**, select **Unlisted** and choose the regions where users can install the extension. Submit for review with automatic publishing after approval. Copy the 32-character **item ID** from the dashboard item (this is also the extension ID). In **Publisher → Settings**, copy your **publisher ID**.
5. Once approved, share the store link: `https://chromewebstore.google.com/detail/<item-id>`. Open it in Brave and choose **Add to Brave**. Disable or remove the old unpacked copy to avoid duplicate badges and blocks. The store installation uses a separate browser identity; its streak and blocklist start fresh.

## 2. Connect GitHub to the store once

1. In the [Google Cloud console](https://console.cloud.google.com/), create or select a project and enable the [Chrome Web Store API](https://console.cloud.google.com/apis/library/chromewebstore.googleapis.com).
2. Under **Google Auth Platform**, configure the consent screen and audience. For a personal Google account, use an **External** app. Move it to **In production** before getting the final refresh token; an External app in **Testing** issues refresh tokens that expire after seven days for this scope. If Google requires verification for your setup, follow the instructions it shows.
3. Under **Clients**, create an OAuth client of type **Web application**. Add `https://developers.google.com/oauthplayground` to **Authorized redirect URIs**. Save the client ID and client secret.
4. Open the [OAuth 2.0 Playground](https://developers.google.com/oauthplayground). Open the gear menu, enable **Use your own OAuth credentials**, and enter that client ID and secret. In step 1 enter `https://www.googleapis.com/auth/chromewebstore` as the scope and click **Authorize APIs**. Sign in with the store publisher account. In step 2 click **Exchange authorization code for tokens** and copy the **refresh token**. See the [official API setup guide](https://developer.chrome.com/docs/webstore/using-api) if the labels differ.
5. Open [repository Actions settings](https://github.com/megabyte0x/x-streak/settings/secrets/actions). Add these **repository secrets**:

   | Secret | Value |
   | --- | --- |
   | `CWS_EXTENSION_ID` | The store item ID from step 1. |
   | `CWS_CLIENT_ID` | The Google OAuth client ID. |
   | `CWS_CLIENT_SECRET` | The Google OAuth client secret. |
   | `CWS_REFRESH_TOKEN` | The refresh token from the OAuth Playground. |

   On the **Variables** tab, add the repository variable `CWS_PUBLISHER_ID` with the Chrome Web Store publisher ID. Do not commit these credentials or paste them into issues or pull requests.

## Release updates

- Increase `version` in `extension/manifest.json` for every release, and keep `package.json` in sync. The store requires a greater version to accept an update.
- Merge the version bump to `main`. [The workflow](../.github/workflows/publish.yml) runs the tests, builds the ZIP, then uploads and submits it for review through the Chrome Web Store API. It keeps the listing's existing visibility. Store review can delay availability; approval publishes the update and Brave installs it on its normal update schedule.
- Pull requests run tests and build the ZIP without using store credentials. The publish step skips cleanly while configuration is missing. It also skips a version already published or awaiting review.
- To retry, use **Actions → Test and publish extension → Run workflow** and select **main**. If a failed run already uploaded the ZIP and a retry reports a duplicate version, check the developer dashboard: submit the uploaded draft there, or bump the manifest version and try again.
