// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { LOCALE_MESSAGES } from '../locales';
import PasswordModal from './PasswordModal.vue';
import CustomAddonsStep from './CustomAddonsStep.vue';
import DebridServicesStep from './DebridServicesStep.vue';

// The parts of Configuration.vue that were moved out, checked on their own: what
// they show and which events they raise to the parent.

const i18n = () =>
  createI18n({ legacy: false, locale: 'en', messages: LOCALE_MESSAGES });

function buttonWithText(wrapper: VueWrapper, text: string) {
  const button = wrapper.findAll('button').find((b) => b.text() === text);
  if (!button) throw new Error(`no button "${text}"`);
  return button;
}

describe('PasswordModal', () => {
  it('shows the password and raises copy and close', async () => {
    const wrapper = mount(PasswordModal, {
      props: { password: 'Secret-123' },
      global: { plugins: [i18n()] }
    });
    expect(wrapper.text()).toContain('Secret-123');
    await buttonWithText(wrapper, 'Copy password').trigger('click');
    expect(wrapper.emitted('copy')).toHaveLength(1);
    await wrapper.find('button.btn-circle').trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(1);
    wrapper.unmount();
  });
});

describe('CustomAddonsStep', () => {
  it('raises add from the plus button only when a new row is allowed', async () => {
    const enabled = mount(CustomAddonsStep, {
      props: { urls: [''], canAdd: true },
      global: { plugins: [i18n()] }
    });
    const plus = enabled.findAll('button').find((b) => b.text() === '+');
    expect(plus?.attributes('disabled')).toBeDefined(); // the first row is empty
    enabled.unmount();

    const filled = mount(CustomAddonsStep, {
      props: { urls: ['https://a.example/manifest.json'], canAdd: true },
      global: { plugins: [i18n()] }
    });
    const plusFilled = filled.findAll('button').find((b) => b.text() === '+');
    expect(plusFilled?.attributes('disabled')).toBeUndefined();
    await plusFilled!.trigger('click');
    expect(filled.emitted('add')).toHaveLength(1);
    filled.unmount();
  });

  it('raises remove with the row index, and never for the first row', async () => {
    const wrapper = mount(CustomAddonsStep, {
      props: {
        urls: [
          'https://a.example/manifest.json',
          'https://b.example/manifest.json'
        ],
        canAdd: false
      },
      global: { plugins: [i18n()] }
    });
    const removes = wrapper.findAll('button').filter((b) => b.text() === '−');
    expect(removes[0]!.attributes('disabled')).toBeDefined();
    await removes[1]!.trigger('click');
    expect(wrapper.emitted('remove')).toEqual([[1]]);
    wrapper.unmount();
  });
});

describe('DebridServicesStep', () => {
  it('raises add for the plus button when a row can be added', async () => {
    const wrapper = mount(DebridServicesStep, {
      props: {
        entries: [
          { service: 'torbox', key: '0f1e2d3c-aaaa-bbbb-cccc-1234567890ab' }
        ],
        easynew: { username: '', password: '' },
        preset: 'standard',
        canAdd: true
      },
      global: { plugins: [i18n()] }
    });
    await buttonWithText(wrapper, '+').trigger('click');
    expect(wrapper.emitted('add')).toHaveLength(1);
    wrapper.unmount();
  });

  it('edits the row in place, as the parent expects', async () => {
    const entries = [{ service: 'torbox' as const, key: '' }];
    const wrapper = mount(DebridServicesStep, {
      props: {
        entries,
        easynew: { username: '', password: '' },
        preset: 'standard',
        canAdd: false
      },
      global: { plugins: [i18n()] }
    });
    await wrapper.find('input[placeholder="Enter API key"]').setValue('typed');
    expect(entries[0]!.key).toBe('typed');
    wrapper.unmount();
  });
});
