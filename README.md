## YouTube Timestamp Bookmarks Chrome Extension

This extension lets you add bookmarks at specific timestamps while watching YouTube videos. Each bookmark shows as a **yellow dot** on the video progress bar; clicking a bookmark or dot seeks directly to that time and auto-plays the video.

### Features

- **Add bookmark button**: A `★` button in the YouTube player's right control area saves the current timestamp.
- **Progress bar markers**: Each bookmark shows as a yellow vertical marker on the native YouTube progress bar.
- **In-page bookmark list**: A small list appears in the right sidebar (above "Up next") for quick jumping/deletion.
- **Popup UI**: The browser action popup shows bookmarks for the current video and lets you jump/delete.
- **Per-video storage**: Bookmarks are saved per YouTube video ID using `chrome.storage.sync`.

### How to load in Chrome

1. Open Chrome and go to `chrome://extensions/`.
2. Enable **Developer mode** (toggle in the top-right).
3. Click **Load unpacked** and select this `ytTimestamps` folder.
4. Open any YouTube video:
   - Look for the `★` button on the right side of the player controls.
   - Click it to add a bookmark at the current time.
   - Yellow markers will appear on the progress bar for each bookmark.
   - Click a marker or an item in the "Bookmarks" box in the right sidebar to jump and auto-play.

### Notes

- The extension works on standard watch pages (`https://www.youtube.com/watch?v=...`) and tries to support Shorts (`/shorts/...`) where possible.
- Bookmarks are stored in `chrome.storage.sync` under a single key so they sync across your Chrome instances when logged in.

