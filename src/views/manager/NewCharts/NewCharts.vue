<template>
  <div>
    <div class="button-wrapper">
      <el-button
          @click="go('charts')"
          :type="activeButton === 'charts' ? 'primary' : 'default'"
          class="switch-btn"
      >
        Real Time Data<br />实时数据
      </el-button>
      <el-button
          @click="go('charts1')"
          :type="activeButton === 'charts1' ? 'primary' : 'default'"
          class="switch-btn"
      >
        Historical Data (Month)<br />历史数据(月)
      </el-button>
      <el-button
          @click="go('charts2')"
          :type="activeButton === 'charts2' ? 'primary' : 'default'"
          class="switch-btn"
      >
        Historical Data (Year)<br />历史数据(年)
      </el-button>
    </div>
    <router-view />
  </div>
</template>

<script>
export default {
  name: 'NewCharts',
  computed: {
    activeButton() {
      return this.$route.path.split('/').pop()
    }
  },
  methods: {
    go(name) {
      this.$router.push(`/NewCharts/${name}`)
    }
  }
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@600&display=swap');

html,
body,
#app {
  margin: 0;
  padding: 0;
  overflow: hidden;
  height: 100%;
}
.switch-btn {
  width: 180px;
  height: 60px;
  margin: 0 20px;
  font-size: 15px;
  font-weight: bold;
  color: #00faff;
  background: rgba(0, 30, 60, 0.8);
  border: 1px solid #00faff;
  box-shadow: 0 0 10px #00faff;
  transition: all 0.3s;
}
.switch-btn:hover {
  background-color: #00d8ff;
  color: #000;
  box-shadow: 0 0 15px #00faff;
}
.button-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 3rem;
}
.switch-btn.el-button--primary {
  background-color: #00faff !important;
  border-color: #00faff !important;
  color: #001f33 !important;
  box-shadow: 0 0 15px #00faff !important;
}
</style>
