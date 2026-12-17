// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { LOCALE_MESSAGES } from '../locales';
import PasswordModal from './PasswordModal.vue';
import CustomAddonsStep from './CustomAddonsStep.vue';
import DebridServicesStep from './DebridServicesStep.vue';
import AdditionalAddonsStep from './AdditionalAddonsStep.vue';
import OptionsStep from './OptionsStep.vue';
import AdvancedOptionsStep from './AdvancedOptionsStep.vue';
import PresetStep from './PresetStep.vue';
import LanguageStep from './LanguageStep.vue';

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

describe('PresetStep and LanguageStep', () => {
  it('check the current value and raise the picked one', async () => {
    const presets = mount(PresetStep, {
      props: { modelValue: 'standard' },
      global: { plugins: [i18n()] }
    });
    expect(
      (presets.find('input[value="standard"]').element as HTMLInputElement)
        .checked
    ).toBe(true);
    await presets.find('input[value="allinone"]').setValue(true);
    expect(presets.emitted('update:modelValue')).toEqual([['allinone']]);
    presets.unmount();

    const languages = mount(LanguageStep, {
      props: { modelValue: 'en' },
      global: { plugins: [i18n()] }
    });
    await languages.find('input[value="es-ES"]').setValue(true);
    expect(languages.emitted('update:modelValue')).toEqual([['es-ES']]);
    languages.unmount();
  });
});

describe('AdditionalAddonsStep', () => {
  it('offers StremThru Store only with a valid debrid key', () => {
    for (const debridValid of [false, true]) {
      const wrapper = mount(AdditionalAddonsStep, {
        props: { modelValue: [], debridValid },
        global: { plugins: [i18n()] }
      });
      const store = wrapper.find('input[value="stremthrustore"]');
      expect(store.attributes('disabled') !== undefined).toBe(!debridValid);
      wrapper.unmount();
    }
  });

  it('raises the new list when an addon is ticked', async () => {
    const wrapper = mount(AdditionalAddonsStep, {
      props: { modelValue: [], debridValid: true },
      global: { plugins: [i18n()] }
    });
    await wrapper.find('input[value="kitsu"]').setValue(true);
    expect(wrapper.emitted('update:modelValue')).toEqual([[['kitsu']]]);
    wrapper.unmount();
  });
});

describe('OptionsStep', () => {
  const base = {
    options: [] as string[],
    maxSize: '' as string | number,
    profileId: 1,
    debridValid: false,
    profiles: [
      { id: 1, name: 'Main' },
      { id: 2, name: 'Kids' }
    ],
    profilesLoading: false
  };

  it('shows the profile select only on Nuvio', () => {
    const stremio = mount(OptionsStep, {
      props: { ...base, platform: 'stremio' },
      global: { plugins: [i18n()] }
    });
    expect(stremio.text()).not.toContain('Kids');
    stremio.unmount();

    const nuvio = mount(OptionsStep, {
      props: { ...base, platform: 'nuvio' },
      global: { plugins: [i18n()] }
    });
    const options = nuvio.findAll('option').map((o) => o.text());
    expect(options).toEqual(expect.arrayContaining(['Main', 'Kids']));
    nuvio.unmount();
  });

  it('raises each model on its own event', async () => {
    const wrapper = mount(OptionsStep, {
      props: { ...base, platform: 'nuvio' },
      global: { plugins: [i18n()] }
    });
    expect(
      wrapper.find('input[value="cached"]').attributes('disabled')
    ).toBeDefined();
    await wrapper.find('input[value="no4k"]').setValue(true);
    expect(wrapper.emitted('update:options')).toEqual([[['no4k']]]);
    const [sizeSelect, profileSelect] = wrapper.findAll('select');
    await sizeSelect!.setValue('10');
    expect(wrapper.emitted('update:maxSize')).toEqual([[10]]);
    await profileSelect!.setValue('2');
    expect(wrapper.emitted('update:profileId')).toEqual([[2]]);
    wrapper.unmount();
  });
});

describe('AdvancedOptionsStep', () => {
  it('writes the typed keys into the model object', async () => {
    const advanced = { rpdbKey: '', tmdbKey: '' };
    const wrapper = mount(AdvancedOptionsStep, {
      props: { modelValue: advanced },
      global: { plugins: [i18n()] }
    });
    const [rpdb, tmdb] = wrapper.findAll('input');
    await rpdb!.setValue('rpdb-key');
    await tmdb!.setValue('tmdb-key');
    expect(advanced).toEqual({ rpdbKey: 'rpdb-key', tmdbKey: 'tmdb-key' });
    wrapper.unmount();
  });
});
