<template>
  <div class="chart-container">
    <el-row :gutter="10">
      <el-col :xs="24" :sm="24" :md="12">
        <el-card class="chart-card">
          <div ref="Chart1" class="chart"></div>
          <div class="date-wrapper">
            <el-date-picker v-model="selectedDate" type="month" placeholder="选择月份" @change="getChartData" />
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="24" :md="12">
        <el-card class="chart-card">
          <div ref="Chart2" class="chart"></div>
          <div class="date-wrapper">
            <el-date-picker v-model="selectedDate" type="month" placeholder="选择月份" @change="getChartData" />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="10">
      <el-col :xs="24" :sm="24" :md="12">
        <el-card class="chart-card">
          <div ref="Chart3" class="chart"></div>
          <div class="date-wrapper">
            <el-date-picker v-model="selectedDate" type="month" placeholder="选择月份" @change="getChartData" />
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="24" :md="12">
        <el-card class="chart-card">
          <div ref="Chart4" class="chart"></div>
          <div class="date-wrapper">
            <el-date-picker v-model="selectedDate" type="month" placeholder="选择月份" @change="getChartData" />
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script>
import * as echarts from 'echarts';

export default {
  name: "ChartsOne",
  data() {
    return {
      selectedDate: new Date(),// 初始化为当前日期对象或其他默认值
      activeMenu:'',
      option1: {
        title: {
          text: 'Air Temperature 空气温度',
          left: 'center',
          top: 0,
          textStyle: {
            color: '#00f6ff',
            fontSize: 20,
            fontWeight: 'bold',
            textShadowColor: '#00f6ff',
            textShadowBlur: 10
          }
        },
        grid: {
          top: 40,
          bottom: 60,
          left: 60,
          right: 20,
          width: '80%',
        },
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(0, 0, 50, 0.9)',
          borderColor: '#00f6ff',
          textStyle: {
            color: '#fff',
            fontSize: 12
          },
          formatter: function (params) {
            let time = params[0].axisValue;
            let max = params[0].value;
            let min = params[1].value;
            if (max == null && min == null) return '';
            return `
        <div style="font-size: 12px;">
          <span style="font-weight:bold;">${time}</span><br>
          <span style="color:#00f6ff;">●</span> 范围: ${min ?? '-'} - ${max ?? '-'}
        </div>`;
          },
          type: 'line', // 可选: 'line'（默认虚线） | 'shadow' | 'none'
          lineStyle: {
            color: '#00f6ff',  // 虚线颜色
            width: 1,
            type: 'dashed'     // 设置为虚线
          }
        },
        xAxis: [{
          type: 'category',
          name: 'Date 日期',
          nameLocation: 'middle',
          nameGap: 35,
          nameTextStyle: {
            fontSize: 14,
            fontWeight: 'bold',
            color: '#00f6ff',
            textShadowColor: '#00f6ff',
            textShadowBlur: 6
          },
          boundaryGap: false,
          axisLine: { lineStyle: { color: '#00f6ff' } },
          axisLabel: {
            color: '#ffffff'
          },
          splitLine: {
            show: false,
            lineStyle: { type: 'dashed', color: '#555' }
          },
          data: [] // 日期数组，如 ['01', '02', ..., '31']
        }],
        yAxis: {
          type: 'value',
          name: 'Temperature 温度(℃)',
          nameLocation: 'middle',
          nameGap: 40,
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
            name: '最大值',
            type: 'line',
            smooth: true,
            symbol: 'none',
            lineStyle: {
              color: '#00f6ff',
              width: 2,
              shadowColor: 'rgba(0, 246, 255, 0.7)',
              shadowBlur: 10
            },
            areaStyle: {
              origin: 'start',
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(0, 255, 255, 0.6)' },
                { offset: 1, color: 'rgba(0, 255, 255, 0)' }
              ])
            },
            data: [] // maxData
          },
          {
            name: '最小值',
            type: 'line',
            smooth: true,
            symbol: 'none',
            lineStyle: {
              color: '#00b7ff',
              width: 2,
              shadowColor: 'rgba(0, 183, 255, 0.7)',
              shadowBlur: 10
            },
            data: [] // minData
          }
        ],
        dataZoom: [
          {
            type: 'inside',
            start: 0,
            end: 100
          }
        ],
        toolbox: {
          show: false // 不显示 restore 按钮
        },
        backgroundColor: 'transparent'
      },
      option2: {
        title: {
          text: 'Humidity 湿度',
          left: 'center',
          top: 0,
          textStyle: {
            color: '#00f6ff',
            fontWeight: 'bold',
            fontSize: 20,
            textShadowColor: '#00f6ff',
            textShadowBlur: 10
          }
        },
        grid: {
          top: 60,
          bottom: 70,
          left: 60,
          right: 30,
        },
        tooltip: {
          trigger: 'axis',
          formatter: function (params) {
            const time = params[0].axisValue;
            const max = params[0].value;
            const min = params[1].value;
            if (max == null && min == null) return '';
            return `
        <div style="font-size: 12px;">
          <strong>${time}</strong><br/>
          <span style="color:#00f6ff;">●</span>
          <span style="font-weight: bold;">范围: ${min} - ${max}</span>
        </div>
      `;
          },
          extraCssText: 'white-space: nowrap;',
          borderColor: '#00f6ff',
          backgroundColor: 'rgba(0,0,50,0.8)',
        },
        xAxis: [{
          type: 'category',
          name: 'Date 日期',
          nameLocation: 'middle',
          nameGap: 35,
          nameTextStyle: {
            color: '#00f6ff',
            fontSize: 16,
            fontWeight: 'bold',
            textShadowColor: '#00f6ff',
            textShadowBlur: 6
          },
          axisLabel: {
            color: '#ffffff',
            fontSize: 12,
          },
          axisLine: {
            lineStyle: {
              color: '#00f6ff'
            }
          },
          splitLine: {
            show: false,
            lineStyle: {
              type: 'dashed',
              color: '#114d8a'
            }
          },
          boundaryGap: false,
        }],
        yAxis: {
          type: 'value',
          name: 'Humidity 湿度(%)',
          nameLocation: 'middle',
          nameGap: 30,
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
            name: '上边界',
            type: 'line',
            smooth: true,
            symbol: 'none',
            lineStyle: {
              color: '#00f6ff',
              width: 2
            },
            areaStyle: {
              origin: 'start',
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(0, 246, 255, 0.4)' },
                { offset: 1, color: 'rgba(0, 246, 255, 0)' }
              ])
            },
            data: []
          },
          {
            name: '下边界',
            type: 'line',
            smooth: true,
            symbol: 'none',
            lineStyle: {
              color: '#00f6ff',
              width: 2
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
      },
      option3: {
        title: {
          text: 'Daily Total Rainfall 日总降雨量',
          left: 'center',
          top: 10,
          textStyle: {
            color: '#00f6ff',
            fontWeight: 'bold',
            fontSize: 20,
            textShadowColor: '#00f6ff',
            textShadowBlur: 10
          }
        },
        grid: {
          top: 60,
          bottom: 70,
          left: 60,
          right: 30,
        },
        tooltip: {
          trigger: 'axis',
          formatter: function (params) {
            const time = params[0].axisValue;
            const value = params[0].value;
            if (value == null || value === 0) return '';
            return `
        <div style="font-size: 12px;">
          <strong>${time}</strong><br/>
          <span style="color:#00f6ff;">●</span>
          <span style="font-weight: bold;">日总降雨量: ${value} mm</span>
        </div>
      `;
          },
          extraCssText: 'white-space: nowrap;',
          borderColor: '#00f6ff',
          backgroundColor: 'rgba(0,0,50,0.8)',
          axisPointer: {
            type: 'shadow',
          }
        },
        xAxis: {
          type: 'category',
          name: 'Date 日期 (2025-03)',
          nameLocation: 'middle',
          nameGap: 35,
          nameTextStyle: {
            color: '#00f6ff',
            fontSize: 16,
            fontWeight: 'bold',
            textShadowColor: '#00f6ff',
            textShadowBlur: 10, // 重点：文字发光强度
          },
          axisLabel: {
            color: '#ffffff',
            fontSize: 12,
            fontWeight: 'bold',
            textShadowColor: '#00f6ff',
            textShadowBlur: 6 // 重点：刻度发光
          },
          axisLine: {
            lineStyle: {
              color: '#00f6ff', // 重点：让轴线发亮
              width: 2
            }
          },
          axisTick: {
            show: true,
            lineStyle: {
              color: '#00f6ff'
            }
          },
          splitLine: {
            show: false
          },
          boundaryGap: false
        },
        yAxis: {
          type: 'value',
          name: 'RainFall 降雨量 (mm)',
          nameLocation: 'middle',
          nameGap: 40,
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
            name: '日总降雨量',
            type: 'bar',
            data: [],
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(0,246,255,0.9)' },
                { offset: 1, color: 'rgba(0,246,255,0.2)' }
              ]),
              shadowColor: '#00f6ff',
              shadowBlur: 10
            },
            barWidth: 12
          }
        ],
        dataZoom: [
          {
            type: 'inside',
            start: 0,
            end: 100
          }
        ]
      },
      option4: {
        title: {
          text: 'Daily Total Solar Radiation 日太阳总辐射量',
          left: 'center',
          top: 10,
          textStyle: {
            color: '#00f6ff',
            fontWeight: 'bold',
            fontSize: 20,
            textShadowColor: '#00f6ff',
            textShadowBlur: 10
          }
        },
        grid: {
          top: 60,
          bottom: 70,
          left: 60,
          right: 30
        },
        tooltip: {
          trigger: 'axis',
          formatter: function(params) {
            let time = params[0].axisValue;
            let value = params[0].value;
            if (value !== 0 && value != null) {
              return `
          <div style="font-size: 12px;">
            <strong>${time}</strong><br/>
            <span style="color:#00f6ff;">●</span>
            <span style="font-weight: bold;">日太阳总辐射量: ${value} W/m²</span>
          </div>
        `;
            } else {
              return '';
            }
          },
          extraCssText: 'white-space: nowrap;',
          borderColor: '#00f6ff',
          backgroundColor: 'rgba(0,0,50,0.8)',
          axisPointer: {
            type: 'shadow'
          }
        },
        xAxis: {
          type: 'category',
          name: 'Time 时间',
          nameLocation: 'middle',
          nameGap: 35,
          nameTextStyle: {
            color: '#00f6ff',
            fontSize: 16,
            fontWeight: 'bold',
            textShadowColor: '#00f6ff',
            textShadowBlur: 10
          },
          data: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '00:00'],
          axisLabel: {
            interval: 2,
            align: 'left',
            margin: 10,
            color: '#ffffff',
            fontSize: 12,
            fontWeight: 'bold',
            textShadowColor: '#00f6ff',
            textShadowBlur: 6
          },
          axisLine: {
            lineStyle: {
              color: '#00f6ff',
              width: 2
            }
          },
          axisTick: {
            show: true,
            lineStyle: {
              color: '#00f6ff'
            }
          },
          splitLine: {
            show: false
          }
        },
        yAxis: {
          type: 'value',
          name: 'Intensity 强度(W/㎡)',
          nameLocation: 'middle',
          nameGap: 40,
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
            data: [],
            type: 'bar',
            smooth: true,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(0,246,255,0.9)' },
                { offset: 1, color: 'rgba(0,246,255,0.2)' }
              ]),
              shadowColor: '#00f6ff',
              shadowBlur: 10
            },
            barWidth: 12
          }
        ],
        dataZoom: [
          {
            type: 'inside',
            start: 0,
            end: 100
          }
        ],
      },
    }
  },
  mounted() {
    this.Chart1 = echarts.init(this.$refs.Chart1);
    this.Chart2 = echarts.init(this.$refs.Chart2);
    this.Chart3 = echarts.init(this.$refs.Chart3);
    this.Chart4 = echarts.init(this.$refs.Chart4);
    this.selectedDate = new Date(); // 设置 selectedDate 为当前日期的日期对象
    // 初始化时获取当前月份的数据
    this.getChartData();
    // 设置定时器，每隔1分钟刷新数据
    setInterval(() => {
      this.getChartData(this.selectedDate);
    }, 60000); // 1分钟
  },
  methods: {
    getChartData() {
      this.selectedDate = new Date(this.selectedDate);

      if (!(this.selectedDate instanceof Date)) {
        return;
      }

      const year = this.selectedDate.getFullYear();
      const month = (this.selectedDate.getMonth() + 1).toString().padStart(2, '0');

      this.$request.axiosInstance.get(`/getDailyMinMaxData?year=${year}&month=${month}`).then(res => {
        const data = res.data && typeof res.data === 'object' ? res.data : {};

        const daysInMonth = new Date(year, month, 0).getDate();
        const timePoints = Array.from({ length: daysInMonth }, (_, i) => `${year}-${month}-${(i + 1).toString().padStart(2, '0')}`);
        const maxData = timePoints.map(day => data[day]?.max);
        const minData = timePoints.map(day => data[day]?.min);


        this.option1.series[0].data = maxData;
        this.option1.series[1].data = minData;

        this.option1.xAxis[0].data = timePoints.map(day => day.split('-')[2]);

        this.Chart1.setOption(this.option1);
        this.Chart1.setOption({
          xAxis: {
            name: `Date 日期 (${this.selectedDate.getFullYear()}-${(this.selectedDate.getMonth() + 1).toString().padStart(2, '0')})`,
          }
        });
      })

      this.$request.axiosInstance.get(`/getDailyMinMaxData2?year=${year}&month=${month}`).then(res => {
        const data = res.data && typeof res.data === 'object' ? res.data : {};

        const daysInMonth = new Date(year, month, 0).getDate(); // 获取该月的天数
        const timePoints = Array.from({ length: daysInMonth }, (_, i) => `${year}-${month}-${(i + 1).toString().padStart(2, '0')}`);
        const maxData = timePoints.map(day => data[day]?.max);
        const minData = timePoints.map(day => data[day]?.min);


        // 更新折线图的数据
        this.option2.series[0].data = maxData;
        this.option2.series[1].data = minData;

        // 设置 x 轴的数据
        this.option2.xAxis[0].data = timePoints.map(day => day.split('-')[2]); // 只保留日期部分

        // 使用 setOption 方法将更新后的配置应用到图表上
        this.Chart2.setOption(this.option2);
        this.Chart2.setOption({
          xAxis: {
            name: `Date 日期 (${this.selectedDate.getFullYear()}-${(this.selectedDate.getMonth() + 1).toString().padStart(2, '0')})`,
          }
        });
      })

      this.$request.axiosInstance.get(`/getDailyMinMaxData3?year=${year}&month=${month}`).then(res => {
        const data = Array.isArray(res.data) ? res.data : [];
        const daysInMonth = new Date(year, month, 0).getDate(); // 获取该月的天数
        const timePoints = Array.from({ length: daysInMonth }, (_, index) => {
          const day = (index + 1).toString().padStart(2, '0');
          return `${year}-${month}-${day}`;
        });

        this.option3.series[0].data = timePoints.map(day => {
          const dataItem = data.find(item => item.date === day);
          return {
            name: day, // 横坐标对应的日期
            value: dataItem ? dataItem.value : 0 // 如果找不到对应的数据，将值设为0或其他默认值
          };
        });


        // 设置 x 轴的数据
        this.option3.xAxis = [{}]; // 初始化xAxis为一个空对象
        this.option3.xAxis[0].data = timePoints.map(day => {
          return day.split('-')[2]; // 只保留日期部分
        });


        // 使用 setOption 方法将更新后的配置应用到图表上
        this.Chart3.setOption(this.option3);
        this.Chart3.setOption({
          xAxis: {
            name: `Date 日期 (${this.selectedDate.getFullYear()}-${(this.selectedDate.getMonth() + 1).toString().padStart(2, '0')})`,
            nameLocation: 'middle',
            nameGap: 30,
            nameTextStyle: {
              fontSize: 14,
              fontWeight: 'bold'
            },
            axisLabel: {
              interval: 3 // 每隔 119 个刻度显示一个刻度
            },
            splitLine: {
              show: false,
              lineStyle: {
                type: 'dashed',
              }
            },
          }
        });
      })
          .catch(err => {
            console.error('请求失败', err);
          });


      this.$request.axiosInstance.get(`/getDailyMinMaxData4?year=${year}&month=${month}`).then(res => {
        const data = Array.isArray(res.data) ? res.data : [];
        const daysInMonth = new Date(year, month, 0).getDate(); // 获取该月的天数
        const timePoints = Array.from({ length: daysInMonth }, (_, index) => {
          const day = (index + 1).toString().padStart(2, '0');
          return `${year}-${month}-${day}`;
        });

        this.option4.series[0].data = timePoints.map(day => {
          const dataItem = data.find(item => item.date === day);
          return {
            name: day,
            value: dataItem ? dataItem.value : 0
          };
        });


        // 设置 x 轴的数据
        this.option4.xAxis = [{}]; // 初始化xAxis为一个空对象
        this.option4.xAxis[0].data = timePoints.map(day => day.split('-')[2]); // 只保留日期部分

        // 使用 setOption 方法将更新后的配置应用到图表上
        this.Chart4.setOption(this.option4);
        this.Chart4.setOption({
          xAxis: {
            name: `Date 日期 (${this.selectedDate.getFullYear()}-${(this.selectedDate.getMonth() + 1).toString().padStart(2, '0')})`,
            nameLocation: 'middle',
            nameGap: 30,
            nameTextStyle: {
              fontSize: 14,
              fontWeight: 'bold'
            },
            axisLabel: {
              interval: 4 // 每隔 119 个刻度显示一个刻度
            },
            splitLine: {
              show: false,
              lineStyle: {
                type: 'dashed',
              }
            },
          }
        });
      })
          .catch(err => {
            console.error('请求失败', err);
          });
    }
  },
}
</script>

<style scoped>
.chart-container {
  max-width: 1100px; /* 控制最大宽度，可根据需要调整 */
  margin: 10px auto 0;     /* 水平居中 */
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
  margin-top: 10px;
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
