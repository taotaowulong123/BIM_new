<template>
  <div ref="chartRef" class="pie-chart2-container" />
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
      text: 'Defect Type Analysis',
      left: 'center',
      top: '0%',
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
      orient: 'vertical',
      right: 10,
      top: 'middle',
      textStyle: {
        color: '#cceeff',
        fontSize: 12
      }
    },
    series: [
      {
        name: 'Defect Type',
        type: 'pie',
        radius: ['40%', '68%'],
        center: ['50%', '55%'],
        avoidLabelOverlap: false,
        label: {
          show: true,
          position: 'inside',
          formatter: '{d}%',
          fontSize: 14,
          color: '#fff',
          fontWeight: 'bold'
        },
        labelLine: {
          show: false
        },
        itemStyle: {
          borderColor: '#001c3a',
          borderWidth: 2,
          shadowBlur: 20,
          shadowColor: 'rgba(0, 255, 255, 0.5)'
        },
        color: [
          {
            type: 'radial',
            x: 0.5, y: 0.5, r: 0.8,
            colorStops: [
              { offset: 0, color: '#004e8f' },
              { offset: 1, color: '#00f2ff' }
            ]
          },
          {
            type: 'radial',
            x: 0.5, y: 0.5, r: 0.8,
            colorStops: [
              { offset: 0, color: '#4e00ff' },
              { offset: 1, color: '#ae72ff' }
            ]
          },
          {
            type: 'radial',
            x: 0.5, y: 0.5, r: 0.8,
            colorStops: [
              { offset: 0, color: '#1c003a' },
              { offset: 1, color: '#ff6ec7' }
            ]
          },
          {
            type: 'radial',
            x: 0.5, y: 0.5, r: 0.8,
            colorStops: [
              { offset: 0, color: '#003a40' },
              { offset: 1, color: '#1effb2' }
            ]
          }
        ],
        data: [
          { value: 35, name: 'Crack' },
          { value: 30, name: 'Hollow' },
          { value: 20, name: 'Seepage' },
          { value: 15, name: 'Corrosion' }
        ],
        animationType: 'scale',
        animationEasing: 'elasticOut',
        animationDelay: () => Math.random() * 300
      }
    ]
  })
})
</script>

<style scoped>
.pie-chart2-container {
  width: 100%;
  height: 100%;
  margin-top: 1rem;
}
</style>
