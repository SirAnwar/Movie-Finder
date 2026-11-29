import { fetchList } from "./api.js";
import { markSavedHearts, rememberItem } from "./favorites.js";
import { createIcon } from "./icons.js";
import { showToast } from "./toast.js";

// Config
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";
export const DEPARTMENTS = {
    Acting: "تمثيل",
    Directing: "إخراج",
    Writing: "كتابة",
    Production: "إنتاج",
    Sound: "صوت",
    Camera: "تصوير",
    Editing: "مونتاج",
    Art: "تصميم فني",
    Crew: "طاقم العمل",
    "Costume & Make-Up": "أزياء ومكياج",
    "Visual Effects": "مؤثرات بصرية",
    Lighting: "إضاءة",
    Creator: "صناعة المحتوى",
};
export const ARABIC = /[؀-ۿ]/;
const TYPE_NAMES = {
    movie: "فيلم",
    tv: "مسلسل",
};
const ERRORS = {
    offline: {
        icon: "M1 9a16 16 0 0 1 22 0M5 13a10 10 0 0 1 14 0M9 17a4 4 0 0 1 6 0M2 2l20 20",
        title: "لا يوجد اتصال بالإنترنت",
        text: "يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.",
    },
    server: {
        icon: "M5 4h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM2 8h20M7 4v4M12 4v4M17 4v4",
        title: "المشكلة من جانبنا، وليس منك",
        text: "حدث خلل مؤقت في الخادم ولم نتمكّن من إتمام طلبك. يرجى المحاولة مرة أخرى بعد قليل.",
    },
};

// Elements
const loadMoreButton = document.getElementById("loadMore");

// State
let lastLoad = { container: null, path: "", type: "", page: 1, maxPages: Infinity };

// Load more
loadMoreButton?.addEventListener("click", () => {
    loadMovies(lastLoad.container, lastLoad.path, lastLoad.type, lastLoad.page + 1, lastLoad.maxPages);
});

// Helpers
export function getImageUrl(path) {
    return path ? IMAGE_URL + path : "/images/no-image.svg";
}
export function getRatingClass(score) {
    if (score >= 7) return "high";
    if (score >= 5) return "mid";
    return "low";
}
export function formatDate(dateString) {
    if (!dateString) return "تاريخ غير معروف";
    return new Date(dateString).toLocaleDateString("ar-EG", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    });
}
export function formatRating(score) {
    return score.toLocaleString("ar-EG", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

// English title on top (untranslated films fall back to their original title), Arabic under it
export function getTitles(movie) {
    const title = movie.title || movie.name;
    const original = movie.original_title || movie.original_name;
    const arabic = movie.arabic_title;
    let titleLang = "en";
    if (ARABIC.test(title)) titleLang = "ar";
    else if (title === original) titleLang = movie.original_language;
    const subtitle = arabic && arabic !== title && ARABIC.test(arabic) ? arabic : "";
    return { title, titleLang, subtitle };
}

// Cards
function createMovieCard(movie, type, mixed) {
    const { title, titleLang, subtitle } = getTitles(movie);
    const date = movie.release_date || movie.first_air_date;
    const rating = formatRating(movie.vote_average);
    const ratingClass = getRatingClass(movie.vote_average);
    const upcoming = date && new Date(date) > new Date();

    let badge = "";
    if (upcoming) badge = `<span class="badge">قادم</span>`;
    else if (movie.vote_count > 0) badge = `<span class="rating ${ratingClass}">${rating}</span>`;

    return `
        <article class="movie" data-id="${movie.id}" data-type="${type}" data-lang="${movie.original_language}">
            <div class="poster">
                <img src="${getImageUrl(movie.poster_path)}" alt="${title}">
                <button class="heart" aria-label="إضافة إلى المفضلة">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.3C.6 8.4 2.4 5 6 5c2 0 3.4 1 4 2.2.6-1.2 2-2.2 4-2.2 3.6 0 5.4 3.4 4 6.7-2.5 4.7-10 9.3-10 9.3z"/></svg>
                </button>
                ${badge}
            </div>
            <h3 lang="${titleLang}">${title}</h3>
            ${subtitle ? `<p class="arabic-title">${subtitle}</p>` : ""}
            <p>${formatDate(date)}${mixed ? ` · ${TYPE_NAMES[type]}` : ""}</p>
        </article>`;
}
function createPersonCard(person) {
    return `
        <article class="movie" data-id="${person.id}" data-type="person">
            <div class="poster">
                <img src="${getImageUrl(person.profile_path)}" alt="${person.name}">
            </div>
            <h3>${person.name}</h3>
            ${person.original_name && person.original_name !== person.name ? `<p class="original">${person.original_name}</p>` : ""}
            <p>${DEPARTMENTS[person.known_for_department] || person.known_for_department}</p>
        </article>`;
}

// Render
export function renderMovies(container, movies, type, append) {
    if (movies.length === 0 && !append) {
        showMessage(container, "لا توجد نتائج.");
        return;
    }
    const mixed = type === "all" || type === "multi";
    const cards = movies.map((item) => {
        const itemType = item.media_type || type;
        if (itemType === "person") return createPersonCard(item);
        rememberItem(itemType, item);
        return createMovieCard(item, itemType, mixed);
    }).join("");
    if (append) {
        container.insertAdjacentHTML("beforeend", cards);
    } else {
        container.innerHTML = cards;
    }
    markSavedHearts(container);
}
export function showMessage(container, text) {
    container.innerHTML = `<p class="message">${text}</p>`;
}

// Loading: shimmering poster-shaped boxes until the results arrive
export function showSkeleton(container, count = 12) {
    const label = document.createElement("span");
    label.className = "visually-hidden";
    label.textContent = "جارٍ التحميل…";

    const boxes = Array.from({ length: count }, () => {
        const box = document.createElement("div");
        box.className = "skeleton";
        return box;
    });

    container.replaceChildren(label, ...boxes);
}

// Error box in place of the cards (States / error page boards), with a retry button
export function showError(container, error, retry) {
    const offline = !navigator.onLine || error instanceof TypeError;
    const { icon, title, text } = offline ? ERRORS.offline : ERRORS.server;

    const iconBox = document.createElement("div");
    iconBox.className = offline ? "empty-icon" : "empty-icon is-danger";
    iconBox.append(createIcon(icon));

    const heading = document.createElement("h2");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = text;

    const button = document.createElement("button");
    button.className = "btn btn-primary";
    button.textContent = "إعادة المحاولة";
    button.addEventListener("click", retry);

    const box = document.createElement("div");
    box.className = "empty-state";
    box.setAttribute("role", "alert");
    box.append(iconBox, heading, paragraph, button);

    container.replaceChildren(box);
}

// Load
export async function loadMovies(container, path, type, page = 1, maxPages = Infinity) {
    if (page === 1) showSkeleton(container);
    if (loadMoreButton) loadMoreButton.hidden = true;
    lastLoad = { container, path, type, page, maxPages };
    const separator = path.includes("?") ? "&" : "?";
    try {
        const data = await fetchList(`${path}${separator}page=${page}`, type);
        renderMovies(container, data.results, type, page > 1);
        if (loadMoreButton) loadMoreButton.hidden = data.page >= Math.min(data.total_pages, maxPages);
        return data;
    } catch (error) {
        console.error(error);
        if (page === 1) {
            showError(container, error, () => loadMovies(container, path, type, page, maxPages));
        } else {
            // "Load more" failed: keep the cards already shown
            showToast("تعذّر تحميل المزيد، حاول مرة أخرى", "danger");
            if (loadMoreButton) loadMoreButton.hidden = false;
        }
    }
}
