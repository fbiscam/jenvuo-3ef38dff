import { it } from 'node:test';
import assert from 'node:assert/strict';
import { actualImageUsage } from './image-usage';
it('uses actual image input and output tokens without per-image estimates',()=>assert.deepEqual(actualImageUsage({input_tokens:12,output_tokens:1080,total_tokens:1092}),{promptTokens:12,completionTokens:1080,totalTokens:1092}));
it('refuses missing, zero or inconsistent native usage',()=>{assert.equal(actualImageUsage(undefined),null);assert.equal(actualImageUsage({input_tokens:0,output_tokens:0,total_tokens:0}),null);assert.equal(actualImageUsage({input_tokens:1,output_tokens:3,total_tokens:8}),null);});
