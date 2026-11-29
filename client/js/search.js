import { fetchFromTMDB, fetchList } from "./api.js";
import { loadMovies, renderMovies } from "./render.js";
import "./details.js";
import "./nav.js";

// Elements
const searchInput = document.getElementById("searchInput");
const searchTitle = document.getElementById("searchTitle");
const resultsCount = document.getElementById("resultsCount");
const moviesContainer = document.getElementById("movies");
const emptyState = document.getElementById("emptyState");
const emptyWord = document.getElementById("emptyWord");
const searchDivider = document.getElementById("searchDivider");
const relatedSection = document.getElementById("related");
const relatedTitle = document.getElementById("relatedTitle");
const relatedMovies = document.getElementById("relatedMovies");

// State
const params = new URLSearchParams(location.search);
const query = (params.get("q") || "").trim();

// Start
searchInput.value = query;
if (query) {
    const word = document.createElement("span");
    word.textContent = `"${query}"`;
    searchTitle.append(" عن ", word);
    const data = await loadMovies(moviesContainer, `/search/multi?query=${encodeURIComponent(query)}`, "multi");
    if (data && data.total_results === 0) {
        showEmptyState();
    } else if (data) {
        resultsCount.textContent = `عدد النتائج: ${data.total_results.toLocaleString("ar-EG")}`;
    }
    loadRelated(new Set(data?.results.map((item) => item.id)));
}

// Helpers
function showEmptyState() {
    searchTitle.hidden = true;
    resultsCount.hidden = true;
    searchDivider.hidden = true;
    moviesContainer.innerHTML = "";
    emptyWord.textContent = `"${query}"`;
    emptyState.hidden = false;
}

// "Related" section: popular movies tagged with the first matching TMDB keyword
// (keywords are English only, so Arabic searches usually find none and the section stays hidden)
async function loadRelated(shownIds) {
    try {
        const keywords = await fetchFromTMDB(`/search/keyword?query=${encodeURIComponent(query)}`);
        const keyword = keywords.results[0];
        if (!keyword) return;

        const data = await fetchList(`/discover/movie?with_keywords=${keyword.id}&sort_by=popularity.desc`, "movie");
        const movies = data.results.filter((movie) => !shownIds.has(movie.id)).slice(0, 12);
        if (movies.length === 0) return;

        relatedTitle.textContent = `أفلام مرتبطة بـ "${query}"`;
        renderMovies(relatedMovies, movies, "movie");
        relatedSection.hidden = false;
    } catch {
        // An extra section: on any error it just stays hidden
    }
}
