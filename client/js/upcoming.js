import { loadMovies } from "./render.js";
import "./details.js";
import "./nav.js";

// Config
const PAGES = {
    movie: { title: "الأفلام القادمة", date: "primary_release_date" },
    tv: { title: "المسلسلات القادمة", date: "first_air_date" },
};

// Elements
const pageTitle = document.getElementById("pageTitle");
const moviesContainer = document.getElementById("movies");

// ?type=tv shows series, anything else shows movies
const type = new URLSearchParams(location.search).get("type") === "tv" ? "tv" : "movie";
const { title, date } = PAGES[type];

// Header
document.title = `${title} — شريط`;
pageTitle.textContent = title;
document.querySelectorAll(`nav [data-type="${type}"]`).forEach((link) => link.classList.add("active"));

// Not released yet (from tomorrow), most popular first, up to 5 pages
const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
loadMovies(moviesContainer, `/discover/${type}?${date}.gte=${tomorrow}&sort_by=popularity.desc`, type, 1, 5);
