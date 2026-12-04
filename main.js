const elResult = document.querySelector(".result");
const elList = document.querySelector(".list");
const elSearch = document.querySelector("#movie-search");
const elSort = document.querySelector("#movie-sort");
const elGenres = document.querySelector(".genre-filters");
const elSavedToggle = document.querySelector(".saved-toggle");
const elSavedCount = document.querySelector(".saved-count");
const elTopWatchlist = document.querySelector(".top-watchlist");
const elTopWatchlistCount = document.querySelector(".top-watchlist-count");
const elVisibleCount = document.querySelector(".visible-count");
const elResultsTitle = document.querySelector(".results-heading h2");
const elSpotlight = document.querySelector(".spotlight");
const elSpotlightTitle = document.querySelector(".spotlight-title");
const elSpotlightYear = document.querySelector(".spotlight-year");
const elSpotlightGenres = document.querySelector(".spotlight-genres");
const elSpotlightOverview = document.querySelector(".spotlight-overview");
const elSpotlightBackdrop = document.querySelector(".spotlight-backdrop");
const elSpotlightArt = document.querySelector(".spotlight-art");
const elSpotlightSave = document.querySelector(".spotlight-save");
const elMoodOptions = document.querySelector(".mood-options");
const elMoodResult = document.querySelector(".mood-result");
const elMovieDialog = document.querySelector(".movie-dialog");
const elDialogPosterWrap = document.querySelector(".dialog-poster-wrap");
const elDialogPoster = document.querySelector(".dialog-poster");
const elDialogPosterFallback = document.querySelector(".dialog-poster-fallback");
const elDialogTitle = document.querySelector("#dialog-title");
const elDialogYear = document.querySelector(".dialog-year");
const elDialogGenres = document.querySelector(".dialog-genres");
const elDialogOverview = document.querySelector(".dialog-overview");
const elDialogSave = document.querySelector(".dialog-save");
const elEmptyState = document.querySelector(".empty-state");
const elReset = document.querySelector(".reset-button");

const STORAGE_KEY = "frame-watchlist";
const filmsList = Array.isArray(films) ? films : [];
const featuredFilm =
  filmsList.find((film) => String(film.id) === "299534") || filmsList[0];
const moods = {
  laugh: {
    genres: ["Comedy", "Animation", "Family"],
    message: "A lighter pick for a laugh and an easy night in.",
  },
  adventure: {
    genres: ["Adventure", "Fantasy", "Action", "Science Fiction"],
    message: "Big worlds, bold journeys, and a little escape.",
  },
  thrill: {
    genres: ["Mystery", "Thriller", "Horror"],
    message: "For a tense watch and a few good surprises.",
  },
  heart: {
    genres: ["Romance", "Drama", "Music", "Family"],
    message: "A story with a little more heart.",
  },
};
let activeGenre = "All films";
let showSavedOnly = false;
let savedIds = readSavedIds();
let activeMood = null;
let currentMoodFilm = null;
let currentDialogFilm = null;
let dialogReturnFocus = null;

function readSavedIds() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return new Set(Array.isArray(stored) ? stored.map(String) : []);
  } catch {
    return new Set();
  }
}

function saveWatchlist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...savedIds]));
  } catch {
    // The watchlist still works for this visit if browser storage is unavailable.
  }
}

function toggleSaved(filmId) {
  const id = String(filmId);
  if (savedIds.has(id)) {
    savedIds.delete(id);
  } else {
    savedIds.add(id);
  }
  saveWatchlist();
  updateSavedCount();
  updateSpotlightSave();
  updateMoodSaveButton();
  updateDialogSaveButton();
  if (showSavedOnly) {
    renderFilms();
  } else {
    updateMovieCardSaves();
  }
}

function formatYear(timestamp) {
  const date = Number(timestamp);
  if (!Number.isFinite(date) || date <= 0) return "Release year unknown";
  const milliseconds = date < 100000000000 ? date * 1000 : date;
  const year = new Date(milliseconds).getFullYear();
  return Number.isFinite(year) ? String(year) : "Release year unknown";
}

function createGenreFilters() {
  const genres = new Set();
  filmsList.forEach((film) => {
    (film.genres || []).forEach((genre) => genres.add(genre));
  });

  ["All films", ...[...genres].sort((a, b) => a.localeCompare(b))].forEach(
    (genre) => {
      const button = document.createElement("button");
      button.className = "genre-chip";
      button.type = "button";
      button.textContent = genre;
      button.dataset.genre = genre;
      button.setAttribute("aria-pressed", String(genre === activeGenre));
      button.addEventListener("click", () => {
        activeGenre = genre;
        updateGenreButtons();
        renderFilms();
      });
      elGenres.appendChild(button);
    },
  );
}

function updateGenreButtons() {
  elGenres.querySelectorAll(".genre-chip").forEach((button) => {
    const isActive = button.dataset.genre === activeGenre;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function createMovieCard(film, index) {
  const card = document.createElement("article");
  card.className = "movie-card";
  card.style.setProperty("--card-index", Math.min(index, 8));

  const posterWrap = document.createElement("div");
  posterWrap.className = "poster-wrap";
  const image = document.createElement("img");
  image.className = "movie-poster";
  image.src = film.poster || "";
  image.alt = `${film.title} poster`;
  image.loading = "lazy";
  image.decoding = "async";
  image.addEventListener(
    "error",
    () => {
      image.remove();
      posterWrap.classList.add("poster-fallback");
      const fallback = document.createElement("span");
      fallback.textContent = film.title || "Film";
      posterWrap.appendChild(fallback);
    },
    { once: true },
  );

  const year = document.createElement("span");
  year.className = "poster-year";
  year.textContent = formatYear(film.release_date);

  const bookmark = document.createElement("button");
  bookmark.className = "bookmark-button";
  bookmark.type = "button";
  bookmark.dataset.filmId = String(film.id);
  bookmark.dataset.title = film.title || "this film";
  bookmark.setAttribute("aria-label", `Save ${film.title} to watchlist`);
  bookmark.setAttribute("aria-pressed", String(savedIds.has(String(film.id))));
  bookmark.innerHTML = '<span aria-hidden="true">♡</span>';
  if (savedIds.has(String(film.id))) {
    bookmark.classList.add("is-saved");
    bookmark.setAttribute("aria-label", `Remove ${film.title} from watchlist`);
  }
  bookmark.addEventListener("click", () => {
    toggleSaved(film.id);
  });

  posterWrap.append(image, year, bookmark);

  const content = document.createElement("div");
  content.className = "movie-info";
  const title = document.createElement("h3");
  title.className = "movie-title";
  title.textContent = film.title || "Untitled film";
  const overview = document.createElement("p");
  overview.className = "movie-overview";
  overview.textContent =
    film.overview || "No story details are available for this film yet.";
  const tags = document.createElement("div");
  tags.className = "movie-tags";
  (film.genres || []).slice(0, 2).forEach((genre) => {
    const tag = document.createElement("span");
    tag.textContent = genre;
    tags.appendChild(tag);
  });
  const detailsButton = document.createElement("button");
  detailsButton.className = "movie-details-button";
  detailsButton.type = "button";
  detailsButton.dataset.filmId = String(film.id);
  detailsButton.textContent = "View details  ↗";
  detailsButton.setAttribute("aria-label", `View details for ${film.title}`);
  detailsButton.addEventListener("click", () => {
    openMovieDialog(film, detailsButton);
  });

  content.append(title, overview, tags, detailsButton);
  card.append(posterWrap, content);
  return card;
}

function renderFilms() {
  const query = elSearch.value.trim().toLocaleLowerCase();
  elResultsTitle.textContent = showSavedOnly ? "Your watchlist" : activeGenre;
  let visibleFilms = filmsList.filter((film) => {
    const matchesGenre =
      activeGenre === "All films" || (film.genres || []).includes(activeGenre);
    const matchesSaved = !showSavedOnly || savedIds.has(String(film.id));
    const searchableText = [
      film.title || "",
      film.overview || "",
      (film.genres || []).join(" "),
    ]
      .join(" ")
      .toLocaleLowerCase();
    return matchesGenre && matchesSaved && searchableText.includes(query);
  });

  if (elSort.value === "title") {
    visibleFilms.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  } else if (elSort.value === "newest" || elSort.value === "oldest") {
    const direction = elSort.value === "newest" ? -1 : 1;
    visibleFilms.sort(
      (a, b) => (Number(a.release_date) - Number(b.release_date)) * direction,
    );
  }

  elList.replaceChildren(
    ...visibleFilms.map((film, index) => createMovieCard(film, index)),
  );
  elVisibleCount.textContent = `${visibleFilms.length} ${
    visibleFilms.length === 1 ? "film" : "films"
  }`;
  elEmptyState.hidden = visibleFilms.length > 0;
  elList.hidden = visibleFilms.length === 0;
}

function updateSavedCount() {
  elSavedCount.textContent = savedIds.size;
  elTopWatchlistCount.textContent = savedIds.size;
  elSavedToggle.setAttribute("aria-pressed", String(showSavedOnly));
  elSavedToggle.classList.toggle("is-active", showSavedOnly);
  elSavedToggle.querySelector("span").textContent = showSavedOnly
    ? "♥"
    : "♡";
  elTopWatchlist.setAttribute("aria-pressed", String(showSavedOnly));
  elTopWatchlist.classList.toggle("is-active", showSavedOnly);
  elTopWatchlist.querySelector("span").textContent = showSavedOnly
    ? "♥"
    : "♡";
}

function updateMovieCardSaves() {
  elList.querySelectorAll(".bookmark-button").forEach((button) => {
    const isSaved = savedIds.has(button.dataset.filmId);
    button.classList.toggle("is-saved", isSaved);
    button.setAttribute("aria-pressed", String(isSaved));
    button.setAttribute(
      "aria-label",
      `${isSaved ? "Remove" : "Save"} ${button.dataset.title} ${
        isSaved ? "from" : "to"
      } watchlist`,
    );
    button.querySelector("span").textContent = isSaved ? "♥" : "♡";
  });
}

function openMovieDialog(film, trigger) {
  currentDialogFilm = film;
  dialogReturnFocus = trigger;
  elDialogTitle.textContent = film.title || "Untitled film";
  elDialogYear.textContent = formatYear(film.release_date);
  elDialogOverview.textContent =
    film.overview || "No story details are available for this film yet.";
  elDialogGenres.replaceChildren();
  (film.genres || []).forEach((genre) => {
    const tag = document.createElement("span");
    tag.textContent = genre;
    elDialogGenres.appendChild(tag);
  });

  elDialogPosterWrap.classList.remove("has-fallback");
  elDialogPosterFallback.hidden = Boolean(film.poster);
  elDialogPosterFallback.textContent = film.title || "Film";
  if (film.poster) {
    elDialogPoster.hidden = false;
    elDialogPoster.alt = `${film.title || "Film"} poster`;
    elDialogPoster.onerror = () => {
      elDialogPoster.hidden = true;
      elDialogPosterFallback.hidden = false;
      elDialogPosterWrap.classList.add("has-fallback");
    };
    elDialogPoster.src = film.poster;
  } else {
    elDialogPoster.hidden = true;
    elDialogPosterWrap.classList.add("has-fallback");
  }

  updateDialogSaveButton();
  elMovieDialog.showModal();
}

function updateDialogSaveButton() {
  if (!currentDialogFilm) return;
  const isSaved = savedIds.has(String(currentDialogFilm.id));
  elDialogSave.setAttribute("aria-pressed", String(isSaved));
  elDialogSave.classList.toggle("is-saved", isSaved);
  elDialogSave.querySelector(".dialog-save-icon").textContent = isSaved
    ? "♥"
    : "♡";
  elDialogSave.querySelector(".dialog-save-label").textContent = isSaved
    ? "Saved to watchlist"
    : "Save to watchlist";
  elDialogSave.setAttribute(
    "aria-label",
    `${isSaved ? "Remove" : "Save"} ${currentDialogFilm.title || "this film"} ${
      isSaved ? "from" : "to"
    } watchlist`,
  );
}

function updateSpotlightSave() {
  if (!featuredFilm) return;
  const isSaved = savedIds.has(String(featuredFilm.id));
  elSpotlightSave.setAttribute("aria-pressed", String(isSaved));
  elSpotlightSave.classList.toggle("is-saved", isSaved);
  elSpotlightSave.querySelector(".spotlight-save-icon").textContent = isSaved
    ? "♥"
    : "♡";
  elSpotlightSave.querySelector(".spotlight-save-label").textContent = isSaved
    ? "In your watchlist"
    : "Add to watchlist";
}

function renderSpotlight() {
  if (!featuredFilm) {
    elSpotlight.hidden = true;
    return;
  }

  elSpotlightTitle.textContent = featuredFilm.title || "Tonight's feature";
  elSpotlightYear.textContent = formatYear(featuredFilm.release_date);
  elSpotlightGenres.textContent = (featuredFilm.genres || [])
    .slice(0, 2)
    .join("  ·  ");
  const overview = featuredFilm.overview || "A great film is waiting to be discovered.";
  elSpotlightOverview.textContent =
    overview.length > 190 ? `${overview.slice(0, 187).trimEnd()}…` : overview;
  if (featuredFilm.poster) {
    elSpotlightArt.src = featuredFilm.poster;
    elSpotlightBackdrop.style.setProperty(
      "--spotlight-image",
      `url("${featuredFilm.poster}")`,
    );
  } else {
    elSpotlightArt.hidden = true;
  }
  elSpotlightArt.addEventListener(
    "error",
    () => {
      elSpotlightArt.hidden = true;
      elSpotlight.classList.add("spotlight-no-art");
    },
    { once: true },
  );
  updateSpotlightSave();
}

function pickMoodFilm(moodKey) {
  const mood = moods[moodKey];
  if (!mood) return;

  activeMood = moodKey;
  elMoodOptions.querySelectorAll(".mood-option").forEach((button) => {
    const isActive = button.dataset.mood === moodKey;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  const matches = filmsList.filter((film) =>
    (film.genres || []).some((genre) => mood.genres.includes(genre)),
  );
  const newMatches = matches.filter(
    (film) => String(film.id) !== String(currentMoodFilm?.id),
  );
  const choices = newMatches.length ? newMatches : matches;

  if (choices.length === 0) {
    elMoodResult.replaceChildren();
    elMoodResult.textContent = "No films match that mood yet. Try another one.";
    elMoodResult.hidden = false;
    return;
  }

  const film = choices[Math.floor(Math.random() * choices.length)];
  currentMoodFilm = film;
  renderMoodResult(film, mood);
}

function renderMoodResult(film, mood) {
  const card = document.createElement("article");
  card.className = "mood-result-card";

  const poster = document.createElement("div");
  poster.className = "mood-result-poster";
  if (film.poster) {
    const image = document.createElement("img");
    image.src = film.poster;
    image.alt = `${film.title} poster`;
    image.loading = "lazy";
    image.addEventListener(
      "error",
      () => {
        image.remove();
        poster.classList.add("poster-fallback");
        const fallback = document.createElement("span");
        fallback.textContent = film.title || "Film";
        poster.appendChild(fallback);
      },
      { once: true },
    );
    poster.appendChild(image);
  } else {
    poster.classList.add("poster-fallback");
    const fallback = document.createElement("span");
    fallback.textContent = film.title || "Film";
    poster.appendChild(fallback);
  }

  const copy = document.createElement("div");
  copy.className = "mood-result-copy";
  const label = document.createElement("p");
  label.className = "mood-result-label";
  label.textContent = "YOUR MOOD MATCH";
  const title = document.createElement("h3");
  title.textContent = film.title || "Untitled film";
  const meta = document.createElement("p");
  meta.className = "mood-result-meta";
  meta.textContent = [
    formatYear(film.release_date),
    ...(film.genres || []).slice(0, 2),
  ].join("  ·  ");
  const message = document.createElement("p");
  message.className = "mood-result-message";
  message.textContent = mood.message;
  const overview = document.createElement("p");
  overview.className = "mood-result-overview";
  const summary = film.overview || "A good story is waiting to be discovered.";
  overview.textContent =
    summary.length > 155 ? `${summary.slice(0, 152).trimEnd()}…` : summary;

  const actions = document.createElement("div");
  actions.className = "mood-result-actions";
  const saveButton = document.createElement("button");
  saveButton.className = "mood-save-button";
  saveButton.type = "button";
  const saveIcon = document.createElement("span");
  saveIcon.className = "mood-save-icon";
  saveIcon.setAttribute("aria-hidden", "true");
  const saveLabel = document.createElement("span");
  saveLabel.className = "mood-save-label";
  saveButton.append(saveIcon, saveLabel);
  saveButton.addEventListener("click", () => toggleSaved(film.id));

  const anotherButton = document.createElement("button");
  anotherButton.className = "mood-another-button";
  anotherButton.type = "button";
  anotherButton.textContent = "Pick another  ↻";
  anotherButton.addEventListener("click", () => pickMoodFilm(activeMood));

  actions.append(saveButton, anotherButton);
  copy.append(label, title, meta, message, overview, actions);
  card.append(poster, copy);
  elMoodResult.replaceChildren(card);
  elMoodResult.hidden = false;
  updateMoodSaveButton();
}

function updateMoodSaveButton() {
  const button = elMoodResult.querySelector(".mood-save-button");
  if (!button || !currentMoodFilm) return;

  const isSaved = savedIds.has(String(currentMoodFilm.id));
  button.setAttribute("aria-pressed", String(isSaved));
  button.classList.toggle("is-saved", isSaved);
  button.querySelector(".mood-save-icon").textContent = isSaved ? "♥" : "♡";
  button.querySelector(".mood-save-label").textContent = isSaved
    ? "Saved to watchlist"
    : "Save for later";
}

elResult.textContent = filmsList.length;
renderSpotlight();
createGenreFilters();
updateGenreButtons();
updateSavedCount();
renderFilms();

elSearch.addEventListener("input", renderFilms);
elSort.addEventListener("change", renderFilms);
elSavedToggle.addEventListener("click", () => {
  showSavedOnly = !showSavedOnly;
  updateSavedCount();
  renderFilms();
});
elTopWatchlist.addEventListener("click", () => {
  showSavedOnly = !showSavedOnly;
  updateSavedCount();
  renderFilms();
  document
    .querySelector("#collection")
    .scrollIntoView({ behavior: "smooth", block: "start" });
});
elSpotlightSave.addEventListener("click", () => {
  if (featuredFilm) toggleSaved(featuredFilm.id);
});
elDialogSave.addEventListener("click", () => {
  if (currentDialogFilm) toggleSaved(currentDialogFilm.id);
});
elMovieDialog.querySelector(".dialog-close").addEventListener("click", () => {
  elMovieDialog.close();
});
elMovieDialog.addEventListener("click", (event) => {
  if (event.target === elMovieDialog) elMovieDialog.close();
});
elMovieDialog.addEventListener("close", () => {
  if (dialogReturnFocus?.isConnected) {
    dialogReturnFocus.focus();
  } else {
    elSearch.focus();
  }
  dialogReturnFocus = null;
});
elMoodOptions.addEventListener("click", (event) => {
  const button = event.target.closest(".mood-option");
  if (button) pickMoodFilm(button.dataset.mood);
});
elReset.addEventListener("click", () => {
  elSearch.value = "";
  elSort.value = "featured";
  activeGenre = "All films";
  showSavedOnly = false;
  updateGenreButtons();
  updateSavedCount();
  renderFilms();
});

document.addEventListener("keydown", (event) => {
  const focusedElement = document.activeElement.tagName;
  if (
    event.key === "/" &&
    !["INPUT", "TEXTAREA", "SELECT"].includes(focusedElement)
  ) {
    event.preventDefault();
    elSearch.focus();
  }
  if (event.key === "Escape" && document.activeElement === elSearch) {
    elSearch.value = "";
    renderFilms();
    elSearch.blur();
  }
});
