/** A brand or organisation shown in the moving strip. */
export interface Client {
  /** Kept in the list but not shown on the site, and not counted. */
  hidden?: boolean;
  name: string;
  /**
   * Address of the brand's logo, shown on a white disc beside the name. With none, the
   * disc carries one stand-in logo.
   */
  logo?: string;
}

// The logos are cut from the projects themselves; those of public bodies come from their
// published emblems.
const logo = (file: string) => `/clients/${file}.webp`;

export const clients: Client[] = [
  { name: "Hysam Travel", logo: logo("hysam-travel") },
  { name: "Toptalla", logo: logo("toptalla") },
  { name: "Nour Maternity Hospital", logo: logo("nour-maternity-hospital") },
  { name: "Egyptian Red Crescent", logo: logo("egyptian-red-crescent") },
  { name: "SUDU International Logistics", logo: logo("sudu") },
  { name: "Giza Governorate", logo: logo("giza-governorate") },
  { name: "Arab Center for Law Awareness", logo: logo("arab-center-for-law-awareness") },
  { name: "Al-Futtaim Technologies", logo: logo("al-futtaim-technologies") },
  { name: "Judges' Club", logo: logo("judges-club") },
  { name: "Arab League", logo: logo("arab-league") },
  { name: "Abyat", logo: logo("abyat") },
  { name: "Ministry of Youth and Sports", logo: logo("ministry-of-youth-and-sports") },
  { name: "Giza Sea Scouts", logo: logo("giza-sea-scouts") },
  { name: "UNICEF", logo: logo("unicef") },
  // The string art panel in the set of Noor, Mostafa Hosny's programme (2023 to 2024).
  { name: "ON TV", logo: logo("on-tv") },
  { name: "Advanced Contracting Technologies", logo: logo("act") },
  { name: "Ain Shams University", logo: logo("ain-shams-university") },
  // The poster of Hello Again.
  { name: "Academy of Arts", logo: logo("academy-of-arts") },
  { name: "6th of October Club", logo: logo("6th-of-october-club") },
  { name: "Cairo University Rovers", logo: logo("cairo-university-rovers") },
  { name: "Nasij", logo: logo("nasij") },
  { name: "Appetite", logo: logo("appetite") },
  { name: "Daffodil", logo: logo("daffodil") },
  { name: "4 Seconds Water Sports", logo: logo("4-seconds-water-sports") },
  { name: "DesEngin", logo: logo("desengin") },
  { name: "The Bee Honey", logo: logo("the-bee-honey") },
  { name: "Crunchy's", logo: logo("crunchys") },
  { name: "Tola Arts", logo: logo("tola-arts") },
  { name: "Sweet Center", logo: logo("sweet-center") },
  { name: "Arabesque", logo: logo("arabesque") },
  { name: "Helwan Engineering Rovers", logo: logo("helwan-engineering-rovers") },
  { name: "Kera Store", logo: logo("kera-store") },
  { name: "Vegan Burger", logo: logo("vegan-burger") },
  { name: "Helwan University", logo: logo("helwan-university") },
  { name: "Vigor Zone", logo: logo("vigor-zone") },
  // The marketplace the owner works on as a maker.
  { name: "e3mel", logo: logo("e3mel") },
  { name: "Egyptian Sea Scouts", logo: logo("egyptian-sea-scouts") },
  // The posters of The Women's Parliament.
  { name: "Giza Culture Palace", logo: logo("giza-culture-palace") },
  { name: "Campfire", logo: logo("campfire") },
  { name: "Misr Baladna Scout Group", logo: logo("misr-baladna-scout-group") },
  { name: "Cairo University", logo: logo("cairo-university") },
  { name: "Scout of Law", logo: logo("scout-of-law") },
  { name: "Noras", logo: logo("noras") },
  { name: "Cairo Commerce Rovers", logo: logo("cairo-commerce-rovers") },
  { name: "Mansaf & Seliq", logo: logo("mansaf-seliq") },
  { name: "Kemet Crafts", logo: logo("kemet-crafts") },
  { name: "OCTA Studio", logo: logo("octa-studio") },
  { name: "Muhammed Sabry", logo: logo("muhammed-sabry") },
  { name: "Ibtekr Club", logo: logo("ibtekr-club") },
  { name: "Digital Helpers Club", logo: logo("digital-helpers-club") },
];
