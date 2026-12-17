# Mhandisi Makini phone app — build plan

A simple, offline phone app for Android and iPhone. It replaces nothing yet: the
web app in `web/` keeps running while this is built.

## What the app does

1. Open the app and see your projects.
2. Pick a project and see its stages.
3. Pick a stage and record money in (received from the client) and money out (spent).
4. See one clear summary: received, spent and what's left — per stage and for the whole project.
5. Share a project as one file (email or WhatsApp). The other person imports it and
   sees the project exactly where it is.
6. Nightly backup to the phone or Google Drive.

No server, no internet and no sign-in. Everything lives on the phone.

## Decisions

| Topic | Decision |
|---|---|
| Platforms | One app for Android and iPhone, built with Expo (React Native, TypeScript). |
| Storage | Each project is one JSON file in the app's own storage. |
| Money | Whole Tanzanian shillings (TZS), stored as integers, shown as `TZS 150,000`. |
| Dates | Shown as `06 Sep 2026`. |
| Sharing | Export a `.mmproject` file; importing a file with the same project ID asks before replacing. |
| Merging | Not supported. If two people edit their own copies, whoever imports last sees the sender's version. |
| Look | Mhandisi Makini design system: charcoal, helmet yellow for the one main action, Manrope + Inter. |
| Language | English in the app and the code for now. Swahili can be added later. |

## Data model

```
Project { id, name, client?, location?, createdAt, updatedAt, stages: Stage[] }
Stage   { id, name, budget?, entries: Entry[] }
Entry   { id, kind: "in" | "out", amount, date, note }
```

Summary for a stage: received = sum of "in", spent = sum of "out", left = received − spent.
Project summary is the sum over its stages. That's the only money rule in the app.

## Parts (each one leaves a working app)

Each part fits in roughly one working session. Tick items off as they are done, so the
next session can pick up from here.

### Part 1 — Setup and look
- [x] Create the Expo app in `mobile/`
- [x] Theme: colours, fonts, spacing from the design system
- [x] Data types, money and date formatting, summary maths with tests
- [x] Local storage: save, load, list and delete project files

### Part 2 — Projects, stages and money
- [x] Projects screen: list with each project's summary, add a project
- [x] Project screen: summary card, list of stages, add / rename / delete a stage
- [x] Stage screen: summary, money in and out list, add / edit / delete an entry
- [x] Empty states and confirm-before-delete

### Part 3 — Share a project
- [x] Export a project as a `.mmproject` file through the phone's share sheet
- [x] Import a file, check it's valid, ask before replacing an existing copy
- [x] Tests for export and import

### Part 4 — Backup
- [x] Back up all projects to one file on the phone, on demand and daily
- [x] Restore from a backup file
- [x] Optional: save the backup to Google Drive through the share sheet

### Part 5 — Try it on a phone
- [ ] Run on your phone with the Expo Go app (steps in PHONE.md)
- [ ] Build an Android install file (APK) with EAS (settings ready in eas.json; steps in PHONE.md)
- [ ] Your feedback round

### Part 6 — Subcontractor agreements
What you agree with each subcontractor for a stage, what you have paid them, and what you still owe.

How it works:
- On a stage, add an **agreement**: subcontractor name (and phone, optional), the work
  (e.g. "Ground floor masonry"), the agreed amount, the date agreed, and a note. A stage can
  have several agreements (mason, steel fixer, plumber...).
- Paying a subcontractor is a normal **money out** record that you link to their agreement
  ("Record payment" on the agreement fills this in). So a payment is entered once: it counts
  in the stage's spent money and in that agreement's paid amount.
- **Extra work** agreed later is recorded on the agreement as its own amount, date and note,
  and added to the agreed total (agreed = original price + extras). No retention.
- Each agreement shows **agreed, paid and balance** (balance = agreed − paid), with a warning
  if paid goes above agreed.
- The stage and project summaries add **owed to subcontractors** (the sum of all balances) and
  **left after paying what's owed** (left − owed), which warns when the money received won't
  cover what you've agreed to pay.
- A **Subcontractors** list on the project groups agreements by person, so one mason working on
  three stages shows their total agreed, paid and balance.

Data model changes (old project files still open; they just have no agreements):
```
Stage     { ..., agreements: Agreement[] }
Agreement { id, subcontractor, phone?, work, amount, date, note, extras: Extra[] }
Extra     { id, amount, date, note }
Entry     { ..., agreementId? }   // only on "out" entries
```

Rules:
- Deleting an agreement that has payments asks first; the payments stay as plain money out.
- Moving a payment to another agreement, or unlinking it, is done by editing the payment.

Steps:
- [x] Model: agreements on stages, `agreementId` on entries, agreement / stage / project
      "owed" maths, file format version bump with old files still importing; tests
- [x] Stage screen: Subcontractors section with each agreement's agreed / paid / balance;
      add, edit and delete an agreement
- [x] Agreement screen: its payments, balance, and "Record payment"
- [x] Money out form: optional "Pay against agreement" picker
- [x] Summaries: "Owed to subcontractors" and "Left after what's owed" on stage and project
- [x] Project Subcontractors list grouped by person
- [x] Check in the phone-sized web preview
- [ ] Check on the phone

## Progress notes

- 17 Dec 2026: Parts 1–3 built. Checked in a phone-sized web preview: adding projects, stages and
  records, the totals, overspend warning, sharing a file, deleting and importing it back, replacing
  an existing copy, and rejecting a wrong file. Not yet checked on a real phone: saving files to the
  phone's storage and the share sheet (these use phone-only code). Do that first in Part 5.
- 17 Dec 2026: Part 4 built. A backup of all projects is saved on the phone the first time the app
  is used each day (phones don't let a simple app wake itself at midnight), the last 7 are kept,
  plus "Back up now", sharing a backup to Google Drive, and restoring from a backup on the phone or
  a file. Restoring brings back the projects in the backup and never deletes others. Checked in the
  web preview; phone file storage still to be checked on a real phone.
- 17 Dec 2026: Part 6 built: subcontractor agreements with extra work, payments linked to agreements,
  "owed to subcontractors" and "left after paying them" on stage and project, and a Subcontractors
  list by person. Project and backup files moved to version 2 (version 1 files still open). Checked in
  the phone-sized web preview with a sample project; totals matched by hand.
- Next: Part 5 — try it all on the phone (PHONE.md).

## How to run it

```
cd mobile
npm install
npx expo start
```

Scan the QR code with the Expo Go app on your phone.

Checks: `npm test` (money maths and project files), `npm run typecheck`, `npx eslint .`
