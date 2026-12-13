export type DifficulteQuiz = 'Facile' | 'Moyen' | 'Difficile';
export type ModeEvaluation = 'test' | 'examen';

export interface Reponse {
  id: string;
  texte: string;
}

export interface Question {
  id: string;
  enonce: string;
  choix: Reponse[]; // 4 choix par question
  bonneReponseId: string;
  explication?: string;
  indice?: string;
}

export interface Quiz {
  id: string;
  titre: string;
  categorie: string;
  difficulte: DifficulteQuiz;
  dureeParQuestion: number; // en secondes, optionnel si valeur par défaut dans le timer
  mode?: ModeEvaluation;
  questions: Question[]; // minimum 5 questions
}

export interface ReponseUtilisateur {
  questionId: string;
  reponseSelectionneeId: string | null;
  estCorrecte: boolean;
  enonce?: string;
  texteChoisi?: string | null;
  texteCorrect?: string;
  explication?: string;
}

export interface Resultat {
  id: string;
  quizId: string;
  quizTitre: string;
  pseudo?: string;
  etudiantId?: string;
  mode?: ModeEvaluation;
  score: number;
  total: number;
  tauxReussite: number;
  dureeUtilisee?: number;
  date: string;
  details: ReponseUtilisateur[];
}

export interface EntreeClassement {
  quizId: string;
  pseudo: string;
  score: number;
  total: number;
  date: string;
}
