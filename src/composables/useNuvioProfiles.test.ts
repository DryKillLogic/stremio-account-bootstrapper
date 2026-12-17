import { describe, expect, it, vi, beforeEach } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';

const pullProfiles = vi.hoisted(() => vi.fn());

vi.mock('../api/platformApi', () => ({ pullProfiles }));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key: string, values?: { id: number }) =>
      values ? `${key}:${values.id}` : key
  })
}));

import { extractProfiles, useNuvioProfiles } from './useNuvioProfiles';
import { notifications } from './useNotifications';

const fallback = (id: number) => `Profile ${id}`;

describe('extractProfiles', () => {
  it('reads each profile index and name, with a fallback name', () => {
    expect(
      extractProfiles(
        [
          { profile_index: 1, name: 'Sofa' },
          { profile_index: '2' },
          { profile_index: 'x', name: 'bad' },
          null
        ],
        fallback
      )
    ).toEqual([
      { id: 1, name: 'Sofa' },
      { id: 2, name: 'Profile 2' }
    ]);
  });

  it('returns nothing for a response that is not a list', () => {
    expect(extractProfiles({ error: 'nope' }, fallback)).toEqual([]);
    expect(extractProfiles(undefined, fallback)).toEqual([]);
  });
});

describe('useNuvioProfiles', () => {
  beforeEach(() => {
    pullProfiles.mockReset();
    notifications.value.length = 0;
  });

  function setup(initial: {
    platform: 'stremio' | 'nuvio';
    authKey?: string;
    authSource?: string;
  }) {
    const platform = ref(initial.platform);
    const authKey = ref<string | undefined>(initial.authKey);
    const authSource = ref(initial.authSource ?? '');
    const selected: number[] = [];
    const scope = effectScope();
    const profiles = scope.run(() =>
      useNuvioProfiles({
        platform: () => platform.value,
        authKey: () => authKey.value,
        authSource: () => authSource.value,
        onProfileChange: (id) => selected.push(id)
      })
    )!;
    return { platform, authKey, authSource, selected, profiles, scope };
  }

  it('reports the default profile to the parent at start', () => {
    const { selected, scope } = setup({ platform: 'nuvio', authKey: 'k' });
    expect(selected).toEqual([1]);
    scope.stop();
  });

  it('loads the profiles after a successful login and selects the first when the current one is missing', async () => {
    pullProfiles.mockResolvedValue([
      { profile_index: 3, name: 'Kids' },
      { profile_index: 4, name: 'Adults' }
    ]);
    const { authKey, authSource, profiles, scope, selected } = setup({
      platform: 'nuvio'
    });
    authKey.value = 'new-key';
    authSource.value = 'login';
    await nextTick();
    await vi.waitFor(() => expect(profiles.profiles.value).toHaveLength(2));
    expect(pullProfiles).toHaveBeenCalledWith('new-key');
    expect(profiles.selectedProfileId.value).toBe(3);
    expect(profiles.isLoading.value).toBe(false);
    expect(selected[selected.length - 1]).toBe(3);
    scope.stop();
  });

  it('keeps the selected profile when it is still in the list', async () => {
    pullProfiles.mockResolvedValue([
      { profile_index: 1, name: 'A' },
      { profile_index: 2, name: 'B' }
    ]);
    const { authKey, authSource, profiles, scope } = setup({
      platform: 'nuvio'
    });
    profiles.selectedProfileId.value = 2;
    authKey.value = 'k';
    authSource.value = 'login';
    await nextTick();
    await vi.waitFor(() => expect(profiles.profiles.value).toHaveLength(2));
    expect(profiles.selectedProfileId.value).toBe(2);
    scope.stop();
  });

  it('clears the profiles when the platform is Stremio', async () => {
    pullProfiles.mockResolvedValue([{ profile_index: 5, name: 'X' }]);
    const { platform, authKey, authSource, profiles, scope } = setup({
      platform: 'nuvio'
    });
    authKey.value = 'k';
    authSource.value = 'login';
    await nextTick();
    await vi.waitFor(() => expect(profiles.profiles.value).toHaveLength(1));
    platform.value = 'stremio';
    await nextTick();
    expect(profiles.profiles.value).toEqual([]);
    expect(profiles.selectedProfileId.value).toBe(1);
    scope.stop();
  });

  it('shows an error and clears the list when the request fails', async () => {
    pullProfiles.mockRejectedValue(new Error('down'));
    const { authKey, authSource, profiles, scope } = setup({
      platform: 'nuvio'
    });
    authKey.value = 'k';
    authSource.value = 'login';
    await nextTick();
    await vi.waitFor(() => expect(notifications.value).toHaveLength(1));
    expect(notifications.value[0]!.text).toBe('profile_load_failed');
    expect(notifications.value[0]!.type).toBe('error');
    expect(profiles.profiles.value).toEqual([]);
    expect(profiles.isLoading.value).toBe(false);
    scope.stop();
  });

  it('does not load on a key that was not a fresh login', async () => {
    const { authKey, authSource, scope } = setup({
      platform: 'nuvio',
      authKey: 'k',
      authSource: 'login'
    });
    authKey.value = 'k2';
    authSource.value = 'login';
    await nextTick();
    expect(pullProfiles).not.toHaveBeenCalled();
    scope.stop();
  });
});
