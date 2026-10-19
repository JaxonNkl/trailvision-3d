import {tripTiming} from './tripTiming.mjs';
import {WALKING_PACES} from './walkingTime.mjs';
export const FITNESS={occasional:{name:'Chodzę okazjonalnie',distance:12000,up:600},regular:{name:'Chodzę regularnie',distance:35000,up:1600},strong:{name:'Długie wyjścia są OK',distance:65000,up:3500}};
export function selectTrips(candidates,{hours=6,fitness='regular',breakMinutes=30,pace='normal'}={}){
 if(!Number.isFinite(hours)||hours<1||hours>20||!FITNESS[fitness]||!Number.isFinite(breakMinutes)||breakMinutes<0||breakMinutes>180)throw Error('Sprawdź czas, kondycję i przerwy.');
 if(!Object.hasOwn(WALKING_PACES,pace))throw Error('Wybierz tempo marszu.');
 const limit=FITNESS[fitness];
 const ranked=candidates.map(c=>{const timing=tripTiming(c,undefined,breakMinutes,pace);return {...c,minutes:timing?.elevated?timing.total:null};});
 const eligible=ranked.filter(c=>Number.isFinite(c.distance)&&c.distance>0&&Number.isFinite(c.up)&&c.up>=0&&c.minutes!==null&&c.minutes<=hours*60&&c.distance<=limit.distance&&c.up<=limit.up);
 eligible.sort((a,b)=>b.highlights-a.highlights||a.minutes-b.minutes);
 const selected=eligible.slice(0,3);
 return selected.map(c=>({...c,badges:[c.distance===Math.min(...selected.map(x=>x.distance))?'Najkrótsza':null,c.up===Math.min(...selected.map(x=>x.up))?'Najmniej podejść':null,c.highlights===Math.max(...selected.map(x=>x.highlights))?'Najwięcej punktów programu':null].filter(Boolean)}));
}
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
// NOAA fractional-year approximation, sunset at a geometric solar altitude -0.833°.
export function sunsetMinutes(date,lon,lat){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date),read=k=>Number(parts.find(p=>p.type===k)?.value);
 const y=read('year'),m=read('month'),d=read('day'),day=Math.floor((Date.UTC(y,m-1,d)-Date.UTC(y,0,0))/86400000),g=2*Math.PI/((y%4===0&&(y%100!==0||y%400===0))?366:365)*(day-1);
 const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
 const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),rad=Math.PI/180;
 const cos=(Math.cos(90.833*rad)/(Math.cos(lat*rad)*Math.cos(dec))-Math.tan(lat*rad)*Math.tan(dec));if(cos<-1||cos>1)return null;
 const utc=Date.UTC(y,m-1,d)+(720-4*lon-eq+4*Math.acos(cos)/rad)*60000;
 const local=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(utc)).split(':').map(Number);
 return local[0]*60+local[1];
}
export const clockLabel=minutes=>`${String(Math.floor(minutes/60)%24).padStart(2,'0')}:${String(Math.floor(minutes%60)).padStart(2,'0')}`;
export function daylightAdvice(timing,sunset){
 if(sunset===null||!timing?.validDeparture||timing.total===null||!timing.arrival)return 'Brak danych do porównania powrotu z zachodem słońca.';
 const [h,m]=timing.arrival.split(':').map(Number),arrival=timing.days*1440+h*60+m,buffer=sunset-arrival;
 return buffer<0?'Szacowany powrót wypada po zachodzie słońca. Skróć trasę lub zmień godzinę wyjścia.':buffer<60?'Do zachodu pozostaje mniej niż godzina zapasu. Rozważ wcześniejsze wyjście.':`Szacowany zapas do zachodu: ${Math.floor(buffer/60)} h ${buffer%60} min. Zmierzch w lesie i kotłach może nadejść wcześniej.`;
}
