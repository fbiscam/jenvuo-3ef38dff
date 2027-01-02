import { ZodError } from "zod";
import { createFileRoute } from '@tanstack/react-router';
import { receiverReportInput, receiverReport } from '@/lib/terminal-copier.server';
export const Route = createFileRoute('/api/public/terminal/report')({server:{handlers:{POST:async({request})=>{
  try {if(Number(request.headers.get('content-length')??0)>64000)return Response.json({valid:false,reason:'malformed'},{status:400});
    const raw=await request.text();if(raw.length>64000)return Response.json({valid:false,reason:'malformed'},{status:400});
    const data=receiverReportInput.parse(JSON.parse(raw.replace(/\0+$/,'')));
    return Response.json(await receiverReport(data,request.headers),{headers:{'Cache-Control':'no-store'}});
  }catch(error){if(error instanceof ZodError||error instanceof SyntaxError)return Response.json({valid:false,reason:'malformed'},{status:400,headers:{'Cache-Control':'no-store'}});return Response.json({valid:false,reason:'report_unavailable'},{status:403,headers:{'Cache-Control':'no-store'}});}
}}}});
