import { createApp } from 'vue'
import '@fontsource/archivo-black'
import '@fontsource/playfair-display/400.css'
import '@fontsource/playfair-display/700.css'
import '@fontsource/playfair-display/400-italic.css'
import './style.css'
import App from './App.vue'

const app = createApp(App)

// v-reveal: aparece con animación al entrar en pantalla.
app.directive('reveal', {
  mounted(el, { value }) {
    el.classList.add('reveal')
    if (value) el.style.setProperty('--d', value + 'ms')
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add('in'); io.disconnect() }
    }, { threshold: 0.12 })
    io.observe(el)
  },
})

app.mount('#app')
