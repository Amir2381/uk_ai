from fastapi import FastAPI

app = FastAPI(title="University Portal API")


@app.get("/")
def root():
    return {"message": "Welcome to University Portal API"}
