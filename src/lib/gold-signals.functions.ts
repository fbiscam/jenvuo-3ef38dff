import {createServerFn} from '@tanstack/react-start';
export const getGoldSignals=createServerFn({method:'GET'}).handler(async()=>{const {readGoldSignals}=await import('./gold-signals.server');return readGoldSignals();});
export const refreshGoldSignals=createServerFn({method:'POST'}).handler(async()=>{const {refreshGoldSignals:run}=await import('./gold-signals.server');return run();});
