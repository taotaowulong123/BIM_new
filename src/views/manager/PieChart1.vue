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
      text: '构件缺陷占比',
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
        name: '构件状态',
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
          { value: 45, name: '正常构件' },
          { value: 20, name: '轻微缺陷' },
          { value: 10, name: '中等缺陷' },
          { value: 5, name: '严重缺陷' }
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
