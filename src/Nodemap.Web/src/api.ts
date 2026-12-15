import { z } from "zod";
const id = z.string().trim().min(1);
const service = z.object({
  id,
  name: id,
  type: z.string().default("service"),
  tech: z.string().default(""),
  desc: z.string().default(""),
  api: z.string().default(""),
  state: z.int().min(0).max(2).default(0),
  version: z.string().default(""),
  position: z.object({ x: z.number(), y: z.number() }),
});
const link = z.object({
  id,
  a: id,
  b: id,
  label: id,
  async: z.boolean().default(false),
});
const schema = z.object({
  id,
  title: id,
  nodes: z.array(service),
  links: z.array(link),
});
export type Project = z.infer<typeof schema>;
export type Service = z.infer<typeof service>;
export type Link = z.infer<typeof link>;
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
