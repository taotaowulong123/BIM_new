<template>
  <div class="a" v-cloak>
    <!-- 左侧：结构物分布 -->
    <div class="map-container">
      <div class="neon-title">结构物分布</div>
      <!-- 图表容器，未初始化前隐藏 -->
      <div ref="charts" class="chart-container" :style="{ visibility: chartReady ? 'visible' : 'hidden' }"></div>
      <button @click="returnToNationalMap" class="neon-button">
        返回全国地图
      </button>
    </div>

    <!-- 右侧：总览统计 -->
    <div class="stats-container">
      <div class="neon-title">总览</div>

      <div class="stat-card">
        <i class="fas fa-database stat-icon"></i>
        <div class="stat-text">
          <div class="label">总数据量(条)</div>
          <div class="value">{{ totalData }}</div>
          <div class="diff">+{{ difference }} 本日</div>
        </div>
      </div>

      <div class="stat-card">
        <i class="fas fa-folder-open stat-icon"></i>
        <div class="stat-text">
          <div class="label">发布项目(个)</div>
          <div class="value">10</div>
          <div class="diff">+2 本日</div>
        </div>
      </div>

      <div class="stat-card">
        <i class="fas fa-building stat-icon"></i>
        <div class="stat-text">
          <div class="label">结构物(个)</div>
          <div class="value">1</div>
          <div class="diff">+0 本日</div>
        </div>
      </div>

      <div class="stat-card">
        <i class="fas fa-cogs stat-icon"></i>
        <div class="stat-text">
          <div class="label">设备(个)</div>
          <div class="value">30</div>
          <div class="diff">+2 本日</div>
        </div>
      </div>

      <!-- 构件健康状态 -->
      <div class="neon-title" style="margin-top:16px">构件健康状态</div>
      <div class="stat-card">
        <i class="fas fa-cubes stat-icon"></i>
        <div class="stat-text">
          <div class="label">构件总数</div>
          <div class="value">{{ componentStats.total }}</div>
        </div>
      </div>
      <div class="stat-card">
        <i class="fas fa-check-circle stat-icon" style="color:#00ff88"></i>
        <div class="stat-text">
          <div class="label">正常</div>
          <div class="value" style="color:#00ff88">{{ componentStats.normal }}</div>
        </div>
      </div>
      <div class="stat-card">
        <i class="fas fa-exclamation-triangle stat-icon" style="color:#ff4444"></i>
        <div class="stat-text">
          <div class="label">异常</div>
          <div class="value" style="color:#ff4444">{{ componentStats.abnormal }}</div>
        </div>
      </div>
      <div class="stat-card">
        <i class="fas fa-clock stat-icon" style="color:#ffaa00"></i>
        <div class="stat-text">
          <div class="label">待检测</div>
          <div class="value" style="color:#ffaa00">{{ componentStats.pending }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import china from '@/assets/china.json'
import guangdong from '@/assets/guangdong.json'
import guangzhou from '@/assets/guangzhou.json'

export default {
  data() {
    return {
      chartReady: false,
      yesterdayTotalData: 0,
      totalData: 0,
      difference: 0,
      timer: null,
      currentMap: 'china',
      points: [
        { name: '华南理工大学五山校区', value: [113.351807, 23.157889], itemStyle: { color: '#00EEFF' } }
      ],
      componentStats: { total: 0, normal: 0, abnormal: 0, pending: 0 }
    }
  },
  mounted() {
    this.initCharts()
    this.updateData()
    this.loadComponentStats()
    this.timer = setInterval(this.updateData, 60000)
  },
  beforeUnmount() {
    clearInterval(this.timer)
  },
  methods: {
    updateData() {
      const now = new Date()
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      const msToMidnight = midnight - now
      this.$request.axiosInstance.get('/totalRowCount').then(res => {
        const count = res.data != null ? res.data : res
        if (msToMidnight < 10) {
          this.yesterdayTotalData = count
          this.difference = 0
        }
        this.totalData = count
        this.difference = count - this.yesterdayTotalData
      })
    },
    loadComponentStats() {
      this.$request.axiosInstance.get('/api/component/stats').then(res => {
        if (res.code === '200') this.componentStats = res.data
      })
    },
    returnToNationalMap() {
      if (this.currentMap === 'china') return
      const chart = echarts.getInstanceByDom(this.$refs.charts)
      const opt = chart.getOption()
      opt.geo[0].map = 'china'
      opt.geo[0].regions = []
      chart.clear()
      chart.setOption(opt)
      chart.off('click')
      chart.on('click', this.handleMapClick)
      this.currentMap = 'china'
    },
    initCharts() {
      const chart = echarts.init(this.$refs.charts)
      echarts.registerMap('china', china)
      const option = {
        backgroundColor: 'transparent',
        geo: {
          map: 'china', zoom: 1.25,
          label: {
            normal: { show: true, textStyle: { color: '#00f6ff' } },
            emphasis: { textStyle: { color: '#00f6ff' } }
          },
          itemStyle: {
            normal: {
              borderColor: '#00f6ff', borderWidth: 1,
              areaColor: {
                type: 'radial', x: 0.5, y: 0.5, r: 0.8,
                colorStops: [
                  { offset: 0, color: 'rgba(0,246,255,0)' },
                  { offset: 1, color: 'rgba(0,246,255,0.3)' }
                ]
              }
            },
            emphasis: { areaColor: '#00688d', borderWidth: 0 }
          }
        },
        series: [{
          type: 'effectScatter', coordinateSystem: 'geo', effectType: 'ripple',
          rippleEffect: { period: 5, scale: 6, brushType: 'stroke' }, zlevel: 2,
          symbolSize: 12, itemStyle: { color: '#00EEFF' }, data: this.points
        }]
      }
      chart.setOption(option)
      chart.on('click', this.handleMapClick)
      this.chartReady = true
    },
    handleMapClick(params) {
      if (params.region?.name === '广东') this.updateMapToGuangdong()
    },
    updateMapToGuangdong() {
      const chart = echarts.getInstanceByDom(this.$refs.charts)
      echarts.registerMap('guangdong', guangdong)
      const opt = chart.getOption()
      opt.geo[0].map = 'guangdong'
      opt.geo[0].regions = []
      opt.geo[0].label.normal = { show: true, textStyle: { color: '#00f6ff' } }
      opt.series[0].data = this.points
      chart.clear()
      chart.setOption(opt)
      chart.off('click')
      chart.on('click', p => { if (p.region?.name === '广州市') this.updateMapToGuangzhou() })
      this.currentMap = 'guangdong'
    },
    updateMapToGuangzhou() {
      const chart = echarts.getInstanceByDom(this.$refs.charts)
      echarts.registerMap('guangzhou', guangzhou)
      const opt = chart.getOption()
      opt.geo[0].map = 'guangzhou'
      opt.geo[0].regions = []
      chart.clear()
      chart.setOption(opt)
      this.currentMap = 'guangzhou'
    }
  }
}
</script>

<style scoped>
/* 隐藏未编译内容，避免闪烁 */
[v-cloak] { display: none; }

.a {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;

  display: flex;
  align-items: flex-start;
  padding-top: 4rem;
  background: radial-gradient(circle at center, #020d29 0%, #030b27 100%);
  overflow: hidden;
}



/* 地图区 */
.map-container {
  flex: 0 0 60%;
  position: relative;
  padding: 2rem;
  box-sizing: border-box;
  margin-top: 3rem;
}
.chart-container {
  width: 800px;
  height: 600px;
  margin: 0 auto;
}

/* 统计区 */
.stats-container {
  flex: 0 0 40%;
  padding: 2rem;
  box-sizing: border-box;
  margin-top: 3rem;
  max-height: calc(100vh - 7rem);
  overflow-y: auto;
  scrollbar-gutter: stable;
  padding-right: 1.5rem;
}

.stats-container::-webkit-scrollbar {
  width: 6px;
}

.stats-container::-webkit-scrollbar-thumb {
  background: rgba(0, 234, 255, 0.45);
  border-radius: 999px;
}

.stats-container::-webkit-scrollbar-track {
  background: rgba(0, 234, 255, 0.08);
}

/* 霓虹通用标题 */
.neon-title {
  color: #00f6ff;
  font-size: 32px;
  text-align: center;
  margin-bottom: 2rem;
  text-shadow:
      0 0 6px #00f6ff,
      0 0 12px #00eaff,
      0 0 20px #00eaff;
}

/* 霓虹按钮 */
.neon-button {
  position: absolute;
  bottom: -5rem;
  left: 50%;
  transform: translateX(-50%);
  padding: 0.8rem 2rem;
  font-size: 1rem;
  color: #00eaff;
  background: transparent;
  border: 1px solid #00eaff;
  border-radius: 4px;
  text-shadow: 0 0 6px #00eaff;
  box-shadow:
      0 0 10px #00eaff,
      inset 0 0 5px #00eaff;
  cursor: pointer;
  transition: all 0.3s;
}
.neon-button:hover {
  color: #ffffff;
  box-shadow:
      0 0 20px #00eaff,
      inset 0 0 10px #00eaff;
  transform: translateX(-50%) scale(1.05);
}

/* 玻璃感统计卡片 */
.stat-card {
  display: flex;
  align-items: center;
  background: rgba(255,255,255,0.05);
  border: 1px solid #00eaff;
  border-radius: 8px;
  backdrop-filter: blur(10px);
  padding: 1rem;
  margin-top: 3rem;
  box-shadow:
      0 0 10px rgba(0,238,255,0.4),
      inset 0 0 5px rgba(0,238,255,0.2);
  transition: transform 0.3s, box-shadow 0.3s;
}
.stat-card:hover {
  transform: translateY(-5px);
  box-shadow:
      0 0 20px rgba(0,238,255,0.6),
      inset 0 0 10px rgba(0,238,255,0.3);
}

/* 图标 */
.stat-icon {
  font-size: 48px;
  color: #00f6ff;
  margin-right: 1rem;
  text-shadow:
      0 0 6px #00f6ff,
      0 0 12px #00eaff;
}

/* 文本 */
.stat-text .label {
  color: #ffffff;
  font-size: 14px;
  margin-bottom: 0.4rem;
}
.stat-text .value {
  color: #00f6ff;
  font-size: 28px;
  font-weight: bold;
  min-height: 34px;
  line-height: 34px;
  text-shadow:
      0 0 6px #00f6ff,
      0 0 12px #00eaff;
}
.stat-text .diff {
  color: #7cff00;
  font-size: 14px;
  margin-top: 0.2rem;
}
</style>
