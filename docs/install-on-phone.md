# Installing the app on a phone

Finance Wingman is a progressive web app (PWA). Once installed from the
browser, it opens from a home screen icon in its own window, without the
browser address bar. The app name is "Finance Wingman" and the home screen
label is "Wingman".

## Requirements

- The app must be served over **HTTPS**. Installation is not offered for
  plain-HTTP pages.
- Plain-HTTP addresses on your local network (for example
  `http://192.168.1.20:3000`) do not allow installation. `http://localhost`
  is the only plain-HTTP address that works.
- The app itself needs a network connection to show data. See
  [Offline use](#offline-use).

## Android (Chrome)

1. Open the app's HTTPS address in Chrome and sign in.
2. Open the Chrome menu (three dots) and choose **Install app**, or
   **Add to Home screen** on versions that label it that way.
3. Confirm. The app is added to the home screen and launches in its own
   window.

When Chrome offers the install prompt, **Settings → Install the app** shows
an **Install** button that starts the same flow.

## iOS (Safari)

1. Open the app's HTTPS address in **Safari** and sign in.
2. Tap the **Share** button, then choose **Add to Home Screen**.
3. Confirm with **Add**. Open the new home screen icon.

Other iOS browsers are not covered here; use Safari.

### Signing in on iOS

The installed app keeps its own cookies and does not share them with
Safari. The sign-in link in the email opens in Safari, so signing in with
the link would sign in Safari, not the installed app.

To sign in inside the installed app:

1. Open the installed app and enter your email address.
2. Open the email on your phone and copy the **6-digit code**. You can
   also open the link in Safari to sign in there.
3. Type the 6-digit code in the installed app. By default, codes expire after
   15 minutes and can be used once.

## Offline use

Only the **offline screen** works without a connection. The service worker
stores the offline page and the static files it needs (the `/offline` route
and `/_next/static/` assets). When a page cannot be loaded, the app shows
"You're offline" with a **Retry** button.

Nothing else is stored on the device: no page HTML, account data,
transactions or API responses are cached. Pages, server actions and API
calls always go to the network.

## Updates

The app loads its pages from the server, so after a deploy the next time
you open it you get the new version. The service worker file (`/sw.js`) is
served with `Cache-Control: no-cache`, so browsers check it for changes
instead of reusing an old copy. The offline page and its files are stored
again on the first successful page load after the worker starts.

You do not need to reinstall the app after an update.
