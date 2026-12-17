import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { MAX_DEBRID_ENTRIES, useDebridEntries } from './useDebridEntries';

const TORBOX_KEY = '0f1e2d3c-aaaa-bbbb-cccc-1234567890ab';
const OFFCLOUD_KEY = 'abcdEFGH12345678';

function setup(preset = 'standard') {
  const presetRef = ref(preset);
  return { presetRef, ...useDebridEntries(() => presetRef.value) };
}

describe('useDebridEntries', () => {
  it('starts with one empty row that is neither valid nor extendable', () => {
    const d = setup();
    expect(d.entries.value).toEqual([{ service: '', key: '' }]);
    expect(d.isComplete.value).toBe(false);
    expect(d.canAdd.value).toBe(false);
    expect(d.hasSelected.value).toBe(false);
  });

  it('is valid and offers a new row once the key matches the service', () => {
    const d = setup();
    d.entries.value[0] = { service: 'torbox', key: 'not-a-key' };
    expect(d.hasSelected.value).toBe(true);
    expect(d.isComplete.value).toBe(false);
    expect(d.canAdd.value).toBe(false);

    d.entries.value[0]!.key = TORBOX_KEY;
    expect(d.isComplete.value).toBe(true);
    expect(d.canAdd.value).toBe(true);
  });

  it('is invalid while any chosen row has a bad key', () => {
    const d = setup();
    d.entries.value = [
      { service: 'torbox', key: TORBOX_KEY },
      { service: 'premiumize', key: 'short' }
    ];
    expect(d.isComplete.value).toBe(false);
  });

  it("needs Offcloud's login only for the All-in-One preset", () => {
    const d = setup('allinone');
    d.entries.value[0] = { service: 'offcloud', key: OFFCLOUD_KEY };
    expect(d.isComplete.value).toBe(false);
    expect(d.canAdd.value).toBe(false);

    d.presetRef.value = 'standard';
    expect(d.isComplete.value).toBe(true);

    d.presetRef.value = 'allinone';
    d.entries.value[0]!.username = 'user';
    d.entries.value[0]!.password = 'pass';
    expect(d.isComplete.value).toBe(true);
    expect(d.canAdd.value).toBe(true);
  });

  it('needs both Easynews credentials, an empty login included', () => {
    const d = setup();
    d.entries.value[0] = { service: 'easynews', key: '' };
    expect(d.isComplete.value).toBe(false);

    d.easynews.value.username = 'user';
    expect(d.isComplete.value).toBe(false);
    expect(d.canAdd.value).toBe(false);

    d.easynews.value.password = 'pass';
    expect(d.isComplete.value).toBe(true);
    expect(d.canAdd.value).toBe(true);
  });

  it('counts a complete row as debrid only when it is not Easynews', () => {
    const d = setup();
    expect(d.hasDebrid.value).toBe(false);

    d.entries.value[0] = { service: 'easynews', key: '' };
    d.easynews.value = { username: 'user', password: 'pass' };
    expect(d.isComplete.value).toBe(true);
    expect(d.hasDebrid.value).toBe(false);

    d.entries.value.push({ service: 'torbox', key: 'not-a-key' });
    expect(d.hasDebrid.value).toBe(false);

    d.entries.value[1]!.key = TORBOX_KEY;
    expect(d.hasDebrid.value).toBe(true);
  });

  it('adds rows only while allowed, up to the limit', () => {
    const d = setup();
    d.add();
    expect(d.entries.value).toHaveLength(1); // the first row is empty

    for (let i = 0; i < MAX_DEBRID_ENTRIES + 2; i++) {
      d.entries.value[d.entries.value.length - 1] = {
        service: 'torbox',
        key: TORBOX_KEY
      };
      d.add();
    }
    expect(d.entries.value).toHaveLength(MAX_DEBRID_ENTRIES);
    expect(d.canAdd.value).toBe(false);
  });

  it('never removes the last row, and resetKey clears the credentials', () => {
    const d = setup();
    d.remove(0);
    expect(d.entries.value).toHaveLength(1);

    d.entries.value = [
      { service: 'torbox', key: TORBOX_KEY },
      { service: 'offcloud', key: OFFCLOUD_KEY, username: 'u', password: 'p' }
    ];
    d.resetKey(1);
    expect(d.entries.value[1]).toEqual({
      service: 'offcloud',
      key: '',
      username: '',
      password: ''
    });
    d.remove(0);
    expect(d.entries.value.map((e) => e.service)).toEqual(['offcloud']);
  });
});
