import { windowResponse } from './b17-paused.mjs';
import server from './server/index.mjs';
import { previewAccess, previewProxy } from './preview-gateway.js';
import { diagnosticContext, tracedRequest, completeResponse, failureResponse } from './safe-preview-diagnostics.mjs';
export default {
  async fetch(request,env,ctx) {
    const context=diagnosticContext(request);
    try {
      const binding=await previewAccess(request,env);
      context.stage='WINDOW';const paused=windowResponse(request,env);if(paused)return completeResponse(paused,context);
      const path=new URL(request.url).pathname;
      if(path==='/api'||path.startsWith('/api/')) {
        context.stage='UPSTREAM';return completeResponse(await previewProxy(tracedRequest(request,context),binding),context);
      }
      context.stage='ASSET';return completeResponse(await server.fetch(request,env,ctx),context);
    } catch(error) {return failureResponse(error,context);}
  }
};
