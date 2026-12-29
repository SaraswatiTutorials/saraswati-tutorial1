// Photos on the About Us pages. about-sign and why-group are Saraswati Tutorials' own pictures. All the
// others are free to use under the Unsplash licence, no credit needed. Where each one came
// from (unsplash.com/photos/<id>):
//   about-home: 88jCpuCJAlw, Aron Thiwanka
//   about-family: a-_1PPjnbUg, Vivek Kumar
//   about-bangalore: HJrZwkwa1ww, Letian Zhang
//   about-mumbai: J4Ui2ch3oRU, Parth Vyas
//   approach-tailor: 6MdNzj3tqzU, Abhishek Shintre
//   approach-tape (menu-approach): _E06YtwC1Jc, Ruslana Naida
//   approach-tutor: 7kfZs8BGDVU, Sushmita Nag
//   approach-online: LkV4zv2ybJM, Yash Parashar
//   (why-group is also the group picture of the home page)
//   why-smile (menu-why): RgDVFbXllVA, Yogendra Singh
//   why-thinking: 1PWvnRm21gg, Dhruv Bhatt
const files = import.meta.glob("../../assets/about/*-*0.webp", { eager: true, import: "default" });
const file = (name, width) => files[`../../assets/about/${name}-${width}.webp`];
// Wide photos come 640 and 1280 wide, upright ones (4:5) 480 and 960
const wide = (name, height, alt) => ({ src: file(name, 1280), srcSet: `${file(name, 640)} 640w, ${file(name, 1280)} 1280w`, width: 1280, height, alt });
const tall = (name, alt) => ({ src: file(name, 960), srcSet: `${file(name, 480)} 480w, ${file(name, 960)} 960w`, width: 960, height: 1200, alt });

export const ABOUT_PHOTOS = {
  "about-home": wide("about-home", 853, "A man writing at a table while a young girl leans on his shoulder to watch"),
  "about-family": tall("about-family", "A mother and her daughter laughing together on a sofa"),
  "about-sign": tall("about-sign", "A girl in a pink lehenga holding a handwritten sign: Saraswati Tutorial. Find the right tutor for a brighter future. All subjects, all classes, online and home tutors. saraswatitutorial.com"),
  "about-bangalore": wide("about-bangalore", 960, "Vidhana Soudha in Bengaluru, with two autorickshaws passing in front"),
  "about-mumbai": wide("about-mumbai", 960, "The Gateway of India in Mumbai, reflected in rainwater"),
  "approach-tailor": tall("approach-tailor", "A tailor with a measuring tape round his neck, standing at his sewing machine"),
  "approach-tutor": tall("approach-tutor", "A young woman in glasses holding a tablet, standing by a lake"),
  "approach-online": wide("approach-online", 960, "A young woman at her desk at home, with a laptop open in front of her"),
  "why-group": wide("why-group", 720, "Smiling students and three teachers outside a school building, holding a banner that says Saraswati Tutorial"),
  "why-smile": tall("why-smile", "A smiling girl with a long plait"),
  "why-thinking": wide("why-thinking", 960, "A boy resting his chin on his hand, deep in thought, with a pencil"),
};
