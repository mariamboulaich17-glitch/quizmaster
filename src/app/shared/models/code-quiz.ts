import { Quiz, TypeEvaluation } from './quiz.model';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans I, O, 0, 1

function code(type: TypeEvaluation, annee: number, valeurs: number[]): string {
  const suffixe = valeurs.map((v) => ALPHABET[v % ALPHABET.length]).join('');
  return `${type === 'examen' ? 'EXAM' : 'TEST'}-${annee}-${suffixe}`;
}

/** Nouveau code aléatoire, différent de ceux déjà utilisés. */
export function genererCode(type: TypeEvaluation, existants: ReadonlySet<string>): string {
  let resultat: string;
  do {
    const valeurs = Array.from(crypto.getRandomValues(new Uint8Array(4)));
    resultat = code(type, new Date().getFullYear(), valeurs);
  } while (existants.has(resultat));
  return resultat;
}

/** Complète les anciens quiz : le code est dérivé de l'id, donc stable. */
export function completerQuiz(quiz: Quiz): Quiz {
  const type: TypeEvaluation = quiz.type === 'examen' ? 'examen' : 'test';
  if (quiz.code) {
    return { ...quiz, type };
  }
  let h = 2166136261;
  for (const c of quiz.id) {
    h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  }
  return { ...quiz, type, code: code(type, 2026, [h, h >>> 5, h >>> 10, h >>> 15]) };
}
