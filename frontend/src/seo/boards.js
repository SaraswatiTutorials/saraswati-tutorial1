// Content of the Boards menu: one page for each board, and the page that compares them.
// Rendered by pages/boards/ (one layout for each board) and pages/BoardsCompare.jsx, and
// prerendered to static HTML at build time like the other public pages.
//
// Where the exam facts come from (checked on 16 December 2026):
//   CBSE       Class 10 sample papers for 2026-27, cbseacademic.nic.in
//   ICSE       CISCE's 2027 specimen Mathematics paper (T27 511)
//   IGCSE      Cambridge syllabus 0580 for 2025 to 2027
//   Karnataka  SSLC paper pattern 2026-27, and the pass marks announced in October 2025
//   NIOS       evaluation page and examination bye-laws, nios.ac.in
//   IB         published Diploma Programme rules (six subjects, 45 points, 24 to pass)
// Check them again when the next year's sample papers come out (usually July to October).
// Fees come from the fee engine, so they always match the Plans section.
import { feeFrom, rupees } from "./fees.js";
import { BOARDS_HUB_PATH, BOARD_PATHS } from "./routes.js";

export const BOARDS_UPDATED = "2026-12-16";

const fee = (grade, board, online = false) => rupees(feeFrom(grade, board, online));
const stage = (board) => (name, grade, text) => ({ name, text, home: fee(grade, board), online: fee(grade, board, true) });

const HOME_CRUMB = { name: "Home", path: "/" };
const HUB_CRUMB = { name: "Boards", path: BOARDS_HUB_PATH };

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

// ─── IGCSE ───────────────────────────────────────────────────────────────────

const igcse = stage("IGCSE");
const IGCSE = {
  id: "igcse",
  path: "/igcse-tuition-bangalore",
  name: "IGCSE",
  linkLabel: "IGCSE Tuition",
  title: "IGCSE Home Tuition in Bangalore | Cambridge Tutors, Grades 1–12",
  description: `IGCSE tutors in Bangalore for Maths, sciences and English: Core and Extended, past papers, AS & A Level, at home or online. Grade 10 from ${fee("10", "IGCSE")} a month.`,
  h1: ["IGCSE", "home tuition in Bangalore"],
  intro: "IGCSE papers ask students to explain, work without a calculator and use what they know. We find tutors who have taught the Cambridge syllabus, for one-to-one classes at your home or online.",
  photo: { name: "board-igcse" },
  about: {
    title: "What IGCSE is",
    text: [
      "IGCSE is a school-leaving exam for students aged 14 to 16, taken in Grade 10. This page is about the Cambridge version, which many Bangalore schools follow. After it come AS and A Levels, the IB Diploma, or Classes 11 and 12 in an Indian board.",
      "Students choose from more than 70 subjects, in any combination their school offers. Exams come at the end of the course, and depending on the subject they can include written, oral, coursework and practical parts.",
      "Results are grades from A* to G, not a total out of 500. Schools in India can enter students in March as well as in June and November.",
    ],
    photo: { name: "board-igcse-2", caption: "Notes after school" },
  },
  paper: {
    title: "How the IGCSE Maths exam is set",
    lead: "This is Cambridge syllabus 0580 for 2025 to 2027, at Extended level.",
    subject: "Mathematics 0580, Extended",
    klass: "Cambridge IGCSE",
    time: "4 hours, in two papers",
    marks: "200",
    instructions: ["Extended papers give grades A* to E.", "Core papers are shorter and give grades C to G.", "The school enters each student for one level."],
    sections: [
      { name: "Paper 2", what: "2 hours, without a calculator. Structured and unstructured questions.", sum: "100 marks, 50%", note: "Fractions and surds by hand, daily." },
      { name: "Paper 4", what: "2 hours, with a scientific calculator. Structured and unstructured questions.", sum: "100 marks, 50%", note: "Write the working, not only the answer." },
    ],
    after: "Core students take Paper 1 and Paper 3 instead. Each is 1 hour 30 minutes long and carries 80 marks.",
    source: { label: "Cambridge IGCSE Mathematics 0580", href: "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-mathematics-0580/" },
  },
  pairs: [
    ["One Maths paper does not allow a calculator.", "Starts each class with five sums done by hand."],
    ["Core or Extended has to be chosen before the exam.", "Marks one paper of each kind, and tells you plainly which level fits now."],
    ["“State”, “describe” and “explain” need different answers.", "Teaches what each word asks for, then marks with the real mark scheme."],
    ["Science includes practical skills.", "Goes through past practical questions: tables, graphs, errors and fair tests."],
  ],
  stages: [
    igcse("Grades 1 to 5", "3", "Cambridge Primary English, Maths and Science."),
    igcse("Grades 6 to 8", "6", "Lower Secondary, and the bridge to IGCSE topics."),
    igcse("Grades 9 and 10", "9", "IGCSE Core or Extended, subject by subject, with past papers."),
    igcse("Grades 11 and 12", "11", "AS and A Level subjects, taught by a subject tutor."),
  ],
  subjects: `Tutors are available for [Maths](${MATHS}) (Core, Extended and Additional), [Physics](${PHYSICS}), [Chemistry](${CHEMISTRY}), [Biology](${BIOLOGY}), [English](${ENGLISH}), Economics, Business Studies, Computer Science, French and Hindi. Send us the syllabus code from the school, such as 0580 or 0625, and we look for a tutor who has taught it.`,
  dates: { exams: [], lines: [["March series", "for schools in India"], ["June series", "May and June"], ["November series", "October and November"]] },
  faqs: [
    { q: "How do I choose the best IGCSE tutor in Bangalore?", a: "Ask for the syllabus code the tutor has taught, and whether they mark with Cambridge mark schemes. In the demo class, let your child attempt one past-paper question and watch how the tutor corrects it. We send up to three profiles of tutors who teach the syllabus your school follows." },
    { q: "How much does IGCSE tuition cost in Bangalore?", a: `IGCSE home tuition starts from ${fee("10", "IGCSE")} a month for Grade 10, and online classes from ${fee("10", "IGCSE", true)} a month. AS and A Level starts from ${fee("11", "IGCSE")} a month at home. For the same plan, IGCSE costs about 25% more than CBSE or ICSE.` },
    { q: "Should my child take Core or Extended Maths?", a: "Extended gives grades A* to E, and Core gives grades C to G. Students who plan to take Maths, Physics or Economics later usually need Extended. A tutor can mark one paper of each kind and tell you which level fits at present." },
    { q: "Can my child move to CBSE or ISC after IGCSE?", a: "Yes, many students join Class 11 in an Indian board after IGCSE. The March exam series is meant for this, because results come in time for admission. Expect some catching up in Maths and Science, as chapters are in a different order." },
    { q: "Do you have online IGCSE tutors?", a: "Yes. Online classes are one-to-one, and they are often the easier way to get a tutor for a less common subject or for A Level. They cost about 30% less than home tuition." },
  ],
  service: { serviceType: "IGCSE home tuition", audience: "IGCSE, AS and A Level students", board: "IGCSE" },
};

// ─── IB ──────────────────────────────────────────────────────────────────────

const ibStage = stage("IB");
const IB = {
  id: "ib",
  path: "/ib-tuition-bangalore",
  name: "IB",
  linkLabel: "IB Tuition",
  title: "IB Home Tuition in Bangalore | IB Diploma, MYP & PYP Tutors",
  description: `IB tutors in Bangalore for the Diploma (HL and SL), MYP and PYP: Maths AA and AI, sciences, Economics and English. Diploma from ${fee("11", "IB")} a month.`,
  h1: ["IB", "home tuition in Bangalore"],
  intro: "The IB asks for six subjects, long essays and deep answers at the same time. We find tutors who have taught your child's exact course, such as Maths AA HL or Physics SL, at home or online.",
  photo: { name: "board-ib" },
  about: {
    title: "What the IB is",
    text: [
      "The International Baccalaureate has three school programmes. The Primary Years Programme is for ages 3 to 12, the Middle Years Programme for ages 11 to 16, and the Diploma Programme for the last two years of school.",
      "Diploma students take six subjects, three or four of them at Higher Level and the rest at Standard Level. They also write an Extended Essay of up to 4,000 words, study Theory of Knowledge, and complete Creativity, Activity and Service.",
      "Each subject is marked from 1 to 7. The essay and Theory of Knowledge can add three points, so the highest score is 45. A student needs at least 24 points, along with some other conditions, to get the diploma.",
    ],
    photo: { name: "board-ib-2", caption: "Getting the draft done early" },
  },
  paper: {
    title: "How IB Maths is marked",
    lead: "This is Mathematics: Analysis and Approaches at Standard Level, a common Diploma choice.",
    subject: "Mathematics AA, Standard Level",
    klass: "IB Diploma",
    time: "3 hours, in two papers",
    marks: "1 to 7",
    instructions: ["Both papers have short questions and long questions.", "Higher Level students also write a third paper.", "The exploration is written during the course, not in the exam hall."],
    sections: [
      { name: "Paper 1", what: "90 minutes, without a calculator", sum: "40%", note: "Trigonometry and calculus by hand." },
      { name: "Paper 2", what: "90 minutes, with a graphic calculator", sum: "40%", note: "Learn the calculator early." },
      { name: "Exploration", what: "A written project on a topic the student chooses", sum: "20%", note: "Pick the topic before the exam rush." },
    ],
    after: "Mathematics: Applications and Interpretation is the other course. It uses a calculator throughout and leans more on statistics and modelling.",
    source: { label: "IB website", href: "https://www.ibo.org/programmes/diploma-programme/" },
  },
  pairs: [
    ["Six subjects run together for two years.", "Gives Higher Level subjects the longer classes, and protects one free evening."],
    ["Essays and internal assessments have fixed deadlines.", "Makes a calendar with draft dates. The tutor guides, and the writing stays your child's own."],
    ["Questions ask “why”, not only “how much”.", "Asks your child to explain the idea aloud before solving."],
    ["Maths has one paper with a calculator and one without.", "Practises both ways from the first month."],
  ],
  stages: [
    ibStage("PYP, Grades 1 to 5", "3", "Reading, number sense and help with the unit of inquiry."),
    ibStage("MYP 1 to 3, Grades 6 to 8", "6", "Subject basics, and writing that answers the criteria."),
    ibStage("MYP 4 and 5, Grades 9 and 10", "9", "Extended Maths, the sciences and the personal project."),
    ibStage("Diploma, Grades 11 and 12", "11", "One tutor for each HL or SL subject, with past papers."),
  ],
  subjects: `Tutors are available for [Maths](${MATHS}) (AA and AI, SL and HL), [Physics](${PHYSICS}), [Chemistry](${CHEMISTRY}), [Biology](${BIOLOGY}), Economics, Business Management, Computer Science, [English](${ENGLISH}), French, German and Hindi. Please tell us the level as well as the subject, because HL and SL are taught differently.`,
  dates: { exams: [], lines: [["May session", "used by most schools"], ["November session", "ask your school"]] },
  faqs: [
    { q: "How do I choose the best IB tutor in Bangalore?", a: "Ask which IB courses and levels the tutor has taught, and for how long. IB Maths AA HL and CBSE Class 12 Maths are different subjects, so general Class 12 experience is not enough. Use the demo class to see if the tutor asks “why” and knows the mark scheme." },
    { q: "How much does IB tuition cost in Bangalore?", a: `IB home tuition starts from ${fee("11", "IB")} a month for Grade 11 and ${fee("12", "IB")} for Grade 12. MYP Grade 10 starts from ${fee("10", "IB")}. Online classes cost about 30% less. For the same plan, IB costs about 40% more than CBSE or ICSE.` },
    { q: "Can a tutor write my child's IA or Extended Essay?", a: "No. A tutor can explain the criteria, discuss the topic and point out what is weak in a draft. The work has to be the student's own, and the IB takes this seriously." },
    { q: "What is the difference between HL and SL?", a: "Higher Level covers more content and has about 240 teaching hours, against about 150 for Standard Level. Universities often ask for certain subjects at HL, so check the course your child wants before choosing." },
    { q: "Do you have tutors for MYP and PYP?", a: `Yes. MYP students usually ask for Maths, Science and English. PYP home tuition starts from ${fee("3", "IB")} a month.` },
  ],
  service: { serviceType: "IB home tuition", audience: "IB Diploma, MYP and PYP students", board: "IB" },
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

// ─── NIOS ────────────────────────────────────────────────────────────────────

const nios = stage("NIOS");
const NIOS = {
  id: "nios",
  path: "/nios-tuition-bangalore",
  name: "NIOS",
  linkLabel: "NIOS Tuition",
  title: "NIOS Home Tuition in Bangalore | Class 10 & 12 Open Schooling",
  description: `NIOS tutors in Bangalore for Class 10 and 12: subject choice, assignments and exam practice at your child's pace, at home or online. From ${fee("10", "NIOS")} a month.`,
  h1: ["NIOS", "home tuition in Bangalore"],
  intro: "NIOS is for students who need a timetable of their own: sport, music, health, a job, or a fresh start after a hard year. Our tutor becomes the regular class they do not have, at home or online.",
  photo: { name: "board-nios" },
  about: {
    title: "What NIOS is",
    text: [
      "The National Institute of Open Schooling is a national board for Class 10 (Secondary) and Class 12 (Senior Secondary), like CBSE and CISCE. Students study from home with NIOS books and write the same kind of public exam.",
      "To get the certificate, a student passes five subjects, with at least one and not more than two languages. The pass mark is 33%. In Class 12, subjects with practicals need 33% in theory and in the practical separately.",
      "A student who passed some subjects in another board can bring the marks of up to two of them to NIOS, and write only the rest.",
    ],
    photo: { name: "board-nios-2", caption: "School is wherever you sit down" },
  },
  chances: {
    title: "Nine chances in five years",
    source: { label: "NIOS rules for evaluation", href: "https://nios.ac.in/departmentsunits/evaluation.aspx" },
  },
  pairs: [
    ["Nobody takes attendance.", "Fixes three or five class days a week, and keeps a log you can see in the Parents Portal."],
    ["Tutor Marked Assignments have last dates.", "Puts the dates on the calendar and checks each answer before it goes in."],
    ["You choose the subjects and the exam session.", "Suggests two or three subjects for the first exam, not all five."],
    ["The books are written for self-study.", "Teaches the hard lessons, and leaves the easy ones for your child to read alone."],
  ],
  stages: [
    nios("Secondary (Class 10)", "10", "Five subjects, taken together or in parts."),
    nios("Senior Secondary (Class 12)", "12", "Science, Commerce or Arts subjects, with practicals."),
  ],
  subjects: `Tutors are available for [Maths](${MATHS}), Science and Technology, Social Science, [English](${ENGLISH}), Hindi, Kannada, Economics, Business Studies and Accountancy. For Class 12 we also arrange [Physics](${PHYSICS}), [Chemistry](${CHEMISTRY}) and [Biology](${BIOLOGY}).`,
  dates: { exams: [], lines: [["First public exam", "April and May"], ["Second public exam", "October and November"], ["On Demand exam", "when the student is ready"]] },
  faqs: [
    { q: "How do I choose the best NIOS tutor in Bangalore?", a: "Pick a tutor who is patient and organised, because NIOS students have no daily school. Ask how they will split the five subjects over the year and who will track the assignments. We send up to three profiles and arrange a demo class first." },
    { q: "Is a NIOS certificate accepted by colleges?", a: "NIOS is a national board, and its Class 10 and Class 12 certificates are used for further study across India. Some courses have their own subject rules, so check the college or entrance exam your child has in mind before choosing subjects." },
    { q: "Can my child join NIOS after failing Class 10 or 12 in another board?", a: "Yes, this is a common reason to join. Up to two subjects passed in the old board can be transferred, so the student needs to pass only the remaining three from NIOS." },
    { q: "How much does NIOS tuition cost?", a: `NIOS home tuition starts from ${fee("10", "NIOS")} a month for Class 10 and ${fee("12", "NIOS")} for Class 12. Online classes start from ${fee("10", "NIOS", true)} a month. This is our tuition fee. NIOS charges its own admission and exam fees.` },
    { q: "Is NIOS good for a child who plays sport or performs?", a: "It can be. Classes can be planned around training and travel, and exams can be spread out. It does need discipline at home, which is where a regular tutor helps." },
  ],
  service: { serviceType: "NIOS home tuition", audience: "NIOS Secondary and Senior Secondary students", board: "NIOS" },
};

// ─── The page that compares the boards ───────────────────────────────────────

const ALL = [CBSE, ICSE, IGCSE, IB, KARNATAKA, NIOS];

export const BOARDS_HUB = {
  path: BOARDS_HUB_PATH,
  kind: "hub",
  linkLabel: "Boards compared",
  title: "CBSE vs ICSE vs IGCSE vs IB vs State Board | Boards in Bangalore",
  description: "CBSE, ICSE, IGCSE, IB, Karnataka State Board and NIOS side by side: exams, pass marks, the Class 10 Maths paper, tuition fees, and how to choose.",
  h1: "School boards in Bangalore, compared",
  intro: "CBSE, ICSE, IGCSE, IB, Karnataka State Board and NIOS, side by side. See how each one tests your child, what tuition costs, and which one suits your family.",
};

// Notes pinned to the notice board
export const NOTICES = [
  { id: "cbse", line: "The national board, with NCERT books. Easy to carry on when you change cities." },
  { id: "icse", line: "Three science papers, two English papers and long answers." },
  { id: "igcse", line: "Cambridge exams in Grade 10, with past papers from around the world." },
  { id: "ib", line: "Six subjects, essays and projects. Scored out of 45." },
  { id: "karnataka", line: "SSLC and PUC, with state textbooks and strong Kannada." },
  { id: "nios", line: "Open schooling. Nine chances, at your own pace." },
].map((note) => ({ ...note, board: ALL.find((item) => item.id === note.id) }));

const columns = (values) => Object.fromEntries(ALL.map((board, index) => [board.id, values[index]]));
export const COMPARE_ROWS = [
  { label: "Who runs it", values: columns(["Central Board of Secondary Education", "CISCE", "Cambridge, UK", "International Baccalaureate", "KSEAB, Government of Karnataka", "National Institute of Open Schooling"]) },
  { label: "Board exams", values: columns(["Class 10 and 12", "ICSE in 10, ISC in 12", "IGCSE in 10, A Level in 12", "Diploma in 12", "SSLC in 10, 2nd PUC in 12", "Class 10 and 12"]) },
  { label: "Class 10 marks", values: columns(["80 paper, 20 school", "80 paper, 20 school", "Grades A* to G", "MYP grades 1 to 7", "625 in total", "33% to pass each subject"]) },
  { label: "Pass mark", values: columns(["33%", "33%, and 35% in ISC", "Grades, no single pass mark", "24 of 45 for the Diploma", "33% total, 30% each subject", "33%, in five subjects"]) },
  { label: "Main exam months", values: columns(["February to April", "February to April", "March, June, November", "May, November", "February to April", "April–May, October–November"]) },
  { label: "Suits a child who", values: columns(["may change cities, or wants one clear textbook", "likes reading and writing", "wants an international course with subject choice", "works steadily and may study abroad", "is settled in Karnataka", "needs a flexible timetable"]) },
  { label: "Class 10 home tuition", fee: true, values: columns(["CBSE", "ICSE", "IGCSE", "IB", "State Board", "NIOS"].map((board) => `from ${fee("10", board)}`)) },
  { label: "Class 10 online", fee: true, values: columns(["CBSE", "ICSE", "IGCSE", "IB", "State Board", "NIOS"].map((board) => `from ${fee("10", board, true)}`)) },
];

export const MATHS_PAPERS = [
  { board: "CBSE Standard", time: "3 hours", marks: "80", choice: "Inside some questions", calculator: "No" },
  { board: "ICSE", time: "3 hours", marks: "80", choice: "Any 4 of 7 long questions", calculator: "No" },
  { board: "SSLC", time: "3 hours 15 minutes", marks: "80", choice: "Inside some questions", calculator: "No" },
  { board: "IGCSE Extended", time: "2 + 2 hours", marks: "200", choice: "None", calculator: "In one of two papers" },
];

export const CHOOSING = [
  { if: "Your job moves you from city to city", then: "CBSE. The books are the same everywhere in India.", to: CBSE.path },
  { if: "Your child loves stories, writing and language", then: "ICSE. English counts for two papers.", to: ICSE.path },
  { if: "You may move abroad, or your child wants to pick subjects", then: "IGCSE, then A Levels or the IB Diploma.", to: IGCSE.path },
  { if: "Your child works steadily and may apply to foreign universities", then: "IB. It rewards regular work over two years.", to: IB.path },
  { if: "You are settled in Karnataka and Kannada is strong at home", then: "State Board, with SSLC and then PUC.", to: KARNATAKA.path },
  { if: "Sport, health or a hard year makes daily school difficult", then: "NIOS. Exams can be spread over time.", to: NIOS.path },
];

export const SWITCHING = [
  { title: "Change early", text: "Class 5 or Class 8 is a good time. CBSE and CISCE register students in Class 9 and Class 11, so changing in Class 10 or 12 is very difficult." },
  { title: "Compare the Maths books first", text: "Maths shows the gap most clearly. Make a list of chapters the new board has already taught, and finish those in the holidays." },
  { title: "Plan for Kannada", text: "A child who comes to Karnataka from another state usually starts Kannada as a new language. Two or three months of reading and writing helps a lot." },
  { title: "Give it one term", text: "First marks after a change are often lower. Look at the second term before you worry." },
];

export const COMPARE_FAQS = [
  { q: "Which board is best in Bangalore?", a: "No board is best for every child. CBSE suits families who may move. ICSE suits children who enjoy reading and writing. IGCSE and IB suit families planning for study abroad. The Karnataka State Board suits families settled here, and NIOS suits students who need a flexible timetable. The school, the teachers and your child's comfort matter more than the name of the board." },
  { q: "Which board is easiest for Class 10?", a: "There is no easy one, but they are hard in different ways. SSLC and CBSE stay close to one textbook. ICSE has more papers and longer answers. IGCSE gives marks for explaining, and has one Maths paper without a calculator." },
  { q: "Does tuition cost more for some boards?", a: `CBSE, ICSE, Karnataka State Board and NIOS tuition cost the same for the same class and plan. Class 10 starts from ${fee("10", "CBSE")} a month at home. IGCSE starts from ${fee("10", "IGCSE")} and IB from ${fee("10", "IB")}.` },
  { q: "Can one tutor teach two children from different boards?", a: "Sometimes, if the classes are close and the subject is the same, such as Maths in Classes 6 and 7. Tell us both boards in the enquiry and we will look for a tutor who knows both." },
  { q: "Can a tutor help my child change from one board to another?", a: "Yes. Share the old and new board and the class. The tutor compares the two syllabuses, finds the missing chapters and covers them first." },
];

// ─── Shared by the pages, the prerender and the link cards ───────────────────

export const BOARD_PAGE_LIST = ALL.map((board) => ({
  ...board,
  kind: "board",
  heading: board.h1.join(" "),
  crumbs: [HOME_CRUMB, HUB_CRUMB, { name: board.name, path: board.path }],
}));
export const BOARD_PAGES = Object.fromEntries(BOARD_PAGE_LIST.map((page) => [page.path, page]));
export const HUB_CRUMBS = [HOME_CRUMB, HUB_CRUMB];

const missing = BOARD_PATHS.filter((path) => !BOARD_PAGES[path]);
if (missing.length || BOARD_PAGE_LIST.length !== BOARD_PATHS.length) {
  throw new Error(`seo/routes.js and seo/boards.js disagree: ${missing.join(", ") || "a page is missing from BOARD_PATHS"}`);
}
