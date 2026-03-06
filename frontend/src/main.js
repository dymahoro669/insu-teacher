import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import vant from 'vant'
import 'vant/lib/index.css'
import './assets/styles.css'

// 移动端调试工具
// import VConsole from 'vconsole'
// new VConsole()

const app = createApp(App)
app.use(router)
app.use(vant)
app.mount('#app')
