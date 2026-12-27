import {createServerFn} from '@tanstack/react-start';
export const getGoldSignals=createServerFn({method:'GET'}).handler(async()=>{const {readGoldSignals}=await import('./gold-signals.server');return readGoldSignals();});
