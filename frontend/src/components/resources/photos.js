// Photos on the Resources pages, all of students and teachers in India.
// All but the two at the end are free to use under the Unsplash licence, no credit needed. Where each one came
// from (unsplash.com/photos/<id>):
//   library: YhfxJpa_Ch0, Praveen Gupta
//   reading-together: lS60IlzkTuU, Rajesh Rajput
//   desk-study: TcKmus54ij0, Swastik Arora
//   writing-notes: mGDUKNkIs6w, Shantanu Kumar
//   blackboard: NsPDiPFTp4c, Nikhita S
//   quiet-desk: NaVcHdClY7A, Shantanu Kumar
//   exam-hall: OcDJhBm8Jnc, Haseeb Modi
//   writing-exam: gfG4lWDw0hE, Anjan
//   topic-tutors: I4lLt9g8i3k, CIMT Hooghly
//   topic-habits: xMYq46yAetM, Swastik Arora
//   topic-exams: OcDJhBm8Jnc, Haseeb Modi (part of exam-hall)
//   topic-parents: a-_1PPjnbUg, Vivek Kumar
//   class-doubts, learn-together: Wikimedia Commons, CC BY-SA 4.0, so they carry a credit
import library640 from "../../assets/resources/library-640.webp";
import library1280 from "../../assets/resources/library-1280.webp";
import readingTogether640 from "../../assets/resources/reading-together-640.webp";
import readingTogether1280 from "../../assets/resources/reading-together-1280.webp";
import deskStudy640 from "../../assets/resources/desk-study-640.webp";
import deskStudy1280 from "../../assets/resources/desk-study-1280.webp";
import writingNotes640 from "../../assets/resources/writing-notes-640.webp";
import writingNotes1280 from "../../assets/resources/writing-notes-1280.webp";
import blackboard640 from "../../assets/resources/blackboard-640.webp";
import blackboard1280 from "../../assets/resources/blackboard-1280.webp";
import quietDesk640 from "../../assets/resources/quiet-desk-640.webp";
import quietDesk1280 from "../../assets/resources/quiet-desk-1280.webp";
import examHall640 from "../../assets/resources/exam-hall-640.webp";
import examHall1280 from "../../assets/resources/exam-hall-1280.webp";
import writingExam640 from "../../assets/resources/writing-exam-640.webp";
import writingExam1280 from "../../assets/resources/writing-exam-1280.webp";
import classDoubts640 from "../../assets/resources/class-doubts-640.webp";
import classDoubts1280 from "../../assets/resources/class-doubts-1280.webp";
import learnTogether640 from "../../assets/resources/learn-together-640.webp";
import learnTogether1280 from "../../assets/resources/learn-together-1280.webp";
import topicTutors from "../../assets/resources/topic-tutors.webp";
import topicHabits from "../../assets/resources/topic-habits.webp";
import topicExams from "../../assets/resources/topic-exams.webp";
import topicParents from "../../assets/resources/topic-parents.webp";

const photo = (small, large, width, height, alt) => ({ src: large || small, srcSet: large ? `${small} 640w, ${large} 1280w` : undefined, width, height, alt });

export const PHOTOS = {
  library: photo(library640, library1280, 1280, 960, "A young woman reading a book at a wooden table in a library"),
  "reading-together": photo(readingTogether640, readingTogether1280, 1280, 960, "Two young girls reading a book together on a park bench"),
  "desk-study": photo(deskStudy640, deskStudy1280, 1280, 853, "Two girls in school uniform reading and writing at a classroom desk"),
  "writing-notes": photo(writingNotes640, writingNotes1280, 1280, 960, "A girl in glasses writing in a large notebook outdoors"),
  blackboard: photo(blackboard640, blackboard1280, 1280, 853, "A schoolgirl writing on a blackboard with chalk"),
  "quiet-desk": photo(quietDesk640, quietDesk1280, 1280, 853, "A student studying alone at a clear table"),
  "exam-hall": photo(examHall640, examHall1280, 1280, 853, "Students writing at separate desks in a bright classroom"),
  "writing-exam": photo(writingExam640, writingExam1280, 1280, 853, "A student in uniform writing on an answer sheet"),
  "topic-tutors": photo(topicTutors, null, 640, 480, "A teacher in a sari helping students at their desks"),
  "topic-habits": photo(topicHabits, null, 640, 480, "Two boys in school uniform working from a textbook"),
  "topic-exams": photo(topicExams, null, 640, 480, "Boys in school uniform writing at their desks in a bright classroom"),
  "topic-parents": photo(topicParents, null, 640, 480, "A mother and her daughter laughing together"),
  "class-doubts": {
    ...photo(classDoubts640, classDoubts1280, 1280, 960, "Students in school uniform listening at their desks, with a teacher standing among them"),
    credit: { by: "Jagseer S Sidhu", page: "https://commons.wikimedia.org/wiki/File:Jagseer_S_Sidhu_teaching_school_students_about_Wikipedia.jpg" },
  },
  "learn-together": {
    ...photo(learnTogether640, learnTogether1280, 1280, 960, "Students in uniform drawing on a whiteboard and working in small groups on the floor"),
    credit: { by: "Wise Droid", page: "https://commons.wikimedia.org/wiki/File:Activity-based_Learning.jpg" },
  },
};
