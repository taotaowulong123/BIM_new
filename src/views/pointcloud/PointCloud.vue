<template>
  <div class="point-cloud-container">
    <!-- 头部控制区域 -->
    <div class="header-panel">
      <div class="header-title-bar">
        <h1 class="page-title">3D Point Cloud Visualization</h1>
        <div>
          <el-button
              :type="showRenderSettings ? 'primary' : 'default'"
              @click="showRenderSettings = !showRenderSettings">
            Render Settings
          </el-button>
          <el-button
              :type="showConnectSettings ? 'primary' : 'default'"
              @click="showConnectSettings = !showConnectSettings">
            Connection Settings
          </el-button>
        </div>
      </div>

      <!-- 设置区域 -->
      <div v-show="showConnectSettings || showRenderSettings" class="settings-area">
        <!-- 连接设置 -->
        <el-card v-if="showConnectSettings" class="settings-card" body-style="padding: 15px;">
          <template #header><span class="card-header-title">Connection Config</span></template>
          <el-form label-position="top" size="small">
            <el-form-item>
              <template #label>
                <span style="color: white;">WebSocket URL:</span>
              </template>
              <el-input v-model="wsUrl" placeholder="ws://ip:port" :disabled="isConnectingOrConnected" />
            </el-form-item>
            <el-form-item>
              <template #label>
                <span style="color: white;">Point Cloud ROS Topic:</span>
              </template>
              <el-input v-model="pointCloudTopic" placeholder="/tower/mapping/cloud_colored" :disabled="isConnectingOrConnected" />
            </el-form-item>
            <el-form-item>
              <template #label>
                <span style="color: white;">Odometry ROS Topic:</span>
              </template>
              <el-input v-model="odometryTopic" placeholder="/tower/mapping/odometry" :disabled="isConnectingOrConnected" />
            </el-form-item>
            <el-button type="primary" @click="handleConnect" v-if="!isConnected">Connect</el-button>
            <el-button type="danger" @click="handleDisconnect" v-if="isConnected">Disconnect</el-button>
          </el-form>
        </el-card>

        <!-- 渲染设置 -->
        <el-card v-if="showRenderSettings" class="settings-card" body-style="padding: 15px;">
          <template #header>
            <span class="card-header-title" style="color: white;">3D Render Settings</span>
          </template>
          <el-form label-position="top" size="small">
            <el-form-item>
              <template #label><span style="color: white;">Point Size</span></template>
              <el-slider v-model="renderSettings.pointSize" :min="1" :max="10" :step="0.1" />
            </el-form-item>
          </el-form>
          <el-divider />
          <span class="card-header-title" style="color: white;">Point Cloud Accumulation</span>
          <el-form label-position="top" size="small" style="margin-top: 15px;">
            <el-row :gutter="20">
              <el-col :span="8">
                <el-form-item>
                  <template #label><span style="color: white;">Accumulate</span></template>
                  <el-switch v-model="renderSettings.accumulateMode" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item>
                  <template #label><span style="color: white;">Smart Optimize</span></template>
                  <el-switch disabled /> <small style="color: white;"></small>
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item>
                  <template #label><span style="color: white;">Time Coloring</span></template>
                  <el-switch v-model="renderSettings.colorByTime" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-form-item>
              <template #label><span style="color: white;">Max Points (x10K)</span></template>
              <el-slider v-model="renderSettings.maxPoints" :min="50" :max="500" :step="10" :format-tooltip="val => `${val}0K`" />
            </el-form-item>
          </el-form>
        </el-card>
      </div>
    </div>

    <!-- 3D 渲染区域 -->
    <div class="renderer-wrapper">
      <div ref="containerRef" class="renderer-canvas"></div>

      <div class="overlay-ui-top-left">
        <div class="info-box stats-box">
          <div class="info-title">Point Cloud Info</div>
          <div style="color:#00eaff">
            Points: <span class="text-yellow">{{ (pointCloudData?.pointCount || 0).toLocaleString() }}</span>
          </div>
          <div style="color:#00eaff">
            Mode: <span class="text-orange">{{ renderSettings.accumulateMode ? 'Accumulate' : 'Real-time' }}</span>
          </div>
          <div style="color:#00eaff">
            Status: <span :class="statusInfo.type === 'success' ? 'text-green' : 'text-red'">{{ statusInfo.message }}</span>
          </div>
        </div>
      </div>


      <div class="overlay-ui-top-right">
        <div class="info-box controls-box">
          <div class="info-title">3D Controls</div>
          <div style="color: #00eaff">Left Click: Rotate</div>
          <div style="color: #00eaff">Right Click: Pan</div>
          <div style="color: #00eaff">Scroll: Zoom</div>
          <div class="buttons-group">
            <el-button size="small" @click="toggleFpv" :disabled="viewMode === 'tpv' || !latestPose" style="margin-left: 0.8rem">
              {{ viewMode === 'fpv' ? 'Exit FPV' : 'Enter FPV' }}
            </el-button>
            <el-button size="small" @click="toggleTpv" :disabled="viewMode === 'fpv' || !latestPose">
              {{ viewMode === 'tpv' ? 'Exit TPV' : 'Enter TPV' }}
            </el-button>
            <el-button size="small" @click="resetCamera">Reset View</el-button>
            <el-button size="small">Video Stream</el-button>
          </div>

          <div class="movement-controls">
            <div class="control-row">
              <el-tooltip content="Forward" placement="top">
                <el-button circle>
                  <el-icon><ArrowUp /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
            <div class="control-row">
              <el-tooltip content="Left" placement="left">
                <el-button circle>
                  <el-icon><ArrowLeft /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip content="Pause" placement="bottom">
                <!-- 为暂停按钮添加了 'pause-btn' class -->
                <el-button circle class="pause-btn">
                  <el-icon><VideoPause /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip content="Right" placement="right">
                <el-button circle>
                  <el-icon><ArrowRight /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
            <div class="control-row">
              <el-tooltip content="Backward" placement="bottom">
                <el-button circle>
                  <el-icon><ArrowDown /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
          </div>

        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted, onUnmounted, reactive, computed, watch } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRobotModel } from '@/utils/robotModel';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  VideoPause
} from '@element-plus/icons-vue'

// --- 状态定义 ---
const wsUrl = ref('ws://39.107.84.253:9089');
const pointCloudTopic = ref('/tower/mapping/cloud_colored');
const odometryTopic = ref('/tower/mapping/odometry');
const connectionStatus = ref('disconnected');
const showConnectSettings = ref(true);
const showRenderSettings = ref(true); // 默认不显示渲染设置
const pointCloudData = ref(null);
const latestPose = ref(null);

const renderSettings = reactive({
  pointSize: 3.0,
  accumulateMode: true,
  colorByTime: false,
  maxPoints: 150, // 单位：万
});

const containerRef = ref(null);
let renderer, scene, camera, controls, points, robotModel;
let animationFrameId;

const isConnectingOrConnected = computed(() => connectionStatus.value === 'connecting' || connectionStatus.value === 'connected');
const isConnected = computed(() => connectionStatus.value === 'connected');

// --- WebSocket 和 ROS ---
let rosSocket = null;
const handleConnect = () => {
  if (rosSocket && (rosSocket.readyState === WebSocket.OPEN || rosSocket.readyState === WebSocket.CONNECTING)) return;
  rosSocket = new WebSocket(wsUrl.value);
  connectionStatus.value = 'connecting';
  rosSocket.onopen = () => {
    connectionStatus.value = 'connected';
    rosSocket.send(JSON.stringify({ op: 'subscribe', topic: pointCloudTopic.value, type: 'sensor_msgs/PointCloud2' }));
    rosSocket.send(JSON.stringify({ op: 'subscribe', topic: odometryTopic.value, type: 'nav_msgs/Odometry' }));
  };
  rosSocket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.topic === pointCloudTopic.value) handlePointCloudMessage(message.msg);
    else if (message.topic === odometryTopic.value) latestPose.value = { position: message.msg.pose.pose.position, orientation: message.msg.pose.pose.orientation };
  };
  rosSocket.onerror = (error) => { console.error('WebSocket Error:', error); connectionStatus.value = 'error'; };
  rosSocket.onclose = () => { connectionStatus.value = 'disconnected'; rosSocket = null; };
};
const handleDisconnect = () => { if (rosSocket) rosSocket.close(); };

// --- 数据处理 ---
let accumulatedPointCloud = null;
let colorStartTime = null;

const handlePointCloudMessage = (msg) => {
  const pointStep = msg.point_step, pointCount = msg.width * msg.height;
  if (pointCount === 0) return;
  const data = atob(msg.data);
  const dataView = new DataView(new ArrayBuffer(data.length));
  for (let i = 0; i < data.length; i++) dataView.setUint8(i, data.charCodeAt(i));

  const positions = new Float32Array(pointCount * 3);
  const colors = new Float32Array(pointCount * 3);
  const fieldOffsets = {};
  msg.fields.forEach(field => { fieldOffsets[field.name] = field.offset; });

  if (renderSettings.colorByTime) {
    if (!colorStartTime) colorStartTime = Date.now();
    const relativeTime = (Date.now() - colorStartTime) / 30000;
    const normalizedTime = Math.min(relativeTime % 1.0, 1.0);
    const color = new THREE.Color();
    color.setHSL(0.7 * (1 - normalizedTime), 1.0, 0.5);
    for (let i = 0; i < pointCount; i++) color.toArray(colors, i * 3);
  } else {
    const rgbOffset = fieldOffsets['rgb'] || fieldOffsets['rgba'];
    for (let i = 0; i < pointCount; i++) {
      const pointOffset = i * pointStep;
      if (rgbOffset !== undefined) {
        const rgb = dataView.getUint32(pointOffset + rgbOffset, true);
        colors[i * 3] = ((rgb >> 16) & 0xff) / 255.0;
        colors[i * 3 + 1] = ((rgb >> 8) & 0xff) / 255.0;
        colors[i * 3 + 2] = (rgb & 0xff) / 255.0;
      } else {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 1.0;
      }
    }
  }

  for (let i = 0; i < pointCount; i++) {
    const pOffset = i * pointStep;
    positions[i*3] = dataView.getFloat32(pOffset + fieldOffsets['x'], true);
    positions[i*3+1] = dataView.getFloat32(pOffset + fieldOffsets['y'], true);
    positions[i*3+2] = dataView.getFloat32(pOffset + fieldOffsets['z'], true);
  }

  if (renderSettings.accumulateMode) {
    const MAX_POINTS = renderSettings.maxPoints * 10000;

    // 获取之前的累积数据，如果不存在则初始化为空
    const prevData = accumulatedPointCloud || { pointCount: 0, positions: new Float32Array(0), colors: new Float32Array(0) };

    // 检查新接收的单帧点云是否就超过了最大点数限制
    if (pointCount >= MAX_POINTS) {
      // 如果是，直接截取最新帧的末尾部分作为当前的点云
      const startIndex = (pointCount - MAX_POINTS) * 3;
      accumulatedPointCloud = {
        positions: positions.slice(startIndex),
        colors: colors.slice(startIndex),
        pointCount: MAX_POINTS,
      };
    } else {
      const total = prevData.pointCount + pointCount;

      if (total > MAX_POINTS) {
        // 总点数将超过上限，需要移除最旧的点以腾出空间
        const toRemove = total - MAX_POINTS;
        const startIndex = toRemove * 3;

        const newPositions = new Float32Array(MAX_POINTS * 3);
        const newColors = new Float32Array(MAX_POINTS * 3);

        // 计算需要从旧数据中保留的点数量对应的数组长度
        const oldDataToKeepLength = (prevData.pointCount - toRemove) * 3;

        // 复制旧数据中需要保留的部分
        if (oldDataToKeepLength > 0) {
          newPositions.set(prevData.positions.slice(startIndex), 0);
          newColors.set(prevData.colors.slice(startIndex), 0);
        }

        // 在末尾追加新的点云数据
        newPositions.set(positions, oldDataToKeepLength);
        newColors.set(colors, oldDataToKeepLength);

        // 更新累积点云
        accumulatedPointCloud = {
          positions: newPositions,
          colors: newColors,
          pointCount: MAX_POINTS,
        };
      } else {
        // 总点数未超过上限，直接在末尾拼接
        const newPositions = new Float32Array(total * 3);
        const newColors = new Float32Array(total * 3);

        // 复制全部旧数据
        newPositions.set(prevData.positions, 0);
        newColors.set(prevData.colors, 0);

        // 追加新数据
        newPositions.set(positions, prevData.pointCount * 3);
        newColors.set(colors, prevData.pointCount * 3);

        // 更新累积点云
        accumulatedPointCloud = {
          positions: newPositions,
          colors: newColors,
          pointCount: total,
        };
      }
    }
    // 更新用于渲染的响应式数据
    pointCloudData.value = { ...accumulatedPointCloud };
  } else {
    // 在非累积模式下，应重置累积数据，以便下次开启时重新开始
    accumulatedPointCloud = null;
    pointCloudData.value = { positions, colors, pointCount };
  }
};

// --- Three.js 渲染 ---
const viewMode = ref('off');
const smoothedCameraPosition = new THREE.Vector3();
const smoothedCameraQuaternion = new THREE.Quaternion();
let isFirstSmooth = true;
const toggleFpv = () => { viewMode.value = viewMode.value === 'fpv' ? 'off' : 'fpv'; isFirstSmooth = true; };
const toggleTpv = () => { viewMode.value = viewMode.value === 'tpv' ? 'off' : 'tpv'; isFirstSmooth = true; };

// 修正：将 watch 逻辑放入 onMounted
onMounted(() => {
  initThree();

  // 监听点大小变化，并更新uniform
  watch(() => renderSettings.pointSize, (newSize) => {
    if (points && points.material.uniforms.uSize) {
      points.material.uniforms.uSize.value = newSize;
    }
  });

  // 监听累积模式和时间着色的变化，重置点云
  watch(() => [renderSettings.accumulateMode, renderSettings.colorByTime], () => {
    accumulatedPointCloud = null;
    pointCloudData.value = null; // 清空当前显示
    if (points) {
      scene.remove(points);
      points.geometry.dispose();
      points.material.dispose();
      points = null;
    }
    colorStartTime = renderSettings.colorByTime ? Date.now() : null;
  });
});
onUnmounted(() => { handleDisconnect(); cancelAnimationFrame(animationFrameId); window.removeEventListener('resize', onWindowResize); if (renderer) renderer.dispose(); });

// 修正：在 watch(pointCloudData,...) 中正确引用 renderSettings.pointSize
watch(pointCloudData, (newData) => {
  if (!scene) return;
  if (points) { scene.remove(points); points.geometry.dispose(); points.material.dispose(); }
  if (!newData) return;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(newData.positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(newData.colors, 3));
  geometry.computeBoundingSphere();

  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, vertexColors: true, blending: THREE.NormalBlending,
    uniforms: {
      uSize: { value: renderSettings.pointSize }, // 修正引用
      uFovScale: { value: 4.0 },
      uLightDir: { value: new THREE.Vector3(0.5, 0.5, 1.0).normalize() },
      uCameraPos: { value: camera.position.clone() },
      uAmbientFactor: { value: 0.5 },
      uSpecularStrength: { value: 0.2 },
      uShininess: { value: 18.0 }
    },
    vertexShader: `
        uniform float uSize, uFovScale; varying vec3 vColor; varying vec3 vViewPos; void main() { vColor = color; vec4 mvPos = modelViewMatrix * vec4(position, 1.0); vViewPos = mvPos.xyz; float dist = -mvPos.z; float size = uSize * uFovScale / dist; size = clamp(size, 2.0, 8.0); gl_PointSize = size; gl_Position = projectionMatrix * mvPos; }
      `,
    fragmentShader: `
        varying vec3 vColor; varying vec3 vViewPos; uniform vec3 uLightDir; uniform vec3 uCameraPos; uniform float uAmbientFactor; uniform float uSpecularStrength; uniform float uShininess; void main() { vec2 coord = gl_PointCoord - vec2(0.5); float r2 = dot(coord, coord); float sigma = 0.3; float alpha = exp(-r2 / (2.0 * sigma * sigma)); if (alpha < 0.003) discard; vec3 normal; normal.xy = (gl_PointCoord * 2.0) - 1.0; float m = dot(normal.xy, normal.xy); if (m > 1.0) discard; normal.z = sqrt(1.0 - m); normal = normalize(normal); vec3 L = normalize(uLightDir); float diff = max(dot(normal, L), 0.0); vec3 V = normalize(uCameraPos - vViewPos); vec3 H = normalize(L + V); float spec = pow(max(dot(normal, H), 0.0), uShininess) * uSpecularStrength; float lighting = uAmbientFactor + diff * 0.8 + spec; vec3 finalColor = pow(vColor * lighting, vec3(1.0/2.2)); gl_FragColor = vec4(finalColor, alpha); }
      `
  });
  points = new THREE.Points(geometry, material);
  scene.add(points);
});

const statusInfo = computed(() => {
  switch (connectionStatus.value) {
    case 'connected': return { type: 'success', message: 'Connected to ROS' };
    case 'connecting': return { type: 'info', message: 'Connecting...' };
    case 'error': return { type: 'error', message: 'Connection Failed' };
    default: return { type: 'warning', message: 'Disconnected' };
  }
});

// --- Three.js 初始化和动画循环 ---
const initThree = () => {
  const container = containerRef.value;
  if (!container) return;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
  camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.set(0, 0, 10);
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  scene.add(new THREE.AmbientLight(0xcccccc, 1.0));
  scene.add(new THREE.AxesHelper(5));
  robotModel = createRobotModel('#0066FF');
  robotModel.visible = false;
  scene.add(robotModel);
  animate();
  window.addEventListener('resize', onWindowResize);
};

const animate = () => {
  animationFrameId = requestAnimationFrame(animate);
  if ((viewMode.value === 'fpv' || viewMode.value === 'tpv') && latestPose.value) {
    controls.enabled = false;
    const { position, orientation } = latestPose.value;
    const posePosition = new THREE.Vector3(position.x, position.y, position.z);
    const poseOrientation = new THREE.Quaternion(orientation.x, orientation.y, orientation.z, orientation.w);
    const targetCameraQuaternion = poseOrientation.clone();
    const helper = new THREE.Object3D();
    helper.quaternion.copy(targetCameraQuaternion);
    helper.rotateX(Math.PI / 2);
    helper.rotateY(-Math.PI / 2);
    targetCameraQuaternion.copy(helper.quaternion);
    let targetCameraPosition;
    if (viewMode.value === 'fpv') {
      targetCameraPosition = posePosition.clone();
      robotModel.visible = false;
    } else {
      const worldOffset = new THREE.Vector3(-3.5, 0, 0.3).applyQuaternion(poseOrientation);
      targetCameraPosition = posePosition.clone().add(worldOffset);
      robotModel.visible = true;
      robotModel.position.copy(posePosition);
      robotModel.quaternion.copy(poseOrientation);
    }
    if (isFirstSmooth) {
      smoothedCameraPosition.copy(targetCameraPosition);
      smoothedCameraQuaternion.copy(targetCameraQuaternion);
      isFirstSmooth = false;
    } else {
      smoothedCameraPosition.lerp(targetCameraPosition, 0.05);
      smoothedCameraQuaternion.slerp(targetCameraQuaternion, 0.05);
    }
    camera.position.copy(smoothedCameraPosition);
    camera.quaternion.copy(smoothedCameraQuaternion);
  } else {
    if (!controls.enabled) controls.enabled = true;
    robotModel.visible = false;
    controls.update();
  }
  if (points && points.material.uniforms) points.material.uniforms.uCameraPos.value.copy(camera.position);
  renderer.render(scene, camera);
};

const onWindowResize = () => {
  const container = containerRef.value;
  if (!container || !camera || !renderer) return;
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
};

const resetCamera = () => {
  viewMode.value = 'off';
  camera.position.set(0, 0, 10);
  const center = new THREE.Vector3(0, 0, 0);
  if (points && points.geometry.boundingSphere) center.copy(points.geometry.boundingSphere.center);
  controls.target.copy(center);
  camera.lookAt(center);
};
</script>

<style scoped>
/* 定义主题颜色变量 */
:root {
  --bg-color: #0a192f;
  --panel-bg-color: rgba(10, 25, 47, 0.85);
  --border-color: #00aaff;
  /* 更新为科技蓝 */
  --text-color: #00d8ff;
  --title-color: #00d8ff;
  --input-bg-color: #1d3d5f;
}

.point-cloud-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  background-color: var(--bg-color);
  /* 全局应用新的文本颜色 */
  color: var(--text-color);
  overflow: hidden;
}

/* 顶部面板样式 */
.header-panel {
  padding: 10px 20px;
  background-color: #0b1c34;
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
  transition: all 0.3s ease;
  z-index: 10;
}

.header-title-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.page-title {
  font-size: 24px;
  font-weight: bold;
  color: #00eaff;
  margin: 0;
}

.settings-area {
  display: flex;
  gap: 20px;
  margin-top: 15px;
  overflow: hidden;
}

/* 深度定制 Element Plus 卡片样式 */
.settings-card {
  flex: 1;
  background-color: rgba(23, 42, 69, 0.7);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  backdrop-filter: blur(2px);
}

:deep(.settings-card .el-card__header) {
  border-bottom: 1px solid var(--border-color);
  padding: 10px 15px;
}

.card-header-title {
  font-weight: bold;
  font-size: 16px;
  color: #00eaff;
}

/* 深度定制表单和输入框样式 */
:deep(.el-form-item__label) {
  /* 表单标签也会自动继承新的文本颜色 */
  color: var(--text-color) !important;
}

:deep(.el-input__wrapper) {
  background-color: var(--input-bg-color) !important;
  box-shadow: none !important;
  border: 1px solid #2c5b8b;
}

:deep(.el-input__inner) {
  /* 输入框内的文字使用更柔和的颜色以示区别 */
  color: #c0d3f0 !important;
}
:deep(.el-input.is-disabled .el-input__wrapper) {
  background-color: #122a44 !important;
}
:deep(.el-divider--horizontal) {
  border-top-color: var(--border-color);
  opacity: 0.5;
}
:deep(.el-switch__core) {
  background-color: var(--input-bg-color);
  border-color: #2c5b8b;
}


/* 渲染器包装器和画布样式 */
.renderer-wrapper {
  flex-grow: 1;
  position: relative;
  min-height: 0;
  background: #000;
}

.renderer-canvas {
  width: 100%;
  height: 100%;
  position: absolute;
}

/* 浮层 UI 样式 */
.overlay-ui-top-right, .overlay-ui-top-left {
  position: absolute;
  top: 15px;
  z-index: 5;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.overlay-ui-top-right { right: 15px; }
.overlay-ui-top-left { left: 15px; }

.info-box {
  background-color: rgba(0, 0, 0, 0.75);
  /* info-box 内的文字也继承全局颜色 */
  color: var(--text-color);
  padding: 10px 15px;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.8;
  border: 1px solid var(--border-color);
  backdrop-filter: blur(3px);
  box-shadow: 0 0 10px rgba(0, 170, 255, 0.5);
}

.info-title {
  font-weight: bold;
  font-size: 16px;
  margin-bottom: 8px;
  border-bottom: 1px solid rgba(0, 170, 255, 0.5);
  padding-bottom: 8px;
  color: #00eaff;
}

.buttons-group {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* 状态文本颜色 (保持不变以传达语义) */
.text-yellow { color: #f0ad4e; }
.text-orange { color: #f39c12; }
.text-green { color: #28a745; }
.text-red { color: #dc3545; }

.movement-controls {
  margin-top: 15px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px; /* 调整行间距 */
}

.control-row {
  display: flex;
  justify-content: center;
  align-items: center; /* 垂直居中对齐 */
  gap: 12px; /* 调整按钮水平间距 */
}

/* 控制按钮的通用样式 */
.movement-controls .el-button {
  width: 40px;
  height: 40px;
  background-color: #f0f2f5; /* 浅灰色背景 */
  border: 1px solid #dcdfe6; /* 边框颜色 */
  box-shadow: 0 2px 4px rgba(0,0,0,0.1); /* 添加细微阴影增加立体感 */
}

/* 按钮内图标的样式 */
.movement-controls .el-button .el-icon {
  font-size: 22px;
  color: #303133; /* 深灰色图标 */
  font-weight: bold;
}

/* 单独调整中间暂停按钮的大小 */
.movement-controls .pause-btn {
  width: 38px;
  height: 38px;
}

/* 鼠标悬停时的效果 */
.movement-controls .el-button:hover {
  background-color: #e4e7ed;
  border-color: #c0c4cc;
}
</style>
