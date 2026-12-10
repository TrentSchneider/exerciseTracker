import { BACKUP_INTERVAL, BACKUP_SNOOZE, shouldRemindBackup } from './backup';

describe('backup reminders', () => {
  const now = 100 * BACKUP_INTERVAL;

  it('only reminds when there is user data and no recent export request', () => {
    expect(shouldRemindBackup({}, false, now)).toBe(false);
    expect(shouldRemindBackup({}, true, now)).toBe(true);
    expect(shouldRemindBackup({ lastExportRequestedAt: now - BACKUP_INTERVAL + 1 }, true, now)).toBe(false);
    expect(shouldRemindBackup({ lastExportRequestedAt: now - BACKUP_INTERVAL }, true, now)).toBe(true);
  });

  it('snoozes for seven days and handles future or invalid timestamps', () => {
    expect(shouldRemindBackup({ reminderDismissedAt: now - BACKUP_SNOOZE + 1 }, true, now)).toBe(false);
    expect(shouldRemindBackup({ reminderDismissedAt: now - BACKUP_SNOOZE }, true, now)).toBe(true);
    expect(shouldRemindBackup({ lastExportRequestedAt: now + 1, reminderDismissedAt: now + 1 }, true, now)).toBe(true);
    expect(shouldRemindBackup({ lastExportRequestedAt: NaN }, true, now)).toBe(true);
  });
});
