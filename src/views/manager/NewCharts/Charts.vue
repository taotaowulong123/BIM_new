<template>
  <div class="chart-container">
    <el-row :gutter="10">
      <el-col :xs="24" :sm="24" :md="12">
        <el-card class="chart-card">
          <div ref="chart1El" class="chart"></div>
          <div class="date-wrapper">
            <el-date-picker v-model="selectedDate" type="date" placeholder="选择日期" />
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="24" :md="12">
        <el-card class="chart-card">
          <div ref="chart2El" class="chart"></div>
          <div class="date-wrapper">
            <el-date-picker v-model="selectedDate" type="date" placeholder="选择日期" />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="10">
      <el-col :xs="24" :sm="24" :md="12">
        <el-card class="chart-card">
          <div ref="chart3El" class="chart"></div>
          <div class="date-wrapper">
            <el-date-picker v-model="selectedDate" type="date" placeholder="选择日期" />
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="24" :md="12">
        <el-card class="chart-card">
          <div ref="newChart2El" class="chart"></div>
          <div class="date-wrapper">
            <el-date-picker v-model="selectedDate" type="date" placeholder="选择日期" />
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, getCurrentInstance } from 'vue'
import * as echarts from 'echarts'

import { selectedDate } from '@/stores/dateStore'

// 获取全局实例（用于访问全局属性，比如 $request）
const { proxy } = getCurrentInstance()

// 定义模板中 DOM 的 ref，引入图表容器
const chart1El = ref(null)
const chart2El = ref(null)
const chart3El = ref(null)
const newChart2El = ref(null)

// 保存 echarts 实例（非响应式变量）
let Chart1 = null
let Chart2 = null
let Chart3 = null
let newChart2 = null

// 定义各个图表的配置项（使用 ref 包裹，以便后续修改配置时访问 .value）
const option1 = ref({
  backgroundColor: 'transparent',
  title: {
    text: 'Air Temperature',
    left: 'center',
    top: 0,
    textStyle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#00f6ff',
      textShadowColor: '#00f6ff',
      textShadowBlur: 10
    }
  },
  grid: {
    top: 60,
    bottom: 60,
    left: 70,
    right: 20
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderColor: '#00f6ff',
    textStyle: {
      color: '#fff'
    },
    axisPointer: {
      type: 'line',
      lineStyle: {
        color: '#00f6ff',
        type: 'dashed'
      }
    }
  },
  legend: {
    top: 5,
    right: 20,
    itemWidth: 10,
    itemHeight: 10,
    icon: 'circle',
    textStyle: {
      color: '#00f6ff',
      fontSize: 12
    },
    data: ['Air Temperature']
  },
  xAxis: {
    type: 'category',
    name: 'Time',
    nameLocation: 'middle',
    nameGap: 30,
    nameTextStyle: {
      fontSize: 14,
      fontWeight: 'bold',
      color: '#00f6ff'
    },
    data: [],
    axisLine: {
      lineStyle: {
        color: '#00f6ff'
      }
    },
    axisLabel: {
      color: '#fff',
      interval: 239,
      fontSize: 10
    },
    splitLine: {
      show: false,
      lineStyle: {
        type: 'dashed',
        color: '#177ca1'
      }
    }
  },
  yAxis: {
    type: 'value',
    name: 'Temperature (\u2103)',
    nameLocation: 'middle',
    nameGap: 50,
    nameRotate: 90,
    nameTextStyle: {
      fontSize: 14,
      fontWeight: 'bold',
      color: '#00f6ff'
    },
    axisLine: {
      lineStyle: {
        color: '#00f6ff'
      }
    },
    axisLabel: {
      color: '#fff',
      fontSize: 10
    },
    splitLine: {
      show: false,
      lineStyle: {
        type: 'dashed',
        color: '#177ca1'
      }
    }
  },
  series: [
    {
      name: 'Air Temperature',
      data: [],
      type: 'line',
      smooth: false,
      symbol: 'none',
      lineStyle: {
        width: 3,
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#00f6ff' },
          { offset: 0.5, color: '#34e89e' },
          { offset: 1, color: '#fefb72' }
        ])
      },
      itemStyle: {
        color: '#00f6ff'
      }
    }
  ],
  toolbox: { show: false },
  dataZoom: [
    { type: 'inside', start: 0, end: 100 }
  ]
})

const option2 = ref({
  backgroundColor: 'transparent',
  title: {
    text: 'Humidity',
    left: 'center',
    top: 0,
    textStyle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#00f6ff',
      textShadowColor: '#00f6ff',
      textShadowBlur: 10
    }
  },
  grid: {
    top: 60,
    bottom: 60,
    left: 70,
    right: 20
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderColor: '#00f6ff',
    textStyle: { color: '#fff' },
    axisPointer: {
      type: 'line',
      lineStyle: { color: '#00f6ff', type: 'dashed' }
    }
  },
  legend: {
    top: 5,
    right: 20,
    icon: 'circle',
    itemWidth: 10,
    itemHeight: 10,
    textStyle: { color: '#00f6ff', fontSize: 12 },
    data: ['Humidity']
  },
  xAxis: {
    type: 'category',
    name: 'Time',
    nameLocation: 'middle',
    nameGap: 30,
    nameTextStyle: { fontSize: 14, fontWeight: 'bold', color: '#00f6ff' },
    data: [],
    axisLine: { lineStyle: { color: '#00f6ff' } },
    axisLabel: { color: '#fff', interval: 239, fontSize: 10 },
    splitLine: { show: false, lineStyle: { type: 'dashed', color: '#177ca1' } }
  },
  yAxis: {
    type: 'value',
    name: 'Humidity (%)',
    nameLocation: 'middle',
    nameGap: 40,
    nameRotate: 90,
    nameTextStyle: { fontSize: 14, fontWeight: 'bold', color: '#00f6ff' },
    axisLine: { lineStyle: { color: '#00f6ff' } },
    axisLabel: { color: '#fff', fontSize: 10 },
    splitLine: { show: false, lineStyle: { type: 'dashed', color: '#177ca1' } }
  },
  series: [
    {
      name: 'Humidity',
      data: [],
      type: 'line',
      smooth: false,
      symbol: 'none',
      lineStyle: {
        width: 3,
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#2980b9' },
          { offset: 1, color: '#6dd5fa' }
        ])
      },
      itemStyle: { color: '#2980b9' }
    }
  ],
  toolbox: { show: false },
  dataZoom: [{ type: 'inside', start: 0, end: 100 }]
})

const option3 = ref({
  backgroundColor: 'transparent',
  title: {
    text: 'Hourly Rainfall',
    left: 'center',
    top: 10,
    textStyle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#00f6ff',
      textShadowColor: '#00f6ff',
      textShadowBlur: 10
    }
  },
  grid: { top: 60, bottom: 60, left: 70, right: 20 },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderColor: '#00f6ff',
    textStyle: { color: '#fff' },
    axisPointer: { type: 'shadow' }
  },
  legend: {
    top: 10,
    right: 20,
    icon: 'rect',
    itemWidth: 20,
    itemHeight: 10,
    textStyle: { color: '#00f6ff', fontSize: 12 },
    data: ['Rainfall']
  },
  xAxis: {
    type: 'category',
    name: 'Time',
    nameLocation: 'middle',
    nameGap: 30,
    nameTextStyle: { fontSize: 14, fontWeight: 'bold', color: '#00f6ff' },
    data: [],
    axisLine: { lineStyle: { color: '#00f6ff' } },
    axisLabel: { color: '#fff', fontSize: 10 },
    splitLine: { show: false, lineStyle: { type: 'dashed', color: '#177ca1' } }
  },
  yAxis: {
    type: 'value',
    name: 'Rainfall (mm)',
    nameLocation: 'middle',
    nameGap: 50,
    nameRotate: 90,
    nameTextStyle: { fontSize: 14, fontWeight: 'bold', color: '#00f6ff' },
    axisLine: { lineStyle: { color: '#00f6ff' } },
    axisLabel: { color: '#fff', fontSize: 10 },
    splitLine: { show: false, lineStyle: { type: 'dashed', color: '#177ca1' } }
  },
  series: [
    {
      name: 'Rainfall',
      type: 'bar',
      data: [],
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#1abc9c' },
          { offset: 1, color: '#16a085' }
        ])
      }
    }
  ],
  toolbox: { show: false },
  dataZoom: [{ type: 'inside', start: 0, end: 100 }]
})

const option4 = ref({
  backgroundColor: 'transparent',
  title: {
    text: 'Solar Radiation',
    left: 'center',
    top: 10,
    textStyle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#00f6ff',
      textShadowColor: '#00f6ff',
      textShadowBlur: 10
    }
  },
  grid: { top: 60, bottom: 60, left: 70, right: 20 },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderColor: '#00f6ff',
    textStyle: { color: '#fff' },
    axisPointer: {
      type: 'line',
      lineStyle: { color: '#00f6ff', type: 'dashed' }
    }
  },
  legend: {
    top: 10,
    right: 20,
    icon: 'circle',
    itemWidth: 10,
    itemHeight: 10,
    textStyle: { color: '#00f6ff', fontSize: 12 },
    data: ['Solar Radiation']
  },
  xAxis: {
    type: 'category',
    name: 'Time',
    nameLocation: 'middle',
    nameGap: 30,
    nameTextStyle: { fontSize: 14, fontWeight: 'bold', color: '#00f6ff' },
    data: [],
    axisLine: { lineStyle: { color: '#00f6ff' } },
    axisLabel: { color: '#fff', interval: 239, fontSize: 10 },
    splitLine: { show: false, lineStyle: { type: 'dashed', color: '#177ca1' } }
  },
  yAxis: {
    type: 'value',
    name: 'Intensity (W/\u33a1)',
    nameLocation: 'middle',
    nameGap: 50,
    nameRotate: 90,
    nameTextStyle: { fontSize: 14, fontWeight: 'bold', color: '#00f6ff' },
    axisLine: { lineStyle: { color: '#00f6ff' } },
    axisLabel: { color: '#fff', fontSize: 10 },
    splitLine: { show: false, lineStyle: { type: 'dashed', color: '#177ca1' } }
  },
  series: [
    {
      name: 'Solar Radiation',
      data: [],
      type: 'line',
      smooth: false,
      symbol: 'none',
      lineStyle: {
        width: 3,
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#f7971e' },
          { offset: 1, color: '#ffd200' }
        ])
      },
      itemStyle: { color: '#f7971e' }
    }
  ],
  toolbox: { show: false },
  dataZoom: [{ type: 'inside', start: 0, end: 100 }]
})

// 格式化日期为 'YYYY-MM-DD'
function formatDate(date) {
  const year = date.getFullYear()
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const day = date.getDate().toString().padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 根据日期请求各图表数据
function getDataByDate(date) {
  const formattedDate = formatDate(date)

  // 请求第一个图表数据
  proxy.$request.axiosInstance.get(`/charts1?date=${formattedDate}`).then((res) => {
    const lineData1 = res.data?.line || []
    const dataMap = {}
    lineData1.forEach((item) => {
      const d = new Date(item.date)
      const time = d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0')
      dataMap[time] = { value: item.value, tooltipText: item.value !== null ? `Humidity ${item.value}%` : '暂无数据' }
    })
    const timePoints = []
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute++) {
        timePoints.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`)
      }
    }
    timePoints.push('00:00')
    option1.value.xAxis.data = timePoints
    option1.value.series[0].data = timePoints.map((time, index) => {
      let value = dataMap[time] ? dataMap[time].value : null
      if (index === 1440) value = null
      return { value, tooltipText: dataMap[time] ? `Humidity ${dataMap[time].value}%` : '' }
    })
    Chart1.setOption(option1.value)
  })

  // 请求第二个图表数据
  proxy.$request.axiosInstance.get(`/charts2?date=${formattedDate}`).then((res) => {
    const lineData2 = res.data?.line || []
    const dataMap = {}
    lineData2.forEach((item) => {
      const d = new Date(item.date)
      const time = d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0')
      dataMap[time] = { value: item.value, tooltipText: item.value !== null ? `Humidity ${item.value}%` : '暂无数据' }
    })
    const timePoints = []
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute++) {
        timePoints.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`)
      }
    }
    timePoints.push('00:00')
    option2.value.xAxis.data = timePoints
    option2.value.series[0].data = timePoints.map((time, index) => {
      let value = dataMap[time] ? dataMap[time].value : null
      if (index === 1440) value = null
      return { value, tooltipText: dataMap[time] ? `Humidity ${dataMap[time].value}%` : '' }
    })
    Chart2.setOption(option2.value)
  })

  // 请求第三个图表数据（对应 option4 并更新 newChart2 图表）
  proxy.$request.axiosInstance.get(`/charts3?date=${formattedDate}`).then((res) => {
    const lineData3 = res.data?.line || []
    const dataMap = {}
    lineData3.forEach((item) => {
      const d = new Date(item.date)
      const time = d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0')
      dataMap[time] = { value: item.value, tooltipText: item.value !== null ? `Humidity ${item.value}%` : '暂无数据' }
    })
    const timePoints = []
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute++) {
        timePoints.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`)
      }
    }
    timePoints.push('00:00')
    option4.value.series[0].data = timePoints.map((time, index) => {
      let value = dataMap[time] ? dataMap[time].value : null
      if (index === 1440) value = null
      return { value, tooltipText: dataMap[time] ? `Humidity ${dataMap[time].value}%` : '' }
    })
    newChart2.setOption(option4.value)
  })

  // 请求第四个图表数据（条形图，对应 option3 和 Chart3）
  proxy.$request.axiosInstance.get(`/charts4?date=${formattedDate}`).then((res) => {
    const barData = res.data
    const seriesData = Array.from({ length: 24 }, (_, i) => {
      const dataItem = barData.find((item) => item.line === i)
      return dataItem ? dataItem.value : 0
    })
    option3.value.xAxis.data = Array.from({ length: 24 }, (_, i) => i + 1)
    option3.value.series[0].data = seriesData
    Chart3.setOption(option3.value)
  })
}

onMounted(() => {
  // 初始化 echarts 实例
  Chart1 = echarts.init(chart1El.value)
  Chart2 = echarts.init(chart2El.value)
  Chart3 = echarts.init(chart3El.value)
  newChart2 = echarts.init(newChart2El.value)

  // 注册窗口 resize 事件
  window.addEventListener('resize', () => {
    Chart1?.resize()
    Chart2?.resize()
    Chart3?.resize()
    newChart2?.resize()
  })

  // 构造 24 小时的时间点数据
  const timePoints = []
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute++) {
      timePoints.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`)
    }
  }
  timePoints.push('00:00')
  option1.value.xAxis.data = timePoints
  option2.value.xAxis.data = timePoints
  option4.value.xAxis.data = timePoints

  // 初始加载数据及定时刷新（每分钟刷新一次）
  getDataByDate(selectedDate.value)
  setInterval(() => {
    getDataByDate(selectedDate.value)
  }, 60000)
})

// 当 selectedDate 改变时，重新请求数据
watch(selectedDate, (newVal) => {
  getDataByDate(newVal)
})
</script>

<style scoped>
.chart-container {
  max-width: 1100px; /* 控制最大宽度，可根据需要调整 */
  margin: 10px auto 0;
  padding: 10px;
}

:deep(.el-row) {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}

:deep(.el-col) {
  padding: 10px;
  box-sizing: border-box;
  flex: 1 1 100%;
  max-width: 100%;
}

@media (min-width: 768px) {
  :deep(.el-col) {
    flex: 1 1 48%;
    max-width: 48%;
  }
}

.chart-card {
  margin-top: 35px;
  background: rgba(0, 0, 50, 0.7);
  border-radius: 10px;
  box-shadow: 0 0 15px #00f6ff;
  padding: 10px;
  margin-bottom: 20px;
}

.chart {
  width: 100%;
  height: 220px;
}

.date-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 10px;
}
</style>
