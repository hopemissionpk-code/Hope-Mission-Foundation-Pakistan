// All copy comes from the foundation's brochure and approved text.
// shortcut: static content, moves to Prisma (with _ur fields) in the database stage.

export const org = {
  name: "Hope Mission Foundation Pakistan",
  short: "Hope Mission",
  taglineEn: "Protecting Rights, Restoring Hope",
  taglineUr: "تحفظِ انسانیت ۔۔۔ سفرِ امید",
  phone: "0318-0749367",
  email: "hopemissionpk@gmail.com",
  handle: "HopeMissionPK",
  whatsapp: "[WHATSAPP LINK]",
  membershipForm: "/join/member",
  groundTeamForm: "/join/volunteer?department=Activities%20Department",
  socialMediaForm: "/join/volunteer?department=Social%20Media%20Team",
  bank: "UBL 0282303225126",
  // Mobile wallets shown on the donate section.
  wallets: [
    { name: "Easypaisa", holder: "Ayesha Tufail", number: "+92 318 0749367" },
    { name: "JazzCash", holder: "Ayesha Tufail", number: "0308 1184908" },
  ],
};

export const socials = [
  { name: "Facebook", href: "https://www.facebook.com/share/1BCTioQRgF/" },
  { name: "Instagram", href: "https://www.instagram.com/hopemissionpk" },
  { name: "X", href: "https://x.com/HopeMissionPK" },
  { name: "YouTube", href: "https://youtube.com/@hopemissionfoundationoffical" },
  { name: "TikTok", href: "https://www.tiktok.com/@hopemissionpak" },
];

export const nav = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/ongoing-projects", label: "Ongoing Projects" },
  { href: "/blood-donation", label: "Blood Donation" },
  { href: "/structure", label: "Our Structure" },
  { href: "/chapters", label: "City Chapters" },
  { href: "/get-involved", label: "Get Involved" },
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

// Goal and raised are in PKR. shortcut: sample figures, replace with verified amounts (see projectAmountsAreSample).
export const projectAmountsAreSample = true;

// Where a project link goes: blood donation has its own page, the rest a section of /projects.
export const projectHref = (slug: string) => (slug === "blood-donation" ? "/blood-donation" : `/projects#${slug}`);

export const projects = [
  { slug: "palestine", title: "Palestine projects", text: "Relief work through documented partners, plus fundraising campaigns and awareness for Al-Aqsa, Gaza and Kashmir.", goal: 5000000, raised: 3200000, photo: "/impact/palestine-food.jpg", details: ["We stand with the people of Palestine, Gaza and Kashmir who are living through war, displacement and loss. Our role is to raise funds and channel relief only through documented, trusted partners who can deliver food, medicine and essentials to those in need.", "Alongside relief, we run awareness campaigns about Al-Aqsa and the human rights of affected communities, so that more people understand the crisis and are moved to help.", "You can help by donating to our relief appeals, sharing our awareness campaigns, and joining our events. Every contribution is passed on only through partners we have verified."] },
  { slug: "madrasa-schooling", title: "School education in madrasas", text: "Giving madrasa students access to schooling.", goal: 1500000, raised: 640000, photo: "/impact/madrasa-students.jpeg", details: ["Many madrasa students never get the chance to study regular school subjects. This project brings formal schooling into madrasas, so students can learn subjects such as English, mathematics and science alongside their religious education.", "By opening this path, we hope to give these children more choices for further study and future work, and help them take a fuller part in society.", "Your support can cover teachers, books and classroom supplies. Volunteers who can teach a subject for a few hours a week are also warmly welcome."] },
  { slug: "it-labs", title: "IT labs and computer courses", text: "Computer training for the same students.", goal: 2500000, raised: 1100000, photo: "/impact/it-lab.jpeg", details: ["Building on the schooling project, we aim to set up IT labs where the same students can learn basic computer skills, from typing and office software to using the internet safely.", "Digital skills open doors to higher education and modern jobs. Our goal is to make sure students from modest backgrounds are not left behind in a digital world.", "Donations of computers, furniture or internet costs help us set up and run each lab. If you have IT skills, you can also volunteer as a trainer."] },
  { slug: "medical-boxes", title: "Medical boxes", text: "Boxes placed at medical stores so eligible patients can get free medicines.", goal: 800000, raised: 520000, photo: "/impact/helping-mother.jpeg", details: ["Many patients cannot afford the medicines their doctors prescribe. We place medical boxes at partner medical stores, so that eligible patients can collect the medicines they need free of charge.", "Each case is verified before support is given, and the boxes are restocked through donations, so help reaches the people who need it most.", "A single donation can help keep a box stocked for many patients. Medical stores and pharmacists who want to host a box are welcome to contact us."] },
  { slug: "plantation", title: "Tree plantation", text: "Campaigns for a greener environment.", goal: 300000, raised: 210000, photo: "/impact/plantation-school.jpeg", details: ["Pakistan faces rising heat, pollution and climate change. Our tree plantation campaigns bring students, volunteers and local communities together to plant trees in schools, streets and public spaces.", "Beyond planting, we encourage people to care for each tree and spread awareness about protecting the environment for future generations.", "You can sponsor saplings, join a plantation drive, or invite us to plant trees at your school, college or neighbourhood."] },
  { slug: "blood-donation", title: "Blood donation", text: "A donor network, emergency response and blood camps.", goal: 400000, raised: 150000, photo: "/impact/blood-donation.jpeg", details: ["Patients with thalassemia, accident victims and mothers in childbirth often need blood urgently. We are building a network of volunteer donors who can respond quickly in an emergency.", "We also organise blood donation camps and awareness drives to encourage more people to become regular, voluntary donors.", "Register as a donor, host a blood camp at your institution, or help us spread the word. One donation can save more than one life."] },
  { slug: "fee-support", title: "School fee support", text: "Permanent fee support for eligible children.", goal: 1200000, raised: 780000, photo: "/impact/school-girls.jpeg", details: ["Some children are forced to leave school simply because their families cannot pay the fees. This project provides ongoing fee support for eligible children, so their education is not interrupted.", "Every case is verified, and support continues as long as the need remains, giving children the stability to finish their studies.", "Sponsoring one child's fees for a year is one of the most direct ways to change a life. You can also contribute any amount towards the shared fee fund."] },
  { slug: "sewing", title: "Free sewing training", text: "Sewing machines and training for eligible children.", goal: 900000, raised: 430000, photo: "/impact/sewing.jpeg", details: ["Sewing is a practical skill that can become a steady source of income. We provide sewing machines and free training, so learners can make and mend clothes for their families and others.", "The project focuses especially on young women and deserving families, helping them build independence and contribute to their household income.", "Your donation can buy a sewing machine or fund a training course. Skilled tailors can also volunteer to teach."] },
  { slug: "water-taps", title: "Water taps", text: "Drinking-water taps in Thar and other areas that need them.", goal: 2000000, raised: 1350000, photo: "/impact/thar-water.jpg", details: ["In Thar and other dry areas, families often walk long distances for drinking water. We aim to install water taps close to where people live, so clean water is within reach.", "Easier access to water saves time, improves health and lets children, especially girls, spend more time in school.", "Each donation goes towards installing and maintaining taps. You can fund a full tap or contribute towards one with others."] },
  { slug: "small-business", title: "Small businesses", text: "Helping unemployed people start small businesses.", goal: 1500000, raised: 500000, photo: "/impact/handing-over.jpeg", details: ["Many people want to work but lack the money to get started. This project helps unemployed people set up small businesses, such as a stall, a cart or a home-based trade.", "Alongside the initial support, we offer guidance so each business can grow and become a lasting source of dignified income.", "You can fund a start-up kit for a family, or volunteer as a mentor to share business know-how."] },
  { slug: "jahez", title: "Dowry (jahez) packages", text: "Gifting a needed item to families who cannot afford it.", goal: 1000000, raised: 620000, photo: "/impact/team-gifts.jpeg", details: ["For many families, the cost of wedding essentials becomes a heavy burden. We gift a needed household item to deserving families who cannot afford it, so a daughter's wedding can go ahead with dignity.", "Support is given quietly and respectfully, after verifying each family's need.", "You can gift a specific item, such as a bed, cupboard or kitchen set, or contribute towards a package for a family in need."] },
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

// Photos live in public/team/<slug>.jpeg; tier is the row in the team hierarchy (1 = top).
export const team = [
  { tier: 1, name: "Ayesha Tufail", role: "Founder & President", photo: "/team/ayesha-tufail.jpeg", message: "Leading Hope Mission with one belief: every person deserves dignity, opportunity and hope." },
  { tier: 2, name: "Hafiz Rooman Khalid", role: "Vice President", photo: "/team/hafiz-rooman-khalid-portrait.jpeg", message: "Supporting our leadership and teams so every plan turns into real help for people in need." },
  { tier: 1, name: "Hafiz Talha Abubakar", role: "Co-Founder & General Secretary", photo: "/team/hafiz-talha-abubakar-portrait.jpeg", message: "Keeping our work organized, our records clear and every chapter connected to the mission." },
  { tier: 3, name: "Huzaifa Iqbal", role: "Joint Secretary", photo: "/team/huzaifa-iqbal.jpeg", message: "Coordinating meetings, documentation and follow-ups so nothing we promise is left undone." },
  { tier: 3, name: "Esha Fatima", role: "Finance Secretary", photo: "/team/esha-fatima.jpeg", message: "Every rupee is a trust. I make sure donations are recorded honestly and reach the people they are meant for." },
  { tier: 3, name: "Hanan Ahmed", role: "Information Secretary & Social Media Head", photo: "/team/hanan-ahmed.jpeg", message: "Sharing our work truthfully and using social media as a voice for kindness and the oppressed." },
  { tier: 4, name: "Roheena Shehbaz", role: "Activity Head", photo: "/team/roheena-shehbaz.jpeg", message: "Planning and running our welfare, medical, blood donation and plantation activities on the ground." },
  { tier: 4, name: "Abdullah Tufail", role: "Office Crises Manager", photo: "/team/abdullah-tufail.jpeg", message: "Ready to respond when a crisis hits, so families get help quickly and in an organized way." },
  { tier: 4, name: "Ubaid Ur Rehman", role: "Media Advisor", photo: "/team/ubaid-ur-rehman.jpeg", message: "Guiding how we tell our story, so our message reaches more hearts and inspires more volunteers." },
];

export const structure = {
  decisionFlow: [
    { title: "Proposal", text: "A member or chapter puts forward an idea or a need.", icon: "message" },
    { title: "Department Review", text: "The relevant department checks the need, cost and plan.", icon: "users" },
    { title: "President Approval", text: "The President reviews and approves the plan.", icon: "flag" },
    { title: "BoD Approval", text: "Major cases go to the Board of Directors.", icon: "book" },
    { title: "Shura Consultation", text: "The Central Shura Council is consulted if required.", icon: "heart" },
  ],
  reporting: ["Weekly meetings", "Monthly reports", "Quarterly review", "Annual impact report"],
};

export const chapter = {
  whatIs: "Suppose you want to build a Hope Mission Foundation team in Peshawar. That team becomes the Peshawar Chapter. It carries out welfare activities, fundraising and human rights awareness in its own city.",
  steps: [
    { title: "Build your team", text: "Select at least 5–7 responsible people for roles like President, General Secretary, Finance Head, Activities Head, Social Media Head and Women Head.", icon: "users" },
    { title: "Get central approval", text: "Send your city's name, team members and work plan to the central team. Launch the official chapter only after approval.", icon: "flag" },
    { title: "Recruit volunteers", text: "Bring people in through a Google Form or WhatsApp, and divide them into different departments.", icon: "megaphone" },
    { title: "Hold the first meeting", text: "Brief everyone on the foundation's vision, mission, responsibilities and the plan for the first 30 days.", icon: "message" },
    { title: "Start welfare work", text: "In the first month, run a ration drive, blood donation, tree plantation or another welfare activity. Prepare photos, videos and a report.", icon: "heart" },
  ],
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
  monthly: ["1 welfare activity", "1 social media campaign", "1 awareness program", "1 human rights activity", "A monthly report to the central team"],
  quotes: [
    { text: "One city. A few committed hearts. That is all it takes to light hope for hundreds of families.", by: "Hope Mission Foundation" },
    { text: "Somewhere in your city, a child is waiting for a book, a mother for a meal, a patient for a drop of blood. Be the one who answers.", by: "Hope Mission Foundation" },
    { text: "Whoever saves one life, it is as if he has saved all of mankind.", by: "Qur’an 5:32" },
  ],
  reportNote: "The report covers your activities, volunteers, funds and results. Every chapter also spreads awareness about human rights issues in Palestine, Gaza and Kashmir.",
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

// Ways to give for each cause, shown as choices on the hero donation card.
export const donateOptions: Record<string, string[]> = {
  general: ["Zakat", "Sadaqah", "Ration pack"],
  iftar: ["Iftar for one family", "Road iftar stall", "Water and dates"],
  palestine: ["Food pack", "Medical aid", "Emergency relief"],
  "blood-donation": ["Blood camp", "Donor screening", "Thalassemia support"],
  "water-taps": ["Water tap", "Hand pump", "Water tank"],
  "madrasa-schooling": ["School books", "Student fees", "Uniform"],
  plantation: ["Plant a tree", "Tree drive", "Saplings"],
};

// Every cause people can give to, as listed in the footer and the hero donation card.
export const donationTypes = [
  "General Welfare",
  "Road Iftar",
  ...["palestine", "blood-donation", "water-taps", "madrasa-schooling", "plantation"].map(
    (slug) => projects.find((p) => p.slug === slug)!.title,
  ),
];

// Every cause the donate page accepts, keyed by slug for links like /donate?project=water-taps.
export const donationCauses = [
  { slug: "general", title: "General Welfare", photo: "/impact/help.jpeg" },
  { slug: "road-iftar", title: "Road Iftar", photo: "/impact/iftar-roadside.jpeg" },
  ...projects.map(({ slug, title, photo }) => ({ slug, title, photo })),
];

// How a donor can pay; the account details for each are in org.bank and org.wallets.
export const donationMethods = ["UBL bank transfer", "Easypaisa", "JazzCash", "Cash to our team"] as const;

// Smallest and largest amount (PKR) one receipt can record.
export const MIN_DONATION = 100;
export const MAX_DONATION = 10_000_000;

// Departments people can apply to join (public forms and admin filters).
export const departments = ["Activities Department", "Finance Team", "Women Wing", "Social Media Team", "Human Rights Team"];
