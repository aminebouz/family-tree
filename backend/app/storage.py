import json
import os
from app.models import Person
from app.family_tree import FamilyTree

# DATA_PATH = "data/family.json"
DATA_PATH = os.path.join(os.path.dirname(__file__), "../../data/family.json")

def save(tree: FamilyTree):
    os.makedirs("data", exist_ok=True)
    data = {}
    for name, person in tree.people.items():
        data[name] = {
            "gender": person.gender,
            "birth_year": person.birth_year,
            "relations": person.relations,
        }
    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def load() -> FamilyTree:
    tree = FamilyTree()
    if not os.path.exists(DATA_PATH):
        return tree
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    for name, info in data.items():
        tree.add_person(name, info.get("gender"), info.get("birth_year"))
        tree.people[name].relations = info.get("relations", {})
    return tree
