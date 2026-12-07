from fastapi import FastAPI
from app.routes import departments, procedures

app = FastAPI(title="University Portal API")


app.include_router(departments.router)
app.include_router(procedures.router)


@app.get("/")
def root():
    return {"message": "Welcome to University Portal API"}
