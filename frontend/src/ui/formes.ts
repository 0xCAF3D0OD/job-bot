// Les tracés des icônes de ui/Icone.vue, au trait (viewBox 24 × 24). `rect` : x, y, largeur, hauteur, arrondi ;
// `plein` : la forme est remplie (les trois points du « ⋯ »).
export type Forme = { d?: string; circle?: [number, number, number]; rect?: [number, number, number, number, number]; plein?: boolean };
export type Formes = Record<string, Forme[]>;
