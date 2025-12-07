<template>
  <div class="big-data-container">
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
            :class="{ active: ['/model', '/NewCharts/charts', '/NewCharts/charts1', '/NewCharts/charts2', '/wind'].includes($route.path) }"
        >
          首页
        </router-link>
        <span class="nav-item">后台</span>
      </div>
    </header>

    <!-- 主体内容区域 -->
    <el-main class="main-content">
      <router-view />
    </el-main>
  </div>
</template>

<script setup>
import { onMounted, ref} from 'vue';
const currentDate = ref('')
onMounted(() => {
  const updateTime = () => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const date = String(now.getDate()).padStart(2, '0')
    const weekArr = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六']
    const week = weekArr[now.getDay()]
    currentDate.value = `${year}-${month}-${date} ${week}`
  }

  updateTime()
  setInterval(updateTime, 60 * 1000) // 每分钟更新，确保跨天自动变
});
</script>

<style scoped>
/* 引入科技感字体 Orbitron */
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;600;800&display=swap');

/* 整体容器 */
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
  background-color: rgba(0, 10, 50, 0.6); /* 半透明深蓝背景 */
  backdrop-filter: blur(6px); /* 模糊科技感背景 */
  z-index: 1001;

  /* ✅ 炫酷发光边框 */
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

/* 中间标题炫酷样式 */
.nav-title-container {
  position: relative;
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

/* 当前激活页面的导航项样式 */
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

/* 激活项的底部横线动画 */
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

/* 呼吸光动画 */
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

/* 横线滑入动画 */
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

/* 主体内容区域 */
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
