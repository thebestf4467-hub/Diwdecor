# MD Wheel — free Cloudflare backend

This worker is designed to run independently of Firebase so the Firebase project can remain on Spark.

## Before deployment
1. Create a Cloudflare Worker named `md-wheel`.
2. Deploy this folder using Wrangler, or connect the GitHub repository and set the Worker root directory to `workers/md-wheel`.
3. Configure the Durable Object binding and SQLite migration from `wrangler.toml`.
4. Add Worker secrets:
   - `MD_WHEEL_ADMIN_TOKEN`: a long random token; keep it private.
5. Confirm the exact production website origin and update `ALLOWED_ORIGIN` in `wrangler.toml`.
6. Deploy, then verify `GET /health` returns `{"ok":true,"service":"MD Wheel"}`.

## API
- `POST /spin` with `{"deviceId":"..." }`
- `POST /claim` with `{"deviceId":"...","name":"...","phone":"07XXXXXXXXX"}`
- `GET /admin/entries` with `Authorization: Bearer <MD_WHEEL_ADMIN_TOKEN>`

Daily quotas are enforced in a single Durable Object using SQLite:
- one 10% discount
- five free design consultations
- one gift on contracting
- unlimited "try again"

The daily key uses Asia/Baghdad. Winning slots are reserved at spin time, including unclaimed wins.

## Important limitations
- The free Worker/Durable Object quotas apply; check Cloudflare's current limits.
- A browser-generated device ID can be reset or replaced. This design enforces quotas and one spin per stored device ID, but cannot prove a real person's identity without an account or verification.
- Do not expose the admin token in browser JavaScript. The admin archive must be loaded through a protected admin-only mechanism; a public static website cannot safely store the token.
- Do not unhide the wheel until the Worker is deployed, health-checked, and the front-end is configured to use its URL.
