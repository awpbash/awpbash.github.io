// Rebuild collection URLs from known fields so copied links and new tabs work too.
const fields = ["stack", "context", "open", "side", "tool"] as const;
function collectionParams(search: URLSearchParams) {
  const params = new URLSearchParams();
  for (const key of fields) {
    const value = search.get(key);
    if (value && /^[a-z0-9-]+$/.test(value)) params.set(key, value);
  }
  return params;
}

export function caseUrl(path: string, card: string, search: URLSearchParams) {
  const params = collectionParams(search);
  params.set("from", "projects");
  params.set("card", card);
  return path + "?" + params;
}

export function readerReturn(kind: "writing" | "projects", slug: string) {
  return kind === "writing" ? "/blog?article=" + encodeURIComponent(slug) : "/projects#project-" + encodeURIComponent(slug);
}

export function deskReturn(url: URL, slug: string) {
  const params = new URLSearchParams({ desk: slug });
  const tool = url.searchParams.get("tool");
  if (slug === "govsuite" && (tool === "sheets" || tool === "slides")) params.set("tool", tool);
  if (slug === "diva" && url.searchParams.get("side") === "source") params.set("side", "source");
  return "/?" + params + "#desk";
}

export function collectionReturn(url: URL, slug: string) {
  const params = collectionParams(url.searchParams);
  const card = url.searchParams.get("card") ?? "";
  const id = /^(feature|project)-[a-z0-9-]+$/.test(card) ? card : "project-" + slug;
  const query = params.toString();
  return "/projects" + (query ? "?" + query : "") + "#" + id;
}
