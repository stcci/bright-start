# BrightStart Project — Comprehensive Analysis, Scope & Requirements Specification

**Document Version:** 1.0  
**Project Name:** BrightStart Learning Management System (LMS) & STEM Education Portal  
**Target Domain:** Public Basic Education — STEM Teacher Training & Monitoring (Western Region, Ghana)  
**Repository Snapshot:** 236 files (182 PHP files, 7 CSS files, 2 HTML files, 1 SQL dump, 41 media assets) | ~65,185 lines of code & markup | 14 MySQL tables

---

## Table of Contents

1. [Executive Summary & Project Overview](#1-executive-summary--project-overview)
2. [Project Scope](#2-project-scope)
3. [Stakeholders & Role Analysis](#3-stakeholders--role-analysis)
4. [System Architecture & Technical Stack](#4-system-architecture--technical-stack)
5. [Database Schema & Data Model](#5-database-schema--data-model)
6. [Modules & Features Breakdown](#6-modules--features-breakdown)
7. [Requirements Specification](#7-requirements-specification)
   - 7.1 [Business Requirements (BR)](#71-business-requirements-br)
   - 7.2 [User Requirements (UR)](#72-user-requirements-ur)
   - 7.3 [Functional Requirements (FR)](#73-functional-requirements-fr)
   - 7.4 [Non-Functional Requirements (NFR)](#74-non-functional-requirements-nfr)
   - 7.5 [System & Infrastructure Requirements (SR)](#75-system--infrastructure-requirements-sr)
8. [Technical Audit: Security, Bugs & Architectural Debt](#8-technical-audit-security-bugs--architectural-debt)
9. [Prioritized Remediation & Modernization Roadmap](#9-prioritized-remediation--modernization-roadmap)

---

## 1. Executive Summary & Project Overview

The **BrightStart Portal** is a custom PHP & MySQL Learning Management System (LMS), Monitoring & Evaluation (M&E) dashboard, and public outreach website built for the **Bright Start Project** — a 3-year public education transformation initiative in Ghana's Western Region sponsored by the **Jubilee and TEN Oil & Gas Partners** and implemented by the **Sekondi-Takoradi Chamber of Commerce & Industry (STCCI)**.

The initiative is built around **three strategic pillars**:
1. **Teacher Capacity Building** — Continuous professional development (CPD) in modern STEM pedagogies via structured online courses, video lessons, and assessments.
2. **Teaching & Learning Materials (TLMs)** — Digital lesson resources, downloadable attachments, and STEM activity guides.
3. **Infrastructural Support** — Renovation and equipping of classrooms and science spaces across beneficiary schools.

The web platform serves two major functions:
- **Public Outreach Portal:** Showcases the project's mission, partners, interactive 7-district/14-school map, FAQs, and public event photo gallery (`index.html`, `gallery/`).
- **Role-Based Internal LMS & M&E Portal:** Provides six role-partitioned portals (`admin/`, `RD/`, `DD/`, `SISO/`, `headteacher/`, `teacher/`) for course authoring, sequential video learning with anti-cheat enforcement, MCQ & theory quizzing, classroom STEM evidence uploading, login/completion analytics, and organization-wide group messaging.

---

## 2. Project Scope

### 2.1 In-Scope Capabilities (Current System)
- **Public Information & Engagement:**
  - Landing page with program overview, 3 pillars, impact metrics (3 years, 7 districts, 14 schools, 1,000+ students), partner showcase, interactive district/school map with modal photo previews, and accordion FAQs.
  - Public photo gallery organized by albums with cover thumbnails and a keyboard/swipe-enabled lightbox.
- **Authentication & Role Routing:**
  - Centralized email/password authentication (`loginpage.php`) with bcrypt password verification, login timestamp logging (`user_logins`), and role-based landing redirection.
- **LMS Content Authoring (Admin):**
  - Creation and editing of a 3-level curriculum hierarchy (`modules` → `courses` → `lessons`), uploading video lessons and file attachments as database BLOBs, and authoring 5 multiple-choice questions + 1 theory question per lesson.
- **Learner Experience (SISO, STEM-Coordinator, Headteacher, Teacher):**
  - Personal progress dashboard with completion doughnut chart and completed/incomplete course lists.
  - Sequential lesson unlocking, anti-cheat video player (95% watch completion, seek-blocking, playback speed lock, tab-switch pause), inline PDF/attachment viewing & downloading, and automated MCQ scoring (≥ 4/5 to complete lesson) + theory answer submission.
- **Classroom STEM Evidence Repository:**
  - Upload of classroom demonstration videos/documents tagged with STEM category (`Science`, `Technology`, `Engineering`, `Mathematics`), grade, activity type, and caption.
  - Paginated, category-filterable file directory for learners and oversight officers.
- **Monitoring, Evaluation & User Management:**
  - Hierarchical participant directories (Global for Admin, Region-scoped for RD, District-scoped for DD/SISO, School/Organization-scoped for Headteacher) with search, role filtering, Excel export, and per-user course progress bar charts.
  - Daily login & lesson-completion trend analytics, login history logs, and quiz result tables.
- **Communication & Account Management:**
  - Global real-time-polled (5s interval) group chat across all portal users with role badges and persistent unread message markers.
  - Self-service profile viewing, profile picture upload (stored as DB BLOB), and password change with complexity enforcement.

### 2.2 Out-of-Scope / Absent Capabilities
- Self-service user registration or invitation onboarding (users are provisioned exclusively by Admins).
- Automated password recovery / "Forgot Password" email workflow (users must contact support by phone/email).
- Automated or manual grading interface for theory quiz responses (answers are stored and viewed, but not scored).
- Direct 1-to-1 messaging, district-scoped channels, or email/SMS notifications.
- Formal certificate generation upon course/module completion.
- Offline/PWA video caching for low-connectivity coastal schools.
- REST/GraphQL public API, automated test suite, or CI/CD pipeline.

### 2.3 Geographic & Institutional Coverage
The project covers **7 coastal districts** and **14+ public basic schools** in Ghana's Western Region:

| # | District / Assembly | Covered Beneficiary Schools (from `index.html`) |
|---|---|---|
| 1 | **Ahanta-West District** | Cape 3 Points M/A Basic School; Miemia M/A Basic School |
| 2 | **Shama District** | Shama Junction D/A Primary School; Abuesi Methodist Basic School (A & B) |
| 3 | **Sekondi-Takoradi Metropolitan Assembly (STMA)** | St. John The Baptist Catholic Primary School (Essaman); Gethsemane M/A Basic School |
| 4 | **Effia-Kwesimintsim Municipal Assembly (EKMA)** | Tanokrom M/A Basic School (A & B); Whindo Methodist Primary/KG School |
| 5 | **Nzema-East District** | Brawire/Akyinim M/A Basic School; Apewosika M/A Basic School *(+ Ankyirenyini Basic School in map metadata)* |
| 6 | **Ellembele District** | Ankobra Catholic Basic School; Santaso M/A Primary/JHS School |
| 7 | **Jomoro District** | Nana Ayebie Amihere M/A Basic School; Effasu M/A Primary and JHS |

---

## 3. Stakeholders & Role Analysis

### 3.1 External & Organizational Stakeholders

| Stakeholder Group | Entities / Representatives | Interest & Responsibilities |
|---|---|---|
| **Program Sponsors (Jubilee & TEN Partners)** | Tullow Ghana, Kosmos Energy, PetroSA, GNPC (Ghana National Petroleum Corporation), Explorco | Program funding, corporate social responsibility (CSR) governance, high-level impact oversight. |
| **Implementing Partner** | Sekondi-Takoradi Chamber of Commerce & Industry (STCCI) (`stcci.ghana@gmail.com`, `+233 24 469 4781`) | Program execution, stakeholder coordination, technical support, portal administration. |
| **Ghana Education Service (GES) Leadership** | Regional Director (Western Region), District Directors (7 districts), SISOs, STEM Coordinators | Policy alignment, supervision of teacher training, school-level monitoring and evaluation. |
| **School-Level Educators** | Headteachers & Classroom Teachers (14+ schools) | Primary learners on the LMS, classroom STEM implementation, uploading teaching evidence. |
| **End Beneficiaries** | 1,000+ Public Basic & JHS Students and coastal communities | Indirect beneficiaries of improved STEM instruction, TLMs, and renovated facilities. |
| **Development Team** | Josephine Ababio Nyankom, Emmanuel Opoku, Frank Kodi, Samuel Amoah | Platform design, PHP/MySQL development, deployment, and maintenance. |

### 3.2 System User Roles & Portal Mapping

The `users.role` database enum defines **8 values**, mapped by `loginpage.php` as follows:

| Database Role (`users.role`) | Assigned Portal | Intended Scope & Responsibilities | Actual Implemented Portal Behavior |
|---|---|---|---|
| `Admin` | `admin/` | Full system administration: user CRUD, curriculum CRUD, gallery management, global analytics, video moderation, messaging. | Full admin UI; however, **zero server-side role checks** restrict other roles from accessing `admin/`. |
| `Regional Director` | `RD/` | Regional oversight across Western Region: view region users, monitor logins, quiz results, uploaded classroom videos, and courses. | `users.php` is region-scoped; `dashboard.php`, `quiz_results.php`, `logged_in_users.php`, and `uploaded_videos.php` are **globally unscoped**. |
| `District Director` | `DD/` | District-level oversight: view district users, monitor logins, quiz results, uploaded videos, and courses. | `users.php` is district-scoped; all analytics, logins, quiz results, and videos are **globally unscoped**. |
| `SISO` | `SISO/` | School Improvement Support Officer: complete STEM courses/quizzes, upload evidence, view district educators' progress. | Learner portal + district-scoped `users.php` & `userprofile.php`. |
| `STEM-Coordinator` | `SISO/` | Shares the SISO portal to oversee STEM lesson implementation and take training courses. | Routed to `SISO/dashboard.php` on login. *(Bug: `admin/registerpage.php` rejects `STEM-Coordinator` in favor of `STEM`.)* |
| `STEM` | *(Unmapped)* | Present in DB enum and `registerpage.php` allowlist, but **missing** from `loginpage.php` switch statement. | Login fails with `"Unauthorized role"` alert. |
| `Headteacher` | `headteacher/` | School leadership: complete STEM courses/quizzes, upload school STEM evidence, view school teachers' progress. | Learner portal + organization/school-scoped `users.php` & `userprofile.php`. |
| `Teacher` | `teacher/` | Core learner: complete STEM courses/lessons/quizzes, upload classroom STEM videos/files, participate in group chat. | Learner portal without `users.php` or `userprofile.php`. |

---

## 4. System Architecture & Technical Stack

### 4.1 High-Level Architecture

BrightStart uses a **traditional monolithic LAMP (Linux, Apache, MySQL, PHP) architecture** deployed on shared cPanel hosting (`stccijubilebrightstart.org`). Rather than using a front controller, router, or MVC framework, the application duplicates self-contained procedural PHP pages across six role directories (`admin/`, `RD/`, `DD/`, `SISO/`, `headteacher/`, `teacher/`), each containing HTML, inline CSS, inline JavaScript, and PDO SQL queries within the same `.php` files.

```mermaid
flowchart TD
    Browser["User Browser (Desktop / Mobile)"]
    Public["Public Layer<br/>index.html, gallery/index.php, get_album_photos.php"]
    Auth["Authentication Gateway<br/>loginpage.php (PHP Sessions)"]

    subgraph Portals["Role-Partitioned Procedural PHP Portals"]
        Admin["admin/ (43 PHP files)<br/>Full CRUD, Analytics, Gallery"]
        Oversight["RD/ & DD/ (28 PHP files each)<br/>Oversight, Analytics, Course View"]
        Learners["SISO/, headteacher/ (28), teacher/ (25)<br/>Learning, Quizzes, Media Uploads"]
    end

    subgraph Storage["Persistence Layer"]
        MySQL[("MySQL / MariaDB<br/>brightstart (14 InnoDB Tables)<br/>+ BLOBs: Videos, Attachments, Avatars")]
        FS["Local Filesystem<br/>/uploads/ (User STEM Videos/Docs)<br/>/admin/uploads/ (Gallery Photos)<br/>/portal/temp_* (Streamed BLOB Temps)"]
    end

    Browser --> Public
    Browser --> Auth
    Auth -->|"Role Redirect"| Admin
    Auth -->|"Role Redirect"| Oversight
    Auth -->|"Role Redirect"| Learners
    Public --> MySQL
    Public --> FS
    Admin --> MySQL
    Admin --> FS
    Oversight --> MySQL
    Oversight --> FS
    Learners --> MySQL
    Learners --> FS
```

### 4.2 Technology Stack

| Layer | Technologies & Libraries |
|---|---|
| **Backend Runtime** | Procedural PHP (7.4+/8.x compatible; uses `PDO`, `password_hash(PASSWORD_BCRYPT)`, `mime_content_type()`, `file_get_contents()`) |
| **Database** | MySQL / MariaDB (InnoDB engine, `utf8mb4_general_ci` collation) |
| **Database Config Files** | `keys.php` (central credentials), wrapped inconsistently by `database.php`, `dbconnect.php`, `conn.php`, `config.php`, and per-folder `db.php` |
| **Frontend Markup & Styling** | HTML5, Vanilla CSS3 (custom properties, Flexbox/Grid, media queries), `home.css`, per-portal `styles/style.css` |
| **Client-Side Scripting** | Vanilla ES6 JavaScript (`fetch`, `FormData`, `XMLHttpRequest`) + jQuery `3.6.0` (used in `admin/gallery.php`) |
| **UI & Visualization CDNs** | Chart.js `3.9.1`, SweetAlert2 `v11`, RemixIcon `3.5.0`, Font Awesome `6.4.0` / `6.5.0`, Animate.css `4.1.1`, GLightbox, Google Fonts (`Syne`) |
| **Hosting Environment** | XAMPP (local development, `127.0.0.1`) / cPanel shared hosting (production) |

### 4.3 Domain Terminology Inversion Warning
> [!IMPORTANT]
> There is a **terminology inversion** between the MySQL schema and the user interface across the entire codebase:
> - **Database table `modules`** → Displayed in the UI as **"Courses"** (top-level container).
> - **Database table `courses`** → Displayed in the UI as **"Modules"** (child of `modules`).
> - **Database table `lessons`** → Displayed in the UI as **"Lessons"** (child of `courses`).
> - Consequently, `admin/addmodule.php` / `admin/edit_course.php` operate on the `modules` table, while `admin/addcourse.php` / `admin/edit_module.php` operate on the `courses` table.

---

## 5. Database Schema & Data Model

The database (`brightstart.sql`) defines **14 InnoDB tables**:

```mermaid
erDiagram
    users ||--o{ user_logins : "logs in"
    users ||--o{ courses : "instructs"
    users ||--o{ enrollments : "enrolls in"
    users ||--o{ progress : "tracks"
    users ||--o{ lesson_quiz_answers : "submits"
    users ||--o| user_read_status : "reads up to"
    modules ||--o{ courses : "contains"
    courses ||--o{ lessons : "contains"
    courses ||--o{ enrollments : "has"
    lessons ||--o{ progress : "tracked in"
    lessons ||--o{ lesson_quizzes : "assessed by"
    lesson_quizzes ||--o{ lesson_quiz_answers : "answered in"
    messages ||--o{ user_read_status : "referenced by"
    albums ||--o{ photos : "contains"
```

### Table Catalog

| # | Table Name | Primary Purpose | Key Columns & Constraints |
|---|---|---|---|
| 1 | `users` | All system accounts & profile metadata | `id` (PK), `email` + `name` (UNIQUE), `phone` (UNIQUE, varchar 10), `password` (bcrypt), `role` (ENUM 8 values), `region`, `district`, `town`, `organization`, `contact_mail`, `created_by`, `profile_pic` (`MEDIUMBLOB`), `profile_mime` |
| 2 | `user_logins` | Login audit & engagement telemetry | `id` (PK), `user_id` (FK → `users.id`), `login_date` (DATETIME), UNIQUE `(user_id, login_date)` |
| 3 | `modules` | Top-level curriculum container (UI: "Courses") | `id` (PK), `title`, `description`, `created_at` |
| 4 | `courses` | Mid-level curriculum container (UI: "Modules") | `id` (PK), `module_id` (FK → `modules.id` ON DELETE SET NULL), `title`, `description`, `instructor_id` (FK → `users.id` ON DELETE SET NULL) |
| 5 | `lessons` | Individual learning units with media BLOBs | `id` (PK), `course_id` (FK → `courses.id` ON DELETE CASCADE), `title`, `content`, `video` (`LONGBLOB`), `file_attachment` (`LONGBLOB`), `file_name`, `file_mime_type`, `position` |
| 6 | `enrollments` | User-to-course enrollment mapping *(currently unused by UI)* | `id` (PK), `user_id` (FK → `users.id`), `course_id` (FK → `courses.id`), `enrolled_at` |
| 7 | `progress` | Per-user lesson completion status | `id` (PK), `user_id` (FK → `users.id`), `lesson_id` (FK → `lessons.id`), `status` (`not_started` \| `in_progress` \| `completed`), UNIQUE `(user_id, lesson_id)` |
| 8 | `lesson_quizzes` | Quiz questions attached to lessons | `id` (PK), `lesson_id` (FK → `lessons.id` ON DELETE CASCADE), `question`, `option_a..d`, `correct_option`, `type` (`mcq` \| `theory`) |
| 9 | `lesson_quiz_answers` | Learner quiz submissions & MCQ correctness | `id` (PK), `user_id` (FK → `users.id` CASCADE), `quiz_id` (FK → `lesson_quizzes.id` CASCADE), `answer`, `is_correct` (TINYINT 1), `created_at` (groups attempts) |
| 10 | `videos` | Metadata for user-uploaded classroom STEM files | `id` (PK), `email` (no FK), `file_name`, `file_path`, `file_size`, `category`, `caption`, `grade`, `activity`, `uploaded_at` |
| 11 | `messages` | Global group chat messages | `id` (PK), `sender_email` (no FK), `message` (TEXT), `created_at` |
| 12 | `user_read_status` | Per-user chat read cursor | `user_email` (PK, FK → `users.email` CASCADE), `last_read_message_id` (FK → `messages.id` SET NULL), `updated_at` |
| 13 | `albums` | Public/admin photo gallery albums | `id` (PK), `name` (UNIQUE), `created_at` |
| 14 | `photos` | Gallery photo metadata (files in `admin/uploads/`) | `id` (PK), `filename`, `original_name`, `album_id` (FK → `albums.id` CASCADE), `title`, `uploaded_at` |

---

## 6. Modules & Features Breakdown

### 6.1 Module Inventory

1. **Public Outreach & District Explorer (`index.html`, `home.css`)**
   - Hero section, About & Three Pillars cards, interactive CSS-positioned map of 7 Western Region districts with clickable pins/list opening SweetAlert2 school lists and school photo modals, impact statistics, partner logos (Tullow, Kosmos, PetroSA, GNPC, Explorco, STCCI), accordion FAQs, contact footer, and slide-over login modal.
2. **Authentication & Session Management (`loginpage.php`, `*/logout.php`)**
   - Email/password login form, bcrypt password verification, PHP session initialization (`email`, `name`, `role`), `user_logins` audit insert, role-based dashboard redirect, and session destruction on logout.
3. **Executive & Learner Dashboards (`*/dashboard.php`, `*/fetch_logins.php`, `*/get_logins.php`, `*/logged_in_users.php`)**
   - **Admin:** Role distribution metrics & pie chart, total lessons count, daily logins & lesson completions trend chart (7/30/90-day range), Quick Actions, and paginated/date-filterable login history log.
   - **RD / DD:** Oversight Quick Actions linking to uploaded videos, login logs, and quiz results.
   - **SISO / Headteacher / Teacher:** Personal lesson completion doughnut chart, completed vs. incomplete course cards.
4. **User & Participant Management (`*/users.php`, `*/userprofile.php`, `admin/useradd.php`, `admin/registerpage.php`, `admin/edit_profile.php`, `admin/delete_user.php`)**
   - Admin user provisioning (with duplicate email/phone checks and bcrypt hashing), full user editing (including role and password reset), transactional cascade user deletion, searchable/filterable participant tables with Excel export, and individual user profile views with per-course Chart.js completion bar charts.
5. **LMS Curriculum Authoring (`admin/addmodule.php`, `edit_course.php`, `addcourse.php`, `edit_module.php`, `addlesson.php`, `edit_lesson.php`)**
   - Create and edit top-level courses (`modules`), sub-modules (`courses`), and lessons (`lessons`) with video BLOBs, downloadable attachment BLOBs, 5 MCQs, and 1 theory question per lesson.
6. **Learning Delivery, Anti-Cheat Video Player & Assessments (`*/courses.php`, `view_courses.php`, `view_lessons.php`, `view_video.php`, `download_file.php`, `mark_progress.php`, `submit_quiz.php`, `quiz_results.php`)**
   - Hierarchical course/module/lesson navigation, sequential lesson prerequisite enforcement, temporary file extraction for video/PDF rendering, JS anti-cheat enforcement (95% watch requirement, seek prevention, playback rate lock, tab-visibility pause), inline MCQ + theory quiz submission, automatic MCQ grading (≥ 4/5 unlocks completion), and global quiz results viewer for Admin/RD/DD.
7. **Classroom STEM Evidence Repository (`*/videoupload.php`, `upload.php`, `my_files.php`, `uploaded_videos.php`, `fetch_videos.php`, `admin/delete_video.php`)**
   - Multipart file upload (up to 1 GB) with STEM category, grade, activity type, and caption metadata; paginated, category-filterable file table; direct file viewing/downloading; and Admin deletion.
8. **Photo Gallery & Album Manager (`gallery/index.php`, `get_album_photos.php`, `admin/gallery.php`, `admin/fileupload.php`, `admin/upload.php`, `admin/fetch.php`, `admin/get_albums.php`, `admin/update.php`, `admin/delete.php`)**
   - Public album browsing with cover photos, total album/photo counters, and custom lightbox; Admin drag-and-drop multi-photo upload into new or existing albums (≤ 5 MB per image) and album/photo management.
9. **Global Group Messaging (`*/messages.php`, `fetch_messages.php`, `send_message.php`, `get_last_read.php`, `save_last_read.php`)**
   - Unified chat room across all authenticated roles with 5-second AJAX polling, role-colored badges, unread message counter/divider, and database-persisted read status (`user_read_status`).
10. **Profile & Account Settings (`*/profile.php`, `editpass.php`, `editpage.php`, `upload_profile.php`, `upload_profile_ajax.php`, `admin/view_profile.php`)**
    - View personal details, upload/update profile photo (stored as `MEDIUMBLOB`), and change password with live strength validation (8+ chars, upper, lower, digit, special character).

### 6.2 Cross-Portal Feature Comparison Matrix

| Feature / Capability | `admin/` | `RD/` | `DD/` | `SISO/` *(+ STEM-Coord)* | `headteacher/` | `teacher/` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Dashboard Analytics / Charts | Global Stats + Charts | Quick Actions *(broken charts)* | Quick Actions *(broken charts)* | Personal Progress | Personal Progress | Personal Progress |
| User CRUD (Add / Edit / Delete) | Yes | Broken UI links | Broken UI links | No | No | No |
| Participant Directory (`users.php`) | All Users | Region-scoped | District-scoped | District-scoped | School-scoped | No |
| View User Progress (`userprofile.php`) | Yes | Yes *(unscoped)* | Yes *(unscoped)* | Yes *(unscoped)* | Yes *(unscoped)* | No |
| Login Activity Logs (`logged_in_users.php`) | Yes (Global) | Yes *(Global bug)* | Yes *(Global bug)* | No | No | No |
| Curriculum Authoring (Add/Edit) | Yes | No | No | No | No | No |
| Browse Courses / Modules / Lessons | Yes | Yes | Yes | Yes | Yes | Yes |
| Anti-Cheat Video Player + Sequential Lock | No (raw stream) | No (raw stream) | No (raw stream) | Yes | Yes | Yes |
| Take Quizzes & Track Progress | No | No | No | Yes | Yes | Yes |
| View Quiz Results (`quiz_results.php`) | Yes (Global) | Yes (Global) | Yes (Global) | No | No | No |
| Upload STEM Evidence (`videoupload.php`) | No | No | No | Yes *(drops grade/activity)* | Yes *(drops grade/activity)* | Yes (Full) |
| View Uploaded STEM Files | All (`uploaded_videos.php`) | All (`uploaded_videos.php`) | All (`uploaded_videos.php`) | All (`my_files.php`) | All (`my_files.php`) | All (`my_files.php`) |
| Delete Uploaded STEM Files | Yes | Broken UI button | No | No | No | No |
| Gallery Management | Yes | No | No | No | No | No |
| Global Group Messaging | Yes | Yes | Yes | Yes | Yes | Yes |
| Profile, Avatar Upload & Password Change | Yes | Yes | Yes | Yes | Yes | Yes |

---

## 7. Requirements Specification

### 7.1 Business Requirements (BR)

| ID | Requirement Description |
|---|---|
| **BR-01** | **STEM Teacher Capacity Building:** Deliver structured, self-paced digital STEM training modules to public basic school educators across 7 coastal districts in Ghana's Western Region over a 3-year program lifecycle. |
| **BR-02** | **Monitoring & Evaluation (M&E):** Provide GES leadership (Regional/District Directors, SISOs, Headteachers) and STCCI administrators with visibility into teacher engagement, login frequency, lesson completion, quiz performance, and classroom STEM implementation evidence. |
| **BR-03** | **Program Visibility & Accountability:** Maintain a public-facing web presence showcasing Jubilee & TEN partner sponsorships, geographic school coverage, and photo documentation of field activities. |
| **BR-04** | **Training Integrity:** Ensure learners genuinely watch instructional videos and pass comprehension assessments before advancing sequentially through a course. |
| **BR-05** | **Community Collaboration:** Enable educators and supervisors across participating districts to communicate and share updates within a centralized platform. |

### 7.2 User Requirements (UR)

| ID | Persona | Requirement |
|---|---|---|
| **UR-01** | Public Visitor / Sponsor | Browse program mission, 3 pillars, partner organizations, interactive district/school map, FAQs, and categorized event photo albums without logging in. |
| **UR-02** | All Registered Users | Log in securely using email and password and be routed automatically to a role-appropriate dashboard. |
| **UR-03** | All Registered Users | View and update personal profile picture, change account password securely, and participate in group messaging with unread indicators. |
| **UR-04** | Administrator | Provision, edit, export, and remove user accounts across all roles and districts. |
| **UR-05** | Administrator | Create and maintain courses, modules, video lessons, downloadable attachments, and MCQ/theory quizzes. |
| **UR-06** | Administrator | Manage public photo gallery albums/photos and moderate user-uploaded classroom STEM files. |
| **UR-07** | Administrator / RD / DD | Monitor user login trends, inspect detailed login logs, review learner quiz scores and theory answers, and inspect uploaded classroom STEM evidence. |
| **UR-08** | RD / DD / SISO / Headteacher | View a scoped directory of educators within their jurisdiction (Region, District, or School) and inspect each educator's course-by-course completion progress. |
| **UR-09** | Teacher / Headteacher / SISO / STEM-Coord | Track personal lesson completion progress, watch lesson videos sequentially, download supporting files, and complete lesson quizzes to unlock subsequent lessons. |
| **UR-10** | Teacher / Headteacher / SISO / STEM-Coord | Upload classroom STEM videos/documents categorized by STEM discipline, grade level, activity type, and caption. |

### 7.3 Functional Requirements (FR)

*Status legend: `Implemented` = works as intended; `Partial` = works with scoping/validation gaps; `Broken` = contains a functional bug preventing intended behavior.*

#### A. Public Portal & Gallery
| ID | Requirement | Actor | Current Status |
|---|---|---|---|
| **FR-01** | Display responsive landing page with Hero, About, Pillars, Impact Stats, Partners, FAQs, and Contact Footer. | Public | Implemented |
| **FR-02** | Provide an interactive 7-district map and list that opens modal lists of participating schools and school photos. | Public | Implemented |
| **FR-03** | Display public photo gallery albums with cover images, album/photo counts, and a full-screen lightbox viewer. | Public | Implemented |
| **FR-04** | Allow Admins to upload multiple images (≤ 5 MB) into new or existing gallery albums. | Admin | Partial *(no auth/MIME verification)* |
| **FR-05** | Allow Admins to rename gallery albums/photo titles and delete albums or individual photos. | Admin | **Broken** *(`update.php` deletes instead of renaming)* |

#### B. Authentication & Session Management
| ID | Requirement | Actor | Current Status |
|---|---|---|---|
| **FR-06** | Authenticate users via email and bcrypt-hashed password (`loginpage.php`). | All Users | Implemented |
| **FR-07** | Record every successful login with `user_id` and timestamp in `user_logins`. | System | Implemented |
| **FR-08** | Redirect authenticated users to their role-specific dashboard (`Admin`, `RD`, `DD`, `SISO`/`STEM-Coordinator`, `Headteacher`, `Teacher`). | System | Partial *(`STEM` role unmapped)* |
| **FR-09** | Enforce authentication and role-based authorization on every protected page and API endpoint. | System | **Broken** *(zero RBAC; 14+ unauthenticated endpoints)* |
| **FR-10** | Destroy session and redirect to homepage on logout. | All Users | Implemented *(minor redirect bug if unauthenticated)* |

#### C. User & Participant Management
| ID | Requirement | Actor | Current Status |
|---|---|---|---|
| **FR-11** | Create new user accounts with validation for unique email/phone, password ≥ 8 chars, role, region, district, town, and organization. | Admin | Partial *(rejects `STEM-Coordinator`; unauthenticated)* |
| **FR-12** | List participants with real-time search, role filter, and Excel export. | Admin, RD, DD, SISO, Headteacher | Implemented |
| **FR-13** | Scope participant directories strictly to the viewer's jurisdiction (Region for RD, District for DD/SISO, School for Headteacher). | RD, DD, SISO, Headteacher | Partial *(`users.php` scoped; `userprofile.php` unscoped IDOR)* |
| **FR-14** | View individual user profile details and per-course lesson completion bar chart. | Admin, RD, DD, SISO, Headteacher | Implemented |
| **FR-15** | Edit any user's profile attributes, role, and optionally reset their password. | Admin | Partial *(missing Admin role check; omits STEM roles)* |
| **FR-16** | Delete a user account transactionally, cascading cleanup across `user_logins`, `progress`, `enrollments`, and `courses`. | Admin | Partial *(unauthenticated endpoint)* |

#### D. LMS Curriculum Authoring
| ID | Requirement | Actor | Current Status |
|---|---|---|---|
| **FR-17** | Create and edit top-level courses (DB `modules`) with title and description. | Admin | Partial *(auth runs after POST update in `edit_course.php`)* |
| **FR-18** | Create and edit sub-modules (DB `courses`) linked to a parent course (`module_id`). | Admin | Partial *(auth runs after POST update in `edit_module.php`)* |
| **FR-19** | Create lessons with title, text content, video BLOB, optional file attachment BLOB, 5 MCQs (A–D + correct answer), and 1 theory question. | Admin | Implemented *(lacks file validation)* |
| **FR-20** | Edit existing lesson title and text content. | Admin | Partial *(unauthenticated endpoint)* |

#### E. Learning Delivery, Progress & Assessments
| ID | Requirement | Actor | Current Status |
|---|---|---|---|
| **FR-21** | Display personal lesson completion doughnut chart and segregate courses into Completed vs. Incomplete. | SISO, Headteacher, Teacher | Implemented |
| **FR-22** | Browse curriculum hierarchy: Courses → Modules → Lessons, displaying per-lesson completion status. | All Roles | Implemented |
| **FR-23** | Enforce sequential lesson unlocking: Lesson $N$ requires Lesson $N-1$ in the same module to be marked `completed`. | SISO, Headteacher, Teacher | Implemented |
| **FR-24** | Play lesson videos with anti-cheat controls (95% watch completion threshold, seek blocking, speed lock, pause on tab switch) and display/download lesson attachments. | SISO, Headteacher, Teacher | Partial *(client-side only; leaks temp files)* |
| **FR-25** | Submit 5 MCQ answers and 1 theory answer; auto-grade MCQs, record attempt timestamp, and mark lesson `completed` when MCQ score ≥ 4/5. | SISO, Headteacher, Teacher | Implemented *(unauthenticated `submit_quiz.php`)* |
| **FR-26** | View, filter (by student name / lesson), paginate, and summarize quiz attempts including MCQ scores and theory Q&A. | Admin, RD, DD | Partial *(broken SQL join in Lesson filter; unscoped for RD/DD)* |

#### F. Classroom STEM Evidence Repository
| ID | Requirement | Actor | Current Status |
|---|---|---|---|
| **FR-27** | Upload classroom STEM videos or documents (up to 1 GB) with category (`Science`, `Technology`, `Engineering`, `Mathematics`), grade, activity type, and caption. | SISO, Headteacher, Teacher | Partial *(`SISO`/`headteacher` JS drops `grade` & `activity`; no file-type validation)* |
| **FR-28** | List, paginate (10/page), filter by STEM category, and view/download uploaded STEM files. | All Roles | Partial *(`my_files.php` & `RD`/`DD` views are globally unscoped)* |
| **FR-29** | Delete uploaded STEM files from both database and filesystem. | Admin | Partial *(unauthenticated + path traversal; broken button in `RD/`)* |

#### G. M&E Analytics, Messaging & Account Settings
| ID | Requirement | Actor | Current Status |
|---|---|---|---|
| **FR-30** | Display Admin dashboard metrics (role counts/percentages, total lessons) and Chart.js visualizations (user pie chart, daily login/completion line chart). | Admin | Partial *(alphabetical date sort bug in `fetch_logins.php`)* |
| **FR-31** | View and filter user login audit logs by date with pagination. | Admin, RD, DD | Partial *(JS pagination bug; unscoped for RD/DD; unauthenticated API)* |
| **FR-32** | Send and receive messages in a global group chat with 5-second polling, role badges, and persistent unread message tracking. | All Roles | Implemented |
| **FR-33** | View personal profile, upload/replace profile picture, and change password (requiring current password + 8+ char complexity). | All Roles | Partial *(unauthenticated avatar upload; JS error in `upload_profile.php`)* |

### 7.4 Non-Functional Requirements (NFR)

| Category | ID | Target Requirement | Current Gap / Reality |
|---|---|---|---|
| **Security** | **NFR-01** | Enforce strict server-side RBAC on every portal page and API endpoint; deny unauthenticated access by default. | **Critical Gap:** Zero role checks; 14+ unauthenticated endpoints. |
| **Security** | **NFR-02** | Validate all file uploads via server-side MIME inspection (`finfo`), strict extension allowlists, non-executable upload directories, and sanitized paths. | **Critical Gap:** Arbitrary file upload RCE in `upload.php`; path traversal `unlink()` in `delete_video.php` & `mark_progress.php`. |
| **Security** | **NFR-03** | Prevent XSS, CSRF, SQLi, and credential leakage across all views and endpoints. | **High Gap:** Prepared statements used for SQL, but widespread Stored/DOM XSS, zero CSRF validation, raw PDO errors leaked, cPanel credentials commented in `keys.php`. |
| **Security** | **NFR-04** | Hash all passwords with bcrypt (`PASSWORD_BCRYPT`, cost 12) and enforce strong password policies. | **Met** in `registerpage.php` and `editpage.php` (min 6 chars in `edit_profile.php`). |
| **Performance** | **NFR-05** | Stream instructional videos efficiently with HTTP `Range` (`206 Partial Content`) support and minimal server memory footprint. | **High Gap:** Videos stored as MySQL `LONGBLOB`s, loaded fully into PHP RAM, no Range support, and written to webroot temp files per request. |
| **Performance** | **NFR-06** | Avoid redundant DB queries, duplicate DB connections, and N+1 network requests on page load. | **Medium Gap:** Most pages open 2 PDO connections + run unused `SELECT * FROM users`; `gallery/index.php` performs N+1 fetches. |
| **Scalability** | **NFR-07** | Support concurrent learners across 14+ schools (scaling to additional districts) without exhausting DB storage or chat polling bandwidth. | **Medium Gap:** BLOB video storage bloats DB backups/RAM; 5s chat polling fetches the entire `messages` table every 5 seconds per active user. |
| **Usability** | **NFR-08** | Provide a responsive UI usable on desktop, tablet, and mobile devices across low-bandwidth coastal networks. | **Partial:** Responsive CSS present, but heavy external CDNs and unbuffered full-video downloads degrade low-bandwidth UX. |
| **Maintainability** | **NFR-09** | Follow DRY principles with shared templates, centralized routing/auth middleware, and consistent domain naming. | **Critical Gap:** ~65k LOC heavily inflated by 6x copy-pasted directories, duplicated inline CSS/JS, inverted `module`/`course` naming, and dead prototype files. |
| **Reliability** | **NFR-10** | Handle upload errors, DB failures, and missing files gracefully with structured server-side logging and zero orphan temp files. | **Medium Gap:** `temp_pdf_*` files never cleaned up; raw exceptions exposed; `admin/error_log` records past fatal upload crash. |

### 7.5 System & Infrastructure Requirements (SR)

| Component | Requirement |
|---|---|
| **Web Server** | Apache 2.4+ (cPanel compatible) or Nginx with PHP-FPM; HTTPS/TLS strongly recommended for credential & session protection. |
| **PHP Runtime** | PHP 7.4 or 8.x with extensions: `pdo_mysql`, `fileinfo` (`mime_content_type`), `mbstring`, `json`, `session`. |
| **PHP Configuration (`php.ini`)** | `upload_max_filesize = 1024M` (to match `upload.php` 1 GB limit), `post_max_size = 1024M`, `memory_limit >= 512M` (due to `file_get_contents()` on video BLOBs), `max_execution_time >= 300`, `session.cookie_httponly = 1`, `session.cookie_secure = 1`. |
| **Database Server** | MySQL 5.7+ / 8.0+ or MariaDB 10.4+ (InnoDB, `utf8mb4`); `max_allowed_packet >= 256M` required to store video `LONGBLOB`s in `lessons`. |
| **Filesystem Permissions** | Writable directories for `uploads/`, `admin/uploads/`, and portal directories (for temp video/PDF extraction); recommended: disable PHP script execution (`php_flag engine off`) inside `uploads/` and `admin/uploads/`. |
| **Scheduled Tasks (Cron)** | Hourly cleanup cron job (as noted in `README.md`) to purge orphaned `temp_video_*.mp4` and `temp_pdf_*` files older than 60 minutes. |
| **Client Requirements** | Modern HTML5-compliant browser (Chrome, Edge, Firefox, Safari) with JavaScript enabled and internet access for CDN assets (Chart.js, SweetAlert2, Font Awesome, RemixIcon, jQuery, GLightbox). |

---

## 8. Technical Audit: Security, Bugs & Architectural Debt

### 8.1 Critical & High Security Vulnerabilities

| Severity | Issue | Affected Files | Impact |
|---|---|---|---|
| **CRITICAL** | **Arbitrary File Upload → Remote Code Execution (RCE)** | `SISO/upload.php`, `headteacher/upload.php`, `teacher/upload.php` | Preserves original file extension (e.g., `.php`) and writes directly into web-accessible `/uploads/`. Any learner can upload a PHP webshell. |
| **CRITICAL** | **Unauthenticated Arbitrary File Deletion (Path Traversal)** | `admin/delete_video.php`, `SISO\|headteacher\|teacher/mark_progress.php` | `delete_video.php` passes unsanitized `file_path` to `unlink()`; `mark_progress.php` unauthenticatedly `unlink()`s any `basename($_GET['temp_file'])` inside portal directories (e.g., `dashboard.php`, `db.php`). |
| **CRITICAL** | **Complete Absence of RBAC + 14+ Unauthenticated Admin Endpoints** | Entire `admin/`, `RD/`, `DD/`, `SISO/`, `headteacher/`, `teacher/` | Zero `$_SESSION['role']` checks anywhere. Unauthenticated callers can create Admin accounts (`admin/registerpage.php`), delete users (`admin/delete_user.php`), edit modules/courses/lessons (`edit_module.php`, `edit_course.php`, `edit_lesson.php`), upload/delete gallery photos (`upload.php`, `update.php`, `delete.php`), and overwrite any user's avatar (`upload_profile_ajax.php`). |
| **CRITICAL** | **Horizontal & Vertical Privilege Escalation / IDOR** | `admin/edit_profile.php`, `*/userprofile.php`, `*/mark_progress.php` | Any logged-in user can promote themselves to `Admin` via `admin/edit_profile.php`, inspect any user's profile/progress regardless of jurisdiction, or mark any `user_id`'s lessons complete. |
| **HIGH** | **Unauthenticated PII & Data Disclosure** | `*/get_logins.php`, `*/fetch_videos.php`, `*/download_file.php`, `admin\|RD\|DD/view_video.php`, `admin/view_profile.php` | Exposes full login logs (names, emails, timestamps), all uploaded STEM file metadata/paths, and lesson media without authentication. |
| **HIGH** | **Stored & DOM-Based XSS** | `admin/courses.php`, `view_courses.php`, `view_lessons.php`, `fetch.php`, `quiz_results.php`, `logged_in_users.php`, `uploaded_videos.php`, `*/my_files.php`, `*/messages.php`, `gallery/index.php`, `DD/view_lessons.php` | Unescaped database fields interpolated directly into HTML and `innerHTML`. |
| **HIGH** | **Systemic Missing CSRF Protection** | All `POST`/`GET` state-changing endpoints | `csrf_token` is generated on 2 pages and validation is commented out in `registerpage.php` and `editpage.php`; zero endpoints validate CSRF tokens. |
| **MEDIUM** | **Hardcoded Production Credentials & Error Leakage** | `keys.php`, `*/db.php`, multiple JSON endpoints | Commented-out cPanel DB credentials committed in `keys.php`; raw `$e->getMessage()` PDO errors returned in HTTP responses. |

### 8.2 Functional Bugs & Broken Links

1. **Destructive Gallery Rename (`admin/gallery.php` + `admin/fetch.php` + `admin/update.php`):** Clicking "Update Album" or "Update Title" sends a request to `update.php`, which actually **deletes** the photo or entire album instead of renaming it.
2. **Broken SQL Join in Quiz Results (`admin|RD|DD/quiz_results.php`):** `FROM modules m JOIN lessons l ON l.id = m.id` skips the `courses` table, breaking the Lesson filter dropdown.
3. **Silent Metadata Loss on Upload (`SISO/videoupload.php`, `headteacher/videoupload.php`):** The form collects `grade` and `activity`, but the JavaScript `FormData` omits both fields (only `teacher/videoupload.php` transmits them).
4. **Role Enum Mismatches:**
   - `admin/useradd.php` offers `STEM-Coordinator`, which `admin/registerpage.php` rejects (allowing only `STEM`).
   - `loginpage.php` routes `STEM-Coordinator` to `SISO/dashboard.php`, but rejects `STEM` as `"Unauthorized role"`.
   - `admin/edit_profile.php` omits both `STEM` and `STEM-Coordinator`.
5. **Broken Navigation & Missing Files (404s):**
   - `RD/uploaded_videos.php` calls non-existent `RD/delete_video.php`.
   - `RD|DD/userprofile.php` links to non-existent `edit_profile.php` and `delete_user.php`.
   - `teacher/editpass.php` and `teacher/view_video.php` link to non-existent `teacher/users.php`.
   - `admin/view_profile.php` falls back to non-existent `default.png`.
   - `*/logout.php` redirects unauthenticated requests to `index.html` instead of `../index.html`.
6. **JavaScript Runtime Errors:**
   - `*/dashboard.php` (all 5 non-admin portals) throw `ReferenceError: userData is not defined`; `RD`/`DD` also reference missing `#activityChart` with hardcoded fake data.
   - `admin/logged_in_users.php` throws `DOMException` in `btn.classList.add("")` on non-active pagination buttons.
   - `*/upload_profile.php` references non-existent `#currentPic` element, throwing a `TypeError` before redirecting.
   - `admin/fetch_logins.php` sorts formatted date strings (`"Jun 2"`, `"May 30"`) alphabetically instead of chronologically.
7. **Unscoped Oversight & Learner Views:**
   - `RD`/`DD` dashboards, login logs, quiz results, and uploaded videos ignore the viewer's `region`/`district`.
   - `SISO`/`headteacher`/`teacher` `my_files.php` displays every user's uploaded files rather than only the logged-in user's files.

### 8.3 Architectural & Code Quality Debt
- **Extreme Code Duplication:** ~135 PHP files across `RD/`, `DD/`, `SISO/`, `headteacher/`, and `teacher/` are largely byte-identical copies of each other and of `admin/`, multiplying maintenance cost and bug propagation.
- **BLOB Media Anti-Pattern:** Storing 50 MB+ videos in MySQL `LONGBLOB` columns causes high memory usage, slow backups, lack of seeking (no HTTP Range), and webroot temp-file pollution (`temp_video_*.mp4`, `temp_pdf_*`).
- **Redundant Database Connections:** Most pages include multiple DB config files (`database.php`, `dbconnect.php`, `db.php`) opening 2 PDO connections per request and executing unused `SELECT * FROM users` queries.
- **Dead / Prototype Files:** `test.html`, `gallery/test.php`, `all-files.txt`, unused `enrollments` table, and legacy `POST delete_student` code in `admin/userprofile.php`.

---

## 9. Prioritized Remediation & Modernization Roadmap

### Phase 1 — Immediate Security Hotfixes (P0 / Urgent)
1. **Centralized Auth & RBAC Middleware:** Create a shared `includes/auth.php` helper (`require_auth()`, `require_role(['Admin'])`) and include it at line 1 of every protected PHP page and AJAX endpoint (fixing all 14+ unauthenticated endpoints and `edit_course.php`/`edit_module.php` ordering).
2. **Patch RCE & Path Traversal:**
   - Restrict `upload.php` to an explicit allowlist of safe extensions (`.mp4`, `.webm`, `.pdf`, `.docx`, `.pptx`, `.jpg`, `.png`) verified via `finfo_file()`, store uploads outside the webroot or add `.htaccess` (`php_flag engine off`) in `uploads/` and `admin/uploads/`.
   - Remove client-supplied `file_path` from `admin/delete_video.php` (look up path strictly from DB by `id` and validate via `realpath()`).
   - Remove `unlink()` from `mark_progress.php` and derive `user_id` exclusively from `$_SESSION`.
3. **CSRF & XSS Hardening:** Implement and validate per-session CSRF tokens on all `POST` endpoints; escape all PHP output with `htmlspecialchars(..., ENT_QUOTES, 'UTF-8')` and replace `innerHTML` with `textContent`/DOM APIs in JS.
4. **Rotate & Externalize Secrets:** Remove `keys.php` from version control, load DB credentials from `.env`/server environment variables, rotate cPanel DB credentials, and suppress raw PDO error output in responses.

### Phase 2 — Functional Bug Fixes & Jurisdiction Scoping (P1)
1. Fix `admin/update.php` to perform `UPDATE` for renames and separate deletion into `admin/delete.php`.
2. Fix the `quiz_results.php` SQL join (`modules → courses → lessons`), `fetch_logins.php` chronological date sorting, `SISO`/`headteacher` `videoupload.php` `FormData` fields, and `STEM`/`STEM-Coordinator` role enum alignment.
3. Enforce true jurisdiction scoping (`region` for RD, `district` for DD/SISO, `organization` for Headteacher, `email` for `my_files.php`) across dashboards, `userprofile.php`, `quiz_results.php`, `get_logins.php`, and `fetch_videos.php`.
4. Fix broken links (`teacher/users.php`, `RD/delete_video.php`, `logout.php`) and remove broken chart scripts from non-admin dashboards.

### Phase 3 — Architectural Consolidation & Scalability (P2)
1. **Eliminate 6x Portal Duplication:** Consolidate `admin/`, `RD/`, `DD/`, `SISO/`, `headteacher/`, and `teacher/` into a single unified application with shared layout templates, single PDO connection singleton, and role-driven navigation/scoping.
2. **Migrate Media Out of MySQL BLOBs:** Move `lessons.video` and `lessons.file_attachment` to filesystem or object storage (e.g., S3/R2) and serve videos with HTTP `206 Partial Content` range streaming (eliminating webroot temp files).
3. **Optimize Chat & Gallery:** Switch `fetch_messages.php` to incremental polling (`?after_id=X`) and add a single SQL `COUNT(*)` query for gallery stats instead of N+1 fetches.

### Phase 4 — Feature Enhancements (P3)
1. Self-service password reset via email token (SMTP).
2. Theory question grading & feedback workflow for Admins/STEM Coordinators.
3. District/school-scoped messaging channels alongside global announcements.
4. Automated PDF completion certificates for teachers completing STEM modules.
5. Automated test suite (PHPUnit / Playwright) and CI/CD deployment pipeline.
