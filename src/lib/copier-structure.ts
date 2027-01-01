import { oneCandleExitTurn } from './chart/confirmation-trade';
import { visibleLiveSwings } from './chart/live-swings';
import type { IssuedSignal } from './chart/issued-signal';
import type { SwingHistoryBar } from './chart/swing-entry-history';
/** Same Terminal structural predicates, deliberately NO feed stop/BE/trailing calculation. */
export function advanceCopierStructure(previous:IssuedSignal|null,candidate:IssuedSignal|null,closed:SwingHistoryBar[]) {
 const clean=(s:IssuedSignal):IssuedSignal=>({trade:{t:s.trade.t,entryT:s.trade.entryT,side:s.trade.side,entry:s.trade.entry,sl:s.trade.initialSl??s.trade.sl,initialSl:s.trade.initialSl??s.trade.sl},strategies:s.strategies});
 let signal=previous??(candidate?clean(candidate):null);
 if(signal&&signal.trade.exitT===undefined){
  const trade={...signal.trade};
  for(let i=0;i<closed.length;i++){
   const bar=closed[i]!;if(bar.t<=Math.max(trade.entryT,signal.processedT??trade.entryT))continue;
   const turn=oneCandleExitTurn(closed,i,trade.side,trade.entryT);
   const shown=turn?null:visibleLiveSwings(closed.slice(Math.max(0,i+1-400),i+1),null,10,undefined,undefined,true);
   if(turn||shown&&[...shown.confirmed,...shown.live].some(p=>p.kind===(trade.side==='BUY'?'high':'low')&&p.t>=trade.entryT)){
    trade.exitT=bar.t;trade.exit=bar.c;trade.exitReason='Fresh swing';if(turn)trade.exitTurn=turn;break;
   }
  }
  signal={...signal,trade,processedT:closed.at(-1)?.t??signal.processedT??trade.entryT};
 }
 let exited=signal?.trade.exitT!==undefined?signal:null;
 if(candidate&&(!signal||candidate.trade.entryT>signal.trade.entryT)){
  if(signal&&signal.trade.exitT===undefined&&signal.trade.side!==candidate.trade.side)exited={...signal,trade:{...signal.trade,exitT:candidate.trade.entryT,exit:candidate.trade.entry,exitReason:'Opposite entry'}};
  // Same-side newer candidate must not replace an open receiver trade.
  if(!signal||signal.trade.exitT!==undefined||signal.trade.side!==candidate.trade.side)signal=clean(candidate);
 }
 return {signal,exited};
}
