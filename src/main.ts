import { createApp } from 'vue';
import App from './App.vue';
import router from './router/index';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import enLocale from 'element-plus/es/locale/lang/en';
import emitter from '../src/utils/EventBus.js';
import request from "../src/utils/request";
import * as echarts from 'echarts';
import axios from "axios";
import '@fortawesome/fontawesome-free/css/all.css'
import '@fortawesome/fontawesome-free/js/all.js'
import i18n, { getLocale } from './i18n'


const app = createApp(App);

const defaultServerUrl = 'http://127.0.0.1:9091';
request.init(defaultServerUrl);
app.config.globalProperties.$request = request;

// 获取配置文件中的 serverUrl
axios.get('/config.json').then((res) => {
    app.config.globalProperties.$config = res.data;

    // 使用配置中的 serverUrl 初始化请求实例
    const serverUrl = app.config.globalProperties.$config?.serverUrl || defaultServerUrl;
    request.init(serverUrl);  // 初始化请求
    app.config.globalProperties.$request = request;  // 确保此处挂载到全局属性
});

// 注册全局属性
app.config.globalProperties.$baseEventBus = emitter;
app.config.globalProperties.$baseUrl = import.meta.env.VUE_APP_BASEURL;

// 使用 ElementPlus 插件（locale 跟随当前 i18n 语言）
const elementLocale = getLocale() === 'en' ? enLocale : zhCn;
app.use(ElementPlus, { size: 'small', locale: elementLocale });
app.use(i18n);
app.use(router);

// 挂载应用
app.mount('#app');

// 👇 加上这一行，挂载后才显示 body
window.addEventListener('DOMContentLoaded', () => {
    document.body.style.opacity = '1'
})
