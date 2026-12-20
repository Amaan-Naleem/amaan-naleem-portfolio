<p align="center">
  <img src=".github/readme/banner.svg" width="100%" alt="Amaan Naleem — Full-stack Java developer portfolio">
</p>

<p align="center">
  <a href="https://github.com/Amaan-Naleem/amaan-naleem-portfolio/actions/workflows/ci.yml"><img src="https://github.com/Amaan-Naleem/amaan-naleem-portfolio/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Java-Servlets-2d4a2d?style=flat-square&logo=openjdk&logoColor=f5f0e8&labelColor=1a3a1a" alt="Java Servlets">
  <img src="https://img.shields.io/badge/Hibernate-4.3-2d4a2d?style=flat-square&logo=hibernate&logoColor=f5f0e8&labelColor=1a3a1a" alt="Hibernate">
  <img src="https://img.shields.io/badge/MySQL-8-2d4a2d?style=flat-square&logo=mysql&logoColor=f5f0e8&labelColor=1a3a1a" alt="MySQL">
  <img src="https://img.shields.io/badge/Docker-Tomcat_9-2d4a2d?style=flat-square&logo=docker&logoColor=f5f0e8&labelColor=1a3a1a" alt="Docker">
  <img src="https://img.shields.io/badge/JavaScript-vanilla-2d4a2d?style=flat-square&logo=javascript&logoColor=f5f0e8&labelColor=1a3a1a" alt="Vanilla JavaScript">
</p>

<p align="center">
  <a href="https://amaan-naleem.onrender.com"><img src="https://img.shields.io/badge/Live_site-amaan--naleem.onrender.com-c9a96e?style=for-the-badge&logo=render&logoColor=1a3a1a&labelColor=f5f0e8" alt="Live site"></a>
</p>

<p align="center">
  A full-stack, database-backed personal portfolio with its own secure admin panel, built with
  <b>Java Servlets, Hibernate and MySQL</b> and no front-end framework.<br>
  Every piece of content is managed from the dashboard and stored in the database.
  Visitors, contact messages and admin activity are tracked from real usage.
</p>

<p align="center"><img src=".github/readme/stats.svg" width="100%" alt="210k PBKDF2 iterations · 11 REST endpoints · 5 Hibernate entities · 0 front-end frameworks"></p>

<p align="center"><img src=".github/readme/divider.svg" width="100%" alt=""></p>

## Highlights

| | |
|---|---|
| **Admin CMS** | Edit settings, projects, skills, education, experience, social links and the CV without redeploying |
| **Live dashboard** | Visitors online now, total views, contact messages and an activity log, refreshed every few seconds |
| **Email alerts** | New contact messages are emailed to me through the Resend API (plain `HttpURLConnection`, no extra jar) |
| **Security** | PBKDF2-HMAC-SHA256 (210k iterations), session fixation protection, CSRF header check, rate limiting per IP and per account, honeypot, CSP, HSTS, `HttpOnly` + `Secure` + `SameSite=Strict` cookies |
| **Performance** | ETag / `304 Not Modified` on the content API, WebP images, lazy loading, animations that stop when idle or hidden |
| **Accessibility** | Skip link, ARIA labels, visible focus, keyboard-friendly menu, respects `prefers-reduced-motion` |
| **SEO** | Content written into the HTML by the server, absolute Open Graph / Twitter tags and canonical URL, JSON-LD, `robots.txt`, `sitemap.xml`, custom 404 |
| **Quality** | JUnit 5 tests and a GitHub Actions pipeline that compiles, tests and builds the Docker image |

<p align="center"><img src=".github/readme/divider.svg" width="100%" alt=""></p>

## Architecture

```mermaid
flowchart LR
    V[Visitor browser] -- "GET /api/site (ETag)" --> S[Servlets on Tomcat]
    V -- "POST /api/contact, /api/track" --> S
    A[Admin browser] -- "session cookie + X-Requested-With" --> S
    S -- Hibernate + c3p0 --> D[(MySQL / TiDB Cloud)]
    S -- "HTTPS" --> R[Resend email API]
```

- **Public page** (`index.html`): static HTML/CSS/JS. Content comes from `/api/site` and is cached in
  `localStorage`, so repeat visits render instantly and then refresh.
- **Admin page** (`Admin-Page.html`): talks only to `/api/admin/*`. Every write needs a valid session **and**
  the `X-Requested-With` header.
- **Filters**: `SecurityHeaders` adds CSP, HSTS and the other headers to every response.

### Why it is built this way
- **Plain servlets instead of a framework**: to show I understand the request lifecycle, sessions, filters and
  JSON handling that frameworks hide.
- **Content stored as one JSON document**: the site has one owner and a few kilobytes of content, so a single
  versioned row keeps saves atomic and the admin UI simple. Visitors, messages and the activity log, which grow,
  are proper relational tables.
- **No third-party analytics**: visits are counted with a random ID only, with no IP addresses or cookies stored.

<p align="center"><img src=".github/readme/divider.svg" width="100%" alt=""></p>

## Tech stack

| Layer      | Technology                                          |
|------------|-----------------------------------------------------|
| Frontend   | HTML5, CSS3, vanilla JavaScript (Canvas, IntersectionObserver) |
| Backend    | Java Servlets (Java EE), Gson                        |
| ORM        | Hibernate 4.3 + c3p0 connection pool                 |
| Database   | MySQL 8 locally · TiDB Cloud (MySQL-compatible) in production |
| Server     | GlassFish 5 locally · Tomcat 9 in Docker             |
| Hosting    | Render (Docker)                                      |
| CI         | GitHub Actions · JUnit 5                             |

<p align="center"><img src=".github/readme/divider.svg" width="100%" alt=""></p>

## API

| Method | Endpoint             | Access | Purpose                                   |
|--------|----------------------|--------|-------------------------------------------|
| GET    | `/api/site`          | Public | Site content (ETag)                       |
| POST   | `/api/contact`       | Public | Send a contact message (rate limited)     |
| POST   | `/api/track`         | Public | Record a visit / keep "online now" fresh  |
| GET    | `/api/health`        | Public | Health check (database ping)              |
| GET    | `/cv`                | Public | Download the CV                           |
| GET    | `/robots.txt`, `/sitemap.xml` | Public | Generated with the site's address |
| POST   | `/AdminSignIn`       | Public | Admin login                               |
| GET/POST | `/api/admin/site`  | Admin  | Read / save site content                  |
| GET    | `/api/admin/live`    | Admin  | Live stats, visitors, messages, activity  |
| POST   | `/api/admin/action`  | Admin  | Mark read, delete, log entries            |
| POST   | `/api/admin/logout`  | Admin  | Log out                                   |

<p align="center"><img src=".github/readme/divider.svg" width="100%" alt=""></p>

## Project structure

```
├── src/java
│   ├── controller/   # Servlets and the security filter
│   ├── hibernate/    # Entities: User, SiteData, Visitor, ContactMessage, ActivityLog
│   ├── model/        # PasswordUtil, RateLimiter, Notifier, Util
│   └── hibernate.cfg.xml
├── test/model/       # JUnit 5 tests
├── web
│   ├── index.html, Admin-SignIn.html, Admin-Page.html, 404.html
│   ├── WEB-INF/web.xml       # session cookie settings, error page
│   ├── META-INF/context.xml  # SameSite cookie (Tomcat)
│   ├── assets/css, assets/js
│   └── images/
├── lib/              # Dependency jars
├── Dockerfile
└── .github/workflows/  # ci.yml, keep-alive.yml
```

<p align="center"><img src=".github/readme/divider.svg" width="100%" alt=""></p>

## Running locally

<p align="center"><img src=".github/readme/terminal.svg" width="100%" alt="Building and running the Docker image, then checking /api/health"></p>

**Prerequisites:** JDK 8+, GlassFish 5, MySQL 8, NetBeans.

1. Create the database:
   ```sql
   CREATE DATABASE amaan_naleem;
   ```
   Tables are created on first run (`hibernate.hbm2ddl.auto=update`). Insert one admin row into `user` with
   `verification = 'verified'` and a PBKDF2 hash as the password (plain-text passwords are rejected):
   ```bash
   java -cp build/web/WEB-INF/classes model.PasswordUtil "your-password"
   ```
2. Set the environment variables (or `-D` JVM options in GlassFish):
   ```
   DB_URL=jdbc:mysql://127.0.0.1:3306/amaan_naleem?useSSL=false&allowPublicKeyRetrieval=true
   DB_USER=root
   DB_PASSWORD=your_password
   TRUSTED_PROXY_HOPS=0
   ```
3. Open in NetBeans → **Clean and Build** → **Run**.

Or with Docker:
```bash
docker build -t portfolio .
docker run -p 8080:8080 -e DB_URL=... -e DB_USER=... -e DB_PASSWORD=... -e TRUSTED_PROXY_HOPS=0 portfolio
```

<p align="center"><img src=".github/readme/divider.svg" width="100%" alt=""></p>

## Deploying (Render + TiDB Cloud)

| Variable | Example | Notes |
|---|---|---|
| `DB_HOST` | `gateway01.ap-southeast-1.prod.aws.tidbcloud.com` | from TiDB Cloud → Connect |
| `DB_PORT` | `4000` | |
| `DB_NAME` | `amaan_naleem` | |
| `DB_USER` / `DB_PASSWORD` | | |
| `DB_SSL_MODE` | `VERIFY_IDENTITY` | default; TiDB Cloud requires TLS |
| `SITE_URL` | `https://amaan-naleem.onrender.com` | used in link previews and the sitemap |
| `TRUSTED_PROXY_HOPS` | `1` | default; Render has one proxy in front |
| `RESEND_API_KEY` | `re_...` | optional: email alerts for new messages |
| `NOTIFY_EMAIL` | your email | optional |

**Keep the free instance awake.** Render's free tier sleeps after 15 minutes without traffic, and a sleeping
server can make Google index an empty page. `.github/workflows/keep-alive.yml` pings `/api/health` every 10
minutes: add a repository variable `SITE_URL` (Settings → Secrets and variables → Actions → Variables).
A free uptime monitor (UptimeRobot, cron-job.org) on the same URL is a good backup, since GitHub can delay
scheduled runs.

**First paint without waiting.** `HomePage` writes the current content into `index.html`, so the projects, bio
and skills are in the first response; `/api/site` is only used to stay in sync afterwards.

## Getting it on Google

1. Set `SITE_URL` on Render to the final address (a custom domain if you have one).
2. Add the site in [Google Search Console](https://search.google.com/search-console) (URL-prefix property,
   verify with the HTML-tag method or DNS).
3. Submit `/sitemap.xml`, then use **URL inspection → Request indexing** on the home page.

<p align="center"><img src=".github/readme/divider.svg" width="100%" alt=""></p>

## Tests

```bash
# what CI runs
javac -cp "lib/*:servlet-api.jar" -d out/classes $(find src/java -name "*.java")
javac -cp "out/classes:junit-platform-console-standalone.jar" -d out/test-classes $(find test -name "*.java")
java -jar junit-platform-console-standalone.jar -cp out/classes:out/test-classes --scan-class-path
```

<p align="center"><img src=".github/readme/divider.svg" width="100%" alt=""></p>

## Author

**Amaan Naleem**, BSc (Hons) Software Engineering undergraduate (Birmingham City University · Java Institute)

- Portfolio: [amaan-naleem.onrender.com](https://amaan-naleem.onrender.com)
- GitHub: [@Amaan-Naleem](https://github.com/Amaan-Naleem)
- LinkedIn: [amaan-naleem-developer](https://www.linkedin.com/in/amaan-naleem-developer)

<p align="center"><img src=".github/readme/footer.svg" width="100%" alt="Thanks for visiting"></p>
