<template>
  <div class="big-data-container">
    <div v-if="showEnterBtn" class="fullscreen-cover" @click="confirmEnter">
      点击进入全屏模式
    </div>
    <template v-else>
      <header class="header-nav">
        <!-- 左侧导航 -->
        <div class="nav-left">
          <router-link to="/model" class="nav-item" active-class="active">大屏</router-link>
          <router-link
              :to="'/NewCharts/charts'"
              class="nav-item"
              :class="{ active: $route.path.startsWith('/NewCharts') }"
          >
            气象
          </router-link>
          <router-link to="/wind" class="nav-item" active-class="active">风</router-link>
          <router-link to="/home" class="nav-item" active-class="active">系统</router-link>
          <router-link to="/point-cloud" class="nav-item" active-class="active">点云</router-link>
        </div>

        <!-- 中间标题 -->
        <div class="nav-title-container">
          <div class="weather-info">☀️ 28°C 晴</div>
          <div class="nav-title">结构健康监测可视化大屏</div>
          <div class="date-info">{{ currentDate }}</div>
        </div>

        <!-- 右侧导航 -->
        <div class="nav-right">
          <router-link
              to="/model"
              class="nav-item"
              :class="{ active: ['/model', '/NewCharts/charts', '/NewCharts/charts1', '/NewCharts/charts2', '/wind', '/home', 'point-cloud'].includes($route.path) }"
          >
            首页
          </router-link>
          <span class="nav-item">后台</span>
        </div>
      </header>

      <el-main class="main-content">
        <router-view />
      </el-main>
    </template>
  </div>
</template>

<script setup>
import { onMounted, ref, onUnmounted } from 'vue'

const currentDate = ref('')
const showEnterBtn = ref(true)
let retryTimer = null

const enterFullScreen = () => {
  const element = document.documentElement
  if (!document.fullscreenElement) {
    element.requestFullscreen().catch((err) => {
      console.warn('试图进入全屏失败：', err)
    })
  }
}

const confirmEnter = () => {
  showEnterBtn.value = false
  enterFullScreen()
}

const handleFullscreenChange = () => {
  if (!document.fullscreenElement) {
    retryTimer = setTimeout(() => {
      enterFullScreen()
    }, 500)
  }
}

const handleVisibilityChange = () => {
  if (document.visibilityState === 'visible') {
    enterFullScreen()
  }
}

onMounted(() => {
  const updateTime = () => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const date = String(now.getDate()).padStart(2, '0')
    const weekArr = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六']
    currentDate.value = `${year}-${month}-${date} ${weekArr[now.getDay()]}`
  }
  updateTime()
  setInterval(updateTime, 60000)

  document.addEventListener('fullscreenchange', handleFullscreenChange)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  clearTimeout(retryTimer)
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

.fullscreen-cover {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(0,0,0,0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #00eaff;
  font-size: 24px;
  font-weight: bold;
  cursor: pointer;
  text-shadow: 0 0 10px #00fdfd;
}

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
  display: flex;
  align-items: center;
  justify-content: center;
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
  position: absolute;
  top: 0;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 40px;
}
.nav-left {
  left: 30px;
}
.nav-right {
  right: 30px;
}

.nav-title-container {
  position: relative;
  padding: 0 30px;
  background: linear-gradient(to right, rgba(0,255,255,0.1), rgba(0,255,255,0.3), rgba(0,255,255,0.1));
  border: 1px solid #00eaff;
  border-radius: 10px;
  box-shadow: 0 0 12px rgba(0, 255, 255, 0.4);
}

.nav-title {
  font-size: 30px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 3px;
  text-shadow: 0 0 6px #00eaff, 0 0 12px #00eaff;
  white-space: nowrap;
}

/* 通用导航项样式 */
.nav-item {
  cursor: pointer;
  font-size: 20px;
  font-weight: 600;
  color: #00eaff;
  transition: all 0.3s;
  position: relative;
  text-decoration: none;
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0 30px;
  background: linear-gradient(to right, rgba(0,255,255,0.1), rgba(0,255,255,0.3), rgba(0,255,255,0.1));
  border: 1px solid #00eaff;
  border-radius: 10px;
  box-shadow: 0 0 12px rgba(0, 255, 255, 0.4);
}

.nav-title {
  font-size: 38px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 3px;
  text-shadow: 0 0 6px #00eaff, 0 0 12px #00eaff;
  white-space: nowrap;
  flex: 1;
  text-align: center;
}

.weather-info,
.date-info {
  font-size: 16px;
  font-weight: bold;
  color: #00eaff;
  text-shadow: 0 0 6px #00eaff;
  white-space: nowrap;
}
</style>
