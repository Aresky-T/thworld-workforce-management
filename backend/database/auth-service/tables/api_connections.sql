-- API Connection Table (Danh mục API)
DROP TABLE IF EXISTS api_connections CASCADE;
CREATE TABLE IF NOT EXISTS api_connections
(
    id            UUID         NOT NULL DEFAULT gen_random_uuid(),
    service       VARCHAR(100) NOT NULL,
    controller    VARCHAR(100) NOT NULL,
    endpoint      VARCHAR(255) NOT NULL,
    access_level  VARCHAR(20)  NOT NULL,
    method        VARCHAR(50),
    description   VARCHAR(500),
    active_status VARCHAR(50)  NOT NULL DEFAULT 'A',
    PRIMARY KEY (id),
    CONSTRAINT uk_api_connections_service_controller_endpoint_method
        UNIQUE (service, controller, endpoint, method)
);
