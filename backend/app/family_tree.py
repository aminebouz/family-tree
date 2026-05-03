from app.models import Person, RELATIONS

class FamilyTree:
    def __init__(self):
        self.people: dict[str, Person] = {}

    def add_person(self, name: str, gender: str = None, birth_year: int = None):
        if name not in self.people:
            self.people[name] = Person(name=name, gender=gender, birth_year=birth_year)
            return True
        return False

    def add_relation(self, name1: str, relation: str, name2: str):
        """Ajoute une relation entre name1 et name2, et déduit la relation inverse."""
        if name1 not in self.people or name2 not in self.people:
            return False, "L'une des personnes n'existe pas dans l'arbre."

        # Relation directe
        self.people[name1].relations[name2] = relation

        # Relation inverse automatique
        inverse = RELATIONS.get(relation)
        if inverse:
            self.people[name2].relations[name1] = inverse

        return True, "Relation ajoutée avec succès."

    def get_person(self, name: str) -> Person:
        return self.people.get(name)

    def list_people(self):
        return list(self.people.keys())

    def get_relations(self, name: str):
        person = self.people.get(name)
        if not person:
            return {}
        return person.relations
