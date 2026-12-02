import {publicMountains,groupMountains} from '../src/mountainGroups.mjs';
import {regionCardImage} from './regionCards.mjs';
// Public-site copy stays out of the map's JavaScript bundle.
export const JOURNEY_MESSAGES={
 'Dystans dotyczy całego pokazanego wariantu. Czas jest szacowany dla tempa standardowego, bez przerw. Dopasuj tempo i sprawdź profil w planerze.':['Distance covers the complete route shown. Time is estimated at standard pace, without breaks. Adjust your pace and check the profile in the planner.','Die Strecke bezieht sich auf die gesamte dargestellte Tour. Die Zeit ist für Standardtempo ohne Pausen geschätzt. Passe dein Tempo an und prüfe das Höhenprofil im Planer.'],

 'Marsz · ok.':['Walk · approx.','Gehzeit · ca.'],
 'Tempo standardowe · bez przerw':['Standard pace · no breaks','Standardtempo · ohne Pausen'],
 'Czas jest szacowany dla tempa standardowego, bez przerw. Dopasuj tempo i sprawdź profil w planerze.':['Time is estimated at standard pace, without breaks. Adjust your pace and check the profile in the planner.','Die Zeit ist für Standardtempo ohne Pausen geschätzt. Passe dein Tempo an und prüfe das Höhenprofil im Planer.'],

 'Alpy Berneńskie — Oberland, trasy i mapa 3D | TRAILVISION':['Bernese Alps — Oberland, hikes and 3D map | TRAILVISION','Berner Alpen — Oberland, Touren und 3D-Karte | TRAILVISION'],
 'SZWAJCARIA / OBERLAND BERNEŃSKI':['SWITZERLAND / BERNESE OBERLAND','SCHWEIZ / BERNER OBERLAND'],
 'Grindelwald, Lauterbrunnen, Kandersteg, Adelboden i Meiringen. Wybierz wycieczkę lub zaplanuj własną trasę w Alpach Berneńskich.':['Grindelwald, Lauterbrunnen, Kandersteg, Adelboden and Meiringen. Choose a hike or plan your own route in the Bernese Alps.','Grindelwald, Lauterbrunnen, Kandersteg, Adelboden und Meiringen. Wähle eine Wanderung oder plane deine eigene Tour in den Berner Alpen.'],

 'Góry':['Mountains','Berge'],
 'Mapa':['Map','Karte'],
 'Wybierz góry na wycieczkę.':['Choose mountains for your hike.','Wähle die Berge für deine Tour.'],
 'Porównaj wycieczki i otwórz szczegóły wybranej trasy.':['Compare hikes and open the details of your chosen route.','Vergleiche Touren und öffne die Details deiner gewählten Route.'],
 'Sudety':['Sudetes','Sudeten'],
 'Karpaty':['Carpathians','Karpaten'],
 'Alpy':['Alps','Alpen'],
 'Wszystkie góry':['All mountains','Alle Berge'],
 'Pasma':['Mountains','Gebirge'],
 'Wszystkie pasma':['All mountains','Alle Gebirge'],
 'Filtruj propozycje według pasma':['Filter route ideas by mountain range','Tourideen nach Gebirge filtern'],
 'Pokaż więcej tras':['Show more routes','Mehr Touren anzeigen'],
 'Pokaż mniej tras':['Show fewer routes','Weniger Touren anzeigen'],
 'propozycji':['route ideas','Tourideen'],
 'Dystans':['Distance','Strecke'],
 'Czas i podejścia':['Time and ascent','Dauer und Aufstieg'],
 'Sprawdź w planerze':['Check in the planner','Im Tourenplaner prüfen'],
 'Zobacz trasę':['View route','Tour ansehen'],
 'Wybierz pasmo. Porównaj propozycje i otwórz szczegóły wybranej trasy.':['Choose a mountain range. Compare route ideas and open the details of your chosen route.','Wähle ein Gebirge. Vergleiche Tourideen und öffne die Details deiner ausgewählten Tour.'],
 'Zaplanuj własną trasę w Alpach.':['Plan your own route in the Alps.','Plane deine eigene Tour in den Alpen.'],
 'Gotowe propozycje w tym katalogu obejmują polskie pasma. W Berneńskim Oberlandzie możesz wybrać własne punkty w planerze 3D.':['The ready-made ideas in this catalogue cover Polish mountain ranges. In the Bernese Oberland you can select your own points in the 3D planner.','Die fertigen Tourideen in diesem Katalog beziehen sich auf polnische Gebirge. Im Berner Oberland kannst du im 3D-Tourenplaner eigene Wegpunkte wählen.'],
 'Dystans dotyczy całego pokazanego wariantu. Czas, podejścia i profil sprawdzisz po wyznaczeniu trasy w planerze.':['The distance covers the complete route shown. Check time, ascent and elevation profile after calculating the route in the planner.','Die Strecke bezieht sich auf die gesamte dargestellte Tour. Dauer, Aufstieg und Höhenprofil findest du nach der Routenberechnung im Tourenplaner.'],
 'Schroniska, wodospady i górskie grzbiety.':['Mountain huts, waterfalls and ridges.','Berghütten, Wasserfälle und Bergkämme.'],
 'Świeradów-Zdrój, Stóg Izerski i Hala Izerska.':['Świeradów-Zdrój, Stóg Izerski and Hala Izerska.','Świeradów-Zdrój, Stóg Izerski und Hala Izerska.'],
 'Doliny, jeziora i wysokogórskie szlaki.':['Valleys, lakes and high-mountain trails.','Täler, Seen und Hochgebirgswege.'],
 'Połoniny, Tarnica i Bukowe Berdo.':['Mountain meadows, Tarnica and Bukowe Berdo.','Bergwiesen, Tarnica und Bukowe Berdo.'],
 'Jungfrau, Kandersteg, Adelboden i Meiringen.':['Jungfrau, Kandersteg, Adelboden and Meiringen.','Jungfrau, Kandersteg, Adelboden und Meiringen.'],
 'Jak to działa':['How it works','So funktioniert es'],
 'Poradnik':['Guide','Anleitung'],
 'Odkrywaj TRAILVISION':['Explore TRAILVISION','TRAILVISION entdecken'],
 'Od grzbietu do własnej drogi.':['From the ridge to your own path.','Vom Bergkamm zu deinem eigenen Weg.'],
 'Przewiń. Znajdź swój kierunek.':['Scroll. Find your direction.','Scrollen. Deinen Weg finden.'],
 'Wybierz góry':['Choose your mountains','Wähle dein Gebirge'],
 'Znajdź trasę':['Find a route','Finde eine Tour'],
 'Zobacz w 3D':['See it in 3D','In 3D ansehen'],
 '01 / WYBIERZ KIERUNEK':['01 / CHOOSE YOUR DIRECTION','01 / WÄHLE DEINEN WEG'],
 '02 / ZNAJDŹ SWÓJ SZLAK':['02 / FIND YOUR TRAIL','02 / FINDE DEINEN WANDERWEG'],
 '03 / RUSZAJ Z PLANEM':['03 / SET OFF WITH A PLAN','03 / MIT EINEM PLAN LOSGEHEN'],
 'Góry są bliżej, niż myślisz.':['The mountains are closer than you think.','Die Berge sind näher, als du denkst.'],
 'Najpierw wybierz miejsce. Resztę odkryjesz po drodze.':['Choose a place first. Discover the rest along the way.','Wähle zuerst einen Ort. Den Rest entdeckst du unterwegs.'],
 'Twój następny krok.':['Your next step.','Dein nächster Schritt.'],
 'Wybierz pomysł na wycieczkę albo ułóż własną drogę od początku.':['Choose an idea for a hike or plan your own route from scratch.','Wähle eine Touridee oder plane deinen eigenen Weg von Anfang an.'],
 'Poznaj trasę, zanim wyruszysz.':['Know your route before you go.','Lerne deine Tour kennen, bevor du losgehst.'],
 'Poznaj trasę,':['Know your route','Lerne deine Tour kennen,'],
 'zanim wyruszysz.':['before you go.','bevor du losgehst.'],
 'Tak. Obecna publiczna beta jest bezpłatna i nie wymaga zakładania konta.':['Yes. The current public beta is free and does not require an account.','Ja. Die aktuelle öffentliche Beta ist kostenlos und erfordert kein Konto.'],
 'Tak. Otwórz mapę w przeglądarce telefonu. Możesz też zainstalować aplikację ze strony.':['Yes. Open the map in your phone’s browser. You can also install the app from the website.','Ja. Öffne die Karte im Browser deines Smartphones. Du kannst die App auch über die Website installieren.'],
 'W pamięci przeglądarki na tym urządzeniu. Przed jej wyczyszczeniem pobierz kopię biblioteki.':['In this device’s browser storage. Download a library backup before clearing it.','Im Browserspeicher auf diesem Gerät. Lade eine Sicherung deiner Sammlung herunter, bevor du ihn löschst.'],
 'Nie. Przed wyjściem sprawdź aktualną pogodę i komunikaty zarządców szlaków.':['No. Check the latest weather and notices from trail authorities before setting off.','Nein. Prüfe vor dem Aufbruch das aktuelle Wetter und die Mitteilungen der zuständigen Stellen.'],
 'Zaplanuj start, cel i przystanki. Obejrzyj teren w 3D, a gotową trasę zachowaj na później.':['Plan your start, destination and stops. Explore the terrain in 3D and save your route for later.','Plane Start, Ziel und Zwischenstopps. Entdecke das Gelände in 3D und speichere deine Tour für später.'],
 'Zaplanuj trasę':['Plan your route','Route planen'],
 'Masz plik GPX?':['Have a GPX file?','Du hast eine GPX-Datei?'],
 'Zdjęcia pasm i licencje':['Mountain photographs and licences','Gebirgsfotos und Lizenzen'],
 'Krajobraz prowadzi dalej. Ty wybierasz drogę.':['The landscape leads you on. You choose the path.','Die Landschaft führt dich weiter. Du wählst den Weg.'],
 'Wybierz pasmo lub przejdź od razu do planera.':['Choose a mountain range or go straight to the planner.','Wähle ein Gebirge oder gehe direkt zum Tourenplaner.'],
 'Odkryj góry. Zaplanuj swój szlak i zobacz go w 3D.':['Discover the mountains. Plan your trail and explore it in 3D.','Entdecke die Berge. Plane deinen Weg und sieh ihn dir in 3D an.'],
 'PORADNIK / TRZY PROSTE KROKI':['GUIDE / THREE SIMPLE STEPS','ANLEITUNG / DREI EINFACHE SCHRITTE'],
 'Od pomysłu do gotowej trasy.':['From an idea to a planned route.','Von der Idee zur fertigen Tour.'],
 'Zacznij tutaj. Szczegóły poznasz wtedy, gdy będą potrzebne.':['Start here. Explore the details when you need them.','Starte hier. Entdecke die Details, wenn du sie brauchst.'],
 'Wybierz pasmo i punkty.':['Choose your mountains and points.','Wähle Gebirge und Wegpunkte.'],
 'Otwórz mapę i wybierz pasmo. Wpisz start i cel albo wskaż je na mapie. Przystankami dopasujesz przebieg.':['Open the map and choose a mountain range. Enter your start and destination or select them on the map. Add stops to adjust the route.','Öffne die Karte und wähle ein Gebirge. Gib Start und Ziel ein oder wähle sie auf der Karte. Passe den Verlauf mit Zwischenstopps an.'],
 'Sprawdź przebieg w 3D.':['Preview the route in 3D.','Sieh dir die Tour in 3D an.'],
 'Porównaj dystans, szacowany czas i profil wysokości. Uruchom podgląd 3D, żeby lepiej poznać teren.':['Review the distance, estimated time and elevation profile. Play the 3D preview to get to know the terrain.','Prüfe Strecke, geschätzte Dauer und Höhenprofil. Starte die 3D-Vorschau, um das Gelände besser kennenzulernen.'],
 'Zapisz plan lub pobierz GPX.':['Save your plan or download GPX.','Speichere die Tour oder lade GPX herunter.'],
 'Zachowaj plan w „Moich trasach” na tym urządzeniu lub pobierz GPX. Przed wyjściem sprawdź pogodę i komunikaty o szlakach.':['Keep your plan in “My routes” on this device or download GPX. Check the weather and trail notices before setting off.','Speichere den Plan unter „Meine Touren“ auf diesem Gerät oder lade GPX herunter. Prüfe vor dem Aufbruch Wetter und Wegmitteilungen.'],
 'Profil wysokości i szacowany czas marszu':['Elevation profile and estimated walking time','Höhenprofil und geschätzte Gehzeit'],
 'Pogoda i ostrzeżenia IMGW dla pasma':['Weather and IMGW warnings for the range','Wetter und IMGW-Warnungen für das Gebirge'],
 'Komunikaty i zamknięcia szlaków w parkach':['Trail notices and closures in national parks','Wegmitteilungen und Sperrungen in Nationalparks'],
 'Podgląd przejścia w 3D i eksport GPX':['3D walkthrough and GPX export','3D-Vorschau der Tour und GPX-Export'],
 'Czas marszu':['Walking time','Gehzeit'],
 'Dowolny':['Any','Beliebig'],
 'Do 2 h':['Up to 2 h','Bis 2 h'],
 'Od 2 do 4 h':['2 to 4 h','2 bis 4 h'],
 'Ponad 4 h':['Over 4 h','Über 4 h'],
 'Wysiłek':['Effort','Anstrengung'],
 'Lekki':['Light','Leicht'],
 'Umiarkowany':['Moderate','Mittel'],
 'Duży':['Hard','Hoch'],
 'Kolejność':['Order','Reihenfolge'],
 'Polecane':['Recommended','Empfohlen'],
 'Najkrótszy marsz':['Shortest walk','Kürzeste Gehzeit'],
 'Najmniej podejść':['Least ascent','Wenigster Aufstieg'],
 'Najdłuższy marsz':['Longest walk','Längste Gehzeit'],
 'Wysiłek: lekki':['Effort: light','Anstrengung: leicht'],
 'Wysiłek: umiarkowany':['Effort: moderate','Anstrengung: mittel'],
 'Wysiłek: duży':['Effort: hard','Anstrengung: hoch'],
 'Brak propozycji dla tych ustawień.':['No ideas match these settings.','Keine Vorschläge für diese Auswahl.'],
 'Zmień filtry albo zaplanuj własną trasę w planerze.':['Change the filters or plan your own route in the planner.','Ändere die Filter oder plane deine eigene Tour im Planer.'],
 'Wyczyść filtry':['Clear filters','Filter zurücksetzen'],
 'Otwórz planer 3D →':['Open the 3D planner →','3D-Planer öffnen →'],
 'Szybki wybór:':['Quick pick:','Schnellwahl:'],
 'do 2 h':['up to 2 h','bis 2 h'],
 'pół dnia':['half a day','halber Tag'],
 'cały dzień':['full day','ganzer Tag'],
 'Pełna instrukcja obsługi mapy':['Full map guide','Vollständige Kartenanleitung'],
};

export function routeDiscovery({regions,trips,cards,all=false}){
 return `<div class="route-discovery" data-route-discovery${all?'="all"':''}><div class="route-filters" role="group" aria-label="Filtruj propozycje według pasma" hidden><button type="button" data-region="all" aria-pressed="true" aria-controls="route-results">Wszystkie góry</button>${regions.map(r=>`<button type="button" data-region="${r.id}" aria-pressed="false" aria-controls="route-results">${r.name}</button>`).join('')}</div><div class="route-refine" hidden><label>Czas marszu<select data-filter="time" aria-controls="route-results"><option value="">Dowolny</option><option value="krotko">Do 2 h</option><option value="pol-dnia">Od 2 do 4 h</option><option value="caly-dzien">Ponad 4 h</option></select></label><label>Wysiłek<select data-filter="effort" aria-controls="route-results"><option value="">Dowolny</option><option value="1">Lekki</option><option value="2">Umiarkowany</option><option value="3">Duży</option></select></label><label>Kolejność<select data-filter="sort" aria-controls="route-results"><option value="">Polecane</option><option value="minutes">Najkrótszy marsz</option><option value="up">Najmniej podejść</option><option value="-minutes">Najdłuższy marsz</option></select></label></div><p class="route-results-count" role="status" aria-live="polite" aria-atomic="true" hidden><span data-shown>${trips.length}</span> / <span data-total>${trips.length}</span> <span>propozycji</span></p><div id="route-results">${cards(trips,{discovery:true})}</div><div class="route-empty" hidden><h3>Brak propozycji dla tych ustawień.</h3><p>Zmień filtry albo zaplanuj własną trasę w planerze.</p><div class="hero-actions"><button class="button" type="button" data-reset>Wyczyść filtry</button><a class="button primary" href="/mapa/">Otwórz planer 3D →</a></div></div><button class="button route-show-more" type="button" aria-controls="route-results" aria-expanded="false" hidden><span data-more-label>Pokaż więcej tras</span><span data-less-label hidden>Pokaż mniej tras</span> <span aria-hidden="true">↕</span></button><p class="fineprint route-data-note">Dystans dotyczy całego pokazanego wariantu. Czas jest szacowany dla tempa standardowego, bez przerw. Dopasuj tempo i sprawdź profil w planerze.</p></div>`;
}

export function homeJourney({regions,trips,cards,regionMap,photoCredit}){
 regions=publicMountains(regions);
 const summaries={'swiss-engadin':'St. Moritz, Pontresina, Samedan, Silvaplana i Sils.','gory-stolowe':'Szczeliniec Wielki, Karłów i Pasterka.','masyw-snieznika':'Śnieżnik, Czarna Góra i Międzygórze.','gory-sowie':'Wielka Sowa, Kalenica i Przełęcz Jugowska.','rudawy-janowickie':'Skalnik, Sokolik i Krzyżna Góra.','karkonosze':'Schroniska, wodospady i górskie grzbiety.','izery':'Świeradów-Zdrój, Stóg Izerski i Hala Izerska.','tatry':'Doliny, jeziora i wysokogórskie szlaki.','beskid-slaski':'Skrzyczne, Klimczok i Czantoria Wielka.','beskid-zywiecki':'Babia Góra, Pilsko i Hala Miziowa.','bieszczady':'Połoniny, Tarnica i Bukowe Berdo.','swiss-alps':'Pasma Alp · dostępne mapy Oberlandu i Engadyny.'};
 const featured=[trips[1],trips.find(t=>t.id==='tatry-morskie-oko'),trips.find(t=>t.id==='swiss-lauterbrunnen-wengen-loop'),trips.find(t=>t.id==='bieszczady-tarnica'),trips.find(t=>t.id==='engadin-pontresina-samedan')].filter(Boolean);
 const ordered=[...featured,...trips.filter(t=>!featured.includes(t))];
 return `<section class="hero journey-hero" aria-labelledby="journey-title">
 <div class="hero-copy"><p class="eyebrow"><span class="status-dot"></span> SUDETY · TATRY · BIESZCZADY · ALPY</p>
 <h1>Twoje góry.<br>Twój szlak.<br><em>Twój plan.</em></h1>
 <p class="hero-lead">Odkryj góry. Zaplanuj swój szlak i zobacz go w 3D.</p>
 <div class="hero-actions"><a class="button primary" href="/mapa/">Zaplanuj trasę <span aria-hidden="true">→</span></a><a class="button ghost" href="#pasma">Wybierz góry <span aria-hidden="true">↓</span></a></div>
 <p class="hero-shortcuts"><span>Szybki wybór:</span> <a href="/?czas=krotko#trasy">do 2 h</a> <a href="/?czas=pol-dnia#trasy">pół dnia</a> <a href="/?czas=caly-dzien#trasy">cały dzień</a></p>
 <p class="hero-note">Bezpłatna publiczna beta · bez zakładania konta</p></div>
 <figure class="summit-note"><figcaption><span class="eyebrow">50°46′N · 15°33′E</span><strong id="journey-title">Od grzbietu.<br>Do własnej drogi.</strong><span class="summit-location">Śnieżne Kotły · Karkonosze</span></figcaption></figure>
 <div class="journey-hero-bottom"><a class="descent-link" href="#poradnik">Przewiń. Znajdź swój kierunek. <span aria-hidden="true">↓</span></a>
</div>
 </section>
 <section class="section journey-chapter" id="pasma"><div class="section-heading journey-reveal"><div><p class="eyebrow">01 / WYBIERZ KIERUNEK</p><h2>Wybierz góry na wycieczkę.</h2></div><p>Najpierw wybierz miejsce. Resztę odkryjesz po drodze.</p></div>
 ${groupMountains(regions).map(group=>`<section class="journey-family" aria-labelledby="journey-family-${group.id}"><h3 class="journey-family-title" id="journey-family-${group.id}">${group.name}</h3><div class="region-grid journey-regions" data-count="${group.mountains.length}">${group.mountains.map(r=>`<a class="region-card journey-region journey-reveal" href="/${r.id}/">${regionCardImage(r.id)}<div class="journey-region-copy"><h4>${r.name}</h4><p class="region-description-full">${r.lead}</p><p class="region-description-short">${summaries[r.id]}</p><span class="text-link">Poznaj propozycje <b aria-hidden="true">→</b></span></div></a>`).join('')}</div></section>`).join('')}
</section>
 <section class="section journey-chapter" id="trasy"><div class="section-heading journey-reveal"><div><p class="eyebrow">02 / ZNAJDŹ SWÓJ SZLAK</p><h2>Propozycje wycieczek</h2></div><p>Porównaj wycieczki i otwórz szczegóły wybranej trasy.</p></div>${routeDiscovery({regions,trips:ordered,cards})}<a class="button journey-all-routes" href="/trasy/">Wszystkie propozycje <span aria-hidden="true">→</span></a></section>
 <section class="journey-planner journey-reveal" id="mapa"><div><p class="eyebrow">03 / RUSZAJ Z PLANEM</p><h2>Poznaj trasę,<br><em>zanim wyruszysz.</em></h2><p>Zaplanuj start, cel i przystanki. Obejrzyj teren w 3D, a gotową trasę zachowaj na później.</p><div class="hero-actions"><a class="button primary" href="/mapa/">Zaplanuj trasę <span aria-hidden="true">→</span></a><a class="button ghost" href="/poradnik/gpx-w-3d/">Masz plik GPX? <span aria-hidden="true">→</span></a></div></div><ul class="journey-planner-features"><li>Profil wysokości i szacowany czas marszu</li><li>Pogoda i ostrzeżenia IMGW dla pasma</li><li>Komunikaty i zamknięcia szlaków w parkach</li><li>Podgląd przejścia w 3D i eksport GPX</li></ul></section>
 <section id="poradnik" class="section journey-chapter journey-guide"><div class="section-heading journey-reveal"><div><p class="eyebrow">PORADNIK / TRZY PROSTE KROKI</p><h2>Jak to działa</h2></div><p>Zacznij tutaj. Szczegóły poznasz wtedy, gdy będą potrzebne.</p></div><div id="odkrywaj" class="feature-strip"><div><span>01</span><h3>Wybierz pasmo i punkty.</h3><p>Otwórz mapę i wybierz pasmo. Wpisz start i cel albo wskaż je na mapie. Przystankami dopasujesz przebieg.</p></div><div><span>02</span><h3>Sprawdź przebieg w 3D.</h3><p>Porównaj dystans, szacowany czas i profil wysokości. Uruchom podgląd 3D, żeby lepiej poznać teren.</p></div><div><span>03</span><h3>Zapisz plan lub pobierz GPX.</h3><p>Zachowaj plan w „Moich trasach” na tym urządzeniu lub pobierz GPX. Przed wyjściem sprawdź pogodę i komunikaty o szlakach.</p></div></div><div class="hero-actions journey-guide-actions"><a class="button" href="/poradnik/mapy/">Pełna instrukcja obsługi mapy <span aria-hidden="true">→</span></a><a class="button ghost" href="/poradnik/gpx-w-3d/">Masz plik GPX? <span aria-hidden="true">→</span></a></div></section>
 <section class="section faq"><div><p class="eyebrow">PRZED PIERWSZĄ WYCIECZKĄ</p><h2>Warto wiedzieć.</h2></div><div><details><summary>Czy TRAILVISION jest bezpłatny?</summary><p>Tak. Obecna publiczna beta jest bezpłatna i nie wymaga zakładania konta.</p></details><details><summary>Czy mogę używać atlasu na telefonie?</summary><p>Tak. Otwórz mapę w przeglądarce telefonu. Możesz też zainstalować aplikację ze strony.</p></details><details><summary>Gdzie są zapisane moje trasy?</summary><p>W pamięci przeglądarki na tym urządzeniu. Przed jej wyczyszczeniem pobierz kopię biblioteki.</p></details><details><summary>Czy propozycja oznacza, że szlak jest otwarty?</summary><p>Nie. Przed wyjściem sprawdź aktualną pogodę i komunikaty zarządców szlaków.</p></details></div></section>
 <div class="section journey-photo-credits"><details class="journey-credits"><summary>Zdjęcia pasm i licencje</summary>${regions.filter(r=>r.id!=='karkonosze').map(r=>photoCredit(r.id)).join('')}</details></div>`;
}
