# MD Your Moment

Campaign module for MD Studio. The site remains on its own GitHub branch until reviewed.

## Files
- `md-your-moment.css`: isolated charcoal/gold campaign styling.
- `md-your-moment.js`: mobile photo/camera selection, phone validation, API request, download and native share.
- `../cloudflare/worker.js`: Cloudflare Workers AI image-edit endpoint.
- `../cloudflare/wrangler.toml`: Worker bindings configuration.

## Free-only deployment
1. Create a Cloudflare Worker on the Free plan.
2. Enable the Workers AI binding named `AI`.
3. Create a KV namespace on the Free plan and bind it as `DAILY_LIMITS`; put its real namespace ID in `wrangler.toml`.
4. Deploy the Worker. Do not upgrade the Cloudflare plan or enable paid billing.
5. Add the deployed Worker URL to the `data-api` attribute on the campaign section in `index.html`.

The Worker hard-stops after 10 successful generations per UTC day and does not fall back to paid providers. KV counting is a simple counter; before public launch, replace it with an atomic Durable Object or another race-safe quota mechanism if traffic may be concurrent.

## Important current scope
- The phone is validated and sent to the Worker, but it is **not yet stored** and no discount code is issued.
- There is no OTP, so a typed phone number is not proof of ownership.
- The image model is asked to preserve identity, but facial similarity must be tested; it cannot be guaranteed.
- The AI generates the portrait background only. The exact MD logo, Instagram handle, 10% offer, unique share reference and website URL should be composited deterministically in a second stage so the text is accurate.
- Instagram Story publication cannot be verified automatically for ordinary user accounts. Manual review of the unique share reference is still needed for discount approval.
- Test the daily quota and actual Cloudflare Free-plan usage in the dashboard before launch. No paid plan should be enabled.
