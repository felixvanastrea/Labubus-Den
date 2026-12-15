# Médecine dentaire S3: UM6SS FMD2 modules and matières (Abi's screenshot of the UM6SS programme, 15 December 2026).
# Each lecture: (id, title, professor, matière). FMD Hassan II teaches the same courses under other épreuves;
# their questions are placed in the UM6SS matière that covers them.
P_OR, P_ORB, P_APP = 'Odontologie restauratrice', 'Biomatériaux (Pr El Merini)', 'APP Odontologie restauratrice'
P_PF, P_PFB = 'Restauration coronaire unitaire fixée métallique', 'Biomatériaux (Pr Benfaida)'
P_HE, P_PH, P_OC = 'Histologie / embryologie dentaire et parodontale', 'Physiologie oro-faciale', 'Occlusodontie'
P_PT, P_EO, P_EN = 'Pathologie dentaire et parodontale', 'Écosystème oral', 'Pathologie endodontique'
MODULES = [
 ('embryo-radio-anatomie', 'Embryologie et radio anatomie crânio-facial', 'EA', [
   ('EA-01', 'Embryologie et développement crânio-facial', '', 'Embryologie et développement crânio-facial'),
   ('EA-02', 'Anatomie tête et cou', '', 'Anatomie tête et cou'),
   ('EA-03', 'Anatomie dentaire', '', 'Anatomie tête et cou')]),
 ('imagerie', 'Imagerie cranio-faciale et radioprotection', 'IM', [
   ('RX-01', 'Incidences radiologiques intra-orales', 'Pr Bouzoubaa', 'Imagerie crânio-faciale'),
   ('RX-02', 'Radioprotection', '', 'Radioprotection')]),
 ('histo-physio', 'Histologie et physiologie oro-faciale', 'HP', [
   ('HE-01', "Introduction et aspects morphologiques de l'odontogenèse", 'Pr Rhrich-Haddout', P_HE),
   ('HE-02', 'La dentinogenèse', 'Pr Rhrich-Haddout', P_HE), ('HE-03', "L'amélogenèse", 'Pr Rhrich-Haddout', P_HE),
   ('HE-04', 'La formation de la racine', 'Pr Rhrich-Haddout', P_HE), ('HE-05', "L'émail", 'Pr Rhrich-Haddout', P_HE),
   ('HE-06', 'La dentine', 'Pr Rhrich-Haddout', P_HE), ('HE-07', 'La pulpe', 'Pr Rhrich-Haddout', P_HE),
   ('HE-08', 'La gencive', 'Pr Rhrich-Haddout', P_HE),
   ('HE-09', 'Le parodonte : os alvéolaire, cément, desmodonte', 'Pr Sidqui', P_HE),
   ('PH-01', 'La cinématique mandibulaire', 'Pr Boujoual', P_PH), ('PH-02', 'La mastication', 'Pr Boujoual', P_PH),
   ('PH-03', 'La gustation', 'Pr Boujoual', P_PH), ('PH-04', 'La salivation', 'Pr Boujoual', P_PH),
   ('PH-05', 'La déglutition', 'Pr Boujoual', P_PH), ('PH-06', 'La douleur oro-faciale', '', P_PH),
   ('OC-01', "Introduction à l'occlusodontie", 'Pr Jouhadi, Pr Benazouz', P_OC),
   ('OC-02', "L'appareil manducateur", 'Pr Jouhadi, Pr Benazouz', P_OC),
   ('OC-03', 'Agencement intra-arcade', 'Pr Moussaoui', P_OC), ('OC-04', 'OIM et agencement inter-arcades', 'Pr Moussaoui', P_OC)]),
 ('pathologies', 'Pathologies dentaires et parodontales', 'PT', [
   ('PT-01', 'La carie dentaire', 'Pr Dakkaki', P_PT), ('PT-02', 'Les lésions non carieuses', 'Pr Karami', P_PT),
   ('PT-03', 'Éléments de diagnostic', 'Pr Karami', P_PT), ('PT-04', 'La perméabilité amélo-dentinaire', 'Pr Karami', P_PT),
   ('PT-05', 'Les caries corono-radiculaires', 'Pr Karami', P_PT),
   ('EO-01', 'La salive et le fluide gingival', 'Pr Sidqui', P_EO),
   ('EO-02', 'La flore buccale et le biofilm dentaire', 'Pr Rochd', P_EO),
   ('EO-03', 'Pathologies liées au biofilm : carie, parodontite, halitose', 'Pr Rochd', P_EO),
   ('PT-06', 'Pathologie endodontique', '', P_EN)]),
 ('restaurations-fixees', 'Biomatériaux et restaurations unitaires fixées métalliques', 'PF', [
   ('PF-01', 'Introduction à la prothèse conjointe', 'Pr Chafii', P_PF), ('PF-02', 'Principes de préparation en prothèse fixe unitaire', 'Pr Chafii', P_PF),
   ('PF-03', 'La chaîne de fonderie', 'Pr Chafii', P_PF), ('PF-04', 'La couronne coulée', 'Pr Chafii', P_PF),
   ('PF-05', 'Introduction aux biomatériaux', 'Pr Benfaida', P_PFB), ('PF-06', 'Les plâtres dentaires', 'Pr Benfaida', P_PFB),
   ('PF-07', 'Les cires', 'Pr Benfaida', P_PFB), ('PF-08', 'Les revêtements', 'Pr Benfaida', P_PFB),
   ('PF-09', 'Les alliages en prothèse', 'Pr Benfaida', P_PFB), ('PF-10', 'Les résines', 'Pr Benfaida', P_PFB)]),
 ('restaurations-posterieures', 'Biomatériaux et restaurations coronaires postérieures', 'OR', [
   ('OR-01', 'Les composites', 'Pr El Merini', P_ORB), ('OR-02', 'Les amalgames dentaires', 'Pr El Merini', P_ORB),
   ('OR-03', "L'hydroxyde de calcium", 'Pr El Merini', P_ORB), ('OR-04', "L'oxyde de zinc eugénol", 'Pr El Merini', P_ORB),
   ('OR-05', 'Les ciments verres ionomères', 'Pr El Merini', P_ORB), ('OR-06', 'Les silicates de calcium', 'Pr El Merini', P_ORB),
   ('OR-07', 'Évolution des concepts et préparation cavitaire pour amalgame', 'Pr Laslami', P_OR),
   ('OR-08', 'Principes de préparation cavitaire pour composite', 'Pr Laslami', P_OR),
   ('OR-09', 'Les protections dentino-pulpaires', 'Pr Laslami', P_OR),
   ('OR-10', 'Obturation directe postérieure aux composites', 'Pr Laslami', P_OR),
   ('OR-11', 'Instrumentation et découverte de la dent', '', P_APP),
   ('OR-12', 'Processus carieux et classification des lésions carieuses', '', P_APP),
   ('OR-13', 'Champ opératoire et matriçage', '', P_APP)]),
 ('art-histoire', 'Art, culture et histoire de la médecine dentaire', 'AH', [
   ('AH-01', 'Histoire de la médecine dentaire', '', 'Histoire de la médecine dentaire')]),
]
