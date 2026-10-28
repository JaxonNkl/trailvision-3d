import {swissArea} from './swissRegions.mjs';
import {getRegion} from './regionCatalog.mjs';
export const SWISS_BOUNDS=getRegion('swiss-alps').bbox;
export function insideSwissPilot(point,regionId='swiss-alps'){const [w,s,e,n]=getRegion(regionId).bbox;return Array.isArray(point)&&point.length>=2&&Number.isFinite(point[0])&&Number.isFinite(point[1])&&point[0]>=w&&point[0]<=e&&point[1]>=s&&point[1]<=n;}
export const SWISS_UX={
 pl:{scope:'Zasięg routingu: Berneński Oberland',coverage:'Pokaż zasięg',boundary:'Obszar planowania pilota',outside:'To miejsce jest poza obszarem routingu Berneńskiego Oberlandu. Wybierz „Pokaż zasięg” i dodaj punkt wewnątrz zaznaczonej granicy.',start:'Wybierz start jednym dotknięciem',end:'Teraz wybierz cel',details:'Warunki i ograniczenia pilota',unknown:'Dostępność szlaków niepotwierdzona.',hiking:'Planowanie tylko po żółtych szlakach. Nie oznacza to, że każda trasa jest łatwa. Sprawdź jej przebieg i wymagania.',mountain:'Planowanie dopuszcza również czerwone szlaki górskie. Dobierz trasę do swoich umiejętności. Kategorie nie są oceną SAC.'},
 en:{scope:'Routing area: Bernese Oberland',coverage:'Show coverage',boundary:'Pilot planning area',outside:'This place is outside the Bernese Oberland routing area. Choose “Show coverage” and add a point inside the outlined boundary.',start:'Choose a start with one tap',end:'Now choose a finish',details:'Pilot conditions and limits',unknown:'Trail access is unconfirmed.',hiking:'Routing uses yellow trails only. This does not mean every route is easy. Check the route and its requirements.',mountain:'Routing also allows red mountain trails. Choose a route that matches your skills. Categories are not SAC grades.'},
 de:{scope:'Routinggebiet: Berner Oberland',coverage:'Abdeckung zeigen',boundary:'Planungsgebiet des Piloten',outside:'Dieser Ort liegt ausserhalb des Routennetzes im Berner Oberland. Wähle „Abdeckung zeigen“ und einen Punkt innerhalb der markierten Grenze.',start:'Start mit einem Tippen wählen',end:'Jetzt ein Ziel wählen',details:'Bedingungen und Grenzen des Piloten',unknown:'Begehbarkeit der Wege unbestätigt.',hiking:'Die Planung nutzt nur gelbe Wanderwege. Nicht jede Route ist deshalb leicht. Verlauf und Anforderungen prüfen.',mountain:'Die Planung erlaubt auch rote Bergwanderwege. Wähle eine Route entsprechend deinen Fähigkeiten. Kategorien sind keine SAC-Grade.'}
};

export function swissUx(regionId,language='pl'){
 const copy=SWISS_UX[language]||SWISS_UX.pl;if(regionId!=='swiss-engadin')return copy;
 const area=swissArea(regionId,language);
 return {...copy,scope:({pl:'Zasięg routingu: ',en:'Routing area: ',de:'Routinggebiet: '}[language]||'')+area,
 outside:{pl:'To miejsce jest poza obszarem routingu Engadyny, Davos i Klosters. Wybierz „Pokaż zasięg” i punkt wewnątrz granicy.',en:'This place is outside the Engadin, Davos and Klosters routing area. Choose “Show coverage” and a point inside the boundary.',de:'Dieser Ort liegt ausserhalb des Routennetzes Engadin–Davos–Klosters. Wähle „Abdeckung zeigen“ und einen Punkt innerhalb der Grenze.'}[language]||copy.outside};
}
