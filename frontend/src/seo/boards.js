// Content of the Boards menu: one page for each board. Rendered by pages/boards/ (one
// layout for each board), and prerendered to static HTML at build time like the other
// public pages.
//
// Where the exam facts come from (checked on 16 December 2026):
//   CBSE       Class 10 sample papers for 2026-27, cbseacademic.nic.in
//   ICSE       CISCE's 2027 specimen Mathematics paper (T27 511)
//   Karnataka  SSLC paper pattern 2026-27, and the pass marks announced in October 2025
// Check them again when the next year's sample papers come out (usually July to October).
// Fees come from the fee engine, so they always match the Plans section.
import { feeFrom, rupees } from "./fees.js";
import { BOARD_PATHS } from "./routes.js";

export const BOARDS_UPDATED = "2026-12-16";

const fee = (grade, board, online = false) => rupees(feeFrom(grade, board, online));
const stage = (board) => (name, grade, text) => ({ name, text, home: fee(grade, board), online: fee(grade, board, true) });

const HOME_CRUMB = { name: "Home", path: "/" };
const SERVICES_CRUMB = { name: "Tuition Services", path: "/tuition-services" };

const MATHS = "/maths-home-tuition-bangalore";
const PHYSICS = "/physics-home-tuition-bangalore";
const CHEMISTRY = "/chemistry-home-tuition-bangalore";
const BIOLOGY = "/biology-home-tuition-bangalore";
const ENGLISH = "/english-tuition-bangalore";

// ─── CBSE ────────────────────────────────────────────────────────────────────

const cbse = stage("CBSE");
const CBSE = {
  id: "cbse",
  path: "/cbse-tuition-bangalore",
  name: "CBSE",
  linkLabel: "CBSE Tuition",
  title: "CBSE Home Tuition in Bangalore | Class 1–12 CBSE Tutors",
  description: `CBSE home tutors in Bangalore for Classes 1–12: NCERT-based teaching, board exam practice and regular tests, at home or online. From ${fee("3", "CBSE")} a month.`,
  h1: ["CBSE", "home tuition in Bangalore"],
  intro: "About two in three students who write to us study in CBSE schools. Our tutors teach one-to-one, at your home or online, from the same NCERT books your child carries to school.",
  photo: { name: "board-cbse" },
  about: {
    title: "What CBSE is",
    text: [
      "The Central Board of Secondary Education is India's national school board. Its schools use NCERT textbooks, so the syllabus stays the same when a family moves to another city. Board exams come in Class 10 and Class 12.",
      "Most Class 10 subjects carry 80 marks in the written paper and 20 marks for work done in school during the year. The pass mark is 33%.",
      "Class 10 students now get two chances in a year. The first exam, in February, is compulsory. The second, in May, is optional, and lets a student improve in up to three subjects.",
    ],
    photo: { name: "board-cbse-2", caption: "Front row, first period" },
  },
  paper: {
    title: "How the Class 10 Maths paper is set",
    lead: "This is the pattern of the sample paper CBSE published for 2026–27.",
    subject: "Mathematics (Standard)",
    klass: "Class X",
    time: "3 hours",
    marks: "80",
    instructions: ["There are 38 questions, and all of them are compulsory.", "A few questions give a choice between two.", "Calculators are not allowed."],
    sections: [
      { name: "Section A", what: "18 multiple choice, and 2 assertion and reason questions", sum: "20 × 1 = 20", note: "Try to finish these in 25 minutes." },
      { name: "Section B", what: "5 very short answers", sum: "5 × 2 = 10", note: "Two clear steps, two marks." },
      { name: "Section C", what: "6 short answers", sum: "6 × 3 = 18", note: "Write the formula first." },
      { name: "Section D", what: "4 long answers", sum: "4 × 5 = 20", note: "Show every step. Steps get marks." },
      { name: "Section E", what: "3 case studies, each in small parts", sum: "3 × 4 = 12", note: "Read the story twice." },
    ],
    after: "Maths has two levels in Class 10. Standard is for students who want Maths in Class 11. Basic is the easier paper. Science is also one 80-mark paper, now split into Biology, Chemistry and Physics sections.",
    source: { label: "CBSE sample papers, 2026–27", href: "https://cbseacademic.nic.in/SQP_CLASSX_2026-27.html" },
  },
  pairs: [
    ["Questions come from the NCERT textbook.", "Finishes the NCERT chapter first: examples, in-text questions, exercises. Then the Exemplar book."],
    ["Case studies ask for an old idea in a new situation.", "Keeps ten minutes of every class for one question your child has not seen before."],
    ["Science is three subjects in a single paper.", "Splits the week, so Biology reading does not push out Physics sums."],
    ["20 marks come from tests, notebooks and projects in school.", "Keeps these on schedule, so nothing is left for the last week."],
  ],
  stages: [
    cbse("Classes 1 to 5", "3", "Reading, tables, neat writing and the habit of daily homework."),
    cbse("Classes 6 to 8", "6", "Fractions, algebra and science basics, before gaps get bigger."),
    cbse("Classes 9 and 10", "9", "The whole Class 9 base, then the board year with full papers."),
    cbse("Classes 11 and 12", "11", "One tutor for each subject: Physics, Chemistry, Maths, Biology, Accounts, Economics."),
  ],
  subjects: `Parents ask us most for [Maths](${MATHS}), Science, [English](${ENGLISH}) and Kannada. We also have tutors for Hindi, Sanskrit and Social Science. In Classes 11 and 12 we arrange [Physics](${PHYSICS}), [Chemistry](${CHEMISTRY}), [Biology](${BIOLOGY}), Accountancy, Business Studies, Economics and Computer Science.`,
  dates: { exams: ["cbse10", "cbse12"], lines: [["Second Class 10 exam", "May, optional"]] },
  faqs: [
    { q: "How do I choose the best CBSE tutor in Bangalore?", a: "Look for three things in the demo class. The tutor should teach from the NCERT book, explain a hard point in more than one way, and ask your child questions instead of talking the whole time. We send up to three tutor profiles to compare, and your child takes a demo class before you confirm." },
    { q: "How much does CBSE home tuition cost in Bangalore?", a: `CBSE home tuition starts from ${fee("3", "CBSE")} a month for Classes 1 to 5, ${fee("10", "CBSE")} for Class 10 and ${fee("12", "CBSE")} for Class 12. Online classes start from ${fee("10", "CBSE", true)} for Class 10. The exact fee depends on the plan, 3 or 5 days a week, and 1 to 2 hours a class.` },
    { q: "Do CBSE tutors follow the NCERT textbooks?", a: "Yes. CBSE board questions are based on NCERT, so tutors teach from the NCERT textbook first, then add exemplar problems and board-pattern practice." },
    { q: "Do you have CBSE tutors for primary classes?", a: `Yes. Classes 1 to 5 are among the most common requests we get. Home tuition for Classes 1 to 5 starts from ${fee("3", "CBSE")} a month.` },
    { q: "Is CBSE tuition priced differently from ICSE?", a: "No. CBSE, ICSE, State Board and NIOS tuition cost the same for the same class, plan and schedule. IGCSE and IB cost more." },
  ],
  service: { serviceType: "CBSE home tuition", audience: "CBSE students in Classes 1 to 12", board: "CBSE" },
};

// ─── ICSE and ISC ────────────────────────────────────────────────────────────

const icse = stage("ICSE");
const ICSE = {
  id: "icse",
  path: "/icse-tuition-bangalore",
  name: "ICSE and ISC",
  linkLabel: "ICSE Tuition",
  title: "ICSE & ISC Home Tuition in Bangalore | Saraswati Tutorials",
  description: `ICSE and ISC home tutors in Bangalore for Classes 1–12: the detailed CISCE syllabus, science papers and English Literature. From ${fee("3", "ICSE")} a month.`,
  h1: ["ICSE and ISC", "home tuition in Bangalore"],
  intro: "ICSE is the second most common board among our Bangalore families. It asks for longer answers, three separate science papers and strong English. Our tutors know that pattern and teach one-to-one, at home or online.",
  photo: { name: "board-icse" },
  about: {
    title: "What ICSE and ISC are",
    text: [
      "Both exams are run by the Council for the Indian School Certificate Examinations, or CISCE. ICSE is the Class 10 exam and ISC is the Class 12 exam. Schools usually call the whole course “ICSE” from Class 1.",
      "Most subjects carry 80 marks in the written paper and 20 marks for internal assessment. Practical subjects such as Computer Applications are split 50 and 50. The pass mark is 33% in ICSE and 35% in ISC, and English is compulsory in both.",
      "Physics, Chemistry and Biology are separate papers. So are English Language and English Literature, and History and Geography.",
    ],
    photo: { name: "board-icse-2", caption: "Two English papers, so plenty of reading" },
  },
  paper: {
    title: "How the Class 10 Maths paper is set",
    lead: "This is the pattern of the 2027 specimen paper. ICSE gives a choice in the second half, and choosing well is a skill.",
    subject: "Mathematics",
    klass: "ICSE, Class X",
    time: "3 hours",
    marks: "80",
    instructions: ["Attempt all questions from Section A.", "Attempt any four questions from Section B.", "The first 15 minutes are only for reading."],
    sections: [
      { name: "Section A, Question 1", what: "15 multiple choice parts", sum: "15 × 1 = 15", note: "Do the working, even for one mark." },
      { name: "Section A, Questions 2 and 3", what: "Three sums in each, all compulsory", sum: "12 + 13 = 25", note: "No choice here. Practise every chapter." },
      { name: "Section B, Questions 4 to 10", what: "Seven long questions are given. Answer any four.", sum: "4 × 10 = 40", note: "Use the reading time to pick your four." },
    ],
    after: "The other 20 marks come from internal assessment in school. Each written science paper is also out of 80.",
    source: { label: "CISCE website, for the specimen papers", href: "https://cisce.org/" },
  },
  pairs: [
    ["Physics, Chemistry and Biology each have their own paper.", "Plans three subjects, not one. You can also take a different tutor for each."],
    ["English Literature has set poems, stories and a play.", "Reads the text aloud with your child, then practises extract questions from it."],
    ["Answers must be full and well ordered.", "Marks written answers every week, and shows where a line is missing."],
    ["Every subject has project work.", "Plans the dates and explains the topic. The project stays your child's own work."],
  ],
  stages: [
    icse("Classes 1 to 5", "3", "English reading and spelling, tables and neat written work."),
    icse("Classes 6 to 8", "6", "Science splits into three subjects. Grammar and algebra get serious."),
    icse("Classes 9 and 10", "9", "The two-year ICSE syllabus, then specimen and past papers."),
    icse("Classes 11 and 12 (ISC)", "11", "Subject tutors for ISC Science and Commerce."),
  ],
  subjects: `Tutors are available for [Maths](${MATHS}), [Physics](${PHYSICS}), [Chemistry](${CHEMISTRY}), [Biology](${BIOLOGY}), [English Language and Literature](${ENGLISH}), Hindi, Kannada, History and Civics, Geography and Computer Applications. For ISC we also arrange Accounts, Commerce, Economics and Computer Science.`,
  dates: { exams: ["icse", "isc"], lines: [] },
  faqs: [
    { q: "How do I choose the best ICSE tutor in Bangalore?", a: "Ask which ICSE papers the tutor has taught, because the board has separate papers for each science and for Language and Literature. In the demo class, give your child's last answer sheet to the tutor and see what they notice. A good ICSE tutor talks about how answers are written, not only about what is correct." },
    { q: "Is ICSE tuition more expensive than CBSE tuition?", a: `No. ICSE, ISC and CBSE tuition cost the same for the same class, plan and schedule. For example, Class 10 home tuition starts from ${fee("10", "ICSE")} a month on either board.` },
    { q: "Do you have ISC tutors for Class 11 and 12?", a: `Yes, for ISC Science (Physics, Chemistry, Maths, Biology, Computer Science) and Commerce (Accounts, Commerce, Economics). Class 12 home tuition starts from ${fee("12", "ICSE")} a month.` },
    { q: "Can a tutor help with ICSE project work?", a: "Tutors can guide your child on the subject content and planning of their projects. The work itself should be your child's own, as the school requires." },
    { q: "Is ICSE harder than CBSE?", a: "It is longer, not impossible. ICSE has more papers, more writing and more set texts. CBSE has fewer papers and more questions that test an idea in a new situation. A child who enjoys reading and writing often settles well in ICSE." },
  ],
  service: { serviceType: "ICSE and ISC home tuition", audience: "ICSE and ISC students in Classes 1 to 12", board: "ICSE" },
};

// ─── Karnataka State Board ───────────────────────────────────────────────────

const state = stage("State Board");
const KARNATAKA = {
  id: "karnataka",
  path: "/karnataka-state-board-tuition-bangalore",
  name: "Karnataka State Board",
  linkLabel: "SSLC and PUC Tuition",
  title: "SSLC & PUC Home Tuition in Bangalore | Karnataka State Board",
  description: `State Board home tutors in Bangalore for SSLC, 1st and 2nd PUC: Maths, Science, Commerce and Kannada, at home or online. SSLC from ${fee("10", "State Board")} a month.`,
  h1: ["SSLC and PUC", "home tuition in Bangalore"],
  intro: "Many tutors on our panel teach the Karnataka State Board, including Kannada. They work from the state textbook and the board's own paper pattern, one-to-one at your home or online.",
  photo: { name: "board-karnataka" },
  about: {
    title: "What SSLC and PUC are",
    text: [
      "The Karnataka School Examination and Assessment Board, KSEAB, runs two big exams. SSLC comes at the end of Class 10. The two years after it are called Pre-University, and 2nd PUC is the Class 12 board exam.",
      "SSLC is out of 625 marks. The first language carries 125 marks: 100 in the paper and 25 from school. Every other subject carries 100: 80 in the paper and 20 from school.",
      "The state lowered the pass marks in October 2025. An SSLC student now needs 206 out of 625 in total, which is 33%, and at least 30% in each subject. A 2nd PUC student needs 198 out of 600 in total.",
    ],
    photo: { name: "blackboard", caption: "On the board, in a Bengaluru school" },
  },
  paper: {
    title: "How the SSLC Maths paper is set",
    lead: "This is the SSLC pattern for 2026–27. More than half the marks are in answers of three marks or less.",
    subject: "Mathematics",
    klass: "SSLC, Class 10",
    time: "3 hours 15 minutes",
    marks: "80",
    instructions: ["There are 38 questions in six parts.", "Some of the longer questions give a choice.", "The extra 15 minutes are for reading the paper."],
    sections: [
      { name: "Parts I and II", what: "16 questions of one mark", sum: "16 × 1 = 16", note: "Quick marks. Learn every definition." },
      { name: "Part III", what: "8 questions of two marks", sum: "8 × 2 = 16", note: "Formula, then one line of working." },
      { name: "Part IV", what: "9 questions of three marks", sum: "9 × 3 = 27", note: "The biggest part. Practise it most." },
      { name: "Part V", what: "4 questions of four marks", sum: "4 × 4 = 16", note: "Keep about 8 minutes for each." },
      { name: "Part VI", what: "1 question of five marks", sum: "1 × 5 = 5", note: "Do it after the rest." },
    ],
    after: "KSEAB puts model papers and blueprints on its website every year. Our tutors use those along with past papers.",
    source: { label: "KSEAB website", href: "https://kseab.karnataka.gov.in/english" },
  },
  pairs: [
    ["Questions stay close to the state textbook.", "Solves every textbook exercise with your child, then the board's model papers."],
    ["The first language carries the most marks.", "Gives it its own day in the week, Kannada or English, for letters, essays and grammar."],
    ["1st PUC is a big jump from SSLC.", "Starts Physics, Chemistry and Maths early in 1st PUC, before gaps pile up."],
    ["There is more than one exam in a year.", "Prepares fully for Exam 1, and treats the next one as a safety net."],
  ],
  stages: [
    state("Classes 1 to 5", "3", "Kannada and English reading, tables and daily homework."),
    state("Classes 6 to 8", "6", "Maths and Science basics, with Kannada writing."),
    state("Classes 9 and 10 (SSLC)", "9", "State syllabus, model papers and full revision."),
    state("1st and 2nd PUC", "11", "Subject tutors for PCMB, PCMC and Commerce."),
  ],
  subjects: `Tutors are available for [Maths](${MATHS}), Science, Social Science, Kannada, [English](${ENGLISH}), Hindi and Sanskrit up to SSLC. For PUC we arrange [Physics](${PHYSICS}), [Chemistry](${CHEMISTRY}), [Biology](${BIOLOGY}), Computer Science, Accountancy, Business Studies, Economics and Statistics.`,
  dates: { exams: ["sslc", "puc"], lines: [["Exam 2", "see the KSEAB timetable"]] },
  faqs: [
    { q: "How do I choose the best SSLC or PUC tutor in Bangalore?", a: "Ask if the tutor works from the Karnataka state textbook and knows the KSEAB paper pattern. Tell us if your child needs explanations in Kannada, so we can shortlist a tutor who speaks it. You get up to three profiles and a demo class before you confirm." },
    { q: "What are the pass marks for SSLC and 2nd PUC?", a: "For SSLC, a student needs 206 out of 625 in total, which is 33%, and at least 30% in each subject. For 2nd PUC, a student needs 198 out of 600 in total, with at least 30 marks in each subject. The state announced this in October 2025, when it lowered the pass mark from 35%." },
    { q: "How much is SSLC tuition in Bangalore?", a: `SSLC home tuition starts from ${fee("10", "State Board")} a month, and online classes from ${fee("10", "State Board", true)} a month. 2nd PUC home tuition starts from ${fee("12", "State Board")} a month. The fee depends on the plan, days and hours.` },
    { q: "Can I get a tutor only for Kannada?", a: "Yes. Kannada is taught as a compulsory language in Karnataka schools, so families who move here from other states often ask for a Kannada tutor alone. It is a common request." },
    { q: "Do you have tutors for 2nd PUC Science and Commerce?", a: "Yes. Many tutors on our panel teach 2nd PUC Physics, Chemistry, Maths and Biology, and others teach Accountancy, Business Studies and Economics. If your child is also preparing for KCET, JEE or NEET, mention it in the enquiry." },
  ],
  service: { serviceType: "SSLC and PUC home tuition", audience: "Karnataka State Board students in Classes 1 to 12", board: "State Board" },
};

// ─── Shared by the pages, the prerender and the link cards ───────────────────

export const BOARD_PAGE_LIST = [CBSE, ICSE, KARNATAKA].map((board) => ({
  ...board,
  kind: "board",
  heading: board.h1.join(" "),
  crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: board.name, path: board.path }],
}));
export const BOARD_PAGES = Object.fromEntries(BOARD_PAGE_LIST.map((page) => [page.path, page]));

const missing = BOARD_PATHS.filter((path) => !BOARD_PAGES[path]);
if (missing.length || BOARD_PAGE_LIST.length !== BOARD_PATHS.length) {
  throw new Error(`seo/routes.js and seo/boards.js disagree: ${missing.join(", ") || "a page is missing from BOARD_PATHS"}`);
}
