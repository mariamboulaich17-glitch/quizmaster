export type DifficulteQuiz = 'Facile' | 'Moyen' | 'Difficile';

export interface Reponse {
  id: string;
  texte: string;
}

export interface Question {
  id: string;
  enonce: string;
  choix: Reponse[]; // 4 choix par question
  bonneReponseId: string;
}

export interface Quiz {
  id: string;
  titre: string;
  categorie: string;
  difficulte: DifficulteQuiz;
  dureeParQuestion: number; // en secondes, optionnel si valeur par défaut dans le timer
  questions: Question[]; // minimum 5 questions
}

export interface ReponseUtilisateur {
  questionId: string;
  reponseSelectionneeId: string | null;
  estCorrecte: boolean;
  enonce?: string;
  texteChoisi?: string | null;
  texteCorrect?: string;
}

export interface Resultat {
  id: string;
  quizId: string;
  quizTitre: string;
  pseudo?: string;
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
