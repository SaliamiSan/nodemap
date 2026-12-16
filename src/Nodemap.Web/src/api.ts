import { ProjectSchema as schema, type Project } from "./topology.generated";
export type { Project, Service, Link } from "./topology.generated";
export async function loadProject(): Promise<Project> {
  const response = await fetch(
    import.meta.env.VITE_TOPOLOGY_URL || "/topology.json",
    { cache: "no-store" },
  );
  if (!response.ok) throw Error("HTTP " + response.status);
  const result = schema.safeParse(await response.json());
  if (!result.success)
    throw Error("Проверьте поле " + result.error.issues[0].path.join("."));
  const p = result.data,
    ids = new Set(p.nodes.map((n) => n.id));
  if (
    ids.size !== p.nodes.length ||
    new Set(p.links.map((l) => l.id)).size !== p.links.length
  )
    throw Error("Повторяются идентификаторы");
  for (const l of p.links)
    if (!ids.has(l.a) || !ids.has(l.b))
      throw Error("Не найден сервис для связи " + l.id);
  return p;
}
