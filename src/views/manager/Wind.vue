<template>
  <div class="wind-dashboard">
    <div class="dashboard-header">
      <div class="wind-info">
        最新风速：<span class="value">{{ wind }}</span>
      </div>
      <div class="wind-info">
        最新风向：<span class="value">{{ direction }}</span>
      </div>
    </div>
    <div class="date-picker-wrapper">
      <el-date-picker v-model="selectedDate" type="date" placeholder="选择日期" />
    </div>
    <div class="main-layout">
      <!-- 左侧图表 -->
      <div class="charts-left">
        <div class="chart-box" ref="chart1El"></div>
        <div class="chart-box" ref="chart2El"></div>
      </div>
      <!-- 右侧风向图 -->
      <div class="svg-container">
        <svg width="100%" height="100%">
          <g transform="translate(280, 226)">
            <!-- 虚线径向线条 -->
            <g v-for="index in 16" :key="'line' + index">
              <line
                  x1="100"
                  y1="100"
                  :x2="100 + Math.sin((index - 1) * Math.PI / 8) * 270"
                  :y2="100 - Math.cos((index - 1) * Math.PI / 8) * 270"
                  stroke="#00eaff"
                  stroke-dasharray="5,5"
              />
            </g>
            <!-- 圆形刻度 -->
            <g v-for="i in 6" :key="'circle' + i">
              <circle
                  cx="100"
                  cy="100"
                  :r="speedToRadius(i * 5)"
                  fill="none"
                  stroke="#00f6ff"
                  stroke-width="2"
              />
            </g>
            <!-- 角度箭头 -->
            <polygon :points="arrowPoints" fill="#ff0044" stroke="#fff" stroke-width="1" />
            <!-- 东南西北方向 -->
            <text x="100" y="-190" class="direction-label" text-anchor="middle">N 北</text>
            <text x="100" y="405" class="direction-label" text-anchor="middle">S 南</text>
            <text x="-210" y="105" class="direction-label" text-anchor="middle">W 西</text>
            <text x="405" y="105" class="direction-label" text-anchor="middle">E 东</text>
            <g v-for="i in 15" :key="'angle-' + i">
              <text
                  v-if="i !== 4 && i !== 8 && i !== 12"
                  :x="100 + Math.sin(i * 22.5 * Math.PI / 180) * 300"
                  :y="100 - Math.cos(i * 22.5 * Math.PI / 180) * 300"
                  class="angle-label"
                  text-anchor="middle"
                  alignment-baseline="middle"
              >
                {{ (i * 22.5).toFixed(1) }}°
              </text>
            </g>
          </g>
        </svg>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, getCurrentInstance } from 'vue'
import * as echarts from 'echarts'
import { selectedDate } from '@/stores/dateStore'

// 模板中图表容器对应的 DOM 引用
const chart1El = ref(null)
const chart2El = ref(null)

// 风速、风向等显示数据（响应式变量）
const wind = ref('')
const direction = ref('')
const windDirection = ref(45) // 默认风向角度，可根据需要调整
const arrowPoints = ref('')

// 定义第一个图表（风速）的配置项
const option1 = ref({
  backgroundColor: 'transparent',
  title: {
    text: '1-min Mean Speed 1分钟平均风速',
    left: 'center',
    top: 10,
    textStyle: {
      color: '#00eaff',
      fontSize: 18,
      fontWeight: 'bold',
      textShadowColor: '#003d66',
      textShadowBlur: 8
    }
  },
  grid: {
    top: 60,
    bottom: 50,
    left: '10%',
    right: '6%'
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: '#0f1325',
    borderColor: '#ffe600',
    textStyle: {
      color: '#ffffff',
      fontSize: 12
    },
    axisPointer: {
      type: 'line',
      lineStyle: {
        color: '#ffe600',
        width: 1
      }
    }
  },
  legend: {
    show: true,
    top: 15,
    right: 30,
    textStyle: {
      color: '#00eaff',
      fontWeight: 'bold',
      fontSize: 14,
      textShadowColor: '#003d66',
      textShadowBlur: 6
    },
    itemWidth: 14,
    itemHeight: 6,
    icon: 'roundRect'
  },
  xAxis: {
    type: 'category',
    name: 'Time 时间',
    nameLocation: 'middle',
    nameGap: 30,
    nameTextStyle: {
      color: '#00eaff',
      fontWeight: 'bold',
      fontSize: 14,
      textShadowColor: '#003d66',
      textShadowBlur: 6
    },
    axisLine: {
      lineStyle: {
        color: '#00eaff'
      }
    },
    axisLabel: {
      color: '#ffffff',
      fontSize: 12
    },
    splitLine: {
      show: true,
      lineStyle: {
        type: 'dashed',
        color: '#0e2a45'
      }
    },
    data: []
  },
  yAxis: {
    type: 'value',
    name: 'Wind Speed 风速(m/s)',
    nameLocation: 'center',
    nameRotate: 90,
    nameGap: 40,
    nameTextStyle: {
      color: '#00eaff',
      fontWeight: 'bold',
      fontSize: 14,
      textShadowColor: '#003d66',
      textShadowBlur: 6
    },
    axisLine: {
      lineStyle: {
        color: '#00eaff'
      }
    },
    axisLabel: {
      color: '#ffffff',
      fontSize: 12
    },
    splitLine: {
      show: true,
      lineStyle: {
        type: 'dashed',
        color: '#0e2a45'
      }
    }
  },
  series: [
    {
      name: '风速',
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: {
        width: 4,
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 1,
          y2: 0,
          colorStops: [
            { offset: 0, color: '#00f6ff' },
            { offset: 1, color: '#ffe600' }
          ]
        },
        shadowColor: 'rgba(0, 246, 255, 0.4)',
        shadowBlur: 10
      },
      itemStyle: {
        color: '#00f6ff',
        opacity: 0
      },
      emphasis: {
        itemStyle: {
          opacity: 1,
          color: '#ffe600',
          borderColor: '#ffffff',
          borderWidth: 2
        }
      },
      data: []
    }
  ],
  dataZoom: [
    {
      type: 'inside',
      start: 0,
      end: 100
    }
  ]
})

// 定义第二个图表（风向）的配置项
const option2 = ref({
  backgroundColor: 'transparent',
  title: {
    text: '1-min Mean Speed 1分钟平均风向',
    left: 'center',
    top: 10,
    textStyle: {
      color: '#00eaff',
      fontSize: 18,
      fontWeight: 'bold',
      textShadowColor: '#003d66',
      textShadowBlur: 8
    }
  },
  grid: {
    top: 60,
    bottom: 50,
    left: '10%',
    right: '6%'
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: '#0f1325',
    borderColor: '#00c6ff',
    textStyle: {
      color: '#ffffff',
      fontSize: 12
    },
    axisPointer: {
      type: 'line',
      lineStyle: {
        color: '#00ffb0',
        width: 1
      }
    }
  },
  legend: {
    show: true,
    icon: 'circle',
    top: 15,
    right: 30,
    textStyle: {
      color: '#00eaff',
      fontSize: 14,
      fontWeight: 'bold',
      textShadowColor: '#003d66',
      textShadowBlur: 6
    }
  },
  xAxis: {
    type: 'category',
    name: 'Time 时间',
    nameLocation: 'middle',
    nameGap: 30,
    nameTextStyle: {
      color: '#00eaff',
      fontWeight: 'bold',
      fontSize: 14,
      textShadowColor: '#003d66',
      textShadowBlur: 6
    },
    axisLine: {
      lineStyle: {
        color: '#00eaff'
      }
    },
    axisLabel: {
      color: '#ffffff',
      fontSize: 12
    },
    splitLine: {
      show: true,
      lineStyle: {
        type: 'dashed',
        color: '#0e2a45'
      }
    },
    data: []
  },
  yAxis: {
    type: 'value',
    name: 'Wind Direction 风向(°)',
    nameLocation: 'center',
    nameRotate: 90,
    nameGap: 40,
    nameTextStyle: {
      color: '#00eaff',
      fontWeight: 'bold',
      fontSize: 14,
      textShadowColor: '#003d66',
      textShadowBlur: 6
    },
    axisLine: {
      lineStyle: {
        color: '#00eaff'
      }
    },
    axisLabel: {
      color: '#ffffff',
      fontSize: 12
    },
    splitLine: {
      show: true,
      lineStyle: {
        type: 'dashed',
        color: '#0e2a45'
      }
    }
  },
  series: [
    {
      name: '风向',
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: {
        width: 4,
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 1,
          y2: 0,
          colorStops: [
            { offset: 0, color: '#00c6ff' },
            { offset: 1, color: '#00ffb0' }
          ]
        },
        shadowColor: 'rgba(0, 198, 255, 0.5)',
        shadowBlur: 10
      },
      itemStyle: {
        color: '#00c6ff',
        opacity: 0
      },
      emphasis: {
        itemStyle: {
          opacity: 1,
          color: '#00ffb0',
          borderColor: '#ffffff',
          borderWidth: 2
        }
      },
      data: []
    }
  ],
  dataZoom: [
    {
      type: 'inside',
      start: 0,
      end: 100
    }
  ]
})

// 保存 echarts 实例（非响应式变量）
let Chart1, Chart2

// 获取全局实例以访问挂载的 $request
const { proxy } = getCurrentInstance()

// 工具方法：将风速转换为圆形刻度半径（可按需调整）
function speedToRadius(speed) {
  return speed * 9;
}

// 工具方法：格式化日期为 'yyyy-MM-dd'
function formatDate(date) {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// 根据日期请求风速、风向数据，并更新图表及风向箭头
function getDataByDate(date) {
  const formattedDate = formatDate(date);

  // 请求风速数据接口
  proxy.$request.axiosInstance.get(`/wind?date=${formattedDate}`).then(res => {
    const lineData1 = res.data?.line || [];
    const dataMap = {};
    lineData1.forEach(item => {
      const timeString = item.date;
      const dt = new Date(timeString);
      const hour = dt.getHours();
      const minute = dt.getMinutes();
      const time = hour.toString().padStart(2, '0') + ':' + minute.toString().padStart(2, '0');
      dataMap[time] = {
        value: item.value,
        tooltipText: item.value !== null ? `Humidity ${item.value}%` : '暂无数据'
      };
    });
    const timePoints = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute++) {
        timePoints.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`);
      }
    }
    // 手动添加第二天的 "00:00"
    timePoints.push('00:00');

    option1.value.xAxis.data = timePoints;
    option1.value.series[0].data = timePoints.map((time, index) => {
      let value = dataMap[time] ? dataMap[time].value : null;
      let tooltipText = dataMap[time] ? `Humidity ${dataMap[time].value}%` : '';
      if (index === 1440) {
        value = null;
      }
      return { value, tooltipText };
    });
    Chart1.setOption(option1.value);

    // 请求风向数据接口
    proxy.$request.axiosInstance.get(`/wind2?date=${formattedDate}`).then(res => {
      const lineData2 = res.data?.line || [];
      const dataMap = {};
      lineData2.forEach(item => {
        const timeString = item.date;
        const dt = new Date(timeString);
        const hour = dt.getHours();
        const minute = dt.getMinutes();
        const time = hour.toString().padStart(2, '0') + ':' + minute.toString().padStart(2, '0');
        dataMap[time] = {
          value: item.value,
          tooltipText: item.value !== null ? `Humidity ${item.value}%` : '暂无数据'
        };
      });
      const timePoints = [];
      for (let hour = 0; hour < 24; hour++) {
        for (let minute = 0; minute < 60; minute++) {
          timePoints.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`);
        }
      }
      timePoints.push('00:00');

      option2.value.xAxis.data = timePoints;
      option2.value.series[0].data = timePoints.map((time, index) => {
        let value = dataMap[time] ? dataMap[time].value : null;
        let tooltipText = dataMap[time] ? `Humidity ${dataMap[time].value}%` : '';
        if (index === 1440) {
          value = null;
        }
        return { value, tooltipText };
      });
      Chart2.setOption(option2.value);

      // 更新最新数据展示：风速和风向
      const latestData1 = lineData1[lineData1.length - 1];
      if (latestData1) {
        wind.value = latestData1.value;
      }
      const latestData = lineData2[lineData2.length - 1];
      if (latestData) {
        direction.value = latestData.value;
        windDirection.value = latestData.value;
        // 固定点坐标
        const fixedX = 100, fixedY = 100;
        const radius = 45;
        const angle = (windDirection.value - 90) * Math.PI / 180;
        const x1 = fixedX;
        const y1 = fixedY;
        const x2 = fixedX + Math.cos(angle + 2 * Math.PI / 3) * radius;
        const y2 = fixedY + Math.sin(angle + 2 * Math.PI / 3) * radius;
        const x3 = fixedX + Math.cos(angle - 2 * Math.PI / 3) * radius;
        const y3 = fixedY + Math.sin(angle - 2 * Math.PI / 3) * radius;
        arrowPoints.value = `${x1},${y1} ${x2},${y2} ${x3},${y3}`;
      }
    });
  });
}

onMounted(() => {
  Chart1 = echarts.init(chart1El.value);
  Chart2 = echarts.init(chart2El.value);
  // 初始加载数据
  getDataByDate(selectedDate.value);
  // 每分钟刷新一次
  setInterval(() => {
    getDataByDate(selectedDate.value);
  }, 60000);
});

watch(selectedDate, (newVal) => {
  getDataByDate(newVal);
});
</script>

<style scoped>
html, body {
  height: 100%;
  margin: 0;
  overflow: hidden;
}

.wind-dashboard {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: radial-gradient(circle at center, #061838 0%, #03044a 100%);
  color: #00eaff;
  font-family: 'Arial', sans-serif;
}

.dashboard-header {
  display: flex;
  justify-content: center;
  gap: 5rem;
  padding-top: 1.5rem;
  font-size: 25px;
  font-weight: bold;
  color: #00eaff;
  text-shadow: 0 0 8px #007fff;
}

.date-picker-wrapper {
  position: absolute;
  margin-left: 30vh;
  margin-top: 10vh;
}

.wind-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 7vh;
}

.wind-info .value {
  font-size: 25px;
  font-weight: bold;
  color: #ffe600;
  text-shadow: 0 0 8px #ffd700;
}

.main-layout {
  flex: 1;
  display: flex;
  overflow: hidden;
  padding: 0 1rem;
  box-sizing: border-box;
}

.charts-left {
  flex: 0 0 40%;
  display: flex;
  flex-direction: column;
  gap: 3rem;
  justify-content: center;
  margin-left: 4rem;
}

.chart-box {
  flex: 0 0 30%;
  background: rgba(0, 0, 0, 0.25);
  border-radius: 12px;
  box-shadow: 0 0 12px #00eaff;
}

.svg-container {
  flex: 0 0 45%;
  margin-left: 10rem;
  margin-top: 7.5rem;
  height: 75%;
  display: flex;
  background: rgba(0, 0, 0, 0.15);
  border: 1px solid #00eaff;
  border-radius: 12px;
  box-shadow: 0 0 10px #00eaff inset;
}

.direction-label {
  font-size: 18px;
  fill: #00eaff;
  font-weight: bold;
  text-shadow: 0 0 5px #00f6ff;
}

.angle-label {
  font-size: 14px;
  fill: #00eaff;
  font-weight: bold;
  text-shadow: 0 0 4px #00f6ff;
}

:deep(.el-date-editor) {
  background-color: transparent !important;
  border: none !important;
  color: #fff !important;
}
</style>
