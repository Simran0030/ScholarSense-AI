
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.papers import router
from app.api.semantic import router as semantic_router
from app.api.pdf import router as pdf_router


app = FastAPI(
    title="ScholarSense AI",
    description="Semantic Research Intelligence",
    version="1.0"
)


# Allow React frontend to communicate with FastAPI backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API routers
app.include_router(router)
app.include_router(semantic_router)
app.include_router(pdf_router)


# Home route
@app.get("/")
def home():
    return {
        "message": "Welcome to ScholarSense AI"
    }
