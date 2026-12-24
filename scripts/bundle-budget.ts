export interface ManifestChunk {
  file: string;
  isEntry?: boolean;
  isDynamicEntry?: boolean;
  imports?: string[];
  css?: string[];
}

export type Manifest = Record<string, ManifestChunk>;

export interface PageSize {
  page: string;
  js: number;
  css: number;
}

function filesOf(manifest: Manifest, roots: readonly string[]): Set<string> {
  const seen = new Set<string>();
  const files = new Set<string>();
  const queue = [...roots];
  for (let key = queue.pop(); key !== undefined; key = queue.pop()) {
    const chunk = manifest[key];
    if (!chunk || seen.has(key)) continue;
    seen.add(key);
    files.add(chunk.file);
    for (const file of chunk.css ?? []) files.add(file);
    queue.push(...(chunk.imports ?? []));
  }
  return files;
}

export function pageSizes(
  manifest: Manifest,
  sizeOf: (file: string) => number
): PageSize[] {
  const keys = Object.keys(manifest);
  const entries = keys.filter((key) => manifest[key]!.isEntry);
  const pages = keys.filter((key) => /^src\/views\/.+Page\.tsx$/.test(key));
  return pages
    .map((page) => {
      const files = [...filesOf(manifest, [...entries, page])];
      const total = (extension: string) =>
        files
          .filter((file) => file.endsWith(extension))
          .reduce((sum, file) => sum + sizeOf(file), 0);
      return { page, js: total('.js'), css: total('.css') };
    })
    .sort((a, b) => b.js - a.js);
}
