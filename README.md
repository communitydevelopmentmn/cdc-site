# Community Development Center — Website

Static site (HTML/CSS/JS, no build step) for Community Development Center, built to mirror the structure and mechanics of watershedbehavioralhealth.com — reskinned with a forest/emerald green palette (matched to CDC's logo family) and rewritten ARMHS + housing content.

The site loads with a white theme by default; the toggle in the header switches to a forest-green theme (`--bg: #14532D` and related tokens in `styles.css`) built around the teal in your logo. Earlier drafts of the green theme were nearly black — it's now a clearly green background with text/buttons re-checked for contrast. Send over a true logo file if you want these hex values fine-tuned to match it exactly.

## Header layout at different screen widths

The header (logo + name/location on the far left, page nav centered, phone + "Request a Referral" on the far right — matching watershedbehavioralhealth.com) now stays in that full inline layout down to about 1280px wide, so it shows correctly on common laptop screens (1280, 1366, 1440, and up). Below ~1280px it collapses into the hamburger menu instead of overlapping. If you ever add a 7th nav item or a longer phone/button label, re-check this breakpoint (`@media (max-width: 1279px)` near the bottom of the header rules in `styles.css`) since it's sized to the current content.

## Pages

- `index.html` — Home
- `program.html` — ARMHS (including substance use support for ARMHS-eligible clients, folded into the program rather than offered as a separate service)
- `housing.html` — Housing Support (public housing, move-in assistance, CADI/Elderly waiver navigation, eviction prevention)
- `about.html` — About Us
- `careers.html` — Careers
- `contact.html` — Contact + referral intake form
- `styles.css`, `script.js` — shared styles and behavior (theme toggle, mobile nav, scroll reveal, back-to-top, form handling)

## Deploying — GitHub + Netlify

**1. Push this folder to GitHub** (see the repo's own git history for the commands used, or run `git init && git add . && git commit -m "Initial site"` here, create an empty repo on GitHub, then `git remote add origin <url> && git branch -M main && git push -u origin main`).

**2. Connect it in Netlify:** "Add new site" → "Import an existing project" → "Deploy with GitHub" → pick this repo. Build command: leave blank. Publish directory: `.` (already set in `netlify.toml`). Every push to `main` auto-deploys from here on.

**3. Make the site public.** New Netlify projects can default to private. Go to the project's own **Project configuration → General → Visitor access** and set it to public — this is a per-project setting, separate from any team-wide default.

**4. Point a real domain at it** (optional). In your registrar's DNS, add an A record for the apex domain pointing at Netlify's load-balancer IP and a CNAME for `www` pointing at your `*.netlify.app` address — Netlify's Domain settings screen shows the exact current values and auto-provisions free HTTPS once DNS resolves.

## Turning on the referral form

This needs two manual steps the first time — easy to miss:

1. In the Netlify dashboard, go to **Forms** in the sidebar and click **Enable form detection** (off by default on new projects).
2. Trigger one fresh deploy afterward: **Deploys → Trigger deploy → Deploy project without cache**, so Netlify actually rescans the pages and registers the form. It should then show up listed under Forms as "assessment-request".

Then, under **Project configuration → Notifications → Form submission notifications → Add notification → Email notification**, choose "New form submission," enter the inbox that should receive referrals (e.g. `admin@communitydevelopment.center`), and save — this is free. Test it by submitting the live form once and confirming both the on-page "thank you" message and the actual email arrive.

## Editing content later

Every page repeats the same header/footer markup (no templating engine), so a sitewide change — like a new nav item or an updated phone number — needs to be applied to all six HTML files. Address/phone/email currently live in:
- The footer of every page
- `contact.html`'s "Visit Us" column and Google Maps embed/directions link
- The header's phone button (`tel:` link) on every page

## Content flagged for follow-up

Search any page for the `placeholder-flag` label — the following spots are placeholders you should replace with real content before launch:
- Home: hero image is a custom SVG illustration (not a real photo — swap in an actual team/office photo whenever you have one; see "Home page hero image" below)
- About Us: organization history, all three staff bios
- Careers: both job postings, "Why Work Here" benefits

Everything else (ARMHS description, housing services, contact info) reflects what you provided directly.

## Logo

`logo-icon.svg` (used in the header/footer brand mark) and `logo-icon.png` (used as the browser favicon) are the icon-only mark from your logo, with the "COMMUNITY DEVELOPMENT CENTER" wordmark removed — the company name still appears as text next to it, styled to match the site. The SVG was traced from the logo image you sent so it stays crisp at any size (header badge, favicon, or larger); if you have a true vector original (AI/EPS/SVG) from your designer, send it over and I can swap in the exact file.

The header is arranged with the logo, company name, and location pinned to the far left, and the phone number and "Request a Referral" button pinned to the far right, with the page nav centered between them.

## Home page hero image

The hero image on the homepage is a custom illustration built directly in the page's HTML (an inline SVG of a house and two people, in your brand colors) — not a real photo, since I don't have access to an actual photo of your team or office. It's a placeholder in spirit even though it's not flagged with `placeholder-flag` styling. Swap it for a real photo whenever you have one: replace the `<svg>...</svg>` block inside the `.hero-art` div in `index.html` with an `<img src="..." alt="...">` tag pointing at your photo file.

## Things intentionally left out

- No mention of therapy or clinical treatment anywhere on the site, per your instruction — ARMHS is described as rehabilitative/educational, not clinical.
- "Addiction Education" was removed as a named, stand-alone service (it isn't one you actually offer). Support for clients facing substance use challenges is now described as something folded into an ARMHS plan for clients who qualify — see `program.html#substance-use-support` — rather than as a separate program. This also updated: the homepage service cards (now 2, not 3), the "Which service are you interested in?" dropdown and "What are you seeking help with?" checkboxes on the referral form, and the Services list in every page's footer.
- No Privacy Policy page was built (the original site had one at `/privacy-policy`) — let me know if you want one added.
