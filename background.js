// Background service worker for managing bookmark storage and messaging

const STORAGE_KEY = "yt_timestamp_bookmarks_v1";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return;

  if (message.type === "GET_BOOKMARKS") {
    getBookmarks(message.videoId).then((bookmarks) => {
      sendResponse({ bookmarks });
    });
    return true; // async
  }

  if (message.type === "SAVE_BOOKMARK") {
    saveBookmark(message.videoId, message.timestamp, message.title).then(
      (bookmarks) => {
        sendResponse({ bookmarks });
      }
    );
    return true;
  }

  if (message.type === "DELETE_BOOKMARK") {
    deleteBookmark(message.videoId, message.timestamp).then((bookmarks) => {
      sendResponse({ bookmarks });
    });
    return true;
  }
});

async function getAllData() {
  return new Promise((resolve) => {
    chrome.storage.sync.get([STORAGE_KEY], (result) => {
      resolve(result[STORAGE_KEY] || {});
    });
  });
}

async function setAllData(data) {
  return new Promise((resolve) => {
    chrome.storage.sync.set({ [STORAGE_KEY]: data }, () => resolve());
  });
}

async function getBookmarks(videoId) {
  const data = await getAllData();
  return data[videoId] || [];
}

async function saveBookmark(videoId, timestamp, title) {
  const data = await getAllData();
  const existing = data[videoId] || [];
  if (!existing.find((b) => Math.abs(b.timestamp - timestamp) < 0.5)) {
    existing.push({
      timestamp,
      title: title || "",
      createdAt: Date.now(),
    });
    existing.sort((a, b) => a.timestamp - b.timestamp);
    data[videoId] = existing;
    await setAllData(data);
  }
  return existing;
}

async function deleteBookmark(videoId, timestamp) {
  const data = await getAllData();
  const existing = data[videoId] || [];
  const filtered = existing.filter(
    (b) => Math.abs(b.timestamp - timestamp) >= 0.5
  );
  data[videoId] = filtered;
  await setAllData(data);
  return filtered;
}

