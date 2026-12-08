// Coloca los nodos del grafo en columnas por profundidad y calcula los cables.

export const COL = 180
export const ROW = 96
export const PAD_X = 70
export const PAD_Y = 60
const IN_X = { and: -42, or: -40, xor: -40, not: -30, var: 0, const: 0 }
const OUT_X = { and: 30, or: 30, xor: 30, not: 30 }

export function layout(graph) {
  const { nodes, root } = graph
  const maxDepth = Math.max(...nodes.map((n) => n.depth))
  const outCol = maxDepth + 1
  const cols = Array.from({ length: outCol + 1 }, () => [])
  nodes.forEach((n) => cols[n.depth].push(n))

  const pos = new Array(nodes.length)
  cols[0].forEach((n, i) => { pos[n.id] = { x: PAD_X, y: PAD_Y + i * ROW } })

  for (let d = 1; d <= maxDepth; d++) {
    const list = cols[d].map((n) => ({ n, y: n.ins.reduce((s, i) => s + pos[i].y, 0) / n.ins.length }))
    list.sort((a, b) => a.y - b.y)
    for (let i = 1; i < list.length; i++) list[i].y = Math.max(list[i].y, list[i - 1].y + ROW)
    // Centra el bloque si el empuje lo desplazó respecto a su ideal.
    list.forEach(({ n, y }) => { pos[n.id] = { x: PAD_X + d * COL, y } })
  }

  const rootPos = pos[root]
  const outPos = { x: PAD_X + outCol * COL, y: rootPos.y }
  const height = Math.max(...pos.map((p) => p.y), outPos.y) + PAD_Y
  const width = outPos.x + PAD_X + 40

  const wires = []
  nodes.forEach((n) => {
    n.ins.forEach((src, k) => {
      const s = pos[src]
      const sx = s.x + (nodes[src].kind === 'var' || nodes[src].kind === 'const' ? 26 : OUT_X[nodes[src].kind] + (nodes[src].kind === 'not' ? 6 : 0))
      const t = pos[n.id]
      const dy = n.ins.length === 2 ? (k === 0 ? -14 : 14) : 0
      const tx = t.x + IN_X[n.kind]
      const mx = tx - 26
      wires.push({ id: `${src}-${n.id}-${k}`, from: src, to: n.id, d: `M${sx},${s.y} H${mx} V${t.y + dy} H${tx}`, depth: n.depth })
    })
  })
  const rs = nodes[root]
  const rsx = pos[root].x + (rs.kind === 'var' || rs.kind === 'const' ? 26 : OUT_X[rs.kind] + (rs.kind === 'not' ? 6 : 0))
  wires.push({ id: 'out', from: root, to: 'out', d: `M${rsx},${rootPos.y} H${outPos.x - 22}`, depth: outCol })

  return { pos, outPos, width, height, wires, outCol }
}
