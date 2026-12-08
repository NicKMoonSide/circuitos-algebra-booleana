<script setup>
import { ref, watch, onMounted } from 'vue'

const props = defineProps({ value: { type: Number, default: 0 } })
const shown = ref(0)
let raf = 0

function run(to) {
  cancelAnimationFrame(raf)
  const from = shown.value
  const t0 = performance.now()
  const step = (t) => {
    const k = Math.min(1, (t - t0) / 700)
    shown.value = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))
    if (k < 1) raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
}
onMounted(() => run(props.value))
watch(() => props.value, run)
</script>

<template><span>{{ shown }}</span></template>
