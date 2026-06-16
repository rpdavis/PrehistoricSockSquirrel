import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import 'trix/dist/trix.css'
import Trix from 'trix'

// Allow YouTube/Vimeo iframes in Trix (for video embeds)
document.addEventListener('trix-before-initialize', () => {
  if (Trix?.config?.dompurify) {
    Trix.config.dompurify.ADD_TAGS = [...(Trix.config.dompurify.ADD_TAGS || []), 'iframe']
    Trix.config.dompurify.ADD_ATTR = [...(Trix.config.dompurify.ADD_ATTR || []), 'allow', 'allowfullscreen', 'frameborder', 'src', 'width', 'height', 'title', 'class', 'alt']
  }
})

createApp(App).use(router).mount('#app')
