const API = "";
let selectedGender = "";
let viewMode = "tree";
let currentNodes = [], currentEdges = [];

const PARENT_RELATIONS = new Set(["père", "mère", "grand-père", "grand-mère"]);
const CHILD_RELATIONS  = new Set(["fils", "fille", "petit-fils", "petite-fille"]);

// ── Utils ──
function toast(msg, type = "success") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = `toast ${type}`;
  setTimeout(() => t.className = "toast hidden", 3000);
}

function colorOf(gender) {
  return gender === "M" ? "#5b8fce" : gender === "F" ? "#c97b9a" : "#7a7f94";
}

// ── Genre buttons ──
document.querySelectorAll(".gender-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".gender-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedGender = btn.dataset.val;
  });
});

// ── Tabs ──
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab, .tab-content").forEach(el => el.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
  });
});

// ── View mode toggle ──
document.getElementById("btn-view-tree").addEventListener("click",  () => setViewMode("tree"));
document.getElementById("btn-view-force").addEventListener("click", () => setViewMode("force"));

function setViewMode(mode) {
  viewMode = mode;
  document.getElementById("btn-view-tree").classList.toggle("active",  mode === "tree");
  document.getElementById("btn-view-force").classList.toggle("active", mode === "force");
  renderView(currentNodes, currentEdges);
}

// ── Add Person ──
document.getElementById("btn-add-person").addEventListener("click", async () => {
  const name  = document.getElementById("p-name").value.trim();
  const birth = document.getElementById("p-birth").value;
  if (!name) return toast("Entrez un nom.", "error");
  const res = await fetch(`${API}/api/person`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, gender: selectedGender || null, birth_year: birth ? parseInt(birth) : null })
  });
  const data = await res.json();
  if (!res.ok) return toast(data.detail, "error");
  toast(data.message, "success");
  document.getElementById("p-name").value = "";
  document.getElementById("p-birth").value = "";
  loadTree();
});

// ── Add Relation ──
document.getElementById("btn-add-relation").addEventListener("click", async () => {
  const from_name = document.getElementById("r-from").value;
  const relation  = document.getElementById("r-relation").value;
  const to_name   = document.getElementById("r-to").value;
  if (!from_name || !relation || !to_name) return toast("Remplissez tous les champs.", "error");
  if (from_name === to_name) return toast("Deux personnes différentes.", "error");
  const res = await fetch(`${API}/api/relation`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ from_name, relation, to_name })
  });
  const data = await res.json();
  if (!res.ok) return toast(data.detail, "error");
  toast(data.message, "success");
  loadTree();
});

// ── Delete Person ──
async function deletePerson(name) {
  await fetch(`${API}/api/person/${encodeURIComponent(name)}`, { method: "DELETE" });
  loadTree();
}

// ── Load Relations dropdown ──
async function loadRelations() {
  const res = await fetch(`${API}/api/relations`);
  const { relations } = await res.json();
  const sel = document.getElementById("r-relation");
  sel.innerHTML = `<option value="">— Choisir —</option>`;
  relations.forEach(r => sel.innerHTML += `<option value="${r}">${r}</option>`);
}

// ── Populate person selects ──
function populateSelects(nodes) {
  ["r-from", "r-to"].forEach(id => {
    const sel = document.getElementById(id);
    const cur = sel.value;
    sel.innerHTML = `<option value="">— Choisir —</option>`;
    nodes.forEach(n => sel.innerHTML += `<option value="${n.id}">${n.id}</option>`);
    if (cur) sel.value = cur;
  });
}

// ── Members list ──
function renderMembers(nodes) {
  document.getElementById("members-count").textContent = nodes.length;
  document.getElementById("graph-hint").style.display = nodes.length === 0 ? "flex" : "none";
  const container = document.getElementById("members-items");
  container.innerHTML = "";
  nodes.forEach(n => {
    const c = colorOf(n.gender);
    const div = document.createElement("div");
    div.className = "member-item";
    div.innerHTML = `
      <span class="member-dot" style="background:${c}"></span>
      <span class="member-name">${n.id}</span>
      <span class="member-year">${n.birth_year || ""}</span>
      <button class="btn-delete" onclick="deletePerson('${n.id.replace(/'/g,"\\'")}')">🗑</button>
    `;
    container.appendChild(div);
  });
}

// ── Get SVG real dimensions ──
function getSVGSize() {
  const el = document.getElementById("graph");
  const rect = el.getBoundingClientRect();
  return { W: rect.width || 800, H: rect.height || 600 };
}

// ════════════════════════════════════════════
//  TOOLTIP & DETAIL (partagés)
// ════════════════════════════════════════════
function attachNodeEvents(nodeSelection, edges, getId) {
  const tooltip = document.getElementById("tooltip");
  const detail  = document.getElementById("node-detail");

  nodeSelection
    .on("mouseover", function(event, d) {
      const id = getId(d);
      const gender = d.data ? d.data.gender : d.gender;
      const birth  = d.data ? d.data.birth_year : d.birth_year;
      const rels = edges.filter(r => r.from === id || r.to === id);
      tooltip.classList.remove("hidden");
      tooltip.innerHTML = `
        <strong>${id}</strong><br>
        ${gender === "M" ? "♂ Homme" : gender === "F" ? "♀ Femme" : "Genre inconnu"}
        ${birth ? `<br>Né(e) en ${birth}` : ""}
        <br><em style="color:var(--accent)">${rels.length} relation(s)</em>
      `;
    })
    .on("mousemove", function(event) {
      const container = document.getElementById("graph-container");
      const rect = container.getBoundingClientRect();
      tooltip.style.left = (event.clientX - rect.left + 14) + "px";
      tooltip.style.top  = (event.clientY - rect.top  - 14) + "px";
    })
    .on("mouseout", () => tooltip.classList.add("hidden"))
    .on("click", function(event, d) {
      event.stopPropagation();
      const id = getId(d);
      const rels = edges.filter(r => r.from === id);
      let html = `<div class="detail-name">${id}</div>`;
      if (rels.length === 0) {
        html += `<div style="color:var(--text-dim);font-size:.82rem;padding:.5rem 0">Aucune relation définie.</div>`;
      } else {
        rels.forEach(r => {
          html += `<div class="detail-rel">
            <span class="detail-rel-name">${r.to}</span>
            <span class="detail-rel-type">${r.relation}</span>
          </div>`;
        });
      }
      document.getElementById("detail-content").innerHTML = html;
      detail.classList.remove("hidden");
    });
}

document.getElementById("graph-container").addEventListener("click", () => {
  document.getElementById("node-detail").classList.add("hidden");
});
document.getElementById("detail-close").addEventListener("click", () => {
  document.getElementById("node-detail").classList.add("hidden");
});

// ════════════════════════════════════════════
//  VUE FORCE (graphe libre)
// ════════════════════════════════════════════
function renderForce(nodes, edges) {
  const svg = d3.select("#graph");
  svg.selectAll("*").remove();
  if (nodes.length === 0) return;

  const { W, H } = getSVGSize();

  // Defs arrow
  const defs = svg.append("defs");
  defs.append("marker").attr("id","arrowF")
    .attr("viewBox","0 -4 10 8").attr("refX",32).attr("refY",0)
    .attr("markerWidth",6).attr("markerHeight",6).attr("orient","auto")
    .append("path").attr("d","M0,-4L10,0L0,4").attr("fill","#3a3d4a");

  const g = svg.append("g");
  svg.call(d3.zoom().scaleExtent([0.15, 4]).on("zoom", e => g.attr("transform", e.transform)));

  // Dédoublonner les liens pour affichage
  const seen = new Set();
  const dispEdges = edges.filter(e => {
    const k = [e.from, e.to].sort().join("§");
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });

  const linkSel = g.append("g").selectAll("line").data(dispEdges).join("line")
    .attr("stroke","#3a3d4a").attr("stroke-width",1.8)
    .attr("marker-end","url(#arrowF)");

  const labelSel = g.append("g").selectAll("text").data(dispEdges).join("text")
    .attr("fill","#7a7f94").attr("font-size","9px")
    .attr("text-anchor","middle").attr("font-family","DM Sans, sans-serif")
    .text(d => d.relation);

  const nodeData = nodes.map(n => ({ ...n }));

  const nodeSel = g.append("g").selectAll("g").data(nodeData, d => d.id).join("g")
    .attr("class","node")
    .style("cursor","pointer")
    .call(d3.drag()
      .on("start", (e, d) => { if (!e.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
      .on("drag",  (e, d) => { d.fx = e.x; d.fy = e.y; })
      .on("end",   (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null; })
    );

  nodeSel.append("circle").attr("r", 30)
    .attr("fill", d => colorOf(d.gender) + "22")
    .attr("stroke", d => colorOf(d.gender))
    .attr("stroke-width", 2.5);

  nodeSel.append("text")
    .attr("text-anchor","middle").attr("dominant-baseline","central")
    .attr("fill","#e8e6e0").attr("font-size","10px")
    .attr("font-family","DM Sans, sans-serif").attr("font-weight","500")
    .attr("pointer-events","none")
    .text(d => d.id.length > 12 ? d.id.slice(0,11)+"…" : d.id);

  nodeSel.append("text")
    .attr("text-anchor","middle").attr("dy","2.4em")
    .attr("fill","#7a7f94").attr("font-size","8px")
    .attr("font-family","DM Sans, sans-serif").attr("pointer-events","none")
    .text(d => d.birth_year || "");

  attachNodeEvents(nodeSel, edges, d => d.id);

  const sim = d3.forceSimulation(nodeData)
    .force("link", d3.forceLink(dispEdges).id(d => d.id).distance(160))
    .force("charge", d3.forceManyBody().strength(-600))
    .force("center", d3.forceCenter(W/2, H/2))
    .force("collision", d3.forceCollide(50))
    .on("tick", () => {
      linkSel
        .attr("x1", d => d.source.x).attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x).attr("y2", d => d.target.y);
      labelSel
        .attr("x", d => (d.source.x + d.target.x)/2)
        .attr("y", d => (d.source.y + d.target.y)/2 - 5);
      nodeSel.attr("transform", d => `translate(${d.x},${d.y})`);
    });
}

// ════════════════════════════════════════════
//  VUE ARBRE HIÉRARCHIQUE VERTICAL
// ════════════════════════════════════════════
function buildHierarchy(nodes, edges) {
  const childrenMap = {};
  const hasParent   = new Set();
  nodes.forEach(n => { childrenMap[n.id] = []; });

  edges.forEach(e => {
    if (PARENT_RELATIONS.has(e.relation)) {
      // e.from est parent de e.to
      if (!childrenMap[e.from]) childrenMap[e.from] = [];
      if (!childrenMap[e.from].includes(e.to)) {
        childrenMap[e.from].push(e.to);
        hasParent.add(e.to);
      }
    }
    if (CHILD_RELATIONS.has(e.relation)) {
      // e.to est parent de e.from
      if (!childrenMap[e.to]) childrenMap[e.to] = [];
      if (!childrenMap[e.to].includes(e.from)) {
        childrenMap[e.to].push(e.from);
        hasParent.add(e.from);
      }
    }
  });

  const roots = nodes.filter(n => !hasParent.has(n.id));
  if (roots.length === 0) return null;

  const visited = new Set();
  function buildNode(id) {
    if (visited.has(id)) return null;
    visited.add(id);
    const person = nodes.find(n => n.id === id) || { id };
    const children = (childrenMap[id] || []).map(buildNode).filter(Boolean);
    return { ...person, id, children };
  }

  if (roots.length === 1) return buildNode(roots[0].id);

  return {
    id: "__virtual_root__",
    virtual: true,
    children: roots.map(r => buildNode(r.id)).filter(Boolean)
  };
}

function renderTree(nodes, edges) {
  const svg = d3.select("#graph");
  svg.selectAll("*").remove();
  if (nodes.length === 0) return;

  const { W, H } = getSVGSize();

  const hierarchy = buildHierarchy(nodes, edges);

  // Pas de relations hiérarchiques → grille
  const hasHierarchy = hierarchy && (
    !hierarchy.virtual
      ? (hierarchy.children && hierarchy.children.length > 0)
      : (hierarchy.children && hierarchy.children.some(c => c.children && c.children.length > 0))
  );

  if (!hasHierarchy) {
    renderGrid(svg, nodes, edges, W, H);
    return;
  }

  // ── Dégradés & defs ──
  const defs = svg.append("defs");

  defs.append("linearGradient").attr("id","linkGrad")
    .attr("gradientUnits","userSpaceOnUse").attr("x1",0).attr("y1",0).attr("x2",0).attr("y2","100%")
    .selectAll("stop").data([
      {offset:"0%",   color:"#c8a96e", opacity:.7},
      {offset:"100%", color:"#5b8fce", opacity:.3}
    ]).join("stop")
    .attr("offset", d => d.offset)
    .attr("stop-color", d => d.color)
    .attr("stop-opacity", d => d.opacity);

  // Filtre glow sur les nœuds sélectionnés
  const filter = defs.append("filter").attr("id","glow");
  filter.append("feGaussianBlur").attr("stdDeviation","3").attr("result","blur");
  filter.append("feComposite").attr("in","SourceGraphic").attr("in2","blur").attr("operator","over");

  const g = svg.append("g");
  svg.call(d3.zoom().scaleExtent([0.1, 4]).on("zoom", e => g.attr("transform", e.transform)));

  // ── Layout ──
  const NODE_W = 130;
  const NODE_H = 100;

  const root = d3.hierarchy(hierarchy);
  const treeLayout = d3.tree()
    .nodeSize([NODE_W, NODE_H])
    .separation((a, b) => a.parent === b.parent ? 1.3 : 2.0);

  treeLayout(root);

  // Calculer l'offset pour centrer
  const allDesc = root.descendants().filter(d => !d.data.virtual);
  const xs = allDesc.map(d => d.x);
  const ys = allDesc.map(d => d.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const centerX = W/2 - (minX + maxX)/2;
  const startY  = 70 - minY;

  // ── Bandes de génération ──
  const depths = [...new Set(allDesc.map(d => d.depth))].sort((a,b)=>a-b);
  const genLabels = ["Ancêtres", "Grands-parents", "Parents", "Enfants", "Petits-enfants", "Arrière-petits-enfants"];

  depths.forEach((dep, i) => {
    const nodesAtDepth = allDesc.filter(d => d.depth === dep);
    if (!nodesAtDepth.length) return;
    const y = nodesAtDepth[0].y + startY;

    g.append("rect")
      .attr("x", -9999).attr("y", y - NODE_H/2 + 4)
      .attr("width", 19998).attr("height", NODE_H - 8)
      .attr("fill", i % 2 === 0 ? "rgba(200,169,110,0.04)" : "rgba(91,143,206,0.04)")
      .attr("rx", 0);

    g.append("text")
      .attr("x", centerX - (maxX - minX)/2 - 14)
      .attr("y", y + 5)
      .attr("text-anchor","end")
      .attr("fill","#c8a96e").attr("opacity",.4)
      .attr("font-size","10px").attr("font-family","DM Sans, sans-serif")
      .attr("font-weight","500")
      .text(genLabels[dep] || `Génération ${dep}`);
  });

  // ── Liens courbes animés ──
  const linkPath = d3.linkVertical()
    .x(d => d.x + centerX)
    .y(d => d.y + startY);

  const linkData = root.links().filter(l => !l.source.data.virtual);

  g.append("g").selectAll("path").data(linkData).join("path")
    .attr("fill","none")
    .attr("stroke","url(#linkGrad)")
    .attr("stroke-width", 2)
    .attr("d", linkPath)
    .attr("stroke-dasharray", function() {
      const len = this.getTotalLength();
      return `${len} ${len}`;
    })
    .attr("stroke-dashoffset", function() { return this.getTotalLength(); })
    .transition().duration(700).delay((_, i) => i * 80)
    .attr("stroke-dashoffset", 0);

  // ── Labels sur les liens ──
  g.append("g").selectAll("text").data(linkData).join("text")
    .attr("x", d => (d.source.x + d.target.x)/2 + centerX)
    .attr("y", d => (d.source.y + d.target.y)/2 + startY - 4)
    .attr("text-anchor","middle")
    .attr("fill","#c8a96e").attr("opacity",.75)
    .attr("font-size","9px").attr("font-family","DM Sans, sans-serif")
    .text(d => {
      const match = edges.find(e =>
        (e.from === d.source.data.id && e.to === d.target.data.id) ||
        (e.from === d.target.data.id && e.to === d.source.data.id)
      );
      return match ? match.relation : "";
    });

  // ── Nœuds ──
  const nodeSel = g.append("g").selectAll("g")
    .data(allDesc).join("g")
    .attr("class","node")
    .attr("transform", d => `translate(${d.x + centerX}, ${d.y + startY})`)
    .attr("opacity", 0)
    .style("cursor","pointer");

  // Animation d'entrée
  nodeSel.transition().duration(450).delay((_, i) => i * 70)
    .attr("opacity", 1);

  // Carte : rectangle arrondi
  const CARD_W = 110, CARD_H = 52;
  nodeSel.append("rect")
    .attr("x", -CARD_W/2).attr("y", -CARD_H/2)
    .attr("width", CARD_W).attr("height", CARD_H)
    .attr("rx", 13).attr("ry", 13)
    .attr("fill", d => colorOf(d.data.gender) + "1a")
    .attr("stroke", d => colorOf(d.data.gender))
    .attr("stroke-width", 2);

  // Point de genre en haut de la carte
  nodeSel.append("circle")
    .attr("cx", 0).attr("cy", -CARD_H/2)
    .attr("r", 5)
    .attr("fill", d => colorOf(d.data.gender))
    .attr("stroke","#0e0f14").attr("stroke-width", 2);

  // Nom
  nodeSel.append("text")
    .attr("text-anchor","middle").attr("dominant-baseline","central")
    .attr("y", -6)
    .attr("fill","#e8e6e0")
    .attr("font-family","Playfair Display, serif")
    .attr("font-size", d => d.data.id.length > 13 ? "9px" : "11px")
    .attr("font-weight","600")
    .attr("pointer-events","none")
    .text(d => d.data.id.length > 15 ? d.data.id.slice(0,14)+"…" : d.data.id);

  // Année de naissance
  nodeSel.append("text")
    .attr("text-anchor","middle").attr("y", 12)
    .attr("fill","#7a7f94").attr("font-size","9px")
    .attr("font-family","DM Sans, sans-serif").attr("pointer-events","none")
    .text(d => d.data.birth_year ? `✦ ${d.data.birth_year}` : "");

  attachNodeEvents(nodeSel, edges, d => d.data.id);
}

// ── Grille quand pas de hiérarchie ──
function renderGrid(svg, nodes, edges, W, H) {
  const cols    = Math.ceil(Math.sqrt(nodes.length));
  const SPACE_X = 160, SPACE_Y = 130;
  const startX  = W/2 - ((cols - 1) * SPACE_X) / 2;
  const rows    = Math.ceil(nodes.length / cols);
  const startY  = H/2 - ((rows - 1) * SPACE_Y) / 2;

  const g = svg.append("g");
  svg.call(d3.zoom().scaleExtent([0.15,4]).on("zoom", e => g.attr("transform", e.transform)));

  // Message d'aide
  g.append("text")
    .attr("x", W/2).attr("y", startY - 55)
    .attr("text-anchor","middle")
    .attr("fill","#c8a96e").attr("opacity",.5)
    .attr("font-size","11px").attr("font-family","DM Sans, sans-serif")
    .text("💡 Liez des personnes avec père / mère / fils / fille pour voir l'arbre hiérarchique");

  nodes.forEach((n, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x   = startX + col * SPACE_X;
    const y   = startY + row * SPACE_Y;

    const ng = g.append("g").attr("class","node")
      .attr("transform", `translate(${x},${y})`)
      .attr("opacity", 0).style("cursor","pointer");

    ng.transition().duration(400).delay(i * 60).attr("opacity", 1);

    ng.append("circle").attr("r", 28)
      .attr("fill", colorOf(n.gender) + "22")
      .attr("stroke", colorOf(n.gender)).attr("stroke-width", 2.5);

    ng.append("text")
      .attr("text-anchor","middle").attr("dominant-baseline","central")
      .attr("fill","#e8e6e0").attr("font-size","10px")
      .attr("font-family","DM Sans, sans-serif").attr("pointer-events","none")
      .text(n.id.length > 12 ? n.id.slice(0,11)+"…" : n.id);

    ng.append("text")
      .attr("text-anchor","middle").attr("y", 20)
      .attr("fill","#7a7f94").attr("font-size","8px")
      .attr("font-family","DM Sans, sans-serif").attr("pointer-events","none")
      .text(n.birth_year || "");

    attachNodeEvents(ng, edges, d => n.id);
  });
}

// ── Router ──
function renderView(nodes, edges) {
  if (viewMode === "tree") renderTree(nodes, edges);
  else renderForce(nodes, edges);
}

// ── Main load ──
async function loadTree() {
  const res = await fetch(`${API}/api/tree`);
  const { nodes, edges } = await res.json();
  currentNodes = nodes;
  currentEdges = edges;
  renderMembers(nodes);
  populateSelects(nodes);
  renderView(nodes, edges);
}

// Relancer le rendu si la fenêtre est redimensionnée
window.addEventListener("resize", () => renderView(currentNodes, currentEdges));

loadRelations();
// Attendre que le DOM soit peint avant le premier rendu
requestAnimationFrame(() => loadTree());