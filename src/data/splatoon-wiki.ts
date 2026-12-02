export function getSplatoonWikiUrl(pageTitle: string): string {
  const title = encodeURIComponent(pageTitle.replaceAll(" ", "_"));
  return `https://splatoonwiki.org/wiki/${title}`;
}
