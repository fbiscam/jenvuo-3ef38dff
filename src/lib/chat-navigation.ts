export function shouldStartNewChat(pathname: string, hasContent: boolean, temporary: boolean, nextTemporary = false) {
  return !["/dashboard", "/dashboard/chat"].includes(pathname) || hasContent || temporary !== nextTemporary;
}
export function chatRelativeDate(value: string, now = new Date()) {
  const date = new Date(value);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  if (day === today) return 'Today';
  if (day === new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime()) return 'Yesterday';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function shouldExpandAfterTerminal(previous: string, next: string, viewportWidth: number) {
  return viewportWidth > 700 && previous === "/dashboard/terminal" && next !== previous;
}
