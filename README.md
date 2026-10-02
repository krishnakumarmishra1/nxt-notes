# 🚀 NXT Notes - The Ultimate Full-Stack Productivity App

![NXT Notes Banner]<img width="1908" height="907" alt="banner" src="https://github.com/user-attachments/assets/e23852a7-c114-4203-a146-291986c660e1" />


**NXT Notes** is a feature-rich, enterprise-grade note-taking application inspired by the best aspects of Google Keep and Notion. Built with modern web technologies, it offers a seamless, native-like experience across desktop and mobile devices with advanced customization, cloud synchronization, and robust security.

🔗 **[Live Demo: Experience NXT Notes Here](https://nxt-notes.vercel.app/)**

---

## ✨ Key Features

### 🛡️ Core & Security
*   **Secure Authentication:** User sign-up and login powered by Supabase Auth.
*   **Cloud Sync & Auto-Save:** Type and click away. Notes are automatically saved to the cloud in real-time.
*   **Row Level Security (RLS):** Bulletproof PostgreSQL security policies ensuring users can only access their own data.

### 🎨 Advanced Theming & UI/UX
*   **Glassmorphism UI:** Modern, translucent design language with smooth backdrop-blur effects.
*   **Dynamic Theme Engine:** Apply solid colors or mix custom linear gradients for app backgrounds and individual notes.
*   **Typography Gallery:** Choose from 20+ premium Google Fonts with live hover previews.
*   **Custom Note Shapes:** Break the grid with creative card shapes (Rounded, Torn Paper, Leaf, Cut Corner).

### 📝 Productivity Power-Ups
*   **Version History:** Automatically tracks edits. View past versions and restore them with a single click.
*   **Smart Checklists:** Convert any text note into a functional to-do list instantly.
*   **Image Compression:** Client-side image compression (via `browser-image-compression`) reducing 5MB+ images to <500KB before uploading to Supabase Storage, optimizing database load and performance.
*   **Organization:** Archive notes to hide them from the main view, or send them to the **Trash** (Recycle Bin) for soft deletion.
*   **Smart Labels:** Categorize notes effortlessly with custom tags and filter them via the responsive sidebar.

### 📱 Native Mobile Experience
*   **Edge-to-Edge Modals:** Full-screen editing experience on mobile devices.
*   **Smart Toolbar:** Bottom-anchored floating pill toolbar on mobile for ergonomic access.
*   **Hardware Back-Button Support:** Modals intercept the browser/phone back button to auto-save and close gracefully.

---

## 🛠️ Tech Stack

**Frontend:**
*   React.js (Vite)
*   Tailwind CSS (Styling & Animations)
*   Lucide / Custom SVGs (Icons)

**Backend as a Service (BaaS):**
*   **Supabase**
    *   PostgreSQL Database
    *   Authentication
    *   Storage (Buckets for images)
    *   Row Level Security (RLS)

**Utilities:**
*   `browser-image-compression` (Performance optimization)

---

## 🚀 Getting Started (Local Setup)

Want to run this project locally? Follow these steps:

### 1. Clone the repository
```bash
git clone (https://github.com/krishnakumarmishra1/nxt-notes)
cd nxt-notes

2. Install dependencies

npm install

3. Environment Variables

Create a .env file in the root directory and add your Supabase credentials:

VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

4. Database Setup (Supabase)

Run the following schema in your Supabase SQL Editor to create the necessary
tables and policies:

CREATE TABLE public.notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text default '',
  content text default '',
  color text default '#ffffff',
  bg_image_url text default null,
  image_url text default null,
  font_family text default 'font-sans',
  text_color text default '#111827',
  frame_style text default 'shape-rounded',
  labels text[] default '{}',
  is_pinned boolean default false,
  is_checklist boolean default false,
  checklist_items jsonb default '[]'::jsonb,
  edit_history jsonb default '[]'::jsonb,
  is_archived boolean default false,
  is_trashed boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Enable RLS
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

-- Create Policies
CREATE POLICY "Users can fully manage their own notes" 
ON public.notes FOR ALL TO authenticated 
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

(Ensure to create a public storage bucket named note-images as well).

5. Run the app

npm run dev

👨‍💻 Developed By

[Krishna Kumar Mishra]
Full-Stack Developer
[Linkedin Profile - www.linkedin.com/in/krishna-kumar-mishra-b9164a389] | [GitHub Profile Link - https://github.com/krishnakumarmishra1]

If you liked this project, don't forget to give it a ⭐!


