from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
import sys, os

sys.path.insert(0, os.path.dirname(__file__))
from app.family_tree import FamilyTree
from app.models import RELATIONS
from app import storage

app = FastAPI(title="Family Tree API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

tree: FamilyTree = storage.load()

# --- Schemas ---
class PersonIn(BaseModel):
    name: str
    gender: Optional[str] = None
    birth_year: Optional[int] = None

class RelationIn(BaseModel):
    from_name: str
    relation: str
    to_name: str

# --- Routes ---
@app.get("/api/tree")
def get_tree():
    nodes = []
    edges = []
    for name, person in tree.people.items():
        nodes.append({
            "id": name,
            "gender": person.gender,
            "birth_year": person.birth_year,
        })
        for relative, relation in person.relations.items():
            edges.append({
                "from": name,
                "to": relative,
                "relation": relation,
            })
    return {"nodes": nodes, "edges": edges}

@app.post("/api/person")
def add_person(data: PersonIn):
    added = tree.add_person(data.name, data.gender, data.birth_year)
    if not added:
        raise HTTPException(400, f"'{data.name}' existe déjà.")
    storage.save(tree)
    return {"ok": True, "message": f"{data.name} ajouté(e)."}

@app.delete("/api/person/{name}")
def delete_person(name: str):
    if name not in tree.people:
        raise HTTPException(404, "Personne introuvable.")
    del tree.people[name]
    # Supprimer les relations pointant vers cette personne
    for p in tree.people.values():
        p.relations.pop(name, None)
    storage.save(tree)
    return {"ok": True}

@app.post("/api/relation")
def add_relation(data: RelationIn):
    ok, msg = tree.add_relation(data.from_name, data.relation, data.to_name)
    if not ok:
        raise HTTPException(400, msg)
    storage.save(tree)
    return {"ok": True, "message": msg}

@app.get("/api/relations")
def get_relations():
    return {"relations": list(RELATIONS.keys())}

@app.get("/api/person/{name}/relations")
def get_person_relations(name: str):
    if name not in tree.people:
        raise HTTPException(404, "Personne introuvable.")
    return {"relations": tree.people[name].relations}

# # Servir le frontend
# app.mount("/", StaticFiles(directory="/app/frontend", html=True), name="static")

# Remplacer la dernière ligne de main.py par :
app.mount("/", StaticFiles(directory="/app/frontend", html=True), name="static")