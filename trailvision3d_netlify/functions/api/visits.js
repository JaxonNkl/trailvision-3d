const headers={
  'Cache-Control':'no-store',
  'Content-Type':'application/json; charset=utf-8',
};

// Automated clients (search crawlers, link previews, headless test browsers,
// scripts) must not inflate the public count. They still get the current total.
export const BOT_PATTERN=/bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|playwright|puppeteer|selenium|phantom|curl|wget|python|httpclient|okhttp|axios|node-fetch|undici|go-http|java\/|libwww|scrapy|facebookexternalhit|whatsapp|monitor|uptime/i;
// One counted visit per network address in this window. Stored only as a
// salted hash in the edge cache (not in D1), and the salt changes daily.
export const REPEAT_WINDOW_SECONDS=30*60;
export const MAX_DAYS=90;

function json(body,status=200){
  return new Response(JSON.stringify(body),{status,headers});
}

function database(context){
  return context.env?.VISITS_DB;
}

function edgeCache(context){
  if(context.cache!==undefined)return context.cache;
  try{return globalThis.caches?.default;}catch{return undefined;}
}

export function isAutomated(request){
  const agent=request?.headers?.get?.('User-Agent')||'';
  return !agent||BOT_PATTERN.test(agent);
}

async function repeatKey(request,day){
  const address=request?.headers?.get?.('CF-Connecting-IP');
  if(!address||!globalThis.crypto?.subtle)return null;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(day+'|'+address));
  const hex=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
  return new Request('https://visits.trailvision.invalid/repeat/'+hex);
}

async function currentTotal(db){
  const row=await db.prepare('SELECT total FROM site_visit_counter WHERE id = ?').bind('all').first();
  return Number(row?.total)||0;
}

export async function onRequestGet(context){
  const db=database(context);
  if(!db)return json({error:'counter_unavailable'},503);
  try{
    const visits=await currentTotal(db);
    const requested=Number(new URL(context.request?.url||'https://trailvision.pl/api/visits').searchParams.get('days'));
    if(!Number.isInteger(requested)||requested<1)return json({visits});
    const days=Math.min(requested,MAX_DAYS);
    const since=new Date(Date.now()-(days-1)*86400000).toISOString().slice(0,10);
    let daily=[];
    try{
      const result=await db.prepare('SELECT day, total FROM site_visit_daily WHERE day >= ? ORDER BY day').bind(since).all();
      daily=(result?.results||[]).map(row=>({day:String(row.day),visits:Number(row.total)||0}));
    }catch{}
    return json({visits,days,daily});
  }catch{
    return json({error:'counter_unavailable'},503);
  }
}

export async function onRequestPost(context){
  const db=database(context);
  if(!db)return json({error:'counter_unavailable'},503);
  try{
    const request=context.request;
    const day=new Date().toISOString().slice(0,10);
    if(isAutomated(request))return json({visits:await currentTotal(db),counted:false});
    const cache=edgeCache(context);
    let key=null;
    try{
      key=await repeatKey(request,day);
      if(key&&cache&&await cache.match(key))return json({visits:await currentTotal(db),counted:false});
    }catch{key=null;}
    const row=await db.prepare("INSERT INTO site_visit_counter (id, total) VALUES ('all', 1) ON CONFLICT(id) DO UPDATE SET total = site_visit_counter.total + 1 RETURNING total").first();
    // Daily tally and repeat marker are best-effort: a failure must not break the total.
    try{
      await db.prepare("INSERT INTO site_visit_daily (day, total) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET total = site_visit_daily.total + 1").bind(day).run();
    }catch{}
    if(key&&cache){
      try{await cache.put(key,new Response('1',{headers:{'Cache-Control':'max-age='+REPEAT_WINDOW_SECONDS}}));}catch{}
    }
    return json({visits:Number(row?.total)||0});
  }catch{
    return json({error:'counter_unavailable'},503);
  }
}
