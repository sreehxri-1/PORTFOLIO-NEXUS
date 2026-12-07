# SREEHARI LAND

A cinematic, amusement-park-inspired personal portfolio and full-stack CMS built with **React + Vite**, **Three.js + React Three Fiber**, **Framer Motion**, and **Supabase (PostgreSQL, Auth, Storage)**.

## Architectural Highlights

- **3D Amusement Park Navigation (Not a Game)**: Interactive Three.js / React Three Fiber park plaza featuring 7 themed pavilions (*Grand Gateway*, *Skywheel Observatory*, *Velocity Coaster*, *Clockwork Promenade*, *Starlight Amphitheater*, *Hall of Trophies*, and *Ticket Booth*). Clicking or hovering any pavilion focuses the camera and navigates smoothly to the corresponding section.
- **Accessible 2D Park Map & Reduced Motion**: Built-in toggle (`Accessible 2D Map` / `Launch 3D Park`), automatic `prefers-reduced-motion` detection, keyboard navigation, and a WebGL error boundary fallback.
- **All 13 Portfolio Sections**:
  1. Cinematic loading screen
  2. Interactive 3D amusement park landing page
  3. About Me
  4. Education
  5. Technical Skills (category filtering + animated bars)
  6. Projects & Case Studies (interactive Case Study modal)
  7. Internship & Experience
  8. Music & Singing portfolio (interactive audio player + Web Audio preview fallback)
  9. Video Editing & Filmmaking
  10. Graphic Design portfolio (gallery + lightbox)
  11. Certificates & Achievements
  12. Resume Download (Supabase Storage PDF or dynamic printable fallback)
  13. Contact Form (writes to `contact_messages` in PostgreSQL)
- **Full Admin CMS Dashboard (`/admin`)**:
  - Protected by Supabase Auth (or instant Local Demo Mode when `.env` is unconfigured)
  - Full CRUD for Profile, Projects, Skills, Education, Experience, Certificates, Creative Works, Media Storage uploads, Resume PDF uploads, and Contact Inbox management.

## Quick Start

1. **Install dependencies** (requires Node.js 18+):
   ```bash
   npm install
   ```

2. **Run locally** (works immediately in Showcase Demo Mode without Supabase keys):
   ```bash
   npm run dev
   ```

3. **Connect Supabase**:
   - Create a project in [Supabase](https://supabase.com).
   - Run `supabase/schema.sql` in the Supabase SQL Editor.
   - Optionally run `supabase/seed.sql` to populate starter records.
   - Create an Admin user in **Authentication -> Users**.
   - Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

4. **Deploy to Vercel**:
   - Push to GitHub and import into Vercel.
   - Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables.
   - `vercel.json` is pre-configured for SPA routing (`/admin`) and immutable asset caching.
