# Community Development Center — Website

Static site (HTML/CSS/JS, no build step) for Community Development Center, built to mirror the structure and mechanics of watershedbehavioralhealth.com — reskinned with a forest/emerald green palette (matched to CDC's logo family) and rewritten ARMHS + housing content.

The site is a single white theme with green accents (`styles.css`'s `:root` block) — there's no light/dark toggle. Send over a true logo file if you want these hex values fine-tuned to match it exactly.

## Header layout at different screen widths

The header (logo + name/location on the far left, page nav centered, phone + "Request a Referral" on the far right — matching watershedbehavioralhealth.com) now stays in that full inline layout down to about 1280px wide, so it shows correctly on common laptop screens (1280, 1366, 1440, and up). Below ~1280px it collapses into the hamburger menu instead of overlapping. If you ever add a 7th nav item or a longer phone/button label, re-check this breakpoint (`@media (max-width: 1279px)` near the bottom of the header rules in `styles.css`) since it's sized to the current content.

## Pages

- `index.html` — Home
- `program.html` — ARMHS (including substance use support for ARMHS-eligible clients, folded into the program rather than offered as a separate service)
- `housing.html` — Housing Support (public housing, move-in assistance, CADI/Elderly waiver navigation, eviction prevention)
- `about.html` — About Us
- `careers.html` — Careers
- `contact.html` — Contact + referral intake form
- `styles.css`, `script.js` — shared styles and behavior (mobile nav, scroll reveal, back-to-top, form handling)

## Deploying — GitHub + Netlify

**1. Push this folder to GitHub** (see the repo's own git history for the commands used, or run `git init && git add . && git commit -m "Initial site"` here, create an empty repo on GitHub, then `git remote add origin <url> && git branch -M main && git push -u origin main`).

**2. Connect it in Netlify:** "Add new site" → "Import an existing project" → "Deploy with GitHub" → pick this repo. Build command: leave blank. Publish directory: `.` (already set in `netlify.toml`). Every push to `main` auto-deploys from here on.

**3. Make the site public.** New Netlify projects can default to private. Go to the project's own **Project configuration → General → Visitor access** and set it to public — this is a per-project setting, separate from any team-wide default.

**4. Point a real domain at it** (optional). In your registrar's DNS, add an A record for the apex domain pointing at Netlify's load-balancer IP and a CNAME for `www` pointing at your `*.netlify.app` address — Netlify's Domain settings screen shows the exact current values and auto-provisions free HTTPS once DNS resolves.

## Turning on the forms

There are four Netlify Forms on the site now: the referral form on `contact.html` ("assessment-request"), plus three job application forms on `careers.html` — "application-front-desk", "application-mhp", and "application-supervisor". Whenever a form is added or changed, Netlify needs a rescan:

1. In the Netlify dashboard, go to **Forms** in the sidebar and click **Enable form detection** (off by default on new projects — skip this step if you already turned it on).
2. Trigger a fresh deploy: **Deploys → Trigger deploy → Deploy project without cache**, so Netlify actually rescans the pages and registers every form. All four should then show up listed under Forms.

Then, for **each** of the four forms, go to **Project configuration → Notifications → Form submission notifications → Add notification → Email notification**, choose "New form submission," pick that specific form from the dropdown, and enter the inbox that should receive it (e.g. `admin@communitydevelopment.center` for all of them, or a different inbox per role if you'd rather route applications separately) — this is free. Test each one by submitting the live form once and confirming both the on-page "thank you" message and the actual email arrive.

## Editing content later

Every page repeats the same header/footer markup (no templating engine), so a sitewide change — like a new nav item or an updated phone number — needs to be applied to all six HTML files. Address/phone/email currently live in:
- The footer of every page
- `contact.html`'s "Visit Us" column and Google Maps embed/directions link
- The header's phone button (`tel:` link) on every page

## Content flagged for follow-up

Search any page for the `placeholder-flag` label — the following spots are placeholders you should replace with real content before launch:
- Home: hero image is a custom SVG illustration (not a real photo — swap in an actual team/office photo whenever you have one; see "Home page hero image" below)
- About Us: organization history, all three staff bios
- Careers: "Why Work Here" benefits (the three job postings and their application forms are real — see "Job application forms" below)

Everything else (ARMHS description, housing services, contact info) reflects what you provided directly.

## Logo

`logo-icon.svg` (used in the header/footer brand mark) and `logo-icon.png` (used as the browser favicon) are the icon-only mark from your logo, with the "COMMUNITY DEVELOPMENT CENTER" wordmark removed — the company name still appears as text next to it, styled to match the site. The SVG was traced from the logo image you sent so it stays crisp at any size (header badge, favicon, or larger); if you have a true vector original (AI/EPS/SVG) from your designer, send it over and I can swap in the exact file.

The header is arranged with the logo, company name, and location pinned to the far left, and the phone number and "Request a Referral" button pinned to the far right, with the page nav centered between them.

## Home page hero image

The hero image on the homepage is a custom illustration built directly in the page's HTML (an inline SVG of a house and two people, in your brand colors) — not a real photo, since I don't have access to an actual photo of your team or office. It's a placeholder in spirit even though it's not flagged with `placeholder-flag` styling. Swap it for a real photo whenever you have one: replace the `<svg>...</svg>` block inside the `.hero-art` div in `index.html` with an `<img src="..." alt="...">` tag pointing at your photo file.

## Job application forms

`careers.html` has three job cards (Front Desk Receptionist, Mental Health Practitioner, Clinical Supervisor - ARMHS), matching the postings you linked from your Indeed employer dashboard. Clicking a job's title reveals that role's own application form further down the page (all three forms exist on the page at once; JavaScript in `script.js` just shows/hides them, and only one is ever open at a time) and submits to its own Netlify Form — see "Turning on the forms" above for the setup steps those need.

Every form starts with the same basic-information fields (name, date of birth, address, phone, email) plus a work-authorization question. The Mental Health Practitioner and Clinical Supervisor forms then add a qualifications section:

- **Mental Health Practitioner** asks about education, and which of four qualification routes best describes the applicant's experience (4,000-hour route, 2,000-hour route, coursework route, or graduate-degree route), their **TrainLink Unique ID**, plus an open notes field for them to describe their background.
- **Clinical Supervisor** asks about graduate degree, professional license/credential (LICSW, LPCC, LP, etc.), post-master's supervised hours, supervision experience, and their **TrainLink Unique ID**, plus the same kind of open notes field.

Both of those forms link out to the Minnesota DHS TrainLink lookup tool (`https://pathlore.dhs.mn.gov/user_search/EmailSearch.aspx`) right under the Unique ID field, so an applicant who doesn't know their ID can look it up by email without leaving the page. There's also a heads-up about this at the top of the Careers page itself, above the job listings, so applicants know to have it ready before they start.

**Please double-check this against current Minnesota DHS guidance before relying on it.** I built these qualification routes and fields from the ARMHS practitioner/MHP explanation you pasted into our conversation — I wasn't able to independently verify it against a live DHS source myself. Treat what applicants fill in here as a first-pass screening aid, not a compliance determination; your actual hiring/credentialing review should still confirm each candidate's qualification against the current rule text.

## Things intentionally left out

- No mention of therapy or clinical treatment anywhere on the site, per your instruction — ARMHS is described as rehabilitative/educational, not clinical.
- "Addiction Education" was removed as a named, stand-alone service (it isn't one you actually offer). Support for clients facing substance use challenges is now described as something folded into an ARMHS plan for clients who qualify — see `program.html#substance-use-support` — rather than as a separate program. This also updated: the homepage service cards (now 2, not 3), the "Which service are you interested in?" dropdown and "What are you seeking help with?" checkboxes on the referral form, and the Services list in every page's footer.
- No Privacy Policy page was built (the original site had one at `/privacy-policy`) — let me know if you want one added.
