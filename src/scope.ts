// Only authored lesson links imply coverage. Cross-grade edges can cycle, so never lock a route on them.
import grade1 from "./grade1.json";
import grades from "./catalog.json";
import lesson from "./lesson.json";
export const primary = lesson.skills.find((s) => s.id === lesson.primary)!;
export const counts = grades.map((g) => [
  g.vt.length,
  g.ref.reduce((n, t) => n + t.items.length, 0),
]);
export const skills = grades.flatMap((g, index) =>
  g.vt.map((v) => ({ ...v, grade: index })),
);
const names = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
export function resolveSkill(label: string, grade: number) {
  const suffix = label.match(
    / \((Kindergarten|[1-9]\d*(?:st|nd|rd|th) Grade) Math\)$/i,
  );
  if (suffix)
    grade =
      suffix[1].toLowerCase() === "kindergarten" ? 0 : parseInt(suffix[1]);
  const key = names(suffix ? label.slice(0, suffix.index) : label);
  const found = skills.filter(
    (v) => v.grade === grade && names(v.name) === key,
  );
  return found.length === 1 ? found[0] : undefined;
}
export function role(grade: number, code: string, source: "vt" | "ref") {
  const matches = lesson.skills.filter(
    (x) =>
      x.grade === grade &&
      (source === "ref" ? x.ixlCodes : x.nerdySkillIds).includes(code),
  );
  if (matches.some((x) => x === primary))
    return source === "vt" ? "Partial coverage" : "Lesson focus";
  if (matches.some((x) => primary.corequisiteIds.includes(x.id)))
    return "Supporting skill";
  if (
    matches.some(
      (x) =>
        primary.foundationIds.includes(x.id) ||
        primary.prerequisiteIds.includes(x.id),
    )
  )
    return "Prerequisite";
  if (
    grade === 1 &&
    source === "ref" &&
    grade1.references.some((n) => n.code === code && n.stage === "playable")
  )
    return "Grade 1 campaign";
  return "";
}
