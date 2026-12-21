import { it } from 'node:test';
import assert from 'node:assert/strict';
import { shouldStartNewChat, chatRelativeDate } from './chat-navigation';
it('repeated New chat does nothing on an empty welcome or chat', () => {
  for (const path of ['/dashboard', '/dashboard/chat']) assert.equal(shouldStartNewChat(path, false, false), false);
});
it('New chat clears content, exits temporary mode, or opens from another page', () => {
  assert.equal(shouldStartNewChat('/dashboard/chat', true, false), true);
  assert.equal(shouldStartNewChat('/dashboard/chat', false, true), true);
  assert.equal(shouldStartNewChat('/dashboard/images', false, false), true);
  assert.equal(shouldStartNewChat('/dashboard/chat', false, false, true), true);
});

it('recent chat dates identify today and yesterday', () => { const now=new Date(2026,11,21,12);assert.equal(chatRelativeDate(new Date(2026,11,21,1).toISOString(),now),'Today');assert.equal(chatRelativeDate(new Date(2026,11,20,23).toISOString(),now),'Yesterday'); });
