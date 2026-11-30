# Community Development Center — Website

Static site (HTML/CSS/JS, no build step) for Community Development Center, built to mirror the structure and mechanics of watershedbehavioralhealth.com — reskinned with a forest/emerald green palette (matched to CDC's logo family) and rewritten ARMHS + housing content.

The site is a single white theme with green accents (`styles.css`'s `:root` block) — there's no light/dark toggle. Send over a true logo file if you want these hex values fine-tuned to match it exactly.

## Header layout at different screen widths

The header (logo + name/location on the far left, page nav centered, phone + "Make a Referral" on the far right — matching watershedbehavioralhealth.com) now stays in that full inline layout down to about 1280px wide, so it shows correctly on common laptop screens (1280, 1366, 1440, and up). Below ~1280px it collapses into the hamburger menu instead of overlapping. If you ever add a 7th nav item or a longer phone/button label, re-check this breakpoint (`@media (max-width: 1279px)` near the bottom of the header rules in `styles.css`) since it's sized to the current content.

## Pages

- `index.html` — Home
- `program.html` — ARMHS (including substance use support for ARMHS-eligible clients, folded into the program rather than offered as a separate service)
- `housing.html` — Housing Support (public housing, move-in assistance, CADI/Elderly waiver navigation, eviction prevention)
- `about.html` — About Us
- `careers.html` — Careers
- `contact.html` — Contact + referral intake form (no longer linked from the nav menus — see note below — but still reachable via every "Make a Referral" button, which points at `contact.html#referral-form`)
- `styles.css`, `script.js` — shared styles and behavior (mobile nav, scroll reveal, back-to-top, form handling)

**Note:** "Contact" was removed from the header and footer navigation on every page, since "Make a Referral" already leads to that same page (and to the referral form specifically). `contact.html` itself is unchanged — the office address, hours, phone/email, and Google Map are all still there — it's just no longer listed as its own menu item. If you ever want a way back into that page other than the Referral button, add `<a href="contact.html">Contact</a>` back into the `.main-nav` and `.mobile-menu` blocks (and the footer's "Site" list) on each page.

## Deploying — GitHub + Netlify

**1. Push this folder to GitHub** (see the repo's own git history for the commands used, or run `git init && git add . && git commit -m "Initial site"` here, create an empty repo on GitHub, then `git remote add origin <url> && git branch -M main && git push -u origin main`).

**2. Connect it in Netlify:** "Add new site" → "Import an existing project" → "Deploy with GitHub" → pick this repo. Build command: leave blank. Publish directory: `.` (already set in `netlify.toml`). Every push to `main` auto-deploys from here on.

**3. Make the site public.** New Netlify projects can default to private. Go to the project's own **Project configuration → General → Visitor access** and set it to public — this is a per-project setting, separate from any team-wide default.

**4. Point a real domain at it** (optional). In your registrar's DNS, add an A record for the apex domain pointing at Netlify's load-balancer IP and a CNAME for `www` pointing at your `*.netlify.app` address — Netlify's Domain settings screen shows the exact current values and auto-provisions free HTTPS once DNS resolves.

## Turning on the forms

There are five Netlify Forms on the site now: the referral form on `contact.html` ("assessment-request"), the training access-request alert on `trainings.html` ("training-access-request", hidden; it just emails you when someone requests training access), plus three job application forms on `careers.html` — "application-front-desk", "application-mhp", and "application-supervisor". Whenever a form is added or changed, Netlify needs a rescan:

1. In the Netlify dashboard, go to **Forms** in the sidebar and click **Enable form detection** (off by default on new projects — skip this step if you already turned it on).
2. Trigger a fresh deploy: **Deploys → Trigger deploy → Deploy project without cache**, so Netlify actually rescans the pages and registers every form. All five should then show up listed under Forms.

Then, for **each** of the five forms, go to **Project configuration → Notifications → Form submission notifications → Add notification → Email notification**, choose "New form submission," pick that specific form from the dropdown, and enter the inbox that should receive it (e.g. `admin@communitydevelopment.center` for all of them, or a different inbox per role if you'd rather route applications separately) — this is free. Test each one by submitting the live form once and confirming both the on-page "thank you" message and the actual email arrive.

The notification email itself won't contain the resume as a file — Netlify links to it instead. Open the submission in **Forms → [form name] → the individual submission** in your Netlify dashboard to download the attached resume.

## Resume upload

All three job application forms (`careers.html`) now have an optional "Attach your resume" file field. A few things worth knowing:
- **It's optional, not required** — some applicants (especially for Front Desk) may not have one ready, and the form already collects plenty of background info on its own.
- **Netlify's limits:** 8MB max for the entire form submission (not just the file) and a 30-second upload timeout — both generous for a resume, which is almost always well under 1MB.
- Accepted file types are PDF and Word (`.pdf`, `.doc`, `.docx`) via the file picker's filter, though that's just a UI hint — Netlify doesn't reject other file types on its end.
- This required a change under the hood: the shared AJAX submit handler in `script.js` used to URL-encode form data before sending it, which silently drops file contents (a known limitation of that approach). It now sends the raw `FormData` object instead, which is required for file uploads to actually transmit and works fine for the other, file-free forms too.

## Editing content later

Every page repeats the same header/footer markup (no templating engine), so a sitewide change — like a new nav item or an updated phone number — needs to be applied to all six HTML files. Address/phone/email currently live in:
- The footer of every page
- `contact.html`'s "Visit Us" column and Google Maps embed/directions link
- The header's phone button (`tel:` link) on every page

## Content flagged for follow-up

Search any page for the `placeholder-flag` label — the following spots are placeholders you should replace with real content before launch:
- Home: hero image is a custom SVG illustration (not a real photo — swap in an actual team/office photo whenever you have one; see "Home page hero image" below)

Everything else (ARMHS description, housing services, contact info, About Us's founding story and team bios, Careers' culture section) reflects what you provided directly.

## About Us — founding story and team

The "Our Story" section on `about.html` tells a deliberately shortened version of how CDC started: it names Bishar Yusuf as founder, mentions the loss of his brother Mustafa as the reason he started the organization, and covers the real timeline (founded December 2023, volunteering first, 100+ clients served since 2024) — but leaves out the more sensitive personal details you shared about the circumstances of that loss, since you asked for the softer version. Let me know if you ever want to adjust how much is shared.

The "Our Team" section has real bios for Bishar Yusuf (Founder & Program Manager) and Brenna Macdonald (Clinical Supervisor, written from the background/experience you provided), plus a third card that links out to the Careers page instead of a placeholder staff bio, since there isn't a third named staff member yet — swap that in for a real bio whenever you hire.

## Careers — culture section

The "Why Work Here" section on `careers.html` now covers CDC's culture (compassion, integrity, honesty) with a short pull-quote from Bishar. The three job postings and their application forms were already real — see "Job application forms" below.

## Logo

`logo-icon.svg` (used in the header/footer brand mark) and `logo-icon.png` (used as the browser favicon) are the icon-only mark from your logo, with the "COMMUNITY DEVELOPMENT CENTER" wordmark removed — the company name still appears as text next to it, styled to match the site. The SVG was traced from the logo image you sent so it stays crisp at any size (header badge, favicon, or larger); if you have a true vector original (AI/EPS/SVG) from your designer, send it over and I can swap in the exact file.

The header is arranged with the logo, company name, and location pinned to the far left, and the phone number and "Make a Referral" button pinned to the far right, with the page nav centered between them.

## Home page hero image

The hero image on the homepage is a custom illustration built directly in the page's HTML (an inline SVG of a house and two people, in your brand colors) — not a real photo, since I don't have access to an actual photo of your team or office. It's a placeholder in spirit even though it's not flagged with `placeholder-flag` styling. Swap it for a real photo whenever you have one: replace the `<svg>...</svg>` block inside the `.hero-art` div in `index.html` with an `<img src="..." alt="...">` tag pointing at your photo file.

## Job application forms

`careers.html` has three job cards (Front Desk Receptionist, Mental Health Practitioner, Clinical Supervisor - ARMHS). Clicking a job's title reveals that role's own application form further down the page (all three forms exist on the page at once; JavaScript in `script.js` just shows/hides them, and only one is ever open at a time) and submits to its own Netlify Form — see "Turning on the forms" above for the setup steps those need. There are no outbound links to Indeed anywhere on this page; your own form is the only way to apply.

Every form starts with the same basic-information fields (name, date of birth, address, phone, email) plus a work-authorization question. The Mental Health Practitioner and Clinical Supervisor forms then add a qualifications section:

- **Mental Health Practitioner** asks about education, and which of four qualification routes best describes the applicant's experience (4,000-hour route, 2,000-hour route, coursework route, or graduate-degree route), their **TrainLink Unique ID**, plus an open notes field for them to describe their background. Picking a route now dynamically reveals only the follow-up questions that route actually needs — hours + supervision status for the 4,000/2,000-hour routes, plus a supervising-professional field for the 2,000-hour route specifically (it requires weekly supervision); semester/quarter hours + institution for the coursework route; a short note for the graduate-degree route explaining the degree itself satisfies it; and a prompt to just describe their background in the notes field if they're not sure which route fits.
- **Clinical Supervisor** asks about graduate degree, professional license/credential (LICSW, LPCC, LP, etc.), post-master's supervised hours, supervision experience, and their **TrainLink Unique ID**, plus the same kind of open notes field. Selecting "Other" for credential reveals a field to specify it; selecting "RN with mental health certification" reveals a field for the certification name.

Both of those forms link out to the Minnesota DHS TrainLink lookup tool (`https://pathlore.dhs.mn.gov/user_search/EmailSearch.aspx`) right under the Unique ID field, so an applicant who doesn't know their ID can look it up by email without leaving the page. There's also a heads-up about this at the top of the Careers page itself, above the job listings, so applicants know to have it ready before they start.

The route/credential-specific fields use the same show/hide pattern as the rest of the site (`.conditional-field` + `data-show-for="..."` in the HTML, driven by a small handler in `script.js` keyed off `data-route-trigger` on the `<select>`). If you ever add a new route or credential option, add its matching `.conditional-field` block with a `data-show-for` value that matches the `<option>`'s `value` attribute — no other JS changes needed.

**Please double-check this against current Minnesota DHS guidance before relying on it.** I built these qualification routes and fields from the ARMHS practitioner/MHP explanation you pasted into our conversation — I wasn't able to independently verify it against a live DHS source myself. Treat what applicants fill in here as a first-pass screening aid, not a compliance determination; your actual hiring/credentialing review should still confirm each candidate's qualification against the current rule text.

## ARMHS training portal (free, by email request)

`trainings.html` (the **Training** tab) offers online ARMHS staff training **free of charge**. There are **no passwords**. Anyone interested requests access with their name, email, organization and role. The admin gets an email (Netlify form "training-access-request"; set up its notification like the other forms) containing a one-time **Approve** link; clicking it opens `training-approve.html`, where one button approves the request. The learner is then emailed a sign-in link automatically. To come back later, learners enter their email on the Training page and get a new one-time sign-in link (valid 30 minutes). Admins can also approve, pause, or re-send sign-in links on `training-admin.html`.

**Pages**
- `trainings.html`: public catalog (two categories), a table matching each training to its Minn. Stat. 245I.05 requirement, and the request-access / log-in form
- `training-portal.html`: a learner's dashboard: hours toward 30 in the last 24 months, annual trainings due, start or continue modules, certificates
- `training-module.html?id=...`: the lesson, practice activities, and the graded competency check
- `training-certificate.html?c=...`: printable certificate for each completed training (`?c=all` prints the learner's full training record)
- `training-admin.html`: list of access requests (name, email, organization, role), pause or restore access, reset passwords, download the access-request list and the training log (CSV). Not linked anywhere; bookmark it.

**Categories** (defined in `netlify/content/index.mjs`)
1. *Orientation & Annual Required Training*: vulnerable adult reporting, maltreatment of minors reporting, client rights/privacy/emergency procedures (the three annual ones), plus boundaries and readiness.
2. *30-Hour Biennial Continuing Education*: ten modules (24 hours) that, with two years of the 3-hour annual refreshers (or1–or3), total 30 hours. Several of these also cover the 245I.05, subd. 3(c) pre-service topics and subd. 3(d) 90-day topics.

**How each training maps to 245I.05** (`MEETS` and `REQUIREMENTS` in `netlify/content/index.mjs`): the catalog shows it, and every certificate prints the requirement(s) it documents. The 30-hour pre-service requirement (subd. 3(c)) is only partly covered: the four modules cover all five topics in about 10 hours, and the employer must document the rest.

**Certificates** record everything 245I.05, subd. 2 requires (topics covered, trainee, trainer name and credentials, competency evaluation method and score, date, length in hours and minutes), plus the trainee's role and organization, the requirement documented, and signature lines for the trainee and the employer's reviewer.

**How it works.** Course text and quiz answer keys live in `netlify/content/modules/*.mjs`. They are served only through the `/api/training/*` Netlify Functions to signed-in learners with access, and `netlify.toml` blocks the raw files from being downloaded. Accounts and training records are stored in **Netlify Blobs** (built in, no database to set up). Quizzes are graded on the server, need 80% to pass, and reveal answers only after passing. Learners are credited the study time actually recorded on the lesson page (one-minute heartbeats while active), capped at the module's length.

**Setup before going live** (Netlify: *Project configuration → Environment variables*)

| Variable | What to put |
| --- | --- |
| `SESSION_SECRET` | Any long random string (40+ characters). Signs login cookies. |
| `ADMIN_PASSWORD` | Password for `training-admin.html` (at least 10 characters; 10 wrong tries lock that device out for 15 minutes). |
| `TRAINER_NAME`, `TRAINER_CREDENTIALS` | The qualified person responsible for the training content, printed on every certificate (e.g. your clinical supervisor and their license). **Required for the certificates to meet 245I.05, subd. 2.** |
| `RESEND_API_KEY` | From [resend.com](https://resend.com) (free plan): API Keys → Create. Sends learners their sign-in links and approval notices. |
| `EMAIL_FROM` | e.g. `Community Development Center <training@communitydevelopment.center>`. The domain must be verified in Resend (Domains → Add → add the DNS records it shows at your domain registrar). |

**Security measures:** no passwords stored; one-time, expiring, signed links for approval and sign-in; rate limits on requests, sign-in emails and admin logins; a hidden spam-trap field; API accepts JSON only (blocks cross-site form posts); session cookie is HttpOnly/Secure/SameSite; security headers (Content-Security-Policy, HSTS, Permissions-Policy, frame and referrer protection) in `netlify.toml`; source files, README and package files are blocked from download. The earlier Stripe/payment code was removed (it is in Git history if paid access is ever wanted).

**Local testing:** copy `.env.example` to `.env`, fill it in, then run `npm install` and `npx netlify dev`.

**Before publishing, have a qualified professional review every module.** The content was drafted with AI from the statutes and DHS manual as of November 2026. Laws change: 256B.0623 service limits change Jan 1, 2027, and ARMHS licensing under 245I.22/245I.24 begins Jan 1, 2028. The trainings are labeled **continuing education for unlicensed ARMHS staff** (behavioral health practitioners, rehabilitation workers, clinical trainees, peer specialists) who work under a mental health professional's treatment supervision; they document the hours 245I.05 requires. They are **not** board-approved CEUs for license renewal, so licensed staff (e.g. an LICSW) still get those from a board-approved provider. The site and certificates say so.

## Things intentionally left out

- No mention of therapy or clinical treatment anywhere on the site, per your instruction — ARMHS is described as rehabilitative/educational, not clinical.
- "Addiction Education" was removed as a named, stand-alone service (it isn't one you actually offer). Support for clients facing substance use challenges is now described as something folded into an ARMHS plan for clients who qualify — see `program.html#substance-use-support` — rather than as a separate program. This also updated: the homepage service cards (now 2, not 3), the "Which service are you interested in?" dropdown and "What are you seeking help with?" checkboxes on the referral form, and the Services list in every page's footer.
- No Privacy Policy page was built (the original site had one at `/privacy-policy`) — let me know if you want one added.
