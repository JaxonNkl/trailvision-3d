// Public-site copy stays out of the map's JavaScript bundle.
export const JOURNEY_MESSAGES={
 'Pasma':['Mountains','Gebirge'],
 'Jak to działa':['Guide','Anleitung'],
 'Poradnik':['Guide','Anleitung'],
 'Odkrywaj TRAILVISION':['Explore TRAILVISION','TRAILVISION entdecken'],
 'Od grani do własnej drogi.':['From the ridge to your own path.','Vom Grat zu deinem eigenen Weg.'],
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
 'Otwórz planer 3D':['Open the 3D planner','3D-Tourenplaner öffnen'],
 'Masz plik GPX?':['Have a GPX file?','Du hast eine GPX-Datei?'],
 'Zdjęcia pasm i licencje':['Mountain photographs and licences','Gebirgsfotos und Lizenzen'],
 'Krajobraz prowadzi dalej. Ty wybierasz drogę.':['The landscape leads you on. You choose the path.','Die Landschaft führt dich weiter. Du wählst den Weg.'],
 'Wybierz pasmo lub przejdź od razu do planera.':['Choose a mountain range or go straight to the planner.','Wähle ein Gebirge oder gehe direkt zum Tourenplaner.'],
 'Odkryj góry. Zaplanuj swój szlak i zobacz go w 3D.':['Discover the mountains. Plan your trail and explore it in 3D.','Entdecke die Berge. Plane deinen Weg und sieh ihn dir in 3D an.'],
};

export function homeJourney({regions,trips,cards,regionMap,photoCredit}){
 const featured=[trips[1],trips.find(t=>t.id==='tatry-morskie-oko'),trips.find(t=>t.id==='bieszczady-tarnica')];
 return `<section class="hero journey-hero" aria-labelledby="journey-title">
 <div class="hero-copy"><p class="eyebrow"><span class="status-dot"></span> KARKONOSZE · IZERY · TATRY · BIESZCZADY · ALPY</p>
 <h1>Twoje góry.<br>Twój szlak.<br><em>Twój plan.</em></h1>
 <p class="hero-lead">Odkryj góry. Zaplanuj swój szlak i zobacz go w 3D.</p>
 <div class="hero-actions"><a class="button primary" href="/mapa/">Otwórz planer 3D <span aria-hidden="true">↗</span></a><a class="text-link" href="#pasma">Wybierz góry <span aria-hidden="true">↓</span></a></div>
 <p class="hero-note">Bezpłatna publiczna beta · bez zakładania konta</p></div>
 <figure class="summit-note"><figcaption><span class="eyebrow">50°46′N · 15°33′E</span><strong id="journey-title">Od grani.<br>Do własnej drogi.</strong><span class="summit-location">Śnieżne Kotły · Karkonosze</span></figcaption></figure>
 <div class="journey-hero-bottom"><a class="descent-link" href="#pasma">Przewiń. Znajdź swój kierunek. <span aria-hidden="true">↓</span></a>
 <nav class="journey-shortcuts" aria-label="Odkrywaj TRAILVISION"><a href="#pasma"><span aria-hidden="true">01</span> Wybierz góry</a><a href="/trasy/"><span aria-hidden="true">02</span> Znajdź trasę</a><a href="/mapa/"><span aria-hidden="true">03</span> Zobacz w 3D</a></nav></div>
 </section>
 <section class="section journey-chapter" id="pasma"><div class="section-heading journey-reveal"><div><p class="eyebrow">01 / WYBIERZ KIERUNEK</p><h2>Góry są bliżej, niż myślisz.</h2></div><p>Najpierw wybierz miejsce. Resztę odkryjesz po drodze.</p></div>
 <div class="region-grid journey-regions">${regions.map((r,i)=>`<a class="region-card journey-region journey-reveal" href="/${r.id}/"><img src="/images/${r.id==='karkonosze'?'kotly-valley-1280':r.id+'-landscape-1920'}.webp" width="1280" height="800" loading="lazy" decoding="async" alt=""><div class="journey-region-copy"><span class="eyebrow">0${i+1} / ODKRYWAJ</span><h3>${r.name}</h3><p>${r.lead}</p><span class="text-link">Poznaj propozycje <b aria-hidden="true">↗</b></span></div></a>`).join('')}</div>
 <details class="journey-credits"><summary>Zdjęcia pasm i licencje</summary>${regions.filter(r=>r.id!=='karkonosze').map(r=>photoCredit(r.id)).join('')}</details></section>
 <section class="section journey-chapter" id="trasy"><div class="section-heading journey-reveal"><div><p class="eyebrow">02 / ZNAJDŹ SWÓJ SZLAK</p><h2>Twój następny krok.</h2></div><p>Wybierz pomysł na wycieczkę albo ułóż własną drogę od początku.</p></div>${cards(featured)}<a class="button journey-all-routes" href="/trasy/">Wszystkie propozycje <span aria-hidden="true">↗</span></a></section>
 <section class="journey-planner journey-reveal" id="mapa"><div><p class="eyebrow">03 / RUSZAJ Z PLANEM</p><h2>Poznaj trasę,<br><em>zanim wyruszysz.</em></h2><p>Zaplanuj start, cel i przystanki. Obejrzyj teren w 3D, a gotową trasę zachowaj na później.</p><div class="hero-actions"><a class="button primary" href="/mapa/">Otwórz planer 3D <span aria-hidden="true">↗</span></a><a class="text-link" href="/poradnik/gpx-w-3d/">Masz plik GPX? ↗</a></div></div><nav class="hero-regions" aria-label="Zaplanuj w wybranym paśmie">${regions.map(r=>`<a href="${regionMap(r)}">${r.name} ↗</a>`).join('')}</nav></section>
 <section id="odkrywaj" class="feature-strip" aria-label="Możliwości atlasu"><div><span>01 / PLANUJ</span><h2>Wycieczka w Twoim tempie</h2><p>Wybierz start, cel i przystanki. Porównaj propozycje dopasowane do czasu i kondycji.</p></div><div><span>02 / ZOBACZ</span><h2>Więcej niż linia na mapie</h2><p>Obejrzyj rzeźbę terenu i odtwórz trasę w 3D, zanim wyruszysz.</p></div><div><span>03 / ZACHOWAJ</span><h2>Twoje plany i pliki GPX</h2><p>Wgraj własny ślad lub zapisz plan. Wróć do niego w „Moich trasach” na tym urządzeniu.</p></div></section>
 <section class="section faq"><div><p class="eyebrow">PRZED PIERWSZĄ WYCIECZKĄ</p><h2>Warto wiedzieć.</h2></div><div><details><summary>Czy TRAILVISION jest bezpłatny?</summary><p>Tak. Obecna publiczna beta jest bezpłatna i nie wymaga zakładania konta.</p></details><details><summary>Czy mogę używać atlasu na telefonie?</summary><p>Tak. Otwórz mapę w przeglądarce telefonu. Możesz też zainstalować aplikację ze strony.</p></details><details><summary>Gdzie są zapisane moje trasy?</summary><p>W pamięci przeglądarki na tym urządzeniu. Przed jej wyczyszczeniem pobierz kopię biblioteki.</p></details><details><summary>Czy propozycja oznacza, że szlak jest otwarty?</summary><p>Nie. Przed wyjściem sprawdź aktualną pogodę i komunikaty zarządców szlaków.</p></details></div></section>`;
}
