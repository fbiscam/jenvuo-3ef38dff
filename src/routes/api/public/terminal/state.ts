import { ZodError } from "zod";
import { createFileRoute } from '@tanstack/react-router';
import { receiverCaller, receiverInput, receiverState } from '@/lib/terminal-copier.server';
export const Route = createFileRoute('/api/public/terminal/state')({server:{handlers:{POST:async({request})=>{
  try { if(Number(request.headers.get('content-length')??0)>2048)return Response.json({valid:false,reason:'malformed'},{status:400});
    const raw=await request.text();if(raw.length>2048)return Response.json({valid:false,reason:'malformed'},{status:400});
    const data=receiverInput.parse(JSON.parse(raw.replace(/\0+$/,'')));
    const caller=await receiverCaller(data,request.headers);
    return Response.json(await receiverState(caller.lic.id,data.protocol,caller.lic.account),{headers:{'Cache-Control':'no-store'}});
  } catch(error) { if(error instanceof ZodError||error instanceof SyntaxError)return Response.json({valid:false,reason:'malformed'},{status:400,headers:{'Cache-Control':'no-store'}});const message=error instanceof Error?error.message:'';const rejected=message==='License not valid'||message==='Use XAUUSD M30 only';return Response.json({valid:false,reason:rejected?'license_or_chart':'unavailable'},{status:rejected?403:503,headers:{'Cache-Control':'no-store'}}); }
}}}});
