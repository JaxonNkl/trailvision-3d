// Optional format-3 extension. Default mountain category keeps older records canonical.
export function routingOptions(value,regionId){
 if(value===undefined)return {};
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>k!=='swissCategory')||!['swiss-alps','swiss-engadin'].includes(regionId)||!['hiking','mountain'].includes(value.swissCategory))throw Error('Nieprawidłowa kopia zapisanych tras.');
 return value.swissCategory==='hiking'?{routingOptions:{swissCategory:'hiking'}}:{};
}
