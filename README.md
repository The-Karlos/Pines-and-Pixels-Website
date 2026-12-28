# Pines & Pixels website

Open `run-local.bat` to view the site in your default browser. No installation or server is required. Edit the HTML, CSS, or JavaScript files and refresh the browser to see changes.

The quote form posts JSON to the Cloudflare Worker in `worker/`, which validates the request and emails it to `ben.deloach@pinesandpixelsweb.com` through Resend with the visitor's address as reply-to. The endpoint URL is set in the `data-endpoint` attribute on each form (`#quote-form` in `quote.html` and `checkup.html`, which share the `.quote-form` handler in `script.js`). While that attribute is empty, or if sending fails, the form falls back to preparing a prefilled email (opened in the visitor's email app when no endpoint is set) and shows the message for copying. The free checkup form submits `service=Free Online Checkup` with name, business, website (optional), email, and comments (`details`); the emailed text lists every standard field, with blank ones marked “Not provided.” After changing `TO_EMAIL` in `worker/wrangler.toml`, redeploy the Worker (`npm.cmd run deploy` from `worker/` in PowerShell) for it to take effect.

### Setting up the quote endpoint

This is set up and live: the Worker is deployed at `https://pines-pixels-quote.pinesnpixels.workers.dev`, and mail is sent from the verified Resend domain `mail.pinesandpixelsweb.com` (DKIM, SPF, and DMARC records are in Porkbun DNS) using a sending-only API key restricted to that domain. To redeploy or rotate the key:

1. `FROM_EMAIL` in `worker/wrangler.toml` must use a domain verified in Resend.
2. From `worker/`, run `npx wrangler@latest login`, then set the key with `npx wrangler@latest secret put RESEND_API_KEY` and paste it at the prompt (piping a value into `secret put` may store nothing; `wrangler secret bulk <file.json>` also works). Confirm with `npx wrangler@latest secret list`. Never commit the key. In Windows PowerShell, use `npx.cmd` if script execution is disabled.
3. Check `ALLOWED_ORIGINS`, `TO_EMAIL`, and `FROM_EMAIL` in `worker/wrangler.toml`, then run `npm run deploy`.
4. The Worker URL goes in `data-endpoint` in `quote.html`.

The Worker accepts only `POST` requests from `ALLOWED_ORIGINS`, limits bodies to 20 KB, validates required fields and the request type, strips line breaks from single-line fields, and sends plain text only. A hidden `company_site` field silently discards most bot submissions, and the `QUOTE_RATE_LIMITER` binding allows about five submissions per minute per IP address (approximate, per Cloudflare location).

To test locally, `worker/.dev.vars` (git-ignored; see `worker/.dev.vars.example`) holds the Resend key; run `npm run dev` from `worker/`. Resend's `onboarding@resend.dev` sender can only deliver to your own Resend account address. Pages opened by `run-local.bat` use `file://` and send `Origin: null`, which is why the example allows `null`; keep `null` out of the production `ALLOWED_ORIGINS`. Temporarily set `data-endpoint` to `http://localhost:8787` while testing, and run the Worker tests with `npm test`.

The portfolio features the live Integrity Glass client website alongside clearly labeled fictional concepts. Add further client projects and an introduction or service area when they are ready to share.

The Services page contains the current design, care, and hosting information. The home page provides an overview and links to the relevant service sections.

The Templates page links to three fictional, standalone sample sites in `templates/`: Home Services (Quality Home Repair, with a sticky tap-to-call/free-quote bar and a sample quote form), Restaurant (Juniper Table, with a sortable full menu subpage at `templates/restaurant-menu.html`), and Professional Services (Northline Advisory, shown as a legal practice concept with a book-a-call-to-calendar button). They share `templates/demo.css`, not the marketing site's stylesheet, and each demo loads only its own font families. Each demo has sample 5-star reviews and a sample Google Business Profile card with bracketed placeholder details to replace with the client's real information. Each is a static HTML/CSS starting point; adapting a design into a WordPress, Squarespace, or Wix theme requires platform-specific implementation. Sample contact buttons lead to a Pines & Pixels quote, not to real businesses.

The Starter Website page (`starter-website.html`) is the dedicated $500 starter-site offer page, featured at the top of the Templates page and linked from Services. The Free Online Checkup page (`checkup.html`) is linked from every marketing page header (replacing the header quote button; in-page quote links are unchanged), the homepage, and footer.

The marketing site progressively enhances page entrances and button hovers with motion. On the home page, the hero content fades in from the right. Content remains visible without JavaScript or animation support, and motion is reduced when requested by the visitor's system settings.

To connect the real Google Business Profile (the homepage card is a labeled sample layout until then): claim and verify the business at google.com/business, then from the live listing copy its share link (`g.page/...` or Maps URL) and note its Place ID (e.g. from the listing URL or Google's Place ID finder). Send those to the site maintainer — no Google password is needed or should ever be shared. The site then links the card buttons to the profile, directions, and `https://search.google.com/local/writereview?placeid=<Place ID>` for reviews, and adds the profile URL as `sameAs` in the Organization JSON-LD. Honest stars/reviews can only come from that live profile; they cannot be pulled in automatically without a Places API key or a third-party reviews widget.

Every page loads the `GTM-K6G96LZS` Google Tag Manager container. To record analytics, configure and publish an analytics tag and page-view trigger in that container; the container snippet alone does not establish an analytics property. Review privacy notice and consent requirements before enabling tracking, and avoid sending quote-form details to analytics.

Quote requests include the request type, contact details, optional budget, selected hosting or care plan, sample design, and preferred platform (WordPress, Squarespace, Wix, or Custom HTML/CSS/JS). The `service`, `platform`, and `template` query parameters preselect matching choices. Links using a plan name select that plan and the ongoing management request type; the existing `New website design` link value selects New website. The contractor template option is now `Home Services - Quality Home Repair` (renamed from Hearth & Hammer); keep demo links, the quote form option, and this string in sync.

Backups are described as needed and subject to platform capabilities, with the method, retention, and limitations confirmed in the client’s service schedule. Hosting plans and website care packages are separate offerings. Care-plan monthly hours do not roll over. Sample-site photo, contact, and credential areas are clearly marked placeholders and should be replaced with actual business information before reuse.
