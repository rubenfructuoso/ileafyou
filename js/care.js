/* i leaf you: Pflegetabelle für Vorschläge beim Erfassen (gratis, offline, ohne API).
   [wissenschaftlicher Name, Deutsch, Englisch, Spanisch, Französisch, giessen alle n Tage, düngen alle n Tage (0 = nicht nötig), Symbol,
    Standort (sun, bright, partial, shade), Giessart (dry, moderate, moist, orchid), Dünger (green, bloom, cactus, citrus, orchid, herb, veg), Synonyme]
   Die Texte zu Standort, Giessart und Dünger stehen in i18n.js (light_*, wat_*, fert_*).
   Werte: Richtwerte für die Wachstumszeit in Innenräumen bzw. im Topf. Ein Gattungsname ohne Art (z. B. 'Dracaena') gilt für alle Arten der Gattung. */
const CARE = [
  // Grünpflanzen
  ['Monstera deliciosa', 'Fensterblatt', 'Swiss cheese plant', 'Costilla de Adán', 'Faux philodendron', 7, 30, 'monstera', 'bright', 'moderate', 'green'],
  ['Epipremnum aureum', 'Efeutute', 'Golden pothos', 'Poto', 'Pothos', 7, 30, 'pothos', 'partial', 'moderate', 'green', ['Scindapsus aureus']],
  ['Philodendron', 'Philodendron', 'Philodendron', 'Filodendro', 'Philodendron', 7, 30, 'monstera', 'bright', 'moderate', 'green'],
  ['Ficus elastica', 'Gummibaum', 'Rubber plant', 'Árbol del caucho', 'Caoutchouc', 10, 30, 'generic', 'bright', 'moderate', 'green'],
  ['Ficus lyrata', 'Geigenfeige', 'Fiddle-leaf fig', 'Ficus lira', 'Figuier lyre', 7, 30, 'generic', 'bright', 'moderate', 'green'],
  ['Ficus benjamina', 'Birkenfeige', 'Weeping fig', 'Ficus benjamina', 'Figuier pleureur', 7, 30, 'generic', 'bright', 'moderate', 'green'],
  ['Dracaena trifasciata', 'Bogenhanf', 'Snake plant', 'Lengua de suegra', 'Langue de belle-mère', 21, 60, 'aloe', 'partial', 'dry', 'cactus', ['Sansevieria trifasciata', 'Sansevieria']],
  ['Zamioculcas zamiifolia', 'Glücksfeder', 'ZZ plant', 'Zamioculca', 'Plante ZZ', 21, 60, 'generic', 'shade', 'dry', 'green'],
  ['Dracaena', 'Drachenbaum', 'Dragon tree', 'Drácena', 'Dragonnier', 10, 30, 'generic', 'partial', 'moderate', 'green'],
  ['Chlorophytum comosum', 'Grünlilie', 'Spider plant', 'Cinta', 'Plante araignée', 7, 30, 'generic', 'partial', 'moderate', 'green'],
  ['Spathiphyllum', 'Einblatt', 'Peace lily', 'Espatifilo', 'Fleur de lune', 5, 30, 'generic', 'shade', 'moist', 'bloom'],
  ['Goeppertia', 'Korbmarante', 'Calathea', 'Calathea', 'Calathéa', 5, 30, 'generic', 'partial', 'moist', 'green', ['Calathea']],
  ['Maranta leuconeura', 'Pfeilwurz', 'Prayer plant', 'Maranta', 'Maranta', 5, 30, 'generic', 'partial', 'moist', 'green'],
  ['Yucca', 'Palmlilie', 'Yucca', 'Yuca', 'Yucca', 14, 30, 'generic', 'sun', 'dry', 'green'],
  ['Chamaedorea elegans', 'Bergpalme', 'Parlour palm', 'Palmera de salón', 'Palmier nain', 7, 30, 'generic', 'partial', 'moderate', 'green'],
  ['Dypsis lutescens', 'Goldfruchtpalme', 'Areca palm', 'Areca', 'Palmier areca', 7, 30, 'generic', 'bright', 'moderate', 'green'],
  ['Howea forsteriana', 'Kentiapalme', 'Kentia palm', 'Kentia', 'Kentia', 10, 30, 'generic', 'partial', 'moderate', 'green'],
  ['Strelitzia', 'Paradiesvogelblume', 'Bird of paradise', 'Ave del paraíso', 'Oiseau de paradis', 7, 21, 'generic', 'sun', 'moderate', 'bloom'],
  ['Pilea peperomioides', 'Ufopflanze', 'Chinese money plant', 'Planta del dinero china', 'Plante à monnaie chinoise', 7, 30, 'generic', 'bright', 'moderate', 'green'],
  ['Peperomia', 'Zwergpfeffer', 'Peperomia', 'Peperomia', 'Pépéromia', 10, 30, 'generic', 'partial', 'dry', 'green'],
  ['Hedera helix', 'Efeu', 'Ivy', 'Hiedra', 'Lierre', 7, 30, 'pothos', 'partial', 'moderate', 'green'],
  ['Aglaonema', 'Kolbenfaden', 'Chinese evergreen', 'Aglaonema', 'Aglaonéma', 7, 30, 'generic', 'shade', 'moderate', 'green'],
  ['Dieffenbachia', 'Dieffenbachie', 'Dumb cane', 'Difenbaquia', 'Dieffenbachia', 7, 30, 'generic', 'partial', 'moderate', 'green'],
  ['Alocasia', 'Pfeilblatt', 'Elephant ear', 'Alocasia', 'Alocasia', 5, 21, 'generic', 'bright', 'moist', 'green'],
  ['Tradescantia', 'Dreimasterblume', 'Spiderwort', 'Amor de hombre', 'Misère', 7, 30, 'pothos', 'bright', 'moderate', 'green'],
  ['Ceropegia woodii', 'Leuchterblume', 'String of hearts', 'Collar de corazones', 'Chaîne des cœurs', 14, 30, 'pothos', 'bright', 'dry', 'cactus'],
  ['Curio rowleyanus', 'Erbsenpflanze', 'String of pearls', 'Rosario', 'Plante chapelet', 14, 30, 'pothos', 'bright', 'dry', 'cactus', ['Senecio rowleyanus']],
  ['Nephrolepis exaltata', 'Schwertfarn', 'Boston fern', 'Helecho de Boston', 'Fougère de Boston', 3, 30, 'generic', 'partial', 'moist', 'green'],
  // Blühpflanzen
  ['Phalaenopsis', 'Schmetterlingsorchidee', 'Moth orchid', 'Orquídea mariposa', 'Orchidée papillon', 10, 21, 'orchid', 'bright', 'orchid', 'orchid'],
  ['Anthurium', 'Flamingoblume', 'Flamingo flower', 'Anturio', 'Anthurium', 7, 21, 'orchid', 'bright', 'moderate', 'bloom'],
  ['Begonia', 'Begonie', 'Begonia', 'Begonia', 'Bégonia', 5, 14, 'orchid', 'bright', 'moderate', 'bloom'],
  ['Saintpaulia', 'Usambaraveilchen', 'African violet', 'Violeta africana', 'Violette du Cap', 5, 14, 'orchid', 'bright', 'moderate', 'bloom', ['Streptocarpus ionanthus']],
  ['Hibiscus rosa-sinensis', 'Roseneibisch', 'Chinese hibiscus', 'Hibisco', 'Hibiscus', 3, 14, 'orchid', 'sun', 'moist', 'bloom'],
  ['Euphorbia pulcherrima', 'Weihnachtsstern', 'Poinsettia', 'Flor de Pascua', 'Étoile de Noël', 7, 21, 'orchid', 'bright', 'moderate', 'bloom'],
  ['Schlumbergera', 'Weihnachtskaktus', 'Christmas cactus', 'Cactus de Navidad', 'Cactus de Noël', 7, 30, 'cactus', 'bright', 'moderate', 'bloom'],
  // Sukkulenten und Kakteen
  ['Aloe vera', 'Aloe vera', 'Aloe vera', 'Aloe vera', 'Aloe vera', 14, 60, 'aloe', 'sun', 'dry', 'cactus', ['Aloe barbadensis', 'Aloe']],
  ['Crassula ovata', 'Geldbaum', 'Jade plant', 'Árbol de jade', 'Arbre de jade', 14, 60, 'aloe', 'sun', 'dry', 'cactus'],
  ['Echeveria', 'Echeverie', 'Echeveria', 'Echeveria', 'Échévéria', 14, 60, 'aloe', 'sun', 'dry', 'cactus'],
  ['Haworthiopsis', 'Haworthie', 'Haworthia', 'Haworthia', 'Haworthia', 14, 60, 'aloe', 'bright', 'dry', 'cactus', ['Haworthia']],
  ['Kalanchoe blossfeldiana', 'Flammendes Käthchen', 'Flaming Katy', 'Kalanchoe', 'Kalanchoé', 14, 30, 'aloe', 'sun', 'dry', 'cactus'],
  ['Echinocactus grusonii', 'Schwiegermutterstuhl', 'Golden barrel cactus', 'Asiento de suegra', 'Coussin de belle-mère', 21, 60, 'cactus', 'sun', 'dry', 'cactus', ['Kroenleinia grusonii']],
  ['Opuntia microdasys', 'Hasenohr-Kaktus', 'Bunny ears cactus', 'Nopal cegador', 'Oreilles de lapin', 14, 60, 'cactus', 'sun', 'dry', 'cactus', ['Ohrwaschelkaktus', 'Gold-Ohrenkaktus', 'Goldohrenkaktus', 'Hasenohrkaktus', 'Goldopuntie']],
  ['Opuntia', 'Feigenkaktus', 'Prickly pear', 'Nopal', 'Figuier de Barbarie', 21, 60, 'cactus', 'sun', 'dry', 'cactus'],
  ['Rhipsalis', 'Korallenkaktus', 'Mistletoe cactus', 'Rhipsalis', 'Rhipsalis', 7, 30, 'cactus', 'bright', 'moderate', 'cactus', ['Binsenkaktus', 'Rutenkaktus']],
  ['Epiphyllum', 'Blattkaktus', 'Orchid cactus', 'Epiphyllum', 'Épiphyllum', 7, 30, 'cactus', 'bright', 'moderate', 'bloom', ['Disocactus']],
  ['Hatiora gaertneri', 'Osterkaktus', 'Easter cactus', 'Cactus de Pascua', 'Cactus de Pâques', 7, 30, 'cactus', 'bright', 'moderate', 'bloom', ['Rhipsalidopsis gaertneri', 'Schlumbergera gaertneri']],
  ['Cactaceae', 'Kaktus', 'Cactus', 'Cactus', 'Cactus', 21, 60, 'cactus', 'sun', 'dry', 'cactus'],
  // Kübel- und Balkonpflanzen
  ['Citrus limon', 'Zitronenbaum', 'Lemon tree', 'Limonero', 'Citronnier', 4, 14, 'lemon', 'sun', 'moderate', 'citrus'],
  ['Citrus', 'Zitruspflanze', 'Citrus', 'Cítrico', 'Agrume', 5, 14, 'lemon', 'sun', 'moderate', 'citrus'],
  ['Olea europaea', 'Olivenbaum', 'Olive tree', 'Olivo', 'Olivier', 7, 30, 'generic', 'sun', 'moderate', 'green'],
  ['Coffea arabica', 'Kaffeepflanze', 'Coffee plant', 'Cafeto', 'Caféier', 7, 21, 'generic', 'bright', 'moist', 'green'],
  ['Pelargonium', 'Geranie', 'Geranium', 'Geranio', 'Géranium', 3, 14, 'orchid', 'sun', 'moderate', 'bloom'],
  ['Rosa', 'Rose', 'Rose', 'Rosal', 'Rosier', 3, 14, 'orchid', 'sun', 'moderate', 'bloom'],
  ['Hydrangea macrophylla', 'Hortensie', 'Hydrangea', 'Hortensia', 'Hortensia', 2, 14, 'orchid', 'partial', 'moist', 'bloom'],
  ['Lavandula', 'Lavendel', 'Lavender', 'Lavanda', 'Lavande', 7, 30, 'herb', 'sun', 'dry', 'herb'],
  ['Solanum lycopersicum', 'Tomate', 'Tomato', 'Tomate', 'Tomate', 1, 7, 'herb', 'sun', 'moist', 'veg'],
  ['Capsicum', 'Chili', 'Chilli pepper', 'Guindilla', 'Piment', 2, 14, 'herb', 'sun', 'moderate', 'veg'],
  ['Fragaria × ananassa', 'Erdbeere', 'Strawberry', 'Fresa', 'Fraisier', 2, 14, 'herb', 'sun', 'moist', 'veg', ['Fragaria']],
  // Kräuter
  ['Ocimum basilicum', 'Basilikum', 'Basil', 'Albahaca', 'Basilic', 2, 14, 'herb', 'sun', 'moist', 'herb'],
  ['Mentha', 'Minze', 'Mint', 'Menta', 'Menthe', 2, 21, 'herb', 'partial', 'moist', 'herb'],
  ['Petroselinum crispum', 'Petersilie', 'Parsley', 'Perejil', 'Persil', 3, 21, 'herb', 'partial', 'moist', 'herb'],
  ['Salvia rosmarinus', 'Rosmarin', 'Rosemary', 'Romero', 'Romarin', 7, 30, 'herb', 'sun', 'dry', 'herb', ['Rosmarinus officinalis']],
  ['Thymus vulgaris', 'Thymian', 'Thyme', 'Tomillo', 'Thym', 7, 30, 'herb', 'sun', 'dry', 'herb'],
  ['Salvia officinalis', 'Salbei', 'Sage', 'Salvia', 'Sauge', 5, 30, 'herb', 'sun', 'dry', 'herb'],
  ['Allium schoenoprasum', 'Schnittlauch', 'Chives', 'Cebollino', 'Ciboulette', 3, 21, 'herb', 'partial', 'moist', 'herb'],
  ['Coriandrum sativum', 'Koriander', 'Coriander', 'Cilantro', 'Coriandre', 3, 21, 'herb', 'sun', 'moderate', 'herb'],
  ['Origanum vulgare', 'Oregano', 'Oregano', 'Orégano', 'Origan', 5, 30, 'herb', 'sun', 'dry', 'herb'],
  ['Melissa officinalis', 'Zitronenmelisse', 'Lemon balm', 'Melisa', 'Mélisse', 3, 21, 'herb', 'partial', 'moist', 'herb'],
  ['Anethum graveolens', 'Dill', 'Dill', 'Eneldo', 'Aneth', 2, 21, 'herb', 'sun', 'moist', 'herb'],
  ['Cymbopogon citratus', 'Zitronengras', 'Lemongrass', 'Hierba limón', 'Citronnelle', 3, 14, 'herb', 'sun', 'moist', 'herb'],
  ['Laurus nobilis', 'Lorbeer', 'Bay laurel', 'Laurel', 'Laurier-sauce', 5, 30, 'herb', 'sun', 'moderate', 'herb'],
  // Weitere Grünpflanzen
  ['Schefflera', 'Strahlenaralie', 'Umbrella tree', 'Cheflera', 'Schefflera', 7, 30, 'generic', 'bright', 'moderate', 'green', ['Heptapleurum']],
  ['Aspidistra elatior', 'Schusterpalme', 'Cast-iron plant', 'Aspidistra', 'Aspidistra', 10, 30, 'generic', 'shade', 'moderate', 'green'],
  ['Asplenium nidus', 'Nestfarn', 'Bird’s nest fern', 'Nido de ave', 'Fougère nid d’oiseau', 5, 30, 'generic', 'partial', 'moist', 'green'],
  ['Asparagus setaceus', 'Zierspargel', 'Asparagus fern', 'Esparraguera', 'Asperge plumeuse', 5, 30, 'generic', 'partial', 'moist', 'green', ['Asparagus plumosus']],
  ['Beaucarnea recurvata', 'Elefantenfuss', 'Ponytail palm', 'Pata de elefante', 'Pied d’éléphant', 21, 60, 'generic', 'sun', 'dry', 'cactus'],
  ['Pachira aquatica', 'Glückskastanie', 'Money tree', 'Pachira', 'Châtaignier de Guyane', 10, 30, 'generic', 'bright', 'moderate', 'green', ['Pachira glabra']],
  ['Dracaena sanderiana', 'Glücksbambus', 'Lucky bamboo', 'Bambú de la suerte', 'Bambou de la chance', 7, 60, 'herb', 'partial', 'moist', 'green'],
  ['Rhapis excelsa', 'Steckenpalme', 'Lady palm', 'Palmera bambú', 'Palmier bambou', 7, 30, 'generic', 'partial', 'moderate', 'green'],
  ['Cycas revoluta', 'Palmfarn', 'Sago palm', 'Cica', 'Cycas', 14, 60, 'generic', 'bright', 'dry', 'green'],
  ['Syngonium podophyllum', 'Purpurtute', 'Arrowhead plant', 'Singonio', 'Syngonium', 7, 30, 'pothos', 'partial', 'moderate', 'green'],
  ['Scindapsus pictus', 'Satin-Efeutute', 'Satin pothos', 'Potos plateado', 'Scindapsus argenté', 10, 30, 'pothos', 'partial', 'moderate', 'green'],
  ['Ficus pumila', 'Kletterfeige', 'Creeping fig', 'Ficus trepador', 'Figuier rampant', 5, 30, 'pothos', 'partial', 'moist', 'green'],
  ['Fittonia', 'Silbernetzblatt', 'Nerve plant', 'Fitonia', 'Fittonia', 3, 30, 'generic', 'partial', 'moist', 'green'],
  ['Codiaeum variegatum', 'Wunderstrauch', 'Croton', 'Crotón', 'Croton', 5, 21, 'generic', 'bright', 'moist', 'green'],
  ['Hoya', 'Wachsblume', 'Wax plant', 'Flor de cera', 'Fleur de porcelaine', 10, 30, 'pothos', 'bright', 'dry', 'bloom'],
  // Weitere Blühpflanzen
  ['Cyclamen persicum', 'Alpenveilchen', 'Cyclamen', 'Ciclamen', 'Cyclamen', 5, 14, 'orchid', 'bright', 'moderate', 'bloom', ['Cyclamen']],
  ['Clivia miniata', 'Klivie', 'Bush lily', 'Clivia', 'Clivia', 10, 21, 'orchid', 'bright', 'moderate', 'bloom'],
  ['Zantedeschia', 'Zimmercalla', 'Calla lily', 'Cala', 'Calla', 4, 14, 'orchid', 'bright', 'moist', 'bloom'],
  ['Hippeastrum', 'Amaryllis', 'Amaryllis', 'Amarilis', 'Amaryllis', 7, 14, 'orchid', 'bright', 'moderate', 'bloom'],
  ['Guzmania', 'Guzmanie', 'Guzmania', 'Guzmania', 'Guzmania', 7, 30, 'orchid', 'bright', 'moderate', 'bloom'],
  ['Dendrobium', 'Traubenorchidee', 'Dendrobium orchid', 'Dendrobium', 'Dendrobium', 7, 21, 'orchid', 'bright', 'orchid', 'orchid'],
  ['Euphorbia milii', 'Christusdorn', 'Crown of thorns', 'Corona de Cristo', 'Épine du Christ', 10, 30, 'cactus', 'sun', 'dry', 'cactus'],
  // Weitere Sukkulenten
  ['Agave', 'Agave', 'Agave', 'Agave', 'Agave', 21, 60, 'aloe', 'sun', 'dry', 'cactus'],
  ['Gasteria', 'Gasterie', 'Gasteria', 'Gasteria', 'Gastéria', 14, 60, 'aloe', 'bright', 'dry', 'cactus'],
  ['Sedum', 'Fetthenne', 'Stonecrop', 'Uña de gato', 'Orpin', 14, 60, 'aloe', 'sun', 'dry', 'cactus'],
  ['Lithops', 'Lebende Steine', 'Living stones', 'Piedras vivas', 'Plante caillou', 30, 0, 'cactus', 'sun', 'dry', 'cactus'],
  // Weitere Kübel- und Balkonpflanzen, Gemüse
  ['Bougainvillea', 'Bougainvillea', 'Bougainvillea', 'Buganvilla', 'Bougainvillier', 4, 14, 'orchid', 'sun', 'moderate', 'bloom'],
  ['Nerium oleander', 'Oleander', 'Oleander', 'Adelfa', 'Laurier-rose', 2, 14, 'orchid', 'sun', 'moist', 'bloom'],
  ['Fuchsia', 'Fuchsie', 'Fuchsia', 'Fucsia', 'Fuchsia', 2, 14, 'orchid', 'partial', 'moist', 'bloom'],
  ['Petunia', 'Petunie', 'Petunia', 'Petunia', 'Pétunia', 1, 7, 'orchid', 'sun', 'moist', 'bloom', ['Calibrachoa']],
  ['Lactuca sativa', 'Salat', 'Lettuce', 'Lechuga', 'Laitue', 1, 14, 'herb', 'partial', 'moist', 'veg'],
  ['Cucumis sativus', 'Gurke', 'Cucumber', 'Pepino', 'Concombre', 1, 7, 'herb', 'sun', 'moist', 'veg'],
  ['Cucurbita pepo', 'Zucchini', 'Courgette', 'Calabacín', 'Courgette', 1, 7, 'herb', 'sun', 'moist', 'veg']
].map(([sci, de, en, es, fr, water, feed, icon, light, wat, fert, syn]) => ({ sci, names: { de, en, es, fr }, water, feed, icon, light, wat, fert, syn: syn || [] }));

// Rückfall für Arten, die nicht in CARE stehen: allgemeine Tipps nach Pflanzenfamilie (aus der Foto-Erkennung)
// [Standort, Giessart, Dünger]
const CARE_FAMILY = {
  Araceae: ['bright', 'moderate', 'green'], Moraceae: ['bright', 'moderate', 'green'], Arecaceae: ['partial', 'moderate', 'green'],
  Asparagaceae: ['partial', 'moderate', 'green'], Marantaceae: ['partial', 'moist', 'green'], Piperaceae: ['partial', 'dry', 'green'],
  Urticaceae: ['bright', 'moderate', 'green'], Commelinaceae: ['bright', 'moderate', 'green'], Araliaceae: ['bright', 'moderate', 'green'],
  Acanthaceae: ['partial', 'moist', 'green'], Polypodiaceae: ['partial', 'moist', 'green'], Nephrolepidaceae: ['partial', 'moist', 'green'],
  Aspleniaceae: ['partial', 'moist', 'green'], Pteridaceae: ['partial', 'moist', 'green'], Dryopteridaceae: ['partial', 'moist', 'green'],
  Cactaceae: ['sun', 'dry', 'cactus'], Crassulaceae: ['sun', 'dry', 'cactus'], Asphodelaceae: ['sun', 'dry', 'cactus'], Aizoaceae: ['sun', 'dry', 'cactus'],
  Orchidaceae: ['bright', 'orchid', 'orchid'], Bromeliaceae: ['bright', 'moderate', 'bloom'], Gesneriaceae: ['bright', 'moderate', 'bloom'],
  Begoniaceae: ['bright', 'moderate', 'bloom'], Geraniaceae: ['sun', 'moderate', 'bloom'], Rosaceae: ['sun', 'moderate', 'bloom'],
  Malvaceae: ['sun', 'moist', 'bloom'], Strelitziaceae: ['sun', 'moderate', 'bloom'], Apocynaceae: ['bright', 'dry', 'bloom'],
  Rutaceae: ['sun', 'moderate', 'citrus'], Lamiaceae: ['sun', 'moderate', 'herb'], Apiaceae: ['partial', 'moist', 'herb'],
  Solanaceae: ['sun', 'moist', 'veg'], Cucurbitaceae: ['sun', 'moist', 'veg'],
  Euphorbiaceae: ['sun', 'dry', 'cactus'], Amaryllidaceae: ['bright', 'moderate', 'bloom'], Liliaceae: ['bright', 'moderate', 'bloom'],
  Iridaceae: ['sun', 'moderate', 'bloom'], Asteraceae: ['sun', 'moderate', 'bloom'], Ericaceae: ['partial', 'moist', 'bloom'],
  Primulaceae: ['bright', 'moderate', 'bloom'], Onagraceae: ['partial', 'moist', 'bloom'], Nyctaginaceae: ['sun', 'moderate', 'bloom'],
  Hydrangeaceae: ['partial', 'moist', 'bloom'], Ranunculaceae: ['partial', 'moderate', 'bloom'], Plantaginaceae: ['sun', 'moderate', 'bloom'],
  Oleaceae: ['sun', 'moderate', 'green'], Myrtaceae: ['sun', 'moderate', 'green'], Fabaceae: ['sun', 'moderate', 'green'], Lauraceae: ['sun', 'moderate', 'green'],
  Oxalidaceae: ['bright', 'moderate', 'green'], Zingiberaceae: ['partial', 'moist', 'green'], Musaceae: ['bright', 'moist', 'green'],
  Poaceae: ['sun', 'moist', 'green'], Cyperaceae: ['partial', 'moist', 'green'], Selaginellaceae: ['partial', 'moist', 'green'],
  Zamiaceae: ['bright', 'dry', 'green'], Cycadaceae: ['bright', 'dry', 'green'], Polygonaceae: ['sun', 'moist', 'veg'],
  Brassicaceae: ['partial', 'moist', 'veg'], Amaranthaceae: ['sun', 'moist', 'veg']
};
// Grundregeln, wenn weder Art noch Familie bekannt sind
const CARE_GENERAL = ['bright', 'moderate', 'green'];

// Draussen: [verträgt Kälte bis °C (kurzzeitig), Winter: inside | cool | cover | hardy | annual]
// inside = Zimmerpflanze, nur im Sommer draussen; cool = hell und kühl überwintern (5–12 °C);
// cover = bleibt draussen mit Schutz; hardy = winterhart; annual = einjährig, lebt eine Saison
const COLD = {
  'Monstera deliciosa': [12, 'inside'], 'Epipremnum aureum': [15, 'inside'], 'Philodendron': [12, 'inside'], 'Ficus elastica': [10, 'inside'],
  'Ficus lyrata': [12, 'inside'], 'Ficus benjamina': [12, 'inside'], 'Dracaena trifasciata': [10, 'inside'], 'Zamioculcas zamiifolia': [12, 'inside'],
  'Dracaena': [12, 'inside'], 'Chlorophytum comosum': [8, 'inside'], 'Spathiphyllum': [15, 'inside'], 'Goeppertia': [16, 'inside'],
  'Maranta leuconeura': [15, 'inside'], 'Yucca': [5, 'cool'], 'Chamaedorea elegans': [12, 'inside'], 'Dypsis lutescens': [15, 'inside'],
  'Howea forsteriana': [10, 'inside'], 'Strelitzia': [5, 'cool'], 'Pilea peperomioides': [10, 'inside'], 'Peperomia': [12, 'inside'],
  'Hedera helix': [-15, 'hardy'], 'Aglaonema': [15, 'inside'], 'Dieffenbachia': [15, 'inside'], 'Alocasia': [15, 'inside'],
  'Tradescantia': [10, 'inside'], 'Ceropegia woodii': [10, 'inside'], 'Curio rowleyanus': [8, 'inside'], 'Nephrolepis exaltata': [12, 'inside'],
  'Phalaenopsis': [15, 'inside'], 'Anthurium': [15, 'inside'], 'Begonia': [12, 'inside'], 'Saintpaulia': [16, 'inside'],
  'Hibiscus rosa-sinensis': [10, 'cool'], 'Euphorbia pulcherrima': [12, 'inside'], 'Schlumbergera': [10, 'inside'], 'Rhipsalis': [10, 'inside'],
  'Epiphyllum': [8, 'cool'], 'Hatiora gaertneri': [8, 'cool'], 'Aloe vera': [5, 'cool'], 'Crassula ovata': [5, 'cool'],
  'Echeveria': [3, 'cool'], 'Haworthiopsis': [5, 'cool'], 'Kalanchoe blossfeldiana': [10, 'inside'], 'Echinocactus grusonii': [5, 'cool'],
  'Opuntia microdasys': [5, 'cool'], 'Opuntia': [-5, 'cover'], 'Cactaceae': [5, 'cool'], 'Citrus limon': [3, 'cool'], 'Citrus': [2, 'cool'],
  'Olea europaea': [-7, 'cover'], 'Coffea arabica': [12, 'inside'], 'Pelargonium': [2, 'cool'], 'Rosa': [-20, 'hardy'],
  'Hydrangea macrophylla': [-15, 'hardy'], 'Lavandula': [-15, 'hardy'], 'Solanum lycopersicum': [8, 'annual'], 'Capsicum': [10, 'annual'],
  'Fragaria × ananassa': [-15, 'hardy'], 'Ocimum basilicum': [10, 'annual'], 'Mentha': [-20, 'hardy'], 'Petroselinum crispum': [-10, 'hardy'],
  'Salvia rosmarinus': [-8, 'cover'], 'Thymus vulgaris': [-15, 'hardy'], 'Salvia officinalis': [-15, 'hardy'], 'Allium schoenoprasum': [-20, 'hardy'],
  'Coriandrum sativum': [-5, 'annual'], 'Origanum vulgare': [-15, 'hardy'], 'Melissa officinalis': [-15, 'hardy'], 'Anethum graveolens': [0, 'annual'],
  'Cymbopogon citratus': [8, 'cool'], 'Laurus nobilis': [-5, 'cover'], 'Schefflera': [12, 'inside'], 'Aspidistra elatior': [5, 'inside'],
  'Asplenium nidus': [15, 'inside'], 'Asparagus setaceus': [10, 'inside'], 'Beaucarnea recurvata': [8, 'inside'], 'Pachira aquatica': [12, 'inside'],
  'Dracaena sanderiana': [15, 'inside'], 'Rhapis excelsa': [5, 'cool'], 'Cycas revoluta': [-3, 'cool'], 'Syngonium podophyllum': [15, 'inside'],
  'Scindapsus pictus': [15, 'inside'], 'Ficus pumila': [5, 'inside'], 'Fittonia': [16, 'inside'], 'Codiaeum variegatum': [15, 'inside'],
  'Hoya': [12, 'inside'], 'Cyclamen persicum': [5, 'cool'], 'Clivia miniata': [8, 'cool'], 'Zantedeschia': [5, 'cool'],
  'Hippeastrum': [10, 'inside'], 'Guzmania': [15, 'inside'], 'Dendrobium': [12, 'inside'], 'Euphorbia milii': [10, 'inside'],
  'Agave': [-5, 'cover'], 'Gasteria': [5, 'cool'], 'Sedum': [-20, 'hardy'], 'Lithops': [5, 'cool'],
  'Bougainvillea': [5, 'cool'], 'Nerium oleander': [-3, 'cool'], 'Fuchsia': [2, 'cool'], 'Petunia': [3, 'annual'],
  'Lactuca sativa': [-2, 'annual'], 'Cucumis sativus': [10, 'annual'], 'Cucurbita pepo': [8, 'annual']
};
// Rückfall nach Familie; sonst [10, 'inside'] (lieber zu früh reinholen als erfrieren lassen)
const COLD_FAMILY = {
  Cactaceae: [5, 'cool'], Crassulaceae: [5, 'cool'], Asphodelaceae: [5, 'cool'], Aizoaceae: [5, 'cool'], Rutaceae: [3, 'cool'],
  Lamiaceae: [-10, 'hardy'], Rosaceae: [-15, 'hardy'], Apiaceae: [-5, 'hardy'], Oleaceae: [-5, 'cover'], Lauraceae: [-5, 'cover'],
  Solanaceae: [10, 'annual'], Cucurbitaceae: [10, 'annual'], Brassicaceae: [-5, 'annual'], Asteraceae: [0, 'annual'],
  Geraniaceae: [2, 'cool'], Onagraceae: [2, 'cool'], Nyctaginaceae: [5, 'cool'], Hydrangeaceae: [-15, 'hardy'], Ericaceae: [-15, 'hardy']
};
const COLD_DEFAULT = [10, 'inside'];
// Winterblüher: im Winter weiter düngen, halb so oft (sonst Winterpause beim Düngen)
const WINTER_BLOOM = ['Phalaenopsis', 'Dendrobium', 'Cyclamen persicum', 'Euphorbia pulcherrima', 'Saintpaulia', 'Anthurium', 'Hippeastrum', 'Schlumbergera'];
// Umtopfen: Topf alle n Jahre im Frühling (März bis Mai) prüfen, 0 = keine Erinnerung.
// Schnellwüchsige jedes Jahr, Kakteen, Sukkulenten und Pflanzen, die es eng mögen, alle 3 Jahre, die meisten alle 2; Einjährige nie.
const REPOT_FAST = ['Monstera deliciosa', 'Epipremnum aureum', 'Philodendron', 'Chlorophytum comosum', 'Pilea peperomioides', 'Syngonium podophyllum', 'Tradescantia', 'Alocasia', 'Mentha', 'Pelargonium', 'Hibiscus rosa-sinensis', 'Fuchsia'];
const REPOT_SLOW = ['Clivia miniata', 'Hoya', 'Hippeastrum', 'Schlumbergera', 'Hatiora gaertneri', 'Epiphyllum', 'Aspidistra elatior', 'Zamioculcas zamiifolia', 'Cycas revoluta', 'Beaucarnea recurvata'];
const REPOT_NEVER = ['Ocimum basilicum', 'Coriandrum sativum', 'Anethum graveolens', 'Petunia'];
const repotFor = c => !c ? 2 : c.fert === 'veg' || REPOT_NEVER.includes(c.sci) ? 0 : REPOT_FAST.includes(c.sci) ? 1
  : REPOT_SLOW.includes(c.sci) || c.fert === 'cactus' || c.wat === 'dry' ? 3 : 2;
// Besprühen: nur in der Heizperiode (Oktober bis März), wenn die Luft drinnen trocken ist. Tropische Pflanzen, die hohe Luftfeuchtigkeit
// mögen oder zu Spinnmilben neigen: alle 3 Tage. Nie: Kakteen, Sukkulenten, behaarte Blätter und Pflanzen, die zu Pilzbefall neigen.
const MIST = ['Goeppertia', 'Maranta leuconeura', 'Nephrolepis exaltata', 'Asplenium nidus', 'Alocasia', 'Fittonia', 'Anthurium', 'Guzmania', 'Phalaenopsis', 'Dendrobium',
  'Spathiphyllum', 'Codiaeum variegatum', 'Asparagus setaceus', 'Scindapsus pictus', 'Ficus pumila', 'Hedera helix', 'Dypsis lutescens', 'Chamaedorea elegans', 'Howea forsteriana', 'Rhapis excelsa', 'Calathea'];
const MIST_NEVER = ['Saintpaulia', 'Begonia', 'Cyclamen persicum', 'Kalanchoe blossfeldiana', 'Euphorbia pulcherrima', 'Rosa', 'Pelargonium'];
const mistFor = c => c && MIST.includes(c.sci) ? 3 : 0;
const mistNever = c => !!c && (MIST_NEVER.includes(c.sci) || c.fert === 'cactus' || c.wat === 'dry');
