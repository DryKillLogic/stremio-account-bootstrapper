import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { pullProfiles, type Platform } from '../api/platformApi';
import { addNotification } from './useNotifications';

export interface NuvioProfile {
  id: number;
  name: string;
}

/** The profiles in a pull response; an entry without a numeric index is dropped. */
export function extractProfiles(
  response: unknown,
  fallbackName: (id: number) => string
): NuvioProfile[] {
  if (!Array.isArray(response)) {
    return [];
  }

  return response
    .map((profile: { profile_index?: unknown; name?: string } | null) => {
      const id = Number(profile?.profile_index);

      if (!Number.isFinite(id)) {
        return null;
      }

      return { id, name: profile?.name || fallbackName(id) };
    })
    .filter((profile): profile is NuvioProfile => profile !== null);
}

export interface NuvioProfileSource {
  platform: () => Platform;
  authKey: () => string | undefined;
  authSource: () => string;
  /** Called with the selected profile, and once at start (1 when none is selected). */
  onProfileChange: (profileId: number) => void;
}

/**
 * The Nuvio profiles of the signed-in account: loaded after a successful login,
 * cleared when the platform or the account changes, and the selection kept
 * valid. Must be called during component setup or inside an effect scope.
 */
export function useNuvioProfiles(source: NuvioProfileSource) {
  const { t } = useI18n();
  const profiles = ref<NuvioProfile[]>([]);
  const selectedProfileId = ref(1);
  const isLoading = ref(false);

  function reset() {
    profiles.value = [];
    selectedProfileId.value = 1;
  }

  async function load() {
    const authKey = source.authKey();
    if (source.platform() !== 'nuvio' || !authKey) {
      reset();
      return;
    }

    isLoading.value = true;

    try {
      const response = await pullProfiles(authKey);
      const pulled = extractProfiles(response, (id) =>
        t('profile_fallback_name', { id })
      );
      profiles.value = pulled;

      if (pulled.length === 0) {
        selectedProfileId.value = 1;
        return;
      }

      const hasCurrent = pulled.some(
        (profile) => profile.id === selectedProfileId.value
      );
      if (!hasCurrent) {
        selectedProfileId.value = pulled[0]?.id ?? 1;
      }
    } catch (error) {
      console.error('Failed to load profiles', error);
      reset();
      addNotification(t('profile_load_failed'), 'error');
    } finally {
      isLoading.value = false;
    }
  }

  watch(
    selectedProfileId,
    (profileId) => source.onProfileChange(profileId || 1),
    { immediate: true }
  );

  watch(
    () => source.platform(),
    (nextPlatform, previousPlatform) => {
      if (nextPlatform !== previousPlatform) {
        reset();
      }
    }
  );

  watch(
    () => [source.authKey(), source.authSource()],
    ([nextAuthKey, nextAuthSource], [previousAuthKey, previousAuthSource]) => {
      if (source.platform() !== 'nuvio') {
        reset();
        return;
      }

      if (!nextAuthKey) {
        reset();
        return;
      }

      const isSuccessfulLogin =
        nextAuthSource === 'login' && previousAuthSource !== 'login';

      if (isSuccessfulLogin && nextAuthKey !== previousAuthKey) {
        load();
      }
    }
  );

  return { profiles, selectedProfileId, isLoading };
}
