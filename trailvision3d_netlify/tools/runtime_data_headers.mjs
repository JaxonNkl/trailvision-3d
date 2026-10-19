// Cloudflare applies public/_headers. Vite needs the same scoped response
// encoding locally so fetch().arrayBuffer() also receives decoded graph bytes.
export function runtimeDataHeaders(){
 const middleware=(request,response,next)=>{
  if(/^\/data\/routing-csr-[a-z]+-[a-f0-9]{12}\.bin\.gz$/.test((request.url||'').split('?')[0])){
   response.setHeader('Content-Encoding','gzip');response.setHeader('Content-Type','application/octet-stream');
  }
  next();
 };
 return {name:'runtime-data-headers',configureServer(server){server.middlewares.use(middleware);},configurePreviewServer(server){server.middlewares.use(middleware);}};
}
