<script setup>
import { ref, computed, reactive, watch } from 'vue'
import { parse, buildGraph, evaluate, truthTable, countGates } from './lib/boolean.js'
import CircuitView from './components/CircuitView.vue'
import CountUp from './components/CountUp.vue'

const MAX_VARS = 6
const examples = ["A·B + C'", "(A+B)(A'+C)", 'A ⊕ B ⊕ C', "AB + A'B'", '!(A&B) | C', "A'B + AB' + C"]
const symbols = ['+', '·', "'", '⊕', '!', '(', ')']

const expr = ref("A·B + C'")
const input = ref(null)
const runKey = ref(0)
const env = reactive({})

const parsed = computed(() => {
  try {
    const graph = buildGraph(parse(expr.value))
    if (graph.vars.length > MAX_VARS) throw new SyntaxError(`Máximo ${MAX_VARS} variables (tienes ${graph.vars.length}).`)
    return { graph, error: null }
  } catch (e) {
    return { graph: null, error: e.message }
  }
})

// Último grafo válido: se mantiene en pantalla mientras se escribe algo incompleto.
const graph = ref(parsed.value.graph)
watch(parsed, (p) => {
  if (!p.graph) return
  graph.value = p.graph
  p.graph.vars.forEach((v) => { if (!(v in env)) env[v] = false })
  runKey.value++
}, { immediate: true })

const values = computed(() => evaluate(graph.value, env))
const rows = computed(() => truthTable(graph.value))
const gates = computed(() => countGates(graph.value))
const depth = computed(() => Math.max(...graph.value.nodes.map((n) => n.depth)))
const minterms = computed(() => rows.value.filter((r) => r.out).map((r) => r.index))
const ones = computed(() => minterms.value.length)
const currentRow = computed(() => graph.value.vars.reduce((a, v) => (a << 1) | (env[v] ? 1 : 0), 0))
const outputNow = computed(() => values.value[graph.value.root])

const toggle = (name) => { env[name] = !env[name] }
const pickRow = (r) => graph.value.vars.forEach((v) => { env[v] = r.env[v] })
const setExample = (e) => { expr.value = e }
const clearExpr = () => { expr.value = ''; input.value?.focus() }

function insert(sym) {
  const el = input.value
  const s = el.selectionStart ?? expr.value.length
  const e = el.selectionEnd ?? s
  expr.value = expr.value.slice(0, s) + sym + expr.value.slice(e)
  requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + sym.length, s + sym.length) })
}

const ticker = 'AND · OR · NOT · XOR · TABLA DE VERDAD · COMPUERTAS LÓGICAS · '.repeat(4)
</script>

<template>
  <main>
    <!-- HERO -->
    <section class="hero">
      <div class="rail"><span>LÓGICA</span></div>
      <div class="hero-main">
        <div class="meta">
          <span>Versión 1.0</span>
          <span>Álgebra de Boole · Compuertas · Verdad</span>
          <span>Diseño digital</span>
        </div>
        <div class="photo-block">
          <div class="chip-art" aria-hidden="true">
            <i v-for="n in 12" :key="n" :style="{ animationDelay: n * 0.12 + 's' }"></i>
          </div>
        </div>
        <h1>
          <span class="line" style="--i: 0">.CIRCUITOS</span>
          <span class="line" style="--i: 1">BOOLEANOS.</span>
        </h1>
        <p class="lead">Escribe una expresión y obtén su circuito lógico, con señales que viajan por los cables.</p>

        <div class="console">
          <label for="expr">F =</label>
          <input
            id="expr"
            ref="input"
            v-model="expr"
            spellcheck="false"
            autocomplete="off"
            :class="{ bad: parsed.error }"
            placeholder="A·B + C'"
          />
          <Transition name="clr">
            <button v-if="expr" class="clear" title="Borrar expresión" aria-label="Borrar expresión" @click="clearExpr">✕</button>
          </Transition>
        </div>
        <div class="keys">
          <button v-for="s in symbols" :key="s" @click="insert(s)">{{ s }}</button>
        </div>
        <Transition name="err" mode="out-in">
          <p v-if="parsed.error" key="e" class="error">⚠ {{ parsed.error }}</p>
          <p v-else key="ok" class="okmsg">✓ Expresión válida · {{ graph.vars.join(', ') || 'sin variables' }}</p>
        </Transition>
        <div class="examples">
          <span>Ejemplos</span>
          <button v-for="e in examples" :key="e" @click="setExample(e)">{{ e }}</button>
        </div>
        <div class="legend">
          Operadores: <b>+</b> / <b>|</b> / OR · <b>·</b> / <b>*</b> / <b>&amp;</b> / yuxtaposición (AB) · <b>'</b> / <b>!</b> / <b>~</b> NOT · <b>⊕</b> / <b>^</b> XOR
        </div>
      </div>
    </section>

    <div class="ticker" aria-hidden="true">
      <div class="ticker-track"><span>{{ ticker }}</span><span>{{ ticker }}</span></div>
    </div>

    <!-- CIRCUITO -->
    <section class="circuit-sec">
      <header v-reveal>
        <div class="num">01.</div>
        <h2><span>CIR</span><span class="lime">CUITO.</span></h2>
        <p>Pulsa una entrada para cambiar su valor. Los cables y compuertas en verde llevan un 1.</p>
      </header>
      <div v-reveal="150" class="circuit-card">
        <CircuitView :graph="graph" :values="values" :run-key="runKey" @toggle="toggle" />
        <button class="replay" @click="runKey++">↻ Repetir animación</button>
      </div>
    </section>

    <!-- VERDAD -->
    <section class="truth-sec">
      <div class="truth-left" v-reveal>
        <div class="num">02.</div>
        <h2>TABLA.<br />DE VERDAD.</h2>
        <p>La fila resaltada corresponde a las entradas actuales. Haz clic en cualquier fila para aplicarla al circuito.</p>
        <div class="stats">
          <div class="stat">
            <b><CountUp :value="graph.vars.length" /></b>
            <small>variables</small>
            <i :style="{ width: (graph.vars.length / MAX_VARS) * 100 + '%' }"></i>
          </div>
          <div class="stat">
            <b><CountUp :value="gates" /></b>
            <small>compuertas</small>
            <i :style="{ width: Math.min(100, gates * 10) + '%' }"></i>
          </div>
          <div class="stat">
            <b><CountUp :value="depth" /></b>
            <small>niveles</small>
            <i :style="{ width: Math.min(100, depth * 20) + '%' }"></i>
          </div>
          <div class="stat dark">
            <b><CountUp :value="ones" />/{{ rows.length }}</b>
            <small>filas con F = 1</small>
            <i :style="{ width: (ones / rows.length) * 100 + '%' }"></i>
          </div>
        </div>
      </div>

      <div class="truth-right" v-reveal="150">
        <table :key="runKey">
          <thead>
            <tr>
              <th v-for="v in graph.vars" :key="v">{{ v }}</th>
              <th class="f">F</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="r in rows"
              :key="r.index"
              :class="{ active: r.index === currentRow, one: r.out }"
              :style="{ animationDelay: r.index * 40 + 'ms' }"
              @click="pickRow(r)"
            >
              <td v-for="v in graph.vars" :key="v">{{ +r.env[v] }}</td>
              <td class="f">{{ +r.out }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- FORMAS -->
    <section class="forms-sec">
      <div v-reveal>
        <div class="num">03.</div>
        <h2><span class="lime">FORMA.</span> CANÓNICA</h2>
      </div>
      <div class="forms" v-reveal="150">
        <div class="card">
          <small>Suma de minitérminos</small>
          <p v-if="minterms.length">F = Σ m({{ minterms.join(', ') }})</p>
          <p v-else>F = 0 (contradicción)</p>
        </div>
        <div class="card lime-card">
          <small>Salida actual</small>
          <p class="big">F = {{ +outputNow }}</p>
          <span>{{ graph.vars.map((v) => v + '=' + +env[v]).join('  ') }}</span>
        </div>
        <div class="card">
          <small>Clasificación</small>
          <p v-if="ones === rows.length">Tautología (siempre 1)</p>
          <p v-else-if="ones === 0">Contradicción (siempre 0)</p>
          <p v-else>Contingencia (depende de las entradas)</p>
        </div>
      </div>
    </section>

    <footer>
      <span>CIRCUITOS BOOLEANOS.</span>
      <span>Vue + Vite</span>
    </footer>
  </main>
</template>

<style scoped>
/* ---------- HERO ---------- */
.hero { display: grid; grid-template-columns: 110px 1fr; background: var(--lime); min-height: 100vh; }
.rail { background: var(--ink); color: var(--lime); position: relative; overflow: hidden; animation: slideIn 0.8s cubic-bezier(.2, .7, .2, 1) both; }
.rail span {
  position: absolute; left: 50%; top: 50%;
  writing-mode: vertical-rl; transform: translate(-50%, -50%) rotate(180deg);
  font-family: var(--display); font-size: 120px; line-height: 0.8; letter-spacing: -4px;
  animation: railMove 6s ease-in-out infinite alternate;
}
@keyframes railMove { from { top: 45%; } to { top: 55%; } }
@keyframes slideIn { from { transform: translateX(-100%); } }

.hero-main { padding: 28px 5vw 48px; position: relative; display: flex; flex-direction: column; gap: 18px; }
.meta { display: flex; justify-content: space-between; gap: 16px; font-size: 13px; flex-wrap: wrap; animation: fadeUp 0.8s 0.2s both; }
.photo-block { position: absolute; top: 60px; right: 5vw; width: 220px; height: 150px; background: var(--ink); overflow: hidden; animation: fadeUp 0.9s 0.3s both; }
.chip-art { display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(3, 1fr); gap: 4px; padding: 10px; height: 100%; }
.chip-art i { background: #2a2a2a; animation: blink 1.8s ease-in-out infinite; }
@keyframes blink { 50% { background: var(--lime); transform: scale(0.85); } }

h1 { font-family: var(--display); font-size: clamp(54px, 10vw, 150px); line-height: 0.88; letter-spacing: -0.04em; margin-top: 110px; text-transform: uppercase; }
h1 .line { display: block; overflow: hidden; animation: rise 0.9s calc(0.35s + var(--i) * 0.15s) cubic-bezier(.2, .8, .2, 1) both; }
@keyframes rise { from { transform: translateY(110%) skewY(6deg); opacity: 0; } }
@keyframes fadeUp { from { opacity: 0; transform: translateY(24px); } }
.lead { font-size: 20px; max-width: 560px; animation: fadeUp 0.9s 0.8s both; }

.console { display: flex; align-items: center; gap: 14px; background: var(--ink); padding: 8px 20px; max-width: 760px; animation: fadeUp 0.9s 0.95s both; }
.console label { font-family: var(--display); color: var(--lime); font-size: 34px; }
.console input {
  flex: 1; min-width: 0; background: none; border: 0; outline: 0; color: #fff;
  font-family: var(--display); font-size: clamp(24px, 3.4vw, 40px); padding: 14px 0; caret-color: var(--lime);
}
.console input.bad { color: #ff7a7a; }
.clear { background: var(--lime); color: var(--ink); border: 0; width: 38px; height: 38px; font-family: var(--display); font-size: 16px; flex-shrink: 0; transition: transform 0.2s; }
.clear:hover { transform: rotate(90deg) scale(1.1); }
.clr-enter-active, .clr-leave-active { transition: all 0.2s; }
.clr-enter-from, .clr-leave-to { opacity: 0; transform: scale(0.3) rotate(-90deg); }
.console { transition: box-shadow 0.25s, transform 0.25s; }
.console:focus-within { box-shadow: 10px 10px 0 #fff; transform: translate(-4px, -4px); }

.keys { display: flex; gap: 8px; flex-wrap: wrap; animation: fadeUp 0.9s 1.05s both; }
.keys button { width: 46px; height: 46px; background: #fff; border: 3px solid var(--ink); font-family: var(--display); font-size: 20px; transition: all 0.15s; }
.keys button:hover { background: var(--ink); color: var(--lime); transform: translateY(-4px) rotate(-3deg); }
.keys button:active { transform: scale(0.9); }

.error, .okmsg { font-family: var(--display); font-size: 14px; min-height: 22px; }
.error { color: #b00020; animation: shake 0.4s; }
@keyframes shake { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
.err-enter-active, .err-leave-active { transition: all 0.25s; }
.err-enter-from, .err-leave-to { opacity: 0; transform: translateY(8px); }

.examples { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; animation: fadeUp 0.9s 1.15s both; }
.examples span { font-family: var(--display); font-size: 12px; text-transform: uppercase; }
.examples button { background: transparent; border: 2px solid var(--ink); padding: 6px 12px; font-family: var(--serif); font-style: italic; font-size: 16px; transition: all 0.2s; }
.examples button:hover { background: var(--ink); color: var(--lime); transform: translateY(-3px); }
.legend { font-size: 14px; max-width: 760px; animation: fadeUp 0.9s 1.25s both; }
.legend b { font-family: var(--display); background: var(--ink); color: var(--lime); padding: 0 6px; }

/* ---------- TICKER ---------- */
.ticker { background: var(--ink); color: var(--lime); overflow: hidden; white-space: nowrap; font-family: var(--display); font-size: 22px; padding: 14px 0; }
.ticker-track { display: inline-flex; animation: marquee 40s linear infinite; }
.ticker-track span { padding-right: 2rem; }
@keyframes marquee { to { transform: translateX(-50%); } }

/* ---------- SECCIONES ---------- */
.num { font-family: var(--display); font-size: 18px; margin-bottom: 8px; }
h2 { font-family: var(--display); font-size: clamp(44px, 8vw, 110px); line-height: 0.88; letter-spacing: -0.03em; }
.lime { color: var(--lime); }

.circuit-sec { background: var(--ink); color: #fff; padding: 70px 5vw 60px; }
.circuit-sec header { display: grid; gap: 14px; margin-bottom: 36px; }
.circuit-sec header p { max-width: 520px; font-size: 18px; color: #ccc; }
.circuit-sec .num { color: var(--lime); }
.circuit-card { background: #141414; border: 3px solid #2d2d2d; padding: 24px; position: relative; }
.replay { position: absolute; top: 14px; right: 14px; background: var(--lime); border: 0; padding: 8px 14px; font-family: var(--display); font-size: 12px; transition: transform 0.2s; z-index: 2; }
.replay:hover { transform: rotate(-3deg) scale(1.06); }

.truth-sec { display: grid; grid-template-columns: 1fr 1fr; background: #fff; }
.truth-left { padding: 70px 5vw; display: grid; gap: 20px; align-content: start; }
.truth-left p { font-size: 18px; max-width: 460px; }
.stats { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 10px; }
.stat { border: 3px solid var(--ink); padding: 14px 16px 22px; position: relative; overflow: hidden; transition: transform 0.25s; }
.stat:hover { transform: translateY(-6px) rotate(-1deg); }
.stat b { display: block; font-family: var(--display); font-size: 52px; line-height: 1; }
.stat small { font-style: italic; }
.stat i { position: absolute; left: 0; bottom: 0; height: 8px; background: var(--lime); transition: width 0.8s cubic-bezier(.2, .8, .2, 1); }
.stat.dark { background: var(--ink); color: #fff; }
.stat.dark b { color: var(--lime); }

.truth-right { background: var(--lime); padding: 70px 5vw; display: flex; justify-content: center; align-items: flex-start; max-height: 900px; overflow: auto; }
table { border-collapse: collapse; font-family: var(--display); font-size: 22px; min-width: 260px; }
th { background: var(--ink); color: var(--lime); padding: 10px 22px; position: sticky; top: 0; }
th.f { background: #fff; color: var(--ink); }
td { text-align: center; padding: 8px 22px; border-bottom: 2px solid rgba(0, 0, 0, .18); transition: background 0.2s; }
tbody tr { animation: rowIn 0.5s both; cursor: pointer; }
@keyframes rowIn { from { opacity: 0; transform: translateX(-30px); } }
tbody tr:hover td { background: rgba(255, 255, 255, .55); }
tbody tr.active td { background: var(--ink); color: var(--lime); }
td.f { border-left: 3px solid var(--ink); }
tr.one td.f { background: #fff; }
tr.active td.f { background: var(--lime); color: var(--ink); }

.forms-sec { padding: 70px 5vw; display: grid; gap: 36px; }
.forms { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
.card { border: 3px solid var(--ink); padding: 22px; display: grid; gap: 10px; transition: transform 0.25s, box-shadow 0.25s; }
.card:hover { transform: translate(-5px, -5px); box-shadow: 9px 9px 0 var(--ink); }
.card small { font-family: var(--display); text-transform: uppercase; font-size: 12px; }
.card p { font-size: 22px; font-weight: 700; word-break: break-word; }
.card .big { font-family: var(--display); font-size: 56px; }
.lime-card { background: var(--lime); }
footer { background: var(--ink); color: var(--lime); font-family: var(--display); display: flex; justify-content: space-between; padding: 22px 5vw; flex-wrap: wrap; gap: 8px; }

@media (max-width: 860px) {
  .hero { grid-template-columns: 56px 1fr; }
  .rail span { font-size: 60px; }
  .photo-block { display: none; }
  h1 { margin-top: 30px; }
  .truth-sec { grid-template-columns: 1fr; }
}
</style>
