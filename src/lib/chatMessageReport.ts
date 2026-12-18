export const MESSAGE_REPORT_ACTION = 'reportMessage';

function nonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function canReportChatMessage(enabled: boolean, viewer: unknown, author: unknown, id: unknown): boolean {
  return enabled && nonBlankString(viewer) && nonBlankString(author) && nonBlankString(id) && viewer !== author;
}
