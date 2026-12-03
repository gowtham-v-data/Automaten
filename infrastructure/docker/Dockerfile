FROM python:3.13-slim

WORKDIR /app

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY backend ./backend

ENV ORBIT_BACKEND_HOST=0.0.0.0
ENV ORBIT_BACKEND_PORT=8000
ENV ORBIT_DB_PATH=/data/orbit_ai.db

EXPOSE 8000

CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
