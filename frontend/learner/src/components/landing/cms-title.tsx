const HTML_TAG = /<[a-z][\s\S]*>/i;

export function CmsTitle({ html, className }: { html: string; className?: string }) {
  if (HTML_TAG.test(html)) {
    return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span className={className}>{html}</span>;
}
