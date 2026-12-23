/**
 * MANHWA CLUB
 * Main Application
 * Version: 1.0.0
 */

import {
  supabase,
  getTitles,
  searchTitles
} from "./supabase.js";

import {
  initTelegram,
  getTelegramUserInfo,
  hapticFeedback,
  telegramAlert,
  getStartParam
} from "./telegram.js";

// =====================================
// DOM ELEMENTS
// =====================================

const contentGrid = document.getElementById("contentGrid");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const emptyState = document.getElementById("emptyState");
const libraryTitle = document.getElementById("libraryTitle");

const categoryButtons =
  document.querySelectorAll(".category");

const navButtons =
  document.querySelectorAll(".nav-item");

const profileBtn =
  document.getElementById("profileBtn");

// =====================================
// APP STATE
// =====================================

let currentType = "all";
let currentSearch = "";
let allTitles = [];

// =====================================
// INITIALIZE APP
// =====================================

document.addEventListener("DOMContentLoaded", async () => {
  initTelegram();

  setupEventListeners();

  await loadLibrary();

  handleTelegramStartParam();
});

// =====================================
// LOAD LIBRARY
// =====================================

async function loadLibrary() {
  showLoading();

  const result = await getTitles(currentType);

  if (!result.success) {
    showError("Unable to load library. Please try again.");
    console.error(result.message);
    return;
  }

  allTitles = result.data;

  renderTitles(allTitles);
}

// =====================================
// SEARCH TITLES
// =====================================

async function performSearch() {
  currentSearch = searchInput.value.trim();

  if (!currentSearch) {
    await loadLibrary();
    return;
  }

  showLoading();

  const result = await searchTitles(currentSearch);

  if (!result.success) {
    showError("Search failed. Please try again.");
    return;
  }

  let results = result.data;

  if (currentType !== "all") {
    results = results.filter(
      title => title.type === currentType
    );
  }

  renderTitles(results);
}

// =====================================
// RENDER TITLES
// =====================================

function renderTitles(titles) {
  contentGrid.innerHTML = "";

  if (!titles || titles.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  titles.forEach(title => {
    const card = document.createElement("article");

    card.className = "content-card";
    card.dataset.id = title.id;

    const coverWrap = document.createElement("div");
    coverWrap.className = "cover-wrap";

    const image = document.createElement("img");

    image.src = safeImageUrl(title.cover_url);
    image.alt = title.title || "Title cover";
    image.loading = "lazy";

    image.onerror = () => {
      image.onerror = null;
      image.src = createPlaceholder();
    };

    const typeTag = document.createElement("span");
    typeTag.className = "type-tag";
    typeTag.textContent = formatType(title.type);

    const info = document.createElement("div");
    info.className = "card-info";

    const heading = document.createElement("h3");
    heading.textContent = title.title || "Untitled";

    const year = document.createElement("p");
    year.textContent = title.release_year || "Release year unknown";

    coverWrap.append(image, typeTag);
    info.append(heading, year);

    card.append(coverWrap, info);

    card.addEventListener("click", () => {
      openTitle(title);
    });

    contentGrid.appendChild(card);
  });
}

// =====================================
// OPEN TITLE DETAILS
// =====================================

function openTitle(title) {
  hapticFeedback("light");

  const params = new URLSearchParams();

  params.set("title", title.id);

  const detailUrl =
    `${window.location.pathname}?${params.toString()}`;

  history.pushState(
    { titleId: title.id },
    "",
    detailUrl
  );

  showTitleDetails(title);
}

// =====================================
// TITLE DETAIL VIEW
// =====================================

function showTitleDetails(title) {
  const detail = document.createElement("section");

  detail.className = "title-detail";

  const backButton = document.createElement("button");
  backButton.textContent = "← Back";
  backButton.className = "detail-back";

  backButton.addEventListener("click", () => {
    history.back();
  });

  const cover = document.createElement("img");
  cover.src = safeImageUrl(title.cover_url);
  cover.alt = title.title || "Title cover";

  cover.onerror = () => {
    cover.onerror = null;
    cover.src = createPlaceholder();
  };

  const heading = document.createElement("h2");
  heading.textContent = title.title || "Untitled";

  const type = document.createElement("p");
  type.textContent = formatType(title.type);

  const description = document.createElement("p");
  description.textContent =
    title.description || "No description available.";

  detail.append(
    backButton,
    cover,
    heading,
    type,
    description
  );

  contentGrid.hidden = true;
  detail.id = "activeTitleDetail";

  const oldDetail = document.getElementById(
    "activeTitleDetail"
  );

  oldDetail?.remove();

  contentGrid.parentElement.appendChild(detail);

  libraryTitle.textContent = "Title Details";
}

// =====================================
// CATEGORY FILTER
// =====================================

function setupCategories() {
  categoryButtons.forEach(button => {
    button.addEventListener("click", async () => {
      categoryButtons.forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      currentType = button.dataset.type || "all";

      libraryTitle.textContent =
        currentType === "all"
          ? "Trending Now"
          : formatType(currentType);

      hapticFeedback("light");

      const detail = document.getElementById(
        "activeTitleDetail"
      );

      detail?.remove();
      contentGrid.hidden = false;

      if (currentSearch) {
        await performSearch();
      } else {
        await loadLibrary();
      }
    });
  });
}

// =====================================
// EVENT LISTENERS
// =====================================

function setupEventListeners() {
  setupCategories();

  searchBtn?.addEventListener("click", performSearch);

  searchInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      performSearch();
    }
  });

  profileBtn?.addEventListener("click", () => {
    hapticFeedback("light");
    telegramAlert("Profile section is coming soon.");
  });

  navButtons.forEach(button => {
    button.addEventListener("click", () => {
      navButtons.forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      const page = button.dataset.page;

      hapticFeedback("light");

      if (page === "home" || page === "library") {
        document.getElementById("activeTitleDetail")?.remove();
        contentGrid.hidden = false;
        loadLibrary();
      }

      if (page === "favorites") {
        telegramAlert("Favorites section is coming soon.");
      }

      if (page === "profile") {
        telegramAlert("Profile section is coming soon.");
      }
    });
  });

  window.addEventListener("popstate", () => {
    document.getElementById("activeTitleDetail")?.remove();
    contentGrid.hidden = false;
    libraryTitle.textContent = "Trending Now";
    loadLibrary();
  });
}

// =====================================
// TELEGRAM START PARAMETER
// =====================================

async function handleTelegramStartParam() {
  const startParam = getStartParam();

  if (!startParam) return;

  console.log("Telegram Start Parameter:", startParam);

  if (startParam.startsWith("title_")) {
    const titleId = startParam.replace("title_", "");

    const { data, error } = await supabase
      .from("titles")
      .select("*")
      .eq("id", titleId)
      .eq("is_published", true)
      .maybeSingle();

    if (!error && data) {
      openTitle(data);
    }
  }
}

// =====================================
// HELPERS
// =====================================

function showLoading() {
  contentGrid.innerHTML =
    '<div class="loading">Loading Library...</div>';

  emptyState.hidden = true;
}

function showError(message) {
  contentGrid.innerHTML = "";

  const error = document.createElement("p");
  error.className = "loading";
  error.textContent = message;

  contentGrid.appendChild(error);
}

function formatType(type) {
  const labels = {
    manga: "Manga",
    manhwa: "Manhwa",
    manhua: "Manhua",
    anime: "Anime",
    movie: "Movie",
    tv_series: "TV Series"
  };

  return labels[type] || "Other";
}

function safeImageUrl(url) {
  if (!url) return createPlaceholder();

  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:" &&
        parsed.protocol !== "http:") {
      return createPlaceholder();
    }

    return parsed.href;
  } catch {
    return createPlaceholder();
  }
}

function createPlaceholder() {
  return "data:image/svg+xml," +
    encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg"
           width="400" height="600">
        <rect width="100%" height="100%" fill="#191f2d"/>
        <text x="50%" y="50%"
              text-anchor="middle"
              fill="#a78bfa"
              font-size="32">
          MANHWA CLUB
        </text>
      </svg>
    `);
}

// =====================================
// APP READY
// =====================================

console.log("MANHWA CLUB App Loaded");
