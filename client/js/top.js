import { fetchFromTMDB } from "./api.js";
import { getImageUrl, formatRating, getRatingClass, ARABIC, showSkeleton, showError } from "./render.js";
import { rememberItem, markSavedHearts } from "./favorites.js";
import "./details.js";
import "./nav.js";

// Config
const PAGES = {
    movie: { title: "أفضل الأفلام", name: "title", original: "original_title", date: "release_date" },
    tv: { title: "أفضل المسلسلات", name: "name", original: "original_name", date: "first_air_date" },
};
// How many titles each list shows (decided in the plan)
const LIMITS = {
    movie: { popular: 500, rated: 100 },
    tv: { popular: 100, rated: 50 },
};
const STAR_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.9-6.2 3.9 1.6-7L2 9.2l7.1-.6z"/></svg>`;
const HEART_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.3C.6 8.4 2.4 5 6 5c2 0 3.4 1 4 2.2.6-1.2 2-2.2 4-2.2 3.6 0 5.4 3.4 4 6.7-2.5 4.7-10 9.3-10 9.3z"/></svg>`;

// Elements
const pageTitle = document.getElementById("pageTitle");
const rankList = document.getElementById("rankList");
const showMoreButton = document.getElementById("showMore");
const sortButtons = document.querySelectorAll("[data-sort]");

// State
const type = new URLSearchParams(location.search).get("type") === "tv" ? "tv" : "movie";
const config = PAGES[type];
let sort = "rated";
let page = 0;

// Genre names in Arabic, by id (loaded once, at the same time as the first page)
const genresReady = fetchFromTMDB(`/genre/${type}/list`)
    .then((data) => new Map(data.genres.map((genre) => [genre.id, genre.name])))
    .catch(() => new Map());

// Header
document.title = `${config.title} — شريط`;
pageTitle.textContent = config.title;
document.querySelectorAll(`nav [data-type="${type}"]`).forEach((link) => link.classList.add("active"));

// One numbered row: rank, poster, title, year · genres, rating, heart
function createRow(item, rank, genres) {
    const title = item[config.name];
    const original = item[config.original];
    const year = item[config.date]?.slice(0, 4);
    const genreNames = item.genre_ids.map((id) => genres.get(id)).filter(Boolean).slice(0, 2).join("، ");
    const meta = [year && Number(year).toLocaleString("ar-EG", { useGrouping: false }), genreNames].filter(Boolean).join(" · ");

    return `
        <li class="rank-row" data-id="${item.id}" data-type="${type}" data-lang="${item.original_language}">
            <span class="rank">${rank.toLocaleString("ar-EG")}</span>
            <img class="rank-poster" src="${getImageUrl(item.poster_path)}" alt="">
            <div class="rank-info">
                <h3 ${ARABIC.test(title) ? "" : `lang="${item.original_language}"`}>${title}</h3>
                ${original !== title ? `<p class="original" lang="${item.original_language}">${original}</p>` : ""}
                <p>${meta}</p>
            </div>
            <span class="rank-rating ${getRatingClass(item.vote_average)}">${STAR_ICON}${formatRating(item.vote_average)}</span>
            <button class="heart" aria-label="إضافة إلى المفضّلة">${HEART_ICON}</button>
        </li>`;
}

// Load the next 20 (page 1 replaces the list)
async function loadPage() {
    page++;
    showMoreButton.hidden = true;
    if (page === 1) showSkeleton(rankList, 6);

    const path = sort === "rated" ? `/${type}/top_rated?page=${page}` : `/discover/${type}?sort_by=vote_count.desc&page=${page}`;
    try {
        const [data, genres] = await Promise.all([fetchFromTMDB(path), genresReady]);
        const limit = LIMITS[type][sort];
        const rows = data.results
            .map((item, index) => ({ item, rank: (page - 1) * 20 + index + 1 }))
            .filter(({ rank }) => rank <= limit)
            .map(({ item, rank }) => {
                rememberItem(type, item);
                return createRow(item, rank, genres);
            })
            .join("");

        if (page === 1) rankList.innerHTML = rows;
        else rankList.insertAdjacentHTML("beforeend", rows);
        markSavedHearts(rankList);
        showMoreButton.hidden = page * 20 >= limit || page >= data.total_pages;
    } catch (error) {
        console.error(error);
        page--;
        if (page === 0) showError(rankList, error, loadPage);
        else showMoreButton.hidden = false;
    }
}

// Sort toggle: start again from page 1
sortButtons.forEach((button) => {
    button.addEventListener("click", () => {
        sortButtons.forEach((btn) => btn.classList.toggle("active", btn === button));
        sort = button.dataset.sort;
        page = 0;
        loadPage();
    });
});

showMoreButton.addEventListener("click", loadPage);

// Start
loadPage();
