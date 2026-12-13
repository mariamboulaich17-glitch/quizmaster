// Modèles du passage de quiz (membre 2). Les quiz enregistrés sont dans quiz.model.ts.
export type ModeQuiz = 'entrainement' | 'examen';
export type ModeChrono = 'global' | 'question';
export type EtatSegment = 'vide' | 'repondue' | 'marquee' | 'correcte' | 'incorrecte' | 'ignoree';

export interface Question {
  id: number;
  texte: string;
  options: string[];
  indexBonneReponse: number;
  explication?: string; // affichée dans la correction
}

export interface Quiz {
  id: string;
  titre: string;
  categorie?: string;
  dureeSecondes: number; // durée totale
  questions: Question[];
}

/** Question après mélange (indexBonneReponse recalculé) */
export type QuestionSession = Question;

export interface ParametresSession {
  mode: ModeQuiz;
  chrono: ModeChrono;
  secondesParQuestion: number;
  melangerQuestions: boolean;
  melangerOptions: boolean;
  questionIds: number[] | null; // sous-ensemble (ex. « refaire les erreurs »)
}

export interface Jokers {
  cinquante: number;
  passer: number;
  temps: number;
}

export interface Badge {
  code: string;
  icone: string;
  libelle: string;
}

export interface DetailReponse {
  questionId: number;
  texte: string;
  options: string[];
  indexBonneReponse: number;
  indexChoisi: number | null; // null = sans réponse
  explication?: string;
  tempsSecondes: number;
  points: number;
  marquee: boolean;
  jokerCinquante: boolean;
}

export interface ResultatQuiz {
  quizId: string;
  titre: string;
  score: number;
  total: number;
  points: number;
  pointsMax: number;
  serieMax: number;
  dureeUtilisee: number; // secondes (pauses exclues)
  date: string; // ISO
  mode: ModeQuiz;
  params: ParametresSession;
  jokersUtilises: number;
  sortiesOnglet: number;
  badges: Badge[];
  details: DetailReponse[];
}
