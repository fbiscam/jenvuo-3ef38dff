import { ZodError } from "zod";
import { createFileRoute } from '@tanstack/react-router';
import { receiverClaimInput,receiverClaim } from '@/lib/terminal-copier.server';
export const Route=createFileRoute('/api/public/terminal/claim')({server:{handlers:{POST:async({request})=>{
 try{const raw=await request.text();if(raw.length>2048)return Response.json({valid:false},{status:400});const data=receiverClaimInput.parse(JSON.parse(raw.replace(/\0+$/,'')));return Response.json(await receiverClaim(data,request.headers),{headers:{'Cache-Control':'no-store'}});}
 catch(error){if(error instanceof ZodError||error instanceof SyntaxError)return Response.json({valid:false,claimed:false,reason:'malformed'},{status:400,headers:{'Cache-Control':'no-store'}});return Response.json({valid:false,claimed:false},{status:403,headers:{'Cache-Control':'no-store'}});}
}}}});
