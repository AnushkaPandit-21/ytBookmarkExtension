const formatTime = (seconds) => {
  if (!Number.isFinite(seconds)) return "0:00";
  seconds = Math.floor(seconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  const ss = String(s).padStart(2, "0");
  return (h > 0 ? `${h}:` : "") + `${mm}:${ss}`;
};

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
  } catch {
    return null;
  }
  return null;
}

function render(videoId, title, bookmarks) {
  const titleEl = document.getElementById("video-title");
  const listEl = document.getElementById("bookmarks");
  const emptyEl = document.getElementById("empty");

  titleEl.textContent = title || "(No active YouTube video)";
  listEl.innerHTML = "";

  if (!videoId || !bookmarks || bookmarks.length === 0) {
    emptyEl.style.display = "block";
    return;
  }
  emptyEl.style.display = "none";

  bookmarks.forEach((bm) => {
    const item = document.createElement("div");
    item.className = "item";

    const timeBtn = document.createElement("button");
    timeBtn.className = "time-btn";
    timeBtn.textContent = formatTime(bm.timestamp);
    timeBtn.addEventListener("click", () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = tabs[0];
        if (!tab || !tab.id) return;
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: (ts) => {
            const video = document.querySelector("video.html5-main-video");
            if (!video) return;
            video.currentTime = ts;
            if (video.paused) {
              video.play().catch(() => {});
            }
          },
          args: [bm.timestamp],
        });
      });
    });

    const delBtn = document.createElement("button");
    delBtn.className = "delete-btn";
    delBtn.textContent = "×";
    delBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage(
        {
          type: "DELETE_BOOKMARK",
          videoId,
          timestamp: bm.timestamp,
        },
        (response) => {
          const updated = (response && response.bookmarks) || [];
          render(videoId, title, updated);
        }
      );
    });

    item.appendChild(timeBtn);
    item.appendChild(delBtn);
    listEl.appendChild(item);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab || !tab.url) {
      render(null, null, []);
      return;
    }
    const videoId = getVideoIdFromUrl(tab.url);
    if (!videoId) {
      render(null, "(Not a YouTube video)", []);
      return;
    }

    chrome.runtime.sendMessage(
      { type: "GET_BOOKMARKS", videoId },
      (response) => {
        const bookmarks = (response && response.bookmarks) || [];
        render(videoId, tab.title.replace(" - YouTube", ""), bookmarks);
      }
    );
  });
});

