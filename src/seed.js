// Quêtes de départ : les corvées du foyer, posées une seule fois dans une base vide.
// Format : [id, titre, type, taille, tous les n jours, jours de la semaine (1 = lundi), zone de la pièce, catégorie]
const ROWS = [
  ['vaisselle', 'Lave-vaisselle et cuisine', 'daily', 'M', 1, [], 'vaisselle', 'cuisine'],
  ['jouets', 'Rangement des jouets', 'daily', 'S', 1, [], 'jouets', 'rangement'],
  ['lessive', 'Lessive', 'rec', 'M', 1, [1, 3, 5], 'linge', 'linge'],
  ['plier', 'Plier et ranger le linge', 'rec', 'M', 1, [1, 3, 5], 'linge', 'linge'],
  ['aspi', 'Aspirateur', 'rec', 'L', 1, [1], 'sol', 'menage'],
  ['sdb', 'Salle de bain et toilettes', 'rec', 'L', 1, [2], 'aucune', 'menage'],
  ['menus', 'Menus de la semaine et liste de courses', 'rec', 'M', 1, [2], 'aucune', 'courses'],
  ['courses', 'Courses', 'rec', 'L', 1, [3], 'courses', 'courses'],
  ['serp', 'Serpillière', 'rec', 'L', 1, [4], 'sol', 'menage'],
  ['draps', 'Changer les draps', 'rec', 'M', 14, [], 'aucune', 'linge'],
  ['frigo', 'Nettoyer le frigo', 'rec', 'L', 30, [], 'frigo', 'cuisine'],
  ['poub', 'Sortir les poubelles et le tri', 'rec', 'S', 3, [], 'poubelles', 'menage'],
  ['plantes', 'Arroser les plantes', 'rec', 'S', 7, [], 'plantes', 'menage'],
];

export function seedQuests() {
  const q = Object.fromEntries(ROWS.map(([id, t, type, sz, every, wd, z, c], ord) => [id, { t, type, sz, every, wd, z, c, ord }]));
  q.buffet = {
    t: 'Désencombrer le buffet', type: 'main', sz: 'XL', wd: [], z: 'buffet', c: 'rangement', ord: ROWS.length,
    steps: [
      { t: 'Trier les papiers', d: false },
      { t: 'Trouver une place aux jouets et aux sacs', d: false },
      { t: "Ne garder qu'une ou deux décos", d: false },
    ],
  };
  q.vetements = { t: 'Trier les vêtements trop petits des enfants', type: 'side', sz: 'L', wd: [], z: 'aucune', c: 'enfants', ord: ROWS.length + 1 };
  return q;
}
