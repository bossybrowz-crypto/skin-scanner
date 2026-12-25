# Smoove Skyn Report on Netlify with EmailJS

## What is in this folder
- `public/` the page, privacy policy and terms
- `netlify/functions/skin-scan.mjs` runs the scan with the Anthropic API
- `netlify/functions/lead.js` sends each lead to your Google Sheet
- `netlify.toml` connects `/api/skin-scan`, `/api/lead`, `/privacy` and `/terms`
- `google-sheet-script.gs` the Sheet script (same as before)

## 1. Deploy to Netlify
Dragging a folder onto Netlify can skip the functions, so deploy from GitHub.
1. Upload this whole folder to a new GitHub repository, keeping the folders as they are.
2. In Netlify choose Add new site > Import an existing project > GitHub and pick the repository. Leave the build command empty. Netlify reads `netlify.toml` for the rest.
3. In Site configuration > Environment variables add `ANTHROPIC_API_KEY`, `SHEET_WEBHOOK_URL` and `SHEET_SECRET` (see README steps for the Google Sheet), then redeploy.
4. Netlify gives you a free `netlify.app` address. Use it for your Square button.

## 2. Set up EmailJS (lead notification email to you)
1. Create an EmailJS account and add an email service (connect Bossybrowz@gmail.com).
2. Create a template. Set "To email" to your own address, and Reply-To to `{{email}}`. In the body use: `{{name}}`, `{{email}}`, `{{phone}}`, `{{scan_code}}`, `{{scores}}`, `{{concerns}}`, `{{opted_in}}`, `{{opt_in_time}}`, `{{california_resident}}`.
3. Copy your Public Key, Service ID and Template ID.
4. In `public/index.html`, find the `CLINIC` block and fill in `emailjs: { publicKey, serviceId, templateId }`.
5. In EmailJS, limit the key to your site's address (allowed domains) so others cannot use it.
6. Commit the change and Netlify redeploys.

EmailJS sends email only. It cannot send texts.

## Things to know
- The first lead (name, email, phone, consent) goes to your Google Sheet when they press Analyze. The EmailJS email is sent when their scan finishes, so it also holds the scan code, scores and concerns.
- A scan that takes too long can time out on Netlify. If scans fail, add an environment variable `CLAUDE_MODEL` set to `claude-haiku-5-5`, which is faster.
- The 10-scans-per-hour limit from the other version is not included here, because functions do not share memory. Set a monthly spending limit in your Anthropic Console instead.
- The 12-month cleanup still runs from the Google Sheet trigger (`deleteOldRows`). Nothing is kept on Netlify.
- The privacy policy here also names Netlify and EmailJS. Have a lawyer review it.
