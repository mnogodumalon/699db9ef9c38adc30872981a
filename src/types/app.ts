// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface ArtikelEinstellen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    artikelname?: string;
    beschreibung?: string;
    preis?: number;
    zustand?: 'neu' | 'wie_neu' | 'sehr_gut' | 'gut' | 'akzeptabel' | 'defekt';
    kategorie?: 'elektronik' | 'moebel' | 'kleidung' | 'sport_freizeit' | 'haushalt' | 'garten' | 'fahrzeuge' | 'buecher_medien' | 'spielzeug' | 'sonstiges';
    fotos?: string;
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
  };
}

export const APP_IDS = {
  ARTIKEL_EINSTELLEN: '699db9e0307de5e64c70b708',
} as const;

// Helper Types for creating new records
export type CreateArtikelEinstellen = ArtikelEinstellen['fields'];