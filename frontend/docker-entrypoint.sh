#!/bin/sh
# Generate dynamic env-config.js from container environment variables
echo "window._env_ = {" > /usr/share/nginx/html/env-config.js
echo "  API_GATEWAY_URL: \"${API_GATEWAY_URL:-http://localhost:8080}\"," >> /usr/share/nginx/html/env-config.js
echo "  WS_URL: \"${WS_URL:-ws://localhost:8080/ws}\"" >> /usr/share/nginx/html/env-config.js
echo "};" >> /usr/share/nginx/html/env-config.js

exec "$@"
