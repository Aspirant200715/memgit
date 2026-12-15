# Build from the repo root: docker build -f backend/Dockerfile .
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MEMGIT_DATA_DIR=/data/.memgit

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY pyproject.toml .
COPY backend ./backend
# Baseline seed document and 1-click demo scenarios are read from these fixtures at runtime.
COPY tests/fixtures ./tests/fixtures

RUN useradd --create-home memgit && mkdir -p /data/.memgit && chown -R memgit /data
USER memgit
VOLUME /data

EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health')"

CMD ["uvicorn", "backend.api.main:app", "--host", "0.0.0.0", "--port", "8000"]
