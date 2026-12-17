// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import Notifications from './Notifications.vue';
import {
  addNotification,
  notifications
} from '../composables/useNotifications.js';

afterEach(() => {
  notifications.value.length = 0;
});

describe('Notifications', () => {
  it('shows a message that contains markup as text, not as HTML', () => {
    // A custom addon URL or a server message can carry markup; it must not run.
    const hostile =
      'Custom addon 1: Invalid manifest URL (<img src=x onerror="alert(1)">)';
    addNotification(hostile, 'error');
    const wrapper = mount(Notifications);
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.text()).toContain(hostile);
    wrapper.unmount();
  });

  it('keeps line breaks between messages', () => {
    addNotification('first\nsecond', 'warning');
    const wrapper = mount(Notifications);
    expect(wrapper.find('.whitespace-pre-line').text()).toBe('first\nsecond');
    wrapper.unmount();
  });
});
