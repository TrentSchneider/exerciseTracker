export interface BackupStatus {
  lastExportRequestedAt?: number;
  reminderDismissedAt?: number;
}

const DAY = 24 * 60 * 60 * 1000;
export const BACKUP_INTERVAL = 30 * DAY;
export const BACKUP_SNOOZE = 7 * DAY;

export function shouldRemindBackup(status: BackupStatus, hasData: boolean, now: number): boolean {
  if (!hasData) return false;
  const last = status.lastExportRequestedAt;
  const dismissed = status.reminderDismissedAt;
  return (last === undefined || !Number.isFinite(last) || last > now || now - last >= BACKUP_INTERVAL)
    && (dismissed === undefined || !Number.isFinite(dismissed) || dismissed > now || now - dismissed >= BACKUP_SNOOZE);
}
