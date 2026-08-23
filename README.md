# Community Development Center — Website

Static site (HTML/CSS/JS, no build step) for Community Development Center, built to mirror the structure and mechanics of watershedbehavioralhealth.com — reskinned with a forest/emerald green palette (matched to CDC's logo family) and rewritten ARMHS + housing content.

The green values in `styles.css` (`--accent: #2FA35C`, `--accent2: #8BC34A`, etc.) are a close placeholder built around a standard forest green — they weren't sampled from the actual logo file. Send over the logo image if you want the exact hex values fine-tuned to match it precisely.

## Pages

- `index.html` — Home
- `program.html` — ARMHS + Addiction Education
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
- Home: team/office photo, both testimonials
- About Us: organization history, all three staff bios
- Careers: both job postings, "Why Work Here" benefits

Everything else (ARMHS description, housing services, contact info) reflects what you provided directly.

## Things intentionally left out

- No mention of therapy or clinical treatment anywhere on the site, per your instruction — ARMHS and Addiction Education are both described as rehabilitative/educational, not clinical.
- No Privacy Policy page was built (the original site had one at `/privacy-policy`) — let me know if you want one added.
