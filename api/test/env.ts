// Base dédiée aux tests : son schéma est effacé au début de chaque fichier de test.
process.env.DATABASE_URL ??= 'postgres://blasa:blasa@localhost:5432/blasa_test';
process.env.JWT_SECRET ??= 'secret-de-test';
