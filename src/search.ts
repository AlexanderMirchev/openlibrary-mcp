import { z } from "zod";

export const OpenLibraryDocSchema = z.object({
  key: z.string(),
  title: z.string().optional(),
  subtitle: z.string().optional(),
  edition_count: z.number().optional(),
  has_fulltext: z.boolean().optional(),
  first_publish_year: z.number().optional(),
  author_name: z.array(z.string()).optional(),
  author_key: z.array(z.string()).optional(),
  cover_i: z.number().optional(),
  language: z.array(z.string()).optional(),
  publisher: z.array(z.string()).optional(),
  subject: z.array(z.string()).optional(),
  ia: z.array(z.string()).optional(),
  isbn: z.array(z.string()).optional(),
  lccn: z.array(z.string()).optional(),
  oclc: z.array(z.string()).optional(),
  public_scan_b: z.boolean().optional(),
});

export const OpenLibrarySearchResponseSchema = z.object({
  start: z.number(),
  num_found: z.number(),
  docs: z.array(OpenLibraryDocSchema),
});

export type OpenLibrarySearchResponse = z.infer<
  typeof OpenLibrarySearchResponseSchema
>;

export async function searchWorks(
  query: string,
  limit: number = 10
): Promise<OpenLibrarySearchResponse> {
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", String(limit));

  const response = await fetch(url, {
    headers: { "User-Agent": "mcp-openlibrary" },
  });
  if (!response.ok) {
    throw new Error(`OpenLibrary search failed: ${response.status}`);
  }

  try {
    const data = await response.json();

    return OpenLibrarySearchResponseSchema.parse(data);
  } catch (err) {
    throw new Error(`OpenLibrary response parsing failed: ${err}`);
  }
}
