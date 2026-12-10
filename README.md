# School ID Card System (Student & Parent cards for HiTi printers)

A web app for designing and printing **student ID cards** and **parent / guardian pick-up cards**
on a **HiTi card printer** (CS-200e, CS-220e, CS-290e and similar).

- **Hosting, database, login, photos:** Firebase (Hosting, Firestore, Auth, Storage)
- **Deploys:** GitHub Actions deploys to Firebase on every push to `main`
- **No build step:** plain HTML, CSS and JavaScript in `public/`

## Features

| | |
|---|---|
| Students | Add, edit, delete and search students. Filter by grade. Take or upload a photo (auto-cropped to 4:5). Import from CSV. |
| Parents | Parent / guardian / driver records linked to one or more students. The back of the card lists the children they may pick up, with photos. |
| Cards | True CR80 size (85.6 × 54 mm), portrait or landscape. School logo, colours, QR code with the ID, a front and a back. |
| Print queue | Batch-print many cards: front only, back only, or front + back (duplex). Set the number of copies. |
| History | Each print is logged with who printed it and when. Each card keeps a print count. |
| Settings | School name (plus a second language), address, logo, card colours, academic year, signatory, back text, and printer offset calibration. |
| Security | Only users listed in the Firestore `staff` collection can sign in. Only `admin` users can change settings. |

## Project layout

```
public/
  index.html            app UI
  css/style.css         app styling
  css/card.css          card design + print layout (@page = card size)
  js/firebase-config.js ← put your Firebase web config here
  js/firebase.js        Firebase SDK setup
  js/app.js             app logic
  js/cards.js           card templates (edit here to change the design)
  js/csv.js             CSV parser
  vendor/qrcode.js      QR code generator (MIT)
firestore.rules         database security rules
storage.rules           photo storage security rules
firebase.json           Firebase Hosting config
.github/workflows/firebase-deploy.yml   GitHub → Firebase auto-deploy
samples/*.csv           example import files
```

## Setup

### 1. Create the Firebase project
1. Go to <https://console.firebase.google.com> → **Add project**.
2. **Build → Authentication → Get started → Email/Password → Enable.**
3. **Build → Firestore Database → Create database** (production mode).
4. **Build → Storage → Get started.** Storage needs the Blaze plan for new projects, but small schools usually stay inside the free quota.
5. **Project settings → General → Your apps → Web (</>)**. Register a web app (you'll copy its config in step 3).
   (To run locally instead, paste the values into `public/js/firebase-config.js` and your project ID into `.firebaserc`.)

### 2. Create the first admin user
1. **Authentication → Users → Add user**: enter the email and password. Copy the user's **UID**.
2. **Firestore → Start collection** `staff` → Document ID = *that UID* → field `role` (string) = `admin`.
   Optionally add `name` and `email` fields too.
3. Add more staff the same way. Use `role` = `staff` for people who should print but not change settings.

### 3. Connect GitHub to Firebase (auto-deploy)
1. Firebase console → **Project settings → Service accounts → Generate new private key**. A JSON file downloads.
2. GitHub repo → **Settings → Secrets and variables → Actions**:
   - **Secrets** tab → **New repository secret** `FIREBASE_SERVICE_ACCOUNT` = the whole JSON file content
   - **Variables** tab → **New repository variable** `FIREBASE_PROJECT_ID` = your project ID (e.g. `eis-idcard`)
   - **Variables** tab → **New repository variable** `FIREBASE_WEB_CONFIG` = the `firebaseConfig = { ... }` snippet from
     *Project settings → General → Your apps → Web app → SDK setup and configuration → Config*.
     The workflow writes it into `public/js/firebase-config.js` at deploy time, so you don't need to edit that file.
3. Push to `main`, or run the workflow by hand: **Actions → Deploy to Firebase → Run workflow**.
   The workflow deploys the site plus the Firestore and Storage rules.
   Pull requests get a 7-day preview URL.

   If the deploy fails with a permission error, open Google Cloud **IAM** and give the
   `firebase-adminsdk-…` service account the **Firebase Admin** role.
   Turn on Firestore and Storage (step 1) before the first deploy.

Your site is then live at `https://YOUR_PROJECT_ID.web.app`.

### Run locally (optional)
```bash
npx firebase-tools emulators:start --only hosting
```
Or serve `public/` with any static server, e.g. `python3 -m http.server -d public 8080`.

## Printing on a HiTi card printer

1. Install the HiTi Windows or macOS driver from HiTi's support site and print the driver's test card.
2. In the driver **Printing Preferences**:
   - Paper / card size: **CR80** (sometimes listed as *Card 54 × 86 mm*)
   - Orientation: match the app's setting (portrait or landscape)
   - For two-sided cards on a duplex model: enable **Duplex / Print both sides**.
     The app sends front, back, front, back… as consecutive pages.
   - Ribbon: YMCKO
3. In the app: add cards to the **Print queue** → **Print to HiTi**. In the browser print dialog:
   - Printer: your HiTi
   - Margins: **None**, Scale: **100%** (not "Fit to page")
   - **Background graphics: ON** (otherwise the coloured bands won't print)
   - Chrome or Edge recommended.
4. After printing, confirm the prompt to log the print and clear the queue.

**Calibration:** if the print is shifted or shows a thin white edge, change *Settings → Printer calibration*.
Move it with horizontal/vertical offset (mm). Set bleed to 101–102% to print edge to edge.

## CSV import

Header names are not case-sensitive. See `samples/students.csv` and `samples/parents.csv`.

- **Students:** `studentId, fullName, fullNameLocal, gender, dob, grade, className, bloodType, emergencyPhone, validUntil`
- **Parents:** `parentId, fullName, fullNameLocal, relationship, phone, validUntil, studentIds`
  (`studentIds` = student IDs separated by `;`)

Dates use `YYYY-MM-DD`. Rows with an ID that already exists update the existing record.
Photos are added afterwards from each person's **Edit** dialog.

## Customising the card design

Card layouts are in `public/js/cards.js` (HTML) and `public/css/card.css` (all sizes in mm and pt).
The Settings page shows a live preview of all four card sides.
