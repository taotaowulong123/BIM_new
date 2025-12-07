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
import { selectedDate } from '@/stores/dateStore'
import { ID } from '@/operation/OperationBase.ts'

const selectedSensor1 = ref(1); // 默认选择传感器1

const renderer = ref(null); // 添加渲染器
const raycaster = new THREE.Raycaster();
const Chart1 = ref(null);
const option1 = {
  backgroundColor: 'transparent',
  title: {
    text: 'Stress 应力',
    left: 'center',
    top: 25,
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
      color: '#ffffff',
      fontSize: 12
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
    data: ['Stress']
  },
  grid: {
    top: 100,
    bottom: 48,
    left: 60,
    right: 30
  },
  xAxis: {
    type: 'category',
    name: 'Time 时间',
    nameLocation: 'middle',
    nameGap: 30,
    data: [], // 请填入时间数据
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
    name: 'Stress 应力 (MPa)',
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
      name: 'Stress',
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      data: [], // 请填入应力数据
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
// const option2 = {
//   backgroundColor: 'transparent',
//   title: {
//     text: 'Stress 应力 - 2',
//     left: 'center',
//     top: 20,
//     textStyle: {
//       color: '#00eaff',
//       fontSize: 24,
//       fontWeight: 'bold',
//       textShadowColor: '#00faff',
//       textShadowBlur: 8
//     }
//   },
//   tooltip: {
//     trigger: 'axis',
//     backgroundColor: '#001c3a',
//     borderColor: '#00eaff',
//     borderWidth: 1,
//     textStyle: {
//       color: '#ffffff',
//       fontSize: 12
//     },
//     axisPointer: {
//       type: 'line',
//       lineStyle: {
//         color: '#00eaff',
//         width: 1
//       }
//     }
//   },
//   legend: {
//     top: 60,
//     left: 'center',
//     textStyle: {
//       color: '#00eaff',
//       fontSize: 14
//     },
//     data: ['Stress']
//   },
//   grid: {
//     top: 100,
//     bottom: 60,
//     left: 60,
//     right: 30
//   },
//   xAxis: {
//     type: 'category',
//     name: 'Time 时间',
//     nameLocation: 'middle',
//     nameGap: 30,
//     data: [], // 请填入时间数据
//     nameTextStyle: {
//       color: '#00eaff',
//       fontSize: 14,
//       fontWeight: 'bold'
//     },
//     axisLine: {
//       lineStyle: {
//         color: '#00eaff'
//       }
//     },
//     axisLabel: {
//       color: '#00eaff',
//       fontSize: 12
//     },
//     splitLine: {
//       show: false
//     }
//   },
//   yAxis: {
//     type: 'value',
//     name: 'Stress 应力 (MPa)',
//     nameLocation: 'middle',
//     nameGap: 30,
//     nameTextStyle: {
//       color: '#00eaff',
//       fontSize: 14,
//       fontWeight: 'bold'
//     },
//     axisLine: {
//       lineStyle: {
//         color: '#00eaff'
//       }
//     },
//     axisLabel: {
//       color: '#00eaff',
//       fontSize: 12
//     },
//     splitLine: {
//       lineStyle: {
//         color: '#004f7a',
//         type: 'dashed'
//       }
//     }
//   },
//   series: [
//     {
//       name: 'Stress',
//       type: 'line',
//       smooth: true,
//       symbol: 'circle',
//       symbolSize: 6,
//       data: [], // 请填入应力数据
//       lineStyle: {
//         width: 2,
//         color: {
//           type: 'linear',
//           x: 0,
//           y: 0,
//           x2: 1,
//           y2: 0,
//           colorStops: [
//             { offset: 0, color: '#00c3ff' },
//             { offset: 0.5, color: '#00ffcc' },
//             { offset: 1, color: '#ffff66' }
//           ]
//         }
//       },
//       itemStyle: {
//         color: '#00eaff',
//         borderColor: '#fff',
//         borderWidth: 1,
//         opacity: 0
//       },
//       emphasis: {
//         itemStyle: {
//           opacity: 1
//         }
//       },
//       areaStyle: {
//         color: 'rgba(0, 255, 255, 0.05)'
//       }
//     }
//   ],
//   dataZoom: [
//     {
//       type: 'inside',
//       start: 0,
//       end: 100
//     }
//   ]
// };

let chartInstance1 = null;
let scene;

onMounted(() => {
  if (Chart1.value) {
    // 初始化 Chart1
    chartInstance1 = echarts.init(Chart1.value);
    chartInstance1.setOption(option1); // 设置图表选项
    // 初始化时获取传感器1的数据
    getDataByDate1(selectedDate.value, selectedSensor1.value);
    setTimeout(()=>{
      scene = App.scene.getScene()
    },500)
  }
  watch(ID, (newVal) => {
    if (!newVal || newVal.type !== 'stress') return;
    const sensorIndex = newVal.id - 1100;
    handleSensorClick(sensorIndex);
  });
});

const handleSensorClick =(sensorIndex) => {
    getDataByDate1(selectedDate.value, sensorIndex);
    // 更新选中的传感器
    selectedSensor1.value = sensorIndex;
    option1.title.text = `Stress应力`;

};
const getDataByDate1 = (date, sensorIndex) =>  {
  let formattedDate = formatDate(date);

  function getStressUrl(sensorIndex: number, formattedDate: string): string {
    // 动态生成 URL
    return `http://127.0.0.1:9091/stress${sensorIndex}?date=${formattedDate}`;
  }

  let url1 = getStressUrl(sensorIndex, formattedDate);
  // 请求第一个数据源
  request.axiosInstance.get(url1).then(res => {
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
  getDataByDate1(newVal, selectedSensor1.value);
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
  background: #03044a;
  height: 101%;
}

.chart-block {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.chart-box {
  flex: 1;
  width: 100%;
  background: transparent;
}

.date-picker-box {
  margin-top: 10px;
  text-align: left;
}
</style>