// Parser, grafo de compuertas y evaluador de expresiones booleanas.

const KEYWORDS = { AND: 'AND', OR: 'OR', XOR: 'XOR', NOT: 'NOT' }

export function tokenize(src) {
  const tokens = []
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (/\s/.test(c)) { i++; continue }
    const pos = i
    if (c === '(' || c === ')') tokens.push({ t: c, pos })
    else if ('+|∨'.includes(c)) tokens.push({ t: 'OR', pos })
    else if ('·*&∧.'.includes(c)) tokens.push({ t: 'AND', pos })
    else if ('^⊕'.includes(c)) tokens.push({ t: 'XOR', pos })
    else if ('!~¬'.includes(c)) tokens.push({ t: 'NOT', pos })
    else if (c === "'" || c === '’' || c === '′') tokens.push({ t: 'POST', pos })
    else if (c === '0' || c === '1') tokens.push({ t: 'CONST', v: c === '1', pos })
    else if (/[A-Za-z]/.test(c)) {
      const m = /^[A-Za-z]+/.exec(src.slice(i))[0]
      const kw = KEYWORDS[m.toUpperCase()]
      if (kw) { tokens.push({ t: kw, pos }); i += m.length; continue }
      for (let k = 0; k < m.length; k++) tokens.push({ t: 'VAR', v: m[k].toUpperCase(), pos: pos + k })
      i += m.length
      continue
    } else throw new SyntaxError(`Carácter no válido «${c}» en la posición ${pos + 1}.`)
    i++
  }
  return tokens
}

export function parse(src) {
  const tokens = tokenize(src)
  if (!tokens.length) throw new SyntaxError('Escribe una expresión booleana.')
  let p = 0
  const peek = () => tokens[p]
  const startsOperand = (t) => t && (t.t === 'VAR' || t.t === 'CONST' || t.t === '(' || t.t === 'NOT')

  function parseOr() {
    let l = parseXor()
    while (peek()?.t === 'OR') { p++; l = { type: 'or', a: l, b: parseXor() } }
    return l
  }
  function parseXor() {
    let l = parseAnd()
    while (peek()?.t === 'XOR') { p++; l = { type: 'xor', a: l, b: parseAnd() } }
    return l
  }
  function parseAnd() {
    let l = parseUnary()
    for (;;) {
      if (peek()?.t === 'AND') { p++; l = { type: 'and', a: l, b: parseUnary() } }
      else if (startsOperand(peek())) l = { type: 'and', a: l, b: parseUnary() }
      else return l
    }
  }
  function parseUnary() {
    if (peek()?.t === 'NOT') { p++; return { type: 'not', a: parseUnary() } }
    let e = parsePrimary()
    while (peek()?.t === 'POST') { p++; e = { type: 'not', a: e } }
    return e
  }
  function parsePrimary() {
    const t = peek()
    if (!t) throw new SyntaxError('La expresión termina de forma inesperada: falta un operando.')
    p++
    if (t.t === 'VAR') return { type: 'var', name: t.v }
    if (t.t === 'CONST') return { type: 'const', value: t.v }
    if (t.t === '(') {
      const e = parseOr()
      if (peek()?.t !== ')') throw new SyntaxError('Falta cerrar un paréntesis «)».')
      p++
      return e
    }
    throw new SyntaxError(`Operador inesperado en la posición ${t.pos + 1}.`)
  }

  const ast = parseOr()
  if (p < tokens.length) {
    const t = tokens[p]
    throw new SyntaxError(t.t === ')' ? `Paréntesis «)» sin pareja en la posición ${t.pos + 1}.` : `Token inesperado en la posición ${t.pos + 1}.`)
  }
  return ast
}

// Convierte el AST en un grafo sin duplicados (subexpresiones compartidas).
export function buildGraph(ast) {
  const nodes = []
  const index = new Map()
  const add = (key, make) => {
    if (index.has(key)) return index.get(key)
    const id = nodes.length
    nodes.push({ id, ...make() })
    index.set(key, id)
    return id
  }
  const depthOf = (ins) => (ins.length ? 1 + Math.max(...ins.map((i) => nodes[i].depth)) : 0)

  function walk(n) {
    if (n.type === 'var') return add('v' + n.name, () => ({ kind: 'var', name: n.name, ins: [], depth: 0 }))
    if (n.type === 'const') return add('c' + n.value, () => ({ kind: 'const', value: n.value, ins: [], depth: 0 }))
    if (n.type === 'not') {
      const a = walk(n.a)
      return add(`not(${a})`, () => ({ kind: 'not', ins: [a], depth: depthOf([a]) }))
    }
    const a = walk(n.a)
    const b = walk(n.b)
    const [x, y] = n.type === 'xor' || n.type === 'and' || n.type === 'or' ? [a, b] : [a, b]
    return add(`${n.type}(${x},${y})`, () => ({ kind: n.type, ins: [x, y], depth: depthOf([x, y]) }))
  }

  const root = walk(ast)
  const vars = nodes.filter((n) => n.kind === 'var').map((n) => n.name).sort()
  return { nodes, root, vars }
}

const OPS = {
  not: (v) => !v[0],
  and: (v) => v[0] && v[1],
  or: (v) => v[0] || v[1],
  xor: (v) => v[0] !== v[1],
}

export function evaluate(graph, env) {
  const out = new Array(graph.nodes.length)
  for (const n of graph.nodes) {
    if (n.kind === 'var') out[n.id] = !!env[n.name]
    else if (n.kind === 'const') out[n.id] = n.value
    else out[n.id] = OPS[n.kind](n.ins.map((i) => out[i]))
  }
  return out
}

export function truthTable(graph) {
  const vars = graph.vars
  const rows = []
  const total = 1 << vars.length
  for (let r = 0; r < total; r++) {
    const env = {}
    vars.forEach((v, i) => { env[v] = !!((r >> (vars.length - 1 - i)) & 1) })
    rows.push({ index: r, env, out: evaluate(graph, env)[graph.root] })
  }
  return rows
}

export function countGates(graph) {
  return graph.nodes.filter((n) => !['var', 'const'].includes(n.kind)).length
}
