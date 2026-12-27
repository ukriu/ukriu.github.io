const audio = document.getElementById("audioPlayer");
const button = document.getElementById("playButton");

const action = document.getElementById("playAction");

function updatePlayback() {
  action.textContent = audio.paused ? "[play]" : "[pause]";
  button.setAttribute("aria-pressed", String(!audio.paused));
}

button.addEventListener("click", async () => {
  if (audio.paused) {
    try {
      await audio.play();
    } catch {
      action.textContent = "Retry playback";
    }
  } else {
    audio.pause();
  }
});
audio.addEventListener("play", updatePlayback);
audio.addEventListener("pause", updatePlayback);
audio.addEventListener("ended", updatePlayback);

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
  audio.src = audio.src;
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
