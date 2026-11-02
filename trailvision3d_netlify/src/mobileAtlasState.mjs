// Presentation state only. Plans and library records stay in their existing owners.
export function mobileTabForMode(mode){return mode==='discover'?'map':'plan';}
export function walkingStat(text){return String(text||'').split('·')[0].split(':').slice(1).join(':').replace(/^\s*(?:ok\.|about|ca\.)\s*/,'').trim()||'—';}
export function mobileZoomStep(clearance,direction){
 if(!Number.isFinite(clearance)||clearance<0)return 0;
 const step=Math.min(25000,Math.max(2,clearance*.28));
 return direction>0?Math.min(step,Math.max(0,clearance-20)):-step;
}

export function mobileLocationHeight(ground,accuracy){return (Number.isFinite(ground)?Math.max(0,ground):8000)+Math.max(1500,Math.min(100000,Number.isFinite(accuracy)?accuracy*5:2000));}
