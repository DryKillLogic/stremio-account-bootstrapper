/**
 * Fills each `{{it.name}}` placeholder of a preset URL template with
 * `data.name`; a missing value leaves the placeholder empty. Values are
 * inserted as they are: they are URL parts, so nothing is HTML-escaped.
 */
export function renderTemplate(
  template: string,
  data: Record<string, unknown>
): string {
  return template.replace(/\{\{\s*it\.(\w+)\s*\}\}/g, (_, key: string) =>
    String(data[key] ?? '')
  );
}
