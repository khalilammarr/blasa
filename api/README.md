# API Blasa (NestJS)

Voir le README à la racine du dépôt pour le démarrage, les routes et les tests.

- `src/domaine/` : entités TypeORM
- `src/database/` : migrations et données de démonstration
- `src/auth/`, `src/departs/`, `src/reservations/` : contrôleurs, services, dépôts
- `test/` : tests d'intégration sur PostgreSQL, dont `reservation-concurrence.e2e-spec.ts`
