# Amaan Naleem — Developer Portfolio

![Portfolio preview](web/images/og-image.jpg)

A full-stack, database-backed personal portfolio with its own secure admin panel.
It's built with **Java Servlets, Hibernate and MySQL**. All of the site's content (bio, projects, skills,
education, experience, social links) is edited from the dashboard and saved to the database. Visitors,
contact messages and admin activity are tracked from real usage.

**Live:** _add your Railway URL here_

---

## Features

### Public site
- Responsive one-page portfolio with smooth motion and transitions
- Content comes live from the database through `/api/site`
- Project showcase: ByteMart, Outfique, Luxara and this portfolio
- Contact form that saves messages to MySQL, with rate limiting
- Downloadable CV (`/cv`)
- Open Graph image and favicons for good link previews on LinkedIn and WhatsApp

### Admin panel
- Secure sign-in with **PBKDF2-HMAC-SHA256** password hashing
- Session-protected `/api/admin/*` endpoints
- Edit settings, projects, skills, education, experience and social links without redeploying
- Live dashboard showing visitors, contact messages and the activity log

### Security
- Security headers filter: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`
- In-memory rate limiter on public endpoints
- Database credentials are read from environment variables and never hard-coded

---

## Tech Stack

| Layer      | Technology                                      |
|------------|-------------------------------------------------|
| Frontend   | HTML5, CSS3, Vanilla JavaScript                 |
| Backend    | Java Servlets (Java EE), Gson                   |
| ORM        | Hibernate 4.3 + c3p0 connection pool            |
| Database   | MySQL 8                                         |
| Server     | GlassFish                                       |
| Build/IDE  | Apache Ant · NetBeans                           |
| Hosting    | Railway                                         |

---

## Project Structure

```
├── src/java
│   ├── controller/      # Servlets & filter (API, admin, contact, tracking, CV, health)
│   ├── hibernate/       # Entities: User, SiteData, Visitor, ContactMessage, ActivityLog
│   ├── model/           # Util, PasswordUtil, RateLimiter
│   └── hibernate.cfg.xml
├── web
│   ├── index.html       # Public portfolio
│   ├── Admin-SignIn.html
│   ├── Admin-Page.html  # Admin dashboard
│   ├── assets/css, assets/js
│   └── images/
├── lib/                 # Dependency jars
└── build.xml            # Ant build
```

---

## API Endpoints

| Method | Endpoint             | Access | Purpose                          |
|--------|----------------------|--------|----------------------------------|
| GET    | `/api/site`          | Public | Site content                     |
| POST   | `/api/contact`       | Public | Send a contact message           |
| POST   | `/api/track`         | Public | Record a visit                   |
| GET    | `/api/health`        | Public | Health check                     |
| GET    | `/cv`                | Public | Download CV                      |
| POST   | `/AdminSignIn`       | Public | Admin login                      |
| *      | `/api/admin/site`    | Admin  | Read / update site content       |
| GET    | `/api/admin/live`    | Admin  | Live stats (visitors, messages)  |
| POST   | `/api/admin/action`  | Admin  | Admin actions                    |
| POST   | `/api/admin/logout`  | Admin  | Log out                          |

---

## Getting Started

### Prerequisites
- JDK 8+
- GlassFish 5
- MySQL 8
- NetBeans (recommended)

### 1. Create the database
```sql
CREATE DATABASE amaan_naleem;
```
Tables (`site_data`, `visitor`, `contact_message`, `activity_log`) are created automatically on first run
(`hibernate.hbm2ddl.auto=update`). Add an admin row to the `user` table, with the password hashed by `PasswordUtil`.

### 2. Set environment variables

**Local**
```
DB_URL=jdbc:mysql://127.0.0.1:3306/amaan_naleem?useSSL=false&allowPublicKeyRetrieval=true
DB_USER=root
DB_PASSWORD=your_password
```

**Railway** (set automatically by the MySQL plugin)
```
MYSQLHOST  MYSQLPORT  MYSQLDATABASE  MYSQLUSER  MYSQLPASSWORD
```

### 3. Run
Open the project in NetBeans → **Clean and Build** → **Run** on GlassFish.
- Site: `http://localhost:8080/<context>/`
- Admin: `http://localhost:8080/<context>/Admin-SignIn.html`

---

## Content Defaults

`web/assets/js/site-sync.js` holds the default content. Anything saved in the admin panel replaces the matching
default. For projects saved in the admin panel, an empty GitHub link, cover image or key-features list is filled
from the default project with the same title.

---

## Author

**Amaan Naleem** — Software Engineering undergraduate (Birmingham City University · Java Institute)

- GitHub: [@Amaan-Naleem](https://github.com/Amaan-Naleem)
- LinkedIn: _add link_

---

⭐ If you like this project, consider giving it a star!
