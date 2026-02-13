<template>
  <div ref="chartRef" class="pie-chart-box"></div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref(null)

onMounted(() => {
  const chart = echarts.init(chartRef.value)
  chart.setOption({
    backgroundColor: 'transparent',
    title: {
      text: 'Element Defect Distribution',
      left: 'center',
      top: 0,
      textStyle: {
        color: '#00eaff',
        fontSize: 20,
        fontWeight: 'bold',
        textShadowColor: '#00faff',
        textShadowBlur: 10
      }
    },
    tooltip: {
      trigger: 'item',
      backgroundColor: '#001c3a',
      borderColor: '#00eaff',
      textStyle: {
        color: '#fff',
        fontSize: 12
      }
    },
    legend: {
      bottom: 10,
      textStyle: {
        color: '#00eaff'
      }
    },
    series: [
      {
        name: 'Element Status',
        type: 'pie',
        radius: ['35%', '70%'],
        avoidLabelOverlap: false,
        label: {
          show: true,
          color: '#fff',
          formatter: '{b}: {d}%',
          fontSize: 14
        },
        labelLine: {
          length: 10,
          length2: 15,
          lineStyle: {
            color: '#00eaff'
          }
        },
        data: [
          { value: 45, name: 'Normal' },
          { value: 20, name: 'Minor Defect' },
          { value: 10, name: 'Moderate Defect' },
          { value: 5, name: 'Severe Defect' }
        ],
        itemStyle: {
          borderColor: '#001c3a',
          borderWidth: 2,
          shadowBlur: 10,
          shadowColor: '#00eaff'
        }
      }
    ]
  })
})
</script>

<style scoped>
.pie-chart-box {
  width: 100%;
  height: 100%;
  margin-top: 1rem;
}
</style>
