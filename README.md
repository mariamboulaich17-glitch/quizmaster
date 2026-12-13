# Quizmaster

## Essayer les évaluations 2026–2027

Depuis le dossier du projet, lancez `npm ci` puis `npm start`. Ouvrez
[QuizMaster en local](http://localhost:4200/).

| Rôle de démonstration | Adresse | Apogée ou mot de passe |
| --- | --- | --- |
| Étudiant | `etu.demo@quizmaster.example` | `26000123` |
| Professeur | `professeur@quizmaster.example` | `QuizMaster-2027!` |

Le professeur peut inscrire un étudiant et créer un test ou un examen en
indiquant une justification par question. L’étudiant se connecte avec le couple
e-mail et Apogée associé à une inscription 2026–2027. L’Apogée compte huit chiffres
et débute par l’année du bac, sur deux chiffres (`24`, `25` ou `26`).
Les tests peuvent proposer des indices et donnent une correction immédiate. Les examens
affichent la note, la correction et le classement après la remise.

Les comptes sont fictifs. Le projet Angular fonctionne sans serveur, avec
des sessions, des inscriptions et des résultats conservés dans le navigateur.
Pour un examen réel, l’authentification, la validation des inscriptions
et la correction doivent être prises en charge par un serveur.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
