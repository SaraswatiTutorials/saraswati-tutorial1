// Photos on the Parents pages: the site's own photos, from the About, Tutors and Resources
// pages (where each one came from is noted in those files).
import { ABOUT_PHOTOS } from "../about/photos";
import { TUTOR_PHOTOS } from "../tutors/photos";
import { PHOTOS } from "../resources/photos";

export const PARENT_PHOTOS = {
  "tutor-home": TUTOR_PHOTOS["tutor-home"],
  "tutor-online": TUTOR_PHOTOS["tutor-online"],
  "about-home": ABOUT_PHOTOS["about-home"],
  "about-family": ABOUT_PHOTOS["about-family"],
  "approach-online": ABOUT_PHOTOS["approach-online"],
  "why-thinking": ABOUT_PHOTOS["why-thinking"],
  "reading-together": PHOTOS["reading-together"],
  "writing-notes": PHOTOS["writing-notes"],
  "quiet-desk": PHOTOS["quiet-desk"],
};
