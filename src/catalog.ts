import grades from "./catalog.json";
import lesson from "./lesson.json";
import type { Millbrook } from "./main";

import { counts, primary, resolveSkill, role, skills } from "./scope";
const safe = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function catalog(initial: number) {
  return `<section class="catalog" data-grade="${initial}">
 <p>All six grades · ${counts.reduce((s, i) => s + i[0], 0)} active VT skills · ${counts.reduce((s, i) => s + i[1], 0).toLocaleString("en-US")} IXL references</p>
 <nav aria-label="Grade">${counts.map((_, i) => `<button data-grade-choice="${i}">${i || "K"}</button>`).join("")}</nav>
 <nav aria-label="Catalog"><button data-source="vt">Varsity Tutors</button><button data-source="ref">IXL reference</button></nav>
 <article></article>
 <input type="search" aria-label="Search this grade" placeholder="Search this grade by name or code">
 <div role="status"></div><div class="scopeRows"></div>
 <p>Content Hub · active development catalog, Dec 15, 2026. IXL · Nov 23, 2026 snapshot. The catalogs group concepts differently. Counts describe the scope of each grade, not student mastery.</p>
 <button class="sub" data-act="insights">Learning report</button></section>`;
}
export function bindCatalog(g: Millbrook) {
  const c = document.querySelector<HTMLElement>(".catalog")!,
    input = c.querySelector("input")!;
  let i = Number(c.dataset.grade),
    ref = false;
  let focusId = "";
  const trail: { i: number; ref: boolean; query: string; focusId: string }[] =
    [];
  function follow(label: string) {
    const node = resolveSkill(label, i);
    return node
      ? `<button class="connected" data-link="${node.id}">${safe(label)} ↗</button>`
      : safe(label);
  }
  function draw() {
    const grade = grades[i];
    c.querySelectorAll<HTMLElement>("[data-grade-choice]").forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String(Number(b.dataset.gradeChoice) === i),
      ),
    );
    c.querySelectorAll<HTMLElement>("[data-source]").forEach((b) => {
      const other = b.dataset.source === "ref";
      b.setAttribute("aria-pressed", String(other === ref));
      b.textContent =
        (other ? "IXL · " : "Varsity Tutors · ") + counts[i][+other];
    });
    c.querySelector("article")!.innerHTML =
      `<strong>${lesson.regions[i]} · ${i === primary.grade ? "118 playable lessons" : "Planned"}</strong>${
        i === primary.grade
          ? `<div>${primary.name} · ${g.j.run.rows.length}/3 played</div><small>${primary.standards[0]} · ${primary.ixlCodes.join(", ")} with ${lesson.skills
              .filter((s) => primary.corequisiteIds.includes(s.id))
              .flatMap((s) => s.ixlCodes)
              .join(
                ", ",
              )} support. Try AA.1 through AA.8 on the railway. Open All six lessons to see the evidence for each reference.</small>`
          : "<div>No quests in this grade yet.</div>"
      }`;
    if (trail.length)
      c.querySelector("article")!.insertAdjacentHTML(
        "afterbegin",
        '<button class="connected" data-back="yes">‹ Previous skill</button>',
      );
    const terms = input.value.toLowerCase().trim().split(/\s+/),
      matches = (s: string) => terms.every((w) => s.toLowerCase().includes(w));
    const groups = new Map<string, string[]>();
    const add = (n: string, s: string) => {
      if (!groups.has(n)) groups.set(n, []);
      groups.get(n)!.push(s);
    };
    let total = 0;
    if (ref) {
      for (const t of grade.ref)
        for (const x of t.items) {
          const name = t.code + " · " + t.topic,
            tag = role(i, x.code, "ref");
          if (!matches(name + " " + x.code + " " + x.name + " " + tag))
            continue;
          total++;
          add(
            name,
            `<div><strong>${safe(x.code)}</strong> ${safe(x.name)}${tag ? ` <mark>${tag}</mark>` : ""}</div>`,
          );
        }
    } else {
      for (const x of grade.vt) {
        const tag = role(i, x.id, "vt");
        if (focusId && focusId !== x.id) continue;
        if (
          !matches(
            [
              x.name,
              x.description,
              x.domain,
              x.standard,
              x.cluster,
              x.id,
              tag,
              tag === "Partial coverage"
                ? primary.standards.join(" ") + " make ten make a ten"
                : "",
            ].join(" "),
          )
        )
          continue;
        total++;
        const connections = (k: string, n: string[]) =>
          n.length
            ? `<p><strong>${k}</strong> · ${n.map(follow).join(" · ")}</p>`
            : "";
        add(
          x.domain,
          `<details data-node="${x.id}" ${x.id === focusId ? "open" : ""}><summary>${safe(x.standard)} · ${safe(x.name)}${tag ? " <mark>" + tag + "</mark>" : ""}</summary>
 <p>${safe(x.cluster)} · Layer ${x.layer}</p><p>${safe(x.description)}</p>
 ${connections("Builds on", x.prior)}${connections("Related", x.together)}${connections("Leads to", x.next)}
 <small>VT · ${safe(x.id)}</small></details>`,
        );
      }
    }
    c.querySelector("[role=status]")!.textContent =
      `${total} of ${counts[i][+ref]} skills · ${groups.size} ${ref ? (groups.size === 1 ? "category" : "categories") : groups.size === 1 ? "domain" : "domains"}`;
    c.querySelector(".scopeRows")!.innerHTML =
      Array.from(
        groups,
        ([k, v]) =>
          `<details ${focusId || input.value.trim() || v.some((x) => x.includes("<mark>Partial") || x.includes("<mark>Lesson focus")) ? "open" : ""}><summary>${safe(k)} (${v.length})</summary>${v.join("")}</details>`,
      ).join("") ||
      "<p>No matches in this grade. Try a different word or code.</p>";
  }
  input.oninput = () => {
    focusId = "";
    trail.length = 0;
    draw();
  };
  c.onclick = (e) => {
    const b = (e.target as Element).closest("button");
    if (!b || b.dataset.act) return;
    if (b.dataset.link || b.dataset.back) {
      if (b.dataset.back) {
        const prev = trail.pop()!;
        i = prev.i;
        ref = prev.ref;
        input.value = prev.query;
        focusId = prev.focusId;
      } else {
        const skill = skills.find((v) => v.id === b.dataset.link)!;
        trail.push({
          i,
          ref,
          query: input.value,
          focusId:
            focusId ||
            b.closest<HTMLElement>("[data-node]")?.dataset.node ||
            "",
        });
        focusId = skill.id;
        i = skill.grade;
        ref = false;
        input.value = "";
      }
      draw();
      c.querySelector<HTMLElement>(".scopeRows details details summary")?.focus(
        { preventScroll: true },
      );
      c.closest(".sheet")!.scrollTop = 0;
      return;
    }
    focusId = "";
    trail.length = 0;
    if (b.dataset.gradeChoice) i = Number(b.dataset.gradeChoice);
    if (b.dataset.source) ref = b.dataset.source === "ref";
    input.value = "";
    draw();
  };
  draw();
}
