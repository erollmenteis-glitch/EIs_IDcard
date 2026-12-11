// Khmer language for the app.
//
// The page is written in English. When Khmer is chosen, every visible text node,
// placeholder and tooltip whose English text is in the dictionary below is replaced,
// and new content (tables, dialogs, messages) is translated as it appears.
// Card designs, people's data and anything inside [data-no-i18n] are never touched.
// Switching language reloads the page.

const KEY = "idcard-lang";
export const lang = () => (localStorage.getItem(KEY) === "km" ? "km" : "en");
export function setLang(l) {
  localStorage.setItem(KEY, l);
  localStorage.setItem("idcard-manual-lang", l); // the Help button opens the manual in the same language
  location.reload();
}

const KM = {
  // ---------- sign-in & top bar ----------
  "School ID Card System": "ប្រព័ន្ធកាតសម្គាល់ខ្លួនសាលា",
  "ID Card System": "ប្រព័ន្ធកាតសម្គាល់ខ្លួន",
  "Student & parent cards for HiTi card printers": "កាតសិស្ស និងកាតឪពុកម្តាយ សម្រាប់ម៉ាស៊ីនបោះពុម្ពកាត HiTi",
  "Firebase is not configured yet. Edit": "Firebase មិនទាន់បានកំណត់។ សូមកែ",
  "(see README).": "(មើល README)។",
  "Email": "អ៊ីមែល",
  "Password": "ពាក្យសម្ងាត់",
  "Sign in": "ចូលប្រើ",
  "Forgot password?": "ភ្លេចពាក្យសម្ងាត់?",
  "📖 User manual": "📖 សៀវភៅណែនាំ",
  "User manual": "សៀវភៅណែនាំ",
  "❓ Help": "❓ ជំនួយ",
  "Sign out": "ចាកចេញ",
  "Students": "សិស្ស",
  "Parents": "ឪពុកម្តាយ",
  "Print queue": "ជួរបោះពុម្ព",
  "Designer": "រចនាកាត",
  "History": "ប្រវត្តិ",
  "Settings": "ការកំណត់",
  "Users": "អ្នកប្រើប្រាស់",
  "Language": "ភាសា",

  // ---------- common ----------
  "Save": "រក្សាទុក",
  "Cancel": "បោះបង់",
  "Close": "បិទ",
  "Done": "រួចរាល់",
  "Delete": "លុប",
  "Edit": "កែប្រែ",
  "Preview": "មើលជាមុន",
  "Remove": "ដកចេញ",
  "Reset": "កំណត់ឡើងវិញ",
  "Undo": "ត្រឡប់វិញ",
  "New": "ថ្មី",
  "Yes": "បាទ/ចាស",
  "No": "ទេ",
  "no": "ទេ",
  "yes": "បាទ/ចាស",
  "Photo": "រូបថត",
  "Name": "ឈ្មោះ",
  "Phone": "ទូរស័ព្ទ",
  "Phone 1": "ទូរស័ព្ទ ១",
  "Phone 2": "ទូរស័ព្ទ ២",
  "Date": "កាលបរិច្ឆេទ",
  "Year": "ឆ្នាំ",
  "Type": "ប្រភេទ",
  "Note": "កំណត់ចំណាំ",
  "File": "ឯកសារ",
  "Format": "ទម្រង់",
  "Role": "តួនាទី",
  "Added": "បានបន្ថែម",
  "Last sign-in": "ចូលចុងក្រោយ",
  "Student": "សិស្ស",
  "Parent": "ឪពុកម្តាយ",
  "Family": "គ្រួសារ",
  "Staff": "បុគ្គលិក",
  "Admin": "អ្នកគ្រប់គ្រង",
  "staff": "បុគ្គលិក",
  "admin": "អ្នកគ្រប់គ្រង",
  "Valid until": "សុពលភាពដល់",
  "Printed": "បានបោះពុម្ព",
  "Department": "ផ្នែក",
  "Departments": "ផ្នែក/កម្មវិធីសិក្សា",
  "Children": "កូន",
  "Relationship": "ទំនាក់ទំនង",
  "Printer": "ម៉ាស៊ីនបោះពុម្ព",
  "Sides": "មុខកាត",
  "Copies": "ចំនួនច្បាប់",
  "Colour": "ពណ៌",
  "Text": "អត្ថបទ",
  "Logo": "ឡូហ្គោ",
  "Image": "រូបភាព",
  "Background": "ផ្ទៃខាងក្រោយ",
  "Grid": "ក្រឡា",
  "Zoom": "ពង្រីក",
  "Unsaved": "មិនទាន់រក្សាទុក",
  "Saved": "បានរក្សាទុក",
  "Import": "នាំចូល",
  "Export": "នាំចេញ",
  "manual": "ដោយដៃ",
  "Gender": "ភេទ",
  "Male": "ប្រុស",
  "Female": "ស្រី",
  "Father": "ឪពុក",
  "Mother": "ម្តាយ",
  "Guardian": "អាណាព្យាបាល",
  "Driver": "អ្នកបើកបរ",
  "Other": "ផ្សេងៗ",
  "Grandfather": "ជីតា",
  "Grandmother": "ជីដូន",
  "Uncle": "ពូ",
  "Aunt": "មីង",
  "Active": "កំពុងសិក្សា",
  "Withdrawn": "ឈប់រៀន",
  "Car": "ឡាន",
  "Motorbike": "ម៉ូតូ",
  "Tuk-tuk": "តុកតុក",
  "Bicycle": "កង់",
  "Walking": "ថ្មើរជើង",
  "School bus": "ឡានសាលា",
  "Van": "ឡានវ៉ាន",

  // ---------- students ----------
  "Search name, ID, class…": "ស្វែងរកឈ្មោះ អត្តលេខ ថ្នាក់…",
  "All departments": "ផ្នែកទាំងអស់",
  "No department": "គ្មានផ្នែក",
  "All grades": "កម្រិតថ្នាក់ទាំងអស់",
  "Any print status": "ស្ថានភាពបោះពុម្ពទាំងអស់",
  "Not printed this year": "មិនទាន់បោះពុម្ពឆ្នាំនេះ",
  "Printed this year": "បានបោះពុម្ពឆ្នាំនេះ",
  "Never printed": "មិនធ្លាប់បោះពុម្ព",
  "⬆ Import": "⬆ នាំចូល",
  "⬇ Export": "⬇ នាំចេញ",
  "Add selected to print queue": "ដាក់អ្វីដែលបានជ្រើសចូលជួរបោះពុម្ព",
  "Family pickup card: the student with all linked parents": "កាតទទួលកូន៖ សិស្ស និងឪពុកម្តាយទាំងអស់ដែលបានភ្ជាប់",
  "+ Family cards": "+ កាតគ្រួសារ",
  "+ New student": "+ សិស្សថ្មី",
  "Student ID": "អត្តលេខសិស្ស",
  "Department / Grade / Class": "ផ្នែក / កម្រិតថ្នាក់ / ថ្នាក់",
  "No students yet. Add one or import an Excel / CSV file.": "មិនទាន់មានសិស្សទេ។ បន្ថែមម្នាក់ ឬនាំចូលពីឯកសារ Excel / CSV។",
  "No students match.": "គ្មានសិស្សដែលត្រូវនឹងការស្វែងរក។",
  "Select all": "ជ្រើសទាំងអស់",
  "+ Queue": "+ ជួរ",
  "not this year": "មិនមែនឆ្នាំនេះ",
  "Student ID *": "អត្តលេខសិស្ស *",
  "Full name *": "ឈ្មោះពេញ *",
  "Full name": "ឈ្មោះពេញ",
  "Name (second language)": "ឈ្មោះ (ភាសាខ្មែរ)",
  "Date of birth": "ថ្ងៃខែឆ្នាំកំណើត",
  "Department 1 (main)": "ផ្នែកទី ១ (ចម្បង)",
  "Department 2 (optional, for students who study in two departments)": "ផ្នែកទី ២ (ស្រេចចិត្ត សម្រាប់សិស្សដែលរៀនពីរផ្នែក)",
  "Grade / Level": "កម្រិតថ្នាក់",
  "Class / Section": "ថ្នាក់",
  "Blood type": "ក្រុមឈាម",
  "Phone 1 (emergency)": "ទូរស័ព្ទ ១ (បន្ទាន់)",
  "Enrollment status": "ស្ថានភាពចុះឈ្មោះ",
  "New student": "សិស្សថ្មី",
  "Edit student": "កែប្រែសិស្ស",
  "— none —": "— គ្មាន —",
  "Student deleted.": "បានលុបសិស្ស។",
  "Student saved.": "បានរក្សាទុកសិស្ស។",
  "Select students first.": "សូមជ្រើសសិស្សជាមុនសិន។",

  // ---------- photos ----------
  "Drag to move the photo, scroll to zoom": "អូសដើម្បីរំកិលរូប រមូរដើម្បីពង្រីក",
  "Reset zoom and position": "កំណត់ការពង្រីក និងទីតាំងឡើងវិញ",
  "Drag to move · zoom": "អូសដើម្បីរំកិល · ពង្រីក",
  "⛶ Crop": "⛶ កាត់រូប",
  "✂ Remove background": "✂ លុបផ្ទៃខាងក្រោយ",
  "White": "ស",
  "Light blue": "ខៀវខ្ចី",
  "Light grey": "ប្រផេះខ្ចី",
  "Blue": "ខៀវ",
  "Red": "ក្រហម",
  "Transparent": "ថ្លា",
  "Custom…": "ជ្រើសខ្លួនឯង…",
  "Crop photo": "កាត់រូបថត",
  "Shape": "រាង",
  "Whole photo": "រូបទាំងមូល",
  "Apply crop": "អនុវត្តការកាត់",
  "Portrait (4:5)": "បញ្ឈរ (៤:៥)",
  "Square": "ការ៉េ",
  "Rounded square": "ការ៉េជ្រុងមូល",
  "Circle": "រង្វង់",
  "Oval": "ពងក្រពើ",
  "Removing background…": "កំពុងលុបផ្ទៃខាងក្រោយ…",
  "Choose a photo first.": "សូមជ្រើសរូបថតជាមុនសិន។",
  "PHOTO": "PHOTO",

  // ---------- parents ----------
  "Search name, ID, phone, child…": "ស្វែងរកឈ្មោះ អត្តលេខ ទូរស័ព្ទ កូន…",
  "+ New parent": "+ ឪពុកម្តាយថ្មី",
  "Parent ID": "អត្តលេខឪពុកម្តាយ",
  "Parent ID *": "អត្តលេខឪពុកម្តាយ *",
  "Phone / Transport": "ទូរស័ព្ទ / យានយន្ត",
  "No parents yet.": "មិនទាន់មានឪពុកម្តាយទេ។",
  "No parents match.": "គ្មានឪពុកម្តាយដែលត្រូវនឹងការស្វែងរក។",
  "Parent / Guardian": "ឪពុកម្តាយ / អាណាព្យាបាល",
  "New parent": "ឪពុកម្តាយថ្មី",
  "Edit parent": "កែប្រែឪពុកម្តាយ",
  "Vehicles / plate numbers (ស្លាកលេខឡាន)": "យានយន្ត / ស្លាកលេខឡាន",
  "+ Add vehicle": "+ បន្ថែមយានយន្ត",
  "Province": "ខេត្ត",
  "Plate number": "ស្លាកលេខ",
  "Tip: paste a list such as \"ភ្នំពេញ 2CE-8833\" (one per line) into a plate box to fill several at once.":
    "គន្លឹះ៖ បិទភ្ជាប់បញ្ជីដូចជា \"ភ្នំពេញ 2CE-8833\" (មួយក្នុងមួយបន្ទាត់) ក្នុងប្រអប់ស្លាកលេខ ដើម្បីបំពេញច្រើនក្នុងពេលតែមួយ។",
  "Share card with": "ប្រើកាតរួមជាមួយ",
  "Automatic": "ស្វ័យប្រវត្តិ",
  "Own card (no partner)": "កាតផ្ទាល់ខ្លួន (គ្មានដៃគូ)",
  "Two parents on one card. \"Automatic\" pairs father with mother, then other parents of the same child.":
    "ឪពុកម្តាយពីរនាក់លើកាតតែមួយ។ \"ស្វ័យប្រវត្តិ\" ផ្គូផ្គងឪពុកជាមួយម្តាយ បន្ទាប់មកឪពុកម្តាយផ្សេងទៀតរបស់កូនដដែល។",
  "Children (students this person can pick up)": "កូន (សិស្សដែលអ្នកនេះអាចមកទទួល)",
  "Type to search students…": "វាយដើម្បីស្វែងរកសិស្ស…",
  "Parent deleted.": "បានលុបឪពុកម្តាយ។",
  "Parent saved.": "បានរក្សាទុកឪពុកម្តាយ។",
  "Select parents first.": "សូមជ្រើសឪពុកម្តាយជាមុនសិន។",

  // ---------- print queue ----------
  "Front + back (duplex)": "មុខ + ខ្នង (ពីរមុខ)",
  "Front + back": "មុខ + ខ្នង",
  "Front only": "តែមុខ",
  "Back only": "តែខ្នង",
  "Which printer?": "ម៉ាស៊ីនបោះពុម្ពណា?",
  "Clear queue": "សម្អាតជួរ",
  "🖨 Print to HiTi": "🖨 បោះពុម្ពទៅ HiTi",
  "In the print dialog choose your": "នៅក្នុងផ្ទាំងបោះពុម្ព ជ្រើស",
  "HiTi printer": "ម៉ាស៊ីន HiTi",
  ", paper size": " ទំហំក្រដាស",
  "CR80 / ID card": "CR80 / ID card",
  "(or \"Card 54×86 mm\"), margins": "(ឬ \"Card 54×86 mm\") គែម",
  "None": "None",
  ", scale": " មាត្រដ្ឋាន",
  ", and tick": " ហើយធីក",
  "Background graphics": "Background graphics",
  ". For two-sided cards turn on duplex in the HiTi driver's preferences.": "។ សម្រាប់កាតពីរមុខ សូមបើក duplex ក្នុង preferences របស់ driver ម៉ាស៊ីន HiTi។",
  "The print queue is empty. Select students or parents and add them.": "ជួរបោះពុម្ពទទេ។ ជ្រើសសិស្ស ឬឪពុកម្តាយ ហើយដាក់ចូល។",
  "Print queue is empty.": "ជួរបោះពុម្ពទទេ។",
  "Clear the print queue?": "សម្អាតជួរបោះពុម្ព?",
  "Print recorded.": "បានកត់ត្រាការបោះពុម្ព។",
  "front": "មុខ",
  "back": "ខ្នង",
  "Front": "មុខ",
  "Back": "ខ្នង",

  // ---------- designer ----------
  "Student front": "មុខកាតសិស្ស",
  "Student back": "ខ្នងកាតសិស្ស",
  "Parent front": "មុខកាតឪពុកម្តាយ",
  "Parent back": "ខ្នងកាតឪពុកម្តាយ",
  "2-parent front": "មុខកាតឪពុកម្តាយ ២ នាក់",
  "Family front": "មុខកាតគ្រួសារ",
  "Family back": "ខ្នងកាតគ្រួសារ",
  "Front of the card shared by two parents (Settings → 2 parents per card). Its back is the Parent back.":
    "មុខកាតដែលឪពុកម្តាយពីរនាក់ប្រើរួមគ្នា (ការកំណត់ → ឪពុកម្តាយ ២ នាក់ក្នុងមួយកាត)។ ខ្នងរបស់វាគឺខ្នងកាតឪពុកម្តាយ។",
  "Orientation:": "ទិសកាត៖",
  "Use this design when printing": "ប្រើការរចនានេះពេលបោះពុម្ព",
  "Preview with": "មើលជាមុនជាមួយ",
  "Add element": "បន្ថែមធាតុ",
  "QR code": "QR code",
  "Box / line": "ប្រអប់ / បន្ទាត់",
  "Children list": "បញ្ជីកូន",
  "Parents list": "បញ្ជីឪពុកម្តាយ",
  "Add field": "បន្ថែមវាលទិន្នន័យ",
  "Remove background image": "ដករូបផ្ទៃខាងក្រោយ",
  "Tip: design the background in Canva/Photoshop at 638 × 1011 px (portrait) or 1011 × 638 px (landscape).":
    "គន្លឹះ៖ រចនាផ្ទៃខាងក្រោយក្នុង Canva/Photoshop ទំហំ 638 × 1011 px (បញ្ឈរ) ឬ 1011 × 638 px (ផ្តេក)។",
  "Layers": "ស្រទាប់",
  "(top = in front)": "(ខាងលើ = នៅពីមុខ)",
  "↶ Undo": "↶ ត្រឡប់វិញ",
  "Default layout": "ប្លង់ដើម",
  "Clear all": "លុបទាំងអស់",
  "Save design": "រក្សាទុកការរចនា",
  "Drag to move · drag the corner square to resize · arrow keys nudge (Shift = 1 mm) · Alt while dragging = fine · Delete removes · Ctrl+Z undo":
    "អូសដើម្បីរំកិល · អូសការ៉េនៅជ្រុងដើម្បីប្តូរទំហំ · គ្រាប់ចុចព្រួញរំកិលបន្តិច (Shift = 1 mm) · Alt ពេលអូស = ល្អិត · Delete លុប · Ctrl+Z ត្រឡប់វិញ",
  "Text — use {placeholders}": "អត្ថបទ — ប្រើ {វាលទិន្នន័យ}",
  "Font": "ពុម្ពអក្សរ",
  "Default (Segoe UI / Arial)": "លំនាំដើម (Segoe UI / Arial)",
  "Current font": "ពុម្ពអក្សរបច្ចុប្បន្ន",
  "Size (pt)": "ទំហំ (pt)",
  "Bold": "ដិត",
  "Italic": "ទ្រេត",
  "UPPERCASE": "អក្សរធំ",
  "Align": "តម្រឹម",
  "Vertical": "បញ្ឈរ",
  "Letter spacing (mm)": "គម្លាតអក្សរ (mm)",
  "Line height": "កម្ពស់បន្ទាត់",
  "Shrink to fit": "បង្រួមឱ្យសម",
  "Wrap lines": "ចុះបន្ទាត់",
  "Max children": "កូនច្រើនបំផុត",
  "Max parents": "ឪពុកម្តាយច្រើនបំផុត",
  "Columns": "ជួរឈរ",
  "Whose photo": "រូបថតរបស់អ្នកណា",
  "This card's person": "ម្ចាស់កាតនេះ",
  "Parent 1 (parent card)": "ឪពុកម្តាយទី ១ (កាតឪពុកម្តាយ)",
  "Parent 2 (parent card)": "ឪពុកម្តាយទី ២ (កាតឪពុកម្តាយ)",
  "Father (parent card)": "ឪពុក (កាតឪពុកម្តាយ)",
  "Mother (parent card)": "ម្តាយ (កាតឪពុកម្តាយ)",
  "Box (use corner radius)": "ប្រអប់ (ប្រើកាំជ្រុង)",
  "Corner radius (mm)": "កាំជ្រុង (mm)",
  "Border (mm)": "ស៊ុម (mm)",
  "Border colour": "ពណ៌ស៊ុម",
  "Fill": "ពណ៌ផ្ទៃ",
  "Opacity": "ភាពស្រអាប់",
  "Rotate (°)": "បង្វិល (°)",
  "Position & size (mm)": "ទីតាំង និងទំហំ (mm)",
  "Fit": "សម",
  "Cover (fill, crop)": "ពេញ (កាត់)",
  "Contain (whole image)": "រូបទាំងមូល",
  "Upload image": "ផ្ទុករូបភាពឡើង",
  "Duplicate": "ចម្លង",
  "Bring forward": "នាំទៅមុខ",
  "Send backward": "បញ្ជូនទៅក្រោយ",
  "Select an element on the card, or add one.": "ជ្រើសធាតុមួយលើកាត ឬបន្ថែមថ្មី។",
  "Portrait": "បញ្ឈរ",
  "Landscape": "ផ្តេក",
  "left": "ឆ្វេង", "center": "កណ្តាល", "right": "ស្តាំ", "top": "លើ", "middle": "កណ្តាល", "bottom": "ក្រោម",
  "You have unsaved changes to this design. Discard them?": "ការរចនានេះមានការផ្លាស់ប្តូរដែលមិនទាន់រក្សាទុក។ បោះបង់វា?",
  "Replace this side with the default layout? (Background is kept.)": "ជំនួសមុខកាតនេះដោយប្លង់ដើម? (ផ្ទៃខាងក្រោយត្រូវបានរក្សាទុក។)",
  "Remove all elements from this side?": "លុបធាតុទាំងអស់ពីមុខកាតនេះ?",
  "Design saved and in use.": "បានរក្សាទុកការរចនា ហើយកំពុងប្រើ។",
  "Design saved (not in use: tick “Use this design when printing”).": "បានរក្សាទុកការរចនា (មិនទាន់ប្រើ៖ ធីក “ប្រើការរចនានេះពេលបោះពុម្ព”)។",

  // ---------- history ----------
  "Search name or card ID…": "ស្វែងរកឈ្មោះ ឬអត្តលេខកាត…",
  "All years": "គ្រប់ឆ្នាំ",
  "All printers": "ម៉ាស៊ីនបោះពុម្ពទាំងអស់",
  "Printer not recorded": "មិនបានកត់ត្រាម៉ាស៊ីនបោះពុម្ព",
  "All card types": "កាតគ្រប់ប្រភេទ",
  "+ Add manual entry": "+ បញ្ចូលដោយដៃ",
  "Card ID": "អត្តលេខកាត",
  "Printed by": "បោះពុម្ពដោយ",
  "No prints recorded yet.": "មិនទាន់មានការបោះពុម្ពទេ។",
  "No prints match.": "គ្មានការបោះពុម្ពដែលត្រូវនឹងការស្វែងរក។",
  "Add a print by hand": "បញ្ចូលការបោះពុម្ពដោយដៃ",
  "For cards printed outside this system, or a print that wasn't recorded.": "សម្រាប់កាតដែលបោះពុម្ពក្រៅប្រព័ន្ធ ឬការបោះពុម្ពដែលមិនបានកត់ត្រា។",
  "Card type": "ប្រភេទកាត",
  "Student card": "កាតសិស្ស",
  "Parent card": "កាតឪពុកម្តាយ",
  "Family pickup card": "កាតទទួលកូន",
  "Person": "អ្នក",
  "Type a name or ID…": "វាយឈ្មោះ ឬអត្តលេខ…",
  "Printed on": "បោះពុម្ពនៅ",
  "e.g. Reprint – lost card": "ឧ. បោះពុម្ពឡើងវិញ – បាត់កាត",
  "Count as printed (updates the person's Printed column)": "រាប់ថាបានបោះពុម្ព (ធ្វើបច្ចុប្បន្នភាពជួរឈរ បានបោះពុម្ព)",
  "Add entry": "បន្ថែម",
  "History entry added.": "បានបន្ថែមកំណត់ត្រាប្រវត្តិ។",
  "Entry deleted.": "បានលុបកំណត់ត្រា។",
  "Delete this manual history entry? (The person's print count is not changed.)": "លុបកំណត់ត្រាដោយដៃនេះ? (ចំនួនបោះពុម្ពរបស់អ្នកនោះមិនផ្លាស់ប្តូរទេ។)",
  "student": "សិស្ស",
  "parent": "ឪពុកម្តាយ",
  "family": "គ្រួសារ",

  // ---------- users ----------
  "+ Add user": "+ បន្ថែមអ្នកប្រើ",
  "Add user": "បន្ថែមអ្នកប្រើ",
  "Admins can change settings, card designs and users. Staff can manage students and parents and print cards.":
    "អ្នកគ្រប់គ្រងអាចប្តូរការកំណត់ ការរចនាកាត និងអ្នកប្រើប្រាស់។ បុគ្គលិកអាចគ្រប់គ្រងសិស្ស ឪពុកម្តាយ និងបោះពុម្ពកាត។",
  "Add an existing account (already in Firebase Authentication)": "បន្ថែមគណនីដែលមានស្រាប់ (មានក្នុង Firebase Authentication)",
  "Account UID": "UID គណនី",
  "from Firebase console → Authentication → Users": "ពី Firebase console → Authentication → Users",
  "With a UID, no new account is created and the password above is ignored.": "ពេលមាន UID គណនីថ្មីមិនត្រូវបានបង្កើត ហើយពាក្យសម្ងាត់ខាងលើមិនត្រូវបានប្រើទេ។",
  "User added": "បានបន្ថែមអ្នកប្រើ",
  "No access": "គ្មានសិទ្ធិ",
  "Remove access": "ដកសិទ្ធិ",
  "Give access": "ផ្តល់សិទ្ធិ",
  "Send password reset": "ផ្ញើការកំណត់ពាក្យសម្ងាត់",
  "(you)": "(អ្នក)",
  "never": "មិនធ្លាប់",
  "Never": "មិនធ្លាប់",

  // ---------- settings ----------
  "School": "សាលា",
  "School name": "ឈ្មោះសាលា",
  "School name (second language, optional)": "ឈ្មោះសាលា (ភាសាខ្មែរ ស្រេចចិត្ត)",
  "Address": "អាសយដ្ឋាន",
  "Website / email": "គេហទំព័រ / អ៊ីមែល",
  "App colours": "ពណ៌ប្រព័ន្ធ",
  "Theme": "ស្បែក",
  "Follow logo colours": "តាមពណ៌ឡូហ្គោ",
  "Choose my own": "ជ្រើសខ្លួនឯង",
  "Classic blue": "ខៀវបុរាណ",
  "Main colour": "ពណ៌ចម្បង",
  "Accent colour": "ពណ៌បន្ថែម",
  "Use logo colours on cards too": "ប្រើពណ៌ឡូហ្គោលើកាតផងដែរ",
  "Printer calibration": "កែតម្រូវម៉ាស៊ីនបោះពុម្ព",
  "Nudge the print if the HiTi output is off-centre. Use small values (±2 mm).": "រំកិលការបោះពុម្ព ប្រសិនបើកាតចេញលម្អៀង។ ប្រើតម្លៃតូចៗ (±2 mm)។",
  "Horizontal offset (mm)": "រំកិលផ្តេក (mm)",
  "Vertical offset (mm)": "រំកិលបញ្ឈរ (mm)",
  "Bleed / overscale (%)": "ពង្រីកលើស (%)",
  "Card printers (one per line)": "ម៉ាស៊ីនបោះពុម្ពកាត (មួយក្នុងមួយបន្ទាត់)",
  "Offered in the Print queue, recorded in History with each print.": "បង្ហាញក្នុងជួរបោះពុម្ព ហើយកត់ត្រាក្នុងប្រវត្តិជាមួយការបោះពុម្ពនីមួយៗ។",
  "Academic years": "ឆ្នាំសិក្សា",
  "The": "ឆ្នាំ",
  "current": "បច្ចុប្បន្ន",
  "year is printed on the cards, and its \"Cards valid until\" date is used for every card that doesn't have its own date. Print status (\"printed this year\") is tracked per year.":
    "ត្រូវបានបោះពុម្ពលើកាត ហើយកាលបរិច្ឆេទ \"កាតមានសុពលភាពដល់\" របស់វាត្រូវបានប្រើសម្រាប់កាតដែលគ្មានកាលបរិច្ឆេទផ្ទាល់។ ស្ថានភាពបោះពុម្ព (\"បានបោះពុម្ពឆ្នាំនេះ\") ត្រូវបានតាមដានតាមឆ្នាំ។",
  "Current": "បច្ចុប្បន្ន",
  "Starts": "ចាប់ផ្តើម",
  "Ends": "បញ្ចប់",
  "Cards valid until": "កាតមានសុពលភាពដល់",
  "+ Add next year": "+ បន្ថែមឆ្នាំបន្ទាប់",
  "For example \"Khmer Program\" and \"English Program\". A student has a main department and can study in a second one. The short label is printed on the card (e.g. \"KH: Grade 5 / A\"). A colour is optional: it replaces the student card colour for students whose main department it is.":
    "ឧទាហរណ៍ \"កម្មវិធីខ្មែរ\" និង \"កម្មវិធីអង់គ្លេស\"។ សិស្សម្នាក់មានផ្នែកចម្បងមួយ ហើយអាចរៀនផ្នែកទីពីរ។ អក្សរកាត់ត្រូវបានបោះពុម្ពលើកាត (ឧ. \"KH: Grade 5 / A\")។ ពណ៌ជាជម្រើស៖ វាជំនួសពណ៌កាតសិស្សសម្រាប់សិស្សដែលមានផ្នែកនេះជាផ្នែកចម្បង។",
  "Short label": "អក្សរកាត់",
  "Name (2nd language)": "ឈ្មោះ (ភាសាខ្មែរ)",
  "Card colour": "ពណ៌កាត",
  "+ Add department": "+ បន្ថែមផ្នែក",
  "Renaming a department doesn't change students already assigned to the old name.": "ការប្តូរឈ្មោះផ្នែក មិនប្តូរសិស្សដែលបានកំណត់ទៅឈ្មោះចាស់ទេ។",
  "Card design": "ការរចនាកាត",
  "Orientation": "ទិសកាត",
  "Portrait (vertical)": "បញ្ឈរ",
  "Landscape (horizontal)": "ផ្តេក",
  "Student card colour": "ពណ៌កាតសិស្ស",
  "Student photo shape": "រាងរូបថតសិស្ស",
  "Parents per card": "ឪពុកម្តាយក្នុងមួយកាត",
  "2 parents per card": "ឪពុកម្តាយ ២ នាក់ក្នុងមួយកាត",
  "1 parent per card": "ឪពុកម្តាយ ១ នាក់ក្នុងមួយកាត",
  "Parent photo shape": "រាងរូបថតឪពុកម្តាយ",
  "Parent card colour": "ពណ៌កាតឪពុកម្តាយ",
  "Remove photo background automatically on upload": "លុបផ្ទៃខាងក្រោយរូបថតដោយស្វ័យប្រវត្តិពេលផ្ទុកឡើង",
  "Principal / signatory name": "ឈ្មោះនាយក / អ្នកចុះហត្ថលេខា",
  "Student card back text": "អត្ថបទខ្នងកាតសិស្ស",
  "Parent card back text": "អត្ថបទខ្នងកាតឪពុកម្តាយ",
  "Khmer fonts": "ពុម្ពអក្សរខ្មែរ",
  "School name in Khmer (cards)": "ឈ្មោះសាលាជាភាសាខ្មែរ (លើកាត)",
  "Names in Khmer (cards)": "ឈ្មោះជាភាសាខ្មែរ (លើកាត)",
  "These apply to the built-in card layouts. In the Designer, pick a font for each text box.": "ការកំណត់នេះប្រើសម្រាប់ប្លង់កាតដើម។ ក្នុងផ្ទាំងរចនាកាត សូមជ្រើសពុម្ពអក្សរសម្រាប់ប្រអប់អត្ថបទនីមួយៗ។",
  "and": "និង",
  "are used when installed on the computer; otherwise the free": "ត្រូវបានប្រើពេលបានដំឡើងលើកុំព្យូទ័រ បើមិនដូច្នោះទេ ពុម្ពអក្សរឥតគិតថ្លៃ",
  "font looks almost the same. To print the exact font on every computer, upload it below (e.g.": "ស្ទើរតែដូចគ្នា។ ដើម្បីបោះពុម្ពពុម្ពអក្សរដដែលលើគ្រប់កុំព្យូទ័រ សូមផ្ទុកវាឡើងខាងក្រោម (ឧ.",
  "⬆ Upload font (.ttf, .otf, .woff)": "⬆ ផ្ទុកពុម្ពអក្សរឡើង (.ttf, .otf, .woff)",
  "No uploaded fonts.": "មិនទាន់មានពុម្ពអក្សរដែលបានផ្ទុកឡើង។",
  "Default (Noto Sans Khmer)": "លំនាំដើម (Noto Sans Khmer)",
  "Font deleted.": "បានលុបពុម្ពអក្សរ។",
  "Changes apply after you save.": "ការផ្លាស់ប្តូរមានប្រសិទ្ធភាពបន្ទាប់ពីរក្សាទុក។",
  "Save settings": "រក្សាទុកការកំណត់",
  "Settings saved.": "បានរក្សាទុកការកំណត់។",
  "Upload a logo first.": "សូមផ្ទុកឡូហ្គោឡើងជាមុនសិន។",
  "Could not find colours in the logo.": "រកពណ៌ក្នុងឡូហ្គោមិនឃើញ។",
  "Card colours set from the logo. Click Save settings to keep them.": "បានកំណត់ពណ៌កាតតាមឡូហ្គោ។ ចុច រក្សាទុកការកំណត់ ដើម្បីរក្សាវា។",
  "Logo uploaded. Click Save settings to keep it.": "បានផ្ទុកឡូហ្គោឡើង។ ចុច រក្សាទុកការកំណត់ ដើម្បីរក្សាវា។",
  "Two academic years have the same name.": "ឆ្នាំសិក្សាពីរមានឈ្មោះដូចគ្នា។",
  "An academic year ends before it starts.": "ឆ្នាំសិក្សាមួយបញ្ចប់មុនថ្ងៃចាប់ផ្តើម។",

  "Import students (Excel or CSV)": "នាំចូលសិស្ស (Excel ឬ CSV)",
  "Import parents (Excel or CSV)": "នាំចូលឪពុកម្តាយ (Excel ឬ CSV)",
  "Edit parent / guardian": "កែប្រែឪពុកម្តាយ / អាណាព្យាបាល",
  "New parent / guardian": "ឪពុកម្តាយ / អាណាព្យាបាលថ្មី",
  "No vehicle.": "គ្មានយានយន្ត។",
  "Family pickup card (student + all linked parents)": "កាតទទួលកូន (សិស្ស + ឪពុកម្តាយទាំងអស់ដែលបានភ្ជាប់)",
  "you": "អ្នក",
  "Click an element on the card to edit it.": "ចុចលើធាតុមួយលើកាត ដើម្បីកែប្រែវា។",
  "Placeholders": "វាលទិន្នន័យ",
  "Type these in a text element. Rows whose placeholders are all empty are hidden.": "វាយវាលទាំងនេះក្នុងធាតុអត្ថបទ។ បន្ទាត់ដែលវាលទិន្នន័យទាំងអស់ទទេ នឹងត្រូវលាក់។",
  "portrait (change in Settings)": "បញ្ឈរ (ប្តូរក្នុងការកំណត់)",
  "landscape (change in Settings)": "ផ្តេក (ប្តូរក្នុងការកំណត់)",
  // ---------- import / export ----------
  "Columns:": "ជួរឈរ៖",
  "Columns marked ✕ are not recognised and will be ignored.": "ជួរឈរដែលមានសញ្ញា ✕ មិនត្រូវបានស្គាល់ ហើយនឹងមិនប្រើទេ។",
  "not imported": "មិននាំចូល",
  "Row": "ជួរ",
  "update": "ធ្វើបច្ចុប្បន្នភាព",
  "new": "ថ្មី",
  "🔗 link": "🔗 តំណ",
  "Download the template (or use your own sheet: column names are matched automatically).": "ទាញយកឯកសារគំរូ (ឬប្រើឯកសាររបស់អ្នក៖ ឈ្មោះជួរឈរត្រូវបានផ្គូផ្គងដោយស្វ័យប្រវត្តិ)។",
  "Choose the Excel (.xlsx) or CSV file and check the preview.": "ជ្រើសឯកសារ Excel (.xlsx) ឬ CSV ហើយពិនិត្យការមើលជាមុន។",
  "Click": "ចុច",
  "⬇ Excel template": "⬇ គំរូ Excel",
  "⬇ CSV template": "⬇ គំរូ CSV",
  "Existing IDs": "អត្តលេខដែលមានស្រាប់",
  "Update them with the file's values": "ធ្វើបច្ចុប្បន្នភាពតាមឯកសារ",
  "Skip them (add new only)": "រំលង (បន្ថែមតែថ្មី)",
  "Empty cells never erase existing information.": "ក្រឡាទទេមិនលុបព័ត៌មានដែលមានស្រាប់ទេ។",
  "Import students": "នាំចូលសិស្ស",
  "Import parents": "នាំចូលឪពុកម្តាយ",
  "Export students": "នាំចេញសិស្ស",
  "Export parents": "នាំចេញឪពុកម្តាយ",
  "Which records": "កំណត់ត្រាណាខ្លះ",
  "Excel (.xlsx)": "Excel (.xlsx)",
  "CSV (UTF-8)": "CSV (UTF-8)",
  "The export uses the same columns as the import template, so you can edit it in Excel and import it back.": "ការនាំចេញប្រើជួរឈរដូចឯកសារគំរូនាំចូល ដូច្នេះអ្នកអាចកែក្នុង Excel ហើយនាំចូលវិញបាន។",
  "Nothing to export.": "គ្មានអ្វីសម្រាប់នាំចេញទេ។",
  "Columns found": "ជួរឈរដែលរកឃើញ",
  "Not used": "មិនប្រើ",
  "Issues": "បញ្ហា",
  "Warnings": "ការព្រមាន",
  "Importing…": "កំពុងនាំចូល…",
  "Downloading photos…": "កំពុងទាញយករូបថត…",
};

// Messages with names or numbers in them. Each: [pattern, replacement].
const RULES = [
  [/^Save failed: (.*)$/s, "រក្សាទុកមិនបាន៖ $1"],
  [/^Delete failed: (.*)$/s, "លុបមិនបាន៖ $1"],
  [/^Could not load data: (.*)$/s, "ផ្ទុកទិន្នន័យមិនបាន៖ $1"],
  [/^Could not record print: (.*)$/s, "កត់ត្រាការបោះពុម្ពមិនបាន៖ $1"],
  [/^Background removal failed: (.*)$/s, "លុបផ្ទៃខាងក្រោយមិនបាន៖ $1"],
  [/^Logo upload failed: (.*)$/s, "ផ្ទុកឡូហ្គោមិនបាន៖ $1"],
  [/^Font upload failed: (.*)$/s, "ផ្ទុកពុម្ពអក្សរមិនបាន៖ $1"],
  [/^Could not change the role: (.*)$/s, "ប្តូរតួនាទីមិនបាន៖ $1"],
  [/^Could not send the email: (.*)$/s, "ផ្ញើអ៊ីមែលមិនបាន៖ $1"],
  [/^Could not update valid-until dates: (.*)$/s, "ធ្វើបច្ចុប្បន្នភាពកាលបរិច្ឆេទសុពលភាពមិនបាន៖ $1"],
  [/^Delete student (.+)\?$/, "លុបសិស្ស $1?"],
  [/^Delete parent (.+)\?$/, "លុបឪពុកម្តាយ $1?"],
  [/^Student ID (.+) already exists\.$/, "អត្តលេខសិស្ស $1 មានរួចហើយ។"],
  [/^Parent ID (.+) already exists\.$/, "អត្តលេខឪពុកម្តាយ $1 មានរួចហើយ។"],
  [/^(\d+) card\(s\) added to print queue \((\d+) total\)\.$/, "បានដាក់កាត $1 ចូលជួរបោះពុម្ព (សរុប $2)។"],
  [/^Did the (\d+) card\(s\) print correctly\?$/, "តើកាត $1 បោះពុម្ពបានត្រឹមត្រូវទេ?"],
  [/^OK = record as printed and clear the queue\.$/, "OK = កត់ត្រាថាបានបោះពុម្ព ហើយសម្អាតជួរ។"],
  [/^Cancel = keep the queue\.$/, "Cancel = ទុកជួរដដែល។"],
  [/^Added (\d+) plate number\(s\)\.$/, "បានបន្ថែមស្លាកលេខ $1។"],
  [/^Exported (\d+) (students|parents)\.$/, (m, n, t) => `បាននាំចេញ${t === "students" ? "សិស្ស" : "ឪពុកម្តាយ"} ${n} នាក់។`],
  [/^(\d+) of the selected students have no linked parents yet: their family card back will be empty\.$/, "សិស្ស $1 នាក់ដែលបានជ្រើស មិនទាន់មានឪពុកម្តាយភ្ជាប់ទេ៖ ខ្នងកាតគ្រួសាររបស់ពួកគេនឹងទទេ។"],
  [/^Updated (\d+) record\(s\)\.$/, "បានធ្វើបច្ចុប្បន្នភាពកំណត់ត្រា $1។"],
  [/^(.+) is already in the list\.$/, "$1 មានក្នុងបញ្ជីរួចហើយ។"],
  [/^Added (.+)\. Select it as current when the new year starts, then Save settings\.$/, "បានបន្ថែម $1។ ជ្រើសវាជាឆ្នាំបច្ចុប្បន្នពេលចូលឆ្នាំថ្មី រួចរក្សាទុកការកំណត់។"],
  [/^Font "(.+)" added\. Choose it here or in the Designer\.$/, "បានបន្ថែមពុម្ពអក្សរ \"$1\"។ ជ្រើសវានៅទីនេះ ឬក្នុងផ្ទាំងរចនាកាត។"],
  [/^Delete the font "(.+)"\? Cards and designs that use it will fall back to the default Khmer font\.$/, "លុបពុម្ពអក្សរ \"$1\"? កាត និងការរចនាដែលប្រើវានឹងប្រើពុម្ពអក្សរខ្មែរលំនាំដើមវិញ។"],
  [/^Password reset email sent to (.+)\.$/, "បានផ្ញើអ៊ីមែលកំណត់ពាក្យសម្ងាត់ទៅ $1។"],
  [/^Password reset email sent\.$/, "បានផ្ញើអ៊ីមែលកំណត់ពាក្យសម្ងាត់។"],
  [/^(.+) can no longer sign in to the system\.$/, "$1 មិនអាចចូលប្រព័ន្ធបានទៀតទេ។"],
  [/^(.+) is now (Admin|Staff)\.$/, (m, u, r) => `${u} ឥឡូវជា${r === "Admin" ? "អ្នកគ្រប់គ្រង" : "បុគ្គលិក"}។`],
  [/^Remove access for (.+)\?$/, "ដកសិទ្ធិរបស់ $1?"],
  [/^They will not be able to sign in to the system\. You can give access back later\.$/, "គាត់នឹងមិនអាចចូលប្រព័ន្ធបានទេ។ អ្នកអាចផ្តល់សិទ្ធិវិញនៅពេលក្រោយ។"],
  [/^Design is too large \((\d+) KB\)\. Use smaller background\/images\.$/, "ការរចនាធំពេក ($1 KB)។ សូមប្រើផ្ទៃខាងក្រោយ/រូបភាពតូចជាងនេះ។"],
  [/^(\d+) entr(y|ies) • (\d+) cards?$/, "កំណត់ត្រា $1 • កាត $3"],
  [/^(\d+) students?$/, "សិស្ស $1 នាក់"],
  [/^(\d+) parents?$/, "ឪពុកម្តាយ $1 នាក់"],
  [/^(\d+) selected$/, "បានជ្រើស $1"],
  [/^👪 Card with (.+)$/, "👪 កាតរួមជាមួយ $1"],
  [/^Card with (.+)$/, "កាតរួមជាមួយ $1"],
  [/^· (student|parent|family|parent2)$/, (m, t) => "· " + ({ student: "សិស្ស", parent: "ឪពុកម្តាយ", family: "គ្រួសារ", parent2: "ឪពុកម្តាយ ២ នាក់" })[t]],
  [/^Printed (\d+)× in total$/, "បានបោះពុម្ព $1 ដងសរុប"],
  [/^Printed (\d+)× in total, last in (.+)$/, "បានបោះពុម្ព $1 ដងសរុប ចុងក្រោយក្នុង $2"],
  [/^These two parents share one parent card$/, "ឪពុកម្តាយទាំងពីរនេះប្រើកាតរួមគ្នា"],
  [/^(\d+) rows in file$/, "ឯកសារមាន $1 ជួរ"],
  [/^(\d+) new$/, "ថ្មី $1"],
  [/^(\d+) existing \(will be skipped\)$/, "មានស្រាប់ $1 (នឹងរំលង)"],
  [/^(\d+) existing \(will be updated\)$/, "មានស្រាប់ $1 (នឹងធ្វើបច្ចុប្បន្នភាព)"],
  [/^(\d+) withdrawn \(skipped\)$/, "ឈប់រៀន $1 (រំលង)"],
  [/^(\d+) photo links$/, "តំណរូបថត $1"],
  [/^(\d+) skipped \/ errors$/, "រំលង / កំហុស $1"],
  [/^(\d+) warnings?$/, "ការព្រមាន $1"],
  [/^Import (\d+)$/, "នាំចូល $1"],
  [/^Imported (\d+) \/ (\d+)…$/, "បាននាំចូល $1 / $2…"],
  [/^✔ Done: (\d+) added, (\d+) updated\.(.*)$/s, (m, a, u, rest) => `✔ រួចរាល់៖ បន្ថែម ${a} ធ្វើបច្ចុប្បន្នភាព ${u}។${rest ? " " + tr(rest.trim()) : ""}`],
  [/^Import stopped after (\d+) records: (.*)$/s, "ការនាំចូលបានឈប់ក្រោយកំណត់ត្រា $1៖ $2"],
  [/^Showing the first (\d+) of (\d+)\.$/, "បង្ហាញ $1 ដំបូង ក្នុងចំណោម $2។"],
  [/^Row (\d+): (.*)$/s, (m, r, rest) => `ជួរ ${r}៖ ${tr(rest)}`],
  [/^Skipped: (.+) is empty$/, "បានរំលង៖ $1 ទទេ"],
  [/^Skipped (\d+) withdrawn students? \(rows? (.+)\)$/, "បានរំលងសិស្សឈប់រៀន $1 នាក់ (ជួរ $2)"],
  [/^Missing required column: (.+)$/, "ខ្វះជួរឈរចាំបាច់៖ $1"],
  [/^Photo "(.+)" is not a web link \(http… or https…\); no photo imported$/, "រូបថត \"$1\" មិនមែនជាតំណគេហទំព័រ (http… ឬ https…)៖ មិនបាននាំចូលរូបថតទេ"],
  [/^(.+) "(.+)" is not a date\. Use YYYY-MM-DD\. \(left blank\)$/, "$1 \"$2\" មិនមែនជាកាលបរិច្ឆេទ។ ប្រើ YYYY-MM-DD។ (ទុកទទេ)"],
  [/^(.+) "(.+)" is not in Settings → Departments \(saved as written\)$/, "$1 \"$2\" មិនមានក្នុង ការកំណត់ → ផ្នែក (រក្សាទុកដូចដែលបានសរសេរ)"],
  [/^Student ID not found: (.+) \(linked anyway; add the student later\)$/, "រកអត្តលេខសិស្សមិនឃើញ៖ $1 (នៅតែភ្ជាប់៖ បន្ថែមសិស្សនៅពេលក្រោយ)"],
  [/^(\S+@\S+) \((admin|staff)\)$/, (m, e, r) => `${e} (${r === "admin" ? "អ្នកគ្រប់គ្រង" : "បុគ្គលិក"})`],
  [/^Copy (\d+)$/, "ច្បាប់ទី $1"],
  [/^Printed (\d+)×$/, "បានបោះពុម្ព $1 ដង"],
  [/^This account is not registered as staff\. Ask an admin to add it in the Users tab \(UID (.+)\)\.$/, "គណនីនេះមិនត្រូវបានចុះឈ្មោះជាបុគ្គលិកទេ។ សូមស្នើអ្នកគ្រប់គ្រងបន្ថែមវាក្នុងផ្ទាំង អ្នកប្រើប្រាស់ (UID $1)។"],
  [/^Your access to this system has been removed\. Ask an admin if you need it back\.$/, "សិទ្ធិចូលប្រើប្រព័ន្ធរបស់អ្នកត្រូវបានដកចេញ។ សូមទាក់ទងអ្នកគ្រប់គ្រង ប្រសិនបើអ្នកត្រូវការវាវិញ។"],
];

const norm = (s) => s.replace(/\s+/g, " ").trim();

// Translate one string (or return it unchanged). Multi-line messages are done line by line.
export function tr(s) {
  if (lang() !== "km" || s == null) return s;
  s = String(s);
  const n = norm(s);
  if (!n) return s;
  let out = KM[n];
  if (out === undefined) {
    for (const [re, rep] of RULES) if (re.test(n)) { out = n.replace(re, rep); break; }
  }
  // Messages with several lines (confirm dialogs): translate line by line.
  if (out === undefined && /\n\s*\S/.test(s.trim())) {
    const lines = s.split("\n").map(tr);
    return lines.join("\n");
  }
  if (out === undefined) return s;
  // keep the original spacing around the text
  const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0];
  return lead + out + tail;
}

const SKIP = ".card, #print-area, .font-sample, [data-no-i18n], #d-stage, script, style, textarea, code, pre";
const ATTRS = ["placeholder", "title", "aria-label"];

function translateNode(node) {
  if (node.nodeType === 3) {
    const p = node.parentElement;
    if (!p || p.closest(SKIP)) return;
    if (!/[A-Za-z]/.test(node.nodeValue)) return;
    const t = tr(node.nodeValue);
    if (t !== node.nodeValue) {
      // <option>Father</option> takes its value from its text: keep the English value.
      if (p.tagName === "OPTION" && !p.hasAttribute("value")) p.setAttribute("value", node.nodeValue.trim());
      node.nodeValue = t;
    }
    return;
  }
  if (node.nodeType !== 1 || node.closest(SKIP)) return;
  for (const a of ATTRS) translateAttr(node, a);
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let n;
  while ((n = walker.nextNode())) {
    if (n.nodeType === 3) translateNode(n);
    else for (const a of ATTRS) translateAttr(n, a);
  }
}

function translateAttr(el, a) {
  const v = el.getAttribute(a);
  if (!v || !/[A-Za-z]/.test(v)) return;
  const t = tr(v);
  if (t !== v) el.setAttribute(a, t);
}

export function initI18n() {
  document.documentElement.lang = lang();
  // language buttons
  document.querySelectorAll("[data-lang-switch]").forEach((b) => {
    b.textContent = lang() === "km" ? "English" : "ខ្មែរ";
    b.setAttribute("lang", lang() === "km" ? "en" : "km");
    b.addEventListener("click", () => setLang(lang() === "km" ? "en" : "km"));
  });
  if (lang() !== "km") return;
  document.body.classList.add("lang-km");
  // native dialogs
  const c = window.confirm.bind(window), al = window.alert.bind(window), pr = window.prompt.bind(window);
  window.confirm = (m) => c(tr(m));
  window.alert = (m) => al(tr(m));
  window.prompt = (m, d) => pr(tr(m), d);
  translateNode(document.body);
  document.title = tr(document.title);
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "childList") m.addedNodes.forEach(translateNode);
      else if (m.type === "characterData") translateNode(m.target);
      else if (m.type === "attributes") translateAttr(m.target, m.attributeName);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
