import {it} from 'node:test';
import assert from 'node:assert/strict';
import {findArticle,collections} from './help-content';
import {TERMINAL_PLANS} from './funded-tiers';
import {PLAN_API_KEYS} from './free-plan';
import {getPlanApiRpm} from './plan-entitlements';
it('linked plan article describes the current catalog offer and preserves historical terms',()=>{
 const plan=TERMINAL_PLANS[0];assert.ok(plan);
 const article=findArticle('plans-credits-billing','plans-overview');assert.ok(article);
 const text=JSON.stringify(article.article);
 assert.ok(text.includes(`$${plan.price} / month`));assert.ok(text.includes(`$${plan.credit} API credit`));
 assert.ok(text.includes(`${PLAN_API_KEYS.ultra} API keys`));assert.ok(text.includes(`${getPlanApiRpm('ultra')} requests per minute`));
 assert.ok(text.includes('already-created payment orders retain their agreed terms'));
 assert.ok(!text.includes('Pro — $29'));assert.ok(!text.includes('Ultra — $79'));
});
it('linked Help no longer promises Free Terminal hours or a retired combined strategy',()=>{
 const text=JSON.stringify(collections);
 for(const old of ['Free 2 hours','the Terminal stays open with Free hours','Zone + FVG','Every plan includes keys, Free too','Five paid tiers'])assert.ok(!text.includes(old),old);
 const access=JSON.stringify(findArticle('plans-credits-billing','terminal-credits'));
 assert.ok(access.includes('Terminal requires active paid or verified Founding access'));
 assert.ok(access.includes('Fresh FVG remains a standalone indicator'));
});
