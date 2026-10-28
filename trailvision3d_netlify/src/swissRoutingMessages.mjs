import {ROUTE_COPY} from '../pilot-szwajcaria/route-copy.mjs';
import {swissUx} from './swissUx.mjs';
const hikingHelp={
 pl:{NO_TRAIL:'Brak żółtego szlaku w promieniu 250 m. Wskaż inne miejsce. Jeśli planujesz również szlaki górskie, zmień kategorię w „Opcjach trasy”.',NO_PATH:'Brak połączenia wyłącznie po żółtych szlakach. Zmień punkty lub sprawdź kategorię „Piesze i górskie” w „Opcjach trasy”.'},
 en:{NO_TRAIL:'No yellow trail within 250 m. Choose another place. If you also intend to use mountain trails, change the category in Route options.',NO_PATH:'No connection using yellow trails only. Change your points or review Hiking and mountain in Route options.'},
 de:{NO_TRAIL:'Kein gelber Wanderweg innerhalb von 250 m. Wähle einen anderen Ort. Wenn du auch Bergwanderwege nutzen möchtest, ändere die Kategorie unter Routenoptionen.',NO_PATH:'Keine Verbindung nur auf gelben Wanderwegen. Ändere die Punkte oder prüfe Wander- und Bergwanderwege unter Routenoptionen.'}
};
export function swissRoutingMessage(code,regionId='swiss-alps',category='mountain',language='pl'){
 const copy=ROUTE_COPY[language]||ROUTE_COPY.pl;
 if(code==='OUTSIDE')return swissUx(regionId,language).outside;
 if(category==='hiking'&&hikingHelp[language]?.[code])return hikingHelp[language][code];
 return copy[code]||copy.PLAN_FAILED;
}
