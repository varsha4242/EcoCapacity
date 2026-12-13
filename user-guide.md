# Demonstration and screenshot guide

Open Alternatives, choose a visit date and visitor count, then Search. Category and district narrow the list. Preferred category adjusts ranking. Expand the score to inspect contributions. Check the observation source and timestamp, then select Plan visit. Verify the date, time and party before confirming as a tourist. With no results, expand the exclusion counts, change date or reset. Browse all destinations also shows places outside the recommendation criteria.

On small screens open Menu and use Escape to close it. Check keyboard focus, navigation, footer, forms and table scrolling at 1440, 1280, 1024, 768, 390 and 360 CSS pixels. Record desktop and phone results separately for all three roles.

Use disposable local accounts and synthetic examples. Open http://127.0.0.1:5173 in a browser with a writable development environment. Use the exact host to match APP_ORIGIN. Seed the admin first, then separately register one tourist and one community member. Use separate browser profiles or log out between accounts.

## Administrator
1. Sign in and open Inventory. Use a dedicated test destination for edits. Avoid changing a seeded beach because manual readings make the site ineligible for synthetic refresh.
2. For the worked example set capacity to 3500, water to 10000 L, waste to 1000 kg and both traffic and parking to 100. Enter a current observation with 4200 visitors, 8000 L water, 750 kg waste, traffic 85 and occupied parking 85. Expect 120% utilization, 700 excess visitors and 88 CRITICAL.
3. Open Alternatives. Compare the explanation with the latest eligible reading and available slot. If seed-only observations expire, run `npm.cmd run demo:refresh` locally and reload. Capture the result and selected date. Never share account identifiers, private reports or reservation references.
4. Use Overview for counts, Reservations for limited plan records and Reports to verify or reject submissions. Add a resolution note before resolving verified issues.

## Tourist
1. Explore by category and district, check a visit date and compare the crowd chart. Open Baga and inspect each pressure contribution.
2. Choose an eligible alternative. Check its slot time in IST, available seats and party size. Confirm once and retain the reference. Reuse the same form after a network error. Check the reference in the tourist dashboard, reload and restart the service to check persistence.
3. Cancel an upcoming visit and verify the seat count returns. To demonstrate a race, use two tourist sessions viewing the same final seat. Confirm one, then submit the stale form in the second. Expect a conflict and refreshed inventory. Oversized values may be prevented directly by form validation.

## Community
Submit an Excessive waste report with severity, time and a short description. Log in as admin and verify the report. Record a resolution note and resolve. Sign in as the original community member and confirm after reviewing the note. A different resident must not see the report.

## Screenshots and recording

Use the development server on port 5173. Run [the local viewport check](http://127.0.0.1:5173/tests/viewport.html) with the tab visible and record the summary. Then capture the native date picker, a selected group size and the same values in Plan visit. Use the timed script in INTERVIEW_GUIDE.md. Redact emails, private report details and all but the last few characters of reservation references.
The README includes 13 public desktop captures from screenshots/. For additional evidence, use a signed-out or disposable demonstration session. Use Edge DevTools device emulation at 390 × 844 and a desktop viewport such as 1440 × 900. Inspect keyboard focus, wrapping, form errors, chart labels, scrolling tables and the browser console. Use Ctrl+Shift+S in Edge or Win+Shift+S on Windows and save reviewed PNGs in screenshots/. Use demonstration-only identities and crop out private data, session tokens, credentials and unrelated tabs.

- Home and Explore results
- Destination detail, pressure breakdown and alternatives
- Booking form, successful reference and tourist history
- Admin overview and inventory
- Community form and confirmed timeline

Use the five-minute recording script in INTERVIEW_GUIDE.md. The published selection excludes the populated login form. No video link has been supplied.
