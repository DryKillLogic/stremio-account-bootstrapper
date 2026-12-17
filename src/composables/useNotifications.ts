import { ref } from 'vue';

export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface Notification {
  id: number;
  text: string;
  type: NotificationType;
}

export const notifications = ref<Notification[]>([]);

/** Shows a message for ten seconds and returns its id. */
export const addNotification = (
  text: string,
  type: NotificationType = 'info'
): number => {
  const id = Date.now() + Math.random();
  notifications.value.push({ id, text, type });

  setTimeout(() => {
    removeNotification(id);
  }, 10000);

  return id;
};

export const removeNotification = (id: number): void => {
  notifications.value = notifications.value.filter((n) => n.id !== id);
};
