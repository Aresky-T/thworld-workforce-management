-- View function define table (Danh mục chức năng trên ui)
DROP TABLE IF EXISTS view_functions;
CREATE TABLE IF NOT EXISTS view_functions
(
    id          UUID PRIMARY KEY             DEFAULT gen_random_uuid(),
    code        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(255)        NOT NULL,
    detail_url  VARCHAR(255)        NOT NULL,
    status      VARCHAR(50)         NOT NULL DEFAULT 'A',
    description VARCHAR(300)
);