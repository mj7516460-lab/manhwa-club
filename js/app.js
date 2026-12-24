/**
 * MANHWA CLUB
 * Main Application
 * Version: 1.1.1
 */

import {
  supabase,
  getTitles,
  searchTitles
} from "./supabase.js";

import {
  initTelegram,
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
const profileBtn = document.getElementById("profileBtn");

const categoryButtons = document.querySelectorAll(".category");
const navButtons = document.querySelectorAll(".nav-item");

// =====================================
// APP STATE
// =====================================

let currentType = "all";
let currentSearch = "";
let allTitles = [];

// =====================================
// INITIALIZE APP
// =====================================

function initializeApp() {
  if (!contentGrid || !emptyState || !libraryTitle) {
    console.error("MANHWA CLUB: Required HTML elements missing.");
    return;
  }

  try {
    initTelegram();
  } catch (error) {
    console.error("Telegram initialization error:", error);
  }

  setupEventListeners();
  loadLibrary();
  handleTelegramStartParam();

  console.log("MANHWA CLUB initialized successfully.");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeApp, {
    once: true
  });
} else {
  initializeApp();
}

// =====================================
// LOAD LIBRARY
// =====================================

async function loadLibrary() {
  showLoading();

  try {
    const result = await getTitles(currentType);

    if (!result || !result.success) {
      showError("Unable to load library. Please try again.");
      console.error("Library error:", result?.message);
      return;
    }

    allTitles = result.data || [];
    renderTitles(allTitles);

  } catch (error) {
    console.error("Library loading error:", error);
    showError("Something went wrong. Please refresh.");
  }
}

// =====================================
// SEARCH TITLES
// =====================================

async function performSearch() {
  currentSearch = searchInput?.value.trim() || "";

  if (!currentSearch) {
    await loadLibrary();
    return;
  }

  showLoading();

  try {
    const result = await searchTitles(currentSearch);

    if (!result || !result.success) {
      showError("Search failed. Please try again.");
      return;
    }

    let results = result.data || [];

    if (currentType !== "all") {
      results = results.filter(
        title => title.type === currentType
      );
    }

    renderTitles(results);

  } catch (error) {
    console.error("Search error:", error);
    showError("Search failed. Please try again.");
  }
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
    year.textContent =
      title.release_year || "Release year unknown";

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

async function showTitleDetails(title) {
  document.getElementById("activeTitleDetail")?.remove();

  const detail = document.createElement("section");
  detail.className = "title-detail";
  detail.id = "activeTitleDetail";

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

  const metadata = document.createElement("p");
  metadata.className = "detail-metadata";

  const year = title.release_year || "Unknown year";
  const status = title.status || "Unknown status";

  metadata.textContent = `${year} • ${status}`;

  const chapterHeading = document.createElement("h3");
  chapterHeading.className = "chapter-heading";
  chapterHeading.textContent = "Chapters";

  const chapterContainer = document.createElement("div");
  chapterContainer.className = "chapter-list";
  chapterContainer.textContent = "Loading chapters...";

  detail.append(
    backButton,
    cover,
    heading,
    type,
    metadata,
    description,
    chapterHeading,
    chapterContainer
  );

  contentGrid.hidden = true;
  emptyState.hidden = true;

  contentGrid.parentElement.appendChild(detail);

  libraryTitle.textContent = "Title Details";

  await loadChapters(title.id, chapterContainer);
}

// =====================================
// LOAD CHAPTERS
// =====================================

async function loadChapters(titleId, container) {
  container.textContent = "Loading chapters...";

  try {
    const { data, error } = await supabase
      .from("chapters")
      .select(
        "id, title_id, chapter_number, chapter_title, content_url, created_at"
      )
      .eq("title_id", titleId)
      .order("chapter_number", { ascending: true });

    if (error) {
      console.error("Chapter loading error:", error);
      container.textContent =
        "Unable to load chapters. Please try again.";
      return;
    }

    renderChapters(data || [], container);

  } catch (error) {
    console.error("Chapter error:", error);

    container.textContent =
      "Something went wrong while loading chapters.";
  }
}

// =====================================
// RENDER CHAPTERS
// =====================================

function renderChapters(chapters, container) {
  container.innerHTML = "";

  if (!chapters.length) {
    const message = document.createElement("p");
    message.className = "chapter-empty";
    message.textContent = "No chapters available yet.";

    container.appendChild(message);
    return;
  }

  chapters.forEach(chapter => {
    const item = document.createElement("article");
    item.className = "chapter-item";

    const info = document.createElement("div");
    info.className = "chapter-info";

    const number = document.createElement("h4");
    number.textContent =
      `Chapter ${chapter.chapter_number}`;

    const chapterTitle = document.createElement("p");
    chapterTitle.textContent =
      chapter.chapter_title || "Untitled Chapter";

    info.append(number, chapterTitle);

    const action = document.createElement("button");
    action.className = "chapter-open";

    if (chapter.content_url) {
      action.textContent = "Open Chapter";

      action.addEventListener("click", () => {
        const url = getSafeExternalUrl(chapter.content_url);

        if (!url) {
          telegramAlert("Invalid chapter URL.");
          return;
        }

        hapticFeedback("light");
        window.open(url, "_blank", "noopener,noreferrer");
      });

    } else {
      action.textContent = "Coming Soon";
      action.disabled = true;
    }

    item.append(info, action);
    container.appendChild(item);
  });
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

      document.getElementById("activeTitleDetail")?.remove();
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
        libraryTitle.textContent = "Trending Now";

        currentType = "all";
        currentSearch = "";

        if (searchInput) {
          searchInput.value = "";
        }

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
  try {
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

  } catch (error) {
    console.error("Telegram start parameter error:", error);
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

function getSafeExternalUrl(value) {
  if (!value) return null;

  try {
    const parsed = new URL(value);

    if (
      parsed.protocol !== "https:" &&
      parsed.protocol !== "http:"
    ) {
      return null;
    }

    return parsed.href;

  } catch {
    return null;
  }
}

function safeImageUrl(url) {
  return getSafeExternalUrl(url) || createPlaceholder();
}

function createPlaceholder() {
  const svg = `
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
  `;

  return "data:image/svg+xml," + encodeURIComponent(svg);
}

// =====================================
// APP READY
// =====================================

console.log("MANHWA CLUB App Loaded");
