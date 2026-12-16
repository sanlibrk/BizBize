export const MESSAGE_REPORT_ACTION = 'reportMessage';

export function canReportChatMessage(enabled: boolean, viewer: string, author: string, id: string): boolean {
  return enabled && viewer.trim().length > 0 && author.trim().length > 0 && id.trim().length > 0 && viewer !== author;
}
