-- Exécuté une seule fois, au premier démarrage du conteneur (volume vide).
-- Moindre privilège : l'API lit et écrit les données, mais ne peut ni créer
-- ni supprimer de table. Les migrations passent par root (DATABASE_URL_OWNER).
CREATE USER IF NOT EXISTS 'serenitly_api'@'%' IDENTIFIED BY 'api_dev_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON serenitly.* TO 'serenitly_api'@'%';
FLUSH PRIVILEGES;
