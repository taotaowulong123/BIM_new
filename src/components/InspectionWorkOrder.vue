<template>
  <div class="work-order-modal">
    <div class="work-order-content">
      <h2>Mount Inspection Task</h2>
      <!--
        使用 @submit.prevent 来调用我们的跳转函数。
        这可以确保用户按回车键也能触发。
      -->
      <form @submit.prevent="submitAndNavigate">
        <div class="form-group">
          <label for="taskName">Task Name:</label>
          <input type="text" id="taskName" v-model="task.name">
        </div>
        <div class="form-group">
          <label for="inspectionLocation">Inspected Element:</label>
          <div
              id="inspectionLocation"
              class="location-picker"
          >
            {{ task.location || '(Optional)' }}
          </div>
        </div>
        <div class="form-group">
          <label for="inspectionDate">Inspection Date:</label>
          <input type="date" id="inspectionDate" v-model="task.date">
        </div>
        <div class="form-actions">
          <!-- 取消按钮依然需要通知父组件关闭自己 -->
          <button type="button" @click="emit('close')">Cancel</button>
          <!-- 这个按钮的类型是 submit，它会触发 form 的 submit 事件 -->
          <button type="submit">Confirm</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
// 1. 从 vue-router 导入 useRouter 钩子
import { useRouter } from 'vue-router';

// 2. 获取 router 实例
const router = useRouter();

// 我们只需要 'close' 事件来通知父组件关闭弹窗
const emit = defineEmits(['close']);

// 表单数据（如果需要，可以在跳转前收集）
const task = ref({
  name: '',
  location: '',
  date: ''
});

// 3. 这就是你想要的函数
function submitAndNavigate() {
  // 你可以在这里添加任何提交前的逻辑，比如保存数据
  console.log("确定按钮被点击，准备跳转...");
  console.log("收集到的数据:", task.value);

  // 直接执行跳转！
  router.push('/point-cloud');
}
</script>
<style scoped>
/* 为了更贴近你的图片样式，我微调了一下样式 */
.work-order-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 3000;
}

.work-order-content {
  background-color: white;
  padding: 20px 40px; /* 增加了左右内边距 */
  border-radius: 8px;
  width: 450px; /* 稍微加宽以适应新标签 */
  box-shadow: 0 4px 10px rgba(0,0,0,0.1);
  color: #303133;
}

h2 {
  text-align: center;
  margin-top: 10px;
  margin-bottom: 24px;
  font-weight: 600; /* 标题加粗 */
  font-size: 20px;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500; /* 标签字体稍微加粗 */
  font-size: 14px;
}

.form-group input, .location-picker {
  width: 100%;
  padding: 8px 12px;
  box-sizing: border-box;
  border: 1px solid #dcdfe6; /* 边框颜色变浅 */
  border-radius: 4px;
  height: 40px;
  line-height: 24px;
  font-size: 14px;
}

.location-picker {
  cursor: pointer;
  background-color: #fff;
  color: #606266;
}

.location-picker:hover {
  border-color: #c0c4cc;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;
}

button {
  padding: 8px 20px;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  cursor: pointer;
  background-color: #fff;
  font-size: 14px;
}

button[type="submit"] {
  background-color: #409eff;
  color: white;
  border-color: #409eff;
}
</style>
