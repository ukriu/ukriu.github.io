const projectsUrl = new URL("projects.json", document.currentScript.src);
let projectsData;
const projectStars = new Map();

function projectWebURL(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value, projectsUrl);
    return ["https:", "http:"].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

function projectRepository(value) {
  const url = projectWebURL(value);
  if (!url || url.hostname !== "github.com") return null;
  const match = /^\/([\w.-]+)\/([\w.-]+)\/?$/.exec(url.pathname);
  if (!match) return null;
  return match[1] + "/" + match[2].replace(/\.git$/, "");
}

async function loadProjectStars(repository, label) {
  const cached = projectStars.get(repository);
  if (!cached || Date.now() - cached.time > 60000) {
    const request = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch("https://api.github.com/repos/" + repository, {
          headers: { Accept: "application/vnd.github+json" },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("GitHub unavailable");
        const data = await response.json();
        if (!Number.isSafeInteger(data.stargazers_count) || data.stargazers_count < 0) throw new Error("Invalid star count");
        return data.stargazers_count;
      } finally {
        clearTimeout(timeout);
      }
    })();
    projectStars.set(repository, { time: Date.now(), request });
  }
  const entry = projectStars.get(repository);
  try {
    const count = await entry.request;
    label.textContent = "★ " + count.toLocaleString() + (count === 1 ? " star" : " stars");
    label.setAttribute("aria-label", count + " GitHub stars for " + repository);
  } catch {
    if (projectStars.get(repository) === entry) projectStars.delete(repository);
    label.textContent = "★ Stars unavailable";
    label.title = "GitHub’s star count could not be loaded. Open the repository to view it.";
  }
}

function projectLink(text, url) {
  const link = document.createElement("a");
  link.textContent = text;
  link.href = url;
  return link;
}

function renderProject(project) {
  const repository = projectRepository(project.github);
  if (!repository) return null;
  const title = project.title || repository.split("/")[1];
  const card = document.createElement("article");
  card.className = "project-card";
  const media = document.createElement("div");
  media.className = "project-thumbnail";
  const thumbnail = projectWebURL(project.thumbnail);
  if (thumbnail) {
    const image = document.createElement("img");
    image.src = thumbnail.href;
    image.alt = project.thumbnail_alt || title;
    image.width = 640;
    image.height = 360;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => { image.remove(); media.textContent = title; });
    media.append(image);
  } else media.textContent = title;

  const content = document.createElement("div");
  content.className = "project-details";
  const heading = document.createElement("h2");
  const website = projectWebURL(project.url);
  const repoURL = "https://github.com/" + repository;
  heading.append(projectLink(title, website?.href || repoURL));
  const description = document.createElement("p");
  description.textContent = project.description || "";
  const links = document.createElement("div");
  links.className = "project-links";
  const urlText = typeof project.urlText === "string" && project.urlText.trim() ? project.urlText.trim() : "Visit";
  if (website) links.append(projectLink(urlText + " ↗", website.href));
  links.append(projectLink("Source", repoURL));
  const stars = projectLink("★ Loading stars…", repoURL + "/stargazers");
  stars.className = "project-stars";
  links.append(stars);
  content.append(heading, description, links);
  card.append(media, content);
  loadProjectStars(repository, stars);
  return card;
}

async function fetchProjects(container) {
  if (!container) return;
  const status = container.parentElement.querySelector("#projects-status");
  status.hidden = false;
  status.textContent = "Loading projects…";
  try {
    projectsData ||= fetch(projectsUrl).then(response => {
      if (!response.ok) throw new Error("Projects unavailable");
      return response.json();
    }).then(data => {
      if (!Array.isArray(data)) throw new Error("Projects must be a list");
      return data;
    }).catch(error => {
      projectsData = undefined;
      throw error;
    });
    const projects = await projectsData;
    const cards = projects.filter(project => project && typeof project === "object").map(renderProject).filter(Boolean);
    container.replaceChildren(...cards);
    status.textContent = projects.length ? "No projects with valid GitHub links could be displayed." : "No projects yet.";
    status.hidden = cards.length > 0;
  } catch {
    status.textContent = location.protocol === "file:"
      ? "Open the site through a local web server to load projects."
      : "Projects could not be loaded. Try refreshing the page.";
  }
}
