<template>
  <div class="vibration-container">
    <div class="chart-block">
      <div ref="Chart1" class="chart-box"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import request from '../../utils/request';
import {App} from "../../App.ts";
import * as THREE from 'three';
import fft from 'fft-js';
import { selectedDate } from '@/stores/dateStore'
import { ID } from '@/operation/OperationBase.ts'

const selectedSensor = ref(1); // 默认选择传感器1
const renderer = ref(null); // 添加渲染器
const raycaster = new THREE.Raycaster();
const Chart1 = ref(null);
const Chart2 = ref(null);
const option1 = {
  backgroundColor: '#03044a',
  title: {
    left: 'center',
    top: 10,
    text: 'Real Time Temperature 实时温度',
    textStyle: {
      color: '#ffffff',
      fontSize: 18,
      fontWeight: 'bold',
    },
  },
  grid: {
    top: 70,
    bottom: 50,
    left: '14%',
    right: '8%',
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: '#1c1c3a',
    borderColor: '#00eaff',
    textStyle: {
      color: '#fff',
      fontSize: 12,
    },
    axisPointer: {
      type: 'line',
      lineStyle: {
        color: '#00eaff',
        width: 1,
      },
    },
  },
  legend: {
    top: 40,
    textStyle: {
      color: '#fff',
      fontSize: 14,
    },
  },
  xAxis: {
    type: 'category',
    name: 'Time 时间',
    nameLocation: 'middle',
    nameGap: 30,
    nameTextStyle: {
      color: '#ffffff',
      fontSize: 14,
      fontWeight: 'bold',
    },
    axisLine: { lineStyle: { color: '#ffffff' } },
    axisLabel: { color: '#ffffff', fontSize: 12 },
    splitLine: {
      show: false,
      lineStyle: { type: 'dashed', color: '#666' },
    },
    data: [],
  },
  yAxis: {
    type: 'value',
    name: 'Temperature 温度 (°C)',
    nameLocation: 'center',
    nameRotate: 90,
    nameGap: 50,
    nameTextStyle: {
      color: '#ffffff',
      fontSize: 14,
      fontWeight: 'bold',
    },
    axisLine: { lineStyle: { color: '#ffffff' } },
    axisLabel: { color: '#ffffff', fontSize: 12 },
    splitLine: {
      show: true,
      lineStyle: { type: 'dashed', color: '#666' },
    },
  },
  series: [
    {
      name: 'Temperature',
      data: [],
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: { color: '#00eaff', width: 2 },
      itemStyle: {
        normal: { opacity: 0 },
        emphasis: {
          opacity: 1,
          color: '#00eaff',
          borderColor: '#fff',
          borderWidth: 2,
        },
      },
    },
  ],
  dataZoom: [{ type: 'inside', start: 0, end: 100 }],
};


let chartInstance1 = null;
let chartInstance2 = null;
let scene;

onMounted(() => {
  if (Chart1.value) {
    // 初始化 Chart1
    chartInstance1 = echarts.init(Chart1.value);
    chartInstance1.setOption(option1); // 设置图表选项

    // 初始化时获取传感器1的数据
    getDataByDate(selectedDate.value, selectedSensor.value);
    setTimeout(()=>{
      scene = App.scene.getScene()
    },500)
  }
  watch(ID, (newVal) => {
    if (!newVal || newVal.type !== 'temperature') return;
    const sensorIndex = newVal.id - 1100;
    handleSensorClick(sensorIndex);
  });
});

const handleSensorClick =(sensorIndex) => {
  // 更新当前传感器的图表数据
  getDataByDate(selectedDate.value, sensorIndex);
  // 更新选中的传感器
  selectedSensor.value = sensorIndex;
};
const getDataByDate = (date, sensorIndex) =>  {
  let formattedDate = formatDate(date);

  function getVibrationUrl(sensorIndex: number, formattedDate: string): string {
    // 动态生成 URL
    return `http://127.0.0.1:9091/temperature${sensorIndex}?date=${formattedDate}`;
  }

  let url = getVibrationUrl(sensorIndex, formattedDate);
  // 请求第一个数据源
  request.axiosInstance.get(url).then(res => {
    if (!res.data || !Array.isArray(res.data.line)) {
      return;
    }
    updateChartOption1(sensorIndex, res.data, 1);
  });
};
const updateChartOption1 = (sensorIndex, newData, chartIndex) => {
  let lineData = Array.isArray(newData?.line) ? newData.line : [];
  let dataMap = {};
  lineData.forEach(item => {
    let timeString = item.date;
    let date = new Date(timeString);
    let hour = date.getHours(); // 获取小时部分
    let minute = date.getMinutes(); // 获取分钟部分
    let time = hour.toString().padStart(2, '0') + ':' + minute.toString().padStart(2, '0');
    dataMap[time] = {
      value: item.value,
      tooltipText: item.value !== null ? `Humidity ${item.value}%` : '暂无数据'
    };
  });

  let timePoints = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute++) {
      let time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      timePoints.push(time);
    }
  }
  // 手动添加第二天的"00:00"
  timePoints.push('00:00');

  option1.xAxis.data = timePoints;
  option1.series[0].data = timePoints.map(time => {
    return {
      value: dataMap[time] ? dataMap[time].value : null,
      tooltipText: dataMap[time] ? dataMap[time].tooltipText : ''
    };
  });
  chartInstance1.setOption(option1);
};

watch(selectedDate,(newVal) => {
  getDataByDate(newVal, selectedSensor.value);
});

const  formatDate = (date) => {
  let year = date.getFullYear();
  let month = (date.getMonth() + 1).toString().padStart(2, '0');
  let day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};
</script>

<style scoped>
.vibration-container {
  display: flex;
  flex-direction: column;
  height: 100%; /* ✅ 让其占满 leftTop 高度 */
  background: #03044a;
}

.chart-block {
  flex: 1; /* 每个图表占据 1/2 高度 */
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.chart-box {
  padding-top: 1.5em;
  flex: 1;
  width: 100%;
  background: transparent;
}

.date-picker-box {
  margin-top: 10px;
  text-align: left;
}
</style>
