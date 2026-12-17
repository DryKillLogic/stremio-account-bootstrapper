// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { nextTick } from 'vue';
import { createI18n } from 'vue-i18n';
import { LOCALE_MESSAGES } from '../locales';
import Configuration from './Configuration.vue';

// These tests drive the real form in a DOM and check the controls' enabled state.
// Network calls happen only on a click, so they are not made here.

const VALID_TORBOX_KEY = '0f1e2d3c-aaaa-bbbb-cccc-1234567890ab';

function mountConfiguration(authKey = 'auth-key') {
  return mount(Configuration, {
    props: { authKey, platform: 'stremio', profileId: 1 } as any,
    global: {
      plugins: [
        createI18n({ legacy: false, locale: 'en', messages: LOCALE_MESSAGES })
      ]
    }
  });
}

/** The Load button: its label is the one the user reads. */
function loadButton(wrapper: VueWrapper) {
  const button = wrapper
    .findAll('button')
    .find((b) => b.text() === 'Load addons preset');
  if (!button) throw new Error('Load button not found');
  return button;
}

async function chooseDebridService(wrapper: VueWrapper, service: string) {
  await wrapper.find('select').setValue(service);
  await nextTick();
}

async function typeApiKey(wrapper: VueWrapper, key: string) {
  await wrapper.find('input[placeholder="Enter API key"]').setValue(key);
  await nextTick();
}

describe('Configuration in the DOM', () => {
  it('disables Load without an auth key', () => {
    const wrapper = mountConfiguration('');
    expect(loadButton(wrapper).attributes('disabled')).toBeDefined();
    wrapper.unmount();
  });

  it('enables Load with an auth key and no debrid service', () => {
    const wrapper = mountConfiguration();
    expect(loadButton(wrapper).attributes('disabled')).toBeUndefined();
    wrapper.unmount();
  });

  it('disables Load while the chosen debrid key is invalid', async () => {
    const wrapper = mountConfiguration();
    await chooseDebridService(wrapper, 'torbox');
    await typeApiKey(wrapper, 'not-a-torbox-key');
    expect(loadButton(wrapper).attributes('disabled')).toBeDefined();
    wrapper.unmount();
  });

  it('enables Load once the chosen debrid key is valid', async () => {
    const wrapper = mountConfiguration();
    await chooseDebridService(wrapper, 'torbox');
    await typeApiKey(wrapper, VALID_TORBOX_KEY);
    expect(loadButton(wrapper).attributes('disabled')).toBeUndefined();
    wrapper.unmount();
  });

  it('disables Load while an Easynews row has no login', async () => {
    const wrapper = mountConfiguration();
    await chooseDebridService(wrapper, 'easynews');
    expect(loadButton(wrapper).attributes('disabled')).toBeDefined();
    wrapper.unmount();
  });

  it('keeps the debrid-only choices locked with Easynews alone', async () => {
    const wrapper = mountConfiguration();
    await chooseDebridService(wrapper, 'easynews');
    await wrapper
      .find('input[placeholder="Easynews Username"]')
      .setValue('user');
    await wrapper
      .find('input[placeholder="Easynews Password"]')
      .setValue('pass');
    expect(loadButton(wrapper).attributes('disabled')).toBeUndefined();
    for (const value of ['stremthrustore', 'cached']) {
      const box = wrapper.find(`input[value="${value}"]`);
      expect(box.attributes('disabled'), value).toBeDefined();
    }
    wrapper.unmount();
  });

  it('unticks the debrid-only choices when the debrid key goes', async () => {
    const wrapper = mountConfiguration();
    await chooseDebridService(wrapper, 'torbox');
    await typeApiKey(wrapper, VALID_TORBOX_KEY);
    const store = wrapper.find('input[value="stremthrustore"]');
    const cached = wrapper.find('input[value="cached"]');
    await store.setValue(true);
    await cached.setValue(true);

    await typeApiKey(wrapper, '');
    const checked = (w: typeof store) =>
      (w.element as HTMLInputElement).checked;
    expect(checked(store)).toBe(false);
    expect(checked(cached)).toBe(false);
    wrapper.unmount();
  });
});
