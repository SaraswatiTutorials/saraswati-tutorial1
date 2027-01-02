// Photos on the Parents pages: from the About, Tutors and Resources pages (where each one came
// from is noted in those files), and two pictures of our own, sign-boy and sign-girl.
import { ABOUT_PHOTOS } from "../about/photos";
import { TUTOR_PHOTOS } from "../tutors/photos";
import { PHOTOS } from "../resources/photos";
import boy600 from "../../assets/parents/sign-boy-600.webp";
import boy1199 from "../../assets/parents/sign-boy-1199.webp";
import girl600 from "../../assets/parents/sign-girl-600.webp";
import girl1199 from "../../assets/parents/sign-girl-1199.webp";

const sign = (small, large, alt) => ({ src: large, srcSet: `${small} 600w, ${large} 1199w`, width: 1199, height: 1312, alt });

export const PARENT_PHOTOS = {
  "sign-boy": sign(boy600, boy1199, "A smiling boy in a yellow T-shirt holding a handwritten sign: Saraswati Tutorial. Find the right tutor for a brighter future. All subjects, all classes, online and home tutors. saraswatitutorial.com"),
  "sign-girl": sign(girl600, girl1199, "A smiling girl in a pink T-shirt holding a handwritten sign: Saraswati Tutorial. Learn, practice, excel. All subjects, all classes, online and home tutors. www.saraswatitutorial.com"),
  "tutor-home": TUTOR_PHOTOS["tutor-home"],
  "tutor-suit": TUTOR_PHOTOS["tutor-suit"],
  "tutor-online": TUTOR_PHOTOS["tutor-online"],
  "about-home": ABOUT_PHOTOS["about-home"],
  "about-family": ABOUT_PHOTOS["about-family"],
  "approach-online": ABOUT_PHOTOS["approach-online"],
  "why-thinking": ABOUT_PHOTOS["why-thinking"],
  "reading-together": PHOTOS["reading-together"],
  "writing-notes": PHOTOS["writing-notes"],
  "quiet-desk": PHOTOS["quiet-desk"],
};
