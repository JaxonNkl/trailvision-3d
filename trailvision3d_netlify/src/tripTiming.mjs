// Clock-only estimate in the user's local time; no date, weather or trail conditions.
/** @param {any} route @param {string} [departure] @param {number|string} [breakValue] */
export function tripTiming(route,departure='08:00',breakValue=0){
 if(!route||!Number.isFinite(route.distance)||route.distance<0)return null;
 const elevated=Number.isFinite(route.up)&&route.up>=0;
 const walking=Math.max(1,Math.round((route.distance/4000+(elevated?route.up/600:0))*60));
 const breaks=typeof breakValue==='number'?breakValue:String(breakValue).trim()===''?NaN:Number(breakValue);
 const validBreaks=Number.isInteger(breaks)&&breaks>=0&&breaks<=1440;
 const validDeparture=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(departure);
 const total=validBreaks?walking+breaks:null;
 let arrival=null,days=0;
 if(validDeparture&&total!==null){const [h,m]=departure.split(':').map(Number),minutes=h*60+m+total;days=Math.floor(minutes/1440);arrival=`${String(Math.floor(minutes%1440/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;}
 return {walking,breaks:validBreaks?breaks:null,total,arrival,days,elevated,validDeparture,validBreaks};
}
export function arrivalLabel(timing){
 if(!timing?.arrival)return '—';
 return `${timing.arrival}${timing.days===1?' · następnego dnia':timing.days>1?` · za ${timing.days} dni`:''}`;
}
