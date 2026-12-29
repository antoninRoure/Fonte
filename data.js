// Exercices : id | nom | muscle | matériel | type | pas (kg) | figure | reps min | reps max | conseils
// type : p = poids × reps, c = poids du corps (lest possible), t = temps en secondes
const EX = `
couche-barre|Développé couché barre|Pectoraux|Barre|p|2.5|couche|6|10|Omoplates serrées et pieds bien au sol.|Descends la barre au bas des pectoraux.|Coudes à environ 45-60° du buste, pas en croix.
couche-halteres|Développé couché haltères|Pectoraux|Haltères|p|2|coucheh|8|12|Omoplates serrées contre le banc.|Descends jusqu'à sentir l'étirement, sans forcer.|Remonte sans cogner les haltères.
incline-halteres|Développé incliné haltères|Pectoraux|Haltères|p|2|incline|8|12|Banc à 30° environ.|Descends les haltères à hauteur du haut des pectoraux.|Garde les omoplates serrées.
incline-barre|Développé incliné barre|Pectoraux|Barre|p|2.5|incline|6|10|Banc à 30° environ.|La barre descend vers le haut des pectoraux.|Avant-bras verticaux en bas.
couche-smith|Développé couché Smith|Pectoraux|Smith|p|2.5|couche|8|12|Place le banc pour que la barre tombe au bas des pectoraux.|Omoplates serrées.|Contrôle la descente.
machine-pec|Développé machine convergente|Pectoraux|Machine|p|2.5|machinepec|8|12|Poignées à hauteur du milieu des pectoraux.|Dos collé au dossier.|Reviens lentement sans relâcher la tension.
pec-deck|Écarté machine (pec deck)|Pectoraux|Machine|p|2.5|ecarte|10|15|Coudes légèrement fléchis et fixes.|Pense à rapprocher les coudes, pas les mains.|Marque une seconde bras fermés.
ecarte-poulie|Écarté poulie vis-à-vis|Pectoraux|Poulie|p|2.5|ecarte|10|15|Buste légèrement penché.|Coudes fixes, mouvement en arc de cercle.|Ouvre jusqu'à l'étirement confortable.
pompes|Pompes|Pectoraux|Poids du corps|c|2.5|pompes|8|20|Corps aligné de la tête aux talons.|Descends la poitrine près du sol.|Trop dur ? Mains sur un banc.
dips|Dips|Pectoraux|Poids du corps|c|2.5|dips|6|12|Buste légèrement penché pour les pectoraux.|Descends jusqu'aux bras parallèles au sol.|Épaules basses, loin des oreilles.
tractions|Tractions|Dos|Poids du corps|c|2.5|traction|5|10|Pars bras tendus, épaules engagées.|Tire les coudes vers les côtes.|Descends en contrôlant.
tractions-assistees|Tractions assistées machine|Dos|Machine|p|-5|traction|8|12|Note ici la charge d'assistance de la machine.|Attention : progresser, c'est réduire cette charge.|Même trajet que la traction normale.
tirage-vertical|Tirage vertical|Dos|Poulie|p|2.5|tirage|8|12|Tire la barre vers le haut de la poitrine.|Coudes vers le bas, buste presque droit.|Remonte lentement, bras tendus.
tirage-neutre|Tirage vertical prise neutre|Dos|Poulie|p|2.5|tirage|8|12|Paumes face à face.|Sors la poitrine en tirant.|Pas d'élan avec le buste.
tirage-horizontal|Tirage horizontal poulie|Dos|Poulie|p|2.5|tirageh|8|12|Dos droit, genoux légèrement fléchis.|Tire vers le nombril en serrant les omoplates.|Laisse les épaules avancer au retour.
rowing-barre|Rowing barre|Dos|Barre|p|2.5|rowing|6|10|Buste penché, dos plat.|Tire la barre vers le nombril.|Gaine fort, pas d'à-coups.
rowing-haltere|Rowing haltère un bras|Dos|Haltères|p|2|rowinghalt|8|12|Une main en appui sur le banc, dos plat.|Tire le coude vers la hanche.|Fais le même nombre de reps de chaque côté.
rowing-machine|Rowing machine|Dos|Machine|p|2.5|tirageh|8|12|Poitrine contre l'appui si la machine en a un.|Serre les omoplates en fin de mouvement.|Retour lent.
pullover-haltere|Pull-over haltère|Dos|Haltères|p|2|pullover|10|15|Bras presque tendus.|Descends derrière la tête sans creuser le bas du dos.|Remonte au-dessus de la poitrine.
face-pull|Face pull|Épaules|Poulie|p|2.5|facepull|12|20|Corde à hauteur du visage.|Tire vers le front, coudes hauts.|Charge légère, mouvement propre.
militaire-barre|Développé militaire barre|Épaules|Barre|p|2.5|militaire|5|10|Fessiers et abdos serrés.|La barre passe près du visage.|Finis bras tendus, barre au-dessus de la tête.
epaules-halteres|Développé épaules haltères|Épaules|Haltères|p|2|presseep|8|12|Assis, dos calé.|Descends à hauteur des oreilles.|Ne creuse pas le bas du dos.
epaules-machine|Développé épaules machine|Épaules|Machine|p|2.5|presseep|8|12|Poignées à hauteur des épaules au départ.|Dos collé au dossier.|Ne verrouille pas brutalement les coudes.
elevations-laterales|Élévations latérales|Épaules|Haltères|p|1|laterales|12|20|Coudes légèrement fléchis.|Monte jusqu'à hauteur d'épaules.|Descente lente, sans élan.
elevations-poulie|Élévations latérales poulie|Épaules|Poulie|p|1.25|laterales|12|20|Un bras à la fois, poulie basse.|Pousse la main loin du corps.|Tension constante jusqu'en bas.
elevations-frontales|Élévations frontales|Épaules|Haltères|p|1|frontales|10|15|Monte jusqu'à l'horizontale.|Buste immobile.|Descends lentement.
oiseau|Oiseau haltères|Épaules|Haltères|p|1|oiseau|12|20|Buste penché en avant.|Ouvre les bras sur les côtés, coudes souples.|Charge légère, cherche l'arrière d'épaule.
oiseau-machine|Oiseau machine (pec deck inversé)|Épaules|Machine|p|2.5|ecarte|12|20|Poitrine contre le dossier.|Ouvre les bras vers l'arrière.|Ne hausse pas les épaules.
shrugs|Haussements d'épaules (shrugs)|Épaules|Haltères|p|2|shrug|10|15|Monte les épaules vers les oreilles.|Marque une pause en haut.|Bras relâchés, pas de rotation.
curl-halteres|Curl haltères|Biceps|Haltères|p|1|curl|8|12|Coudes fixes près du corps.|Pas d'élan avec le dos.|Descente en 2 à 3 secondes.
curl-marteau|Curl marteau|Biceps|Haltères|p|1|curl|8|12|Paumes face à face tout du long.|Coudes fixes.|Descente contrôlée.
curl-ez|Curl barre EZ|Biceps|Barre EZ|p|2.5|curl|8|12|Prends la partie inclinée de la barre.|Coudes fixes près du corps.|Buste immobile.
curl-poulie|Curl poulie basse|Biceps|Poulie|p|2.5|curl|10|15|Fais un pas en arrière pour garder la tension.|Coudes fixes.|Contracte une seconde en haut.
curl-pupitre|Curl pupitre|Biceps|Machine|p|2.5|pupitre|8|12|Bras bien à plat sur le pupitre.|Ne tends pas brutalement en bas.|Mouvement lent.
triceps-corde|Extension triceps corde|Triceps|Poulie|p|2.5|triceps|10|15|Coudes collés au corps.|Tends complètement les bras.|Seuls les avant-bras bougent.
triceps-barre|Extension triceps barre poulie|Triceps|Poulie|p|2.5|triceps|10|15|Coudes collés au corps.|Pousse jusqu'aux bras tendus.|Remonte lentement.
extension-nuque|Extension nuque|Triceps|Haltères|p|2|extnuque|10|15|Coudes pointés vers le haut.|Descends derrière la tête.|Gaine pour ne pas creuser le dos.
barre-front|Barre au front|Triceps|Barre EZ|p|2.5|barrefront|8|12|Bras verticaux et fixes.|Descends vers le front en pliant les coudes.|Charge modérée, contrôle total.
dips-machine|Dips machine|Triceps|Machine|p|5|dips|8|12|Dos collé au dossier.|Coudes près du corps.|Tends les bras sans hausser les épaules.
squat-barre|Squat barre|Jambes|Barre|p|2.5|squat|5|10|Barre sur les trapèzes, pas sur la nuque.|Genoux dans l'axe des pieds.|Descends aussi bas que ton dos reste neutre.
squat-smith|Squat Smith|Jambes|Smith|p|2.5|squat|8|12|Pieds légèrement en avant de la barre.|Dos droit, descente contrôlée.|Mets les sécurités.
squat-gobelet|Squat gobelet|Jambes|Haltères|p|2|gobelet|8|15|Haltère contre la poitrine.|Buste droit, coudes entre les genoux.|Talons au sol.
presse|Presse à cuisses|Jambes|Machine|p|5|presse|8|15|Bas du dos collé au siège.|Descends sans que le bassin décolle.|Ne verrouille pas les genoux.
hack-squat|Hack squat|Jambes|Machine|p|5|squat|8|12|Dos plaqué contre l'appui.|Pieds à largeur d'épaules.|Descente lente.
fentes|Fentes haltères|Jambes|Haltères|p|2|fente|8|12|Grand pas, buste droit.|Le genou arrière frôle le sol.|Pousse dans le talon avant.
squat-bulgare|Squat bulgare|Jambes|Haltères|p|2|bulgare|8|12|Pied arrière posé sur un banc.|Descends droit vers le bas.|Même nombre de reps par jambe.
leg-extension|Leg extension|Jambes|Machine|p|2.5|legext|10|15|Genoux alignés avec l'axe de la machine.|Tends complètement et marque une pause.|Descente lente.
leg-curl|Leg curl|Ischios|Machine|p|2.5|legcurl|10|15|Genoux alignés avec l'axe de la machine.|Ramène les talons sous toi.|Retour en 2 à 3 secondes.
souleve-terre|Soulevé de terre|Ischios|Barre|p|5|souleve|3|8|Barre contre les tibias, dos plat.|Pousse le sol avec les jambes.|Verrouille hanches et genoux ensemble.
souleve-roumain|Soulevé de terre roumain|Ischios|Barre|p|2.5|roumain|8|12|Genoux à peine fléchis.|Recule les fesses, barre près des jambes.|Arrête quand le dos veut s'arrondir.
roumain-halteres|Soulevé roumain haltères|Ischios|Haltères|p|2|roumain|8|12|Haltères le long des jambes.|Recule les fesses, dos plat.|Sens l'étirement derrière les cuisses.
hip-thrust|Hip thrust|Fessiers|Barre|p|5|hipthrust|8|12|Omoplates sur le banc, menton rentré.|Pousse dans les talons.|Serre les fessiers une seconde en haut.
abducteurs|Abducteurs machine|Fessiers|Machine|p|2.5|abducteurs|12|20|Dos collé au dossier.|Ouvre sans à-coup.|Retour lent.
adducteurs|Adducteurs machine|Jambes|Machine|p|2.5|adducteurs|12|20|Commence avec une ouverture confortable.|Serre lentement.|Contrôle l'ouverture.
mollets-debout|Mollets debout|Mollets|Machine|p|5|mollets|10|20|Avant du pied sur la marche.|Monte le plus haut possible.|Étire bien en bas.
lombaires|Extensions lombaires|Lombaires|Poids du corps|c|2.5|lombaires|10|15|Remonte jusqu'à l'alignement, pas plus.|Dos plat.|Mouvement lent.
planche|Planche|Abdos|Poids du corps|t|5|planche|30|60|Corps aligné, fessiers serrés.|Ne laisse pas tomber le bassin.|Respire normalement.
crunch|Crunch|Abdos|Poids du corps|c|2.5|crunch|12|20|Enroule le haut du dos, ne tire pas sur la nuque.|Le bas du dos reste au sol.|Expire en montant.
crunch-poulie|Crunch poulie|Abdos|Poulie|p|2.5|crunchpoulie|10|15|À genoux, hanches fixes.|Enroule la colonne vers le bas.|Ce sont les abdos qui tirent, pas les bras.
releve-jambes|Relevé de jambes suspendu|Abdos|Poids du corps|c|2.5|relevejambes|8|15|Pas de balancement.|Remonte le bassin en fin de mouvement.|Trop dur ? Plie les genoux.
swing-kettlebell|Swing kettlebell|Cross-training|Kettlebell|p|4|kettlebell|10|20|Le mouvement vient des hanches.|Dos plat, bras relâchés.|Serre les fessiers en haut.
thruster|Thruster|Cross-training|Barre|p|2.5|thruster|6|15|Squat complet, puis développé dans l'élan.|Coudes hauts en bas.|Un seul mouvement fluide.
box-jump|Box jump|Cross-training|Poids du corps|c|2.5|boxjump|5|12|Réception souple, pied entier sur la box.|Redescends en marchant.|Commence avec une box basse.
rameur|Rameur|Cross-training|Machine|t|30|rameur|60|300|Pousse d'abord avec les jambes.|Puis buste, puis bras.|Retour dans l'ordre inverse.`;
export const EXERCICES = Object.fromEntries(EX.trim().split('\n').map((l) => {
  const [id, nom, muscle, mat, type, pas, fig, min, max, ...conseils] = l.split('|');
  return [id, { id, nom, muscle, mat, type, pas: +pas, fig, min: +min, max: +max, conseils }];
}));
export const MUSCLES = ['Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Jambes', 'Ischios', 'Fessiers', 'Mollets', 'Abdos', 'Lombaires', 'Cross-training'];
export const MATERIEL = ['Barre', 'Barre EZ', 'Smith', 'Haltères', 'Poulie', 'Machine', 'Kettlebell', 'Poids du corps'];
export const MODELES = {
  Push: ['couche-halteres', 'incline-halteres', 'epaules-machine', 'elevations-laterales', 'triceps-corde'],
  Pull: ['tirage-vertical', 'tirage-horizontal', 'rowing-haltere', 'face-pull', 'curl-halteres'],
  Jambes: ['presse', 'souleve-roumain', 'leg-extension', 'leg-curl', 'mollets-debout'],
  Haut: ['couche-barre', 'rowing-machine', 'epaules-halteres', 'tirage-neutre', 'curl-marteau', 'triceps-corde'],
  Bas: ['squat-smith', 'hip-thrust', 'leg-curl', 'fentes', 'planche'],
  'Corps entier': ['presse', 'machine-pec', 'tirage-vertical', 'souleve-roumain', 'elevations-laterales', 'planche'],
};

// Aliments : nom | kcal | protéines | glucides | lipides (pour 100 g) | portion en g | libellé de la portion
const AL = `
Poulet, blanc cuit|155|30|0|3.5|120|1 filet
Poulet, cuisse cuite sans peau|180|25|0|8.5|100|1 cuisse
Dinde, escalope cuite|140|30|0|1.8|120|1 escalope
Bœuf haché 5 % cuit|155|26|0|5.5|100|1 steak
Bœuf haché 15 % cuit|235|25|0|15|100|1 steak
Steak de bœuf grillé|190|28|0|8|130|1 steak
Porc, filet mignon cuit|155|28|0|4.5|120|1 portion
Jambon blanc|115|20|1|3.5|40|1 tranche
Jambon cru|230|27|0.5|13|20|1 tranche
Lardons fumés|280|16|0.5|24|50|1 poignée
Saucisse de Toulouse cuite|280|18|1|23|120|1 saucisse
Merguez cuite|300|16|1.5|25|55|1 merguez
Saucisson sec|420|26|2|34|10|1 tranche
Saumon cuit|210|22|0|13.5|125|1 pavé
Saumon fumé|185|22|0.5|10.5|35|1 tranche
Cabillaud cuit|95|21|0|1|130|1 pavé
Thon au naturel|110|26|0|0.8|100|1 boîte
Sardines à l'huile égouttées|215|24|0|13|90|1 boîte
Maquereau en conserve|230|18|1|17|100|1 boîte
Crevettes cuites|95|21|0.3|0.9|80|1 portion
Œuf entier|142|12.5|0.5|10|55|1 œuf
Blanc d'œuf|48|10.5|0.8|0.1|33|1 blanc
Omelette nature|175|12|0.6|14|120|2 œufs
Tofu nature|140|14|2|8.5|100|1 portion
Seitan|140|25|5|2|100|1 portion
Riz blanc cuit|135|2.7|29|0.4|180|1 assiette
Riz blanc cru|350|7.5|78|0.8|70|1 portion
Riz complet cuit|125|2.8|25|1|180|1 assiette
Riz basmati cuit|130|3|28|0.4|180|1 assiette
Pâtes cuites|140|5|27|0.9|200|1 assiette
Pâtes crues|355|12.5|71|1.5|90|1 portion
Pâtes complètes cuites|135|5.5|25|1|200|1 assiette
Semoule cuite|145|5|29|0.6|180|1 assiette
Quinoa cuit|125|4.5|21|2|180|1 assiette
Boulgour cuit|110|3.8|21|0.5|180|1 assiette
Pommes de terre à l'eau|80|1.8|17|0.1|200|2 moyennes
Patate douce cuite|80|1.7|17|0.2|200|1 moyenne
Frites|290|3.8|36|14|150|1 portion
Purée de pommes de terre|95|2|14|3.2|200|1 assiette
Gnocchis cuits|160|4|34|0.6|200|1 assiette
Lentilles cuites|115|9|16.5|0.5|180|1 assiette
Pois chiches cuits|145|8.5|19|3|150|1 portion
Haricots rouges cuits|115|8.5|15|0.6|150|1 portion
Haricots blancs cuits|110|7.5|14|0.8|150|1 portion
Pain blanc, baguette|280|9|56|1.4|60|1/4 de baguette
Pain complet|245|9|43|2.5|40|1 tranche
Pain de mie|275|8|49|4|28|1 tranche
Wrap, tortilla de blé|305|8.5|50|7|62|1 tortilla
Biscottes|390|11|74|5|9|1 biscotte
Croissant|415|7.5|45|22|55|1 croissant
Pain au chocolat|420|7|46|23|65|1 pain au chocolat
Flocons d'avoine|370|13|59|7|50|1 bol
Muesli|375|9.5|63|8|50|1 bol
Céréales corn-flakes|375|7.5|83|1|35|1 bol
Céréales chocolatées|385|7|78|4|35|1 bol
Lait demi-écrémé|46|3.3|4.8|1.5|250|1 verre
Lait entier|65|3.2|4.7|3.6|250|1 verre
Boisson au soja nature|38|3.4|1.5|2|250|1 verre
Boisson à l'avoine|46|0.8|7|1.4|250|1 verre
Yaourt nature|55|4|5|1.5|125|1 pot
Yaourt grec|115|4.5|4.5|9|125|1 pot
Skyr nature|60|10.5|4|0.2|150|1 portion
Fromage blanc 0 %|48|7.5|4|0.1|100|1 portion
Fromage blanc 3 %|75|7.5|3.6|3|100|1 portion
Petit-suisse|115|9|3.5|7|60|1 petit-suisse
Emmental|380|28|0.3|29.5|30|1 portion
Comté|415|27|0.5|34|30|1 portion
Camembert|275|20|0.4|21.5|30|1 portion
Mozzarella|255|18|1.5|19.5|60|1/2 boule
Chèvre bûche|290|18|1.5|23.5|30|1 portion
Feta|270|15.5|1.5|22|40|1 portion
Parmesan|395|34|0.5|28|15|1 portion
Fromage râpé|375|27|1|29|30|1 poignée
Cottage cheese|100|12|3|4.5|100|1 portion
Crème fraîche 30 %|295|2.3|2.8|30|30|1 cuillère à soupe
Crème légère 15 %|165|2.7|4.5|15|30|1 cuillère à soupe
Beurre|745|0.7|0.6|82|10|1 noisette
Huile d'olive|900|0|0|100|10|1 cuillère à soupe
Huile de colza|900|0|0|100|10|1 cuillère à soupe
Mayonnaise|720|1.2|1.5|79|15|1 cuillère à soupe
Ketchup|105|1.3|23|0.2|15|1 cuillère à soupe
Moutarde|150|7|4|11|5|1 cuillère à café
Sauce tomate cuisinée|60|1.5|7|2.5|100|1 portion
Pesto|450|5|6|45|25|1 cuillère à soupe
Sauce soja|65|8|7|0.1|10|1 cuillère à soupe
Banane|90|1.1|20|0.3|120|1 banane
Pomme|54|0.3|12|0.2|150|1 pomme
Poire|55|0.4|12|0.2|150|1 poire
Orange|47|0.9|9|0.2|150|1 orange
Clémentine|48|0.8|10|0.2|70|1 clémentine
Kiwi|60|1.1|11|0.6|80|1 kiwi
Fraises|32|0.7|6|0.3|125|1 bol
Myrtilles|57|0.7|11|0.3|100|1 poignée
Raisin|70|0.7|16|0.3|100|1 petite grappe
Mangue|65|0.6|14|0.3|150|1/2 mangue
Ananas|52|0.5|11|0.2|120|1 tranche
Pêche|42|0.9|8.5|0.2|130|1 pêche
Dattes séchées|290|2.5|67|0.3|8|1 datte
Raisins secs|305|3|70|0.8|25|1 poignée
Compote sans sucre ajouté|52|0.3|11.5|0.2|100|1 gourde
Tomate|19|0.9|2.8|0.2|120|1 tomate
Carottes|38|0.7|6.8|0.2|100|1 carotte
Courgette cuite|18|1.1|2|0.3|150|1 portion
Brocoli cuit|30|2.8|2.5|0.5|150|1 portion
Haricots verts cuits|30|1.9|4|0.3|150|1 portion
Épinards cuits|25|3|1|0.5|150|1 portion
Petits pois cuits|80|5.5|10|0.6|150|1 portion
Champignons|23|2.5|1.5|0.4|100|1 portion
Poivron|28|0.9|4.6|0.3|120|1 poivron
Concombre|13|0.6|2|0.1|100|1 portion
Salade verte|15|1.2|1.5|0.2|50|1 bol
Oignon|40|1.1|7.5|0.2|80|1 oignon
Maïs doux|100|3|17|1.7|70|1 petite boîte
Avocat|190|1.7|1.8|19|80|1/2 avocat
Olives vertes|150|1.2|1|15.5|20|5 olives
Amandes|620|21|7.5|53|25|1 poignée
Noix|690|15|7|66|25|1 poignée
Noix de cajou|600|18|26|47|25|1 poignée
Cacahuètes grillées|610|26|13|50|25|1 poignée
Beurre de cacahuète|620|26|14|50|15|1 cuillère à soupe
Graines de chia|460|19|5|31|10|1 cuillère à soupe
Whey (protéine en poudre)|390|78|7|6|30|1 dose
Caséine en poudre|370|80|5|2|30|1 dose
Barre protéinée|360|33|33|11|50|1 barre
Miel|325|0.4|81|0|10|1 cuillère à café
Confiture|250|0.4|60|0.1|15|1 cuillère à café
Sucre|400|0|100|0|5|1 morceau
Pâte à tartiner|540|6|57|31|15|1 cuillère à soupe
Chocolat noir 70 %|570|8.5|34|43|10|1 carré
Chocolat au lait|545|7.5|57|31|10|1 carré
Biscuits petit-beurre|440|7.5|74|12|8|1 biscuit
Cookie|490|5.5|62|24|40|1 cookie
Glace vanille|200|3.5|23|10.5|60|1 boule
Chips|540|6|51|34|30|1 petit sachet
Pizza margherita|235|10|30|8|400|1 pizza
Quiche lorraine|300|10|21|19.5|150|1 part
Lasagnes bolognaise|140|7.5|12|6.5|300|1 assiette
Burger bœuf fromage|255|13|25|11.5|200|1 burger
Kebab en pain|215|12|20|9.5|350|1 kebab
Sushi saumon|165|7|25|3.5|35|1 pièce
Houmous|300|7|12|23|40|1 portion
Taboulé|165|4|22|6.5|150|1 portion
Soupe de légumes|35|0.9|5|1.2|250|1 bol
Jus d'orange|44|0.7|9.5|0.1|200|1 verre
Soda cola|42|0|10.5|0|330|1 canette
Bière blonde 5 %|43|0.4|3.3|0|250|1 demi
Vin rouge|83|0.1|0.3|0|125|1 verre
Café noir|2|0.2|0.2|0|150|1 tasse`;
export const ALIMENTS = AL.trim().split('\n').map((l) => {
  const [nom, k, p, g, l2, portion, lib] = l.split('|');
  return { id: 'b:' + nom, nom, k: +k, p: +p, g: +g, l: +l2, portion: +portion, lib };
});
