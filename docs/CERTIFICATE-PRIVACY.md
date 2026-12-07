# Skoura privacy: the SJP-5 exam and certificates

Everything else in Skoura stays on your computer. The SJP-5 exam and
certificates are the one part that uses a Skoura server, and only when you
choose to take the SJP-5 exam.

## Who is responsible

Skoura is run by its developer, in South Africa. For anything about
your data, write to **support@skoura.app**.

Under South Africa's Protection of Personal Information Act (POPIA), the
developer is the "responsible party". For Europe's GDPR, the developer is the
"controller".

## What is sent, and why

| When | What is sent | Why |
| --- | --- | --- |
| Starting the exam | A check that you're a person (Cloudflare Turnstile), and an ID for this computer. The ID is made from Windows' own ID for the computer, scrambled with a Skoura-only key so it can't be turned back into Windows' ID or matched with any other app | To stop automated abuse, and so the 24-hour wait after a fail can't be skipped by reinstalling |
| Handing in a section | Your answers | To mark the exam |
| Leaving Skoura during a section | That Skoura stopped being the active window. Never which app or window you went to, or anything on your screen | To apply the exam's rule: one warning, then the sitting ends |
| Claiming a certificate | The name you type, and your confirmations (age group, consent to the public page, agreement to the certificate terms). Skoura also says which kind of certificate it can save (SJP-5) | To make and sign the certificate |

Your answers are used only to mark the exam. The answers themselves are **not
kept**. For each question, only whether it was right is kept, with the sitting
record (30 days). That way, if a question turns out to be faulty, it can be
removed and everyone's result recomputed fairly.

Skoura never asks for an email address, phone number, account or password.

## What is kept, and for how long

| Data | How long | Why |
| --- | --- | --- |
| Your certificate: ID, name, level, date, scores, distinction, signing key ID | Until you ask for it to be deleted | So the certificate can be verified |
| Exam sitting records: a random ID, a scrambled device ID, times, scores, which questions were right, and how many times Skoura was left during the exam (at most two) and when | 30 days, then deleted | Fair use and abuse checks, and fixing a faulty question |
| Your IP address | **Never stored as it is.** It is scrambled with a secret key and the day's date, so it can't be turned back into the address, and used only to count requests. Those counts are deleted within 3 days | Rate limiting |

Skoura has request logging switched off, so no log holds names, answers or IP
addresses.

**Under 18, or no public page:** if you confirm you're under 18, or choose no
public page, your certificate is made and signed in the app only. **Your name is never stored on Skoura's server**, and
there is no public page. Only the anonymous sitting record above is kept.

## The public verification page (18 and over)

Your certificate's page shows your name, the level, the date, "Passed", and
"with distinction" if you earned it. It never shows your scores.

- Only someone with the exact certificate ID (or its QR code) can open it.
- There is no list, and no search by name. The site's search box finds a
  certificate only by its exact ID.
- It asks search engines not to index it.

You agree to this page when you claim the certificate. You can withdraw that
agreement at any time by asking for the certificate to be deleted.

## Checking a certificate on the website

Anyone with a certificate's ID or QR code can check it on Skoura's certificate
website. The website sets no cookies and has no accounts, tracking, analytics
or ads.

- A lookup sends only the certificate ID you type. Skoura doesn't keep it.
- To allow at most 30 lookups a minute, Cloudflare counts requests by a
  scrambled form of your IP address, for about a minute.
- Skoura stores nothing about your visit.

## Adding your certificate to LinkedIn

For a certificate with a public page, **Add to your LinkedIn profile** opens
LinkedIn's own form in your browser, with the certificate's name, Skoura as the
issuer, the month and year, the certificate ID and its public page filled in.
Your name isn't in the link. Skoura sends nothing to LinkedIn itself: you check
the details there and decide whether to save them, under LinkedIn's own terms
and privacy policy.

## Legal basis

Your **consent**, which you give when you start the SJP-5 exam and
when you claim a certificate. You can withdraw it at any time. Data already
used lawfully stays lawful, but your certificate and its page are deleted.

## Who processes the data for Skoura

The exam and the certificates run on **Cloudflare** (Cloudflare Workers, D1
and Turnstile). Cloudflare processes the data on Skoura's behalf under its Data
Processing Addendum.

- **Stored data stays in the European Union.** Skoura's database is set to
  Cloudflare's EU jurisdiction.
- **Requests are handled wherever is nearest.** They pass through
  Cloudflare's data centre closest to you, which may be outside South Africa
  and the EU, under the safeguards the addendum sets out.

Nothing is sold, shared for advertising, or used to build a profile of you.

## Your rights

You can ask:

- what data Skoura holds about you;
- for it to be corrected. A certificate is signed, so its name can't be
  edited: it can be deleted, and a new sitting gives a new certificate;
- for it to be deleted.

Write to **support@skoura.app** with your certificate ID. Skoura
can only find your data by that ID, because it holds nothing else that
identifies you. Requests are answered within 30 days.

You can also complain to a regulator:

- in South Africa, the **Information Regulator** (inforegulator.org.za);
- in the EU, your country's data protection authority.

## Changes

If this notice changes, Skoura asks you to read it again before you next take
the SJP-5 exam.

