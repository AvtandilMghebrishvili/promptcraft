# Build from the mcp/ folder with data/public.db in place:
#   docker build -f deploy/Dockerfile -t promptcraft-mcp .
#   docker run -e PROMPTCRAFT_TOKEN=... -p 127.0.0.1:8080:8080 promptcraft-mcp
FROM python:3.12-slim
WORKDIR /app
COPY server/ server/
COPY data/public.db data/public.db
RUN useradd -r app && chown -R app /app
USER app
EXPOSE 8080
CMD ["python", "server/http_server.py", "--db", "data/public.db", "--host", "0.0.0.0", "--port", "8080"]
