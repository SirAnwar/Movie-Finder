# Shareet · شريط

An Arabic (RTL) website for discovering movies and TV shows, with user accounts and a personal favorites list. It started as **Movie Finder**, a vanilla JavaScript project, and version 2 turned it into a full-stack app with its own design, an Express API, a MongoDB database and a custom domain.

**Live:** https://shareetapp.com

![Shareet home page](image.png)

<p align="center">
  <img src="photo_2026-11-29_18-31-38.jpg" width="250" alt="Shareet on mobile">
</p>

## Features

**Browsing**
- Trending movies, TV shows and people (today / this week)
- Upcoming releases, classic films (Hollywood and Arabic) and ranked "best of" lists for movies and TV
- Search across movies, shows and people, plus a "related movies" section based on TMDB keywords
- Titles shown in English with the Arabic title underneath, and posters always in the film's original language
- Details dialog: trailer in the film's original language, genres, runtime or seasons, upcoming release dates and where to watch (JustWatch data)

**Accounts**
- Sign up, log in and log out, with the session kept in a secure httpOnly cookie
- Forgot password: a one-time reset link by email that expires after 15 minutes
- Favorites: save or remove any title with the heart button, on every page; ratings refresh from TMDB when the favorites page opens

**Experience**
- Designed for Arabic first: right-to-left layout, Arabic fonts and Arabic number formatting
- Mobile layout with a floating bottom navigation bar, tested on a real iPhone
- Loading skeletons, empty states, separate messages for "no internet" and "server error", and a notice while the free server wakes up
- Custom 404 page, accessible labels for icon buttons and screen readers

## Built with

| Part | Tools |
|---|---|
| Frontend | HTML, CSS (nesting, logical properties, Grid, Flexbox), JavaScript ES modules |
| Backend | Node.js, Express 5, MVC structure |
| Database | MongoDB Atlas, Mongoose |
| Auth & security | bcryptjs, JSON Web Tokens, httpOnly cookies, express-rate-limit |
| Email | Resend, sending from the site's own domain |
| Data | TMDB API (through a Netlify function that keeps the key secret) |
| Hosting | Netlify (frontend), Render (API), Cloudflare (domain and DNS) |

## How it fits together

```
Browser ── shareetapp.com (Netlify)
              ├── pages, CSS, JS
              ├── /tmdb/*  →  Netlify function  →  TMDB API   (key stays on the server)
              └── /api/*   →  Express API on Render  →  MongoDB Atlas
                                    └── Resend (password reset emails)
```

Netlify forwards `/api/*` to Render, so the browser sees one website. That keeps the login cookie working on Safari and removes the need for CORS.

## API

| Method | Route | What it does |
|---|---|---|
| POST | `/api/auth/register` | Create an account and log in |
| POST | `/api/auth/login` | Log in (rate limited) |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | The logged-in user |
| POST | `/api/auth/forgot-password` | Email a reset link (rate limited) |
| POST | `/api/auth/reset-password` | Set a new password with the link's token |
| GET | `/api/favorites` | The user's favorites, newest first |
| POST | `/api/favorites` | Save a title |
| DELETE | `/api/favorites/:type/:tmdbId` | Remove a title |

## Project structure

```
client/                 Frontend (deployed on Netlify)
  index.html, 404.html
  pages/                Search, upcoming, best of, classics, favorites, auth and legal pages
  js/                   One ES module per job (api, render, details, favorites, session…)
  netlify/functions/    TMDB proxy
  style.css
server/                 Express API (deployed on Render)
  config/  controllers/  middleware/  models/  routes/  services/
  app.js
netlify.toml            Build settings and the /api proxy to Render
```

## Run it locally

You need Node.js, the Netlify CLI and a TMDB API token.

1. `client/.env`
   ```
   TMDB_TOKEN=your_tmdb_token
   ```
2. `server/.env`
   ```
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=a_long_random_string
   RESEND_API_KEY=your_resend_key
   CLIENT_URL=http://localhost:8888
   PORT=3000
   ```
3. Start the API: `cd server`, `npm install`, `npm run dev`
4. Start the site from the project root: `netlify dev`, then open http://localhost:8888

To use the local API instead of the one on Render, point the `/api/*` redirect in `netlify.toml` to `http://localhost:3000/api/:splat`.

## From version 1 to version 2

| | Movie Finder (v1) | Shareet (v2) |
|---|---|---|
| Design | My first layout | A full design system planned before coding: colors, fonts, spacing, desktop and mobile boards |
| Language | English | Arabic, right to left |
| Code | One JavaScript file | ES modules, each with one job |
| Backend | Only a proxy for the API key | Express API, MVC, MongoDB |
| Users | None | Accounts, sessions, password reset, favorites |
| Pages | One page | 13 pages, including a custom 404 |
| Hosting | netlify.app address | Own domain, API on Render, database on Atlas |

## What I learned

**Design**
- Planning the whole design before writing code: tokens for colors, type and spacing, then one board per page and per state
- Building right-to-left layouts with CSS logical properties instead of left and right
- Glass effects with `backdrop-filter`, and the Safari bugs that only show up on a real iPhone

**Frontend**
- Splitting a growing script into ES modules and avoiding circular imports
- Safe rendering: `textContent` for anything the user typed, to prevent XSS
- Checking real API responses before building on them. For example, Arabic requests return no trailers and give Arabic posters, so the site asks for trailers and posters in each film's own language
- Running requests in parallel with `Promise.all`, and ignoring late responses that belong to an old request
- Loading, empty and error states as part of the design, not an afterthought

**Backend**
- Building a REST API with Express in MVC style, and testing every route in Insomnia before connecting the frontend
- Mongoose schemas with validation messages in Arabic, and a compound unique index so a user can't save the same title twice
- One central error handler that turns database errors into clear HTTP responses

**Security**
- Hashing passwords with bcrypt, and never sending the password back from the database
- JWT in an httpOnly cookie, and a token version that logs out every other device after a password reset
- Reset tokens stored only as a hash, used once, and expiring after 15 minutes
- Rate limiting login and reset requests, and reading the real visitor IP behind two proxies
- Keeping every secret in environment variables, and regenerating any key that was exposed

**Deployment**
- Buying a domain and setting up its DNS records for the website and for email (SPF and DKIM)
- Connecting Netlify, Render and MongoDB Atlas, and proxying the API so the browser sees one origin
- Working on a separate `v2` branch and merging it through a pull request

## Credits

- Movie and TV data from [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
- Streaming availability from [JustWatch](https://www.justwatch.com), through TMDB.
