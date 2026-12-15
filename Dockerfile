FROM python:3.11-slim

WORKDIR /app

# Install backend dependencies
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

# Copy backend source and package.json (for app version metadata)
COPY package.json ./package.json
COPY backend ./backend

# Persist SQLite DB in /app/data
RUN mkdir -p /app/data
ENV ORBIT_DB_PATH=/app/data/clover.db
ENV PYTHONUNBUFFERED=1
ENV PORT=7860

EXPOSE 7860

CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
