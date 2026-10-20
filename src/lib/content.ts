// All copy comes from the foundation's brochure and approved text.
// shortcut: static content, moves to Prisma (with _ur fields) in the database stage.

export const org = {
  name: "Hope Mission Foundation Pakistan",
  short: "Hope Mission",
  taglineEn: "Protecting Rights, Restoring Hope",
  taglineUr: "تحفظِ انسانیت ... سفرِ امید",
  phone: "0318-0749367",
  email: "hopemissionpk@gmail.com",
  handle: "HopeMissionPK",
  whatsapp: "[WHATSAPP LINK]",
  bank: "[BANK DETAILS]",
};

export const socials = [
  { name: "Facebook", href: "https://facebook.com/HopeMissionPK" },
  { name: "X", href: "https://x.com/HopeMissionPK" },
  { name: "Instagram", href: "https://instagram.com/HopeMissionPK" },
  { name: "YouTube", href: "https://youtube.com/@HopeMissionPK" },
  { name: "LinkedIn", href: "https://linkedin.com/company/HopeMissionPK" },
  { name: "Threads", href: "https://threads.net/@HopeMissionPK" },
];

export const nav = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/structure", label: "Our Structure" },
  { href: "/chapters", label: "City Chapters" },
  { href: "/contact", label: "Contact" },
];

export const whoWeAre =
  "Hope Mission Foundation Pakistan is a *welfare, social, non-political and non-profit organization.* We support the weaker sections of society, protect human rights, train young people, and work to build a *dignified and stable Pakistan.*";

export const belief = "We believe every human being has a right to dignity, safety, opportunity and hope.";

export const mission = "Practical effort to strengthen humanity and Pakistan through service, rights and hope.";
export const vision = "A society where every person can live a safe, dignified and hopeful life.";
export const finalVision =
  "We want to build a strong movement that stands for humanity, justice and hope, from Pakistan to the whole world.";

export const focusAreas = [
  {
    title: "Humanitarian service and welfare",
    text: "We take practical steps to bring ease and hope into the lives of families in need, with ration support, educational assistance and help with basic necessities.",
  },
  {
    title: "Health and protection of life",
    text: "Through free medical camps, blood donation drives and health awareness activities, we work to strengthen emergency response and health awareness in the community.",
  },
  {
    title: "Youth development and skills",
    text: "We help young people become skilled, ethical and responsible citizens through creative, educational and Islamic competitions, skills development programs and training activities.",
  },
  {
    title: "Environment and social reform",
    text: "Tree plantation campaigns, social awareness and positive values help us build a clean, healthy and civilized society.",
  },
  {
    title: "A voice for human rights",
    text: "We stand for the oppressed and speak against injustice, whether in Palestine, Kashmir or anywhere else in the world. We do this responsibly and peacefully, to protect human dignity.",
  },
  {
    title: "Positive social media",
    text: "Young people run our social media. We use it to spread awareness, service and national unity in an informed, constructive way.",
  },
  {
    title: "Strengthening Pakistan",
    text: "We aim to play our part in building a strong, peaceful and stable Pakistan through national unity, responsible citizenship and social improvement.",
  },
];

export const projects = [
  { slug: "palestine", title: "Palestine projects", text: "Relief work through documented partners, plus fundraising campaigns and awareness for Al-Aqsa, Gaza and Kashmir.", photo: "/impact/palestine-food.jpg" },
  { slug: "madrasa-schooling", title: "School education in madrasas", text: "Giving madrasa students access to schooling.", photo: "/impact/madrasa-students.jpeg" },
  { slug: "it-labs", title: "IT labs and computer courses", text: "Computer training for the same students.", photo: "/impact/it-lab.jpeg" },
  { slug: "medical-boxes", title: "Medical boxes", text: "Boxes placed at medical stores so eligible patients can get free medicines.", photo: "/impact/helping-mother.jpeg" },
  { slug: "plantation", title: "Tree plantation", text: "Campaigns for a greener environment.", photo: "/impact/plantation-school.jpeg" },
  { slug: "blood-donation", title: "Blood donation", text: "A donor network, emergency response and blood camps.", photo: "/impact/blood-donation.jpeg" },
  { slug: "fee-support", title: "School fee support", text: "Permanent fee support for eligible children.", photo: "/impact/school-girls.jpeg" },
  { slug: "sewing", title: "Free sewing training", text: "Sewing machines and training for eligible children.", photo: "/impact/sewing.jpeg" },
  { slug: "water-taps", title: "Water taps", text: "Drinking-water taps in Thar and other areas that need them.", photo: "/impact/thar-water.jpg" },
  { slug: "small-business", title: "Small businesses", text: "Helping unemployed people start small businesses.", photo: "/impact/handing-over.jpeg" },
  { slug: "jahez", title: "Dowry (jahez) packages", text: "Gifting a needed item to families who cannot afford it.", photo: "/impact/team-gifts.jpeg" },
];

export const howWeWork = [
  "Transparency, honesty and responsibility in all service.",
  "Practical action and real impact on the ground.",
  "Active inclusion and leadership of young people.",
  "Positive, effective use of social media.",
  "Dignity and respect in serving humanity.",
];

export const values = ["Sincerity", "Transparency", "Unity", "Positive social media", "A voice against oppression"];

export const promise =
  "We serve people without any political, linguistic, religious or national discrimination. We see serving humanity as a way to earn Allah’s pleasure and a moral duty, and we will keep working for a dignified and welfare-minded society, God willing.";

export const structure = {
  founding: [
    { role: "Founder", note: "Vision setter" },
    { role: "Co-Founder", note: "Strategic support" },
  ],
  policy: ["Board of Directors", "Central Shura Council"],
  executive: [
    { role: "President", note: "COO" },
    { role: "General Secretary", note: "" },
  ],
  core: [
    { name: "Finance", items: [] as string[] },
    { name: "Activities", items: ["Welfare", "Free Medical Camps", "Blood Donation", "Plantation", "Skills & Education"] },
  ],
  specialized: ["Human Rights", "Palestine, Gaza & Kashmir Support", "Social Media", "Women"],
  decisionFlow: ["Proposal", "Department Review", "President Approval", "BoD Approval (major cases)", "Shura consultation if required"],
  reporting: ["Weekly meetings", "Monthly reports", "Quarterly review", "Annual impact report"],
};

export const chapter = {
  team: ["President", "General Secretary", "Finance Head", "Activities Head", "Social Media Head", "Women Head"],
  teamSize: "5–7 core team members",
  departments: ["Activities Department", "Finance Team", "Women Wing", "Social Media Team", "Human Rights Team"],
  plan: [
    { week: "Week 1", title: "Setup & Awareness", items: ["Complete the team", "Launch social media pages", "Intro posts"] },
    { week: "Week 2", title: "Volunteer Engagement", items: ["Volunteer registration", "Team meeting", "A small social media campaign"] },
    { week: "Week 3", title: "First Activity", items: ["Ration drive", "Blood donation", "Plantation", "Full coverage (videos + photos)"] },
    { week: "Week 4", title: "Review & Growth", items: ["Prepare the report", "Collect team feedback", "Plan the next month"] },
  ],
  checklist: ["Core team selected", "Approval from central", "Team social media pages", "First meeting done", "30-day plan ready"],
  monthly: ["1 welfare activity", "1 social media campaign", "1 awareness program", "1 human rights activity"],
};

// SAMPLE FIGURES for design preview only — replace with verified numbers from the foundation before launch.
export const impactIsSample = true;
export const impact = [
  { icon: "home", value: "12,450", label: "Families Supported" },
  { icon: "package", value: "8,320", label: "Ration Packs" },
  { icon: "droplet", value: "3,150", label: "Blood Donors" },
  { icon: "heart", value: "142", label: "Free Medical Camps" },
  { icon: "sprout", value: "25,600", label: "Trees Planted" },
  { icon: "waves", value: "310", label: "Water Taps Installed" },
  { icon: "book", value: "1,240", label: "Madrasa Students in School" },
  { icon: "laptop", value: "860", label: "IT Lab Trainees" },
  { icon: "scissors", value: "420", label: "Sewing Machines Given" },
  { icon: "store", value: "185", label: "Small Businesses Started" },
  { icon: "users", value: "2,300", label: "Volunteers" },
  { icon: "pin", value: "18", label: "City Chapters" },
] as const;

// Real photos from the foundation's drives, in public/impact/.
export const impactPhotos = [
  { title: "Road Iftar Gifts", src: "/impact/road-iftar.jpeg" },
  { title: "Ramadan Iftar Dinner", src: "/impact/iftar-dinner.jpeg" },
  { title: "Tree Plantation Drive", src: "/impact/plantation.jpeg" },
  { title: "Students Plant Trees", src: "/impact/school-students.jpeg" },
  { title: "Young Green Hands", src: "/impact/school-girls.jpeg" },
  { title: "Community Plantation", src: "/impact/community-plantation.jpeg" },
  { title: "Our Volunteers", src: "/impact/helping-mother.jpeg" },
  { title: "One Child, One Plant", src: "/impact/one-child-one-plant.jpeg" },
];
