# Graph Report - alkhadmit  (2026-10-20)

## Corpus Check
- 48 files · ~252,110 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .ico 1, .css 1)

## Summary
- 207 nodes · 380 edges · 10 communities
- Extraction: 86% EXTRACTED · 12% INFERRED · 2% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.84)
- Token cost: 290,103 input · 0 output

## Community Hubs (Navigation)
- Campaigns & Partner Orgs
- Site Pages & Routing
- Package & Lint Config
- Home Page & Content
- TypeScript Config
- Layout, Fonts & Icons
- Health & Education Photos
- Relief & Brand Messaging
- Project Docs
- Dev Toolchain

## God Nodes (most connected - your core abstractions)
1. `Hope Mission Foundation` - 22 edges
2. `Eyebrow()` - 16 edges
3. `compilerOptions` - 16 edges
4. `PageIntro()` - 15 edges
5. `Button()` - 15 edges
6. `next` - 14 edges
7. `Tree Plantation Campaign` - 13 edges
8. `PhotoSlot()` - 10 edges
9. `Volunteers` - 10 edges
10. `Home()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `Protecting Rights, Restoring Hope Banner` --conceptually_related_to--> `Hope Mission Foundation Logo (hands, sapling, crescent and star)`  [AMBIGUOUS]
  public/image1.png → public/logo.png
- `Palestine Food Distribution Photo (children receiving pasta, UNRWA)` --conceptually_related_to--> `Hope Mission Foundation`  [AMBIGUOUS]
  public/impact/palestine-food.jpg → public/logo.png
- `Ration Sack Delivered to Home (photo)` --conceptually_related_to--> `Hope Mission Foundation`  [AMBIGUOUS]
  public/impact/ration-delivery.jpeg → public/logo.png
- `Restoring Hope Photo (girl studying on boat in flooded area)` --conceptually_related_to--> `Hope Mission Foundation`  [INFERRED]
  public/impact/restoring-hope.jpg → public/logo.png
- `School Students Plantation Participation` --conceptually_related_to--> `Madrasa Education`  [AMBIGUOUS]
  public/impact/plant-a-tree.jpeg → public/mudrasa.jpeg

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Local development onboarding flow** — readme_getting_started, readme_dev_server, src_app_page, readme_next_font_geist [INFERRED 0.75]
- **Hope Mission program imagery (blood, education, Palestine, Thar water)** — public_blood_donation_blood_bag_photo, public_mudrasa_quran_students_photo, public_standwithplastine_gaza_food_distribution_photo, public_thar_water_pump_photo, concept_hope_mission_foundation [INFERRED 0.75]
- **Hope Mission brand messaging (logo, motto, focus areas, tagline)** — public_logo_hope_mission_logo, public_image1_service_rights_hope_motto, public_image1_focus_areas, public_image1_stronger_pakistan_tagline [INFERRED 0.65]
- **Hope Mission Impact Gallery Images** — public_impact_blood_donation, public_impact_madrasa_students, public_impact_palestine_food, public_impact_thar_water, public_impact_restoring_hope [INFERRED 0.85]
- **Hope Mission Program Areas** — concept_blood_donation_campaign, concept_madrasa_education, concept_palestine_relief, concept_thar_water_project, concept_hope_mission_foundation [INFERRED 0.85]
- **Road Iftar Gift joint project partner organizations** — concept_road_iftar_gift, concept_hope_mission_foundation, concept_al_islah_welfare, concept_team_aafia, concept_tehreek_talaba_ahlehadith [EXTRACTED 1.00]
- **Petrol-station roadside iftar distribution photo set** — public_impact_iftar_roadside_image, public_impact_road_iftar_image, public_impact_team_road_iftar_image, concept_road_iftar_gift [INFERRED 0.85]
- **Tree plantation campaign photo set** — public_impact_community_plantation_photo, public_impact_one_child_one_plant_photo, public_impact_plant_a_tree_photo, public_impact_plantation_ground_photo, concept_tree_plantation_campaign [INFERRED 0.85]
- **Shajarkari Muhim joint event by Hope Mission and Tehreek Talaba Ahle Hadith** — public_impact_plantation_ground_shajarkari_muhim_banner, concept_hope_mission_foundation, concept_tehreek_talaba_ahlehadith, public_impact_one_child_one_plant_photo, public_impact_plantation_ground_photo [EXTRACTED 1.00]
- **Shajarkari Muhim co-organized by Hope Mission Foundation, Team Afia Pakistan and Wisdom Tree Education** — concept_hope_mission_foundation, concept_team_aafia, concept_wisdom_tree_education, concept_tree_plantation_campaign [EXTRACTED 1.00]
- **Tree plantation impact photo set** — public_impact_plantation_school_photo, public_impact_plantation_team_photo, public_impact_plantation_photo, public_impact_students_plant_photo [INFERRED 0.85]
- **Joint Ramadan Iftar Program by Three Welfare Organizations** — concept_hope_mission_foundation, public_impact_volunteers_noor_ul_faqeer_welfare_foundation, concept_al_islah_welfare, concept_ramadan_iftar_drive [EXTRACTED 1.00]

## Communities (10 total, 0 thin omitted)

### Community 0 - "Campaigns & Partner Orgs"
Cohesion: 0.09
Nodes (39): Al-Islah Welfare, Hope Mission Foundation, Ramadan Iftar Drive, Road Iftar Gift (روڈ افطار گفٹ) Joint Project, Team Aafia, Tehreek Talaba Ahl-e-Hadith, Thar Water Project, Tree Plantation Campaign (+31 more)

### Community 1 - "Site Pages & Routing"
Cohesion: 0.15
Nodes (26): nextConfig, next, About(), Chapters(), metadata, Contact(), metadata, GetInvolved() (+18 more)

### Community 2 - "Package & Lint Config"
Cohesion: 0.08
Nodes (24): eslintConfig, dependencies, next, react, react-dom, sharp, name, private (+16 more)

### Community 3 - "Home Page & Content"
Cohesion: 0.13
Nodes (21): react, metadata, focusIcons, heroPhotos, houseColors, rise(), slides, CountUp() (+13 more)

### Community 4 - "TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 5 - "Layout, Fonts & Icons"
Cohesion: 0.19
Nodes (13): manrope, metadata, nastaliq, RootLayout(), Icon(), paths, involve, SiteFooter() (+5 more)

### Community 6 - "Health & Education Photos"
Cohesion: 0.15
Nodes (13): Blood Donation Campaign, Madrasa Education, Blood Donation Photo (donor arm and blood bag), Focus Areas: Welfare, Health, Education, Environment, Human Rights, Blood Donation Photo (donor arm and filled blood bag), CPD Blood Bag, Madrasa Students Photo (boys in prayer caps reading Quran), Quran Study (+5 more)

### Community 7 - "Relief & Brand Messaging"
Cohesion: 0.18
Nodes (12): Palestine Relief, Ration Distribution, Protecting Rights, Restoring Hope Banner, Service | Rights | Hope (Khidmat, Huqooq, Umeed) Motto, Stronger Pakistan, Brighter Future Tagline, Palestine Food Distribution Photo (children receiving pasta, UNRWA), Community Kitchen Hot Meal Distribution, UNRWA (watermark) (+4 more)

### Community 8 - "Project Docs"
Cohesion: 0.24
Nodes (9): generate-agent-files.js (next dev), node_modules/next/dist/docs/, Next.js Agent Rules, Deploy on Vercel, Development Server (npm run dev, localhost:3000), Getting Started, Learn More (Next.js docs, tutorial, GitHub), next/font with Geist font (+1 more)

### Community 9 - "Dev Toolchain"
Cohesion: 0.22
Nodes (9): devDependencies, eslint, eslint-config-next, tailwindcss, @tailwindcss/turbopack, @types/node, @types/react, @types/react-dom (+1 more)

## Ambiguous Edges - Review These
- `Protecting Rights, Restoring Hope Banner` → `Hope Mission Foundation Logo (hands, sapling, crescent and star)`  [AMBIGUOUS]
  public/image1.png · relation: conceptually_related_to
- `Hope Mission Foundation` → `Iftar Dinner for Children (photo)`  [AMBIGUOUS]
  public/impact/iftar-dinner.jpeg · relation: conceptually_related_to
- `Hope Mission Foundation` → `Palestine Food Distribution Photo (children receiving pasta, UNRWA)`  [AMBIGUOUS]
  public/impact/palestine-food.jpg · relation: conceptually_related_to
- `Hope Mission Foundation` → `Ration Sack Delivered to Home (photo)`  [AMBIGUOUS]
  public/impact/ration-delivery.jpeg · relation: conceptually_related_to
- `Madrasa Education` → `School Students Plantation Participation`  [AMBIGUOUS]
  public/impact/plant-a-tree.jpeg · relation: conceptually_related_to
- `Madrasa Education` → `Young Hands: Schoolgirls Holding Potted Plants (photo)`  [AMBIGUOUS]
  public/impact/young-hands.jpeg · relation: conceptually_related_to
- `Plantation Team Photo (volunteers planting sapling at school courtyard)` → `Al-Esdaar (co-branded banner partner)`  [AMBIGUOUS]
  public/impact/plantation-team.jpeg · relation: references

## Knowledge Gaps
- **26 isolated node(s):** `react-dom`, `sharp`, `@tailwindcss/turbopack`, `@types/node`, `@types/react` (+21 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 82 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `Site Pages & Routing` to `Package & Lint Config`, `Home Page & Content`, `Layout, Fonts & Icons`?**
  _High betweenness centrality (0.132) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `Hope Mission Foundation` (e.g. with `Blood Donation Campaign` and `Madrasa Education`) actually correct?**
  _`Hope Mission Foundation` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `react-dom`, `sharp`, `@tailwindcss/turbopack` to the rest of the system?**
  _26 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Campaigns & Partner Orgs` be split into smaller, more focused modules?**
  _Cohesion score 0.0931174089068826 - nodes in this community are weakly interconnected._
- **Why does `Hope Mission Foundation` connect `Campaigns & Partner Orgs` to `Health & Education Photos`, `Relief & Brand Messaging`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Protecting Rights, Restoring Hope Banner` and `Hope Mission Foundation Logo (hands, sapling, crescent and star)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Hope Mission Foundation` and `Iftar Dinner for Children (photo)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._