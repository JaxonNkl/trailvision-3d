// Anchors verified against bundled OSM catalogues and offline connectivity audits.
export const REGIONAL_CATALOG={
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
