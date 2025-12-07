<template>
  <div class="app">
    <div class="top-area">
      <div class="leftTop">
        <Vibration />
      </div>
      <div class="centerTop">
        <RadarChart />
      </div>
      <div class="rightArea">
        <div class="rightTop-list">
          <Stress />
        </div>
        <div class="rightTop-list">
          <Displacement />
        </div>
      </div>
    </div>

    <div class="bottom-area">
      <div class="content">
        <PieChart1 />
      </div>
      <div class="content">
        <Temperature />
      </div>
      <div class="content">
        <PieChart2 />
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import RadarChart from '@/views/manager/Model.vue'
import Vibration from '@/views/manager/Vibration.vue'
import Stress from '@/views/manager/Stress.vue'
import Temperature from "@/views/manager/Temperature.vue";
import Displacement from "@/views/manager/Displacement.vue";
import PieChart1 from "@/views/manager/PieChart1.vue";
import PieChart2 from "@/views/manager/PieChart2.vue";

// 动态设置根字体大小，便于 rem 缩放
const setRemUnit = () => {
  const baseWidth = 1920;
  const html = document.documentElement;
  const width = html.clientWidth;
  html.style.fontSize = (width / baseWidth) * 16 + 'px';
};

onMounted(() => {
  setRemUnit();
  window.addEventListener('resize', setRemUnit);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', setRemUnit);
});
</script>

<style scoped lang="less">
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  width: 100%;
  overflow: hidden; // 禁止滚动
  background: #03044a;
  font-family: "Microsoft YaHei", sans-serif;
}
.app {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 60px 16px 16px; // 顶部保留导航高度
  box-sizing: border-box;
}
/* 顶部区域 */
.top-area {
  display: grid;
  grid-template-columns: 26% 48% 26%;
  flex: 1;
  gap: 0.5rem;
  margin-left: -1em;
}
/* 底部区域 */
.bottom-area {
  display: flex;
  justify-content: space-between;
  margin-top: 1rem; // 增加上下区域间距
  height: 34%; // 视口剩余空间的一部分
  gap: 0.5rem;
}
/* 每块内容 */
.bottom-area .content {
  flex: 1;
  padding: 0.5rem;
  background: rgba(13, 36, 81, 0.7);
  border: 1px solid #0D2451;
  border-radius: 0.5rem;
  box-sizing: border-box;
}
/* 公共区域模块样式 */
.leftTop,
.centerTop,
.rightArea,
.content {
  background: rgba(13, 36, 81, 0.7);
  padding: 1rem;
  height: 100%;
  border-radius: 0.5rem;
  box-sizing: border-box;
  border: 1px solid rgba(0, 234, 255, 0.3); /* 轻微蓝光边框 */
  box-shadow: 0 0 10px rgba(0, 234, 255, 0.2); /* 发光效果 */
}
/* 左侧模块内容布局 */
.leftTop {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

/* 中间模块内容 */
.centerTop {
  display: flex;
  justify-content: center;
  align-items: center;
}

/* 右侧模块整体布局 */
.rightArea {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.rightTop-list {
  flex: 1;
  max-height: 100%;
  overflow: hidden;
}

/* 图像样式 */
.content img {
  width: 100%;
  height: auto;
  object-fit: cover;
  border-radius: 0.375rem;
}

/* 标题样式 */
.title {
  font-size: 1rem;
  font-weight: bold;
  color: #00eaff;
  margin-bottom: 0.5rem;
  text-align: center;
  background: linear-gradient(to right, #005eaa, #00eaff);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
/* 自定义底部三个图表宽度比例 */
.bottom-area .content:nth-child(1) {
  flex: 1;
}
.bottom-area .content:nth-child(2) {
  flex: 1.5; // Temperature 区域变宽
}
.bottom-area .content:nth-child(3) {
  flex: 1;
}
</style>
