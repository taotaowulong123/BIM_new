<template>
  <el-config-provider :locale="elementLocale">
  <div class="big-data-container" :data-lang="currentLocale === 'en' ? 'en' : 'zh'">
      <header class="header-nav">
        <!-- 左侧导航 -->
        <div class="nav-left">
          <button
              type="button"
              class="nav-item nav-button"
              :class="{ active: route.path === '/model' }"
              @click.stop="navigateTo('Model')"
          >
            {{ t('header.nav.screen') }}
          </button>
          <button
              type="button"
              class="nav-item nav-button"
              :class="{ active: route.path.startsWith('/NewCharts') }"
              @click.stop="navigateTo('realDate')"
          >
            {{ t('header.nav.weatherCharts') }}
          </button>
          <button
              type="button"
              class="nav-item nav-button"
              :class="{ active: route.path === '/wind' }"
              @click.stop="navigateTo('Wind')"
          >
            {{ t('header.nav.wind') }}
          </button>
          <button
              type="button"
              class="nav-item nav-button"
              :class="{ active: route.path === '/home' }"
              @click.stop="navigateTo('Home')"
          >
            {{ t('header.nav.system') }}
          </button>
          <!-- <router-link to="/point-cloud" class="nav-item" active-class="active">点云</router-link> -->
          <span class="nav-item" style="cursor: not-allowed; opacity: 0.5;">{{ t('header.nav.pointCloud') }}</span>
        </div>

        <!-- 中间标题 -->
        <div class="nav-title-container">
          <div class="weather-info">{{ t('header.weather') }}</div>
          <div class="nav-title">{{ t('header.title') }}</div>
          <div class="date-info">{{ currentDate }}</div>
        </div>

        <!-- 右侧导航 -->
        <div class="nav-right">
          <button
              type="button"
              class="nav-item nav-button"
              :class="{ active: route.path === '/model' }"
              @click.stop="navigateTo('Model')"
          >
            {{ t('header.nav.home') }}
          </button>
          <span class="nav-item">{{ t('header.nav.admin') }}</span>
          <!-- 语言切换 -->
          <el-dropdown trigger="click" @command="onLocaleChange" class="locale-dropdown" popper-class="locale-popper">
            <span class="nav-item locale-trigger">
              {{ currentLocale === 'en' ? 'EN' : '中' }} ▾
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="zh-CN" :class="{ active: currentLocale === 'zh-CN' }">中文</el-dropdown-item>
                <el-dropdown-item command="en" :class="{ active: currentLocale === 'en' }">English</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <el-main class="main-content">
        <router-view v-slot="{ Component, route: viewRoute }">
          <keep-alive>
            <component v-if="viewRoute.meta.keepAlive" :is="Component" />
          </keep-alive>
          <component v-if="!viewRoute.meta.keepAlive" :is="Component" />
        </router-view>
      </el-main>
  </div>
  </el-config-provider>
</template>

<script setup>
import { onActivated, onMounted, ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ElConfigProvider } from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import enLocale from 'element-plus/es/locale/lang/en'
import { setLocale } from '../i18n'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const currentLocale = computed(() => locale.value)
const elementLocale = computed(() => (locale.value === 'en' ? enLocale : zhCn))

const navigateTo = (name) => {
  if (route.name !== name) {
    router.push({ name })
  }
}

const onLocaleChange = (lang) => {
  setLocale(lang)
}

const currentDate = ref('')

const updateTime = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const date = String(now.getDate()).padStart(2, '0')
  // 用 Intl 按 locale 取星期文案，避免 t() 处理 i18n 数组键的歧义
  const intlLocale = locale.value === 'en' ? 'en-US' : 'zh-CN'
  const weekday = new Intl.DateTimeFormat(intlLocale, { weekday: 'short' }).format(now)
  currentDate.value = `${year}-${month}-${date} ${weekday}`
}

// 切语言时同步刷新日期，避免周几仍残留前一语言的字符串
watch(locale, () => updateTime())

onMounted(() => {
  updateTime()
  setInterval(updateTime, 60000)
})

onActivated(() => {
  window.dispatchEvent(new Event('resize'))
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;600;800&display=swap');

.big-data-container {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: transparent;
  font-family: 'Orbitron', 'DIN', 'Arial', sans-serif;
}

/* 头部导航区域 */
.header-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 70px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  column-gap: 20px;
  align-items: center;
  padding: 0 20px;
  background-color: rgba(0, 10, 50, 0.6);
  backdrop-filter: blur(6px);
  z-index: 1001;

  border: 2px solid #00eaff;
  border-radius: 0px;
  box-shadow:
      0 0 8px #00eaff,
      0 0 16px rgba(0, 234, 255, 0.4),
      inset 0 0 10px rgba(0, 234, 255, 0.2);
  margin: 0px; /* 上下左右留白 */
  box-sizing: border-box;
}
.header-nav::before {
  content: "";
  position: absolute;
  top: -2px;
  left: -2px;
  right: -2px;
  bottom: -2px;
  border: 2px solid rgba(0, 234, 255, 0.3);
  box-shadow:
      0 0 10px rgba(0, 234, 255, 0.2),
      0 0 20px rgba(0, 234, 255, 0.1);
  pointer-events: none;
  z-index: -1;
}

/* 左右导航区域 */
.nav-left,
.nav-right {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  position: relative;
  z-index: 2;
}

.nav-left {
  justify-self: start;
  flex-wrap: nowrap;
  z-index: 4;
}

.nav-right {
  justify-self: end;
  z-index: 3;
}


/* 通用导航项样式 */
.nav-item {
  cursor: pointer;
  font-size: 16px;
  font-weight: 600;
  color: #00eaff;
  transition: all 0.3s;
  position: relative;
  text-decoration: none;
  white-space: nowrap;
}

.nav-button {
  appearance: none;
  border: 0;
  min-width: 52px;
  height: 32px;
  padding: 0 8px;
  background: transparent;
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.nav-item:hover {
  color: #ffd666;
  transform: scale(1.05);
}

.nav-item.active {
  color: #00fdfd;
  font-weight: 800;
  text-shadow:
      0 0 4px #00fdfd,
      0 0 10px #00eaff,
      0 0 20px #00d5ff,
      0 0 30px rgba(0, 255, 255, 0.5);
  animation: pulseGlow 2s infinite ease-in-out;
}

.nav-item.active::after {
  content: '';
  position: absolute;
  bottom: -6px;
  left: 50%;
  transform: translateX(-50%);
  width: 0%;
  height: 2px;
  background: linear-gradient(to right, #00ffe0, #00cfff);
  border-radius: 2px;
  box-shadow: 0 0 8px #00ffe0;
  animation: underlineSlide 0.6s forwards ease-out;
}

@keyframes pulseGlow {
  0%, 100% {
    text-shadow:
        0 0 4px #00fdfd,
        0 0 10px #00eaff,
        0 0 20px #00d5ff;
  }
  50% {
    text-shadow:
        0 0 8px #00fdfd,
        0 0 20px #00fdfd,
        0 0 30px #00fdfd;
  }
}

@keyframes underlineSlide {
  from {
    width: 0%;
    opacity: 0.3;
  }
  to {
    width: 60%;
    opacity: 1;
  }
}

.main-content {
  flex: 1;
  overflow-y: auto;
  background-color: transparent;
  padding: 0;
  margin-top: 70px; /* 留出头部 */
}
.main-content::-webkit-scrollbar {
  display: none;
}
.nav-title-container {
  justify-self: center;
  width: clamp(360px, 34vw, 680px);
  height: 44px;
  min-width: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 14px;
  background: linear-gradient(to right, rgba(0,255,255,0.1), rgba(0,255,255,0.3), rgba(0,255,255,0.1));
  border: 1px solid #00eaff;
  border-radius: 10px;
  box-shadow: 0 0 12px rgba(0, 255, 255, 0.4);
  box-sizing: border-box;
  line-height: 1;
  pointer-events: none;
  position: relative;
  z-index: 1;
}

.nav-title {
  font-size: clamp(18px, 1.8vw, 26px);
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 1.5px;
  text-shadow: 0 0 6px #00eaff, 0 0 12px #00eaff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1 1 auto;
  min-width: 0;
  text-align: center;
  line-height: 1.2;
}

.weather-info,
.date-info {
  font-size: 13px;
  font-weight: bold;
  color: #00eaff;
  text-shadow: 0 0 6px #00eaff;
  white-space: nowrap;
  flex-shrink: 0;
}

/* 英文 Latin 字形比中文字宽且视觉重量更大，相同 font-size 下显得更大，统一压一档 */
.big-data-container[data-lang="en"] .nav-item {
  font-size: 14px;
}
.big-data-container[data-lang="en"] .nav-title {
  font-size: clamp(16px, 1.5vw, 22px);
  letter-spacing: 1px;
}
.big-data-container[data-lang="en"] .weather-info,
.big-data-container[data-lang="en"] .date-info {
  font-size: 12px;
}
.big-data-container[data-lang="en"] .locale-trigger {
  font-size: 13px;
}

.locale-dropdown {
  outline: none;
}
.locale-trigger {
  font-size: 14px;
  padding: 4px 8px;
  border: 1px solid #00eaff;
  border-radius: 4px;
  background: rgba(0, 234, 255, 0.08);
  user-select: none;
}
.locale-trigger:hover {
  background: rgba(0, 234, 255, 0.18);
}
</style>

<!-- 非 scoped：dropdown popper 通过 teleport 挂到 body 上，scoped 选择器无法命中 -->
<style>
.locale-popper.el-popper {
  z-index: 20000 !important;
}
.locale-popper.el-popper .el-dropdown-menu__item.active {
  background-color: rgba(0, 234, 255, 0.18);
  color: #00fdfd;
  font-weight: 700;
}
.locale-popper.el-popper .el-dropdown-menu__item.active::before {
  content: '✓';
  margin-right: 6px;
  color: #00fdfd;
  font-weight: 700;
}
.locale-popper.el-popper .el-dropdown-menu__item.active:hover {
  background-color: rgba(0, 234, 255, 0.28);
  color: #00fdfd;
}

/* 英文 Orbitron 比中文视觉更宽更重，子组件内的元素（glb 按钮、lm 标签页）也压一档 */
/* Vue scoped CSS 是 class+attr=0,0,2,0，与单层 [data-lang="en"] 选择器打平。
   用 .big-data-container[data-lang="en"] 提高到 1 attr+1 class+1 attr=0,0,3,0；
   再叠 !important 兜底 css 加载顺序问题 */
.big-data-container[data-lang="en"] .lm_header .lm_tab,
[data-lang="en"] .lm_header .lm_tab {
  font-size: 11px !important;
  letter-spacing: 0.2px !important;
  font-weight: 600 !important;
  padding-left: 10px !important;
  padding-right: 10px !important;
}
.big-data-container[data-lang="en"] .glb-bar .glb-button,
.big-data-container[data-lang="en"] .glb-button {
  font-size: 12px !important;
  letter-spacing: 0.2px !important;
  font-weight: 600 !important;
  padding: 1px 6px !important;
}
</style>
