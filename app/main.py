from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import auth, bookmarks, departments, procedures, reports

app = FastAPI(title="University Portal API")

origins = [
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth.router)
app.include_router(bookmarks.router)
app.include_router(departments.router)
app.include_router(procedures.router)
app.include_router(reports.router)


@app.get("/")
def root():
    return {"message": "Welcome to University Portal API"}
