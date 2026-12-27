const audio = document.getElementById("audioPlayer");
const button = document.getElementById("playButton");

const action = document.getElementById("playAction");

function updatePlayback() {
  action.textContent = audio.paused ? "[play]" : "[pause]";
  button.setAttribute("aria-pressed", String(!audio.paused));
}

async function playAudio() {
  try {
    await audio.play();
  } catch {
    action.textContent = "Retry playback";
  }
}

button.addEventListener("click", () => {
  if (audio.paused) playAudio();
  else audio.pause();
});
audio.addEventListener("play", updatePlayback);
audio.addEventListener("pause", updatePlayback);
audio.addEventListener("ended", updatePlayback);

if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined") {
  const session = navigator.mediaSession;
  session.metadata = new MediaMetadata({
    title: "break/apart",
    artist: "voira",
    album: "break/apart",

  });

  let artworkRequest;
  audio.addEventListener("play", () => {
    artworkRequest ||= loadOpusArtwork(audio.currentSrc || audio.querySelector("source").src)
      .then(artwork => { session.metadata.artwork = [artwork]; })
      .catch(error => {
        artworkRequest = undefined;
        console.warn("Unable to load embedded album artwork", error);
      });
  });

  function updateMediaSession() {
    session.playbackState = audio.ended ? "none" : audio.paused ? "paused" : "playing";
    if (session.setPositionState && Number.isFinite(audio.duration) && audio.duration > 0 && audio.playbackRate > 0) {
      session.setPositionState({
        duration: audio.duration,
        playbackRate: audio.playbackRate,
        position: Math.min(audio.duration, Math.max(0, audio.currentTime)),
      });
    }
  }
  function seek(position) {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    audio.currentTime = Math.min(audio.duration, Math.max(0, position));
    updateMediaSession();
  }
  const handlers = {
    play: playAudio,
    pause: () => audio.pause(),
    stop: () => { audio.pause(); seek(0); },
    seekto: details => seek(details.seekTime),
    seekbackward: details => seek(audio.currentTime - (details.seekOffset || 10)),
    seekforward: details => seek(audio.currentTime + (details.seekOffset || 10)),
  };
  for (const [name, handler] of Object.entries(handlers)) {
    try {
      session.setActionHandler(name, handler);
    } catch {
      // Browsers expose different subsets of media control actions.
    }
  }
  for (const event of ["play", "pause", "ended", "loadedmetadata", "durationchange", "timeupdate", "seeked", "ratechange"]) {
    audio.addEventListener(event, updateMediaSession);
  }
}

const dice = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
document.getElementById("randomDice").textContent = dice[Math.floor(Math.random() * dice.length)];

fetchPosts(document.getElementById("posts-container"));
fetchProjects(document.getElementById("projects-grid"));

// Local file previews use ordinary links because browsers restrict fetching file URLs.
if (location.protocol === "https:" || location.protocol === "http:") {
  enablePageNavigation();
}

function enablePageNavigation() {
  const routes = new Set([...document.querySelectorAll("main nav a")].map(link => link.href));
  let pending;
  const pages = new Map([[location.href, Promise.resolve(document.documentElement.outerHTML)]]);

  function loadPage(url) {
    if (!pages.has(url)) {
      const result = fetch(url).then(response => {
        if (!response.ok) throw new Error("Page unavailable");
        return response.text();
      }).catch(error => {
        pages.delete(url);
        throw error;
      });
      pages.set(url, result);
    }
    return pages.get(url);
  }

  function prefetch(url) {
    if (routes.has(url)) loadPage(url).catch(() => {});
  }

  for (const eventName of ["pointerover", "focusin", "touchstart"]) {
    document.addEventListener(eventName, event => {
      const link = event.target.closest("main nav a, header a");
      if (link) prefetch(link.href);
    }, { passive: true });
  }

  function warmPages() {
    if (navigator.connection?.saveData) return;
    const run = () => routes.forEach(prefetch);
    if ("requestIdleCallback" in window) window.requestIdleCallback(run);
    else setTimeout(run, 1000);
  }
  if (document.readyState === "complete") warmPages();
  else window.addEventListener("load", warmPages, { once: true });
  // These elements survive URL changes, including when the player has not loaded yet.
  for (const source of audio.querySelectorAll("source")) source.src = source.src;
  const stylesheet = document.querySelector('link[rel="stylesheet"]');
  stylesheet.href = stylesheet.href;

  async function navigate(url, push) {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    try {
      const html = await loadPage(url);
      if (request.signal.aborted) return;
      const page = new DOMParser().parseFromString(html, "text/html");
      const main = page.querySelector("main");
      const header = page.querySelector("header");
      if (!main || !header || !page.getElementById("audioPlayer")) throw new Error("Standalone page");
      if (request.signal.aborted) return;
      if (push) history.pushState(null, "", url);
      document.querySelector("main").replaceWith(main);
      document.querySelector("header").replaceWith(header);
      document.title = page.title;
      const metadata = 'meta[name], meta[property], link[rel]:not([rel="stylesheet"])';
      document.head.querySelectorAll(metadata).forEach(node => node.remove());
      document.head.append(...page.head.querySelectorAll(metadata));
      fetchPosts(main.querySelector("#posts-container"));
      fetchProjects(main.querySelector("#projects-grid"));
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
      if (push) window.scrollTo(0, 0);
    } catch {
      if (!request.signal.aborted) location.replace(url);
    }
  }

  document.addEventListener("click", event => {
    const link = event.target.closest("main nav a, header a");
    if (!link || !routes.has(link.href) || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target) return;
    event.preventDefault();
    if (link.href === location.href) pending?.abort();
    else navigate(link.href, true);
  });
  window.addEventListener("popstate", () => navigate(location.href, false));
}
