# Valores de suelo 2027: índice por municipio

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08. Cada carpeta se llama `<código catastral>-<nombre>` (código del artículo 28 del Reglamento) y tiene los mismos cinco archivos que se describen en su `README.md`.

Total escrito: 125 municipios, 9092 áreas homogéneas, 2987 bandas de valor, filas en cuarentena (no se cargan): 1. V5: 381 registros cotejados contra la imagen de la página, 0 diferencias (ver `v5/README.md`; lectura por un modelo de IA, no por una persona).

Las páginas se comparten con el municipio vecino cuando el cambio ocurre a mitad de página. V4 (advertencias) entre paréntesis: áreas en varias zonas, bandas con COD repetido y valores atípicos, todas con *criterio: pendiente de valuador certificado*. V5 entre paréntesis: registros de la muestra.

| Código | Municipio | Págs. PDF | Áreas | Bandas | Cuarentena | V1 | V2 | V3 | V4 (advertencias) | V5 (muestra) | Carpeta |
| --- | --- | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- | --- |
| 001 | CUAUTITLAN | 3-8 | 81 | 9 | 0 | OK | OK | OK | OK (3) | OK (5) | [001-cuautitlan](001-cuautitlan/) |
| 002 | COYOTEPEC | 8-10 | 8 | 33 | 0 | OK | OK | OK | OK (0) | OK (3) | [002-coyotepec](002-coyotepec/) |
| 003 | HUEHUETOCA | 10-15 | 58 | 25 | 0 | OK | OK | OK | OK (14) | OK (4) | [003-huehuetoca](003-huehuetoca/) |
| 004 | MELCHOR OCAMPO | 15-18 | 17 | 24 | 0 | OK | OK | OK | OK (5) | OK (3) | [004-melchor-ocampo](004-melchor-ocampo/) |
| 005 | TEOLOYUCAN | 18-20 | 13 | 24 | 0 | OK | OK | OK | OK (0) | OK (3) | [005-teoloyucan](005-teoloyucan/) |
| 006 | TEPOTZOTLAN | 20-26 | 87 | 17 | 0 | OK | OK | OK | OK (9) | OK (3) | [006-tepotzotlan](006-tepotzotlan/) |
| 007 | TULTEPEC | 26-29 | 22 | 27 | 0 | OK | OK | OK | OK (2) | OK (3) | [007-tultepec](007-tultepec/) |
| 008 | TULTITLAN | 29-40 | 77 | 64 | 1 | OK | OK | OK | OK (21) | OK (3) | [008-tultitlan](008-tultitlan/) |
| 009 | CHALCO | 40-56 | 145 | 142 | 0 | OK | OK | OK | OK (29) | OK (3) | [009-chalco](009-chalco/) |
| 010 | AMECAMECA | 57-62 | 53 | 67 | 0 | OK | OK | OK | OK (7) | OK (3) | [010-amecameca](010-amecameca/) |
| 011 | ATLAUTLA | 62-63 | 24 | 0 | 0 | OK | OK | OK | OK (3) | OK (3) | [011-atlautla](011-atlautla/) |
| 012 | AYAPANGO | 64-65 | 29 | 0 | 0 | OK | OK | OK | OK (2) | OK (3) | [012-ayapango](012-ayapango/) |
| 013 | COCOTITLAN | 65-66 | 12 | 10 | 0 | OK | OK | OK | OK (1) | OK (3) | [013-cocotitlan](013-cocotitlan/) |
| 014 | ECATZINGO | 67-68 | 17 | 0 | 0 | OK | OK | OK | OK (3) | OK (3) | [014-ecatzingo](014-ecatzingo/) |
| 015 | IXTAPALUCA | 68-80 | 111 | 60 | 0 | OK | OK | OK | OK (9) | OK (3) | [015-ixtapaluca](015-ixtapaluca/) |
| 016 | JUCHITEPEC | 80-83 | 40 | 7 | 0 | OK | OK | OK | OK (2) | OK (3) | [016-juchitepec](016-juchitepec/) |
| 017 | OZUMBA | 83-85 | 27 | 4 | 0 | OK | OK | OK | OK (2) | OK (3) | [017-ozumba](017-ozumba/) |
| 018 | TEMAMATLA | 85-86 | 24 | 4 | 0 | OK | OK | OK | OK (1) | OK (3) | [018-temamatla](018-temamatla/) |
| 019 | TENANGO DEL AIRE | 86-88 | 22 | 7 | 0 | OK | OK | OK | OK (3) | OK (3) | [019-tenango-del-aire](019-tenango-del-aire/) |
| 020 | TEPETLIXPA | 88-90 | 27 | 2 | 0 | OK | OK | OK | OK (1) | OK (3) | [020-tepetlixpa](020-tepetlixpa/) |
| 021 | TLALMANALCO | 90-94 | 66 | 16 | 0 | OK | OK | OK | OK (9) | OK (3) | [021-tlalmanalco](021-tlalmanalco/) |
| 022 | EL ORO | 94-99 | 68 | 11 | 0 | OK | OK | OK | OK (13) | OK (3) | [022-el-oro](022-el-oro/) |
| 023 | ACAMBAY | 99-105 | 108 | 17 | 0 | OK | OK | OK | OK (19) | OK (3) | [023-acambay](023-acambay/) |
| 024 | ATLACOMULCO | 106-114 | 130 | 25 | 0 | OK | OK | OK | OK (25) | OK (3) | [024-atlacomulco](024-atlacomulco/) |
| 025 | TEMASCALCINGO | 114-117 | 48 | 12 | 0 | OK | OK | OK | OK (8) | OK (3) | [025-temascalcingo](025-temascalcingo/) |
| 026 | IXTLAHUACA | 118-123 | 75 | 13 | 0 | OK | OK | OK | OK (19) | OK (3) | [026-ixtlahuaca](026-ixtlahuaca/) |
| 027 | JIQUIPILCO | 123-128 | 80 | 16 | 0 | OK | OK | OK | OK (3) | OK (3) | [027-jiquipilco](027-jiquipilco/) |
| 028 | JOCOTITLAN | 128-134 | 88 | 0 | 0 | OK | OK | OK | OK (8) | OK (3) | [028-jocotitlan](028-jocotitlan/) |
| 029 | MORELOS | 134-137 | 62 | 0 | 0 | OK | OK | OK | OK (3) | OK (3) | [029-morelos](029-morelos/) |
| 030 | SAN FELIPE DEL PROGRESO | 138-143 | 98 | 16 | 0 | OK | OK | OK | OK (11) | OK (3) | [030-san-felipe-del-progreso](030-san-felipe-del-progreso/) |
| 031 | JILOTEPEC | 144-154 | 153 | 32 | 0 | OK | OK | OK | OK (20) | OK (3) | [031-jilotepec](031-jilotepec/) |
| 032 | ACULCO | 154-160 | 103 | 7 | 0 | OK | OK | OK | OK (10) | OK (3) | [032-aculco](032-aculco/) |
| 033 | CHAPA DE MOTA | 160-165 | 85 | 2 | 0 | OK | OK | OK | OK (10) | OK (3) | [033-chapa-de-mota](033-chapa-de-mota/) |
| 034 | POLOTITLAN | 165-168 | 53 | 11 | 0 | OK | OK | OK | OK (9) | OK (3) | [034-polotitlan](034-polotitlan/) |
| 035 | SOYANIQUILPAN DE JUAREZ | 168-172 | 85 | 0 | 0 | OK | OK | OK | OK (8) | OK (3) | [035-soyaniquilpan-de-juarez](035-soyaniquilpan-de-juarez/) |
| 036 | TIMILPAN | 173-176 | 62 | 0 | 0 | OK | OK | OK | OK (7) | OK (3) | [036-timilpan](036-timilpan/) |
| 037 | VILLA DEL CARBON | 176-180 | 52 | 20 | 0 | OK | OK | OK | OK (13) | OK (3) | [037-villa-del-carbon](037-villa-del-carbon/) |
| 038 | LERMA | 180-194 | 207 | 52 | 0 | OK | OK | OK | OK (23) | OK (3) | [038-lerma](038-lerma/) |
| 039 | OCOYOACAC | 194-199 | 77 | 7 | 0 | OK | OK | OK | OK (6) | OK (3) | [039-ocoyoacac](039-ocoyoacac/) |
| 040 | OTZOLOTEPEC | 199-204 | 79 | 30 | 0 | OK | OK | OK | OK (11) | OK (3) | [040-otzolotepec](040-otzolotepec/) |
| 041 | SAN MATEO ATENCO | 205-211 | 76 | 44 | 0 | OK | OK | OK | OK (7) | OK (3) | [041-san-mateo-atenco](041-san-mateo-atenco/) |
| 042 | XONACATLAN | 211-214 | 37 | 33 | 0 | OK | OK | OK | OK (3) | OK (3) | [042-xonacatlan](042-xonacatlan/) |
| 043 | OTUMBA | 214-219 | 78 | 14 | 0 | OK | OK | OK | OK (4) | OK (3) | [043-otumba](043-otumba/) |
| 044 | AXAPUSCO | 220-229 | 133 | 25 | 0 | OK | OK | OK | OK (4) | OK (3) | [044-axapusco](044-axapusco/) |
| 045 | NOPALTEPEC | 229-231 | 42 | 0 | 0 | OK | OK | OK | OK (0) | OK (3) | [045-nopaltepec](045-nopaltepec/) |
| 046 | SAN MARTIN DE LAS PIRAMIDES | 231-236 | 53 | 39 | 0 | OK | OK | OK | OK (3) | OK (3) | [046-san-martin-de-las-piramides](046-san-martin-de-las-piramides/) |
| 047 | TECAMAC | 236-248 | 128 | 84 | 0 | OK | OK | OK | OK (7) | OK (3) | [047-tecamac](047-tecamac/) |
| 048 | TEMASCALAPA | 249-256 | 126 | 0 | 0 | OK | OK | OK | OK (7) | OK (3) | [048-temascalapa](048-temascalapa/) |
| 049 | SULTEPEC | 256-259 | 54 | 0 | 0 | OK | OK | OK | OK (12) | OK (3) | [049-sultepec](049-sultepec/) |
| 050 | ALMOLOYA DE ALQUISIRAS | 259-262 | 55 | 4 | 0 | OK | OK | OK | OK (5) | OK (3) | [050-almoloya-de-alquisiras](050-almoloya-de-alquisiras/) |
| 051 | AMATEPEC | 262-265 | 65 | 0 | 0 | OK | OK | OK | OK (11) | OK (3) | [051-amatepec](051-amatepec/) |
| 052 | TEXCALTITLAN | 265-269 | 65 | 10 | 0 | OK | OK | OK | OK (15) | OK (3) | [052-texcaltitlan](052-texcaltitlan/) |
| 053 | TLATLAYA | 269-273 | 77 | 0 | 0 | OK | OK | OK | OK (10) | OK (3) | [053-tlatlaya](053-tlatlaya/) |
| 054 | ZACUALPAN | 273-274 | 32 | 0 | 0 | OK | OK | OK | OK (8) | OK (3) | [054-zacualpan](054-zacualpan/) |
| 055 | TEMASCALTEPEC | 275-278 | 69 | 1 | 0 | OK | OK | OK | OK (20) | OK (3) | [055-temascaltepec](055-temascaltepec/) |
| 056 | SAN SIMON DE GUERRERO | 278-279 | 14 | 0 | 0 | OK | OK | OK | OK (0) | OK (3) | [056-san-simon-de-guerrero](056-san-simon-de-guerrero/) |
| 057 | TEJUPILCO | 279-286 | 108 | 19 | 0 | OK | OK | OK | OK (17) | OK (3) | [057-tejupilco](057-tejupilco/) |
| 058 | TENANCINGO | 286-293 | 104 | 25 | 0 | OK | OK | OK | OK (22) | OK (3) | [058-tenancingo](058-tenancingo/) |
| 059 | COATEPEC HARINAS | 293-297 | 68 | 7 | 0 | OK | OK | OK | OK (14) | OK (3) | [059-coatepec-harinas](059-coatepec-harinas/) |
| 060 | IXTAPAN DE LA SAL | 297-302 | 62 | 28 | 0 | OK | OK | OK | OK (8) | OK (3) | [060-ixtapan-de-la-sal](060-ixtapan-de-la-sal/) |
| 061 | MALINALCO | 302-307 | 81 | 30 | 0 | OK | OK | OK | OK (11) | OK (3) | [061-malinalco](061-malinalco/) |
| 062 | OCUILAN | 307-313 | 94 | 12 | 0 | OK | OK | OK | OK (20) | OK (3) | [062-ocuilan](062-ocuilan/) |
| 063 | TONATICO | 313-316 | 53 | 10 | 0 | OK | OK | OK | OK (5) | OK (3) | [063-tonatico](063-tonatico/) |
| 064 | VILLA GUERRERO | 316-321 | 75 | 8 | 0 | OK | OK | OK | OK (15) | OK (3) | [064-villa-guerrero](064-villa-guerrero/) |
| 065 | ZUMPAHUACAN | 322-324 | 40 | 0 | 0 | OK | OK | OK | OK (7) | OK (3) | [065-zumpahuacan](065-zumpahuacan/) |
| 066 | TENANGO DEL VALLE | 324-331 | 109 | 14 | 0 | OK | OK | OK | OK (9) | OK (3) | [066-tenango-del-valle](066-tenango-del-valle/) |
| 067 | ALMOLOYA DEL RIO | 331-332 | 12 | 5 | 0 | OK | OK | OK | OK (0) | OK (3) | [067-almoloya-del-rio](067-almoloya-del-rio/) |
| 068 | ATIZAPAN | 332-333 | 15 | 10 | 0 | OK | OK | OK | OK (0) | OK (3) | [068-atizapan](068-atizapan/) |
| 069 | CALIMAYA | 333-339 | 92 | 0 | 0 | OK | OK | OK | OK (3) | OK (3) | [069-calimaya](069-calimaya/) |
| 070 | CAPULHUAC | 339-341 | 26 | 9 | 0 | OK | OK | OK | OK (0) | OK (3) | [070-capulhuac](070-capulhuac/) |
| 071 | CHAPULTEPEC | 341-342 | 23 | 0 | 0 | OK | OK | OK | OK (1) | OK (3) | [071-chapultepec](071-chapultepec/) |
| 072 | XALATLACO | 342-344 | 22 | 5 | 0 | OK | OK | OK | OK (1) | OK (3) | [072-xalatlaco](072-xalatlaco/) |
| 073 | JOQUICINGO | 344-346 | 28 | 2 | 0 | OK | OK | OK | OK (0) | OK (3) | [073-joquicingo](073-joquicingo/) |
| 074 | MEXICALTZINGO | 346-347 | 14 | 19 | 0 | OK | OK | OK | OK (0) | OK (3) | [074-mexicaltzingo](074-mexicaltzingo/) |
| 075 | RAYON | 347-348 | 15 | 0 | 0 | OK | OK | OK | OK (1) | OK (3) | [075-rayon](075-rayon/) |
| 076 | SAN ANTONIO LA ISLA | 348-350 | 29 | 4 | 0 | OK | OK | OK | OK (0) | OK (3) | [076-san-antonio-la-isla](076-san-antonio-la-isla/) |
| 077 | TEXCALYACAC | 350-351 | 10 | 5 | 0 | OK | OK | OK | OK (1) | OK (3) | [077-texcalyacac](077-texcalyacac/) |
| 078 | TIANGUISTENCO | 351-357 | 78 | 38 | 0 | OK | OK | OK | OK (1) | OK (3) | [078-tianguistenco](078-tianguistenco/) |
| 079 | TEXCOCO | 357-369 | 173 | 33 | 0 | OK | OK | OK | OK (26) | OK (3) | [079-texcoco](079-texcoco/) |
| 080 | ACOLMAN | 369-376 | 89 | 20 | 0 | OK | OK | OK | OK (1) | OK (3) | [080-acolman](080-acolman/) |
| 081 | ATENCO | 376-379 | 34 | 0 | 0 | OK | OK | OK | OK (4) | OK (3) | [081-atenco](081-atenco/) |
| 082 | CHIAUTLA | 379-381 | 34 | 9 | 0 | OK | OK | OK | OK (2) | OK (3) | [082-chiautla](082-chiautla/) |
| 083 | CHICOLOAPAN | 382-385 | 33 | 22 | 0 | OK | OK | OK | OK (0) | OK (3) | [083-chicoloapan](083-chicoloapan/) |
| 084 | CHICONCUAC | 385-387 | 10 | 43 | 0 | OK | OK | OK | OK (1) | OK (3) | [084-chiconcuac](084-chiconcuac/) |
| 085 | CHIMALHUACAN | 387-397 | 54 | 48 | 0 | OK | OK | OK | OK (0) | OK (3) | [085-chimalhuacan](085-chimalhuacan/) |
| 086 | LA PAZ | 397-403 | 34 | 45 | 0 | OK | OK | OK | OK (7) | OK (3) | [086-la-paz](086-la-paz/) |
| 087 | NEZAHUALCOYOTL | 404-418 | 59 | 124 | 0 | OK | OK | OK | OK (18) | OK (4) | [087-nezahualcoyotl](087-nezahualcoyotl/) |
| 088 | PAPALOTLA | 418 | 4 | 0 | 0 | OK | OK | OK | OK (0) | OK (3) | [088-papalotla](088-papalotla/) |
| 089 | TEOTIHUACAN | 418-423 | 66 | 25 | 0 | OK | OK | OK | OK (3) | OK (3) | [089-teotihuacan](089-teotihuacan/) |
| 090 | TEPETLAOXTOC | 423-427 | 70 | 0 | 0 | OK | OK | OK | OK (5) | OK (3) | [090-tepetlaoxtoc](090-tepetlaoxtoc/) |
| 091 | TEZOYUCA | 427-429 | 12 | 26 | 0 | OK | OK | OK | OK (1) | OK (3) | [091-tezoyuca](091-tezoyuca/) |
| 092 | TLALNEPANTLA DE BAZ | 429-448 | 197 | 103 | 0 | OK | OK | OK | OK (36) | OK (3) | [092-tlalnepantla-de-baz](092-tlalnepantla-de-baz/) |
| 093 | COACALCO DE BERRIOZABAL | 448-454 | 63 | 56 | 0 | OK | OK | OK | OK (13) | OK (3) | [093-coacalco-de-berriozabal](093-coacalco-de-berriozabal/) |
| 094 | ECATEPEC DE MORELOS | 454-479 | 204 | 53 | 0 | OK | OK | OK | OK (31) | OK (3) | [094-ecatepec-de-morelos](094-ecatepec-de-morelos/) |
| 095 | HUIXQUILUCAN | 479-489 | 114 | 44 | 0 | OK | OK | OK | OK (25) | OK (3) | [095-huixquilucan](095-huixquilucan/) |
| 096 | ISIDRO FABELA | 489-490 | 22 | 3 | 0 | OK | OK | OK | OK (3) | OK (3) | [096-isidro-fabela](096-isidro-fabela/) |
| 097 | JILOTZINGO | 491-493 | 36 | 0 | 0 | OK | OK | OK | OK (2) | OK (3) | [097-jilotzingo](097-jilotzingo/) |
| 098 | NAUCALPAN DE JUAREZ | 493-509 | 157 | 82 | 0 | OK | OK | OK | OK (31) | OK (3) | [098-naucalpan-de-juarez](098-naucalpan-de-juarez/) |
| 099 | NICOLAS ROMERO | 509-518 | 61 | 61 | 0 | OK | OK | OK | OK (14) | OK (3) | [099-nicolas-romero](099-nicolas-romero/) |
| 100 | ATIZAPAN DE ZARAGOZA | 518-526 | 65 | 20 | 0 | OK | OK | OK | OK (9) | OK (3) | [100-atizapan-de-zaragoza](100-atizapan-de-zaragoza/) |
| 101 | TOLUCA | 526-572 | 482 | 457 | 0 | OK | OK | OK | OK (50) | OK (3) | [101-toluca](101-toluca/) |
| 102 | ALMOLOYA DE JUAREZ | 572-583 | 185 | 3 | 0 | OK | OK | OK | OK (30) | OK (3) | [102-almoloya-de-juarez](102-almoloya-de-juarez/) |
| 103 | METEPEC | 583-615 | 506 | 78 | 0 | OK | OK | OK | OK (19) | OK (3) | [103-metepec](103-metepec/) |
| 104 | TEMOAYA | 615-620 | 67 | 20 | 0 | OK | OK | OK | OK (10) | OK (3) | [104-temoaya](104-temoaya/) |
| 105 | VILLA VICTORIA | 620-626 | 100 | 1 | 0 | OK | OK | OK | OK (10) | OK (4) | [105-villa-victoria](105-villa-victoria/) |
| 106 | ZINACANTEPEC | 626-637 | 165 | 30 | 0 | OK | OK | OK | OK (17) | OK (3) | [106-zinacantepec](106-zinacantepec/) |
| 107 | VALLE DE BRAVO | 637-647 | 162 | 27 | 0 | OK | OK | OK | OK (22) | OK (3) | [107-valle-de-bravo](107-valle-de-bravo/) |
| 108 | AMANALCO | 647-651 | 65 | 1 | 0 | OK | OK | OK | OK (18) | OK (3) | [108-amanalco](108-amanalco/) |
| 109 | DONATO GUERRA | 651-654 | 56 | 0 | 0 | OK | OK | OK | OK (7) | OK (3) | [109-donato-guerra](109-donato-guerra/) |
| 110 | IXTAPAN DEL ORO | 654-655 | 23 | 0 | 0 | OK | OK | OK | OK (4) | OK (3) | [110-ixtapan-del-oro](110-ixtapan-del-oro/) |
| 111 | OTZOLOAPAN | 655-656 | 22 | 0 | 0 | OK | OK | OK | OK (5) | OK (3) | [111-otzoloapan](111-otzoloapan/) |
| 112 | SANTO TOMAS | 656-661 | 91 | 0 | 0 | OK | OK | OK | OK (3) | OK (3) | [112-santo-tomas](112-santo-tomas/) |
| 113 | VILLA DE ALLENDE | 662-666 | 57 | 0 | 0 | OK | OK | OK | OK (11) | OK (3) | [113-villa-de-allende](113-villa-de-allende/) |
| 114 | ZACAZONAPAN | 666-667 | 22 | 0 | 0 | OK | OK | OK | OK (7) | OK (3) | [114-zacazonapan](114-zacazonapan/) |
| 115 | ZUMPANGO | 667-679 | 127 | 74 | 0 | OK | OK | OK | OK (9) | OK (3) | [115-zumpango](115-zumpango/) |
| 116 | APAXCO | 679-682 | 44 | 11 | 0 | OK | OK | OK | OK (5) | OK (3) | [116-apaxco](116-apaxco/) |
| 117 | HUEYPOXTLA | 682-687 | 73 | 0 | 0 | OK | OK | OK | OK (3) | OK (3) | [117-hueypoxtla](117-hueypoxtla/) |
| 118 | JALTENCO | 687-688 | 6 | 5 | 0 | OK | OK | OK | OK (0) | OK (3) | [118-jaltenco](118-jaltenco/) |
| 119 | NEXTLALPAN | 688-692 | 40 | 19 | 0 | OK | OK | OK | OK (1) | OK (3) | [119-nextlalpan](119-nextlalpan/) |
| 120 | TEQUIXQUIAC | 692-694 | 32 | 6 | 0 | OK | OK | OK | OK (1) | OK (3) | [120-tequixquiac](120-tequixquiac/) |
| 121 | CUAUTITLAN IZCALLI | 694-706 | 107 | 40 | 0 | OK | OK | OK | OK (18) | OK (3) | [121-cuautitlan-izcalli](121-cuautitlan-izcalli/) |
| 122 | VALLE DE CHALCO SOLIDARIDAD | 706-715 | 41 | 60 | 0 | OK | OK | OK | OK (3) | OK (4) | [122-valle-de-chalco-solidaridad](122-valle-de-chalco-solidaridad/) |
| 123 | LUVIANOS | 715-717 | 39 | 0 | 0 | OK | OK | OK | OK (6) | OK (3) | [123-luvianos](123-luvianos/) |
| 124 | SAN JOSE DEL RINCON | 717-720 | 47 | 7 | 0 | OK | OK | OK | OK (2) | OK (3) | [124-san-jose-del-rincon](124-san-jose-del-rincon/) |
| 125 | TONANITLA | 720-721 | 7 | 14 | 0 | OK | OK | OK | OK (0) | OK (3) | [125-tonanitla](125-tonanitla/) |
