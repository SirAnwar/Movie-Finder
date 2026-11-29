// Config
const BASE_URL = "/tmdb";

// API
export async function fetchFromTMDB(path, language = "ar") {
    const separator = path.includes("?") ? "&" : "?";
    const response = await fetch(`${BASE_URL}${path}${separator}language=${language}`);
    if (!response.ok) throw new Error(`TMDB error: ${response.status}`);
    return response.json();
}

// Lists: English data + the Arabic title + the poster in the film's own language
export async function fetchList(path, type) {
    const data = await fetchBothLanguages(path);
    await addOriginalPosters(data.results, type);
    return data;
}

// The same list in English and Arabic at the same time; keep English, add arabic_title
async function fetchBothLanguages(path) {
    const [english, arabic] = await Promise.all([
        fetchFromTMDB(path, "en"),
        fetchFromTMDB(path, "ar"),
    ]);
    const arabicTitles = new Map(
        arabic.results.map((item) => [`${item.media_type}:${item.id}`, item.title || item.name])
    );
    english.results.forEach((item) => {
        item.arabic_title = arabicTitles.get(`${item.media_type}:${item.id}`);
    });
    return english;
}

// English films already have their own poster; fetch the others' posters in their language
async function addOriginalPosters(items, type) {
    const foreign = items.filter((item) => {
        const itemType = item.media_type || type;
        return itemType !== "person" && item.original_language !== "en";
    });
    await Promise.all(foreign.map(async (item) => {
        try {
            const images = await fetchFromTMDB(`/${item.media_type || type}/${item.id}/images`, item.original_language);
            const poster = images.posters[0]?.file_path;
            if (poster) item.poster_path = poster;
        } catch {
            // No original poster: keep the English one
        }
    }));
}
