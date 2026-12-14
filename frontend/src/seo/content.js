// Content of the subject, class, board, online, area, hub and About pages.
// Rendered by pages/SeoPage.jsx, prerendered to static HTML at build time
// (scripts/prerender.mjs) and summarised in /llms.txt and /sitemap.xml.
//
// Every fact here comes from the product (enquiry form options, plans, fee engine)
// or from the enquiries and tutor profiles received so far. Keep it that way:
// no invented numbers, schools, reviews or promises. In paragraphs, [text](/path)
// becomes a link.
import { feeFrom, rupees } from "./fees.js";
import { SEO_PATHS } from "./routes.js";

export const CONTENT_UPDATED = "2026-12-10";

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
        heading: "How maths classes are taught",
        paragraphs: [
          "The tutor starts by finding where your child is losing marks: a weak concept from an earlier class, careless working, or not enough practice. Each class then follows the school's chapter order: the concept is explained, worked through with examples, and practised until your child can solve problems without help.",
          "For board classes, practice moves to previous years' papers and sample papers, under time limits, well before the exams. On the Advance and Elite plans the tutor also sets regular tests, and the results are shared with you.",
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
        heading: "How chemistry classes are taught",
        paragraphs: [
          "Physical chemistry is taught like maths: concept, worked examples, then numericals until the method is automatic. Inorganic chemistry is organised into trends and tables, so it is learned rather than crammed. Organic chemistry is built around reaction mechanisms, conversion charts and distinguishing tests, and is revisited regularly, because students forget it fastest.",
          "In board years, the tutor moves to previous years' papers and sample papers. On the Advance and Elite plans, regular tests show you how your child is doing.",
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
        heading: "How biology classes are taught",
        paragraphs: [
          "Tutors teach from the prescribed textbook (NCERT for CBSE), turning each chapter into flowcharts, labelled diagrams and short notes that are easy to revise. Diagram practice is part of every chapter, because diagrams carry marks in every board. Regular recall questions keep earlier chapters fresh.",
          "For students also aiming for NEET, a thorough command of the NCERT textbook is the base. Mention it in your enquiry and we will look for a tutor with entrance-exam experience.",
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
    ],
    related: ["/chemistry-home-tuition-bangalore", "/class-12-tuition-bangalore", "/icse-tuition-bangalore", "/online-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "Biology Home Tuition", path: "/biology-home-tuition-bangalore" }],
    service: { serviceType: "Biology home tuition", audience: "Students in Classes 9 to 12", feeClass: "10" },
  },
  {
    path: "/english-tuition-bangalore",
    kind: "subject",
    linkLabel: "English Tuition",
    title: "English Tuition in Bangalore | Grammar, Writing & Literature",
    description: `English tuition in Bangalore for Classes 1–12: grammar, writing and literature for every board, plus spoken English. Home or online, from ${FEES.primary} a month.`,
    eyebrow: "Subject tuition",
    h1: "English Tuition in Bangalore",
    intro: [
      "After maths and science, English is the subject parents ask us about most. Some students need grammar and writing to stop costing them marks. Others need help with the prescribed literature, and others want to speak more confidently. Our English tutors teach one-to-one at home or online, from Class 1 to Class 12.",
    ],
    glance: [
      { label: "Classes", value: "1 to 12, plus spoken English" },
      { label: "Boards", value: "CBSE, ICSE / ISC, IGCSE, IB, State Board" },
      ...glanceFees(FEES.primary),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "What English tuition covers",
        list: [
          "Grammar and vocabulary: tenses, voice, reported speech, sentence structure, and words in context.",
          "Reading: unseen passages, inference questions and summary writing.",
          "Writing: letters, notices, emails, reports, articles, essays and stories, in the formats each board marks.",
          "Literature: the prose, poetry and drama prescribed for your child's class and board, with character, theme and extract-based questions.",
          "Spoken English: pronunciation, fluency and confidence for presentations and everyday conversation.",
        ],
      },
      {
        heading: "How English classes are taught",
        paragraphs: [
          "Younger students build reading habits, phonics, handwriting and sentence formation. Older students practise answer writing: the tutor marks their work the way a board examiner would, and shows exactly where marks are lost. Literature is discussed, not just summarised, so students can handle any question on a chapter.",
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
        q: "Can an English tutor help with ICSE English Language and Literature?",
        a: "Yes. ICSE has separate Language and Literature papers. Tutors practise composition, letter writing and comprehension for the first, and the prescribed prose, poetry and drama for the second.",
      },
      {
        q: "Is English tuition available for primary classes?",
        a: `Yes. For Classes 1 to 5, tutors work on reading, phonics, grammar and writing. Home tuition for Classes 1 to 5 starts from ${FEES.primary} a month.`,
      },
    ],
    related: ["/maths-home-tuition-bangalore", "/icse-tuition-bangalore", "/cbse-tuition-bangalore", "/class-10-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "English Tuition", path: "/english-tuition-bangalore" }],
    service: { serviceType: "English tuition", audience: "Students in Classes 1 to 12", feeClass: "3" },
  },
];

// Class, board and online pages ----------------------------------------------------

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
    path: "/cbse-tuition-bangalore",
    kind: "board",
    linkLabel: "CBSE Tuition",
    title: "CBSE Home Tuition in Bangalore | Class 1–12 CBSE Tutors",
    description: `CBSE home tutors in Bangalore for Classes 1–12: NCERT-based teaching, board exam practice and regular tests, at home or online. From ${FEES.primary} a month.`,
    eyebrow: "Board-wise tuition",
    h1: "CBSE Home Tuition in Bangalore",
    intro: [
      "CBSE is the board most of our Bangalore families follow: about two in three students in the enquiries we receive study in CBSE schools. CBSE tutors on our panel teach from the NCERT textbooks your child uses at school, and prepare them for the board exams in Class 10 and Class 12.",
    ],
    glance: [
      { label: "Classes", value: "1 to 12" },
      { label: "Textbooks", value: "NCERT and NCERT Exemplar" },
      ...glanceFees(FEES.primary),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "How CBSE tutors teach",
        paragraphs: [
          "Teaching follows the NCERT textbook chapter by chapter, because CBSE board questions are built around it. Once a concept is clear, students practise in-text and end-of-chapter questions, then exemplar problems, then board-pattern questions. These include the competency-based, case-based and assertion–reason questions that now make up a growing share of CBSE papers.",
        ],
      },
      {
        heading: "CBSE subjects",
        paragraphs: [
          "The subjects parents ask for most are [Mathematics](/maths-home-tuition-bangalore), Science, [English](/english-tuition-bangalore), Kannada, [Physics](/physics-home-tuition-bangalore), Social Science, Hindi and [Chemistry](/chemistry-home-tuition-bangalore). For Classes 11 and 12 we also arrange tutors for [Biology](/biology-home-tuition-bangalore), Accountancy, Business Studies, Economics and Computer Science.",
        ],
      },
      {
        heading: "CBSE board years",
        paragraphs: [
          "For [Class 10](/class-10-tuition-bangalore) and [Class 12](/class-12-tuition-bangalore), the tutor plans the year so the syllabus finishes with time to spare for sample papers, previous years' papers and pre-board practice. Internal assessment, practicals and project work are planned for too, so they don't eat into revision.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Do CBSE tutors follow the NCERT textbooks?",
        a: "Yes. CBSE board questions are based on NCERT, so tutors teach from the NCERT textbook first, then add exemplar problems and board-pattern practice.",
      },
      {
        q: "Do you have CBSE tutors for primary classes?",
        a: `Yes. Classes 1 to 5 are among the most common requests we get. Home tuition for Classes 1 to 5 starts from ${FEES.primary} a month.`,
      },
      {
        q: "Is CBSE tuition priced differently from ICSE?",
        a: "No. CBSE, ICSE and State Board tuition cost the same for the same class, plan and schedule. IGCSE and IB cost more.",
      },
    ],
    related: ["/icse-tuition-bangalore", "/class-10-tuition-bangalore", "/maths-home-tuition-bangalore", "/areas-we-serve"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "CBSE Tuition", path: "/cbse-tuition-bangalore" }],
    service: { serviceType: "CBSE home tuition", audience: "CBSE students in Classes 1 to 12", feeClass: "3" },
  },
  {
    path: "/icse-tuition-bangalore",
    kind: "board",
    linkLabel: "ICSE Tuition",
    title: "ICSE & ISC Home Tuition in Bangalore | Saraswati Tutorials",
    description: `ICSE and ISC home tutors in Bangalore for Classes 1–12: the detailed CISCE syllabus, science papers and English Literature. From ${FEES.primary} a month.`,
    eyebrow: "Board-wise tuition",
    h1: "ICSE and ISC Home Tuition in Bangalore",
    intro: [
      "ICSE (up to Class 10) and ISC (Classes 11 and 12) are known for a detailed syllabus, long answers and a strong focus on English. ICSE is the second most common board among our Bangalore families, after CBSE. Our ICSE tutors know the CISCE pattern and teach one-to-one at home or online.",
    ],
    glance: [
      { label: "Classes", value: "1 to 10 (ICSE), 11 and 12 (ISC)" },
      { label: "Exam body", value: "CISCE" },
      ...glanceFees(FEES.primary),
      MODE_FACT,
    ],
    sections: [
      {
        heading: "What makes ICSE different, and how tutors handle it",
        list: [
          "Separate science papers from Class 9: [Physics](/physics-home-tuition-bangalore), [Chemistry](/chemistry-home-tuition-bangalore) and [Biology](/biology-home-tuition-bangalore) are each taught with their own depth and practice.",
          "Two English papers: English Language (composition, letters, comprehension, grammar) and Literature (prescribed prose, poetry and drama). [English tuition](/english-tuition-bangalore) covers both.",
          "Detailed answers: students practise writing complete, well-structured answers, not one-line responses.",
          "Internal assessment: most subjects include project work, and tutors help plan it so it doesn't collide with exam preparation.",
        ],
      },
      {
        heading: "ICSE and ISC subjects",
        paragraphs: [
          "Tutors are available for [Mathematics](/maths-home-tuition-bangalore), Physics, Chemistry, Biology, English, Hindi, Kannada, History and Civics, Geography, and Computer Applications, and for ISC Science and Commerce subjects in Classes 11 and 12.",
        ],
      },
      PLANS_SECTION,
    ],
    faqs: [
      {
        q: "Is ICSE tuition more expensive than CBSE tuition?",
        a: `No. ICSE, ISC and CBSE tuition cost the same for the same class, plan and schedule. For example, Class 10 home tuition starts from ${FEES.class10} a month on either board.`,
      },
      {
        q: "Do you have ISC tutors for Class 11 and 12?",
        a: "Yes, for ISC Science (Physics, Chemistry, Maths, Biology, Computer Science) and Commerce (Accounts, Commerce, Economics).",
      },
      {
        q: "Can a tutor help with ICSE project work?",
        a: "Tutors can guide your child on the subject content and planning of their projects. The work itself should be your child's own, as the school requires.",
      },
    ],
    related: ["/cbse-tuition-bangalore", "/english-tuition-bangalore", "/class-10-tuition-bangalore", "/physics-home-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB, { name: "ICSE Tuition", path: "/icse-tuition-bangalore" }],
    service: { serviceType: "ICSE and ISC home tuition", audience: "ICSE and ISC students in Classes 1 to 12", feeClass: "3" },
  },
  {
    path: "/online-tuition-bangalore",
    kind: "mode",
    linkLabel: "Online Tuition",
    title: "Online Tuition Classes in Bangalore | One-to-One Tutors",
    description: `Live one-to-one online tuition with Bangalore tutors for Classes 1–12 and all boards, about 30% cheaper than home tuition. Class 10 from ${FEES.class10Online} a month.`,
    eyebrow: "Online tuition",
    h1: "Online Tuition Classes in Bangalore",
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
    related: ["/class-10-tuition-bangalore", "/class-12-tuition-bangalore", "/maths-home-tuition-bangalore", "/areas-we-serve"],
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
const CLASS_BOARD_PATHS = classBoardPages.map((page) => page.path);

const hubPages = [
  {
    path: "/tuition-services",
    kind: "hub",
    linkLabel: "All Tuition Services",
    title: "Tuition Services in Bangalore: Subjects, Classes & Boards",
    description: `Saraswati Tutorials tuition services in Bangalore: subjects, Classes 1–12 and degree courses, every board, at home or online. From ${FEES.primary} a month.`,
    eyebrow: "Tuition services",
    h1: "Home Tuition Services in Bangalore",
    intro: [
      "Saraswati Tutorials arranges one-to-one tutors for school and college students in Bangalore, at home or online. Use this page to find the subject, class or board you need. Each page explains what the tutor covers, how classes run, and what they cost.",
    ],
    glance: [
      { label: "Classes", value: "1 to 12 and degree courses" },
      { label: "Boards", value: "CBSE, ICSE / ISC, IGCSE, IB, State Board, NIOS" },
      ...glanceFees(FEES.primary),
      SCHEDULE_FACT,
    ],
    sections: [
      { heading: "Subjects", paragraphs: ["Tutors are available for school and college subjects, from maths and the sciences to languages, commerce and computer science. The most requested have their own pages:"], links: ALL_SUBJECTS },
      {
        heading: "Classes and boards",
        paragraphs: [
          `We cover every class from 1 to 12 and degree courses. Home tuition starts from ${FEES.primary} a month for Classes 1 to 5, ${FEES.class6} for Class 6, ${FEES.class10} for Class 10, ${FEES.class12} for Class 12 and ${FEES.degree} for degree courses (CBSE, ICSE or State Board). IGCSE and IB cost more, and online classes about 30% less.`,
        ],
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
    faqs: [],
    related: ["/areas-we-serve", "/about-us", "/online-tuition-bangalore"],
    crumbs: [HOME_CRUMB, SERVICES_CRUMB],
    service: null,
  },
  {
    path: "/areas-we-serve",
    kind: "hub",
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
  {
    path: "/about-us",
    kind: "about",
    linkLabel: "About Saraswati Tutorials",
    title: "About Saraswati Tutorials | Home Tuition in Bangalore",
    description: "About Saraswati Tutorials, a home and online tuition service in Bangalore and Mumbai: how we find and verify tutors, our plans, and how to contact us.",
    eyebrow: "About us",
    h1: "About Saraswati Tutorials",
    intro: [
      "Saraswati Tutorials (“Beyond Tuition”) is a tuition service that matches school and college students with private tutors for one-to-one classes, at home or online. We work in Bangalore, where most of our families and tutors are, and in Mumbai.",
      "We are not a coaching centre with batches. Each student has their own tutor, chosen for the student's class, board, subjects, location and timings, and for the preferences parents tell us about.",
    ],
    glance: [
      { label: "Cities", value: "Bangalore and Mumbai" },
      { label: "Classes", value: "1 to 12 and degree courses" },
      { label: "Boards", value: "CBSE, ICSE / ISC, IGCSE, IB, State Board, NIOS" },
      { label: "Contact", value: "+91 89044 57689 · support@saraswatitutorial.com" },
    ],
    sections: [
      {
        heading: "What we do",
        paragraphs: [
          "Parents tell us what their child needs. We find tutors who teach that subject and board and can reach the family's home (or teach online), share the shortlisted tutors' profiles, and arrange a demo class. Once classes begin, we stay involved: attendance and topics are logged, tests are set according to the plan, and we arrange a replacement if a tutor isn't the right fit.",
        ],
        links: ["/tuition-services", "/areas-we-serve"],
      },
      {
        heading: "How we choose tutors",
        list: [
          "Tutors apply through our [tutor verification form](/tutor-verification) with their qualifications, subjects, boards, the areas they can travel to and their teaching experience.",
          "Each profile is reviewed before a tutor is offered to parents. Depending on the plan, tutors are background-verified with a government ID and education certificates.",
          "Tutors sign a tutor agreement with Saraswati Tutorials before their first class with a student.",
          "After the demo class, we ask parents for feedback on the tutor before regular classes are confirmed.",
        ],
      },
      PLANS_SECTION,
      {
        heading: "Support for parents and students",
        paragraphs: [
          "Parents get access to the Parents Portal, which shows class dates, the topics covered and an attendance log for every class. If a class is missed with 24 hours' notice, the team helps arrange a replacement class. Questions go to our support team by phone, WhatsApp or email.",
        ],
      },
      {
        heading: "Contact Saraswati Tutorials",
        paragraphs: [
          "Phone and WhatsApp: +91 89044 57689 and +91 90411 57689. Email: support@saraswatitutorial.com. To request a tutor, fill in the [parent enquiry form](/parent-enquiry). To join our panel, use the [tutor verification form](/tutor-verification). Our [Terms & Conditions](/terms-conditions), [Privacy Policy](/privacy-policy) and [Disclaimer](/disclaimer) explain how the service works.",
        ],
      },
    ],
    faqs: [],
    related: ["/tuition-services", "/areas-we-serve", "/online-tuition-bangalore"],
    crumbs: [HOME_CRUMB, { name: "About Us", path: "/about-us" }],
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

export const linkLabel = (path) => SEO_PAGES[path]?.linkLabel || path;
