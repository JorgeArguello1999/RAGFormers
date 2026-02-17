from pathlib import Path
from os import getenv
from dotenv import load_dotenv
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.responses import HTMLResponse

load_dotenv()

from routers.upload import router as upload_router
from routers.home import router as home_router
from routers.check import router as check_router
from routers.chat import app as chat_router
from routers.dashboard import router as dashboard_router

# Directory where uploaded files will be stored
UPLOAD_DIRECTORY = getenv("UPLOAD_DIRECTORY", "data")

from services.ocr_service import start_ocr_services

# Initialize the upload directory if it doesn't exist
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Context manager for the lifespan of the FastAPI application.
    This is used to set up resources that need to be initialized at startup.
    """
    # Initialize resources here if needed
    Path(UPLOAD_DIRECTORY).mkdir(parents=True, exist_ok=True)
    print(f"Upload file: {UPLOAD_DIRECTORY}")

    # Start OCR and Status listeners in the background
    await start_ocr_services()

    yield  # This is where the application runs

# Create the FastAPI application instance
app = FastAPI(
    title="AI-Licitaciones API",
    description="AI-powered web tool for automating construction bid analysis. Uses FastAPI, Streamlit, OCR, and NLP to extract and classify legal, technical, and financial data from PDFs, validate contractors, detect risks, and compare proposals via interactive dashboards.",
    version="1.0.0",
    lifespan=lifespan,
)

origins = [
    "http://localhost",
    "http://localhost:8000",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Static Files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Templates
templates = Jinja2Templates(directory="templates")

@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

# Routes
# app.include_router(home_router, prefix="/api/v1", tags=["Home"]) # Replaced by root route
app.include_router(upload_router, prefix="/api/v1", tags=["Files"])
app.include_router(check_router, prefix="/api/v1", tags=["Data Check"])
app.include_router(chat_router, prefix="/api/v1", tags=["LLM Chat"])
app.include_router(dashboard_router, prefix="/api/v1", tags=["LLM Dashboard"])