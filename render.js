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

// Just the bar. fraction is a number from 0 to 1.
function barElement(fraction) {
  const bar = el("div", "bar");
  bar.setAttribute("aria-hidden", "true");
  const fill = el("div", "bar-fill");
  fill.style.setProperty("--value", fraction);
  bar.append(fill);
  return bar;
}

// A label like "3 / 4 milestones" with a bar underneath.
function progressBar(done, total, unit) {
  const wrap = el("div", "progress");
  wrap.append(el("p", "progress-label", `${done} / ${total} ${unit}`));
  wrap.append(barElement(total ? done / total : 0));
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

// Turns "Fall 2026" into a number that sorts correctly (Dal's order: Winter, Summer, Fall).
function termKey(term) {
  const [season, year] = term.split(" ");
  const order = { Winter: 1, Summer: 2, Fall: 3 };
  return Number(year) * 10 + (order[season] ?? 0);
}

// Reads "2026-12-13" as a local date. new Date("2026-12-13") alone means
// midnight UTC, which is the evening of Dec 12 in Halifax.
function localDate(dateText) {
  return new Date(`${dateText}T00:00`);
}

function formatDate(dateText) {
  return localDate(dateText).toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
  });
}

function daysUntil(dateText) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((localDate(dateText) - today) / 86400000);
}

// Share of the grade's weight that's complete, from 0 to 100.
function weightDone(parts) {
  return parts.reduce((sum, p) => sum + p.weight * (p.done / p.total), 0);
}

function courseCard(course) {
  const card = el("li", "card project reveal");
  card.append(el("h3", "", `${course.code}: ${course.name}`));

  const parts = course.parts ?? [];

  const list = el("ul", "features");
  parts.forEach((p) => {
    let text = `${p.label}: ${p.done} / ${p.total} (${p.weight}%)`;
    if (p.due && p.done < p.total) text += `, due ${formatDate(p.due)}`;
    list.append(el("li", "", text));
  });
  card.append(list);

  // The next unfinished deadline that hasn't passed.
  const next = parts
    .filter((p) => p.due && p.done < p.total && daysUntil(p.due) >= 0)
    .sort((a, b) => localDate(a.due) - localDate(b.due))[0];
  if (next) {
    const days = daysUntil(next.due);
    const when =
      days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
    card.append(el("p", "course-next", `Next: ${next.label}, ${when}`));
  }

  // The weighted bar goes last, at the bottom of the card.
  if (parts.length) {
    const percent = Math.round(weightDone(parts));
    const progress = el("div", "progress course-progress");
    progress.append(
      el("p", "progress-label", `${percent}% of the grade's weight done`),
    );
    progress.append(barElement(percent / 100));
    card.append(progress);
  }

  return card;
}

async function renderEducation() {
  const current = document.getElementById("courses-current");
  if (!current) return; // not on the Education page

  let site, courses;
  try {
    [site, courses] = await Promise.all([
      loadJSON("site.json"),
      loadJSON("courses.json"),
    ]);
  } catch (error) {
    console.error(error);
    current.replaceChildren(el("p", "", "Couldn't load courses right now."));
    return;
  }

  // This term: full cards.
  document.getElementById("current-term-heading").textContent =
    `This term: ${site.currentTerm}`;
  const thisTerm = courses.filter((c) => c.term === site.currentTerm);
  fillCourses(current, thisTerm);
  current.closest("section").hidden = thisTerm.length === 0;

  // Earlier terms: compact lists, newest first.
  const completed = document.getElementById("courses-completed");
  const past = courses.filter((c) => c.term !== site.currentTerm);
  const terms = [...new Set(past.map((c) => c.term))].sort(
    (a, b) => termKey(b) - termKey(a),
  );

  completed.replaceChildren(
    ...terms.map((term) => {
      const group = el("div", "term-group reveal");
      group.append(el("h3", "", term));
      const list = el("ul", "course-list");
      past
        .filter((c) => c.term === term)
        .forEach((c) => {
          const item = el("li");
          item.append(el("strong", "", c.code), ` ${c.name}`);
          list.append(item);
        });
      group.append(list);
      return group;
    }),
  );
  observeReveals(completed.querySelectorAll(".reveal"));
  completed.closest("section").hidden = past.length === 0;
}

function fillCourses(list, courses) {
  list.replaceChildren(...courses.map(courseCard));
  applyStagger(list);
  observeReveals(list.querySelectorAll(".reveal"));
}

renderProjects();
renderEducation();
