<script setup>
import { computed } from 'vue'
import { layout } from '../lib/layout.js'

const props = defineProps({
  graph: { type: Object, required: true },
  values: { type: Array, required: true },
  runKey: { type: Number, default: 0 },
})
const emit = defineEmits(['toggle'])

const lay = computed(() => layout(props.graph))
const nodes = computed(() => props.graph.nodes)

const SHAPES = {
  and: 'M-42,-30 H0 A30,30 0 0 1 0,30 H-42 Z',
  or: 'M-42,-30 Q-8,-30 30,0 Q-8,30 -42,30 Q-24,0 -42,-30 Z',
  xor: 'M-34,-30 Q0,-30 30,0 Q0,30 -34,30 Q-16,0 -34,-30 Z',
  not: 'M-30,-24 L18,0 L-30,24 Z',
}
const LABEL = { and: 'AND', or: 'OR', xor: 'XOR', not: 'NOT' }
const isGate = (n) => n.kind in SHAPES
const delay = (d) => `${0.15 + d * 0.28}s`

const rootOn = computed(() => props.values[props.graph.root])
</script>

<template>
  <div class="scroller">
    <svg
      :key="runKey"
      class="circuit"
      :width="lay.width"
      :height="lay.height"
      :viewBox="`0 0 ${lay.width} ${lay.height}`"
    >
      <g class="grid-dots">
        <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.3" fill="#2b2b2b" />
        </pattern>
        <rect width="100%" height="100%" fill="url(#dots)" />
      </g>

      <!-- cables -->
      <g v-for="w in lay.wires" :key="w.id">
        <path :d="w.d" pathLength="1" class="wire base" :style="{ animationDelay: delay(w.depth - 1) }" />
        <path v-if="values[w.from]" :d="w.d" class="wire on" :style="{ animationDelay: delay(w.depth) }" />
        <path v-if="values[w.from]" :d="w.d" class="wire flow" />
      </g>

      <!-- entradas y compuertas -->
      <g
        v-for="n in nodes"
        :key="n.id"
        :transform="`translate(${lay.pos[n.id].x},${lay.pos[n.id].y})`"
      >
        <g v-if="n.kind === 'var' || n.kind === 'const'" class="pop" :style="{ animationDelay: '0.05s' }">
          <g
            :class="['switch', { on: values[n.id], locked: n.kind === 'const' }]"
            @click="n.kind === 'var' && emit('toggle', n.name)"
          >
            <circle r="26" class="sw-ring" />
            <circle r="26" class="sw-pulse" v-if="values[n.id]" />
            <text class="sw-label" text-anchor="middle" dy="0.35em">{{ n.kind === 'var' ? n.name : +n.value }}</text>
          </g>
          <text class="sw-val" y="46" text-anchor="middle">{{ +values[n.id] }}</text>
        </g>

        <g v-else-if="isGate(n)" class="pop" :style="{ animationDelay: delay(n.depth - 0.6) }">
          <g :class="['gate', { on: values[n.id] }]">
            <path :d="SHAPES[n.kind]" class="gate-shape" />
            <path v-if="n.kind === 'xor'" d="M-46,-30 Q-28,0 -46,30" class="gate-extra" />
            <circle v-if="n.kind === 'not'" cx="24" cy="0" r="6" class="gate-bubble" />
            <text class="gate-label" :x="n.kind === 'not' ? -12 : -8" dy="0.35em" text-anchor="middle">{{ LABEL[n.kind] }}</text>
          </g>
          <text class="sw-val" :x="n.kind === 'not' ? 14 : 18" y="-38" text-anchor="middle">{{ +values[n.id] }}</text>
        </g>
      </g>

      <!-- salida -->
      <g :transform="`translate(${lay.outPos.x},${lay.outPos.y})`" class="pop" :style="{ animationDelay: delay(lay.outCol) }">
        <g :class="['lamp', { on: rootOn }]">
          <circle r="34" class="lamp-halo" />
          <circle r="22" class="lamp-core" />
          <text class="lamp-label" text-anchor="middle" dy="0.35em">F</text>
        </g>
        <text class="sw-val" y="52" text-anchor="middle">{{ +rootOn }}</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.scroller { overflow: auto; padding: 8px 0; }
.circuit { display: block; margin: 0 auto; }
.wire { fill: none; stroke-linejoin: round; }
.wire.base {
  stroke: #4a4a4a; stroke-width: 3;
  stroke-dasharray: 1; stroke-dashoffset: 1;
  animation: draw 0.7s cubic-bezier(.6, 0, .2, 1) forwards;
}
.wire.on {
  stroke: var(--lime); stroke-width: 3.5; opacity: 0;
  animation: fade 0.3s ease forwards;
  filter: drop-shadow(0 0 5px var(--lime));
}
.wire.flow {
  stroke: #111; stroke-width: 2; stroke-dasharray: 3 17;
  animation: flow 0.9s linear infinite;
}
@keyframes draw { to { stroke-dashoffset: 0; } }
@keyframes fade { to { opacity: 1; } }
@keyframes flow { to { stroke-dashoffset: -20; } }

.pop { transform-box: fill-box; transform-origin: center; opacity: 0; animation: pop 0.55s cubic-bezier(.2, 1.4, .4, 1) forwards; }
@keyframes pop { from { opacity: 0; transform: scale(0.3); } to { opacity: 1; transform: scale(1); } }

.switch { cursor: pointer; }
.switch.locked { cursor: default; }
.sw-ring { fill: #181818; stroke: #666; stroke-width: 3; transition: all 0.25s; }
.switch:hover:not(.locked) .sw-ring { stroke: var(--lime); transform: scale(1.08); }
.switch.on .sw-ring { fill: var(--lime); stroke: #111; }
.sw-pulse { fill: none; stroke: var(--lime); stroke-width: 2; animation: pulse 1.6s ease-out infinite; }
@keyframes pulse { from { r: 26; opacity: 0.9; } to { r: 44; opacity: 0; } }
.sw-label { font-family: 'Archivo Black', sans-serif; font-size: 22px; fill: #ddd; pointer-events: none; }
.switch.on .sw-label { fill: #111; }
.sw-val { font-family: 'Archivo Black', sans-serif; font-size: 12px; fill: #8a8a8a; }

.gate-shape { fill: #181818; stroke: #8a8a8a; stroke-width: 3; transition: fill 0.3s, stroke 0.3s; stroke-linejoin: round; }
.gate-extra { fill: none; stroke: #8a8a8a; stroke-width: 3; transition: stroke 0.3s; }
.gate-bubble { fill: #181818; stroke: #8a8a8a; stroke-width: 3; transition: all 0.3s; }
.gate-label { font-family: 'Archivo Black', sans-serif; font-size: 12px; fill: #bbb; transition: fill 0.3s; }
.gate.on .gate-shape { fill: var(--lime); stroke: #111; }
.gate.on .gate-extra, .gate.on .gate-bubble { stroke: var(--lime); }
.gate.on .gate-bubble { fill: var(--lime); }
.gate.on .gate-label { fill: #111; }
.gate { filter: none; transition: filter 0.3s; }
.gate.on { filter: drop-shadow(0 0 8px rgba(182, 242, 58, .55)); }

.lamp-halo { fill: none; stroke: #444; stroke-width: 2; stroke-dasharray: 4 6; animation: spin 14s linear infinite; transform-box: fill-box; transform-origin: center; }
.lamp-core { fill: #181818; stroke: #8a8a8a; stroke-width: 3; transition: all 0.3s; }
.lamp-label { font-family: 'Archivo Black', sans-serif; font-size: 22px; fill: #ddd; }
.lamp.on .lamp-core { fill: var(--lime); stroke: #111; }
.lamp.on .lamp-label { fill: #111; }
.lamp.on .lamp-halo { stroke: var(--lime); }
.lamp.on { filter: drop-shadow(0 0 14px var(--lime)); }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
