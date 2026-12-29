# Nuestro Universo 💜

Starter de una aplicación privada para dos personas.

## Stack
- Backend: Python + FastAPI + SQLAlchemy + Alembic
- Base de datos: PostgreSQL
- Frontend: React + Vite + TypeScript
- Zona horaria: America/Bogota

## Estructura
- `backend/app/api`: endpoints REST
- `backend/app/core`: configuración y seguridad
- `backend/app/db`: conexión y sesiones
- `backend/app/models`: modelos de datos
- `backend/app/schemas`: validación de entrada/salida
- `backend/app/services`: lógica de negocio y almacenamiento
- `frontend/src/features`: funcionalidades por módulo
- `infra`: servicios locales

## Ejecutar en Windows PowerShell

1. Inicia PostgreSQL:
   `docker compose -f infra/docker-compose.yml up -d`

2. Backend:
   ```powershell
   cd backend
   py -3.12 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   Copy-Item .env.example .env
   uvicorn app.main:app --reload
   ```
   API: http://127.0.0.1:8000/docs

3. Frontend, en otra terminal:
   ```powershell
   cd frontend
   npm install
   Copy-Item .env.example .env
   npm run dev
   ```
   Web: http://localhost:5173

## Estado
Es la estructura inicial, con una API de salud y una pantalla base. Aún no hay autenticación real, CRUD, subida de imágenes ni permisos. Esas piezas se implementarán antes de usar datos reales.

## Reglas de producto
Solo dos cuentas autorizadas; ambos pueden crear, editar y eliminar recuerdos compartidos. Cada recuerdo admite varias fotos; los comentarios se asocian a fotos; los álbumes agrupan recuerdos. El backend validará todos los permisos. Las imágenes se guardarán en almacenamiento privado, no en una carpeta pública.
