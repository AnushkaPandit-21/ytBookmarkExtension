// Injected into YouTube pages to add bookmark controls and markers

const BOOKMARK_BUTTON_ID = "yt-timestamp-bookmark-btn";
const BOOKMARK_LIST_ID = "yt-timestamp-bookmark-list";
let currentVideoId = null;
let currentBookmarks = [];
let markers = [];

function getVideoIdFromUrl(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname === "/watch") {
        return u.searchParams.get("v");
      }
      if (u.pathname.startsWith("/shorts/")) {
        return u.pathname.split("/")[2];
      }
    }
  } catch (e) {
    return null;
  }
  return null;
}

function getVideoElement() {
  return document.querySelector("video.html5-main-video");
}

function getProgressBar() {
  return document.querySelector(".ytp-progress-bar");
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  seconds = Math.floor(seconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  const ss = String(s).padStart(2, "0");
  return (h > 0 ? `${h}:` : "") + `${mm}:${ss}`;
}

function createBookmarkButton() {
  if (document.getElementById(BOOKMARK_BUTTON_ID)) return;

  const controlsRight = document.querySelector(".ytp-right-controls");
  if (!controlsRight) return;

  const btn = document.createElement("button");
  btn.id = BOOKMARK_BUTTON_ID;
  btn.className = "ytp-button yt-timestamp-bookmark-btn";
  btn.title = "Add timestamp bookmark";
  btn.innerHTML = "★";
  btn.style.fontSize = "18px";
  btn.style.color = "#ffd54f";

  btn.addEventListener("click", () => {
    const video = getVideoElement();
    if (!video || !currentVideoId) return;
    const timestamp = video.currentTime;
    const titleEl = document.querySelector("h1.title, h1.ytd-video-primary-info-renderer");
    const title =
      (titleEl && titleEl.textContent.trim()) ||
      document.title.replace(" - YouTube", "");

    chrome.runtime.sendMessage(
      {
        type: "SAVE_BOOKMARK",
        videoId: currentVideoId,
        timestamp,
        title,
      },
      (response) => {
        if (response && response.bookmarks) {
          currentBookmarks = response.bookmarks;
          renderBookmarkList();
          renderMarkers();
        }
      }
    );
  });

  controlsRight.insertBefore(btn, controlsRight.firstChild);
}

function createBookmarkListUI() {
  if (document.getElementById(BOOKMARK_LIST_ID)) return;

  const container = document.createElement("div");
  container.id = BOOKMARK_LIST_ID;
  container.className = "yt-timestamp-bookmark-list";

  const targetParent = document.querySelector(
    "#secondary-inner #related, #secondary"
  );
  (targetParent || document.body).prepend(container);

  renderBookmarkList();
}

function renderBookmarkList() {
  const container = document.getElementById(BOOKMARK_LIST_ID);
  if (!container) return;

  container.innerHTML = "";

  const header = document.createElement("div");
  header.className = "yt-timestamp-bookmark-header";
  header.textContent = "Bookmarks";
  container.appendChild(header);

  if (!currentBookmarks || currentBookmarks.length === 0) {
    const empty = document.createElement("div");
    empty.className = "yt-timestamp-bookmark-empty";
    empty.textContent = "No bookmarks yet.";
    container.appendChild(empty);
    return;
  }

  const list = document.createElement("ul");
  list.className = "yt-timestamp-bookmark-items";

  currentBookmarks.forEach((bm) => {
    const li = document.createElement("li");
    li.className = "yt-timestamp-bookmark-item";

    const timeBtn = document.createElement("button");
    timeBtn.className = "yt-timestamp-bookmark-time";
    timeBtn.textContent = formatTime(bm.timestamp);
    timeBtn.addEventListener("click", () => {
      const video = getVideoElement();
      if (!video) return;
      video.currentTime = bm.timestamp;
      if (video.paused) {
        video.play().catch(() => {});
      }
    });

    const delBtn = document.createElement("button");
    delBtn.className = "yt-timestamp-bookmark-delete";
    delBtn.textContent = "×";
    delBtn.title = "Delete bookmark";
    delBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage(
        {
          type: "DELETE_BOOKMARK",
          videoId: currentVideoId,
          timestamp: bm.timestamp,
        },
        (response) => {
          if (response && response.bookmarks) {
            currentBookmarks = response.bookmarks;
            renderBookmarkList();
            renderMarkers();
          }
        }
      );
    });

    li.appendChild(timeBtn);
    li.appendChild(delBtn);
    list.appendChild(li);
  });

  container.appendChild(list);
}

function clearMarkers() {
  markers.forEach((m) => m.remove());
  markers = [];
}

function renderMarkers() {
  clearMarkers();

  const progressBar = getProgressBar();
  const video = getVideoElement();
  if (!progressBar || !video || !video.duration) return;

  currentBookmarks.forEach((bm) => {
    const marker = document.createElement("div");
    marker.className = "yt-timestamp-bookmark-marker";
    const percent = (bm.timestamp / video.duration) * 100;
    marker.style.left = `${percent}%`;
    marker.title = formatTime(bm.timestamp);
    marker.addEventListener("click", (e) => {
      e.stopPropagation();
      const v = getVideoElement();
      if (!v) return;
      v.currentTime = bm.timestamp;
      if (v.paused) {
        v.play().catch(() => {});
      }
    });
    progressBar.appendChild(marker);
    markers.push(marker);
  });
}

function loadBookmarksForCurrentVideo() {
  if (!currentVideoId) return;
  chrome.runtime.sendMessage(
    { type: "GET_BOOKMARKS", videoId: currentVideoId },
    (response) => {
      currentBookmarks = (response && response.bookmarks) || [];
      renderBookmarkList();
      renderMarkers();
    }
  );
}

function handleNavigation() {
  const videoId = getVideoIdFromUrl(window.location.href);
  if (!videoId) return;

  if (videoId === currentVideoId) {
    // same video, just re-render markers in case duration/UI changed
    setTimeout(() => {
      createBookmarkButton();
      createBookmarkListUI();
      renderMarkers();
    }, 1000);
    return;
  }

  currentVideoId = videoId;
  setTimeout(() => {
    createBookmarkButton();
    createBookmarkListUI();
    loadBookmarksForCurrentVideo();
  }, 1000);
}

function observeUrlChanges() {
  let lastUrl = location.href;
  new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      handleNavigation();
    }
  }).observe(document, { subtree: true, childList: true });
}

function init() {
  handleNavigation();
  observeUrlChanges();

  const video = getVideoElement();
  if (video) {
    video.addEventListener("loadedmetadata", () => {
      renderMarkers();
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

