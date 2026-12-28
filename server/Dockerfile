# Two images of the API:
#   dev         Django's development server, used by compose.yaml.
#   production  Gunicorn, static files collected, non-root user. The default target.

FROM python:3.11-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /backend

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000


FROM base AS dev

# Wait for the database, apply the migrations, then serve.
CMD ["sh", "-c", "python scripts/wait_for_db.py && python manage.py migrate && python manage.py runserver 0.0.0.0:8000"]


FROM base AS production

# The settings need these to load; collectstatic uses none of them, and they are not kept.
RUN SECRET_KEY=build-only DB_NAME=x DB_USER=x DB_PASSWORD=x DB_HOST=x DB_PORT=5432 \
    python manage.py collectstatic --noinput

RUN useradd --system --no-create-home gobiloc
USER gobiloc

# PORT and WEB_CONCURRENCY come from the host when it sets them (Render gives PORT).
ENV PORT=8000 \
    WEB_CONCURRENCY=3

# Migrations are not applied here: run `python manage.py migrate` as a deploy step
# (render.yaml does it in its start command, the free plan having no deploy step).
CMD ["sh", "-c", "exec gunicorn gobiloc.wsgi:application --bind 0.0.0.0:$PORT --workers $WEB_CONCURRENCY --access-logfile -"]
