# MD Decor ntfy gateway

This small Google Apps Script forwards website visit events to the existing ntfy topic `md-login-7x2k`.

## One-time deployment

1. Open https://script.google.com/ and create a **New project**.
2. Replace the contents of `Code.gs` with the code in this folder's `Code.gs`.
3. Save the project as **MD Decor ntfy gateway**.
4. Select **Deploy → New deployment → Web app**.
5. Set **Execute as: Me** and **Who has access: Anyone**.
6. Deploy and complete Google's authorization prompt.
7. Copy the Web app URL ending in `/exec`. Do not share it publicly in messages.

After deployment, open the Web app URL in a browser. It should return JSON showing `"ready":true`.

## Important

The website must be configured with the deployed `/exec` URL before visit notifications can be sent. This repository intentionally does not contain a fake deployment URL. The ntfy topic remains `md-login-7x2k`.
