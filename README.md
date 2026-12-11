# School ID Card System (Student & Parent cards for HiTi printers)

A web app for designing and printing **student ID cards** and **parent / guardian pick-up cards**
on a **HiTi card printer** (CS-200e, CS-220e, CS-290e and similar).

- **Hosting, database, login, photos:** Firebase Hosting, Firestore and Auth, all on the free Spark plan.
  Photos are stored in Firestore, so Cloud Storage (and billing) is not needed.
- **Deploys:** GitHub Actions deploys to Firebase on every push to `main`
- **No build step:** plain HTML, CSS and JavaScript in `public/`

## Features

| | |
|---|---|
| Students | Add, edit, delete and search students. Filter by grade. Take or upload a photo (auto-cropped to 4:5). Import from CSV. |
| Parents | Parent / guardian / driver records linked to one or more students. The back of the card lists the children they may pick up, with photos. |
| Cards | True CR80 size (85.6 × 54 mm), portrait or landscape. School logo, colours, QR code with the ID, a front and a back. |
| Departments | Configure departments (e.g. Khmer Program, English Program) in Settings, with a short card label and an optional card colour. A student has a main department and can study in a **second department**, each with its own grade and class. Both appear on the card ("KH Grade 5 / A", "EN Level 3 / B"), in the list, in the filter, on the parent card and in import/export. |
| Designer | Visual template editor for each side (student front/back, parent front/back): drag, resize and style text, photo, logo, QR code, boxes, images and the children list. Upload a full-card background image. Text uses `{placeholders}` such as `{fullName}`. Undo, grid, and live preview with real records. |
| Photo background removal | One click removes the photo background in the browser (MediaPipe, no upload to a third party) and replaces it with white, blue, grey, a custom colour, or transparent. Can run automatically on every upload (Settings). |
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
  js/xlsx.js            small built-in Excel (.xlsx) reader/writer
  js/importexport.js    import/export: column matching, validation, files
  js/templates.js       custom template model, default layouts, renderer
  js/designer.js        Designer tab (drag / resize / properties)
  js/bgremove.js        photo background removal
  vendor/qrcode.js      QR code generator (MIT)
  vendor/mediapipe/     MediaPipe Tasks Vision + selfie segmentation model (Apache-2.0)
firestore.rules         database security rules
firebase.json           Firebase Hosting config
.github/workflows/firebase-deploy.yml   GitHub → Firebase auto-deploy
samples/*.csv           example import files
```

## Setup

### 1. Create the Firebase project
1. Go to <https://console.firebase.google.com> → **Add project**.
2. **Build → Authentication → Get started → Email/Password → Enable.**
3. **Build → Firestore Database → Create database** (production mode).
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
   - Optional **Variables**: `FIREBASE_PROJECT_ID` (defaults to `parent-card`) and `FIREBASE_WEB_CONFIG`
     (a `firebaseConfig = { ... }` snippet that replaces `public/js/firebase-config.js` at deploy time,
     e.g. to deploy the same code to another project).
3. Push to `main`, or run the workflow by hand: **Actions → Deploy to Firebase → Run workflow**.
   The workflow deploys the site and the Firestore rules.
   Pull requests get a 7-day preview URL.

   If the deploy fails with a permission error, open Google Cloud **IAM** and give the
   `firebase-adminsdk-…` service account the **Firebase Admin** role.
   Create the Firestore database (step 1) before the first deploy.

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

## Import and export (Excel / CSV)

**Export:** on the Students or Parents tab, click **⬇ Export** and choose:
- which records: all, the current search/filter, or the ticked rows
- format: **Excel (.xlsx)** or **CSV (UTF-8, opens in Excel with Khmer text intact)**

The export has the same columns as the import template, plus read-only columns (Printed, Last Printed,
Has Photo, and for parents Children Names). Those columns are ignored when the file is imported again.

**Import:** click **⬆ Import**, download the **Excel template** (or use your own sheet), choose the file, check the preview,
then click **Import**.
- Column names are matched automatically. For example "Student ID", "studentId" and "student_id" all work, as do
  common names such as "Name", "Sex", "DOB", "Class", "Khmer Name", "Mobile" and "Children".
- Dates: Excel date cells, `YYYY-MM-DD`, `DD/MM/YYYY` (day first) or `14 Mar 2015`.
- Gender: Male/Female, M/F.
- Parents: `Student IDs` holds the children's student IDs, separated by `;`.
- Existing IDs are **updated** (or **skipped**, if you choose so). Empty cells never erase existing information.
- The preview shows new and updated rows, skipped rows (no ID or no name), bad dates, duplicate IDs in the file,
  and student IDs that don't exist yet.
- Old `.xls` files are not supported. In Excel use *Save As → Excel Workbook (.xlsx)*.
- Photos are not part of the file. Add them from each person's **Edit** dialog.

Example files: `samples/students.csv`, `samples/parents.csv`.

## Departments

1. **Settings → Departments → + Add department**: name (e.g. *Khmer Program*), short label printed on the card (*KH*),
   optional second-language name, and an optional card colour. If set, the colour is used for the student cards of
   that department's students. Save settings.
2. In a student's dialog, set **Department 1** (department, grade, class). For students who also study in another
   department, fill in **Department 2**.
3. Cards show one line per department, e.g. `KH  Grade 5 / A` and `EN  Level 3 / B`.
4. The Students tab can be filtered by department. A student studying in two departments appears under both.
5. Import/export columns: `Department, Grade, Class, Department 2, Grade 2, Class 2`. A department can be written as its
   name or short label. Unknown names are imported as written, with a warning.

Designer placeholders: `{study1}` / `{study2}` ("KH: Grade 5 / A"), `{studies}` (both on one line), `{department}`,
`{grade}`, `{className}`, `{gradeClass}`, `{department2}`, `{grade2}`, `{className2}`, `{gradeClass2}`, `{departmentLocal}`.

## Designing cards (Designer tab, admins)

1. Pick a side: **Student front / Student back / Parent front / Parent back**. The orientation comes from Settings.
2. Click an element to select it. Drag to move it, and drag the blue corner square to resize it.
   Arrow keys nudge 0.1 mm (Shift: 1 mm). Delete removes the element and Ctrl+Z undoes.
3. In the right panel, set position (mm), font, size, colour, bold, UPPERCASE, alignment, **Shrink to fit**
   (useful for long names), fill, border, rounded corners and opacity.
4. **Add element**: Text, Photo, Logo, QR code, Box/line, Image (e.g. a signature or stamp), Children list (parent back),
   or **Add field** to insert one placeholder.
5. **Background**: choose a colour or upload an image (design it at 638 × 1011 px portrait / 1011 × 638 px landscape).
6. Tick **Use this design when printing** and click **Save design**. Unticked sides keep the built-in design.

A text element whose placeholders are all empty is hidden on the card. For example, "Blood: {bloodType}"
disappears when there is no blood type. Designs are stored in Firestore under `templates/`.

## Where photos are stored

Photos are kept in Firestore, so no Cloud Storage bucket or billing is needed:
- `photos/{student|parent}_{id}`: the full photo (480 × 600 px JPEG, about 40–80 KB; PNG if the background is transparent)
- `students/{id}.thumb` / `parents/{id}.thumb`: a ~3 KB thumbnail for the lists, plus `photoV` (version)

Full photos load only when a card is previewed or printed. The free Spark plan includes 1 GiB of Firestore
storage and 50,000 reads per day, which is enough for several thousand cardholders.
The school logo and Designer images are stored as images inside `settings/school` and `templates/`.

### Photo links and enrollment status (students and parents)

- A **Photo** column (also "Photo URL", "Image", "Picture") with web links is downloaded during import and saved like an uploaded photo. Google Drive share links work when the file is shared as "Anyone with the link". Some websites block downloads from other sites; those rows are listed after the import so you can add the photo by hand. Re-importing the same link does not download it again.
- An **Enrollment status** (or "Status") column: rows whose status contains "withdrawn" are skipped. Students already in the system are not deleted.

## Removing photo backgrounds

In a student or parent dialog, choose a photo, pick the new background (White, Light blue, Grey, Blue, Red,
Custom or Transparent), then click **✂ Remove background**. **Undo** restores the original. Click **Save** to keep it.
The first use downloads the AI model (~16 MB, then cached by the browser). It runs on the computer and works best
on a person in front of a plain-ish background.
Settings → *Remove photo background automatically on upload* makes this happen on every new photo.

## Customising the built-in card design

Card layouts are in `public/js/cards.js` (HTML) and `public/css/card.css` (all sizes in mm and pt).
The Settings page shows a live preview of all four card sides.

## Khmer font

Cards use a bundled copy of Noto Sans Khmer (`public/vendor/fonts`, SIL Open Font License) for Khmer text, so names print the same on every computer, even one without Khmer fonts installed.

## Photo shape and adjustment

- **Settings → Card design → Student / Parent photo shape**: Portrait (4:5), Square, Rounded square, Circle or Oval for the built-in cards. Children's photos on the parent card follow the student shape.
- **Designer**: select the photo element and choose a **Shape**. Square shapes resize the frame to a square, Portrait and Oval to 4:5.
- **Crop** (Edit dialog → ⛶ Crop): shows the whole photo with a crop box in the card's photo shape. Drag the box to move it, drag a corner or scroll to resize, then **Apply crop**. A new photo is cropped to the card's shape automatically; the crop tool keeps the full photo, so you can re-crop until you save.
- **Edit dialog**: the photo frame matches the card's shape. Drag the photo to move it, and use the slider or mouse wheel to zoom; **Reset** centres it again. The adjustment is saved per person and used on every card. Choosing a new photo starts centred.

## Spreadsheet columns

Templates and exports use the school's student-list layout:

- **Students:** Student Id, Student Name (Khmer), Student EnName, Program 1, Grade 1, Program 2, Grade 2, Photo, Phone 1, Phone 2, Enrollment status. These are followed by the system's extra columns: Class 1, Class 2, Gender, Date of Birth, Blood Type, Valid Until.
- **Parents:** Parent Id, Parent Name, Parent EnName, Relationship, Photo, Phone 1, Phone 2, Transportation, Plate Number, Student Ids, Valid Until.

**Photo** is a web link. It is downloaded on import, and exported again for photos that were imported from a link. Files in the older layout (Full Name, Department, Grade, …) still import.

## Parent transport and family pickup cards

- Parents have **Transportation** (Car, Motorbike, Tuk-tuk, … or any text) and **Plate number**. Both are shown on the parent card and in the Parents list, and are included in import/export.
- **Family pickup card**: one card per student. The front shows the student; the back lists every parent linked to that student (up to 4), with photo, relationship, phone, transport and plate.
  - Preview it with **Family** on a student's row.
  - To print, select students and click **+ Family cards**, which adds them to the print queue.
  - Family card prints are counted separately from the student's ID card.
  - In the Designer, use **Family front / Family back** and the **Parents list** element.

## Two parents per parent card

**Settings → Card design → Parents per card** sets how many parents go on a parent card: *2 parents per card* (the default) or *1 parent per card*.

With 2 per card:

- **Automatic pairing:** parents who share a child are paired. Father and mother go together first, then the others two by two (e.g. Grandmother with Uncle).
- **Choosing a partner:** in a parent's Edit dialog, **Share card with** lets you pick the partner yourself. Both parents are updated. *Own card* gives that parent a card of their own.
- **Card front:** both photos, names and relationships, and both phones and vehicles.
- **Card back:** the children of both parents.
- **Printing:** adding either parent to the queue gives one card, and printing counts for both. The QR code holds the first parent's ID (the father, if there is one).
- **Designer → 2-parent front:** the design used for the front of cards shared by two parents (tick *Use this design when printing*). Single-parent cards keep using *Parent front*, and both use *Parent back*. Photo elements show *Parent 1 / Parent 2* or *Father / Mother*. Text can use `{parent1Name}`, `{parent2Name}`, `{parent1NameLocal}`, `{parent1Relation}`, `{parent1Phone}`, `{parent1Transport}`, `{vehicles}`, `{fatherName}`, `{motherName}`, … .

## Users

Admins have a **Users** tab:

- **+ Add user:** enter a name, email, role (Staff or Admin) and a password (one is generated). The account is created in Firebase Authentication; give the person the password shown.
- **Role:** *Admin* can change settings, card designs and users. *Staff* can manage students and parents and print cards. *No access* blocks sign-in.
- **Remove access / Give access:** the account is kept, so access can be given back. To delete an account completely, use Firebase console → Authentication.
- **Send password reset:** emails the person a link to set a new password.
- You can't change your own role or remove yourself, so there is always at least one admin.
- **Add an existing account:** for an account already in Firebase Authentication, use its UID.

## App colours

**Settings → App colours** sets the colours of the app itself (top bar, buttons, tabs, sign-in page):

- **Follow logo colours** (default): the main colour and accent are taken from the school logo automatically. The main colour is darkened if needed so white text on it stays readable.
- **Choose my own:** pick a main and accent colour.
- **Classic blue:** the original look.

**Use logo colours on cards too** copies the logo's colours into the student and parent card colours (then click *Save settings*). The sign-in page remembers the last school name, logo and colours on each computer.

## Academic years

**Settings → Academic years** keeps a list of school years, each with a start date, an end date and a "cards valid until" date.

- The **current** year (the selected radio button) is printed on the cards, and its valid-until date is used for every card without its own date.
- **+ Add next year** adds the following year with the dates moved on by one year (e.g. 2026-2027 → 2027-2028). Select it as current and click **Save settings** when the new year starts.
- When you switch year, the app offers to clear any student's or parent's own valid-until date that is earlier than the new year's date, so their cards show the new date.
- **Print status per year:** the Printed column shows "✓ 2026-2027" for cards printed in the current year and "not this year" for cards printed only in earlier years. The **Not printed this year** filter on the Students and Parents tabs lists who still needs a new card.
- **History** shows the year of each print and can be filtered by year.

## Parent vehicles and plate numbers

A parent can have several vehicles, each with a **type** (Car, Motorbike, …), a **province** and a **plate number**, e.g. ភ្នំពេញ 2CE-8833.

- **Edit dialog:** *Vehicles / plate numbers* → **+ Add vehicle**. Pasting a list into a plate box (one plate per line, e.g. copied from a message) fills one row per plate; a heading such as "ស្លាកលេខឡាន:" and leading dashes are ignored, and plates are tidied (`2D- 8880` → `2D-8880`).
- **Cards:** the first 3 plates are listed under *Plate* (the Parents list, search and exports keep all of them). On a card shared by two parents, parent 1's plates come first, then parent 2's, up to 3 in total.
- **Import / export:** the *Plate Number* column holds all plates, one per line or separated by `;` (`ភ្នំពេញ 2CE-8833; ប.មានជ័យ 2A-9366`). *Transportation* holds one type for all, or one per plate (`Car; Motorbike`).
- **Search:** typing a plate finds the parent, with or without spaces and dashes (`2a9366`).
- **Designer:** `{plates}` lists the plates one per line; `{vehicles}` / `{transportPlate}` put them on one line.

## Print history

- **Printer:** choose the printer in the **Print queue** (the list comes from **Settings → Printer calibration → Card printers**, or type any name). Each computer remembers its printer. Every print records it.
- **History tab:** search by name, card ID or note, and filter by academic year, printer and card type. The count shows how many entries and cards match.
- **+ Add manual entry:** record a card printed outside the system (person, date and time, printer, sides, copies, note). *Count as printed* also updates the person's Printed column. Manual entries are marked "manual"; admins can delete them. Recorded prints can't be edited or deleted.

## User manual

The manual for school staff is at `public/manual/index.html`, with a Khmer version at `public/manual/km.html` (a link in the header switches language, and the choice is remembered) (in the app: **❓ Help** in the top bar, or **User manual** on the sign-in page). It uses the school's logo and colours, works on phones, and prints one section per page (**🖨 Print** → Save as PDF to share it). The screenshots in `public/manual/img/` use invented sample names.

## Khmer language and fonts

- **Language:** the **ខ្មែរ / English** button in the top bar (and on the sign-in page) switches the whole app. The choice is remembered on each computer, and the Help button opens the manual in the same language. Translations live in `public/js/i18n.js` (English text → Khmer); card designs and people's data are never translated.
- **Khmer fonts:** `public/vendor/fonts/khmer/` bundles Moul, Moulpali, Koulen, Bokor, Dangrek, Siemreap, Battambang, Hanuman and Kantumruy Pro (SIL Open Font License). "Khmer OS Muol Light", "Khmer OS Muol", "Khmer OS Siemreap" and "Khmer OS Battambang" are used when installed on the computer, otherwise the bundled font of the same style.
- **Settings → Khmer fonts:** fonts for the Khmer school name and Khmer names on the built-in cards, and **Upload font** (.ttf/.otf/.woff, up to 700 KB). Uploaded fonts are stored in the Firestore `fonts` collection (admins write, staff read) and appear in the Designer's font list.
