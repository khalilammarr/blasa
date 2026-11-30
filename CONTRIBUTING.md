# Travailler sur Blasa

## Branches

- `main` est protégée : on n'y fusionne que par pull request relue, avec une CI verte.
- Une branche par ticket JIRA, nommée avec la clé du ticket : `feature/BLS-12-reserver-places`, `fix/BLS-31-derniere-place`.
- Le titre de la pull request et les messages de commit commencent par la clé (`BLS-12 …`) : JIRA relie ainsi le ticket, la branche et la pull request.

## Avant d'ouvrir une pull request

```bash
cd api && npm run lint && npm test && npm run test:e2e
cd web && npm run lint && npm test -- --watch=false && npm run build
```

Les tests d'intégration de l'API ont besoin d'une base PostgreSQL : `docker compose up -d postgres` à la racine du dépôt.

## Messages de commit

Format court, à l'impératif : `BLS-12 réserver des places par UPDATE conditionnel`.
