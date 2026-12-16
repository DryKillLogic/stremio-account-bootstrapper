import { describe, expect, it } from 'vitest';
import { createSSRApp, h, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createI18n } from 'vue-i18n';
import { LOCALE_MESSAGES } from '../locales';
import AddonsList from './AddonsList.vue';
import Configuration from './Configuration.vue';

// Server-renders a component to HTML, so a template refactor can be checked
// against the markup it produced before. Tooltip ids are random per render,
// and the fragment markers (<!--[-->, <!--]-->) exist only in server output.
async function render(component: Component, props: Record<string, unknown>) {
  const app = createSSRApp({ render: () => h(component, props) });
  app.use(
    createI18n({ legacy: false, locale: 'en', messages: LOCALE_MESSAGES })
  );
  const html = await renderToString(app);
  return html
    .replace(/popper_[a-z0-9_]+/g, 'popper_ID')
    .replace(/<!--[[\]]-->/g, '');
}

describe('rendered markup', () => {
  it('AddonsList', async () => {
    expect(await render(AddonsList, {})).toMatchSnapshot();
  });

  it.each(['stremio', 'nuvio'])('Configuration on %s', async (platform) => {
    expect(
      await render(Configuration, { platform, authKey: 'key', authSource: '' })
    ).toMatchSnapshot();
  });
});
