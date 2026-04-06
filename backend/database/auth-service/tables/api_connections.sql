-- API Connection Table (Danh mục API)
DROP TABLE IF EXISTS api_connections;
CREATE TABLE IF NOT EXISTS api_connections
(
    id           UUID         NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    endpoint     VARCHAR(255) NOT NULL UNIQUE,
    access_level VARCHAR(20)  NOT NULL,
    method       VARCHAR(50),
    description  VARCHAR(500)
);