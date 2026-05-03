from dataclasses import dataclass, field
from typing import Optional

RELATIONS = {
    "père": "enfant",
    "mère": "enfant",
    "fils": "parent",
    "fille": "parent",
    "frère": "frère/sœur",
    "sœur": "frère/sœur",
    "grand-père": "petit-enfant",
    "grand-mère": "petit-enfant",
    "petit-fils": "grand-parent",
    "petite-fille": "grand-parent",
    "oncle": "neveu/nièce",
    "tante": "neveu/nièce",
    "neveu": "oncle/tante",
    "nièce": "oncle/tante",
    "cousin": "cousin",
    "cousine": "cousine",
    "mari": "femme",
    "femme": "mari",
}

@dataclass
class Person:
    name: str
    gender: Optional[str] = None  # "M" ou "F"
    birth_year: Optional[int] = None
    relations: dict = field(default_factory=dict)  # {nom: relation}
