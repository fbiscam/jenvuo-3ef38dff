import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { apexRedirectTarget, rewriteInput, rewriteOutput } from "./url-rewrite";

describe('JX Bot clean address', () => {
  it('opens the existing guarded bot page at botlist', () => {
    expect(rewriteInput(new URL('https://dash.jenvu.com/botlist?ref=bot'))?.pathname).toBe('/dashboard/jx-bot');
    expect(apexRedirectTarget(new URL('https://dash.jenvu.com/botlist'))).toBe(null);
  });
  it('old links converge on the clean address without losing query or hash', () => {
    for (const host of ['jenvu.com', 'dash.jenvu.com']) {
      const old = new URL(`https://${host}/dashboard/jx-bot?ref=bot#bot-download`);
      expect(apexRedirectTarget(old)).toBe('https://dash.jenvu.com/botlist?ref=bot#bot-download');
      expect(rewriteOutput(old)?.href).toBe('https://dash.jenvu.com/botlist?ref=bot#bot-download');
    }
  });
  it('public JX Bot stays on the public site', () => {
    expect(apexRedirectTarget(new URL('https://jenvu.com/jx-bot'))).toBe(null);
    expect(rewriteInput(new URL('https://jenvu.com/jx-bot'))).toBe(undefined);
  });
});

describe('Status and Products canonical addresses', () => {
  it('status subdomain root opens only the status overview', () => {
    expect(rewriteInput(new URL('https://status.jenvu.com/'))?.pathname).toBe('/status');
    expect(apexRedirectTarget(new URL('https://status.jenvu.com/'))).toBe(null);
  });
  it('status links target their subdomain without a redirect loop', () => {
    expect(apexRedirectTarget(new URL('https://jenvu.com/status'))).toBe('https://status.jenvu.com/');
    expect(rewriteOutput(new URL('https://jenvu.com/status'))?.href).toBe('https://status.jenvu.com/');
    expect(rewriteOutput(new URL('https://status.jenvu.com/status'))?.href).toBe('https://status.jenvu.com/');
    expect(apexRedirectTarget(new URL('https://dash.jenvu.com/status'))).toBe('https://status.jenvu.com/');
  });
  it('Products stays public on apex and legacy address permanently converges', () => {
    expect(apexRedirectTarget(new URL('https://jenvu.com/products'))).toBe(null);
    expect(apexRedirectTarget(new URL('https://support.jenvu.com/products'))).toBe('https://jenvu.com/products');
    expect(apexRedirectTarget(new URL('https://jenvu.com/ai-engine?ref=old'))).toBe('https://jenvu.com/products?ref=old');
  });
});

describe("section hosts never swallow global pages", () => {
  it("support.jenvu.com/docs goes to jenvu.com/docs instead of a help 404", () => {
    expect(apexRedirectTarget(new URL("https://support.jenvu.com/docs"))).toBe("https://jenvu.com/docs");
  });

  it("support.jenvu.com/docs is not rewritten into the help section", () => {
    expect(rewriteInput(new URL("https://support.jenvu.com/docs"))).toBe(undefined);
  });

  it("blogs.jenvu.com/search goes to jenvu.com/search", () => {
    expect(apexRedirectTarget(new URL("https://blogs.jenvu.com/search"))).toBe("https://jenvu.com/search");
  });

  it("help articles still resolve on support.jenvu.com", () => {
    expect(rewriteInput(new URL("https://support.jenvu.com/getting-started"))?.pathname).toBe("/help/getting-started");
  });
});

describe("models page addresses", () => {
  it("jenvu.com/models stays on the public host without redirecting", () => {
    expect(apexRedirectTarget(new URL("https://jenvu.com/models"))).toBe(null);
    expect(rewriteInput(new URL("https://jenvu.com/models"))).toBe(undefined);
  });
  it("dash.jenvu.com/models stays on the dashboard host without redirecting", () => {
    expect(apexRedirectTarget(new URL("https://dash.jenvu.com/models"))).toBe(null);
  });
  it("support.jenvu.com/models goes to the public jenvu.com/models page", () => {
    expect(apexRedirectTarget(new URL("https://support.jenvu.com/models"))).toBe("https://jenvu.com/models");
  });
  it("dash.jenvu.com/models opens the dashboard Models page", () => {
    expect(rewriteInput(new URL("https://dash.jenvu.com/models"))?.pathname).toBe("/dashboard/models");
  });
  it("dashboard Models links and direct visits converge without a loop", () => {
    const source = new URL("https://jenvu.com/dashboard/models?view=all");
    const canonical = "https://dash.jenvu.com/models?view=all";
    expect(apexRedirectTarget(source)).toBe(canonical);
    expect(rewriteOutput(source)?.href).toBe(canonical);
    expect(apexRedirectTarget(new URL(canonical))).toBe(null);
    expect(rewriteInput(new URL(canonical))?.href).toBe("https://dash.jenvu.com/dashboard/models?view=all");
  });
  it("dashboard-host navigation exposes Models at the clean dashboard address", () => {
    expect(rewriteOutput(new URL("https://dash.jenvu.com/dashboard/models"))?.href).toBe("https://dash.jenvu.com/models");
  });
  it("other dashboard children and public pages keep their existing hosts", () => {
    expect(apexRedirectTarget(new URL("https://jenvu.com/billing"))).toBe("https://dash.jenvu.com/billing");
    expect(apexRedirectTarget(new URL("https://dash.jenvu.com/pricing"))).toBe("https://jenvu.com/pricing");
  });
});

describe('Personal assistant canonical paths',()=>{
 it('public share links stay on the public host',()=>{expect(apexRedirectTarget(new URL('https://dash.jenvu.com/share/abc'))).toBe('https://jenvu.com/share/abc');expect(rewriteInput(new URL('https://jenvu.com/share/abc'))).toBe(undefined);});
 it('personal assistant and new pages mount on dash without dashboard prefixes',()=>{for(const path of ['personal-intelligence','task-settings','browser','public-links','assistant-help','images','students','code']){expect(rewriteInput(new URL(`https://dash.jenvu.com/${path}`))?.pathname).toBe(`/dashboard/${path}`);}});
});


describe("Terminal canonical subdomain", () => {
  it("opens the existing Terminal route at the new root", () => {
    expect(rewriteInput(new URL("https://terminal.jenvu.com/?pair=BTC#chart"))?.href).toBe("https://terminal.jenvu.com/dashboard/terminal?pair=BTC#chart");
    expect(apexRedirectTarget(new URL("https://terminal.jenvu.com/"))).toBe(null);
    expect(rewriteOutput(new URL("https://terminal.jenvu.com/dashboard/terminal?pair=BTC#chart"))?.href).toBe("https://terminal.jenvu.com/?pair=BTC#chart");
  });
  it("converges legacy Terminal addresses in one hop and preserves search/hash", () => {
    for (const host of ["jenvu.com", "dash.jenvu.com", "support.jenvu.com", "auth.jenvu.com", "terminal.jenvu.com"]) {
      for (const path of ["/terminal", "/terminal/", "/dashboard/terminal", "/dashboard/terminal/"]) {
        const url = new URL(`https://${host}${path}?pair=BTC#chart`);
        expect(apexRedirectTarget(url)).toBe("https://terminal.jenvu.com/?pair=BTC#chart");
        expect(rewriteOutput(url)?.href).toBe("https://terminal.jenvu.com/?pair=BTC#chart");
      }
    }
  });
  it("keeps other section destinations off the Terminal host", () => {
    for (const [path, target] of [["/dashboard", "https://dash.jenvu.com/overview"], ["/dashboard/news", "https://dash.jenvu.com/news"], ["/news", "https://dash.jenvu.com/news"], ["/settings", "https://dash.jenvu.com/settings"], ["/payment", "https://dash.jenvu.com/payment"], ["/pricing", "https://jenvu.com/pricing"], ["/models", "https://jenvu.com/models"], ["/help", "https://support.jenvu.com/"], ["/auth", "https://auth.jenvu.com/sign-in"]]) {
      const source = new URL(`https://terminal.jenvu.com${path}`);
      expect(apexRedirectTarget(source)).toBe(target);
      expect(rewriteOutput(source)?.href).toBe(target);
    }
  });
  it("never redirects assets, RPC or public APIs and leaves previews unchanged", () => {
    for (const path of ["/api/public/v1/models", "/_serverFn/test", "/assets/file.js", "/lovable/email"]) {
      const url = new URL(`https://terminal.jenvu.com${path}`);
      expect(apexRedirectTarget(url)).toBe(null);
      expect(rewriteInput(url)).toBe(undefined);
      expect(rewriteOutput(url)).toBe(undefined);
    }
    const preview = new URL("https://id-preview--06cd4260-299b-4286-8096-c43f2f596dee.lovable.app/dashboard/terminal");
    expect(apexRedirectTarget(preview)).toBe(null);
    expect(rewriteInput(preview)).toBe(undefined);
    expect(rewriteOutput(preview)).toBe(undefined);
  });
});

it('Signals remains public on apex and section hosts converge there',()=>{assert.equal(apexRedirectTarget(new URL('https://jenvu.com/signals')),null);assert.equal(apexRedirectTarget(new URL('https://support.jenvu.com/signals')),'https://jenvu.com/signals');});
