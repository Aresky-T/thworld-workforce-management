-- Active: 1774525260748@@127.0.0.1@5432@thworld-auth-db@public
-- API Connection Table (Danh mục API)
DROP TABLE IF EXISTS api_connections;
CREATE TABLE IF NOT EXISTS api_connections
(
    id           UUID         NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    endpoint     VARCHAR(255) NOT NULL,
    access_level VARCHAR(20)  NOT NULL,
    method       VARCHAR(50),
    description  VARCHAR(500)
);
ALTER TABLE api_connections ADD CONSTRAINT uk_api_connections_endpoint_method UNIQUE (endpoint, method);