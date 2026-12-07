# SREEHARI LAND — NEXUS

A cinematic digital universe personal portfolio and full-stack CMS built with **React + Vite**, **Three.js + React Three Fiber**, **Framer Motion**, and **Supabase (PostgreSQL, Auth, Storage)**.

## Architectural Highlights

- **NEXUS Orbital Core (3D Spatial Environment)**: Procedural Three.js / React Three Fiber environment built with titanium, refractive glass, and obsidian materials under studio rim lighting, featuring 4 orbital nodes (*01 Tech Lab*, *02 Creative Dimension*, *03 Achievements*, *04 Connection*).
- **Accessible 2D Index & Reduced Motion**: Built-in `Accessible 2D Index` / `Launch 3D Core` switch, automatic `prefers-reduced-motion` detection, keyboard navigation, and WebGL error boundary fallback.
- **All 13 Portfolio Sections**:
  1. Cinematic NEXUS loading screen
  2. Interactive 3D NEXUS landing environment (`BEYOND THE ORDINARY.`)
  3. About Me (Identity Anchor + editable highlights)
  4. Education
  5. Technical Skills (category filtering + animated proficiency bars)
  6. Projects & Case Studies (interactive Case Study modal)
  7. Internship & Experience
  8. Music & Singing portfolio (audio playback + Web Audio preview fallback)
  9. Video Editing & Filmmaking
  10. Graphic Design portfolio (gallery + lightbox)
  11. Certificates & Achievements
  12. Resume Download (Supabase Storage PDF or dynamic printable fallback)
  13. Contact Form (`contact_messages` table in PostgreSQL)
- **Full Admin CMS Dashboard (`/admin`)**:
  - **Production Security**: Uses Supabase Auth (`supabase.auth.signInWithPassword`) and PostgreSQL RLS policies. Local development credentials (`admin` / `1717`) are strictly gated to `import.meta.env.DEV` when Supabase is unconfigured and are disabled in production builds.
  - Full CRUD for Profile & Highlights, Projects, Skills, Education, Experience, Certificates, Creative Works, Media Storage uploads, Resume PDF uploads, and Contact Inbox management.

## Quick Start

1. **Install dependencies** (requires Node.js 18+):
   ```bash
   npm install
   ```

2. **Run locally**:
   ```bash
   npm run dev
   ```

3. **Connect Supabase (Required for Production)**:
   - Create a project in [Supabase](https://supabase.com).
   - Run `supabase/schema.sql` in the Supabase SQL Editor.
   - Optionally run `supabase/seed.sql` to populate starter records.
   - Create an Admin user in **Authentication -> Users**.
   - Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

4. **Build**:
   ```bash
   npm run build
   ```
