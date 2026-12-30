import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { newsEntryPaused } from './news-entry-pause';
import { entryPause } from './entry-pause';
import { advanceBreakeven } from './breakeven';
import type { SwingEntryTrade } from './swing-entry-history';
const release = Date.parse('2026-12-30T15:00:00Z');
const events = [{date: new Date(release).toISOString(), country:'USD', impact:'High'}];
describe('news entry pause', () => {
  it('blocks both inclusive 30 minute boundaries but not outside them', () => {
    for (const market of ['XAUUSD','EURUSD','BTCUSD']) {
      assert.equal(newsEntryPaused(release - 1800000, market, events), true);
      assert.equal(newsEntryPaused(release + 1800000, market, events), true);
      assert.equal(newsEntryPaused(release - 1800001, market, events), false);
      assert.equal(newsEntryPaused(release + 1800001, market, events), false);
    }
  });
  it('uses high-impact pair mapping, not every calendar row', () => {
    assert.equal(newsEntryPaused(release,'XAUUSD',[{...events[0]!,impact:'Medium'}]), false);
    assert.equal(newsEntryPaused(release,'EURUSD',[{...events[0]!,country:'CNY'}]), false);
    assert.equal(newsEntryPaused(release,'XAUUSD',[{...events[0]!,country:'CNY'}]), true);
    assert.equal(newsEntryPaused(release,'XAUUSD',[{...events[0]!,date:'invalid'}]), false);
  });
  it('checks the confirming close on strict intervals, not the candle open', () => {
    const bars = [{t:release - 1800000,o:100,h:110,l:99,c:108}];
    assert.equal(entryPause(bars, [], 'XAUUSD', undefined, 1800, events), 'News pause · Wait');
    assert.equal(entryPause(bars, [], 'XAUUSD', undefined, 900, events), null);
  });
  it('does not stop management of an accepted trade during news', () => {
    const trade: SwingEntryTrade = {t:release-7200000,entryT:release-3600000,side:'BUY',entry:100,sl:90};
    advanceBreakeven(trade,{t:release,o:105,h:120,l:101,c:115},false,true);
    assert.equal(trade.partialClosePercent,70);
    assert.equal(trade.sl,110);
    assert.equal(trade.exitT,undefined);
  });
});
