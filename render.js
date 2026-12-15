// Loads a JSON file from the site folder.
async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

// Small helper: makes an element with a class and text.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// A label like "3 / 4 milestones" with a bar underneath.
function progressBar(done, total, unit) {
  const wrap = el("div", "progress");
  wrap.append(el("p", "progress-label", `${done} / ${total} ${unit}`));

  const bar = el("div", "bar");
  bar.setAttribute("aria-hidden", "true"); // the label already says it in words
  const fill = el("div", "bar-fill");
  fill.style.setProperty("--value", total ? done / total : 0);
  bar.append(fill);

  wrap.append(bar);
  return wrap;
}

// A checklist of milestones, filled dot for done, empty dot for not done.
function milestoneList(milestones) {
  const list = el("ul", "milestones");
  milestones.forEach((m) => {
    const item = el("li", m.done ? "done" : "", m.label);
    if (m.done) item.append(el("span", "sr-only", " (done)"));
    list.append(item);
  });
  return list;
}

// Builds one project card, matching your old hand-written HTML.
function projectCard(project) {
  const card = el("li", "card project reveal");
  card.append(el("h3", "", project.name));

  if (project.description) {
    card.append(el("p", "", project.description));
  }

  if (project.features) {
    const list = el("ul", "features");
    project.features.forEach((f) => list.append(el("li", "", f)));
    card.append(list);
  }

  if (project.progress) {
    const { done, total, unit } = project.progress;
    card.append(progressBar(done, total, unit));
  }

  if (project.milestones) {
    const done = project.milestones.filter((m) => m.done).length;
    card.append(el("h4", "milestone-heading", "Roadmap:"));
    card.append(milestoneList(project.milestones));
    card.append(progressBar(done, project.milestones.length, "milestones"));
  }

  if (project.url) {
    const links = el("div", "project-links");
    const link = el("a", "", `${project.name}'s Github`);
    link.href = project.url;
    link.target = "_blank";
    link.rel = "noopener";
    links.append(link);
    card.append(links);
  }

  return card;
}

// Puts cards into a list and starts their animations.
function fillList(list, projects) {
  list.replaceChildren(...projects.map(projectCard));
  applyStagger(list);
  observeReveals(list.querySelectorAll(".reveal"));
}

async function renderProjects() {
  let projects;
  try {
    projects = await loadJSON("projects.json");
  } catch (error) {
    console.error(error);
    document.querySelectorAll(".projects").forEach((list) => {
      list.replaceChildren(el("p", "", "Couldn't load projects right now."));
    });
    return;
  }

  // Homepage: only the featured ones.
  const featured = document.getElementById("featured");
  if (featured) {
    fillList(
      featured,
      projects.filter((p) => p.featured),
    );
  }

  // Projects page: one list per status, hidden if empty.
  for (const status of ["active", "next", "done"]) {
    const list = document.getElementById(`projects-${status}`);
    if (!list) continue;
    const matching = projects.filter((p) => p.status === status);
    fillList(list, matching);
    list.closest("section").hidden = matching.length === 0;
  }
}

renderProjects();
