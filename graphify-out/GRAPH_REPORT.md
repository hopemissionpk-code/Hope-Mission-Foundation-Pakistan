# Graph Report - alkhadmit  (2026-10-18)

## Corpus Check
- Corpus is ~2,224 words - fits in a single context window. You may not need a graph.

## Summary
- 88 nodes · 91 edges · 10 communities (9 shown, 1 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.78)
- Token cost: 79,980 input · 0 output

## Community Hubs (Navigation)
- TypeScript Config
- Lint & Package Manifest
- Homepage UI Components
- Next.js Docs & Onboarding
- Dev Dependencies
- Root Layout & Config
- npm Scripts
- Runtime Dependencies
- Starter UI Icons
- Next.js & Vercel Logos

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `scripts` - 5 edges
3. `Next.js Project (create-next-app)` - 4 edges
4. `Getting Started` - 4 edges
5. `next` - 3 edges
6. `Home()` - 3 edges
7. `HeroSlider()` - 3 edges
8. `Next.js Agent Rules` - 3 edges
9. `Development Server (npm run dev, localhost:3000)` - 3 edges
10. `react` - 2 edges

## Surprising Connections (you probably didn't know these)
- `node_modules/next/dist/docs/` --semantically_similar_to--> `Learn More (Next.js docs, tutorial, GitHub)`  [INFERRED] [semantically similar]
  AGENTS.md → README.md
- `Next.js Agent Rules` --conceptually_related_to--> `Next.js Project (create-next-app)`  [INFERRED]
  AGENTS.md → README.md
- `generate-agent-files.js (next dev)` --conceptually_related_to--> `Development Server (npm run dev, localhost:3000)`  [INFERRED]
  AGENTS.md → README.md
- `File Document Icon` --conceptually_related_to--> `Browser Window Icon`  [INFERRED]
  public/file.svg → public/window.svg
- `Browser Window Icon` --conceptually_related_to--> `Globe Icon`  [INFERRED]
  public/window.svg → public/globe.svg

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Local development onboarding flow** — readme_getting_started, readme_dev_server, src_app_page, readme_next_font_geist [INFERRED 0.75]
- **create-next-app Default Starter Assets** — public_file_file_icon, public_globe_globe_icon, public_next_next_js_logo, public_vercel_vercel_logo, public_window_window_icon [INFERRED 0.85]

## Communities (10 total, 1 thin omitted)

### Community 0 - "TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 1 - "Lint & Package Manifest"
Cohesion: 0.14
Nodes (13): eslintConfig, name, private, version, eslint, eslint-config-next, react-dom, tailwindcss (+5 more)

### Community 2 - "Homepage UI Components"
Cohesion: 0.19
Nodes (11): react, footerLinks, Home(), involve, nav, news, programs, SectionTitle() (+3 more)

### Community 3 - "Next.js Docs & Onboarding"
Cohesion: 0.24
Nodes (9): generate-agent-files.js (next dev), node_modules/next/dist/docs/, Next.js Agent Rules, Deploy on Vercel, Development Server (npm run dev, localhost:3000), Getting Started, Learn More (Next.js docs, tutorial, GitHub), next/font with Geist font (+1 more)

### Community 4 - "Dev Dependencies"
Cohesion: 0.22
Nodes (9): devDependencies, eslint, eslint-config-next, tailwindcss, @tailwindcss/turbopack, @types/node, @types/react, @types/react-dom (+1 more)

### Community 5 - "Root Layout & Config"
Cohesion: 0.25
Nodes (4): nextConfig, next, inter, metadata

### Community 6 - "npm Scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, start

### Community 7 - "Runtime Dependencies"
Cohesion: 0.50
Nodes (4): dependencies, next, react, react-dom

### Community 8 - "Starter UI Icons"
Cohesion: 0.67
Nodes (3): File Document Icon, Globe Icon, Browser Window Icon

## Knowledge Gaps
- **13 isolated node(s):** `react-dom`, `@tailwindcss/turbopack`, `@types/node`, `@types/react`, `@types/react-dom` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 61 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Homepage UI Components` to `Lint & Package Manifest`?**
  _High betweenness centrality (0.241) - this node is a cross-community bridge._
- **What connects `react-dom`, `@tailwindcss/turbopack`, `@types/node` to the rest of the system?**
  _13 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `TypeScript Config` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `devDependencies` connect `Dev Dependencies` to `Lint & Package Manifest`?**
  _High betweenness centrality (0.125) - this node is a cross-community bridge._
- **Should `Lint & Package Manifest` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Root Layout & Config` to `Lint & Package Manifest`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._