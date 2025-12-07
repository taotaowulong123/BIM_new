<template>
  <div class="vibration-container">
    <div class="chart-block" style="margin-top: -1rem">
      <div ref="Chart1" class="chart-box"></div>
    </div>

    <div class="chart-block">
      <div ref="Chart2" class="chart-box"></div>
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
  backgroundColor: 'transparent',
  title: {
    text: 'Time History 時程',
    left: 'center',
    top: 20,
    textStyle: {
      color: '#00eaff',
      fontSize: 24,
      fontWeight: 'bold',
      textShadowColor: '#00faff',
      textShadowBlur: 8
    }
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: '#001c3a',
    borderColor: '#00eaff',
    borderWidth: 1,
    textStyle: {
      color: '#ffffff'
    },
    axisPointer: {
      type: 'line',
      lineStyle: {
        color: '#00eaff',
        width: 1
      }
    }
  },
  legend: {
    top: 60,
    left: 'center',
    textStyle: {
      color: '#00eaff',
      fontSize: 14
    },
    data: ['Vertical 垂直']
  },
  grid: {
    top: 100,
    bottom: 45,
    left: 60,
    right: 30
  },
  xAxis: {
    type: 'category',
    name: 'Time 时间',
    nameLocation: 'middle',
    nameGap: 30,
    data: [],
    nameTextStyle: {
      color: '#00eaff',
      fontSize: 14,
      fontWeight: 'bold'
    },
    axisLine: {
      lineStyle: {
        color: '#00eaff'
      }
    },
    axisLabel: {
      color: '#00eaff',
      fontSize: 12
    },
    splitLine: {
      show: false
    }
  },
  yAxis: {
    type: 'value',
    name: 'Acceleration 加速度 (m/s²)',
    nameLocation: 'middle',
    nameGap: 30,
    nameTextStyle: {
      color: '#00eaff',
      fontSize: 14,
      fontWeight: 'bold'
    },
    axisLine: {
      lineStyle: {
        color: '#00eaff'
      }
    },
    axisLabel: {
      color: '#00eaff',
      fontSize: 12
    },
    splitLine: {
      lineStyle: {
        color: '#004f7a',
        type: 'dashed'
      }
    }
  },
  series: [
    {
      name: 'Vertical 垂直',
      data: [], // 请动态填充数据
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: {
        width: 2,
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 1,
          y2: 0,
          colorStops: [
            { offset: 0, color: '#00c3ff' },
            { offset: 0.5, color: '#00ffcc' },
            { offset: 1, color: '#ffff66' }
          ]
        }
      },
      itemStyle: {
        color: '#00eaff',
        borderColor: '#fff',
        borderWidth: 1,
        opacity: 0
      },
      emphasis: {
        itemStyle: {
          opacity: 1
        }
      },
      areaStyle: {
        color: 'rgba(0, 255, 255, 0.05)'
      }
    }
  ],
  dataZoom: [
    {
      type: 'inside',
      start: 0,
      end: 100
    }
  ]
};
const option2 = {
  backgroundColor: '#03044a',
  title: {
    left: 'center',
    top: 10,
    text: 'Frequency Domain 频域',
    textStyle: {
      fontSize: 22,
      fontWeight: 'bold',
      color: '#00faff',
      textShadowColor: '#00faff',
      textShadowBlur: 10
    }
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: '#1c1c3a',
    borderColor: '#00faff',
    borderWidth: 1,
    textStyle: {
      color: '#fff',
      fontSize: 12,
    },
    axisPointer: {
      type: 'line',
      lineStyle: {
        color: '#00eaff',
        width: 1
      }
    }
  },
  legend: {
    top: 45,
    icon: 'line',
    itemWidth: 12,
    itemHeight: 12,
    textStyle: {
      color: '#00eaff',
      fontSize: 14
    },
    data: ['Frequency']
  },
  grid: {
    top: 75,
    left: '20%',
    right: '8%',
    bottom: 60
  },
  xAxis: {
    type: 'category',
    name: 'Frequency 频率（HZ）',
    nameLocation: 'middle',
    nameGap: 40,
    nameTextStyle: {
      color: '#00eaff',
      fontSize: 14,
      fontWeight: 'bold',
    },
    axisLine: { lineStyle: { color: '#00eaff' } },
    axisLabel: { color: '#00eaff', fontSize: 12 },
    splitLine: {
      show: false,
      lineStyle: {
        type: 'dashed',
        color: '#005a80'
      }
    },
    boundaryGap: false, // 关键点：确保图线从第一个点开始
    data: [] // 请确认这里你传入的是完整等长数组，不要有 undefined
  },
  yAxis: {
    type: 'value',
    name: 'Amplitude 幅值',
    nameLocation: 'middle',
    nameGap: 55,
    nameTextStyle: {
      color: '#00eaff',
      fontSize: 14,
      fontWeight: 'bold',
    },
    axisLine: { lineStyle: { color: '#00eaff' } },
    axisLabel: { color: '#00eaff', fontSize: 12 },
    splitLine: {
      show: true,
      lineStyle: {
        type: 'dashed',
        color: '#005a80'
      }
    }
  },
  series: [{
    name: 'Frequency',
    type: 'line',
    symbol: 'none',
    smooth: true,
    data: [], // 请确保这里没有 null/undefined，否则图线断裂
    lineStyle: {
      width: 2,
      color: {
        type: 'linear',
        x: 0, y: 0, x2: 1, y2: 0,
        colorStops: [
          { offset: 0, color: '#00faff' },
          { offset: 1, color: '#ffc107' }
        ]
      }
    },
    areaStyle: {
      color: 'rgba(0, 255, 255, 0.08)'
    }
  }],
  dataZoom: [
    {
      type: 'inside',
      start: 0,
      end: 100
    }
  ]
};

let chartInstance1 = null;
let chartInstance2 = null;
let scene;

onMounted(() => {
  if (Chart1.value && Chart2.value) {
    // 初始化 Chart1
    chartInstance1 = echarts.init(Chart1.value);
    chartInstance1.setOption(option1); // 设置图表选项
    // 初始化 Chart2
    chartInstance2 = echarts.init(Chart2.value);
    chartInstance2.setOption(option2); // 设置图表选项

    // 初始化时获取传感器1的数据
    getDataByDate(selectedDate.value, selectedSensor.value);
    setTimeout(()=>{
      scene = App.scene.getScene()
    },500)
  }
  watch(ID, (newVal) => {
    if (!newVal || newVal.type !== 'vibration') return;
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
    return `http://127.0.0.1:9091/vibration${sensorIndex}?date=${formattedDate}`;
  }

  let url = getVibrationUrl(sensorIndex, formattedDate);
  // 请求第一个数据源
  request.axiosInstance.get(url).then(res => {
    if (!res.data || !Array.isArray(res.data.line)) {
      return;
    }
    updateChartOption1(sensorIndex, res.data, 1);
    let frequencyData = calculateFrequencyData(res.data);
    updateChartOption2(sensorIndex, frequencyData, 2);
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
const updateChartOption2 = (sensorIndex, frequencyData, chartIndex) => {
  let xAxisData = frequencyData.map(item => item.date.toString());
  let seriesData = frequencyData.map(item => (isNaN(item.value) ? 0 : item.value)); // 将 NaN 值替换为 0

  option2.xAxis.data = xAxisData;
  option2.series[0].data = seriesData;

  chartInstance2.setOption(option2);

};
const calculateFrequencyData = (data) => {
  if (!data || !Array.isArray(data.line)) {
    return [];
  }
  let dataArray = data.line.map(item => item.value);
  function toComplexArray(realArray) {
    return realArray.map(value => [parseFloat(value), 0]); // 将字符串转换为浮点数
  }

  function padToPowerOfTwo(array) {
    let length = array.length;
    let power = 1;
    while (power < length) {
      power *= 2;
    }
    let fillArray = [];
    for (let i = 0; i < power; i++) {
      let idx = i % length;
      if (isNaN(array[idx])) {
        let prevIdx = (idx - 1 + length) % length; // 处理边界情况
        let nextIdx = (idx + 1) % length;
        let prevValue = isNaN(array[prevIdx]) ? 0 : array[prevIdx];
        let nextValue = isNaN(array[nextIdx]) ? 0 : array[nextIdx];
        fillArray.push((prevValue + nextValue) / 2); // 使用相邻值的平均值填充 NaN
      } else {
        fillArray.push(array[idx]);
      }
    }
    return fillArray;
  }


  let complexArray = toComplexArray(padToPowerOfTwo(dataArray));

  let phasors = fft.fft(complexArray);
  let frequencies = fft.util.fftFreq(phasors, 1); // 采样频率为1Hz
  let magnitudes = fft.util.fftMag(phasors);

  let frequencyData = magnitudes.map((magnitude, index) => ({
    date: index, // 使用索引作为时间点
    value: magnitude
  }));

  return frequencyData;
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
  height: 101%; /* ✅ 让其占满 leftTop 高度 */
  background: #03044a;
}

.chart-block {
  flex: 1; /* ✅ 两个图表各占 50% */
  width: 100%;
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
