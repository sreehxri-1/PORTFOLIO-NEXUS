-- ============================================================================
-- SREEHARI LAND — Initial Seed Data
-- Run after schema.sql to populate starter portfolio records in Supabase.
-- ============================================================================

insert into public.profiles (
  full_name, park_title, headline, subheadline, bio, location, email, availability, social_links, highlights
) values (
  'Sreehari',
  'SREEHARI LAND',
  'Full-Stack Software Engineer, 3D Web Designer & Creative Technologist',
  'Welcome to an architectural theme park of interactive engineering, cinema, vocal craft, and visual design.',
  'I build expressive, resilient web applications where systems engineering meets cinematic storytelling. Across full-stack software architecture, interactive 3D web spaces, filmmaking, music, and graphic design, every discipline feeds the next—turning complex ideas into memorable, accessible digital experiences.',
  'Bengaluru, India',
  'hello@sreehariland.dev',
  'Available for Full-Stack & Creative Technology Opportunities',
  '{"github":"https://github.com/","linkedin":"https://linkedin.com/","youtube":"https://youtube.com/","instagram":"https://instagram.com/","behance":"https://behance.net/"}'::jsonb,
  '[{"label":"Engineering Pavilions","value":"12+"},{"label":"Creative Productions","value":"30+"},{"label":"Stack Depth","value":"Full-Stack + 3D"},{"label":"Design Ethos","value":"Accessible & Fast"}]'::jsonb
);

insert into public.education (institution, degree, field_of_study, start_year, end_year, grade, location, highlights, sort_order) values
('National Institute of Technology', 'B.Tech in Computer Science & Engineering', 'Distributed Systems, Human-Computer Interaction & Graphics', '2021', '2025', '8.9 / 10 CGPA', 'India', '["Led the university Web & Creative Media Guild","Built interactive 3D campus tour and student portal","Published capstone work on real-time collaborative WebGL interfaces"]'::jsonb, 1),
('Senior Secondary Academy', 'Higher Secondary Certificate (Science & Mathematics)', 'Physics, Chemistry, Mathematics & Computer Science', '2019', '2021', '96.4%', 'India', '["Top 1% academic distinction in Computer Science","Directed annual cultural film festival aftermovies"]'::jsonb, 2);

insert into public.skills (name, category, proficiency, years_experience, featured, sort_order) values
('React & Vite', 'Frontend', 94, '3+ yrs', true, 1),
('JavaScript (ES2024)', 'Frontend', 95, '4+ yrs', true, 2),
('Three.js & React Three Fiber', '3D & Motion', 88, '2+ yrs', true, 3),
('Framer Motion', '3D & Motion', 90, '2+ yrs', true, 4),
('CSS Architecture & Design Systems', 'Frontend', 93, '4+ yrs', true, 5),
('PostgreSQL & Supabase', 'Backend & Cloud', 89, '2+ yrs', true, 6),
('Node.js & REST / Edge APIs', 'Backend & Cloud', 86, '3+ yrs', true, 7),
('Vercel & CI/CD Pipelines', 'Backend & Cloud', 88, '3+ yrs', false, 8),
('DaVinci Resolve & Premiere Pro', 'Creative Suite', 91, '4+ yrs', true, 9),
('Figma & Brand Identity', 'Creative Suite', 90, '3+ yrs', true, 10),
('Logic Pro / Vocal Production', 'Creative Suite', 85, '3+ yrs', false, 11);

insert into public.projects (
  title, slug, tagline, category, attraction_name, summary, problem_statement, architecture_notes, outcome_metrics, tech_stack, live_url, repo_url, featured, sort_order
) values
(
  'Lumina Stage — Spatial Concert & Media Platform',
  'lumina-stage',
  'WebGL venue previewer paired with real-time ticketing and backstage CMS',
  '3D Web & Full-Stack',
  'Skywheel Observatory',
  'An interactive 3D concert hall explorer allowing visitors to inspect stage sightlines, acoustics zones, and dynamic lighting cues directly in the browser.',
  'Event attendees struggled to judge stage visibility from flat 2D seating charts, leading to high support volume and slow booking conversion.',
  'Built with React Three Fiber instanced geometry for 2,400 seats, level-of-detail camera presets, and Supabase Realtime seat locking backed by PostgreSQL transactions.',
  'Reduced asset payload under 1.8 MB, maintained 60 FPS on mid-tier laptops, and improved simulated checkout completion by 38%.',
  '["React","Three.js","React Three Fiber","Supabase","PostgreSQL","Framer Motion"]'::jsonb,
  'https://example.com/lumina-stage',
  'https://github.com/',
  true,
  1
),
(
  'FrameCraft Studio — Collaborative Video Review Timeline',
  'framecraft-studio',
  'Frame-accurate browser critique workspace for editors and directors',
  'SaaS & Media Tech',
  'Cinema Pavilion',
  'A cloud-synced video review tool enabling directors, colorists, and sound designers to drop timecode-pinned notes directly onto high-bitrate dailies.',
  'Traditional email and chat feedback loops forced editors to scrub manually through timelines, causing missed revisions and version confusion.',
  'Implemented HTML5 Media Source buffering, keyboard-first J/K/L shuttle controls, PostgreSQL row-level access control, and signed Supabase Storage URLs.',
  'Cut revision turnaround by 52% across 14 student and indie short-film productions.',
  '["React","Vite","Supabase Auth","Supabase Storage","PostgreSQL","CSS Grid"]'::jsonb,
  'https://example.com/framecraft',
  'https://github.com/',
  true,
  2
),
(
  'PulseGrid — Distributed Telemetry & Alerting Engine',
  'pulsegrid-telemetry',
  'Low-latency operational dashboard with anomaly replay and SLA tracking',
  'Systems & Cloud',
  'Velocity Coaster',
  'Full-stack observability dashboard visualizing service health, latency percentiles, and deployment regression markers in real time.',
  'Engineering teams needed a unified view tying frontend Core Web Vitals directly to backend database query spikes.',
  'Designed partitioned PostgreSQL time-series rollups, lightweight edge ingestion endpoints, and responsive SVG sparklines with zero layout shift.',
  'Handled 12k+ synthetic events/min with sub-120ms p95 dashboard query latency.',
  '["JavaScript","Node.js","PostgreSQL","Supabase","Edge Functions","Vite"]'::jsonb,
  'https://example.com/pulsegrid',
  'https://github.com/',
  true,
  3
);

insert into public.experiences (role, company, employment_type, location, start_date, end_date, is_current, summary, achievements, tech_used, sort_order) values
(
  'Full-Stack Software Engineering Intern',
  'Aether Interactive Labs',
  'Internship',
  'Bengaluru (Hybrid)',
  'May 2024',
  'Aug 2024',
  false,
  'Engineered interactive frontend modules and Supabase-backed content pipelines for client product launches.',
  '["Architected a reusable design token system reducing UI bundle duplication by 28%","Optimized 3D product viewer initialization with lazy chunking and progressive textures","Automated media upload validation and metadata indexing in PostgreSQL"]'::jsonb,
  '["React","Three.js","Supabase","PostgreSQL","Framer Motion"]'::jsonb,
  1
),
(
  'Creative Technologist & Lead Editor',
  'Studio Prism Collective',
  'Freelance',
  'Remote',
  'Jan 2023',
  'Present',
  true,
  'Partnered with independent musicians, startups, and cultural festivals to deliver brand films, launch websites, and visual identities.',
  '["Directed and edited 15+ commercial and narrative short-form films","Designed cohesive campaign identities spanning motion graphics, posters, and web experiences","Delivered end-to-end audio mixing and vocal production for acoustic releases"]'::jsonb,
  '["DaVinci Resolve","Figma","React","Vite","Logic Pro"]'::jsonb,
  2
);

insert into public.creative_works (discipline, title, subtitle, role, year, duration_or_format, description, tools_or_tags, featured, sort_order) values
('music', 'Midnight Ferris (Acoustic Session)', 'Original Vocal Arrangement', 'Lead Vocals & Acoustic Production', '2025', '03:42 • Studio Session', 'An intimate twilight vocal piece layered with warm acoustic harmonics, ambient park chimes, and subtle analog tape saturation.', '["Vocals","Arrangement","Logic Pro","Spatial Mix"]'::jsonb, true, 1),
('music', 'Monsoon Echoes (Live Unplugged)', 'Indie Soul Cover & Rearrangement', 'Vocalist & Harmony Director', '2024', '04:10 • Live Take', 'Rearranged contemporary melody featuring three-part vocal harmonies and minimalist electric piano accompaniment.', '["Live Vocals","Harmony","Audio Mixing"]'::jsonb, true, 2),
('film', 'Neon Midway — Short Documentary', 'Official Festival Selection', 'Director, Cinematographer & Colorist', '2025', '06:18 • 4K Anamorphic', 'A visual poem capturing night-shift artisans, carnival lights, and kinetic sound design across city fairgrounds.', '["DaVinci Resolve","Color Grading","Sound Design","4K"]'::jsonb, true, 1),
('film', 'Velocity Launch Film', 'Product Storytelling Reel', 'Lead Editor & Motion Designer', '2024', '01:45 • Commercial Edit', 'Rhythmic kinetic typography and match-cut editing built to unveil a developer-first cloud platform.', '["Premiere Pro","After Effects","Rhythm Edit"]'::jsonb, true, 2),
('design', 'Starlight Carnival Identity System', 'Brand & Poster Series', 'Brand & Visual Designer', '2025', 'Identity • Print & Digital', 'Art-deco meets futuristic neon typography system crafted for an annual music and technology showcase.', '["Figma","Typography","Art Direction","Poster"]'::jsonb, true, 1),
('design', 'Chronicle UI — Editorial Design System', 'Visual Language & Packaging', 'Design Systems Lead', '2024', 'Design Tokens • 40+ Components', 'High-contrast editorial component library pairing serif display headings with razor-sharp technical grids.', '["Figma","Design Tokens","Illustration"]'::jsonb, true, 2);

insert into public.certificates (title, issuer, issue_date, category, credential_id, credential_url, description, sort_order) values
('AWS Certified Cloud Practitioner', 'Amazon Web Services', '2024', 'Cloud & Architecture', 'AWS-CCP-2024-SL', 'https://aws.amazon.com/certification/', 'Validated cloud architecture fundamentals, IAM security boundaries, storage tiers, and scalable deployment patterns.', 1),
('Meta Front-End Developer Professional Certificate', 'Coursera / Meta', '2023', 'Software Engineering', 'META-FE-90812', 'https://coursera.org/', 'Comprehensive specialization covering modern React architecture, accessibility (WCAG), state management, and UI engineering.', 2),
('Best Cinematography & Edit — National Campus Film Fest', 'Indie Frame Collective', '2024', 'Achievement & Award', 'NCFF-2024-01', 'https://example.com/', 'First place recognition for visual storytelling, pacing, and color grading on the short film Neon Midway.', 3);
