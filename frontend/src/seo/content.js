// Content of the subject, class, online, area and hub pages (the board pages are in
// ./boards.js, the About Us pages in ./about.js).
// Rendered by pages/SeoPage.jsx, prerendered to static HTML at build time
// (scripts/prerender.mjs) and summarised in /llms.txt and /sitemap.xml.
//
// Every fact here comes from the product (enquiry form options, plans, fee engine)
// or from the enquiries and tutor profiles received so far. Keep it that way:
// no invented numbers, schools, reviews or promises. In paragraphs, [text](/path)
// becomes a link.
import { feeFrom, rupees } from "./fees.js";
import { BOARD_PAGES, BOARDS_HUB } from "./boards.js";
import { ABOUT_PAGES } from "./about.js";
import { BOARD_PATHS, BOARDS_HUB_PATH, SEO_PATHS } from "./routes.js";

export const CONTENT_UPDATED = "2027-01-02";

const from = (classGrade, curriculum = "CBSE", online = false) => rupees(feeFrom(classGrade, curriculum, online));

// Starting monthly fees (home tuition, CBSE / ICSE / State Board) from the fee engine
export const FEES = {
  primary: from("3"),
  class6: from("6"),
  class10: from("10"),
  class11: from("11"),
  class12: from("12"),
  degree: from("Degree Courses"),
  class10Online: from("10", "CBSE", true),
  class12Online: from("12", "CBSE", true),
  class10IB: from("10", "IB"),
  class10IGCSE: from("10", "IGCSE"),
};

// Fee tables: the lowest monthly fee in each group of classes
const CLASS_GROUPS = [
  ["Classes 1 to 5", ["1", "2", "3", "4", "5"]],
  ["Classes 6 to 8", ["6", "7", "8"]],
  ["Classes 9 and 10", ["9", "10"]],
  ["Classes 11 and 12", ["11", "12"]],
];
const lowest = (grades, curriculum, online) => rupees(Math.min(...grades.map((grade) => feeFrom(grade, curriculum, online))));
const fromFee = (...group) => `from\u00a0${lowest(...group)}`;
const FEE_NOTE = "These are the lowest monthly fees for one student. Your own fee depends on the plan, 3 or 5 days a week, and 1, 1.5 or 2 hours a class. The [Plans section](/#plans) shows the exact figure.";

const HOME_CRUMB = { name: "Home", path: "/" };
const SERVICES_CRUMB = { name: "Tuition Services", path: "/tuition-services" };
const AREAS_CRUMB = { name: "Areas We Serve", path: "/areas-we-serve" };

// Shared building blocks -------------------------------------------------------

const HOW_IT_WORKS = {
  heading: "How Saraswati Tutorials arranges a tutor",
  list: [
    "Share the requirement: class, board, subjects, your locality and the days and times that suit you, on the [parent enquiry form](/parent-enquiry), by phone or on WhatsApp. You can also ask for a tutor who speaks a particular language, a teaching style, or a male or female tutor.",
    "We shortlist tutors who teach that subject and board and can reach your home (or teach online), and send you up to three tutor profiles to compare.",
    "Your child has a demo class with the tutor you pick before regular classes are confirmed.",
    "Classes start on the agreed schedule. Each class is recorded as done or missed, with the topics covered, in the Parents Portal.",
  ],
};

const PLANS_SECTION = {
  heading: "Plans and tutor experience",
  paragraphs: [
    "Fees depend on the class, the board, the number of days a week (3 or 5) and the length of each class (1, 1.5 or 2 hours), and on the plan you choose. Every plan quotes a monthly fee for one student, and you can see the exact figure for your child's class in the [Plans section](/#plans) before you enquire.",
  ],
  list: [
    "Foundation Plan (Class 6 and above): tutors with 0 to 2 years of experience, background-verified, with homework support. A replacement tutor within 2 weeks if needed.",
    "Advance Growth Plan: tutors with 2 to 5 years of experience, verified with a government ID and education certificates, a tutor within 5 to 8 km, monthly tests or assignments, and a replacement within 2 to 4 days.",
    "Elite Mentor Plan: senior tutors with 5 to 12 years of experience, the nearest available tutor, bi-weekly tests, WhatsApp doubt support with the same tutor, and a replacement within 24 to 48 hours.",
  ],
};

const glanceFees = (homeFee, onlineFee) => [
  { label: "Home tuition from", value: `${homeFee} a month` },
  ...(onlineFee ? [{ label: "Online tuition from", value: `${onlineFee} a month` }] : []),
];

const SCHEDULE_FACT = { label: "Schedule", value: "3 or 5 days a week, 1 to 2 hours a class" };
const MODE_FACT = { label: "Mode", value: "One-to-one, at home or online" };

const ALL_SUBJECTS = [
  "/maths-home-tuition-bangalore",
  "/physics-home-tuition-bangalore",
  "/chemistry-home-tuition-bangalore",
  "/biology-home-tuition-bangalore",
  "/english-tuition-bangalore",
  "/science-tuition-bangalore",
  "/social-science-tuition-bangalore",
  "/hindi-tuition-bangalore",
  "/kannada-tuition-bangalore",
  "/accounts-tuition-bangalore",
  "/economics-tuition-bangalore",
  "/business-studies-tuition-bangalore",
];

// Subject pages ------------------------------------------------------------------

const subjectPages = [
  {
    path: "/maths-home-tuition-bangalore",
    kind: "subject",
    linkLabel: "Maths Home Tuition",
    title: "Maths Home Tuition in Bangalore | Saraswati Tutorials",
    description: `Maths home tuition in Bangalore for Classes 1–12 and degree courses: CBSE, ICSE, IGCSE, IB and State Board tutors, at home or online. From ${FEES.primary} a month.`,
    eyebrow: "Subject tuition",
    h1: "Maths Home Tuition in Bangalore",
    intro: [
      "Mathematics is the subject Bangalore parents ask us about most: it appears on almost every enquiry we receive, from Class 1 arithmetic to Class 12 calculus. Saraswati Tutorials matches your child with a maths tutor who teaches their exact class and board, for one-to-one classes at your home or online.",
    ],
    glance: [
      { label: "Classes", value: "1 to 12 and degree courses" },
      { label: "Boards", value: "CBSE, ICSE / ISC, IGCSE, IB, State Board, NIOS" },
      ...glanceFees(FEES.primary),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "What a maths tutor covers, class by class",
        list: [
          "Classes 1 to 5: number sense and place value, the four operations, fractions and decimals, measurement, basic shapes and word problems.",
          "Classes 6 to 8: integers, fractions, ratio and proportion, algebraic expressions, simple equations, mensuration, data handling and the basics of geometry.",
          "Classes 9 and 10: number systems, polynomials, linear and quadratic equations, arithmetic progressions, coordinate geometry, triangles and circles, trigonometry, surface areas and volumes, statistics and probability. These chapters make up most of the CBSE, ICSE and SSLC board papers ([Class 10 tuition](/class-10-tuition-bangalore)).",
          "Classes 11 and 12: sets and functions, trigonometric functions, sequences and series, limits and derivatives, integrals, differential equations, vectors and 3D geometry, matrices and determinants, and probability ([Class 12 tuition](/class-12-tuition-bangalore)).",
          "Degree courses: business mathematics, statistics and engineering mathematics, depending on tutor availability.",
        ],
      },
      {
        heading: "Where students usually lose marks in maths",
        paragraphs: [
          "Most lost marks are not about hard questions. They come from a handful of habits that a one-to-one tutor can see, and fix, in a way a teacher with a full classroom rarely has the time to.",
        ],
        list: [
          "Sign errors: a minus sign dropped while opening brackets, or a term moved across the equals sign without changing its sign, turns a right method into a wrong answer. The fix: one step per line, and a habit of checking signs before moving on.",
          "Skipped steps: board marking schemes give marks for steps, so an answer written straight down can lose marks even when it is right, and gets none when it is wrong. The fix: practise writing full solutions the way the marking scheme expects.",
          "Gaps from earlier classes: trouble with Class 10 algebra or trigonometry often goes back to fractions, negative numbers or simple equations from Classes 6 to 8. The fix: find the gap first, and close it before pushing ahead.",
          "Running out of time: a student who knows every chapter can still leave questions blank. The fix: timed papers well before the exam, and a plan for which sections to attempt first.",
          "Not reading the question: answering in the wrong unit, or stopping one step short of what was asked. The fix: underline what the question wants, and check the final line against it.",
          "Formulas learned without meaning: a formula remembered by rote is easy to mix up under pressure. The fix: learn where each formula comes from, so it can be rebuilt if it is forgotten.",
        ],
      },
      {
        heading: "How maths classes are taught",
        paragraphs: [
          "The tutor starts by finding where your child is losing marks: a weak concept from an earlier class, careless working, or not enough practice. Each class then follows the school's chapter order: the concept is explained, worked through with examples, and practised until your child can solve problems without help.",
          "For board classes, practice moves to previous years' papers and sample papers, under time limits, well before the exams. On the Advance and Elite plans the tutor also sets regular tests, and the results are shared with you.",
        ],
      },
      {
        heading: "Class 10 maths: a choice that shapes Class 11",
        paragraphs: [
          "In CBSE Class 10, students take either Mathematics Standard or Mathematics Basic. Only Standard leads on to Mathematics in Class 11, which is needed for engineering and most science courses; Basic allows Applied Mathematics instead. If your child is unsure, a tutor can help them build the confidence to take Standard, and prepare for the board paper either way ([Class 10 tuition](/class-10-tuition-bangalore)). If your child is also preparing for JEE, mention it in the enquiry so we can look for a tutor with entrance-exam experience.",
        ],
      },
      {
        heading: "Maths for every board",
        list: [
          "[CBSE](/cbse-tuition-bangalore): the NCERT textbooks and exemplar problems, with the case-based and competency-based questions used in board papers.",
          "[ICSE and ISC](/icse-tuition-bangalore): the more detailed CISCE syllabus, with its longer problems.",
          "IGCSE: Core and Extended Mathematics, and Additional Mathematics.",
          "IB: MYP mathematics, and Diploma Programme Analysis and Approaches or Applications and Interpretation, at SL or HL.",
          "Karnataka State Board: SSLC and PUC mathematics.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Can I book a maths tutor only for Class 10 board exam preparation?",
        a: `Yes. Many parents book a maths tutor for Class 10 alone. The tutor finishes the syllabus, then moves to previous years' papers and sample papers under time limits. Class 10 home tuition starts from ${FEES.class10} a month (CBSE, ICSE or State Board).`,
      },
      {
        q: "My child is weak in maths. Where does the tutor start?",
        a: "With the gaps, not the current chapter. Weak maths usually goes back to an earlier class, often fractions, negative numbers or basic algebra. The tutor finds those first, closes them, and then follows the school's chapter order, so new chapters have something solid to stand on.",
      },
      {
        q: "Should my child take Mathematics Standard or Basic in CBSE Class 10?",
        a: "Standard, if there is any chance your child will want Mathematics in Class 11, for example for engineering or most science courses. Basic leads only to Applied Mathematics. A tutor can tell you honestly where your child stands, and help them prepare for whichever paper they take.",
      },
      {
        q: "Do you have maths tutors for IB and IGCSE in Bangalore?",
        a: "Yes. Some tutors on our panel teach IB (MYP and Diploma) and IGCSE maths. Tell us the exact course, for example IB Analysis and Approaches HL or IGCSE Extended, and we shortlist tutors who have taught it. IB and IGCSE fees are higher than CBSE and ICSE fees.",
      },
      {
        q: "How many maths classes a week does my child need?",
        a: "Most families who enquire choose 3 days a week, and 1.5 hours is the most common class length. Five days a week suits board exam years, or a student who needs to catch up on earlier chapters.",
      },
      {
        q: "Is online maths tuition available?",
        a: "Yes. Online maths classes are one-to-one with a tutor from the same panel, chosen the same way as a home tutor, and cost about 30% less than home tuition for the same plan and schedule.",
      },
    ],
    related: ["/physics-home-tuition-bangalore", "/class-10-tuition-bangalore", "/cbse-tuition-bangalore", "/online-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Maths Home Tuition", path: "/maths-home-tuition-bangalore" }],
    service: { serviceType: "Maths home tuition", audience: "Students in Classes 1 to 12 and degree courses", feeClass: "3" },
  },
  {
    path: "/physics-home-tuition-bangalore",
    kind: "subject",
    linkLabel: "Physics Home Tuition",
    title: "Physics Home Tuition in Bangalore | Class 9–12 Tutors",
    description: `Physics home tutors in Bangalore for Classes 9–12: CBSE, ICSE / ISC, IGCSE, IB and PUC. One-to-one at home or online, from ${FEES.class10} a month.`,
    eyebrow: "Subject tuition",
    h1: "Physics Home Tuition in Bangalore",
    intro: [
      "Physics needs two things at once: a clear picture of the concept, and the confidence to turn it into a numerical answer. That is why it is often the science subject students find hardest to score in. Our physics tutors teach one-to-one at your home or online, from Class 9 to Class 12, and for degree courses depending on availability.",
      "In CBSE, physics is part of Science up to Class 10. In ICSE, Physics is a separate paper from Class 9. Either way, the tutor works from your child's own syllabus and textbook.",
    ],
    glance: [
      { label: "Classes", value: "9 to 12 (and Science for Classes 6 to 8)" },
      { label: "Boards", value: "CBSE, ICSE / ISC, IGCSE, IB, Karnataka PUC" },
      ...glanceFees(FEES.class10, FEES.class10Online),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "Topics our physics tutors cover",
        list: [
          "Classes 9 and 10: motion, force and the laws of motion, gravitation, work, energy and power, sound, light (reflection and refraction), electricity and the magnetic effects of current. ICSE also covers machines, calorimetry and radioactivity.",
          "Class 11: units and measurement, kinematics, laws of motion, work and energy, rotational motion, gravitation, properties of matter, thermodynamics, and oscillations and waves.",
          "Class 12: electrostatics, current electricity, magnetism, electromagnetic induction and alternating current, optics, the dual nature of radiation, atoms and nuclei, and semiconductor electronics.",
        ],
      },
      {
        heading: "How physics classes are taught",
        paragraphs: [
          "Each topic starts with the idea, explained with everyday examples and diagrams. Then come the derivations your board expects, and then numericals, solved step by step until your child can set them up alone. Formula sheets and short revision notes are built up as the chapters go along.",
          "For CBSE students, practice includes the case-based and assertion–reason questions used in board papers. For ICSE and ISC, it includes the longer structured questions. Tutors can also go through the theory behind your child's practical experiments.",
        ],
      },
      {
        heading: "Physics for Class 10, Class 12 and entrance-exam aspirants",
        paragraphs: [
          "Class 10 and Class 12 students usually take physics tuition 3 or 5 days a week. In the board year, the last months go on revision and timed papers ([Class 10](/class-10-tuition-bangalore), [Class 12](/class-12-tuition-bangalore)). Our classes are built around the school syllabus and board exams. If your child is also preparing for JEE or NEET, mention it in the enquiry so we can look for a tutor with entrance-exam experience.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Do you have physics tutors for Class 11 and 12 in Bangalore?",
        a: `Yes, for CBSE, ISC, Karnataka PUC, IB and Cambridge. Class 12 home tuition starts from ${FEES.class12} a month, and online classes from ${FEES.class12Online} a month.`,
      },
      {
        q: "Can the same tutor teach Physics, Chemistry and Maths?",
        a: "Some tutors on our panel teach more than one science subject. If you want one tutor for PCM, say so in the enquiry and we shortlist tutors who teach all three. For Classes 11 and 12, many families prefer a separate tutor for each subject.",
      },
      {
        q: "Do physics tutors help with JEE or NEET?",
        a: "Our classes follow the school syllabus and board exams, which are the base for entrance exams. If your child is also preparing for JEE or NEET, mention it when you enquire so we can look for a tutor with that experience.",
      },
    ],
    related: ["/chemistry-home-tuition-bangalore", "/maths-home-tuition-bangalore", "/class-12-tuition-bangalore", "/icse-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Physics Home Tuition", path: "/physics-home-tuition-bangalore" }],
    service: { serviceType: "Physics home tuition", audience: "Students in Classes 9 to 12", feeClass: "10" },
  },
  {
    path: "/chemistry-home-tuition-bangalore",
    kind: "subject",
    linkLabel: "Chemistry Home Tuition",
    title: "Chemistry Home Tuition in Bangalore | Saraswati Tutorials",
    description: `Chemistry home tutors in Bangalore for Classes 9–12: organic, physical and inorganic, for CBSE, ICSE / ISC, IGCSE, IB and PUC. From ${FEES.class10} a month.`,
    eyebrow: "Subject tuition",
    h1: "Chemistry Home Tuition in Bangalore",
    intro: [
      "Chemistry mixes content to remember (reactions, periodic trends, named reactions) with numericals (the mole concept, solutions, electrochemistry). Students who struggle usually have a problem with one side or the other. A one-to-one chemistry tutor works out which it is, and builds the missing side through explanation and regular practice.",
      "In CBSE, chemistry is part of Science up to Class 10. In ICSE, Chemistry is a separate paper from Class 9. Either way, the tutor works from your child's own syllabus and textbook, at your home or online.",
    ],
    glance: [
      { label: "Classes", value: "9 to 12 (and Science for Classes 6 to 8)" },
      { label: "Boards", value: "CBSE, ICSE / ISC, IGCSE, IB, Karnataka PUC" },
      ...glanceFees(FEES.class10, FEES.class10Online),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "Topics our chemistry tutors cover",
        list: [
          "Classes 9 and 10: matter, atoms and molecules, the structure of the atom, chemical reactions and equations, acids, bases and salts, metals and non-metals, and carbon and its compounds. ICSE also covers periodic properties, chemical bonding, the mole concept and stoichiometry, electrolysis, metallurgy, analytical chemistry, and the study of compounds such as ammonia, nitric acid and sulphuric acid.",
          "Class 11: basic concepts and the mole, atomic structure, periodicity, chemical bonding, thermodynamics, equilibrium, redox reactions, and the basic principles of organic chemistry and hydrocarbons.",
          "Class 12: solutions, electrochemistry, chemical kinetics, d- and f-block elements, coordination compounds, haloalkanes and haloarenes, alcohols, phenols and ethers, aldehydes, ketones and carboxylic acids, amines, and biomolecules.",
        ],
      },
      {
        heading: "The three branches of chemistry",
        paragraphs: [
          "From Class 11, chemistry splits into three parts that need three different kinds of study. Most students are strong in one and weak in another, and that is usually where the marks go.",
        ],
        list: [
          "Physical chemistry: the maths side of chemistry. The mole concept, solutions, equilibrium, thermodynamics, electrochemistry and kinetics, where most of the numericals come from. It rewards regular practice, the same way maths does.",
          "Inorganic chemistry: the elements and their compounds, arranged by the periodic table. Trends in size, reactivity and bonding explain most of the facts, so a student who understands the trends has far less to memorise.",
          "Organic chemistry: the chemistry of carbon compounds, from fuels and plastics to medicines. It runs on a small set of reaction mechanisms; once those make sense, hundreds of reactions start to follow a pattern.",
        ],
      },
      {
        heading: "How chemistry classes are taught",
        paragraphs: [
          "Physical chemistry is taught like maths: concept, worked examples, then numericals until the method is automatic. Inorganic chemistry is organised into trends and tables, so it is learned rather than crammed. Organic chemistry is built around reaction mechanisms, conversion charts and distinguishing tests, and is revisited regularly, because students forget it fastest.",
          "In board years, the tutor moves to previous years' papers and sample papers. On the Advance and Elite plans, regular tests show you how your child is doing.",
        ],
      },
      {
        heading: "Chemistry for Class 10, Class 12 and entrance-exam aspirants",
        paragraphs: [
          "In the board year, the last months go on revision, balancing equations, conversion practice and timed papers ([Class 10](/class-10-tuition-bangalore), [Class 12](/class-12-tuition-bangalore)). Tutors can also go through the theory behind your child's practical work, such as salt analysis and titration. Our classes are built around the school syllabus and board exams. If your child is also preparing for JEE or NEET, mention it in the enquiry so we can look for a tutor with entrance-exam experience.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "How do your tutors help with organic chemistry?",
        a: "By teaching the mechanisms behind reactions rather than lists to memorise, then practising conversions, named reactions and distinguishing tests regularly until your child can work through an unfamiliar question.",
      },
      {
        q: "Can I get a chemistry tutor for ICSE Class 10?",
        a: "Yes. ICSE Chemistry is a separate paper from Class 9. Our tutors cover its detailed syllabus, including the mole concept, electrolysis and the study of compounds, and practise with past ICSE papers.",
      },
      {
        q: "My child understands chemistry in class but forgets it in the exam. What helps?",
        a: "Usually the chapters were learned as lists rather than as patterns. The tutor links facts to periodic trends and reactions to their mechanisms, then comes back to older chapters regularly, so they stay fresh until the exam.",
      },
      {
        q: "Do chemistry tutors help with JEE or NEET?",
        a: "Our classes follow the school syllabus and board exams, which are the base for entrance exams. If your child is also preparing for JEE or NEET, mention it when you enquire so we can look for a tutor with that experience.",
      },
      {
        q: "Is chemistry tuition available online?",
        a: `Yes. Online chemistry classes are one-to-one with a tutor from the same panel, and cost less than home tuition. For example, Class 10 online classes start from ${FEES.class10Online} a month.`,
      },
    ],
    related: ["/physics-home-tuition-bangalore", "/biology-home-tuition-bangalore", "/class-12-tuition-bangalore", "/cbse-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Chemistry Home Tuition", path: "/chemistry-home-tuition-bangalore" }],
    service: { serviceType: "Chemistry home tuition", audience: "Students in Classes 9 to 12", feeClass: "10" },
  },
  {
    path: "/biology-home-tuition-bangalore",
    kind: "subject",
    linkLabel: "Biology Home Tuition",
    title: "Biology Home Tuition in Bangalore | Saraswati Tutorials",
    description: `Biology home tutors in Bangalore for Classes 9–12: CBSE, ICSE / ISC, IGCSE, IB and PUC, with diagram and board practice. From ${FEES.class10} a month.`,
    eyebrow: "Subject tuition",
    h1: "Biology Home Tuition in Bangalore",
    intro: [
      "Biology rewards precise understanding: well-labelled diagrams, the right terms, and answers that follow the textbook closely. Our biology tutors teach one-to-one at your home or online, for Classes 9 to 12 across CBSE, ICSE / ISC, IGCSE, IB and Karnataka PUC.",
      "In CBSE, biology is part of Science up to Class 10. In ICSE, Biology is a separate paper from Class 9. Either way, the tutor works from your child's own syllabus and textbook.",
    ],
    glance: [
      { label: "Classes", value: "9 to 12 (and Science for Classes 6 to 8)" },
      { label: "Boards", value: "CBSE, ICSE / ISC, IGCSE, IB, Karnataka PUC" },
      ...glanceFees(FEES.class10, FEES.class10Online),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "Topics our biology tutors cover",
        list: [
          "Classes 9 and 10: cells and tissues, life processes (nutrition, respiration, transport and excretion), control and coordination, how organisms reproduce, heredity, and our environment. ICSE also covers photosynthesis, transpiration, and the circulatory, nervous and endocrine systems in more detail.",
          "Class 11: the diversity of the living world, structural organisation in plants and animals, cell structure and function, plant physiology and human physiology.",
          "Class 12: reproduction, genetics and evolution, biology and human welfare, biotechnology, and ecology.",
        ],
      },
      {
        heading: "Where students usually lose marks in biology",
        paragraphs: [
          "Biology looks like a subject you can learn by reading, which is exactly why marks slip away. Most lost marks come from a few habits that a one-to-one tutor can spot and fix.",
        ],
        list: [
          "Weak diagrams: a diagram with missing labels, or label lines that cross, loses marks even when it is drawn well. The fix: practise each diagram until it can be drawn and labelled from memory, neatly and quickly.",
          "Everyday words for scientific terms: writing 'food pipe' for oesophagus, or 'breathing' when the question is about respiration, costs marks. The fix: a short list of key terms for each chapter, used in every answer.",
          "Mixing up look-alike terms: mitosis and meiosis, xylem and phloem, arteries and veins. The fix: compare them side by side in a table, and test them together.",
          "Answers with no structure: a long paragraph hides the points the examiner is looking for. The fix: answer in clear points, with a labelled diagram or a flowchart where it helps.",
          "Cramming before the exam: biology has a lot of content, and last-minute reading leaves gaps. The fix: short recall questions on earlier chapters all through the year, so revision is a reminder, not a first read.",
          "Skipping the textbook: board questions follow the prescribed textbook (NCERT for CBSE) closely. The fix: read the textbook line by line, not only guides and notes.",
        ],
      },
      {
        heading: "How biology classes are taught",
        paragraphs: [
          "Tutors teach from the prescribed textbook (NCERT for CBSE), turning each chapter into flowcharts, labelled diagrams and short notes that are easy to revise. Diagram practice is part of every chapter, because diagrams carry marks in every board. Regular recall questions keep earlier chapters fresh.",
          "For students also aiming for NEET, a thorough command of the NCERT textbook is the base. Mention it in your enquiry and we will look for a tutor with entrance-exam experience.",
        ],
      },
      {
        heading: "Biology in the board year",
        paragraphs: [
          "In Class 10 and Class 12, the last months go on revision, diagram practice and timed papers ([Class 10](/class-10-tuition-bangalore), [Class 12](/class-12-tuition-bangalore)). Tutors can also go through the theory behind your child's practical work, such as preparing and observing slides, and the experiments on photosynthesis and respiration, so your child knows what each one shows.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Do you have biology tutors for Class 11 and 12 PCB students?",
        a: `Yes. We find biology tutors for CBSE, ISC, Karnataka PUC, IB and Cambridge students. Class 12 home tuition starts from ${FEES.class12} a month. If you also need physics and chemistry, we can arrange one tutor per subject or a tutor who teaches more than one.`,
      },
      {
        q: "How do tutors help with biology diagrams?",
        a: "Diagrams are practised in every chapter. Your child draws, labels and explains them from memory until they are accurate and quick, because diagram questions carry marks in every board exam.",
      },
      {
        q: "Is biology tuition available for ICSE Class 9 and 10?",
        a: "Yes. Biology is a separate ICSE paper from Class 9, and our tutors cover its detailed syllabus using past ICSE papers.",
      },
      {
        q: "Is biology just about memorising?",
        a: "No. There is a lot to remember, but it stays far better when it is understood: why a process happens, how the parts connect, and what a diagram shows. Tutors teach the reasons first, and then use flowcharts, diagrams and recall questions so the details stick.",
      },
      {
        q: "Do biology tutors help with NEET?",
        a: "Our classes follow the school syllabus and board exams, which are the base for entrance exams. If your child is also preparing for NEET, mention it when you enquire so we can look for a tutor with that experience.",
      },
    ],
    related: ["/chemistry-home-tuition-bangalore", "/class-12-tuition-bangalore", "/icse-tuition-bangalore", "/online-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Biology Home Tuition", path: "/biology-home-tuition-bangalore" }],
    service: { serviceType: "Biology home tuition", audience: "Students in Classes 9 to 12", feeClass: "10" },
  },
  {
    path: "/english-tuition-bangalore",
    kind: "subject",
    linkLabel: "English Home Tuition",
    title: "English Home Tuition in Bangalore | Grammar & Writing",
    description: `English home tuition in Bangalore for Classes 1–12: grammar, writing and literature for every board, plus spoken English. Home or online, from ${FEES.primary} a month.`,
    eyebrow: "Subject tuition",
    h1: "English Home Tuition in Bangalore",
    updated: "2026-12-29",
    intro: [
      "After maths and science, English is the subject parents ask us about most. Some students need grammar and writing to stop costing them marks. Others need help with the prescribed literature, and others want to speak more confidently. Our English tutors teach one-to-one at home or online, from Class 1 to Class 12.",
      "Good English shows in every other subject too. A child who reads a question carefully and writes a clear answer scores better in science and social science as well.",
    ],
    glance: [
      { label: "Classes", value: "1 to 12, plus spoken English" },
      { label: "Boards", value: "CBSE, ICSE / ISC, IGCSE, IB, State Board" },
      ...glanceFees(FEES.primary),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "What English home tuition covers",
        list: [
          "Grammar and vocabulary: tenses, voice, reported speech, sentence structure, and words in context.",
          "Reading: unseen passages, inference questions and summary writing.",
          "Writing: letters, notices, emails, reports, articles, essays and stories, in the formats each board marks.",
          "Literature: the prose, poetry and drama prescribed for your child's class and board, with character, theme and extract-based questions.",
          "Spoken English: pronunciation, fluency and confidence for presentations and everyday conversation.",
        ],
      },
      {
        heading: "English, class by class",
        stages: [
          { label: "Reading and first sentences", classes: "Classes 1 to 3", text: "Phonics, reading aloud, sight words and handwriting. Children learn to write a few sentences of their own about a picture or their day." },
          { label: "Grammar starts to count", classes: "Classes 4 and 5", text: "Nouns, verbs, tenses and punctuation, short paragraphs and comprehension. Reading moves on to longer stories and chapter books." },
          { label: "Writing in formats", classes: "Classes 6 to 8", text: "Letters, notices, diary entries and stories; reported speech, voice and clauses; literature answers that give reasons, not just the story." },
          { label: "The board years", classes: "Classes 9 to 12", text: "Board-style answers: extract-based questions, writing to the word limit and format, and longer pieces such as articles, reports and speeches. Work is marked the way the board marks it." },
        ],
      },
      {
        heading: "How each board tests English",
        list: [
          "CBSE: one English paper in Class 10, with reading, writing, grammar and literature sections, plus internal assessment.",
          "ICSE and ISC: two separate papers, English Language and English Literature, in Class 10 and again in Class 12.",
          "IGCSE: First Language English or English as a Second Language, with English Literature as a separate subject.",
          "IB: Language and Literature in the Middle Years Programme, and English A in the Diploma, with written and oral assessments.",
          "Karnataka State Board: English as a first or second language in the SSLC, and a compulsory language in PUC.",
        ],
      },
      {
        heading: "Where students usually lose marks in English",
        mistakes: [
          { label: "Writing without the format", text: "A letter or notice without the date, subject line or sign-off loses the format marks, however good the content is.", fix: "draw the empty format first, then fill it in. After ten letters it becomes a habit." },
          { label: "Going over the word limit", text: "Longer answers don't score more. They cost the time needed for the rest of the paper.", fix: "learn what 100 words look like in your own handwriting, and stop there." },
          { label: "Tense slips", text: "Starting a story in the past tense and drifting into the present. Examiners notice it in every paragraph.", fix: "at the end, read only the verbs, one after another. The odd one jumps out." },
          { label: "Literature answers with no evidence", text: "Saying a character is brave without a line or an incident from the text that shows it.", fix: "make a point, prove it from the text, then explain it. Three steps, every answer." },
          { label: "Spelling and small words", text: "Its and it's, their and there, capital letters for names. Small slips, but they add up across a paper.", fix: "keep a list of your own ten mistakes, and check the paper for those ten." },
        ],
        tip: "read for fifteen minutes every day, out loud for younger children. It does more for grammar and vocabulary than any worksheet.",
      },
      {
        heading: "How English classes are taught",
        paragraphs: [
          "Read. Every class starts with reading, aloud for younger children. They build phonics, handwriting and sentences. Older students read the way an examiner does, looking for tone, clues and meaning.",
          "Write. Your child writes in every class, even if it is only one paragraph. The tutor marks it the way a board examiner would, and shows exactly where the marks were lost.",
          "Talk. Literature is discussed, not just summarised: why did she lie, was he right to leave? A child who can argue about a story can answer any question on it.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Do you offer spoken English classes in Bangalore?",
        a: "Yes. Spoken English is one of the subjects you can choose on the enquiry form. Classes focus on pronunciation, fluency and confidence, and are available at home or online.",
      },
      {
        q: "My child speaks English well but scores low. Why?",
        a: "Speaking and writing are different skills. Board papers reward the right format, the word limit, accurate grammar and literature answers backed by the text. A tutor marks your child's written work the way the board does and shows where the marks go.",
      },
      {
        q: "Can an English tutor help with ICSE English Language and Literature?",
        a: "Yes. ICSE has separate Language and Literature papers. Tutors practise composition, letter writing and comprehension for the first, and the prescribed prose, poetry and drama for the second.",
      },
      {
        q: "Is English home tuition available for primary classes?",
        a: `Yes. For Classes 1 to 5, tutors work on reading, phonics, grammar and writing. Home tuition for Classes 1 to 5 starts from ${FEES.primary} a month.`,
      },
    ],
    related: ["/hindi-tuition-bangalore", "/icse-tuition-bangalore", "/cbse-tuition-bangalore", "/class-10-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "English Home Tuition", path: "/english-tuition-bangalore" }],
    service: { serviceType: "English home tuition", audience: "Students in Classes 1 to 12", feeClass: "3" },
  },
  {
    path: "/science-tuition-bangalore",
    kind: "subject",
    linkLabel: "Science Home Tuition",
    title: "Science Home Tuition in Bangalore | Classes 1–10, All Boards",
    description: `Science home tuition in Bangalore for Classes 1–10: EVS, then physics, chemistry and biology together, for CBSE, ICSE and State Board. Home or online, from ${FEES.primary} a month.`,
    eyebrow: "Subject tuition",
    h1: "Science Home Tuition in Bangalore",
    updated: "2026-12-29",
    intro: [
      "Until Class 10, science is one subject with three parts: physics, chemistry and biology. A good science tutor teaches all three and shows how they connect. Our tutors teach science one-to-one at home or online, from the first EVS lessons in primary school to the Class 10 board exam.",
      "Science is also where many children first fall behind. Miss one idea, and the next chapter makes no sense. Regular classes with a tutor catch that early, before it shows in the marks.",
    ],
    glance: [
      { label: "Classes", value: "1 to 10 (EVS in the early years)" },
      { label: "Boards", value: "CBSE, ICSE, State Board, IGCSE, IB" },
      ...glanceFees(FEES.primary),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "Science, class by class",
        stages: [
          { label: "The world around the child", classes: "Classes 1 to 5", text: "Plants, animals, food, water, air and our body. Most schools teach this as EVS (Environmental Studies), and children learn by looking, asking and drawing." },
          { label: "One book, three sciences", classes: "Classes 6 to 8", text: "Food and materials, motion and measurement, light, electricity and magnets, the cell and micro-organisms, acids and bases. The first definitions, diagrams and simple experiments." },
          { label: "The foundation year", classes: "Class 9", text: "Matter and atoms, motion, force and gravitation, work and energy, sound, cells and tissues. Many Class 10 chapters build directly on these." },
          { label: "The board year", classes: "Class 10", text: "Chemical reactions, acids, bases and salts, metals, carbon compounds, life processes, heredity, light, electricity and magnetism, and our environment." },
        ],
      },
      {
        heading: "How each board teaches science",
        list: [
          "CBSE: one Science paper in Class 10, written out of 80, plus 20 marks of internal assessment. Physics, chemistry and biology chapters are in the same paper.",
          "ICSE: physics, chemistry and biology are taught as separate subjects in the middle school, and examined as three separate papers in Class 10.",
          "Karnataka State Board: one Science subject in the SSLC, with physics, chemistry and biology parts.",
          "IGCSE and IB: IGCSE offers the sciences separately or combined; the IB Middle Years Programme teaches them as one subject group, Sciences.",
        ],
      },
      {
        heading: "Where students usually lose marks in science",
        mistakes: [
          { label: "Diagrams without labels", text: "A neat diagram of the eye or a circuit scores little without labels, arrows and a title.", fix: "draw with a sharp pencil, rule every label line, and write the title before you start." },
          { label: "Unbalanced equations", text: "A chemical equation with the right formulas but a different number of atoms on each side is marked wrong.", fix: "count each kind of atom on both sides, and change only the numbers in front." },
          { label: "Numericals without units", text: "5 is incomplete; 5 ohms is the answer. Write the formula, put in the values, then give the answer with its unit.", fix: "write the unit beside every value from the first line, not only at the end." },
          { label: "Loose definitions", text: "Science definitions have key words, such as \"per unit time\" in the definition of speed. Leaving them out costs the mark.", fix: "underline the two or three key words in each definition, and learn those first." },
          { label: "Mixing up look-alike ideas", text: "Reflection and refraction, series and parallel circuits, plant and animal cells. They blur together the night before the exam.", fix: "make a two-column table in the notebook, one difference on each line." },
        ],
        tip: "after each chapter, ask your child to explain one idea to you in two minutes, with a drawing. If they can teach it, they know it.",
      },
      {
        heading: "How science classes are taught",
        paragraphs: [
          "See it. Tutors start from what the child can see and touch: a torch and a mirror for light, a magnet for magnetic fields, a leaf for photosynthesis.",
          "Say it. The child explains the idea back in their own words. Then come the exact definitions, diagrams and numericals the exam asks for.",
          "Solve it. Each chapter ends with board-style questions, and the tutor goes through the answers line by line.",
          "From Class 9, if one of the three sciences needs more time, you can also choose a separate [physics](/physics-home-tuition-bangalore), [chemistry](/chemistry-home-tuition-bangalore) or [biology](/biology-home-tuition-bangalore) tutor.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Can one tutor teach physics, chemistry and biology together?",
        a: "Yes, up to Class 10. Science is one subject until then, and our science tutors teach all three parts. From Class 11 the sciences become separate subjects, and you choose a tutor for each.",
      },
      {
        q: "Is science home tuition available for primary classes?",
        a: `Yes. For Classes 1 to 5, the tutor covers EVS or science the way your child's school teaches it. Home tuition for Classes 1 to 5 starts from ${FEES.primary} a month.`,
      },
      {
        q: "Can my child take science tuition online?",
        a: "Yes. Online classes are live and one-to-one, and cost about 30% less than home tuition for the same plan and schedule. See [online tuition](/online-tuition-bangalore).",
      },
    ],
    related: ["/physics-home-tuition-bangalore", "/chemistry-home-tuition-bangalore", "/biology-home-tuition-bangalore", "/class-10-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Science Home Tuition", path: "/science-tuition-bangalore" }],
    service: { serviceType: "Science home tuition", audience: "Students in Classes 1 to 10", feeClass: "3" },
  },
  {
    path: "/social-science-tuition-bangalore",
    kind: "subject",
    linkLabel: "Social Science Home Tuition",
    title: "Social Science Home Tuition in Bangalore | Classes 6–10",
    description: `Social science home tuition in Bangalore for Classes 6–10: history, geography, civics and economics for CBSE, ICSE and State Board. Home or online, from ${FEES.class6} a month.`,
    eyebrow: "Subject tuition",
    h1: "Social Science Home Tuition in Bangalore",
    updated: "2026-12-29",
    intro: [
      "Social science is four subjects in one: history, geography, civics (political science) and economics. There is a lot to read and a lot to remember, and children who find it boring have usually only been asked to memorise it. Our tutors teach social science one-to-one at home or online, for Classes 6 to 10.",
      "Taught well, it is the subject that explains the news, the map on the wall and the city your child lives in. That interest is what makes the facts stay.",
    ],
    glance: [
      { label: "Classes", value: "6 to 10" },
      { label: "Boards", value: "CBSE, ICSE, State Board" },
      ...glanceFees(FEES.class6),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "The four parts of social science",
        stages: [
          { label: "History", text: "From early societies and kingdoms to the national movement and the making of modern India, and world events such as the French Revolution and the rise of nationalism in Europe." },
          { label: "Geography", text: "India's land, climate, rivers, soils and resources, farming, industry and transport, with map work in every chapter." },
          { label: "Civics (political science)", text: "The Constitution, democracy and elections, how Parliament and the courts work, federalism, and the rights of citizens." },
          { label: "Economics", text: "From Class 9: a village economy, people as a resource, poverty and food security; then development, money and credit, and globalisation in Class 10." },
        ],
      },
      {
        heading: "How each board teaches it",
        list: [
          "CBSE: one Social Science paper in Class 10, written out of 80, with history, geography, political science and economics, and a map question. Another 20 marks come from internal assessment.",
          "ICSE: two papers in Class 10, History & Civics and Geography. The Geography paper includes a topographical map and a map of India.",
          "Karnataka State Board: one Social Science subject in the SSLC, which also has chapters of sociology and business studies.",
        ],
      },
      {
        heading: "Where students usually lose marks in social science",
        mistakes: [
          { label: "Dates and names mixed up", text: "Dandi in 1942, or Plassey before Panipat. One wrong date can spoil a good answer.", fix: "keep a timeline for each history chapter, one page, in order. It is the quickest thing to revise from." },
          { label: "One long paragraph for a long answer", text: "Examiners look for points, and they are hard to find in a block of text.", fix: "write five clear points, each with a short heading." },
          { label: "Careless map work", text: "A dot in the wrong state, no label, or the wrong symbol. Map questions are some of the easiest marks in the paper, and the easiest to lose.", fix: "mark five places on a blank map every week, with labels, from memory." },
          { label: "Missing the key term", text: "Federalism, sovereign, GDP, the Green Revolution. The answer needs the word and what it means.", fix: "keep a list of key terms at the back of the notebook, each with one line of meaning." },
          { label: "Answering a different question", text: "\"Causes\" and \"effects\" need different answers, and so do \"describe\" and \"explain\".", fix: "underline the question word before you write anything." },
        ],
        tip: "link each chapter to something your child has seen: the Vidhana Soudha for the chapters on government, the Cauvery for rivers and water, an election in the news for democracy. A fact with a picture behind it is not forgotten.",
      },
      {
        heading: "How social science classes are taught",
        paragraphs: [
          "Picture it. Every chapter starts as a story, a place or something in the news, so the facts have somewhere to stay.",
          "Shrink it. Tutor and child turn the chapter into a timeline, a flowchart or a map, so the whole chapter fits on one page.",
          "Answer it. Answers are practised to the length the marks ask for, and map work is done every week, not in the week before the exam.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "My child finds social science boring. Can a tutor help?",
        a: "Often, yes. Most children find it boring when it is only reading and memorising. A tutor links it to maps, stories and the news, and teaches ways to remember: timelines, key words and short notes.",
      },
      {
        q: "Do you teach ICSE History & Civics and Geography?",
        a: "Yes. ICSE has two separate papers, and tutors cover both, including the topographical map in Geography.",
      },
      {
        q: "Is social science home tuition available below Class 6?",
        a: "In Classes 1 to 5, most schools teach it as part of EVS (Environmental Studies), along with science. Choose Science on the [enquiry form](/parent-enquiry) and mention EVS.",
      },
    ],
    related: ["/class-10-tuition-bangalore", "/cbse-tuition-bangalore", "/icse-tuition-bangalore", "/karnataka-state-board-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Social Science Home Tuition", path: "/social-science-tuition-bangalore" }],
    service: { serviceType: "Social science home tuition", audience: "Students in Classes 6 to 10", feeClass: "6" },
  },
  {
    path: "/hindi-tuition-bangalore",
    kind: "subject",
    linkLabel: "Hindi Home Tuition",
    title: "Hindi Home Tuition in Bangalore | Grammar, Reading & Writing",
    description: `Hindi home tuition in Bangalore for Classes 1–10: reading, grammar and writing for CBSE (Course A and B), ICSE and State Board. Home or online, from ${FEES.primary} a month.`,
    eyebrow: "Language tuition",
    h1: "Hindi Home Tuition in Bangalore",
    updated: "2026-12-29",
    intro: [
      "In Bangalore, many children study Hindi at school without speaking it at home. For them, Hindi is a school subject to learn like any other: the script, the grammar, the words and the formats the exam asks for. Our Hindi tutors teach one-to-one at home or online, from Class 1 to Class 10.",
      "Children who do speak Hindi at home lose marks too, in matras, spellings and grammar rules they have never had to think about. A tutor helps both.",
    ],
    glance: [
      { label: "Classes", value: "1 to 10" },
      { label: "Boards", value: "CBSE (Course A and B), ICSE, State Board" },
      ...glanceFees(FEES.primary),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "Hindi, class by class",
        stages: [
          { label: "The letters", classes: "Classes 1 to 3", text: "Vowels and consonants (स्वर and व्यंजन), matras, joining letters into words, and reading short sentences aloud." },
          { label: "Reading and first grammar", classes: "Classes 4 and 5", text: "Stories and word meanings, singular and plural (वचन), gender (लिंग), opposites, and writing simple sentences." },
          { label: "Grammar and writing", classes: "Classes 6 to 8", text: "Sandhi, samas, kinds of nouns and verbs, idioms (मुहावरे), letters, paragraphs and notices, and the lessons and poems of the textbook." },
          { label: "The board paper", classes: "Classes 9 and 10", text: "Reading passages, grammar, writing tasks and literature, practised in the exam's own format for CBSE, ICSE or State Board." },
        ],
      },
      {
        heading: "CBSE Hindi: Course A or Course B?",
        choice: [
          { label: "Course A", books: "Textbooks: Kshitij and Kritika", text: "The more literary and demanding of the two. It suits students who are at ease in Hindi and enjoy its stories and poems." },
          { label: "Course B", books: "Textbooks: Sparsh and Sanchayan", text: "Simpler. It suits students who have learnt Hindi mainly at school and do not speak it at home." },
        ],
        paragraphs: [
          "CBSE offers these two Hindi courses in Classes 9 and 10. The school usually decides which course it offers. The tutor teaches whichever one your child takes, with the grammar and writing tasks of that course.",
        ],
      },
      {
        heading: "Where students usually lose marks in Hindi",
        mistakes: [
          { label: "Short and long matras", text: "कि and की, दिन (day) and दीन (poor). One wrong matra changes the word.", fix: "say the word slowly while writing it. A long sound needs a long matra." },
          { label: "Gender in the verb", text: "लड़का जाता है, but लड़की जाती है. The verb follows the gender, and this is the most common slip for children who don't speak Hindi at home.", fix: "learn every new noun with its verb, रोटी अच्छी है, आम अच्छा है, and never alone." },
          { label: "Bindu and chandrabindu", text: "हंस is a swan and हँस is to laugh. The dot and the moon-dot are not the same.", fix: "keep a page of pairs like this one and read it aloud once a week." },
          { label: "The missing ने", text: "मैंने खाना खाया, not मैं खाना खाया. In the past tense, many verbs need ने after the subject.", fix: "for eat, read, write, see and do in the past, put ने first, then write the rest." },
          { label: "Letters without the format", text: "A formal letter needs the address, date, subject, greeting and closing, each in its place. The format has its own marks.", fix: "copy one empty letter format every week until your hand knows it." },
        ],
        tip: "read one page of Hindi aloud every day, a story or a newspaper. Hearing the words is how children learn the right gender and matra without a rule.",
      },
      {
        heading: "How Hindi classes are taught",
        paragraphs: [
          "Speak. For children who don't speak Hindi at home, words come before rules: a short list of new words every week, used in sentences about their own day.",
          "Read. A page is read aloud in class. The ear learns the right gender and matra long before the rule makes sense.",
          "Write. Written work is corrected line by line for matras and gender. In Classes 9 and 10, the tutor works through papers in the board's format.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "We don't speak Hindi at home. Can my child still do well?",
        a: "Yes. Many children in Bangalore learn Hindi only at school and do well in it. A tutor builds vocabulary and grammar step by step, and gives the regular reading and writing practice that home can't.",
      },
      {
        q: "Should my child take CBSE Hindi Course A or Course B?",
        a: "Course A is the more literary and demanding course; Course B is simpler. Your child's school usually decides which course it offers, and a tutor can teach either.",
      },
      {
        q: "Do you teach Hindi for primary classes?",
        a: `Yes, from Class 1: letters, matras, reading and simple writing. Home tuition for Classes 1 to 5 starts from ${FEES.primary} a month.`,
      },
    ],
    related: ["/kannada-tuition-bangalore", "/english-tuition-bangalore", "/cbse-tuition-bangalore", "/class-10-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Hindi Home Tuition", path: "/hindi-tuition-bangalore" }],
    service: { serviceType: "Hindi home tuition", audience: "Students in Classes 1 to 10", feeClass: "3" },
  },
  {
    path: "/kannada-tuition-bangalore",
    kind: "subject",
    linkLabel: "Kannada Home Tuition",
    title: "Kannada Home Tuition in Bangalore | Reading & Grammar",
    description: `Kannada home tuition in Bangalore for Classes 1–10: letters, reading, grammar (vyakarana) and writing for State Board, CBSE and ICSE students. Home or online, from ${FEES.primary} a month.`,
    eyebrow: "Language tuition",
    h1: "Kannada Home Tuition in Bangalore",
    updated: "2026-12-29",
    intro: [
      "Schools in Karnataka teach Kannada on every board, so CBSE and ICSE students in Bangalore study it too, as a first, second or third language. For a child whose family has moved here from another state, that can mean starting a new script in the middle of school. Our Kannada tutors teach one-to-one at home or online, from Class 1 to Class 10.",
      "For many State Board students, Kannada is the first language and a full paper in the SSLC exam. Either way, the tutor starts where your child is, whether that is the first letters or the grammar of the board paper.",
    ],
    glance: [
      { label: "Classes", value: "1 to 10" },
      { label: "Boards", value: "State Board, CBSE, ICSE" },
      ...glanceFees(FEES.primary),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "Kannada, step by step",
        stages: [
          { label: "The letters (ವರ್ಣಮಾಲೆ)", text: "Vowels (ಸ್ವರಗಳು) and consonants (ವ್ಯಂಜನಗಳು), written and read aloud, with a word for each letter." },
          { label: "Kagunita and ottakshara", text: "ಕಾಗುಣಿತ, a consonant with each vowel sign (ಕ ಕಾ ಕಿ ಕೀ …), and ಒತ್ತಕ್ಷರ, the joined letters. This is the part most new learners find hardest." },
          { label: "Reading and writing", text: "Lessons and poems from the textbook, word meanings, answers in full sentences, letters and short essays (ಪ್ರಬಂಧ)." },
          { label: "Grammar (ವ್ಯಾಕರಣ) for the board years", text: "Sandhi (ಸಂಧಿ), samasa (ಸಮಾಸ), case endings (ವಿಭಕ್ತಿ ಪ್ರತ್ಯಯ), figures of speech (ಅಲಂಕಾರ), metre (ಛಂದಸ್ಸು) and the expansion of proverbs (ಗಾದೆ)." },
        ],
      },
      {
        heading: "First, second or third language",
        choice: [
          { label: "First language", mark: "1", books: "Common in State Board schools", text: "The textbooks and grammar go deep, with old Kannada (ಹಳೆಗನ್ನಡ) poems in the higher classes." },
          { label: "Second or third language", mark: "2", books: "Usual in CBSE and ICSE schools", text: "The focus is on reading, everyday words and simple writing." },
        ],
        paragraphs: [
          "How much Kannada your child needs depends on how the school teaches it. Tell us the class, the board and the language level on the [enquiry form](/parent-enquiry), and we look for a tutor who teaches that level.",
        ],
      },
      {
        heading: "Where students usually lose marks in Kannada",
        mistakes: [
          { label: "Short and long vowels", text: "ಬಲ is strength and ಬಾಲ is a tail. One vowel sign changes the word.", fix: "read the word aloud after writing it. A long sound needs its long sign." },
          { label: "ಲ and ಳ", text: "ಹಾಲು is milk and ಹಾಳು is ruin. The two letters sound close but are never swapped.", fix: "for ಳ, curl the tongue back. Say ಹಾಲು and ಹಾಳು one after the other until you hear the difference." },
          { label: "The missing double letter", text: "ಅಕ್ಕ (elder sister) written as ಅಕ. Ottakshara errors are the most common slip in writing.", fix: "clap the word in parts: ak-ka. If the sound is held in the middle, a letter is hiding below." },
          { label: "Aspirated letters", text: "ಕ and ಖ, ತ and ಥ. Words that need the aspirated letter (ಮಹಾಪ್ರಾಣ) lose marks when written with the plain one.", fix: "keep a list of words with ಖ, ಥ, ಧ and ಭ from every lesson, and write each one three times." },
          { label: "A one-line proverb expansion", text: "Expanding a ಗಾದೆ needs its meaning, an example from life and a closing line. A single sentence scores little.", fix: "write three short parts every time: what it means, one example, and what we learn." },
        ],
        tip: "label a few things at home in Kannada for some weeks: ಬಾಗಿಲು on the door, ಕಿಟಕಿ on the window. Seeing the words every day makes the script familiar much faster.",
      },
      {
        heading: "How Kannada classes are taught",
        paragraphs: [
          "Begin. For new learners, the tutor goes letter by letter, with a few new words each week.",
          "Read. There is reading aloud in every class, so the eye and the ear learn the script together.",
          "Write. Older students practise grammar the way the board paper asks for it, and write letters and essays that the tutor corrects line by line.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "We moved to Bangalore recently. Can my child catch up in Kannada?",
        a: "Yes. Tutors start from the letters and build up to the textbook your child's class uses. How long it takes depends on the class and how many classes a week, so tell us the starting point on the enquiry form.",
      },
      {
        q: "Do CBSE and ICSE schools in Bangalore teach Kannada?",
        a: "Yes. Schools in Karnataka teach Kannada on every board, usually as a second or third language in CBSE and ICSE schools. A tutor helps with the school's textbook and tests.",
      },
      {
        q: "Do you teach Kannada for the SSLC (State Board)?",
        a: "Yes. Tutors cover the textbook lessons and poems, grammar (ವ್ಯಾಕರಣ), letters, essays and proverb expansion, in the format of the board paper. See [Karnataka State Board tuition](/karnataka-state-board-tuition-bangalore).",
      },
    ],
    related: ["/karnataka-state-board-tuition-bangalore", "/hindi-tuition-bangalore", "/english-tuition-bangalore", "/class-10-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Kannada Home Tuition", path: "/kannada-tuition-bangalore" }],
    service: { serviceType: "Kannada home tuition", audience: "Students in Classes 1 to 10", feeClass: "3" },
  },
  {
    path: "/accounts-tuition-bangalore",
    kind: "subject",
    linkLabel: "Accounts Home Tuition",
    title: "Accounts Home Tuition in Bangalore | Class 11, 12 & B.Com",
    description: `Accountancy home tuition in Bangalore for Class 11 and 12 (CBSE, ISC and PUC) and B.Com: journal to final accounts, partnership and company accounts. Home or online, from ${FEES.class11} a month.`,
    eyebrow: "Commerce tuition",
    h1: "Accounts Home Tuition in Bangalore",
    updated: "2026-12-29",
    intro: [
      "Accountancy is new to most students in Class 11, and it builds fast. If the journal and the ledger aren't clear, nothing after them balances. Our accounts tutors teach one-to-one at home or online, for Class 11 and 12 on CBSE, ISC and the Karnataka PUC board, and for B.Com students.",
      "It is a subject of practice more than reading. The tutor sets questions in every class, checks every entry, and shows exactly where a figure went wrong.",
    ],
    glance: [
      { label: "Classes", value: "11, 12 and B.Com" },
      { label: "Boards", value: "CBSE, ISC, Karnataka PUC" },
      ...glanceFees(FEES.class11),
      { label: "Degree tuition from", value: `${FEES.degree} a month` },
      MODE_FACT,
    ],
    sections: [
      {
        heading: "What accounts home tuition covers",
        stages: [
          { label: "The basics", classes: "Class 11", text: "Accounting principles, the accounting equation, journal, ledger, cash book, trial balance, bank reconciliation, depreciation, and financial statements with adjustments." },
          { label: "Partnership and companies", classes: "Class 12", text: "Partnership accounts (admission, retirement and death of a partner, dissolution), company accounts (shares and debentures), ratio analysis and the cash flow statement." },
          { label: "Degree accounting", classes: "B.Com", text: "Financial, corporate and cost accounting, as your university's syllabus sets them." },
        ],
      },
      {
        heading: "The golden rules, made simple",
        paragraphs: [
          "Every transaction has two sides, a debit and a credit, of the same amount. That is the whole idea of double entry. Students learn it either with the three golden rules below or with the modern rules based on the accounting equation (assets = liabilities + capital). Both give the same entries.",
        ],
        list: [
          "Personal accounts: debit the receiver, credit the giver.",
          "Real accounts: debit what comes in, credit what goes out.",
          "Nominal accounts: debit all expenses and losses, credit all incomes and gains.",
        ],
      },
      {
        heading: "Where students usually lose marks in accounts",
        mistakes: [
          { label: "Debit and credit swapped", text: "Usually from guessing. First ask which accounts are involved and what kind they are; the rule then gives the side.", fix: "write the two accounts and their kinds in the margin before you write the entry." },
          { label: "Adjustments used only once", text: "In final accounts, every adjustment goes in two places. Outstanding salary is added to salary in the profit and loss account and shown as a liability in the balance sheet.", fix: "put a small tick beside the adjustment each time you use it. Every one needs two ticks." },
          { label: "No working notes", text: "When the final figure is wrong, the working notes still earn step marks. Without them, the whole answer is lost.", fix: "number each note and write the same number beside the figure it explains." },
          { label: "Ledgers balanced carelessly", text: "Balance c/d and b/d on the right sides, with dates. The format carries marks.", fix: "total the bigger side first, write the same total on the other side, and the gap is the balance." },
          { label: "The wrong ratio in partnership", text: "Mixing up the sacrificing and gaining ratios sends goodwill to the wrong partners.", fix: "sacrifice is old share minus new share. Gain is new share minus old share. Work out one line for each partner." },
        ],
        tip: "when a trial balance doesn't tally, halve the difference and look for that amount. It is often a figure posted on the wrong side.",
      },
      {
        heading: "How accounts classes are taught",
        paragraphs: [
          "Learn. Tutors teach each idea with a short example, then set similar questions straight away, each a little harder.",
          "Set out. Formats (journal, ledger, final accounts) are drawn neatly from the start, because presentation carries marks.",
          "Practise. Before exams, students work through full papers against the clock.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "My child chose commerce without maths. Is accountancy hard?",
        a: "Accountancy needs arithmetic, not advanced maths: adding, subtracting, percentages and ratios. What it needs most is regular practice, which is what tuition gives.",
      },
      {
        q: "Do you teach Karnataka PUC accountancy?",
        a: "Yes, for 1st and 2nd PUC, as well as CBSE and ISC. Tell us the board on the enquiry form, and we look for a tutor who teaches it.",
      },
      {
        q: "Can my child take accounts, economics and business studies together?",
        a: "Yes. You can ask for all three on the [enquiry form](/parent-enquiry). Where one tutor teaches more than one of them, we tell you.",
      },
    ],
    related: ["/economics-tuition-bangalore", "/business-studies-tuition-bangalore", "/class-12-tuition-bangalore", "/karnataka-state-board-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Accounts Home Tuition", path: "/accounts-tuition-bangalore" }],
    service: { serviceType: "Accountancy home tuition", audience: "Students in Class 11, Class 12 and B.Com", feeClass: "11" },
  },
  {
    path: "/economics-tuition-bangalore",
    kind: "subject",
    linkLabel: "Economics Home Tuition",
    title: "Economics Home Tuition in Bangalore | Class 11, 12 & Degree",
    description: `Economics home tuition in Bangalore for Class 11 and 12 (CBSE, ISC and PUC) and degree students: micro, macro, statistics and the Indian economy. Home or online, from ${FEES.class11} a month.`,
    eyebrow: "Commerce tuition",
    h1: "Economics Home Tuition in Bangalore",
    updated: "2026-12-29",
    intro: [
      "Economics explains prices, jobs, budgets and the news, and it asks students to think in graphs and numbers as well as words. Our economics tutors teach one-to-one at home or online, for Class 11 and 12 on CBSE, ISC and the Karnataka PUC board, and for degree students.",
      "Students often follow the ideas in class and still lose marks in the exam, because the answer needs the right diagram, the right term and a clear chain of reasons. That is what the tutor practises.",
    ],
    glance: [
      { label: "Classes", value: "11, 12 and degree" },
      { label: "Boards", value: "CBSE, ISC, Karnataka PUC" },
      ...glanceFees(FEES.class11),
      { label: "Degree tuition from", value: `${FEES.degree} a month` },
      MODE_FACT,
    ],
    sections: [
      {
        heading: "What economics home tuition covers",
        stages: [
          { label: "Statistics", classes: "Class 11", text: "Collecting and presenting data, mean, median and mode, correlation and index numbers." },
          { label: "Microeconomics", classes: "Class 11", text: "Consumer behaviour, demand and elasticity, production and costs, supply, and how prices are set in a market." },
          { label: "Macroeconomics", classes: "Class 12", text: "National income, money and banking, aggregate demand, the government budget and the balance of payments." },
          { label: "Indian economic development", classes: "Class 12", text: "India's economy since 1947, the 1991 reforms, poverty, human capital, employment, the rural economy and the environment." },
        ],
      },
      {
        heading: "Change in demand, or change in quantity demanded?",
        paragraphs: [
          "It is the most common mix-up in Class 11, so here it is in two lines. When a good's own price changes, people buy more or less of it: that is a change in quantity demanded, a movement along the same demand curve. When anything else changes, such as income, the price of a related good or tastes, the whole curve shifts: that is a change in demand.",
        ],
      },
      {
        heading: "Where students usually lose marks in economics",
        mistakes: [
          { label: "Diagrams without labels", text: "Every graph needs labelled axes, named curves and the equilibrium point marked.", fix: "before you leave a diagram, point at each line and each axis and say its name. If you cannot, the label is missing." },
          { label: "Double counting in national income", text: "Counting intermediate goods as well as final goods. The value added method avoids it.", fix: "for each item ask: is it bought to be used, or to be made into something else? Count only the first kind." },
          { label: "Numericals without steps", text: "Statistics and national income sums carry step marks. Write the formula, then the values, then the answer.", fix: "give each step its own line, and write the unit (₹ crore, %) with the answer." },
          { label: "Statements without reasons", text: "\"Price rises\" is a statement. An economics answer needs \"because\" and \"therefore\".", fix: "after each sentence, ask yourself why. If the answer is not on the page, add it." },
          { label: "Loose definitions", text: "\"Marginal\" means one more unit. Leave the word out, and the definition means something else.", fix: "learn each definition with one example of your own. The example shows you which word matters." },
        ],
        tip: "once a week, ask your child to explain a news headline with the chapter they are on: a petrol price rise, a budget announcement, a change in the repo rate. It makes the chapter real and the answers sharper.",
      },
      {
        heading: "How economics classes are taught",
        paragraphs: [
          "See. Every idea comes with a diagram and an everyday example.",
          "Work. Numericals are practised step by step, and long answers are written to the length the marks ask for.",
          "Revise. Before exams, the tutor works through full papers, case-based questions included.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Is economics hard without maths?",
        a: "No. Class 11 and 12 economics needs basic arithmetic, percentages and simple graphs. Statistics has some formulas, and they are practised step by step.",
      },
      {
        q: "Do you teach economics for Class 9 and 10?",
        a: "In Classes 9 and 10, economics is part of social science. See [social science home tuition](/social-science-tuition-bangalore).",
      },
      {
        q: "Do you teach economics for degree courses?",
        a: `Yes. Economics is one of the subjects you can choose for degree courses on the [enquiry form](/parent-enquiry). Degree tuition starts from ${FEES.degree} a month.`,
      },
    ],
    related: ["/accounts-tuition-bangalore", "/business-studies-tuition-bangalore", "/class-12-tuition-bangalore", "/social-science-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Economics Home Tuition", path: "/economics-tuition-bangalore" }],
    service: { serviceType: "Economics home tuition", audience: "Students in Class 11, Class 12 and degree courses", feeClass: "11" },
  },
  {
    path: "/business-studies-tuition-bangalore",
    kind: "subject",
    linkLabel: "Business Studies Home Tuition",
    title: "Business Studies Home Tuition in Bangalore | Class 11 & 12",
    description: `Business studies home tuition in Bangalore for Class 11 and 12 (CBSE, ISC and PUC): management, marketing, finance and case-study answers. Home or online, from ${FEES.class11} a month.`,
    eyebrow: "Commerce tuition",
    h1: "Business Studies Home Tuition in Bangalore",
    updated: "2026-12-29",
    intro: [
      "Business studies is the theory paper of commerce: how businesses are set up, managed, financed and run. It looks easy to read, but the exam asks students to apply each idea to a case, and that is where marks are lost. Our tutors teach business studies one-to-one at home or online, for Class 11 and 12 on CBSE, ISC and the Karnataka PUC board.",
      "The tutor teaches each idea with a real example, then practises the case studies and long answers the board asks for.",
    ],
    glance: [
      { label: "Classes", value: "11 and 12" },
      { label: "Boards", value: "CBSE, ISC, Karnataka PUC" },
      ...glanceFees(FEES.class11),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "What business studies home tuition covers",
        stages: [
          { label: "How businesses work", classes: "Class 11", text: "Forms of business (sole proprietor, partnership, company, cooperative), public and private enterprises, business services, e-business, social responsibility, sources of finance, small business and trade." },
          { label: "Management", classes: "Class 12", text: "The nature and principles of management (Fayol and Taylor), the business environment, planning, organising, staffing, directing and controlling." },
          { label: "Finance and marketing", classes: "Class 12", text: "Financial management, financial markets (the stock exchange and SEBI), marketing and consumer protection." },
        ],
      },
      {
        heading: "How to answer a case study",
        paragraphs: [
          "Read the question first, so you know which idea to look for.",
          "Find the lines in the case that point to it, and quote them.",
          "Name the idea clearly, for example: \"This is the principle of unity of command.\"",
          "Explain it in a line or two, and answer exactly what was asked, such as two features or one value.",
        ],
      },
      {
        heading: "Where students usually lose marks in business studies",
        mistakes: [
          { label: "Points without explanation", text: "A heading alone earns little. Each point needs a line or two that explains it.", fix: "cover your explanation and read only the heading. If a stranger would ask \"so what?\", the line below must answer it." },
          { label: "Look-alike ideas", text: "Unity of command and unity of direction, formal and informal organisation, planning and controlling. A side-by-side table settles them.", fix: "make the table with three rows: what it means, who it is about, and one example. Test yourself on the examples." },
          { label: "Not quoting the case", text: "In case studies, marks often go to the lines from the case that show the idea.", fix: "underline the clue before you write a word, then copy it into the answer inside quotation marks." },
          { label: "Long answers that are too short", text: "A long answer needs enough points to match its marks, each with its explanation.", fix: "before you start, look at the marks and list your points in the margin. Then explain them one by one." },
        ],
        tip: "make a one-page chart for each chapter: the idea, its features, and one example from a business your child knows, like the kirana shop down the road or a delivery app. Revising from charts is much faster than from the book.",
      },
      {
        heading: "How business studies classes are taught",
        paragraphs: [
          "See. Each chapter is taught with examples from businesses students know.",
          "Write. Answers are written to the marks, with headings and a line of explanation under each, and case studies are practised every week.",
          "Revise. Before the board exam, the tutor works through full papers against the clock.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Is business studies a scoring subject?",
        a: "It can be, when answers are written the way the board marks them: clear points, the right terms, and ideas applied to the case. That is what tuition practises.",
      },
      {
        q: "Can my child take business studies with accounts and economics?",
        a: "Yes. You can ask for all three on the [enquiry form](/parent-enquiry). Where one tutor teaches more than one of them, we tell you.",
      },
      {
        q: "Do you teach business studies for PUC?",
        a: "Yes, for 1st and 2nd PUC on the Karnataka board, as well as CBSE and ISC.",
      },
    ],
    related: ["/accounts-tuition-bangalore", "/economics-tuition-bangalore", "/class-12-tuition-bangalore", "/karnataka-state-board-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Business Studies Home Tuition", path: "/business-studies-tuition-bangalore" }],
    service: { serviceType: "Business studies home tuition", audience: "Students in Class 11 and Class 12", feeClass: "11" },
  },
];

// Class and online pages ----------------------------------------------------

const classBoardPages = [
  {
    path: "/class-10-tuition-bangalore",
    kind: "class",
    linkLabel: "Class 10 Tuition",
    title: "Class 10 Home Tuition in Bangalore | CBSE, ICSE & SSLC",
    description: `Class 10 home tutors in Bangalore for CBSE, ICSE, SSLC, IGCSE and IB: maths, science, social science and languages. Board exam prep from ${FEES.class10} a month.`,
    eyebrow: "Class-wise tuition",
    h1: "Class 10 Home Tuition in Bangalore",
    intro: [
      "Class 10 is the first board exam for most students, and the year when gaps from earlier classes start to cost marks. A one-to-one Class 10 tutor follows the school syllabus, fills in those gaps, and leaves enough time for full revision and timed practice papers before the exams.",
    ],
    glance: [
      { label: "Boards", value: "CBSE, ICSE, Karnataka SSLC, IGCSE, IB MYP" },
      { label: "Subjects", value: "Maths, Science, Social Science, English, Hindi, Kannada and more" },
      ...glanceFees(FEES.class10, FEES.class10Online),
      SCHEDULE_FACT,
    ],
    sections: [
      {
        heading: "Subjects for Class 10",
        paragraphs: [
          "Tutors are available for [Mathematics](/maths-home-tuition-bangalore), Science ([Physics](/physics-home-tuition-bangalore), [Chemistry](/chemistry-home-tuition-bangalore) and [Biology](/biology-home-tuition-bangalore)), Social Science, [English](/english-tuition-bangalore), Hindi, Kannada, Sanskrit, French, German and Computer Applications. Maths and science are the most requested. Kannada is also common, because it is taught as a compulsory language in Karnataka schools, and families who have moved from other states often want support with it.",
        ],
      },
      {
        heading: "A Class 10 year with a home tutor",
        list: [
          "From the start of the school year: chapters are taught in step with school, with practice from the textbook and board-level questions.",
          "Before the half-yearly exams: revision of the first half of the syllabus, and the first timed papers.",
          "After the syllabus is complete: previous years' papers, sample papers and pre-board preparation, with weak chapters revisited.",
          "Throughout: tests on the Advance (monthly) and Elite (bi-weekly) plans, and an attendance and topics log in the Parents Portal.",
        ],
      },
      {
        heading: "Class 10 boards we cover",
        list: [
          "[CBSE Class 10](/cbse-tuition-bangalore): the NCERT syllabus, with competency-based and case-based questions.",
          "[ICSE Class 10](/icse-tuition-bangalore): separate Physics, Chemistry and Biology papers, English Language and Literature, and internal assessment work.",
          "Karnataka SSLC: the State Board syllabus and its question pattern.",
          `IGCSE (Grade 10) and IB MYP Year 5: international syllabi, from ${FEES.class10IGCSE} a month for IGCSE and ${FEES.class10IB} a month for IB.`,
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "When should my child start Class 10 tuition?",
        a: "Ideally at the start of the school year, so every chapter is learned in step with school and there are a few months left for revision and practice papers. Starting mid-year works too: the tutor prioritises the chapters that carry the most marks and your child's weakest areas.",
      },
      {
        q: "Can one tutor teach all Class 10 subjects?",
        a: "Some tutors teach several subjects, which works well up to Class 8. For Class 10, many families choose one tutor for maths and science and another for languages or social science. Tell us what you need and we shortlist accordingly.",
      },
      {
        q: "Do you provide Class 10 tuition for Karnataka SSLC?",
        a: "Yes. Many tutors on our panel teach the Karnataka State Board, including Kannada.",
      },
      {
        q: "How much is Class 10 home tuition in Bangalore?",
        a: `Class 10 home tuition starts from ${FEES.class10} a month for CBSE, ICSE or State Board, and online classes from ${FEES.class10Online} a month. The fee depends on the plan, 3 or 5 days a week, and 1, 1.5 or 2 hours a class. IGCSE and IB fees are higher.`,
      },
    ],
    related: ["/maths-home-tuition-bangalore", "/class-12-tuition-bangalore", "/cbse-tuition-bangalore", "/icse-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Class 10 Tuition", path: "/class-10-tuition-bangalore" }],
    service: { serviceType: "Class 10 home tuition", audience: "Class 10 students", feeClass: "10" },
  },
  {
    path: "/class-12-tuition-bangalore",
    kind: "class",
    linkLabel: "Class 12 Tuition",
    title: "Class 12 Home Tuition in Bangalore | Science & Commerce",
    description: `Class 12 home tutors in Bangalore for CBSE, ISC, 2nd PUC and IB: Physics, Chemistry, Maths, Biology, Accountancy and Economics. From ${FEES.class12} a month.`,
    eyebrow: "Class-wise tuition",
    h1: "Class 12 Home Tuition in Bangalore",
    intro: [
      "Class 12 marks decide college admissions, and the syllabus is the heaviest a school student will face. Most Class 12 students who take tuition want a specialist tutor in each subject they find hard. We arrange subject-wise tutors for Science, Commerce and Humanities, one-to-one at home or online.",
    ],
    glance: [
      { label: "Boards", value: "CBSE, ISC, Karnataka 2nd PUC, IB DP, Cambridge" },
      { label: "Streams", value: "Science (PCM / PCB), Commerce, Humanities" },
      ...glanceFees(FEES.class12, FEES.class12Online),
      { label: "Class length", value: "1.5 or 2 hours (1 hour on the Elite plan)" },
    ],
    sections: [
      {
        heading: "Class 12 subjects",
        list: [
          "Science: [Physics](/physics-home-tuition-bangalore), [Chemistry](/chemistry-home-tuition-bangalore), [Mathematics](/maths-home-tuition-bangalore), [Biology](/biology-home-tuition-bangalore), Computer Science and Informatics Practices.",
          "Commerce: Accountancy, Business Studies, Economics, Mathematics and Statistics.",
          "Humanities: History, Geography, Political Science and Economics.",
          "Languages: [English](/english-tuition-bangalore), Hindi, Kannada, Sanskrit, French and German.",
        ],
      },
      {
        heading: "How Class 12 tuition is planned",
        paragraphs: [
          "The tutor maps the syllabus against your child's school calendar and board exam dates, so practicals, projects and pre-boards don't squeeze out revision. Each chapter is taught for understanding first, then practised with board-pattern questions. The final months go on previous years' papers and timed tests.",
          "Our classes follow the school syllabus and board exams. If your child is also preparing for JEE, NEET or CUET, mention it in the enquiry so we can look for a tutor with that experience.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Do you have tutors for Class 12 Commerce?",
        a: "Yes. We arrange tutors for Accountancy, Business Studies, Economics, and Mathematics or Statistics, for CBSE, ISC and Karnataka 2nd PUC students.",
      },
      {
        q: "Is tuition available for Karnataka 2nd PUC?",
        a: "Yes. Many tutors on our panel teach the Karnataka State Board, for both Science and Commerce.",
      },
      {
        q: "How much is Class 12 home tuition in Bangalore?",
        a: `Class 12 home tuition starts from ${FEES.class12} a month, and online classes from ${FEES.class12Online} a month, for CBSE, ISC or State Board. Classes are 1.5 or 2 hours long. One-hour classes are offered on the Elite plan. IB and Cambridge fees are higher.`,
      },
      {
        q: "Can my child continue with the same tutor from Class 11 to Class 12?",
        a: "Yes. Many students start in Class 11 and keep the same tutor through Class 12, which saves time getting to know a new tutor in the board year.",
      },
    ],
    related: ["/physics-home-tuition-bangalore", "/chemistry-home-tuition-bangalore", "/class-10-tuition-bangalore", "/online-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Class 12 Tuition", path: "/class-12-tuition-bangalore" }],
    service: { serviceType: "Class 12 home tuition", audience: "Class 12 students", feeClass: "12" },
  },
  {
    path: "/online-tuition-bangalore",
    kind: "mode",
    linkLabel: "Online Tuition",
    updated: "2026-12-16",
    title: "Best Online Tuition in Bangalore | One-to-One Live Classes",
    description: `How to choose the best online tuition in Bangalore, with fees by class and board. Live one-to-one classes for Classes 1–12. Class 10 from ${FEES.class10Online} a month.`,
    eyebrow: "Online tuition",
    h1: "One-to-One Online Tuition in Bangalore",
    intro: [
      "Online tuition at Saraswati Tutorials is live and one-to-one: the same tutor teaches your child every class, on a video call, at a time you agree on. Online tutors come from the same panel as home tutors and are chosen the same way, for your child's class, board and subjects.",
    ],
    glance: [
      { label: "Classes", value: "1 to 12 and degree courses" },
      { label: "Format", value: "Live one-to-one video classes" },
      { label: "Class 10 from", value: `${FEES.class10Online} a month online (${FEES.class10} at home)` },
      { label: "Class 12 from", value: `${FEES.class12Online} a month online (${FEES.class12} at home)` },
    ],
    sections: [
      {
        heading: "How to choose the best online tuition in Bangalore",
        paragraphs: ["Ask these six questions before you join any online class, ours or anyone else's:"],
        list: [
          "How many students are in the class? With one student, the tutor can stop the moment something is unclear.",
          "Will the same tutor come every time? A tutor who taught last week's chapter knows where your child got stuck.",
          "Has the tutor taught this board? An [IB](/ib-tuition-bangalore) or [IGCSE](/igcse-tuition-bangalore) paper is set very differently from a [CBSE](/cbse-tuition-bangalore) or [ICSE](/icse-tuition-bangalore) paper.",
          "Is there a demo class? Watch whether your child talks and solves, or only listens.",
          "Can you see a record? You should know which classes happened and which topics were covered.",
          "Is the monthly fee clear, with the days and hours written down?",
        ],
      },
      {
        heading: "Online tuition fees by class and board",
        paragraphs: [FEE_NOTE],
        table: {
          head: ["Class", "CBSE, ICSE or State Board", "IGCSE", "IB"],
          rows: CLASS_GROUPS.map(([name, grades]) => [name, ...["CBSE", "IGCSE", "IB"].map((board) => fromFee(grades, board, true))]),
        },
      },
      {
        heading: "When online tuition makes sense",
        list: [
          "No tutor for the subject or board lives close to you, which is more likely for IB, IGCSE or Class 12 specialist subjects.",
          "Traffic makes a tutor's commute long and the timing unreliable, especially on the Outer Ring Road and in the outer areas of the city.",
          "Late-evening or weekend slots that suit your child but are hard for a tutor to travel for.",
          "Short-term revision before exams, when travel time is better spent teaching.",
        ],
      },
      {
        heading: "How online classes work",
        paragraphs: [
          "Classes run on a video call at the agreed time, with the tutor explaining on screen through notes and worked examples. Assignments and tests are shared digitally, and attendance is logged in the Parents Portal in the same way as for home tuition. Your child needs a laptop or tablet, a stable internet connection and a quiet place to sit.",
          "Most of our Bangalore families still choose home tuition. Online classes are the same one-to-one teaching without the travel, and fees are about 30% lower for the same plan and schedule.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Which is the best online tuition in Bangalore?",
        a: "The best online tuition is the one where your child gets a tutor who knows the board, teaches one-to-one and keeps the same timing every week. No official body ranks online tuition, so compare two or three options with a demo class. At Saraswati Tutorials you see up to three tutor profiles and take a demo class before you confirm.",
      },
      {
        q: "How much does online tuition cost in Bangalore?",
        a: `With Saraswati Tutorials, one-to-one online tuition starts from ${lowest(["1", "2", "3", "4", "5"], "CBSE", true)} a month for Classes 1 to 5, ${FEES.class10Online} for Class 10 and ${FEES.class12Online} for Class 12 (CBSE, ICSE or State Board). IGCSE and IB cost more.`,
      },
      {
        q: "Is online tuition cheaper than home tuition?",
        a: `Yes. For the same plan and schedule, online classes cost about 30% less. For example, Class 10 starts from ${FEES.class10Online} a month online, against ${FEES.class10} at home.`,
      },
      {
        q: "Are online tutors different from home tutors?",
        a: "They come from the same panel and are shortlisted the same way: by class, board, subject and your preferences. The only difference is that classes happen on a video call instead of at your home.",
      },
      {
        q: "What does my child need for online classes?",
        a: "A laptop or tablet with a camera and microphone, a stable internet connection and a quiet place to sit. A notebook kept only for tuition makes revision easier.",
      },
    ],
    related: ["/tuition-services", "/boards", "/class-10-tuition-bangalore", "/class-12-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Online Tuition", path: "/online-tuition-bangalore" }],
    service: { serviceType: "Online tuition", audience: "Students in Classes 1 to 12 and degree courses", feeClass: "3", online: true },
  },
];

// Area pages ----------------------------------------------------------------------

const areaFacts = (localities) => [
  { label: "Localities", value: localities },
  { label: "Classes", value: "1 to 12 and degree courses" },
  ...glanceFees(FEES.primary),
  MODE_FACT,
];

const area = ({ slug, name, zone, title, description, intro, localities, glanceLocalities, demand, tutors, extra, faqs, nearby }) => ({
  path: `/home-tuition-${slug}`,
  kind: "area",
  linkLabel: `Home Tuition in ${name}`,
  areaName: name,
  title,
  description,
  eyebrow: `Home tuition · ${zone}`,
  h1: `Home Tuition in ${name}, Bangalore`,
  intro,
  glance: areaFacts(glanceLocalities),
  sections: [
    { heading: `Localities we cover in and around ${name}`, paragraphs: [localities] },
    { heading: `What families in ${name} ask for`, paragraphs: demand },
    { heading: `Tutors for ${name}`, paragraphs: tutors },
    ...(extra || []),
    HOW_IT_WORKS,
  ],
  faqs,
  related: [...nearby, "/areas-we-serve"],
  crumbs: [HOME_CRUMB, AREAS_CRUMB, { name, path: `/home-tuition-${slug}` }],
  service: { serviceType: "Home tuition", audience: "Students in Classes 1 to 12 and degree courses", area: name, feeClass: "3" },
});

const areaPages = [
  area({
    slug: "whitefield",
    name: "Whitefield",
    zone: "East Bangalore",
    title: "Home Tuition in Whitefield, Bangalore | Home Tutors",
    description: `Home tutors in Whitefield, Hoodi, Varthur and Kundalahalli for Classes 1–12: CBSE, ICSE, IB and IGCSE, including Kannada. From ${FEES.primary} a month.`,
    intro: [
      "Whitefield is one of the areas we serve most: families from Hoodi to Varthur send us enquiries throughout the year, and many tutors on our panel live in or travel to Whitefield. We arrange one-to-one home tutors here for Classes 1 to 12 across CBSE, ICSE, IB and IGCSE, and online classes when that suits better.",
    ],
    glanceLocalities: "Whitefield, Hoodi, Varthur, Kundalahalli, Thubarahalli, Kadugodi",
    localities:
      "We cover Whitefield and the localities around it: Hoodi, ITPL Main Road, Kundalahalli, Brookefield, Thubarahalli, Varthur, Seegehalli, Ramagondanahalli, Kadugodi and Hope Farm. If you live just outside these, enquire anyway: we match tutors by the actual distance to your home, not by the locality's name.",
    demand: [
      "Most Whitefield enquiries are for CBSE students, followed by ICSE, with a smaller number of IB and IGCSE students from the international schools in the area. Primary (Classes 1 to 5) and middle-school students (Classes 6 to 9) make up most requests. [Mathematics](/maths-home-tuition-bangalore) is on almost every one, followed by [English](/english-tuition-bangalore) and science.",
      "Kannada and Hindi are frequent requests too. Kannada is taught as a compulsory language in Karnataka schools, so families who have moved to Bangalore from other states often ask for a Kannada tutor alongside maths or science.",
    ],
    tutors: [
      "Whitefield is one of our best-covered areas. Tutors on our panel here teach CBSE, ICSE and State Board, and some teach IB and IGCSE. Because ITPL Main Road and Varthur Road traffic can stretch a short trip, we shortlist tutors who can reach you reliably at your chosen time.",
    ],
    faqs: [
      {
        q: "Do you have home tutors in Hoodi and Varthur?",
        a: "Yes. Hoodi and Varthur are among the Whitefield localities we get the most enquiries from, and we match tutors by distance to your home.",
      },
      {
        q: "Can I get a Kannada tutor in Whitefield?",
        a: "Yes. Kannada is a common request in Whitefield, especially from families who have moved from other states. You can ask for a Kannada tutor on its own or alongside other subjects.",
      },
      {
        q: "Are IB and IGCSE tutors available in Whitefield?",
        a: `Yes. Some tutors serving Whitefield teach IB and IGCSE. Fees for these boards are higher than for CBSE and ICSE: Class 10 IGCSE starts from ${FEES.class10IGCSE} and IB from ${FEES.class10IB} a month.`,
      },
    ],
    nearby: ["/home-tuition-marathahalli", "/home-tuition-bellandur", "/home-tuition-sarjapur-road"],
  }),
  area({
    slug: "marathahalli",
    name: "Marathahalli",
    zone: "East Bangalore",
    title: "Home Tuition in Marathahalli, Bangalore | Home Tutors",
    description: `Home tutors in Marathahalli, Munnekolala, Panathur, AECS Layout and Kundalahalli for Classes 1–12: CBSE and ICSE. From ${FEES.primary} a month.`,
    intro: [
      "Marathahalli is where we receive the most home tuition enquiries in Bangalore, and where we have the largest number of tutors nearby. That means shorter travel for tutors, and more tutor profiles for you to choose from, for Classes 1 to 12 across all major boards.",
    ],
    glanceLocalities: "Marathahalli, Munnekolala, Panathur, Doddanekundi, AECS Layout, Kundalahalli",
    localities:
      "Our Marathahalli coverage includes Munnekolala, Panathur, Doddanekundi, Kundalahalli, AECS Layout, Brookefield, Thubarahalli, Spice Garden, Kadubeesanahalli and the Outer Ring Road stretch towards Bellandur. Families on either side of the ORR are matched with tutors on their own side where possible, to avoid long crossings at peak hours.",
    demand: [
      "About three in four Marathahalli enquiries are for CBSE students, and most of the rest are ICSE. [Maths](/maths-home-tuition-bangalore) is requested for nearly every student, and science and English for more than half. Hindi and Kannada are frequent second subjects.",
      "Requests span every class: young learners in Classes 1 to 5, middle-school students, and [Class 12](/class-12-tuition-bangalore) science students who want subject specialists for Physics and Chemistry.",
    ],
    tutors: [
      "Marathahalli has our deepest tutor pool, with tutors for CBSE, ICSE and State Board and a good number for IB and IGCSE. With so many tutors nearby, parents here can usually be particular about a tutor's language, teaching style or gender.",
    ],
    faqs: [
      {
        q: "Which areas near Marathahalli do you cover?",
        a: "Munnekolala, Panathur, Doddanekundi, Kundalahalli, AECS Layout, Brookefield, Thubarahalli, Spice Garden and Kadubeesanahalli, as well as nearby [Bellandur](/home-tuition-bellandur) and [Whitefield](/home-tuition-whitefield).",
      },
      {
        q: "Do you have Class 12 Physics and Chemistry tutors in Marathahalli?",
        a: "Yes. Class 12 science students in Marathahalli usually take a specialist tutor for each subject, and we have tutors for CBSE, ISC and PUC Physics, Chemistry and Maths nearby.",
      },
      {
        q: "Can I choose a tutor who speaks Hindi or Kannada?",
        a: "Yes. When you enquire, you can ask for a tutor who speaks a particular language, as well as a teaching style or a male or female tutor.",
      },
    ],
    nearby: ["/home-tuition-whitefield", "/home-tuition-bellandur", "/home-tuition-indiranagar"],
  }),
  area({
    slug: "electronic-city",
    name: "Electronic City",
    zone: "South-east Bangalore",
    title: "Home Tuition in Electronic City, Bangalore | Home Tutors",
    description: `Home and online tutors for Electronic City Phase 1 and 2, Hosa Road and Neeladri Nagar, for Classes 1–12: CBSE, ICSE and State Board. From ${FEES.primary}.`,
    intro: [
      "We arrange home tutors in Electronic City Phase 1 and Phase 2 and the surrounding localities, for Classes 1 to 12. Fewer tutors live close to Electronic City than in East Bangalore, so we say so up front: for some subjects and timings, matching can take a little longer, and online one-to-one classes are a good alternative.",
    ],
    glanceLocalities: "Electronic City Phase 1 and 2, Hosa Road, Neeladri Nagar, Hebbagodi",
    localities:
      "We cover Electronic City Phase 1 and Phase 2, Neeladri Nagar, Hosa Road, Doddathogur, Konappana Agrahara, Hebbagodi and Bommasandra. Tutors from neighbouring areas are matched too, when they can reach you reliably.",
    demand: [
      "We have had fewer enquiries from Electronic City than from East Bangalore so far. They have mostly been for younger students, with maths, science, English and languages (Hindi and Kannada) requested together, often for one tutor to cover the main subjects.",
    ],
    tutors: [
      "Tutors serving Electronic City teach CBSE, ICSE and State Board, and some teach IB and IGCSE. Physics and maths are well covered, and some tutors teach commerce subjects. Where no home tutor can reach you at a suitable time, we arrange one-to-one [online classes](/online-tuition-bangalore) instead, at about 30% lower fees.",
    ],
    faqs: [
      {
        q: "Do you have home tutors in Electronic City Phase 1 and Phase 2?",
        a: "Yes. We match tutors by the distance to your home in either phase, and for some subjects the tutor may come from a neighbouring area.",
      },
      {
        q: "What if no home tutor is available near me?",
        a: `We will tell you, and offer online one-to-one classes with a suitable tutor instead. Online fees are about 30% lower: Class 10, for example, starts from ${FEES.class10Online} a month online.`,
      },
    ],
    nearby: ["/home-tuition-hsr-layout", "/home-tuition-koramangala", "/online-tuition-bangalore"],
  }),
  area({
    slug: "hsr-layout",
    name: "HSR Layout",
    zone: "South-east Bangalore",
    title: "Home Tuition in HSR Layout, Bangalore | Home Tutors",
    description: `Home tutors across HSR Layout sectors 1–7, Agara and Parangipalya for Classes 1–12: CBSE, ICSE, IGCSE and IB. From ${FEES.primary} a month.`,
    intro: [
      "We arrange one-to-one home tutors across HSR Layout for Classes 1 to 12. Families here often ask for subject specialists, and for tutors who know international boards as well as CBSE and ICSE. Our panel near HSR Layout covers both.",
    ],
    glanceLocalities: "HSR Layout sectors 1 to 7, Agara, Somasundarapalya, Parangipalya",
    localities:
      "We cover all seven HSR Layout sectors, along with Agara, Somasundarapalya, Parangipalya, Mangammanapalya and the Haralur Road end. Tutors who serve HSR Layout often also teach in [Koramangala](/home-tuition-koramangala), BTM Layout and [Bellandur](/home-tuition-bellandur), which widens your choice.",
    demand: [
      "Most HSR Layout requests are for [maths](/maths-home-tuition-bangalore), followed by science and English, from primary school up to [Class 10](/class-10-tuition-bangalore) and Class 12, across CBSE, ICSE and the international boards.",
    ],
    tutors: [
      "Tutors near HSR Layout teach CBSE, ICSE and State Board, and some teach IGCSE and IB. Science is well covered, with tutors for Physics, Chemistry and Biology as well as general Science.",
    ],
    faqs: [
      {
        q: "Which HSR Layout sectors do you cover?",
        a: "All of them, sectors 1 to 7, plus Agara, Somasundarapalya and Parangipalya.",
      },
      {
        q: "Do you have IGCSE and IB tutors in HSR Layout?",
        a: "Yes. Some tutors serving HSR Layout teach IGCSE and IB. Fees for these boards are higher than for CBSE and ICSE.",
      },
    ],
    nearby: ["/home-tuition-koramangala", "/home-tuition-bellandur", "/home-tuition-electronic-city"],
  }),
  area({
    slug: "indiranagar",
    name: "Indiranagar",
    zone: "Central-east Bangalore",
    title: "Home Tuition in Indiranagar, Bangalore | Home Tutors",
    description: `Home tutors in Indiranagar, Domlur, CV Raman Nagar and Kaggadasapura for Classes 1–12: CBSE and ICSE maths, science and physics. From ${FEES.primary} a month.`,
    intro: [
      "We arrange one-to-one home tutors in Indiranagar and the neighbourhoods around it, from HAL 2nd Stage to CV Raman Nagar. Parents here mostly ask for middle and high school maths and science, and we shortlist tutors who teach exactly that.",
    ],
    glanceLocalities: "Indiranagar, Domlur, CV Raman Nagar, Kaggadasapura, New Tippasandra",
    localities:
      "Our Indiranagar coverage includes HAL 2nd and 3rd Stage, Domlur, Jeevan Bima Nagar, New Tippasandra, Malleshpalya, CV Raman Nagar, Kaggadasapura, Baiyappanahalli and the Old Airport Road stretch.",
    demand: [
      "Most enquiries from Indiranagar and the localities around it are for CBSE students in Classes 6 to 12. [Maths](/maths-home-tuition-bangalore), science and [physics](/physics-home-tuition-bangalore) top the list, with English and the languages (Hindi and Kannada) next.",
    ],
    tutors: [
      "Tutors serving Indiranagar teach CBSE, ICSE and State Board, and some teach IGCSE and IB. Science subjects, including Biology at senior-school level, and commerce subjects are covered.",
    ],
    faqs: [
      {
        q: "Do you cover CV Raman Nagar and Kaggadasapura?",
        a: "Yes. Both are part of our Indiranagar coverage, along with Domlur, New Tippasandra and Malleshpalya.",
      },
      {
        q: "Can I get a physics tutor for Class 11 in Indiranagar?",
        a: `Yes. We find physics tutors for CBSE, ISC, PUC, IB and Cambridge students. Class 11 home tuition starts from ${FEES.class11} a month.`,
      },
    ],
    nearby: ["/home-tuition-koramangala", "/home-tuition-marathahalli", "/home-tuition-whitefield"],
  }),
  area({
    slug: "koramangala",
    name: "Koramangala",
    zone: "South-east Bangalore",
    title: "Home Tuition in Koramangala, Bangalore | Home Tutors",
    description: `Home tutors for Koramangala blocks 1–8, Ejipura and Viveknagar, for Classes 1–12, with ICSE and CBSE tutors. Home or online, from ${FEES.primary} a month.`,
    intro: [
      "We arrange home tutors across Koramangala's blocks for Classes 1 to 12. Fewer tutors on our panel live in Koramangala itself, so we also look for tutors in neighbouring [HSR Layout](/home-tuition-hsr-layout), BTM Layout and [Indiranagar](/home-tuition-indiranagar), all a short trip away. [Online classes](/online-tuition-bangalore) are available too.",
    ],
    glanceLocalities: "Koramangala blocks 1 to 8, Ejipura, Viveknagar, National Games Village",
    localities:
      "We cover Koramangala 1st to 8th Block, Ejipura, Viveknagar, National Games Village, Vannarpet and ST Bed Layout, and the neighbouring parts of BTM Layout.",
    demand: [
      "A good share of Koramangala enquiries come from ICSE families, unusually for Bangalore, where CBSE is the most common board. Requests are mostly for primary and middle school, with maths, English and science taken together.",
    ],
    tutors: [
      "Because tutors travel in from nearby areas, we confirm before shortlisting that each tutor can reach you reliably at your chosen time. ICSE and CBSE tutors are both available for Koramangala, and online one-to-one classes are an option when the timing is tight.",
    ],
    faqs: [
      {
        q: "Do you have ICSE tutors in Koramangala?",
        a: "Yes. ICSE is a common request in Koramangala, and we look for ICSE tutors in Koramangala and in neighbouring HSR Layout, BTM Layout and Indiranagar.",
      },
      {
        q: "Will the tutor be from Koramangala?",
        a: "Not always. Fewer tutors live in Koramangala itself, so we match tutors from neighbouring areas who can reach you on time, or offer online classes.",
      },
    ],
    nearby: ["/home-tuition-hsr-layout", "/home-tuition-indiranagar", "/home-tuition-jayanagar"],
  }),
  area({
    slug: "sarjapur-road",
    name: "Sarjapur Road",
    zone: "South-east Bangalore",
    title: "Home Tuition on Sarjapur Road, Bangalore | Home Tutors",
    description: `Home tutors on Sarjapur Road (Kasavanahalli, Haralur, Dommasandra, Gunjur) for Classes 1–12: CBSE, ICSE, IB and IGCSE. From ${FEES.primary} a month.`,
    intro: [
      "Sarjapur Road is one of our busiest areas, from Kasavanahalli out to Sarjapur town. Its many gated communities and international schools mean parents here ask for IB and IGCSE tutors more often than in most of Bangalore, alongside CBSE and ICSE.",
    ],
    glanceLocalities: "Kasavanahalli, Kaikondrahalli, Haralur, Dommasandra, Gunjur, Sarjapur",
    localities:
      "We cover the whole corridor: Carmelaram, Kaikondrahalli, Kasavanahalli, Haralur Road, Doddakannelli, Chikkabellandur, Dommasandra, Gunjur, Balagere, Yamalur, Bidarakuppe and Sarjapur town.",
    demand: [
      "CBSE is still the most common board on Sarjapur Road, but IB and IGCSE students make up a noticeably larger share here than in other areas. [Maths](/maths-home-tuition-bangalore) leads the requests, followed by science, English, [Physics](/physics-home-tuition-bangalore) and [Chemistry](/chemistry-home-tuition-bangalore), reflecting a good number of students in Classes 8 to 12.",
    ],
    tutors: [
      "Tutors serving Sarjapur Road teach CBSE, ICSE and State Board, and some specialise in IB and IGCSE. Gunjur, Balagere, Dommasandra and Sarjapur town are further out, so for these we check travel time carefully. [Online classes](/online-tuition-bangalore) are a good option for specialist subjects.",
    ],
    faqs: [
      {
        q: "Do you have IB and IGCSE tutors on Sarjapur Road?",
        a: `Yes. IB and IGCSE are more common here than elsewhere, and some tutors serving Sarjapur Road specialise in them. Class 10 IGCSE starts from ${FEES.class10IGCSE} a month and IB from ${FEES.class10IB} a month.`,
      },
      {
        q: "Do tutors travel to Gunjur, Balagere and Dommasandra?",
        a: "Yes, where a tutor can reach you reliably. Because these localities are further out, we confirm travel time before shortlisting, and offer online classes if no home tutor suits.",
      },
      {
        q: "Can tutors come to gated communities?",
        a: "Yes. Tutors follow your community's visitor rules. Share any gate-pass or registration steps when you enquire, so the first class starts on time.",
      },
    ],
    nearby: ["/home-tuition-bellandur", "/home-tuition-hsr-layout", "/home-tuition-whitefield"],
  }),
  area({
    slug: "jayanagar",
    name: "Jayanagar",
    zone: "South Bangalore",
    title: "Home Tuition in Jayanagar, Bangalore | Home Tutors",
    description: `Home tutors in Jayanagar, JP Nagar, Banashankari and Basavanagudi for Classes 1–12: CBSE, ICSE and State Board, including Kannada. From ${FEES.primary}.`,
    intro: [
      "South Bangalore, from Jayanagar and JP Nagar to Banashankari and Basavanagudi, is where many tutors on our panel live. Families here get a wide choice of experienced tutors, including strong Karnataka State Board and Kannada tutors, for Classes 1 to 12.",
    ],
    glanceLocalities: "Jayanagar, JP Nagar, Banashankari, Basavanagudi, Kumaraswamy Layout",
    localities:
      "We cover Jayanagar's blocks, the JP Nagar phases, Banashankari stages, Basavanagudi, Kumaraswamy Layout, Padmanabhanagar, BTM Layout and the Bannerghatta Road and Kanakapura Road neighbourhoods close to them.",
    demand: [
      "Enquiries from this part of the city are mostly CBSE and ICSE, from Class 7 to [Class 10](/class-10-tuition-bangalore), with [maths](/maths-home-tuition-bangalore) the most requested subject, followed by science and English.",
    ],
    tutors: [
      "This is one of our best-covered parts of Bangalore. Tutors here teach CBSE, ICSE and the Karnataka State Board (SSLC and PUC), with plenty of science and social science tutors, and more Kannada tutors than in any other area we serve.",
    ],
    faqs: [
      {
        q: "Do you cover JP Nagar and Banashankari?",
        a: "Yes. Our Jayanagar coverage includes the JP Nagar phases, Banashankari, Basavanagudi, Kumaraswamy Layout and Padmanabhanagar.",
      },
      {
        q: "Are Kannada and State Board tutors available in Jayanagar?",
        a: "Yes. South Bangalore has more Kannada tutors on our panel than any other area, and plenty of Karnataka State Board tutors for SSLC and PUC students.",
      },
    ],
    nearby: ["/home-tuition-koramangala", "/home-tuition-hsr-layout", "/home-tuition-electronic-city"],
  }),
  area({
    slug: "bellandur",
    name: "Bellandur",
    zone: "East Bangalore",
    title: "Home Tuition in Bellandur, Bangalore | Home Tutors",
    description: `Home tutors in Bellandur, Kadubeesanahalli, Panathur and Green Glen Layout for Classes 1–12, with Class 10 and 12 science tutors. From ${FEES.primary}.`,
    intro: [
      "We arrange one-to-one home tutors across Bellandur and the Outer Ring Road tech corridor. Compared with other areas, a larger share of Bellandur enquiries are for the board years, [Class 10](/class-10-tuition-bangalore) and [Class 12](/class-12-tuition-bangalore), so subject specialists are in demand here.",
    ],
    glanceLocalities: "Bellandur, Kadubeesanahalli, Devarabeesanahalli, Panathur, Green Glen Layout",
    localities:
      "We cover Bellandur, Kadubeesanahalli, Devarabeesanahalli, Panathur, Kaikondrahalli, Green Glen Layout, Ambalipura and the apartment communities along the Outer Ring Road and Sarjapur Road junction.",
    demand: [
      "Bellandur enquiries are mostly CBSE. Alongside primary-school requests, many come from [Class 10](/class-10-tuition-bangalore) and Class 12 students, for [Maths](/maths-home-tuition-bangalore), [Physics](/physics-home-tuition-bangalore) and [Chemistry](/chemistry-home-tuition-bangalore).",
    ],
    tutors: [
      "Tutors serving Bellandur teach CBSE, ICSE and State Board, and a few teach IGCSE and IB. Science specialists are well represented, and many tutors also serve neighbouring [Marathahalli](/home-tuition-marathahalli) and [Sarjapur Road](/home-tuition-sarjapur-road).",
    ],
    faqs: [
      {
        q: "Do you have Class 10 and Class 12 tutors in Bellandur?",
        a: `Yes. Board-year students are a large share of Bellandur enquiries, and we have Maths, Physics and Chemistry tutors nearby. Class 10 home tuition starts from ${FEES.class10} a month and Class 12 from ${FEES.class12} a month.`,
      },
      {
        q: "Do you cover Kadubeesanahalli and Panathur?",
        a: "Yes. Both are part of our Bellandur coverage, and close to our Marathahalli tutors too.",
      },
    ],
    nearby: ["/home-tuition-marathahalli", "/home-tuition-sarjapur-road", "/home-tuition-hsr-layout"],
  }),
  area({
    slug: "yelahanka",
    name: "Yelahanka",
    zone: "North Bangalore",
    title: "Home Tuition in Yelahanka, Bangalore | Home Tutors",
    description: `Home tutors in Yelahanka, Sahakaranagar, Jakkur and Kogilu for Classes 1–12: CBSE and State Board, including Class 10 maths. From ${FEES.primary} a month.`,
    intro: [
      "We arrange home tutors in Yelahanka and the North Bangalore localities around it, for Classes 1 to 12. This is a smaller but growing area for us. Most requests are for Class 10 maths and science, for CBSE and the Karnataka State Board.",
    ],
    glanceLocalities: "Yelahanka New Town, Yelahanka Old Town, Sahakaranagar, Jakkur, Kogilu",
    localities:
      "We cover Yelahanka New Town and Old Town, Sahakaranagar, Jakkur, Kogilu, Talacauvery Layout, Amruthahalli and Vidyaranyapura.",
    demand: [
      "Yelahanka enquiries are mostly CBSE, with some Karnataka State Board and IGCSE students. [Class 10](/class-10-tuition-bangalore) [maths](/maths-home-tuition-bangalore) is the most common request, followed by science and biology.",
    ],
    tutors: [
      "Tutors serving Yelahanka teach CBSE, ICSE and the Karnataka State Board, with good coverage of maths, social science and Kannada, and some commerce tutors. For specialist subjects, [online classes](/online-tuition-bangalore) widen the choice.",
    ],
    faqs: [
      {
        q: "Do you provide home tuition in Yelahanka New Town and Sahakaranagar?",
        a: "Yes. Both are part of our Yelahanka coverage, along with Jakkur, Kogilu and Vidyaranyapura.",
      },
      {
        q: "Are Karnataka State Board (SSLC) tutors available in Yelahanka?",
        a: "Yes. Tutors serving Yelahanka teach the State Board as well as CBSE and ICSE, and Kannada tutors are available too.",
      },
    ],
    nearby: ["/home-tuition-indiranagar", "/home-tuition-jayanagar", "/online-tuition-bangalore"],
  }),
];

// Hubs and About ----------------------------------------------------------------------

const AREA_PATHS = areaPages.map((page) => page.path);
const CLASS_BOARD_PATHS = [...classBoardPages.map((page) => page.path), ...BOARD_PATHS, BOARDS_HUB_PATH];

const hubPages = [
  {
    path: "/tuition-services",
    kind: "hub",
    linkLabel: "All Tuition Services",
    updated: "2027-01-02",
    title: "Best Tuition in Bangalore | Home & Online Tutors, Fees",
    description: `Tuition in Bangalore compared: home tutor, online class or coaching centre, with monthly fees by class. One-to-one from ${FEES.class10Online} online for Class 10.`,
    eyebrow: "Tuition services",
    h1: "Tuition in Bangalore for Every Class and Board",
    intro: [
      "Saraswati Tutorials arranges one-to-one tutors for school and college students in Bangalore, at home or online. This page helps you choose between a home tutor, an online class and a coaching centre, shows our fees, and links to every subject, class and board we teach.",
    ],
    glance: [
      { label: "Classes", value: "1 to 12 and degree courses" },
      { label: "Boards", value: "CBSE, ICSE / ISC, IGCSE, IB, State Board, NIOS" },
      ...glanceFees(FEES.primary),
      SCHEDULE_FACT,
    ],
    sections: [
      {
        heading: "How to choose the best tuition in Bangalore",
        list: [
          "Start with the board and the class. A tutor who has taught [your child's board](/boards) knows how its papers are set and marked.",
          "Look at the distance. In Bangalore traffic, a tutor who lives close by is more likely to be on time through the year.",
          "Take a demo class. Your child should do most of the writing, and the tutor should find out what is weak before teaching.",
          "Ask who keeps track. You should be able to see which classes happened and what was taught.",
          "Compare the fee for the same number of hours. A low monthly fee for three short classes may cost more per hour than it looks.",
        ],
      },
      {
        heading: "Home tutor, online class or coaching centre?",
        paragraphs: ["All three can work. The right one depends on your child, your area and the time you have. We arrange the first two; we do not run a coaching centre."],
        table: {
          head: ["", "Home tutor", "Online class", "Coaching centre"],
          rows: [
            ["Students", "One", "One", "A batch"],
            ["Timing", "Agreed with you", "Agreed with you", "Fixed by the centre"],
            ["Who travels", "The tutor", "Nobody", "Your child"],
            ["Speed of teaching", "Your child's", "Your child's", "The batch's"],
            ["Suits", "Younger children, and students who need someone beside them", "Late hours, far-off areas and rare subjects", "Students who like a group and keep up easily"],
          ],
        },
      },
      {
        heading: "Tuition fees in Bangalore by class",
        paragraphs: [`${FEE_NOTE} The table is for CBSE, ICSE, State Board and NIOS. IGCSE and IB cost more, and their fees are on the [IGCSE](/igcse-tuition-bangalore) and [IB](/ib-tuition-bangalore) pages.`],
        table: {
          head: ["Class", "Home tuition", "Online tuition"],
          rows: [...CLASS_GROUPS, ["Degree courses", ["Degree Courses"]]].map(([name, grades]) => [name, fromFee(grades, "CBSE", false), fromFee(grades, "CBSE", true)]),
        },
      },
      { heading: "Subjects", paragraphs: ["Tutors are available for school and college subjects, from maths and the sciences to languages, commerce and computer science. These have their own pages:"], links: ALL_SUBJECTS },
      {
        heading: "Classes and boards",
        paragraphs: ["We cover every class from 1 to 12 and degree courses. Each board has its own page with the pattern of its exam paper, dates and fees."],
        links: CLASS_BOARD_PATHS,
      },
      {
        heading: "All subjects you can ask for",
        paragraphs: [
          "Mathematics, Science, Physics, Chemistry, Biology, English, Hindi, Kannada, Sanskrit, Social Studies, History, Geography, Economics, Political Science, Accountancy, Business Studies, Computer Science, Informatics Practices, Programming, Statistics, French, German and Spoken English.",
        ],
      },
      PLANS_SECTION,
      HOW_IT_WORKS,
    ],
    faqs: [
      {
        q: "Which is the best tuition in Bangalore?",
        a: "There is no official ranking of tuition in Bangalore. The best one for your child is a tutor who knows the board, lives close enough to be regular, and explains in a way your child understands. Take a demo class with two or three and compare. Saraswati Tutorials sends up to three tutor profiles and arranges the demo class.",
      },
      {
        q: "How much does home tuition cost in Bangalore?",
        a: `With Saraswati Tutorials, one-to-one home tuition starts from ${FEES.primary} a month for Classes 1 to 5, ${FEES.class10} for Class 10 and ${FEES.class12} for Class 12 (CBSE, ICSE or State Board). Online classes cost about 30% less.`,
      },
      {
        q: "Is home tuition better than coaching classes?",
        a: "Home tuition is better when a child is shy about asking, has gaps from earlier classes, or cannot spend time on travel. A coaching class can suit a student who enjoys a group and already keeps up in school.",
      },
      {
        q: "Do you have home tutors near me?",
        a: "We match tutors by the distance to your home, across Bangalore. Our busiest areas are Marathahalli, Whitefield, Bellandur and Sarjapur Road. If no tutor can reach you, we offer one-to-one online classes. See [all areas](/areas-we-serve).",
      },
    ],
    related: ["/online-tuition-bangalore", "/areas-we-serve", "/boards", "/about-us"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB],
    service: { serviceType: "Home tuition and online tuition", audience: "Students in Classes 1 to 12 and degree courses", feeClass: "3" },
  },
  {
    path: "/areas-we-serve",
    kind: "hub",
    updated: "2026-12-19",
    linkLabel: "Areas We Serve",
    title: "Home Tuition Areas in Bangalore | Saraswati Tutorials",
    description: "Bangalore areas where Saraswati Tutorials arranges home tutors: Whitefield, Marathahalli, Bellandur, Sarjapur Road, HSR Layout, Koramangala, Jayanagar and more.",
    eyebrow: "Areas we serve",
    h1: "Home Tuition Areas in Bangalore",
    intro: [
      "We arrange home tutors across Bangalore, matching each family with tutors who can reach their home reliably. Our busiest areas are in East Bangalore, around Marathahalli, Whitefield, Bellandur and Sarjapur Road. We also serve central, south and north Bangalore, and Mumbai. Each area page below describes the localities we cover, what families there ask for, and tutor availability.",
    ],
    glance: [
      { label: "Busiest areas", value: "Marathahalli, Whitefield, Bellandur, Sarjapur Road" },
      { label: "Tutor distance", value: "5 to 8 km on the Advance plan, nearest tutor on Elite" },
      ...glanceFees(FEES.primary),
      { label: "Outside these areas", value: "Online one-to-one classes" },
    ],
    sections: [
      { heading: "East Bangalore", links: ["/home-tuition-marathahalli", "/home-tuition-whitefield", "/home-tuition-bellandur", "/home-tuition-sarjapur-road"] },
      { heading: "Central and South Bangalore", links: ["/home-tuition-hsr-layout", "/home-tuition-koramangala", "/home-tuition-indiranagar", "/home-tuition-jayanagar", "/home-tuition-electronic-city"] },
      { heading: "North Bangalore", links: ["/home-tuition-yelahanka"] },
      {
        heading: "Other areas",
        paragraphs: [
          "We also receive enquiries from, and arrange tutors in, JP Nagar, BTM Layout, Hebbal, Malleshwaram, Bannerghatta Road, Kanakapura Road, Vijayanagar and other localities. Tutors are matched by the actual distance to your home, so enquire even if your area isn't listed. If no home tutor can reach you, we offer one-to-one [online tuition](/online-tuition-bangalore) instead. Families in Mumbai can enquire on our [Mumbai site](https://mumbai.saraswatitutorial.com/).",
        ],
      },
      HOW_IT_WORKS,
    ],
    faqs: [],
    related: ["/tuition-services", "/online-tuition-bangalore", "/about-us"],
    crumbs: [HOME_CRUMB, AREAS_CRUMB],
    service: null,
  },
];

export const SEO_PAGE_LIST = [...hubPages, ...subjectPages, ...classBoardPages, ...areaPages];
export const SEO_PAGES = Object.fromEntries(SEO_PAGE_LIST.map((page) => [page.path, page]));
export { AREA_PATHS, ALL_SUBJECTS, CLASS_BOARD_PATHS };

// Every route in routes.js must have content here, and the other way round.
const missing = SEO_PATHS.filter((path) => !SEO_PAGES[path]);
const extra = SEO_PAGE_LIST.map((page) => page.path).filter((path) => !SEO_PATHS.includes(path));
if (missing.length || extra.length) {
  throw new Error(`seo/routes.js and seo/content.js disagree. Missing content: ${missing.join(", ") || "none"}; missing route: ${extra.join(", ") || "none"}`);
}

// Every page a link card can point to
export const LINK_PAGES = { ...SEO_PAGES, ...BOARD_PAGES, [BOARDS_HUB_PATH]: BOARDS_HUB, ...ABOUT_PAGES };
