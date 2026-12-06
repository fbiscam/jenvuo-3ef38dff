import { describe, expect, test } from 'bun:test';
import { AWS_MODEL_MAP, LOVABLE_MODEL_MAP, OMNIROUTE_MODEL_MAP, PUBLIC_API_MODEL_IDS, gatewayChainFor, resolvePublicModel } from './public-api-models';

describe('Jenvu API model routing', () => {
  test('every supported id retains its configured same-model routes', () => {
    for (const id of PUBLIC_API_MODEL_IDS) {
      expect(resolvePublicModel(id)).toBe(id);
      const aws = AWS_MODEL_MAP[id];
      const current = LOVABLE_MODEL_MAP[id];
      const omni = OMNIROUTE_MODEL_MAP[id];
      const permitted = new Set([`codecraft/${id}`, ...(aws ? [`aws/${aws}`] : []), ...(current ? [`lovable/${current}`] : []), ...(omni ? [`omniroute/${omni}`] : [])]);
      const routes = gatewayChainFor(id);
      expect(routes.length).toBeGreaterThan(0);
      expect(new Set(routes).size).toBe(routes.length);
      for (const route of routes) expect(permitted.has(route)).toBe(true);
    }
    expect(PUBLIC_API_MODEL_IDS).toContain('claude-opus-5.5');
    expect(PUBLIC_API_MODEL_IDS).toContain('gpt-5.6-terra');
  });
  test('OmniRoute precedes the same-model AWS backup where configured', () => {
    expect(gatewayChainFor('deepseek-v3.2')).toEqual(['omniroute/kr/deepseek-3.2', 'aws/deepseek.v3.2']);
    expect(gatewayChainFor('qwen3-coder-480b')).toEqual(['aws/qwen.qwen3-coder-480b-a35b-instruct']);
  });
  test('new workspace models use only their selected Lovable model', () => {
    expect(gatewayChainFor('gpt-6-astra')).toEqual(['lovable/openai/gpt-6-astra']);
    expect(gatewayChainFor('claude-haiku-5.5')).toEqual(['lovable/anthropic/claude-haiku-5-5']);
    expect(gatewayChainFor('gpt-5.5')).toEqual(['codecraft/gpt-5.5']);
  });
  test('a request with no model uses DeepSeek V3.2', () => {
    expect(resolvePublicModel('')).toBe('deepseek-v3.2');
  });
  test('unknown models cannot inject an arbitrary upstream route', () => {
    expect(resolvePublicModel('codecraft/private-model')).toBeNull();
    expect(resolvePublicModel('https://example.com')).toBeNull();
    expect(resolvePublicModel('jenvu-pro')).toBe('claude-opus-5');
  });
});
