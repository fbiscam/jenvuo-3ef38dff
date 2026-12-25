import { test, expect, mock } from 'bun:test';
const scopes=[];let storageCleared=false;
mock.module('../integrations/supabase/client',()=>({supabase:{auth:{signOut:async({scope})=>{expect(storageCleared).toBe(false);scopes.push(scope);return {error:null};}}}}));
const {endAuthSession}=await import('./cross-domain-session');
const storage=()=>({length:1,key:()=>"sb-test-auth-token",removeItem:()=>{storageCleared=true;}});
test('ordinary sign out ends this session only',async()=>{
  storageCleared=false;
  const prior=globalThis.window,doc=globalThis.document;
  globalThis.window={location:{hostname:'localhost'},localStorage:storage(),sessionStorage:storage(),setTimeout};globalThis.document={cookie:''};
  try {await endAuthSession();expect(scopes.at(-1)).toBe('local');}
  finally{globalThis.window=prior;globalThis.document=doc;}
});
test('email/security revocation can explicitly end all sessions',async()=>{
  storageCleared=false;
  const prior=globalThis.window,doc=globalThis.document;
  globalThis.window={location:{hostname:'localhost'},localStorage:storage(),sessionStorage:storage(),setTimeout};globalThis.document={cookie:''};
  try {await endAuthSession('global');expect(scopes.at(-1)).toBe('global');}
  finally{globalThis.window=prior;globalThis.document=doc;}
});
