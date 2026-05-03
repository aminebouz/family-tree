import networkx as nx
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import os
from app.family_tree import FamilyTree

COLOR_MAP = {
    "M": "#4A90D9",   # bleu pour homme
    "F": "#E87B9A",   # rose pour femme
    None: "#A0A0A0",  # gris si inconnu
}

def generate_graph(tree: FamilyTree, output_path: str = "output/tree.png"):
    os.makedirs("output", exist_ok=True)
    G = nx.DiGraph()

    for name, person in tree.people.items():
        G.add_node(name, gender=person.gender)

    edge_labels = {}
    for name, person in tree.people.items():
        for relative, relation in person.relations.items():
            G.add_edge(name, relative)
            edge_labels[(name, relative)] = relation

    node_colors = [COLOR_MAP.get(tree.people[n].gender, "#A0A0A0") for n in G.nodes()]

    plt.figure(figsize=(14, 10))
    pos = nx.spring_layout(G, seed=42, k=2)

    nx.draw_networkx_nodes(G, pos, node_color=node_colors, node_size=2000, alpha=0.9)
    nx.draw_networkx_labels(G, pos, font_size=9, font_weight="bold")
    nx.draw_networkx_edges(G, pos, arrows=True, arrowsize=20, edge_color="#555555", width=1.5)
    nx.draw_networkx_edge_labels(G, pos, edge_labels=edge_labels, font_size=7, label_pos=0.3)

    patches = [
        mpatches.Patch(color="#4A90D9", label="Homme"),
        mpatches.Patch(color="#E87B9A", label="Femme"),
        mpatches.Patch(color="#A0A0A0", label="Non renseigné"),
    ]
    plt.legend(handles=patches, loc="upper left")
    plt.title("Arbre Familial", fontsize=16, fontweight="bold")
    plt.axis("off")
    plt.tight_layout()
    plt.savefig(output_path, dpi=150, bbox_inches="tight")
    plt.close()
    print(f"\n✅ Graphe sauvegardé dans : {output_path}")
