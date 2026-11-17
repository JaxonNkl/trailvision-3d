const headers={
  'Cache-Control':'no-store',
  'Content-Type':'application/json; charset=utf-8',
};

function json(body,status=200){
  return new Response(JSON.stringify(body),{status,headers});
}

function database(context){
  return context.env?.VISITS_DB;
}

export async function onRequestGet(context){
  const db=database(context);
  if(!db)return json({error:'counter_unavailable'},503);
  try{
    const row=await db.prepare('SELECT total FROM site_visit_counter WHERE id = ?').bind('all').first();
    return json({visits:Number(row?.total)||0});
  }catch{
    return json({error:'counter_unavailable'},503);
  }
}

export async function onRequestPost(context){
  const db=database(context);
  if(!db)return json({error:'counter_unavailable'},503);
  try{
    const row=await db.prepare("INSERT INTO site_visit_counter (id, total) VALUES ('all', 1) ON CONFLICT(id) DO UPDATE SET total = site_visit_counter.total + 1 RETURNING total").first();
    // Daily tally is best-effort: a failure here must not break the total.
    try{
      const day=new Date().toISOString().slice(0,10);
      await db.prepare("INSERT INTO site_visit_daily (day, total) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET total = site_visit_daily.total + 1").bind(day).run();
    }catch{}
    return json({visits:Number(row?.total)||0});
  }catch{
    return json({error:'counter_unavailable'},503);
  }
}
