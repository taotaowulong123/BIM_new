<template>
    <div class="demo-collapse">
            <el-collapse v-model="activeNames">
                <el-collapse-item title="环境" name="环境">
                    <img class="environmentImg" :src="environmentImage" @click="showEnvironmentLIB">

                    <el-form size="small" label-position="left" label-width="100px" @submit.native.prevent
                        style="margin-left: 10px; margin-right: 10px; margin-top: 30px; margin-bottom: 5px;">

                        <el-form-item label="环境贴图">
                            <el-switch v-model="showEnvironmentImage" @change="showEnvironmentImageChange" />
                        </el-form-item>

                        <el-form-item label="显示天空盒">
                            <el-switch v-model="showBackgroundImage" @change="showBackgroundImageChange" />
                        </el-form-item>

                        <el-form-item label="环境贴图强度">
                            <el-slider size="small" :min="-10" :max="10" :step="0.01" :show-input="true"
                                v-model="sunIntensity"
                                @input="setEmviormentParameter(enhanceShaderLightingParams.sunIntensity, sunIntensity)"
                                :show-input-controls="false" class="my-slider" />
                        </el-form-item>

                        <el-form-item label="环境贴图对比度">
                            <el-slider size="small" :min="-10" :max="10" :step="0.01" :show-input="true"
                                v-model="smoothingPower"
                                @input="setEmviormentParameter(enhanceShaderLightingParams.smoothingPower, smoothingPower)"
                                :show-input-controls="false" class="my-slider" />
                        </el-form-item>

                        <el-form-item label="环境贴图增强值">
                            <el-slider size="small" :min="-20" :max="20" :step="0.01" :show-input="true" v-model="envPower"
                                @input="setEmviormentParameter(enhanceShaderLightingParams.envPower, envPower)"
                                :show-input-controls="false" class="my-slider" />
                        </el-form-item>

                        <el-form-item label="AO影响值">
                            <el-slider size="small" :min="-5" :max="5" :step="0.01" :show-input="true" v-model="aoPower"
                                @input="setEmviormentParameter(enhanceShaderLightingParams.aoPower, aoPower)"
                                :show-input-controls="false" class="my-slider" />
                        </el-form-item>

                        <el-form-item label="AO平滑值">
                            <el-slider size="small" :min="0" :max="3" :step="0.01" :show-input="true" v-model="aoSmoothing"
                                @input="setEmviormentParameter(enhanceShaderLightingParams.aoSmoothing, aoSmoothing)"
                                :show-input-controls="false" class="my-slider" />
                        </el-form-item>

                        <el-form-item label="环境幅度值">
                            <el-slider size="small" :min="-50" :max="50" :step="0.01" :show-input="true"
                                v-model="radianceIntensity"
                                @input="setEmviormentParameter(enhanceShaderLightingParams.radianceIntensity, radianceIntensity)"
                                :show-input-controls="false" class="my-slider" />
                        </el-form-item>
                    </el-form>
                </el-collapse-item>
                <el-collapse-item title="灯光" name="灯光">
                    <el-form size="small" label-position="left" label-width="100px" @submit.native.prevent
                        style="margin-left: 10px; margin-right: 10px; margin-top: 5px; margin-bottom: 5px;">
                        <el-form-item label="环境光光强度">
                            <el-slider size="small" :min="0" :max="10" :step="0.1" :show-input="true"
                                v-model="ambientLightIntensity" @input="ambientLightIntensityInput"
                                :show-input-controls="false" class="my-slider" />


                        </el-form-item>
                        <el-form-item label="环境光颜色">
                            <el-color-picker v-model="ambientLightColor" @active-change="ambientLightChange" />
                        </el-form-item>
                    </el-form>

                    <el-form size="small" label-position="left" label-width="100px" @submit.native.prevent
                        style="margin-left: 10px; margin-right: 10px; margin-top: 5px; margin-bottom: 5px;">
                        <el-form-item label="直接光强度">
                            <el-slider size="small" :min="0" :max="10" :step="0.1" :show-input="true"
                                v-model="directionalLightIntensity" @input="directionalLightIntensityInput"
                                :show-input-controls="false" class="my-slider" />


                        </el-form-item>
                        <el-form-item label="直接光基础颜色">
                            <el-color-picker v-model="directionalLightColor" @active-change="directionalLightChange" />
                        </el-form-item>
                    </el-form>
                </el-collapse-item>

            </el-collapse>
    </div>

    <HDRLib ref="HDRLibRef"></HDRLib>
</template>
  
<script lang="ts" setup>
import { App } from "../../App";
import * as THREE from "three";
import { defineAsyncComponent, reactive, ref } from 'vue'
const HDRLib = defineAsyncComponent(() => import('./HDRLib.vue'))

const HDRLibRef = ref();
const activeNames = ref(['环境',"灯光"])
const environmentImage = ref("")
const ambientLightColor = ref()
const ambientLightIntensity = ref()

const directionalLightIntensity = ref()
const directionalLightColor = ref()

const sunIntensity = ref()
const smoothingPower = ref()
const aoPower = ref()
const aoSmoothing = ref()
const radianceIntensity = ref()
const envPower = ref()

const showEnvironmentImage = ref(true)
const showBackgroundImage = ref(false)


const enhanceShaderLightingParams = {
    aoPower: "aoPower",//值越高，受环境光照影响的区域越小
    aoSmoothing: "aoSmoothing",//平滑AO的程度
    aoMapGamma: "aoMapGamma",//AO 照明的伽玛值
    lightMapGamma: "lightMapGamma",//光照贴图光照的伽玛值
    lightMapSaturation: "lightMapSaturation",//光照贴图光照的饱和度
    envPower: "envPower",//环境照明应增强的指数
    roughnessPower: "roughnessPower",//增强材料粗糙度的指数
    sunIntensity: "sunIntensity",//太阳光应该有多强 此外，将照明点的环境照明（通过AO图计算）乘以给定值
    mapContrast: "mapContrast",//将漫反射纹理的对比度值乘以给定值，值越高对比度越高
    lightMapContrast: "lightMapContrast",//将光照贴图的对比度值乘以给定值，值越高对比度越大
    smoothingPower: "smoothingPower",//值越高，沿场景的环境光照对比度越大
    irradianceIntensity: "irradianceIntensity",//间接环境光照对场景的影响程度，通常是所有场景的PI
    radianceIntensity: "radianceIntensity",//场景应该受到直接环境光照的影响程度，对于室内场景，通常接近 0，因为此处大多数对象不受直接环境光照的影响
}


const showEnvironmentData = () => {
    console.log("showEnvironmentData")
    if (App.scene.scene.environment?.userData.previewPath) {
        environmentImage.value=App.scene.scene.environment?.userData.previewPath
    }
    else {
        environmentImage.value = "./no.png"
    }
    sunIntensity.value = App.scene.getEmviormentParameter("sunIntensity")
    smoothingPower.value = App.scene.getEmviormentParameter("smoothingPower")
    envPower.value = App.scene.getEmviormentParameter("envPower")
    aoPower.value = App.scene.getEmviormentParameter("aoPower")
    aoSmoothing.value = App.scene.getEmviormentParameter("aoSmoothing")
    radianceIntensity.value = App.scene.getEmviormentParameter("radianceIntensity")

    ambientLightColor.value = "#" + App.scene.ambientLight.color.getHexString()
    ambientLightIntensity.value = App.scene.ambientLight.intensity

    directionalLightColor.value = "#" + App.scene.directionalLight.color.getHexString()
    directionalLightIntensity.value = App.scene.directionalLight.intensity

    showBackgroundImage.value=App.scene.showBackground
    showEnvironmentImage.value=App.scene.showEnvironment
}

const showEnvironmentLIB = () => {
    HDRLibRef.value.dialogVisible = true;
}

const showEnvironmentImageChange = () => {
    App.scene.showEnvironment=showEnvironmentImage.value
}
const showBackgroundImageChange = () => {
    App.scene.showBackground=showBackgroundImage.value
}

const setEmviormentParameter = (key: string, value: number) => {
    App.scene.setEmviormentParameter(key, value)
}



const showShadow = ref(false)
const changeShowShadow = () => {
    App.scene.showShadow(showShadow.value)

}

const ambientLightChange = (value: string) => {
    App.scene.ambientLight.color.set(value)
    App.scene.enableRender()
}
const ambientLightIntensityInput = (value: number) => {
    App.scene.ambientLight.intensity = value
    console.log(App.scene.ambientLight.intensity)  
    App.scene.enableRender()
}

const directionalLightChange = (value: string) => {
    App.scene.directionalLight.color.set(value)
    App.scene.enableRender()
}
const directionalLightIntensityInput = (value: number) => {
    App.scene.directionalLight.intensity = value
    App.scene.enableRender()
}



defineExpose({
    showEnvironmentData
})


</script>

<style scoped>
.demo-collapse {
    background-color: transparent;
    height: 100%;
}

.el-collapse {
    --el-collapse-border-color: #000000;
    --el-collapse-header-height: 48px;
    --el-collapse-header-bg-color: #4B4B4B;
    --el-collapse-header-text-color: #dddddd;
    --el-collapse-header-font-size: 13px;
    --el-collapse-content-bg-color: #4B4B4B;
    --el-collapse-content-font-size: 13px;
    --el-collapse-content-text-color: #dddddd;
    border-top: 1px solid var(--el-collapse-border-color);
    border-bottom: 1px solid var(--el-collapse-border-color);
}

.environmentImg {
    width: 230px;
    height: 172px;
    display: block;
    border: solid 1px;
    cursor: pointer;
    margin-right: 15px;
    margin-left: 15px;
}

.environmentImg:focus,
.environmentImg:hover {
    border-color: #1a7afb;
    box-shadow: 0 0 8px #999;
}

:deep( .el-form-item__label) {
    color: #ddd !important;
}

:deep(  .el-color-picker--small .el-color-picker__trigger ){
    width: 140px !important;
    height: 28px !important;
}
</style>