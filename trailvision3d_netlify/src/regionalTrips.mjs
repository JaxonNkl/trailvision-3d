import {BERNESE_EXTRA_TRIPS} from './berneseTrips.mjs';
import {ENGADIN_CATALOG} from './engadinTrips.mjs';
// Anchors verified against bundled OSM catalogues and offline connectivity audits.
export const REGIONAL_CATALOG={
 'swiss-engadin':ENGADIN_CATALOG,
 "gory-stolowe":{"bases": [{"id": "karlow", "name": "Karłów"}, {"id": "pasterka", "name": "Pasterka"}], "local": [{"id": "stolowe-karlow-szczeliniec", "base": "karlow", "title": "Szczeliniec Wielki z Karłowa", "description": "Podejście z Karłowa na Szczeliniec Wielki i powrót.", "highlights": 1, "points": [{"name": "Karłów", "point": [16.3388069, 50.4755803]}, {"name": "Szczeliniec Wielki", "point": [16.3410065, 50.4848143]}, {"name": "Karłów", "point": [16.3388069, 50.4755803]}]}, {"id": "stolowe-pasterka-szczeliniec", "base": "pasterka", "title": "Szczeliniec Wielki z Pasterki", "description": "Wyjście z Pasterki na Szczeliniec Wielki i powrót.", "highlights": 1, "points": [{"name": "Pasterka", "point": [16.3254863, 50.494834]}, {"name": "Szczeliniec Wielki", "point": [16.3410065, 50.4848143]}, {"name": "Pasterka", "point": [16.3254863, 50.494834]}]}, {"id": "stolowe-karlow-pasterka", "base": "karlow", "title": "Pasterka z Karłowa", "description": "Przejście z Karłowa do Pasterki z powrotem do startu.", "highlights": 1, "points": [{"name": "Karłów", "point": [16.3388069, 50.4755803]}, {"name": "Pasterka", "point": [16.3254863, 50.494834]}, {"name": "Karłów", "point": [16.3388069, 50.4755803]}]}], "regional": []},
 "beskid-slaski":{"bases": [{"id": "szczyrk", "name": "Szczyrk"}, {"id": "ustron", "name": "Ustroń"}], "local": [{"id": "slaski-szczyrk-skrzyczne", "base": "szczyrk", "title": "Skrzyczne ze Szczyrku", "description": "Podejście ze Szczyrku na Skrzyczne i pieszy powrót.", "highlights": 1, "points": [{"name": "Szczyrk", "point": [19.0254613, 49.7165976]}, {"name": "Skrzyczne", "point": [19.0302741, 49.6845736]}, {"name": "Szczyrk", "point": [19.0254613, 49.7165976]}]}, {"id": "slaski-szczyrk-klimczok", "base": "szczyrk", "title": "Klimczok ze Szczyrku", "description": "Wyjście ze Szczyrku na Klimczok i powrót do startu.", "highlights": 1, "points": [{"name": "Szczyrk", "point": [19.0254613, 49.7165976]}, {"name": "Klimczok", "point": [18.9952681, 49.7398208]}, {"name": "Szczyrk", "point": [19.0254613, 49.7165976]}]}, {"id": "slaski-ustron-czantoria", "base": "ustron", "title": "Czantoria Wielka z Ustronia", "description": "Podejście z Ustronia na Czantorię Wielką na granicy z Czechami i powrót.", "highlights": 1, "points": [{"name": "Ustroń", "point": [18.8028338, 49.7181505]}, {"name": "Czantoria Wielka", "point": [18.8046022, 49.6788561]}, {"name": "Ustroń", "point": [18.8028338, 49.7181505]}]}], "regional": []},
 "beskid-zywiecki":{"bases": [{"id": "krowiarki", "name": "Przełęcz Krowiarki"}, {"id": "zawoja-markowa", "name": "Zawoja Markowa"}, {"id": "korbielow", "name": "Korbielów"}], "local": [{"id": "zywiecki-krowiarki-babia-gora", "base": "krowiarki", "title": "Babia Góra z Przełęczy Krowiarki", "description": "Wyjście z Przełęczy Krowiarki na Babią Górę i powrót tą samą drogą.", "highlights": 1, "points": [{"name": "Przełęcz Krowiarki", "point": [19.5826943, 49.5881498]}, {"name": "Babia Góra", "point": [19.5293303, 49.5730231]}, {"name": "Przełęcz Krowiarki", "point": [19.5826943, 49.5881498]}]}, {"id": "zywiecki-markowa-babia-gora", "base": "zawoja-markowa", "title": "Babia Góra z Zawoi Markowej", "description": "Przez schronisko na Markowych Szczawinach na Babią Górę i powrót do Zawoi.", "highlights": 2, "points": [{"name": "Zawoja Markowa", "point": [19.5091927, 49.5999826]}, {"name": "Markowe Szczawiny", "point": [19.5167586, 49.5877878]}, {"name": "Babia Góra", "point": [19.5293303, 49.5730231]}, {"name": "Zawoja Markowa", "point": [19.5091927, 49.5999826]}]}, {"id": "zywiecki-korbielow-pilsko", "base": "korbielow", "title": "Pilsko z Korbielowa", "description": "Przez Halę Miziową na Pilsko i powrót do Korbielowa.", "highlights": 2, "points": [{"name": "Korbielów", "point": [19.3430082, 49.5829556]}, {"name": "Hala Miziowa", "point": [19.318694985714284, 49.54061322380952]}, {"name": "Pilsko", "point": [19.3167987, 49.5279702]}, {"name": "Korbielów", "point": [19.3430082, 49.5829556]}]}], "regional": []},
 "masyw-snieznika":{"bases": [{"id": "miedzygorze", "name": "Międzygórze"}, {"id": "puchaczowka", "name": "Przełęcz Puchaczówka"}], "local": [{"id": "snieznik-miedzygorze", "base": "miedzygorze", "title": "Śnieżnik z Międzygórza", "description": "Podejście z Międzygórza na Śnieżnik i pieszy powrót.", "highlights": 1, "points": [{"name": "Międzygórze", "point": [16.7668681, 50.2279399]}, {"name": "Śnieżnik", "point": [16.848, 50.207]}, {"name": "Międzygórze", "point": [16.7668681, 50.2279399]}]}, {"id": "snieznik-czarna-gora", "base": "puchaczowka", "title": "Czarna Góra z Przełęczy Puchaczówka", "description": "Wyjście z Przełęczy Puchaczówka na Czarną Górę i powrót.", "highlights": 1, "points": [{"name": "Przełęcz Puchaczówka", "point": [16.8079219, 50.2634436]}, {"name": "Czarna Góra", "point": [16.8049354, 50.2518594]}, {"name": "Przełęcz Puchaczówka", "point": [16.8079219, 50.2634436]}]}, {"id": "snieznik-czarna-snieznik", "base": "puchaczowka", "title": "Śnieżnik przez Czarną Górę", "description": "Dłuższy wariant przez Czarną Górę na Śnieżnik, z powrotem na przełęcz.", "highlights": 2, "points": [{"name": "Przełęcz Puchaczówka", "point": [16.8079219, 50.2634436]}, {"name": "Czarna Góra", "point": [16.8049354, 50.2518594]}, {"name": "Śnieżnik", "point": [16.848, 50.207]}, {"name": "Przełęcz Puchaczówka", "point": [16.8079219, 50.2634436]}]}], "regional": []},

 "gory-sowie":{"bases": [{"id": "sokolec", "name": "Sokolec"}, {"id": "jugowska", "name": "Przełęcz Jugowska"}], "local": [{"id": "sowie-sokolec-wielka-sowa", "base": "sokolec", "title": "Wielka Sowa z Sokolca", "description": "Podejście na Wielką Sowę i powrót do Sokolca.", "highlights": 1, "points": [{"name": "Sokolec", "point": [16.4731325, 50.6543708]}, {"name": "Wielka Sowa", "point": [16.4855556, 50.6802778]}, {"name": "Sokolec", "point": [16.4731325, 50.6543708]}]}, {"id": "sowie-jugowska-wielka-sowa", "base": "jugowska", "title": "Wielka Sowa z Przełęczy Jugowskiej", "description": "Wyjście grzbietem na Wielką Sowę i powrót na przełęcz.", "highlights": 2, "points": [{"name": "Przełęcz Jugowska", "point": [16.5268512, 50.6560768]}, {"name": "Wielka Sowa", "point": [16.4855556, 50.6802778]}, {"name": "Przełęcz Jugowska", "point": [16.5268512, 50.6560768]}]}, {"id": "sowie-jugowska-kalenica", "base": "jugowska", "title": "Kalenica z Przełęczy Jugowskiej", "description": "Podejście na Kalenicę i powrót do punktu startu.", "highlights": 1, "points": [{"name": "Przełęcz Jugowska", "point": [16.5268512, 50.6560768]}, {"name": "Kalenica", "point": [16.5463889, 50.6427778]}, {"name": "Przełęcz Jugowska", "point": [16.5268512, 50.6560768]}]}], "regional": []},
 "rudawy-janowickie":{"bases": [{"id": "janowice", "name": "Janowice Wielkie"}], "local": [{"id": "rudawy-skalnik", "base": "janowice", "title": "Skalnik z Janowic Wielkich", "description": "Podejście na Skalnik i powrót do Janowic Wielkich.", "highlights": 2, "points": [{"name": "Janowice Wielkie", "point": [15.9208773, 50.87828]}, {"name": "Skalnik", "point": [15.9000581, 50.8084793]}, {"name": "Janowice Wielkie", "point": [15.9208773, 50.87828]}]}, {"id": "rudawy-sokolik", "base": "janowice", "title": "Sokolik i Krzyżna Góra", "description": "Dwa skaliste szczyty z powrotem do Janowic Wielkich.", "highlights": 2, "points": [{"name": "Janowice Wielkie", "point": [15.9208773, 50.87828]}, {"name": "Sokolik", "point": [15.8698772, 50.8697854]}, {"name": "Krzyżna Góra", "point": [15.8682806, 50.8641536]}, {"name": "Janowice Wielkie", "point": [15.9208773, 50.87828]}]}], "regional": []},
 "swiss-alps": {
  "bases": [
   {"id":"grindelwald","name":"Grindelwald"},
   {"id":"lauterbrunnen","name":"Lauterbrunnen"},
   {"id":"wengen","name":"Wengen"},
   {"id":"kandersteg","name":"Kandersteg"},
   {"id":"adelboden","name":"Adelboden"},
   {"id":"meiringen","name":"Meiringen"}
  ],
  "local": [
   {"id":"swiss-grindelwald-first-loop","base":"grindelwald","title":"Grindelwald – First i powrót","description":"Piesza pętla z Grindelwaldu na First i z powrotem tą samą trasą sieciową.","highlights":2,"categories":["hiking","mountain"],"points":[{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]},{"name":"First","point":[8.05374241,46.6595459]},{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]}]},
   {"id":"swiss-grindelwald-maennlichen-loop","base":"grindelwald","title":"Grindelwald – Männlichen i powrót","description":"Długie podejście do Männlichen. Powrót do Grindelwaldu tą samą trasą sieciową.","highlights":2,"categories":["hiking","mountain"],"points":[{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]},{"name":"Männlichen","point":[7.9419384,46.61206055]},{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]}]},
   {"id":"swiss-grindelwald-scheidegg-loop","base":"grindelwald","title":"Grindelwald – Kleine Scheidegg i powrót","description":"Wyjście z doliny na Kleine Scheidegg i powrót do punktu startu.","highlights":3,"categories":["mountain"],"points":[{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]},{"name":"Kleine Scheidegg","point":[7.9606781,46.58468628]},{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]}]},
   {"id":"swiss-kandersteg-adelboden-loop","base":"kandersteg","title":"Kandersteg – Adelboden i powrót","description":"Długie przejście między miejscowościami po źródłowych odcinkach szlaków i powrót do Kanderstegu.","highlights":3,"categories":["hiking","mountain"],"points":[{"name":"Kandersteg","point":[7.6756,46.495]},{"name":"Adelboden","point":[7.5628,46.4935]},{"name":"Kandersteg","point":[7.6756,46.495]}]},
   {"id":"swiss-lauterbrunnen-wengen-loop","base":"lauterbrunnen","title":"Lauterbrunnen – Wengen i powrót","description":"Piesze podejście do Wengen i powrót do Lauterbrunnen tą samą trasą sieciową.","highlights":1,"categories":["mountain"],"points":[{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]},{"name":"Wengen","point":[7.92071104,46.60559082]},{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]}]},
   {"id":"swiss-lauterbrunnen-muerren-loop","base":"lauterbrunnen","title":"Lauterbrunnen – Mürren i powrót","description":"Górski wariant do Mürren i z powrotem do Lauterbrunnen. Wybierz go tylko przy kategorii pieszej i górskiej.","highlights":2,"categories":["mountain"],"points":[{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]},{"name":"Mürren","point":[7.891747,46.5596199]},{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]}]},
   {"id":"swiss-lauterbrunnen-scheidegg-loop","base":"lauterbrunnen","title":"Lauterbrunnen – Kleine Scheidegg i powrót","description":"Długi górski wariant z doliny na Kleine Scheidegg i z powrotem.","highlights":3,"categories":["mountain"],"points":[{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]},{"name":"Kleine Scheidegg","point":[7.9606781,46.58468628]},{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]}]},
   {"id":"swiss-wengen-muerren-loop","base":"wengen","title":"Wengen – Mürren i powrót","description":"Przejście łączące obie doliny przez sieć szlaków. Powrót do Wengen tą samą trasą.","highlights":3,"categories":["hiking","mountain"],"points":[{"name":"Wengen","point":[7.92071104,46.60559082]},{"name":"Mürren","point":[7.891747,46.5596199]},{"name":"Wengen","point":[7.92071104,46.60559082]}]},
   {"id":"swiss-wengen-first-loop","base":"wengen","title":"Wengen – First i powrót","description":"Długi górski wariant do First przez połączenia sieciowe. Powrót do Wengen tą samą trasą.","highlights":3,"categories":["mountain"],"points":[{"name":"Wengen","point":[7.92071104,46.60559082]},{"name":"First","point":[8.05374241,46.6595459]},{"name":"Wengen","point":[7.92071104,46.60559082]}]},
   {"id":"swiss-wengen-maennlichen-loop","base":"wengen","title":"Wengen – Männlichen i powrót","description":"Górski wariant do Männlichen z powrotem do Wengen.","highlights":2,"categories":["mountain"],"points":[{"name":"Wengen","point":[7.92071104,46.60559082]},{"name":"Männlichen","point":[7.9419384,46.61206055]},{"name":"Wengen","point":[7.92071104,46.60559082]}]}
  ],
  "regional": [
   {"id":"swiss-grindelwald-muerren","base":"grindelwald","title":"Grindelwald → Mürren przez góry","description":"Długie przejście między dolinami. Trasa A → B; transport powrotny nie jest wliczony.","highlights":5,"categories":["mountain"],"points":[{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]},{"name":"Mürren","point":[7.891747,46.5596199]}]},
   {"id":"swiss-grindelwald-lauterbrunnen","base":"grindelwald","title":"Grindelwald → Lauterbrunnen","description":"Długie przejście przez przełęcze i szlaki górskie. Meta w Lauterbrunnen; powrót organizujesz oddzielnie.","highlights":4,"categories":["mountain"],"points":[{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]},{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]}]},
   {"id":"swiss-grindelwald-scheidegg","base":"grindelwald","title":"Grindelwald → Kleine Scheidegg","description":"Podejście z doliny na Kleine Scheidegg. To trasa A → B; dalszy dojazd lub zejście zaplanuj osobno.","highlights":3,"categories":["mountain"],"points":[{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]},{"name":"Kleine Scheidegg","point":[7.9606781,46.58468628]}]},
   {"id":"swiss-wengen-muerren","base":"wengen","title":"Wengen → Mürren","description":"Przejście między dolinami. Transport z mety nie jest wliczony.","highlights":4,"categories":["hiking","mountain"],"points":[{"name":"Wengen","point":[7.92071104,46.60559082]},{"name":"Mürren","point":[7.891747,46.5596199]}]},
   {"id":"swiss-wengen-first","base":"wengen","title":"Wengen → First przez górską sieć szlaków","description":"Długi wariant A → B prowadzący przez górską sieć. Transport z mety planujesz oddzielnie.","highlights":5,"categories":["mountain"],"points":[{"name":"Wengen","point":[7.92071104,46.60559082]},{"name":"First","point":[8.05374241,46.6595459]}]},
   {"id":"swiss-wengen-lauterbrunnen","base":"wengen","title":"Wengen → Lauterbrunnen","description":"Zejście do doliny Lauterbrunnen. Trasa A → B; powrót do Wengen nie jest wliczony.","highlights":2,"categories":["mountain"],"points":[{"name":"Wengen","point":[7.92071104,46.60559082]},{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]}]},
   {"id":"swiss-lauterbrunnen-grindelwald","base":"lauterbrunnen","title":"Lauterbrunnen → Grindelwald","description":"Długie przejście górskie do sąsiedniej doliny. Powrót z Grindelwaldu organizujesz osobno.","highlights":4,"categories":["mountain"],"points":[{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]},{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]}]},
   {"id":"swiss-lauterbrunnen-scheidegg","base":"lauterbrunnen","title":"Lauterbrunnen → Kleine Scheidegg","description":"Podejście z doliny na przełęcz. To trasa A → B; dalszy transport nie jest wliczony.","highlights":3,"categories":["mountain"],"points":[{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]},{"name":"Kleine Scheidegg","point":[7.9606781,46.58468628]}]},
   {"id":"swiss-lauterbrunnen-muerren","base":"lauterbrunnen","title":"Lauterbrunnen → Mürren","description":"Górskie podejście do Mürren. Trasa A → B, bez transportu powrotnego.","highlights":3,"categories":["mountain"],"points":[{"name":"Lauterbrunnen","point":[7.90959024,46.59249878]},{"name":"Mürren","point":[7.891747,46.5596199]}]},
   {"id":"swiss-kandersteg-adelboden-oneway","base":"kandersteg","title":"Kandersteg → Adelboden szlakami","description":"Przejście łączące Kandersteg z Adelboden po źródłowych odcinkach szlaków. Transport z mety planujesz osobno.","highlights":3,"categories":["hiking","mountain"],"points":[{"name":"Kandersteg","point":[7.6756,46.495]},{"name":"Adelboden","point":[7.5628,46.4935]}]},
   {"id":"swiss-meiringen-grindelwald-oneway","base":"meiringen","title":"Meiringen → Grindelwald przez góry","description":"Długie przejście A → B łączące okolice Meiringen i Grindelwaldu. Trasa wymaga planu transportu powrotnego.","highlights":4,"categories":["mountain"],"points":[{"name":"Meiringen","point":[8.1858,46.7274]},{"name":"Grindelwald · Bim Bahnhof","point":[8.03216743,46.62469482]}]}
  ]
 },
 "tatry": {
  "bases": [
   {
    "id": "kuznice",
    "name": "Kuźnice"
   },
   {
    "id": "palenica",
    "name": "Palenica Białczańska"
   },
   {
    "id": "kiry",
    "name": "Kiry"
   }
  ],
  "local": [
   {
    "id": "tatry-kalatowki",
    "base": "kuznice",
    "title": "Kuźnice → Kalatówki i powrót",
    "description": "Podejście do hotelu górskiego na Kalatówkach. Powrót do Kuźnic tą samą drogą.",
    "points": [
     {
      "name": "Kuźnice",
      "point": [
       19.9805,
       49.2695
      ]
     },
     {
      "name": "Kalatówki",
      "point": [
       19.9667757,
       49.259693
      ]
     },
     {
      "name": "Kuźnice",
      "point": [
       19.9805,
       49.2695
      ]
     }
    ],
    "highlights": 1
   },
   {
    "id": "tatry-murowaniec",
    "base": "kuznice",
    "title": "Z Kuźnic do Murowańca",
    "description": "Wyjście do schroniska na Hali Gąsienicowej i pieszy powrót do Kuźnic.",
    "points": [
     {
      "name": "Kuźnice",
      "point": [
       19.9805,
       49.2695
      ]
     },
     {
      "name": "Murowaniec",
      "point": [
       20.007213,
       49.2434172
      ]
     },
     {
      "name": "Kuźnice",
      "point": [
       19.9805,
       49.2695
      ]
     }
    ],
    "highlights": 2
   },
   {
    "id": "tatry-kasprowy",
    "base": "kuznice",
    "title": "Kasprowy Wierch przez Murowaniec",
    "description": "Dłuższe piesze wyjście przez Halę Gąsienicową. Wjazd ani zjazd kolejką nie są częścią propozycji.",
    "points": [
     {
      "name": "Kuźnice",
      "point": [
       19.9805,
       49.2695
      ]
     },
     {
      "name": "Murowaniec",
      "point": [
       20.007213,
       49.2434172
      ]
     },
     {
      "name": "Kasprowy Wierch",
      "point": [
       19.9815609,
       49.2318014
      ]
     },
     {
      "name": "Kuźnice",
      "point": [
       19.9805,
       49.2695
      ]
     }
    ],
    "highlights": 3
   },
   {
    "id": "tatry-roztoka",
    "base": "palenica",
    "title": "Palenica → schronisko Roztoka",
    "description": "Wyjście do schroniska w Dolinie Roztoki i powrót na Palenicę. Bilety i rezerwację parkingu sprawdź oddzielnie.",
    "points": [
     {
      "name": "Palenica Białczańska",
      "point": [
       20.1024,
       49.2552
      ]
     },
     {
      "name": "Schronisko w Dolinie Roztoki",
      "point": [
       20.0956692,
       49.2337103
      ]
     },
     {
      "name": "Palenica Białczańska",
      "point": [
       20.1024,
       49.2552
      ]
     }
    ],
    "highlights": 1
   },
   {
    "id": "tatry-morskie-oko",
    "base": "palenica",
    "title": "Morskie Oko z Palenicy",
    "description": "Piesze dojście do Morskiego Oka z powrotem na Palenicę Białczańską. To nie propozycja obejścia całego jeziora.",
    "points": [
     {
      "name": "Palenica Białczańska",
      "point": [
       20.1024,
       49.2552
      ]
     },
     {
      "name": "Morskie Oko",
      "point": [
       20.0709,
       49.2014
      ]
     },
     {
      "name": "Palenica Białczańska",
      "point": [
       20.1024,
       49.2552
      ]
     }
    ],
    "highlights": 2
   },
   {
    "id": "tatry-ornak",
    "base": "kiry",
    "title": "Dolina Kościeliska → Hala Ornak",
    "description": "Przez Dolinę Kościeliską do schroniska na Hali Ornak i z powrotem do Kir. Bez dodatkowych wejść do jaskiń.",
    "points": [
     {
      "name": "Kiry",
      "point": [
       19.8658194,
       49.2775225
      ]
     },
     {
      "name": "Schronisko na Hali Ornak",
      "point": [
       19.858698,
       49.2291391
      ]
     },
     {
      "name": "Kiry",
      "point": [
       19.8658194,
       49.2775225
      ]
     }
    ],
    "highlights": 2
   }
  ],
  "regional": [
   {
    "id": "tatry-kuznice-palenica",
    "base": "kuznice",
    "title": "Kuźnice → Palenica przez schroniska",
    "description": "Długie przejście przez Murowaniec i Dolinę Pięciu Stawów. Powrót z Palenicy organizujesz oddzielnie.",
    "points": [
     {
      "name": "Kuźnice",
      "point": [
       19.9805,
       49.2695
      ]
     },
     {
      "name": "Murowaniec",
      "point": [
       20.007213,
       49.2434172
      ]
     },
     {
      "name": "Dolina Pięciu Stawów",
      "point": [
       20.0487413,
       49.2136315
      ]
     },
     {
      "name": "Palenica Białczańska",
      "point": [
       20.1024,
       49.2552
      ]
     }
    ],
    "highlights": 4
   },
   {
    "id": "tatry-palenica-kuznice",
    "base": "palenica",
    "title": "Palenica → Kuźnice przez Pięć Stawów",
    "description": "Przejście A → B przez Dolinę Pięciu Stawów i Murowaniec. Uwzględnij trudność odcinków oraz transport powrotny.",
    "points": [
     {
      "name": "Palenica Białczańska",
      "point": [
       20.1024,
       49.2552
      ]
     },
     {
      "name": "Dolina Pięciu Stawów",
      "point": [
       20.0487413,
       49.2136315
      ]
     },
     {
      "name": "Murowaniec",
      "point": [
       20.007213,
       49.2434172
      ]
     },
     {
      "name": "Kuźnice",
      "point": [
       19.9805,
       49.2695
      ]
     }
    ],
    "highlights": 4
   },
   {
    "id": "tatry-kiry-kuznice",
    "base": "kiry",
    "title": "Kiry → Kuźnice przez Kasprowy",
    "description": "Bardzo długi wariant przez Halę Ornak i główną grań. Wymaga zaplanowania etapów, warunków oraz powrotu.",
    "points": [
     {
      "name": "Kiry",
      "point": [
       19.8658194,
       49.2775225
      ]
     },
     {
      "name": "Schronisko na Hali Ornak",
      "point": [
       19.858698,
       49.2291391
      ]
     },
     {
      "name": "Kasprowy Wierch",
      "point": [
       19.9815609,
       49.2318014
      ]
     },
     {
      "name": "Kuźnice",
      "point": [
       19.9805,
       49.2695
      ]
     }
    ],
    "highlights": 4
   }
  ]
 },
 "bieszczady": {
  "bases": [
   {
    "id": "wolosate",
    "name": "Wołosate"
   },
   {
    "id": "brzegi",
    "name": "Brzegi Górne"
   },
   {
    "id": "muczne",
    "name": "Muczne"
   }
  ],
  "local": [
   {
    "id": "bieszczady-tarnica",
    "base": "wolosate",
    "title": "Tarnica z Wołosatego",
    "description": "Podejście na Tarnicę i powrót do Wołosatego. Uwzględnij schody i warunki na odkrytym grzbiecie.",
    "points": [
     {
      "name": "Wołosate",
      "point": [
       22.6808,
       49.0658
      ]
     },
     {
      "name": "Tarnica",
      "point": [
       22.726323,
       49.0747705
      ]
     },
     {
      "name": "Wołosate",
      "point": [
       22.6808,
       49.0658
      ]
     }
    ],
    "highlights": 2
   },
   {
    "id": "bieszczady-halicz",
    "base": "wolosate",
    "title": "Halicz i Tarnica z Wołosatego",
    "description": "Długi wariant przez Rozsypaniec, Halicz i Tarnicę. Sprawdź pełny czas i zapas światła przed wyborem.",
    "points": [
     {
      "name": "Wołosate",
      "point": [
       22.6808,
       49.0658
      ]
     },
     {
      "name": "Rozsypaniec",
      "point": [
       22.7704203,
       49.0618039
      ]
     },
     {
      "name": "Halicz",
      "point": [
       22.7687895,
       49.0720824
      ]
     },
     {
      "name": "Tarnica",
      "point": [
       22.726323,
       49.0747705
      ]
     },
     {
      "name": "Wołosate",
      "point": [
       22.6808,
       49.0658
      ]
     }
    ],
    "highlights": 4
   },
   {
    "id": "bieszczady-chatka",
    "base": "brzegi",
    "title": "Chatka Puchatka z Brzegów Górnych",
    "description": "Podejście na Połoninę Wetlińską do Chatki Puchatka i powrót do Brzegów Górnych.",
    "points": [
     {
      "name": "Brzegi Górne",
      "point": [
       22.5683283,
       49.1407853
      ]
     },
     {
      "name": "Chatka Puchatka",
      "point": [
       22.5512329,
       49.1580345
      ]
     },
     {
      "name": "Brzegi Górne",
      "point": [
       22.5683283,
       49.1407853
      ]
     }
    ],
    "highlights": 2
   },
   {
    "id": "bieszczady-carynska",
    "base": "brzegi",
    "title": "Połonina Caryńska z Brzegów",
    "description": "Wejście na Kruhly Wierch i powrót do Brzegów Górnych. Trasa obejmuje wyraźne podejście z doliny.",
    "points": [
     {
      "name": "Brzegi Górne",
      "point": [
       22.5683283,
       49.1407853
      ]
     },
     {
      "name": "Połonina Caryńska · Kruhly Wierch",
      "point": [
       22.6034936,
       49.1381868
      ]
     },
     {
      "name": "Brzegi Górne",
      "point": [
       22.5683283,
       49.1407853
      ]
     }
    ],
    "highlights": 2
   },
   {
    "id": "bieszczady-bukowe",
    "base": "muczne",
    "title": "Bukowe Berdo z Mucznego",
    "description": "Wyjście na grzbiet Bukowego Berda i powrót do Mucznego. Nie obejmuje automatycznie wejścia na Tarnicę.",
    "points": [
     {
      "name": "Muczne",
      "point": [
       22.7441025,
       49.1292749
      ]
     },
     {
      "name": "Bukowe Berdo",
      "point": [
       22.7409332,
       49.0926942
      ]
     },
     {
      "name": "Muczne",
      "point": [
       22.7441025,
       49.1292749
      ]
     }
    ],
    "highlights": 3
   },
   {
    "id": "bieszczady-jeleniowaty",
    "base": "muczne",
    "title": "Jeleniowaty z Mucznego",
    "description": "Krótszy wariant na Jeleniowaty i z powrotem do Mucznego. Dostępność wieży widokowej sprawdź u zarządcy.",
    "points": [
     {
      "name": "Muczne",
      "point": [
       22.7441025,
       49.1292749
      ]
     },
     {
      "name": "Jeleniowaty",
      "point": [
       22.7500651,
       49.1357473
      ]
     },
     {
      "name": "Muczne",
      "point": [
       22.7441025,
       49.1292749
      ]
     }
    ],
    "highlights": 1
   }
  ],
  "regional": [
   {
    "id": "bieszczady-wolosate-muczne",
    "base": "wolosate",
    "title": "Wołosate → Muczne przez Tarnicę",
    "description": "Przejście przez Tarnicę i Bukowe Berdo. Meta w Mucznem; transport do Wołosatego poza planem.",
    "points": [
     {
      "name": "Wołosate",
      "point": [
       22.6808,
       49.0658
      ]
     },
     {
      "name": "Tarnica",
      "point": [
       22.726323,
       49.0747705
      ]
     },
     {
      "name": "Bukowe Berdo",
      "point": [
       22.7409332,
       49.0926942
      ]
     },
     {
      "name": "Muczne",
      "point": [
       22.7441025,
       49.1292749
      ]
     }
    ],
    "highlights": 4
   },
   {
    "id": "bieszczady-brzegi-wetlina",
    "base": "brzegi",
    "title": "Brzegi → Wetlina przez połoninę",
    "description": "Przejście przez Chatkę Puchatka i Przełęcz Orłowicza. Powrót z Wetliny do Brzegów Górnych organizujesz osobno.",
    "points": [
     {
      "name": "Brzegi Górne",
      "point": [
       22.5683283,
       49.1407853
      ]
     },
     {
      "name": "Chatka Puchatka",
      "point": [
       22.5512329,
       49.1580345
      ]
     },
     {
      "name": "Przełęcz Orłowicza",
      "point": [
       22.4919561,
       49.180719
      ]
     },
     {
      "name": "Wetlina",
      "point": [
       22.4675,
       49.143
      ]
     }
    ],
    "highlights": 4
   },
   {
    "id": "bieszczady-muczne-wolosate",
    "base": "muczne",
    "title": "Muczne → Wołosate przez Tarnicę",
    "description": "Przejście A → B przez Bukowe Berdo i Tarnicę. Zaplanuj powrót do Mucznego oddzielnie.",
    "points": [
     {
      "name": "Muczne",
      "point": [
       22.7441025,
       49.1292749
      ]
     },
     {
      "name": "Bukowe Berdo",
      "point": [
       22.7409332,
       49.0926942
      ]
     },
     {
      "name": "Tarnica",
      "point": [
       22.726323,
       49.0747705
      ]
     },
     {
      "name": "Wołosate",
      "point": [
       22.6808,
       49.0658
      ]
     }
    ],
    "highlights": 4
   }
  ]
 }
};

REGIONAL_CATALOG['swiss-alps'].bases.push({id:'first',name:'First'});
REGIONAL_CATALOG['swiss-alps'].local.push(...BERNESE_EXTRA_TRIPS);
