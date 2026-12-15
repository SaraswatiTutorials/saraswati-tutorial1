// Content of the Study Tips and Exam Preparation pages (Resources menu).
// Prerendered to static HTML at build time like the other public pages.
//
// Exam dates come from the boards' own 2027 date sheets: CBSE (6 Nov 2026), KSEAB
// (29 Oct 2026) and MSBSHSE (Maharashtra, 7 and 19 Nov 2026). CISCE dates are the ones it announced on 10 Nov 2026. Update EXAMS
// when the next year's date sheets are published (usually October and November).
export const RESOURCES_UPDATED = "2026-12-15";

export const RESOURCE_PAGES = {
  "/study-tips": {
    path: "/study-tips",
    h1: "Study tips for Classes 1 to 12",
    title: "Study Tips for Students, Classes 1 to 12 | Saraswati Tutorials",
    description: "A five-step way to study any chapter, a revision date planner, after-school timetables by class, and tips for Maths, Science, Social Science and languages.",
  },
  "/exam-preparation": {
    path: "/exam-preparation",
    h1: "Board exam preparation for 2027",
    title: "Board Exam Preparation 2027: Dates, Plan & Checklist | Saraswati Tutorials",
    description: "2027 exam dates for CBSE, ICSE, ISC, Karnataka and Maharashtra boards, a study plan up to your exam date, and an exam-day checklist.",
  },
};

// ─── Study Tips ──────────────────────────────────────────────────────────────

export const STEPS = [
  {
    id: "read",
    title: "Read it the same day, with a pencil",
    text: "Read the chapter on the day it was taught in school. Beside each paragraph, write one short question it answers. Ten questions in the margin will help you more than ten underlined lines.",
  },
  {
    id: "recall",
    title: "Close the book and write what you remember",
    text: "Take a blank page and answer your own questions without looking. It feels slow and a little uncomfortable. That effort is what makes the chapter stay.",
  },
  {
    id: "mark",
    title: "Open the book and mark it in red",
    text: "Correct your page like a teacher would. Copy every mistake into one notebook kept only for mistakes, with the right answer next to it. This becomes your best revision book before exams.",
  },
  {
    id: "return",
    title: "Come back on day 1, 3, 7 and 21",
    text: "Ten minutes each time is enough. Answer the margin questions again and reread only the parts you missed.",
  },
  {
    id: "teach",
    title: "Explain it to someone at home",
    text: "Teach the topic to a parent, a younger brother or sister, or an empty chair. The sentence where you get stuck is the part you still have to learn.",
  },
];

// Minutes from 4 pm. kind: study | rest | food | sleep
export const TIMETABLES = [
  {
    id: "1-5",
    label: "Classes 1 to 5",
    study: "About 1 hour",
    sleep: "9 to 12 hours of sleep",
    note: "Play comes first. A child who has run around for an hour sits down more easily.",
    slots: [
      { at: "4:00", minutes: 90, what: "Snack and outdoor play", kind: "rest" },
      { at: "5:30", minutes: 40, what: "Homework", kind: "study" },
      { at: "6:10", minutes: 20, what: "Read aloud to a parent", kind: "study" },
      { at: "6:30", minutes: 90, what: "Drawing, games, family", kind: "rest" },
      { at: "8:00", minutes: 40, what: "Dinner, pack the bag", kind: "food" },
      { at: "8:40", minutes: 20, what: "A story", kind: "rest" },
      { at: "9:00", minutes: 90, what: "Lights out", kind: "sleep" },
    ],
  },
  {
    id: "6-8",
    label: "Classes 6 to 8",
    study: "About 2 hours",
    sleep: "8 to 10 hours of sleep",
    note: "Finish homework before the second break, then use the fresh half hour for Maths.",
    slots: [
      { at: "4:00", minutes: 75, what: "Snack and play", kind: "rest" },
      { at: "5:15", minutes: 45, what: "Homework", kind: "study" },
      { at: "6:00", minutes: 10, what: "Break", kind: "rest" },
      { at: "6:10", minutes: 40, what: "Today's chapter, steps 1 to 3", kind: "study" },
      { at: "6:50", minutes: 10, what: "Break", kind: "rest" },
      { at: "7:00", minutes: 30, what: "Five Maths sums", kind: "study" },
      { at: "7:30", minutes: 60, what: "Dinner with family", kind: "food" },
      { at: "8:30", minutes: 20, what: "One old chapter", kind: "study" },
      { at: "8:50", minutes: 40, what: "Free time, pack the bag", kind: "rest" },
      { at: "9:30", minutes: 60, what: "Lights out", kind: "sleep" },
    ],
  },
  {
    id: "9-10",
    label: "Classes 9 and 10",
    study: "About 3 hours",
    sleep: "8 to 10 hours of sleep",
    note: "Put the subject you avoid in the first slot, while you still have energy.",
    slots: [
      { at: "4:00", minutes: 75, what: "Snack, rest, some sport", kind: "rest" },
      { at: "5:15", minutes: 50, what: "The hardest subject", kind: "study" },
      { at: "6:05", minutes: 15, what: "Break", kind: "rest" },
      { at: "6:20", minutes: 50, what: "Second subject, written", kind: "study" },
      { at: "7:10", minutes: 70, what: "Dinner and a walk", kind: "food" },
      { at: "8:20", minutes: 50, what: "Past questions", kind: "study" },
      { at: "9:10", minutes: 20, what: "Revision due today", kind: "study" },
      { at: "9:30", minutes: 30, what: "Phone away, pack the bag", kind: "rest" },
      { at: "10:00", minutes: 30, what: "Lights out", kind: "sleep" },
    ],
  },
  {
    id: "11-12",
    label: "Classes 11 and 12",
    study: "About 3 and a half hours",
    sleep: "8 to 10 hours of sleep",
    note: "Solve problems early in the evening and keep reading subjects for after dinner.",
    slots: [
      { at: "4:00", minutes: 60, what: "Snack and rest", kind: "rest" },
      { at: "5:00", minutes: 60, what: "Problems: Maths, Physics or Accounts", kind: "study" },
      { at: "6:00", minutes: 15, what: "Break", kind: "rest" },
      { at: "6:15", minutes: 60, what: "Second subject, written", kind: "study" },
      { at: "7:15", minutes: 60, what: "Dinner and a walk", kind: "food" },
      { at: "8:15", minutes: 60, what: "Chemistry, Biology or Economics", kind: "study" },
      { at: "9:15", minutes: 25, what: "Revision due today", kind: "study" },
      { at: "9:40", minutes: 20, what: "Phone away", kind: "rest" },
      { at: "10:00", minutes: 30, what: "Lights out", kind: "sleep" },
    ],
  },
];

// sample: lines of handwriting on the facing page; "x " marks a wrong line, "/ " the right one
export const SUBJECTS = [
  {
    id: "maths",
    name: "Mathematics",
    color: "#2f5fd0",
    tips: [
      "Cover the solution of every solved example in the textbook and try it yourself first.",
      "Write what is given, then the formula, then each step on its own line. Board marking schemes give marks for steps as well as for the answer.",
      "Keep one page of formulas for each chapter. Write it from memory every Sunday.",
      "Check the sign at each step. Most lost marks in algebra are a plus that became a minus.",
    ],
    sampleTitle: "Solve x² − 5x + 6 = 0",
    sample: ["x² − 2x − 3x + 6 = 0", "x(x − 2) − 3(x − 2) = 0", "(x − 2)(x − 3) = 0", "/ x = 2 or x = 3"],
    note: "Put both answers back in the equation to check.",
  },
  {
    id: "science",
    name: "Science",
    color: "#2d8a5f",
    tips: [
      "Draw each diagram from memory and label it: the heart, the eye, ray diagrams, an electrolytic cell.",
      "After every definition, write one example you can see at home or on the street.",
      "Balance five chemical equations a day for two weeks. It becomes automatic.",
      "In numericals, write the unit at every step and in the answer.",
    ],
    sampleTitle: "Burning magnesium ribbon",
    sample: ["x Mg + O₂ → MgO", "Mg: 1 and 1    O: 2 and 1", "/ 2Mg + O₂ → 2MgO", "Mg: 2 and 2    O: 2 and 2"],
    note: "Count the atoms on both sides before you move on.",
  },
  {
    id: "social",
    name: "Social Science",
    color: "#b4572c",
    tips: [
      "Make one long timeline for History and stick it on the wall. Add to it after each chapter.",
      "Practise maps for ten minutes a week on blank outline maps.",
      "Write answers in points. For a 3-mark question, give three clear points.",
      "Read one news report a week that connects with your Civics or Economics chapter.",
    ],
    sampleTitle: "The road to 1947",
    sample: ["1885  Indian National Congress formed", "1905  Partition of Bengal", "1930  Dandi March", "1942  Quit India Movement", "/ 1947  Independence"],
    note: "Learn the order first, then the exact years.",
  },
  {
    id: "english",
    name: "English",
    color: "#8a3f9c",
    tips: [
      "Read aloud for ten minutes a day. A newspaper page or a storybook both work.",
      "Learn a new word inside a sentence of your own, never as a list.",
      "Write one letter, notice or paragraph a week with a clock in front of you.",
      "Read the questions before the passage, so you know what to look for.",
    ],
    sampleTitle: "Correct the sentence",
    sample: ["x She don't like mangoes.", "/ She doesn't like mangoes.", "x I am having two brothers.", "/ I have two brothers."],
    note: "He, she, it: the verb takes an s.",
  },
  {
    id: "languages",
    name: "Kannada and Hindi",
    color: "#c23a4b",
    tips: [
      "Copy half a page neatly every day. It fixes spelling and handwriting together.",
      "Ask someone at home to dictate ten words. Correct them yourself.",
      "Speak the language at dinner, even if the sentences are short.",
      "Look for words the two languages share. There are many.",
    ],
    sampleTitle: "Words that travel together",
    sample: ["ಪುಸ್ತಕ   पुस्तक   book", "ಸೂರ್ಯ   सूर्य   sun", "ವಿದ್ಯಾರ್ಥಿ   विद्यार्थी   student", "ಭಾಷೆ   भाषा   language"],
    note: "One word learnt, two languages done.",
  },
];

export const PARENT_TIPS = [
  { title: "Same place, same time", text: "One table, a chair that fits, good light. Starting is easier when nothing has to be decided." },
  { title: "Phones in another room", text: "Yours too, for the first half hour. Children copy what they see." },
  { title: "Ask about the work", text: "\"What was the hardest question today?\" gets a real answer. \"Did you study?\" gets a yes." },
  { title: "Guard their sleep", text: "Doctors advise 9 to 12 hours for ages 6 to 12, and 8 to 10 hours for teenagers." },
];

export const STUDY_FAQS = [
  { q: "How many hours should a child study at home?", a: "As a starting point: about an hour for Classes 1 to 5, two hours for Classes 6 to 8, three for Classes 9 and 10, and three to four for Classes 11 and 12. What gets written from memory matters more than the clock." },
  { q: "Is it better to study early in the morning or at night?", a: "Pick the time your child is most awake and keep it the same every day. Morning study only helps if bedtime moves earlier too, so that sleep is not cut." },
  { q: "My child studies but forgets everything. What can we do?", a: "This usually means the chapter was read many times and never recalled. Ask your child to close the book and write down what they remember, then return to the same chapter after 1, 3, 7 and 21 days." },
  { q: "Are highlighters and colourful notes useful?", a: "They look good and feel like work, but studies show they add little on their own. Spend that time answering questions without the book." },
  { q: "When should we think about a home tutor?", a: "When the same topic stays unclear after two or three honest tries, when homework ends in tears most evenings, or when a board year begins with gaps from earlier classes. You can [book a demo class](/parent-enquiry) and decide after it." },
];

// ─── Exam Preparation ────────────────────────────────────────────────────────

const CBSE_SHEET = "https://www.cbse.gov.in/cbsenew/documents/Datesheet_ClassX%20_XII_2027_Main_06112026.pdf";
const KSEAB_SITE = "https://kseab.karnataka.gov.in/english";
const MSBSHSE_SITE = "https://mahahsscboard.in/en/studentCorner/timetables";

export const EXAMS = [
  {
    id: "cbse10",
    board: "CBSE",
    name: "Class 10",
    from: "2027-02-16",
    to: "2027-03-09",
    time: "10:30 am",
    source: CBSE_SHEET,
    papers: [
      ["Mathematics", "2027-02-17"],
      ["Science", "2027-02-22"],
      ["English", "2027-02-26"],
      ["Kannada", "2027-02-27"],
      ["Hindi", "2027-03-03"],
      ["Social Science", "2027-03-08"],
    ],
  },
  {
    id: "cbse12",
    board: "CBSE",
    name: "Class 12",
    from: "2027-02-16",
    to: "2027-04-09",
    time: "10:30 am",
    source: CBSE_SHEET,
    papers: [
      ["Physics", "2027-02-16"],
      ["Accountancy", "2027-02-23"],
      ["Chemistry", "2027-02-27"],
      ["English", "2027-03-05"],
      ["Mathematics", "2027-03-09"],
      ["Economics", "2027-03-16"],
      ["Biology", "2027-03-25"],
      ["Computer Science", "2027-03-31"],
      ["Business Studies", "2027-04-01"],
    ],
  },
  {
    id: "icse",
    board: "ICSE",
    name: "Class 10",
    from: "2027-02-15",
    to: "2027-03-31",
    source: "https://cisce.org/",
    papers: [],
  },
  {
    id: "isc",
    board: "ISC",
    name: "Class 12",
    from: "2027-02-09",
    to: "2027-04-08",
    source: "https://cisce.org/",
    papers: [],
  },
  {
    id: "puc",
    board: "Karnataka",
    name: "2nd PUC, Exam 1",
    from: "2027-02-27",
    to: "2027-03-18",
    time: "10:00 am",
    source: KSEAB_SITE,
    papers: [
      ["Kannada", "2027-02-27"],
      ["English", "2027-03-01"],
      ["Physics", "2027-03-04"],
      ["Accountancy", "2027-03-05"],
      ["Chemistry", "2027-03-08"],
      ["Economics", "2027-03-09"],
      ["Mathematics, Business Studies", "2027-03-12"],
      ["Biology, Computer Science", "2027-03-15"],
    ],
  },
  {
    id: "sslc",
    board: "Karnataka",
    name: "SSLC, Exam 1",
    from: "2027-03-22",
    to: "2027-04-05",
    time: "10:00 am",
    source: KSEAB_SITE,
    papers: [
      ["First language", "2027-03-22"],
      ["Science", "2027-03-25"],
      ["Second language", "2027-03-27"],
      ["Mathematics", "2027-03-30"],
      ["Third language", "2027-04-02"],
      ["Social Science", "2027-04-05"],
    ],
  },
  {
    id: "ssc",
    board: "Maharashtra",
    name: "SSC, Class 10",
    from: "2027-02-15",
    to: "2027-03-15",
    time: "11:00 am",
    source: MSBSHSE_SITE,
    papers: [
      ["First language", "2027-02-15"],
      ["English", "2027-02-22"],
      ["Hindi", "2027-02-24"],
      ["Maths 1, Algebra", "2027-03-02"],
      ["Maths 2, Geometry", "2027-03-04"],
      ["Science 1", "2027-03-08"],
      ["Science 2", "2027-03-11"],
      ["History and Civics", "2027-03-13"],
      ["Geography", "2027-03-15"],
    ],
  },
  {
    id: "hsc",
    board: "Maharashtra",
    name: "HSC, Class 12",
    from: "2027-02-08",
    to: "2027-03-11",
    time: "11:00 am",
    source: MSBSHSE_SITE,
    papers: [
      ["English", "2027-02-08"],
      ["Marathi", "2027-02-10"],
      ["Physics", "2027-02-12"],
      ["Chemistry", "2027-02-16"],
      ["Economics (3 pm)", "2027-02-17"],
      ["Mathematics", "2027-02-20"],
      ["Biology", "2027-02-23"],
      ["Accountancy", "2027-02-25"],
    ],
  },
];

export const COUNTDOWN = [
  {
    when: "Three months",
    doodle: "books",
    title: "Finish the syllabus",
    points: [
      "Tick chapters off a printed syllabus on the wall. Begin with the ones that carry the most marks.",
      "End each chapter with three questions from past papers.",
      "Make a one-page sheet of formulas, dates or definitions as you go.",
    ],
  },
  {
    when: "One month",
    doodle: "clock",
    title: "Write full papers",
    points: [
      "One complete sample paper every third day, in one sitting, at the same hour as the real exam.",
      "Mark it yourself with the board's marking scheme.",
      "Write down why each mark was lost: did not know, did not finish, or careless.",
    ],
  },
  {
    when: "One week",
    doodle: "notebook",
    title: "No new chapters",
    points: [
      "Revise your one-page sheets and the notebook of mistakes.",
      "Practise five diagrams or derivations a day by hand.",
      "Sleep and wake at exam-day times.",
    ],
  },
  {
    when: "Night before",
    doodle: "bag",
    title: "Pack, then rest",
    points: [
      "Read the one-page sheet once. Close the books by 8 pm.",
      "Put the admit card, ID and pens in the bag and leave it by the door.",
      "In bed by 10.",
    ],
  },
  {
    when: "Exam morning",
    doodle: "bell",
    title: "Reach early",
    points: [
      "Eat something ordinary. This is no day for new food.",
      "Reach by the reporting time printed on the admit card, with extra time for traffic.",
      "Use the reading time to choose your questions and their order.",
    ],
  },
];

// CBSE Class 10 Mathematics sample paper, 2026-27: 38 questions, 80 marks, 3 hours
export const PAPER = {
  name: "CBSE Class 10 Mathematics",
  source: "https://cbseacademic.nic.in/web_material/SQP/ClassX_2026_27/MathsStandard-SQP.pdf",
  parts: [
    { section: "A", what: "20 one-mark questions", marks: 20, minutes: 30 },
    { section: "B", what: "5 questions of 2 marks", marks: 10, minutes: 20 },
    { section: "C", what: "6 questions of 3 marks", marks: 18, minutes: 40 },
    { section: "D", what: "4 questions of 5 marks", marks: 20, minutes: 45 },
    { section: "E", what: "3 case studies of 4 marks", marks: 12, minutes: 25 },
    { section: "", what: "Check your answers", marks: 0, minutes: 20 },
  ],
};

export const LOST_MARKS = [
  { wrote: "Speed = 25", fix: "25 m/s", why: "The unit is part of the answer." },
  { wrote: "x = 7", fix: "Show the steps", why: "Steps carry marks even when the last line is wrong." },
  { wrote: "A diagram with no names", fix: "Label it", why: "Draw in pencil, label neatly on one side." },
  { wrote: "Q. 24 (b)", fix: "Q. 24 (a)", why: "Match the number on the question paper exactly." },
  { wrote: "One long paragraph", fix: "3 points for 3 marks", why: "Examiners look for separate points." },
];

// CBSE's list of permitted and barred items (notice of 23 January 2025)
export const EXAM_BAG = {
  source: "https://cbse.gov.in/cbsenew/documents/Making_Examination_Class_X%20_XII_23012025.pdf",
  take: [
    "Admit card",
    "School identity card",
    "Two or three blue pens",
    "Pencil, eraser, scale and geometry box",
    "Transparent pouch",
    "Analogue watch",
    "Transparent water bottle",
    "Bus pass, metro card or some money",
  ],
  leave: ["Mobile phone and earphones", "Smart watch or fitness band", "Calculator", "Notes or loose paper", "Wallet, handbag"],
};

export const OFFICIAL_LINKS = [
  { label: "CBSE Class 10 sample papers, 2026-27", href: "https://cbseacademic.nic.in/SQP_CLASSX_2026-27.html" },
  { label: "CBSE Class 12 sample papers, 2026-27", href: "https://cbseacademic.nic.in/SQP_CLASSXII_2026-27.html" },
  { label: "CBSE date sheet 2027 (PDF)", href: CBSE_SHEET },
  { label: "CISCE website, for ICSE and ISC", href: "https://cisce.org/" },
  { label: "KSEAB website, for SSLC and PUC", href: KSEAB_SITE },
  { label: "Maharashtra board timetables, for SSC and HSC", href: MSBSHSE_SITE },
];

export const EXAM_FAQS = [
  { q: "When do the 2027 board exams start?", a: "CBSE Class 10 and 12 exams start on 16 February 2027. ISC starts on 9 February and ICSE on 15 February. In Karnataka, 2nd PUC Exam 1 starts on 27 February and SSLC Exam 1 on 22 March. In Maharashtra, HSC starts on 8 February and SSC on 15 February. Always check the date sheet on your board's website before you plan." },
  { q: "Are there two CBSE board exams for Class 10?", a: "Yes. The first exam, in February and March, is compulsory for everyone. Students who want to improve can then sit a second exam in May in up to three subjects." },
  { q: "How many sample papers should I solve?", a: "Aim for five to eight full papers in each main subject, written in three hours and marked honestly. One paper you have corrected teaches more than three you have only solved." },
  { q: "I have only one month left. Where should I start?", a: "List the chapters by marks. Study the high-mark chapters you half know first, because they improve fastest. Write one full paper every third day, and leave a very weak, low-mark chapter for the end." },
  { q: "Can a home tutor help in the last two months?", a: "Yes, if the work is specific: marking your written papers, clearing doubts in chosen chapters, and keeping the plan on track. Tell us the board, subjects and exam date on the [enquiry form](/parent-enquiry) and we will look for a tutor who teaches that syllabus." },
];
