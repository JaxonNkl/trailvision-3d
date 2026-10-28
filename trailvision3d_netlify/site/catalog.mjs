import {TRIP_CATALOG,REGIONAL_TRIPS,getTripCatalog} from '../src/tripCatalog.mjs';
const entries=[
 ['karpacz-polana','wang-polana-karpacz','karkonosze','Z Wang na Polanę — trasa z Karpacza',
 'Propozycja z górnego Karpacza dla osób, które chcą zaplanować wyjście z powrotem do tego samego miejsca. Punktem zwrotnym jest Polana; w tym wariancie nie wchodzisz na Śnieżkę.',
 'Powrót tym samym korytarzem ułatwia porównanie drogi w obie strony. W planerze możesz dołożyć kolejny punkt, ale wtedy zmieni się długość wycieczki — sprawdź nowe podsumowanie przed zapisaniem.',
 'Start przy Świątyni Wang nie oznacza startu w centrum Karpacza. Dojazd lub dojście do górnej części miasta zaplanuj oddzielnie. Parking, bilety i godziny zwiedzania świątyni nie są częścią tej propozycji.'],
 ['karpacz-samotnia','wang-samotnia-strzecha-akademicka','karkonosze','Samotnia i Strzecha Akademicka — trasa z Wang',
 'Ta propozycja łączy dwa schroniska w jednym wyjściu: Samotnię i Strzechę Akademicką. Zaczyna się i kończy przy Wang, a po drodze ma punkt orientacyjny na Polanie.',
 'Warto obejrzeć przebieg w 3D, by porównać położenie schronisk i podejścia między kolejnymi punktami. Przerwy w schroniskach dolicz do czasu marszu; dostępność posiłków ani noclegów nie jest rezerwowana przez aplikację.',
 'Jeśli nocujesz w centrum Karpacza, uwzględnij dojście lub transport do Wang i powrót po zakończeniu wycieczki. Sprawdź komunikat KPN, szczególnie przy planowaniu w warunkach zimowych.'],
 ['karpacz-sniezka','sniezka-z-karpacza-przez-strzeche','karkonosze','Śnieżka z Karpacza — przez Strzechę i Samotnię',
 'Dłuższy wariant ze startem przy Wang, wejściem na Śnieżkę i powrotem przez Samotnię. Katalog wskazuje kolejność punktów, a planer łączy je po lokalnej sieci szlaków.',
 'To inny plan niż wejście na szczyt i zjazd kolejką: propozycja zawiera także pieszy powrót. Przed wyborem porównaj dystans całej pętli, podejścia, czas przerw i godzinę dotarcia, a nie tylko odległość do Śnieżki.',
 'Wang leży w górnej części Karpacza. Nie doliczamy automatycznie transportu z centrum. Warunki na szczycie mogą różnić się od pogody w mieście — sprawdź oddzielny odczyt Śnieżki i oficjalne komunikaty.'],
 ['szklarska-kamienczyk','wodospad-kamienczyka-ze-szklarskiej-poreby','karkonosze','Wodospad Kamieńczyka — trasa ze Szklarskiej Poręby',
 'Wyjście z centrum Szklarskiej Poręby do Wodospadu Kamieńczyka i powrót. To propozycja z jednym głównym celem, bez wchodzenia na Szrenicę.',
 'W mapie możesz najpierw obejrzeć dojazd do punktu startowego i przebieg dojścia. Zaplanowany ślad prowadzi do punktu wodospadu; nie stanowi biletu ani potwierdzenia możliwości wejścia do wąwozu.',
 'Zejście do wąwozu może podlegać osobnym opłatom, godzinom i ograniczeniom. Sprawdź informacje zarządcy przed wyjściem. Do czasu marszu dodaj zwiedzanie, kolejkę do wejścia i przerwy.'],
 ['szklarska-szklarki','wodospad-szklarki-chybotek','karkonosze','Wodospad Szklarki i Chybotek — trasa ze Szklarskiej',
 'Propozycja łączy Wodospad Szklarki i Chybotek, ze startem i zakończeniem w centrum Szklarskiej Poręby. Dwa różne cele pozwalają zaplanować wspólne wyjście zamiast osobnych przejazdów.',
 'Po otwarciu w planerze sprawdzisz kolejność punktów oraz połączenia między nimi. Jeśli chcesz odwiedzić tylko jeden obiekt, usuń drugi i przelicz plan — pokazany tutaj dystans dotyczy całego wariantu.',
 'Nie zakładaj, że wyjście do wodospadu jest bezstopniowe lub dostępne dla wózka na całej długości. Katalog nie potwierdza dostępności technicznej. Przed wizytą sprawdź komunikaty KPN i warunki na dojściu.'],
 ['szklarska-szrenica','szrenica-przez-kamienczyk-hale-szrenicka','karkonosze','Szrenica ze Szklarskiej — przez Kamieńczyk i Halę Szrenicką',
 'Wariant pieszy z centrum Szklarskiej Poręby, przez Kamieńczyk i Halę Szrenicką na Szrenicę, z powrotem do miasta. Nie zakłada wjazdu ani zjazdu wyciągiem.',
 'Podgląd 3D pomaga zobaczyć relację między miastem, halą i szczytem. Cały plan obejmuje powrót, dlatego porównuj jego pełny dystans i podejścia. Przerwa przy wodospadzie lub w schronisku zwiększy czas wyjścia.',
 'Jeżeli chcesz skorzystać z wyciągu, zmień punkty i zaplanuj właściwą metę. Godziny, bilety i przerwy w pracy kolei nie są uwzględniane automatycznie. Przed wejściem w partie szczytowe sprawdź pogodę dla Szrenicy.'],
 ['swieradow-sepia','sepia-gora-ze-swieradowa-zdroju','izery','Sępia Góra ze Świeradowa-Zdroju — trasa piesza',
 'Propozycja podejścia ze Świeradowa-Zdroju na Sępią Górę i powrotu do miasta. Jej celem jest Sępia Góra, nie Stóg Izerski ani górna stacja gondoli.',
 'Warto zacząć od porównania punktu startu z miejscem noclegu. Podgląd trasy pokazuje połączenie wybranych punktów; planer pozwala dodać własny przystanek i sprawdzić, jak wpływa to na długość wyjścia.',
 'Start opisany jako centrum jest punktem orientacyjnym w aplikacji. Dojście z konkretnego hotelu lub parkingu może wydłużyć trasę. O dostępności dróg i bieżących ograniczeniach dowiaduj się u właściwego zarządcy terenu.'],
 ['swieradow-stog','stog-izerski-ze-swieradowa-zdroju','izery','Stóg Izerski ze Świeradowa-Zdroju — pieszo',
 'Piesze podejście z centrum Świeradowa-Zdroju na Stóg Izerski i powrót do startu. Propozycja nie wykorzystuje gondoli: obie strony wycieczki są częścią planu.',
 'W podglądzie 3D porównasz położenie miasta i szczytu. Jeśli rozważasz powrót koleją, potraktuj go jako osobny wariant i zmień zakończenie planu. Sam fakt istnienia kolei nie oznacza, że będzie działała w wybranym terminie.',
 'Do czasu marszu dodaj odpoczynek na górze oraz dojście z miejsca noclegu. Dla Stogu Izerskiego aplikacja może pokazywać prognozę modelową zamiast pomiaru ze stacji — sprawdź podpis źródła i godzinę danych.'],
 ['swieradow-smrek','stog-izerski-smrek-trasa','izery','Stóg Izerski i Smrek — trasa ze Świeradowa-Zdroju',
 'Dłuższe wyjście ze Świeradowa-Zdroju przez Stóg Izerski na Smrek, z powrotem przez Stóg. Wariant prowadzi przez granicę polsko-czeską i kończy się ponownie w mieście.',
 'Dwa szczyty oznaczają dodatkową drogę względem wyjścia wyłącznie na Stóg Izerski. Sprawdź pełny przebieg i czas na powrót, zanim zapiszesz trasę. Przerwy i ewentualne zwiedzanie nie mieszczą się automatycznie w samym czasie marszu.',
 'Sprawdź ograniczenia także po czeskiej stronie oraz przygotuj wyposażenie do warunków w górach. Polski komunikat KPN nie obejmuje automatycznie wszystkich odcinków w Izerach i Czechach.'],
 ['regional-stog-szrenica','stog-izerski-szrenica-przez-orle','izery','Stóg Izerski – Szrenica — trasa przez Orle',
 'Przejście ze Stogu Izerskiego przez Orle i Halę Szrenicką na Szrenicę. Łączy Izery z Karkonoszami i kończy się w innym miejscu niż start.',
 'To wariant od szczytu do szczytu. Dystans na stronie nie zawiera dojścia na Stóg ani zejścia ze Szrenicy. Dolicz je do własnego planu, jeżeli nie zaczynasz i nie kończysz wycieczki dokładnie w pokazanych punktach.',
 'Zaplanuj transport powrotny lub podział wyjścia na etapy. Otwarcie schronisk, noclegi i godziny połączeń nie są rezerwowane ani sprawdzane automatycznie. Przed wyjściem porównaj pogodę dla obu pasm.'],
];
entries.push(
 ['tatry-kalatowki','kalatowki-z-kuznic','tatry','Kalatówki z Kuźnic — trasa piesza',
 'Krótsze wyjście z Kuźnic na Kalatówki i powrót do tego samego punktu. Celem propozycji jest hotel górski, bez dalszego wejścia na Kasprowy Wierch.',
 'Dystans obejmuje obie strony. W planerze sprawdzisz podejście i czas po uwzględnieniu tempa oraz przerw. Jeśli chcesz iść dalej, dodaj cel i porównaj nowe podsumowanie.',
 'Kuźnice są punktem startowym, a nie centrum Zakopanego. Dojazd, parking i dojście z noclegu organizujesz osobno. Sprawdź aktualne zasady TPN.'],
 ['tatry-morskie-oko','morskie-oko-z-palenicy-bialczanskiej','tatry','Morskie Oko z Palenicy Białczańskiej — pieszo',
 'Piesze wyjście z Palenicy Białczańskiej do Morskiego Oka i powrót. Wariant kończy dojście przy jeziorze; nie zakłada automatycznie obejścia całego brzegu ani wejścia na Rysy.',
 'Porównaj dystans całego powrotu i dolicz przerwę przy jeziorze. Ślad na stronie jest schematem; rzeczywisty przebieg oraz przybliżony profil otworzysz w planerze 3D.',
 'Przed podróżą sprawdź zasady wjazdu na parking, rezerwację i bilety TPN. Czas dojazdu i kolejki nie są częścią marszu. Zimą szczególnie sprawdź komunikaty o warunkach i ograniczeniach.'],
 ['tatry-ornak','dolina-koscieliska-hala-ornak','tatry','Dolina Kościeliska i Hala Ornak — trasa z Kir',
 'Wyjście z Kir przez Dolinę Kościeliską do schroniska na Hali Ornak, z powrotem do Kir. Ta propozycja nie prowadzi na szczyt Ornak.',
 'Plan obejmuje przejście doliną do schroniska i powrót. Zwiedzanie jaskiń i bocznych dolin nie jest doliczone. Dodanie takich punktów zmieni długość i czas wycieczki.',
 'Punkt startowy w Kirach jest orientacyjny. Uwzględnij dojście z wybranego parkingu i aktualne opłaty TPN. Dostępność schroniska ani posiłków nie jest rezerwowana przez aplikację.'],
 ['bieszczady-tarnica','tarnica-z-wolosatego','bieszczady','Tarnica z Wołosatego — trasa piesza z powrotem',
 'Podejście z Wołosatego na Tarnicę i powrót do miejsca startu. Propozycja ma jeden główny cel i nie zawiera automatycznie pętli przez Halicz.',
 'Sprawdź podejścia, profil oraz godzinę powrotu. Krótszy dystans nie oznacza braku wysiłku: wyjście prowadzi z doliny w odkryte partie gór. Tempo marszu i odpoczynek zmieniają łączny czas.',
 'Zaplanuj dojście z parkingu i sprawdź zasady wejścia do BdPN. Wiatr, oblodzenie i widoczność na szczycie mogą różnić się od warunków w miejscowości. Dostępność sprawdzaj w komunikacie parku.'],
 ['bieszczady-chatka','chatka-puchatka-z-brzegow-gornych','bieszczady','Chatka Puchatka z Brzegów Górnych — Połonina Wetlińska',
 'Wyjście z Brzegów Górnych do Chatki Puchatka i powrót. To podejście na Połoninę Wetlińską, bez przejścia całego grzbietu w stronę Smereka.',
 'Plan obejmuje wyraźne podejście z doliny. Obejrzyj teren w 3D i porównaj profil, zanim potraktujesz wycieczkę jako krótką tylko na podstawie kilometrów. Odpoczynek na górze dolicz oddzielnie.',
 'Sprawdź działanie parkingów, bilety oraz bieżące zasady BdPN. Chatka Puchatka jest celem orientacyjnym; aplikacja nie potwierdza dostępności usług, schronienia ani noclegu.'],
 ['bieszczady-bukowe','bukowe-berdo-z-mucznego','bieszczady','Bukowe Berdo z Mucznego — wyjście na grzbiet',
 'Podejście z Mucznego na Bukowe Berdo i powrót. Ten wariant nie obejmuje wejścia na Tarnicę ani przejścia do Wołosatego.',
 'Cel znajduje się na grzbiecie, dlatego powrót jest częścią pełnego dystansu. W planerze możesz przedłużyć trasę, ale wtedy sprawdź nowe podejścia, godzinę zakończenia i zapas światła.',
 'Muczne jest miejscem startowym. Dojazd, parking i dojście od noclegu pozostają poza tym wariantem. Sprawdź komunikaty BdPN oraz właściwych zarządców dojść.']
);
entries.push(
 ['rudawy-skalnik','skalnik-z-janowic-wielkich','rudawy-janowickie','Skalnik z Janowic Wielkich — trasa piesza',
 'Podejście z Janowic Wielkich na Skalnik i powrót do startu.',
 'Cały wariant obejmuje powrót. Sprawdź profil i dolicz przerwy w planerze.',
 'Dojście z noclegu i transport zaplanuj osobno. Dostępność szlaków nie jest potwierdzona automatycznie.'],
 ['rudawy-sokolik','sokolik-krzyzna-gora-z-janowic','rudawy-janowickie','Sokolik i Krzyżna Góra — z Janowic Wielkich',
 'Dwa skaliste szczyty w jednym wyjściu z Janowic Wielkich.',
 'Wariant obejmuje oba szczyty i powrót do startu. Obejrzyj podejścia w 3D.',
 'Na punktach widokowych występują schody i skały. Dostosuj plan do warunków.']
);
entries.push(
 ['sowie-sokolec-wielka-sowa','wielka-sowa-z-sokolca','gory-sowie','Wielka Sowa z Sokolca — trasa piesza',
 'Wyjście z Sokolca na Wielką Sowę i powrót do tego samego miejsca.',
 'Wariant obejmuje podejście i zejście. Sprawdź profil oraz szacowany czas z przerwami.',
 'Dojazd i dojście do startu zaplanuj oddzielnie. Dostępność wieży nie jest potwierdzana automatycznie.'],
 ['sowie-jugowska-wielka-sowa','wielka-sowa-z-przeleczy-jugowskiej','gory-sowie','Wielka Sowa z Przełęczy Jugowskiej — pieszo',
 'Przejście z Przełęczy Jugowskiej na Wielką Sowę z powrotem do startu.',
 'Obejrzyj grzbiet w 3D i porównaj podejścia. Przerwy dolicz do czasu marszu.',
 'Parking i warunki na dojściu sprawdź osobno. Plan nie rezerwuje miejsca ani usług.'],
 ['sowie-jugowska-kalenica','kalenica-z-przeleczy-jugowskiej','gory-sowie','Kalenica z Przełęczy Jugowskiej — trasa piesza',
 'Wyjście na Kalenicę i powrót na Przełęcz Jugowską.',
 'To osobny wariant od wejścia na Wielką Sowę. Cały pokazany dystans obejmuje powrót.',
 'Nie zakładaj dostępności wieży widokowej. Sprawdź lokalne ograniczenia i warunki przed wyjściem.']
);
entries.push(...[["stolowe-karlow-szczeliniec", "szczeliniec-wielki-z-karlowa", "gory-stolowe", "Szczeliniec Wielki z Karłowa — trasa piesza", "Podejście z Karłowa na Szczeliniec Wielki i powrót.", "Wariant nie obejmuje automatycznie całego płatnego labiryntu skalnego. Sprawdź bilety, godziny i komunikat PNGS.", "Zaplanuj dojazd osobno. Psy nie są wpuszczane na trasy labiryntów Szczelińca i Błędnych Skał; sprawdź pełne zasady PNGS."], ["stolowe-pasterka-szczeliniec", "szczeliniec-wielki-z-pasterki", "gory-stolowe", "Szczeliniec Wielki z Pasterki — trasa piesza", "Wyjście z Pasterki na Szczeliniec Wielki i powrót.", "Wariant nie obejmuje automatycznie całego płatnego labiryntu skalnego. Sprawdź bilety, godziny i komunikat PNGS.", "Zaplanuj dojazd osobno. Psy nie są wpuszczane na trasy labiryntów Szczelińca i Błędnych Skał; sprawdź pełne zasady PNGS."], ["stolowe-karlow-pasterka", "pasterka-z-karlowa", "gory-stolowe", "Pasterka z Karłowa — trasa piesza", "Przejście z Karłowa do Pasterki z powrotem do startu.", "Wariant nie obejmuje automatycznie całego płatnego labiryntu skalnego. Sprawdź bilety, godziny i komunikat PNGS.", "Zaplanuj dojazd osobno. Psy nie są wpuszczane na trasy labiryntów Szczelińca i Błędnych Skał; sprawdź pełne zasady PNGS."], ["snieznik-miedzygorze", "snieznik-z-miedzygorza", "masyw-snieznika", "Śnieżnik z Międzygórza — trasa piesza", "Podejście z Międzygórza na Śnieżnik i pieszy powrót.", "Plan łączy wybrane punkty po sieci OSM i obejmuje pieszy powrót. Sprawdź profil oraz czas z przerwami.", "Zaplanuj dojazd i dojście do startu osobno. Dostępność szlaków, wież i usług pozostaje niepotwierdzona."], ["snieznik-czarna-gora", "czarna-gora-z-przeleczy-puchaczowka", "masyw-snieznika", "Czarna Góra z Przełęczy Puchaczówka — trasa piesza", "Wyjście z Przełęczy Puchaczówka na Czarną Górę i powrót.", "Plan łączy wybrane punkty po sieci OSM i obejmuje pieszy powrót. Sprawdź profil oraz czas z przerwami.", "Zaplanuj dojazd i dojście do startu osobno. Dostępność szlaków, wież i usług pozostaje niepotwierdzona."], ["snieznik-czarna-snieznik", "snieznik-przez-czarna-gore", "masyw-snieznika", "Śnieżnik przez Czarną Górę — trasa piesza", "Dłuższy wariant przez Czarną Górę na Śnieżnik, z powrotem na przełęcz.", "Plan łączy wybrane punkty po sieci OSM i obejmuje pieszy powrót. Sprawdź profil oraz czas z przerwami.", "Zaplanuj dojazd i dojście do startu osobno. Dostępność szlaków, wież i usług pozostaje niepotwierdzona."]]);
const berneseIds=new Set(['swiss-grindelwald-first-loop','swiss-lauterbrunnen-wengen-loop','swiss-lauterbrunnen-muerren-loop','swiss-first-faulhorn-loop','swiss-kandersteg-oeschinen-loop','swiss-grindelwald-maennlichen-loop']);
const berneseTrips=getTripCatalog('swiss-alps').local.filter(trip=>berneseIds.has(trip.id));
const trips=[...berneseTrips,...getTripCatalog('swiss-engadin').local,...TRIP_CATALOG,...getTripCatalog('gory-stolowe').local,...getTripCatalog('masyw-snieznika').local,...REGIONAL_TRIPS,...getTripCatalog('gory-sowie').local,...getTripCatalog('rudawy-janowickie').local,...getTripCatalog('tatry').local,...getTripCatalog('bieszczady').local];
entries.push(...getTripCatalog('swiss-engadin').local.map(trip=>[trip.id,trip.id,'swiss-engadin',trip.title,trip.description,'Punkty łączy lokalny graf swissTLM3D. Kategorie piesze i górskie nie są oceną SAC.','Dostępność szlaków i zasady psów są niepotwierdzone. Dojazd i przerwy zaplanuj osobno.']));
const berneseIntros={
 'swiss-grindelwald-first-loop':'Piesze podejście z Grindelwaldu na First i powrót do startu. Wariant nie zakłada przejazdu gondolą.',
 'swiss-lauterbrunnen-wengen-loop':'Z Lauterbrunnen do Wengen i z powrotem. Porównaj podejście i zejście na profilu trasy.',
 'swiss-lauterbrunnen-muerren-loop':'Piesze wyjście z Lauterbrunnen do Mürren i powrót. Plan obejmuje również czerwone szlaki górskie.',
 'swiss-first-faulhorn-loop':'Start i koniec na First. Podejście na Faulhorn i pieszy powrót; dojście lub dojazd na First zaplanuj osobno.',
 'swiss-kandersteg-oeschinen-loop':'Piesze podejście do górnej stacji Oeschinen i powrót. Ten wariant nie obejmuje dojścia nad jezioro Oeschinensee.',
 'swiss-wengen-maennlichen-loop':'Z Wengen w stronę Männlichen i z powrotem. Sprawdź przewyższenia oraz cały czas z przerwami.',
 'swiss-grindelwald-scheidegg-loop':'Z doliny Grindelwaldu na Kleine Scheidegg i powrót. Dłuższe wyjście po szlakach pieszych i górskich.',
 'swiss-grindelwald-maennlichen-loop':'Podejście z Grindelwaldu do Männlichen i pieszy powrót. Cały dystans obejmuje drogę w obie strony.'
};
entries.push(...berneseTrips.map(trip=>[trip.id,trip.id,'swiss-alps',trip.title,berneseIntros[trip.id],'Punkty łączy lokalny graf swissTLM3D. Kategorie piesze i górskie nie są oceną SAC.','Dostępność szlaków i zasady psów są niepotwierdzone. Dojazd i przerwy zaplanuj osobno.']));
export const PUBLIC_TRIPS=entries.map(([id,slug,region,title,intro,planning,logistics])=>({...trips.find(t=>t.id===id),id,slug,region,title,intro,planning,logistics,...(region==='swiss-alps'?{description:intro}:{})}));
export const REGIONS=[{mapRegion:'karkonosze-izery',locative:'Karkonoszach',id:'karkonosze',name:'Karkonosze',lead:'Z Karpacza i Szklarskiej Poręby do schronisk, wodospadów i na grzbiet. Wybierz konkretną propozycję, sprawdź jej przebieg i dopasuj punkty w planerze.',body:'Karkonoskie propozycje różnią się punktem startowym i zakresem wyjścia. Trasa do Samotni nie jest tym samym planem co pętla na Śnieżkę, a wyjście pod Kamieńczyk nie obejmuje automatycznie wejścia na Szrenicę. Na każdej stronie podajemy start, zakończenie i punkty wariantu, żeby łatwiej było je porównać. Sprawdź też dojście z miejsca noclegu — nie każde wyjście zaczyna się w centrum miasta.'},{mapRegion:'karkonosze-izery',locative:'Górach Izerskich',id:'izery',name:'Góry Izerskie',lead:'Świeradów-Zdrój, Stóg Izerski, Smrek i przejście w stronę Szrenicy. Poznaj propozycje z powrotem do startu oraz dłuższy wariant A → B.',body:'W Izerach możesz wybrać wyjście na jeden szczyt, połączyć Stóg Izerski ze Smrekiem lub zaplanować przejście do Karkonoszy. Wariant pieszy na Stóg nie zakłada korzystania z gondoli. Przy trasie A → B sprawdź szczególnie dokładnie dojście do startu, zejście z mety i transport powrotny. Komunikaty jednego zarządcy nie potwierdzają dostępności całego regionu ani czeskiej części trasy.'}];

REGIONS.push(
 {id:'tatry',mapRegion:'tatry',name:'Tatry',locative:'Tatrach',lead:'Kuźnice, Palenica Białczańska i Dolina Kościeliska. Wybierz propozycję, sprawdź jej profil i otwórz właściwy region planera 3D.',body:'Tatrzańskie wyjścia różnią się długością i wysiłkiem. Krótki wariant na Kalatówki nie jest tym samym planem co podejście na Kasprowy Wierch. Palenica Białczańska i Kiry wymagają osobnego zaplanowania dojazdu. Planer obejmuje także słowacką część Tatr; ten katalog opisuje wybrane wyjścia po polskiej stronie. Sprawdź ograniczenia sezonowe, nocne oraz trudność techniczną odcinków w komunikatach TPN i TANAP.'},
 {id:'bieszczady',mapRegion:'bieszczady',name:'Bieszczady',locative:'Bieszczadach',lead:'Wołosate, Brzegi Górne i Muczne. Poznaj propozycje na Tarnicę, Połoninę Wetlińską i Bukowe Berdo, z wejściem do planera 3D.',body:'Wycieczki na połoniny i szczyty wymagają uwzględnienia podejść z dolin oraz ekspozycji na wiatr. Sam dystans nie mówi, ile wysiłku wymaga wejście na Tarnicę lub do Chatki Puchatka. Propozycje katalogu zawierają powrót do punktu startu. Warianty A → B znajdziesz w planerze; zaplanuj dla nich transport i zapas światła. Sprawdź zasady wejścia, godziny udostępnienia i bieżące komunikaty BdPN.'}
);

REGIONS.push({id:'swiss-alps',mapRegion:'swiss-alps',name:'Alpy Szwajcarskie',locative:'Alpach Szwajcarskich',lead:'Berneński Oberland: zaplanuj przejście po szlakach Jungfrau, Kanderstegu, Adelboden i Meiringen, zobacz teren 3D i zapisz własną trasę.',body:'Routing obejmuje Berneński Oberland: doliny Grindelwaldu i Lauterbrunnen oraz okolice Kanderstegu, Adelboden i Meiringen. To regionalny etap rozszerzenia, nie cała Szwajcaria. Dostępność szlaków, ograniczenia, trudność SAC i zasady psów pozostają niepotwierdzone.'});

REGIONS.push({id:'rudawy-janowickie',mapRegion:'rudawy-janowickie',name:'Rudawy Janowickie',locative:'Rudawach Janowickich',lead:'Skalnik, Sokolik i Krzyżna Góra. Zaplanuj wyjście z Janowic Wielkich i obejrzyj je w 3D.',body:'Wybierz gotową propozycję lub własny start i cel. Sprawdź cały dystans, podejścia i czas z przerwami. Mapa obejmuje Rudawy i ich najbliższe otoczenie; nie łączy tras z sąsiednim regionem Karkonoszy.'});

REGIONS.push({id:'gory-sowie',mapRegion:'gory-sowie',name:'Góry Sowie',locative:'Górach Sowich',lead:'Wielka Sowa, Kalenica i Przełęcz Jugowska. Wybierz wycieczkę i obejrzyj grzbiet w 3D.',body:'Zacznij w Sokolcu lub na Przełęczy Jugowskiej. Porównaj wyjścia na Wielką Sowę i Kalenicę, sprawdź profil, pogodę i czas z przerwami. Graf tego pasma jest oddzielny od pozostałych regionów Sudetów.'});

REGIONS.push(...[{"id": "gory-stolowe", "mapRegion": "gory-stolowe", "name": "Góry Stołowe", "locative": "Górach Stołowych", "lead": "Szczeliniec Wielki, Karłów i Pasterka. Zaplanuj wycieczkę wśród skalnych formacji i obejrzyj teren w 3D.", "body": "Wybierz start w Karłowie lub Pasterce. Katalog łączy wybrane punkty, bez gwarancji przejścia całego labiryntu. Sprawdź bilety i zasady PNGS. Zamknięcia nie są aktualizowane automatycznie; ostrzeżenia IMGW dotyczą tylko polskiego powiatu kłodzkiego."}, {"id": "masyw-snieznika", "mapRegion": "masyw-snieznika", "name": "Masyw Śnieżnika", "locative": "Masywie Śnieżnika", "lead": "Śnieżnik, Czarna Góra i Międzygórze. Porównaj krótsze wyjście i dłuższą trasę grzbietem w planerze 3D.", "body": "Zacznij w Międzygórzu lub na Przełęczy Puchaczówka. Sprawdź podejścia, prognozę i cały czas powrotu. Region ma własny graf obejmujący okolice granicy polsko-czeskiej. Zamknięcia pozostają niepotwierdzone; ostrzeżenia IMGW dotyczą tylko polskiego powiatu kłodzkiego."}]);

REGIONS.push({id:'swiss-engadin',mapRegion:'swiss-engadin',name:'Engadyna · St. Moritz',locative:'Engadynie',lead:'Od Klosters i Davos po St. Moritz, Pontresinę i jeziora Engadyny. Zaplanuj przejście po połączonej sieci szlaków i zobacz je w 3D.',body:'Planowanie obejmuje Engadynę, Davos i Klosters w granicach pokazanych w planerze. Szlaki alpejskie i odcinki przecinające maskę lodowców są wyłączone. Dostępność, kierunkowe ograniczenia piesze, stopnie SAC i zasady psów pozostają niepotwierdzone.'});
