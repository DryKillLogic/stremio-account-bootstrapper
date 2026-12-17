import { ref, computed } from 'vue';
import { isValidApiKey } from '../utils/debrid';
import type { DebridFormEntry } from '../types/addon';

/** The most debrid rows the form offers. */
export const MAX_DEBRID_ENTRIES = 5;

/** Easynews credentials, entered once for the whole form. */
export interface EasynewsEntry {
  username: string;
  password: string;
}

/** Whether one row is complete: a valid key, and Offcloud's login for All-in-One. */
function isEntryComplete(entry: DebridFormEntry, preset: string): boolean {
  if (!entry.key || !isValidApiKey(entry.service, entry.key)) return false;
  if (
    entry.service === 'offcloud' &&
    preset === 'allinone' &&
    (!entry.username || !entry.password)
  ) {
    return false;
  }
  return true;
}

/** The debrid rows of the form, their validation and the actions on them. */
export function useDebridEntries(preset: () => string) {
  const entries = ref<DebridFormEntry[]>([{ service: '', key: '' }]);
  const easynews = ref<EasynewsEntry>({ username: '', password: '' });

  const hasEasynewsLogin = () =>
    !!(easynews.value.username && easynews.value.password);

  /** A new row is offered once the last one is complete. */
  const canAdd = computed(() => {
    if (entries.value.length >= MAX_DEBRID_ENTRIES) return false;
    const last = entries.value[entries.value.length - 1];
    if (!last?.service) return false;
    if (last.service === 'easynews') return hasEasynewsLogin();
    return isEntryComplete(last, preset());
  });

  const chosen = computed(() => entries.value.filter((e) => e.service));

  /** Every chosen service has what it needs: Easynews its login, the others a valid key. */
  const isComplete = computed(
    () =>
      chosen.value.length > 0 &&
      chosen.value.every((e) =>
        e.service === 'easynews'
          ? hasEasynewsLogin()
          : isEntryComplete(e, preset())
      )
  );

  /** A complete form with a real debrid service; Easynews alone is not one. */
  const hasDebrid = computed(
    () => isComplete.value && chosen.value.some((e) => e.service !== 'easynews')
  );

  const hasSelected = computed(() => chosen.value.length > 0);

  function add() {
    if (canAdd.value) entries.value.push({ service: '', key: '' });
  }

  /** Removes a row; the last one left always stays. */
  function remove(idx: number) {
    if (entries.value.length > 1) entries.value.splice(idx, 1);
  }

  /** Clears a row's credentials, as when its service changes. */
  function resetKey(idx: number) {
    const entry = entries.value[idx];
    if (!entry) return;
    entry.key = '';
    entry.password = '';
    entry.username = '';
  }

  return {
    entries,
    easynews,
    canAdd,
    isComplete,
    hasDebrid,
    hasSelected,
    add,
    remove,
    resetKey
  };
}
