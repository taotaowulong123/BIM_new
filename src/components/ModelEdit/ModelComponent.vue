<template>
    <div class="modelData" v-if="dialogVisible">
        <div class="modelData-header">
            模型编辑
        </div>

        <el-form size="small" label-position="right" label-width="100px" :model="modelData"
            style="margin-left: 10px; margin-right: 10px; margin-top: 5px; margin-bottom: 5px;">
            <el-form-item label="（位置mm）X：">
                <el-input v-model="modelData.locationX" @blur="handlerChangeLocation(0,modelData.locationX)"   @keyup.enter.native="handlerChangeLocation(0,modelData.locationX)"/>
            </el-form-item>
            <el-form-item label="Y：">
                <el-input v-model="modelData.locationY" @blur="handlerChangeLocation(1,modelData.locationY)" @keyup.enter.native="handlerChangeLocation(1,modelData.locationY)"/>
            </el-form-item>
            <el-form-item label="Z：">
                <el-input v-model="modelData.locationZ" @blur="handlerChangeLocation(2,modelData.locationZ)" @keyup.enter.native="handlerChangeLocation(2,modelData.locationZ)"/>
            </el-form-item>
            <el-form-item label="（旋转）X：">
                <el-input v-model="modelData.RotationX"  @blur="handlerChangeRotation(0,modelData.RotationX)" @keyup.enter.native="handlerChangeRotation(0,modelData.RotationX)"/>
            </el-form-item>
            <el-form-item label="Y：">
                <el-input v-model="modelData.RotationY"  @blur="handlerChangeRotation(1,modelData.RotationY)" @keyup.enter.native="handlerChangeRotation(1,modelData.RotationY)"/>
            </el-form-item>
            <el-form-item label="Z：">
                <el-input v-model="modelData.RotationZ"  @blur="handlerChangeRotation(2,modelData.RotationZ)" @keyup.enter.native="handlerChangeRotation(2,modelData.RotationZ)"/>
            </el-form-item>
            <el-form-item label="（缩放）X：">
                <el-input v-model="modelData.ScaleX" @blur="handlerChangeScale(0,modelData.ScaleX)" @keyup.enter.native="handlerChangeScale(0,modelData.ScaleX)"/>
            </el-form-item>
            <el-form-item label="Y：">
                <el-input v-model="modelData.ScaleY" @blur="handlerChangeScale(1,modelData.ScaleY)" @keyup.enter.native="handlerChangeScale(1,modelData.ScaleY)"/>
            </el-form-item>
            <el-form-item label="Z：">
                <el-input v-model="modelData.ScaleZ" @blur="handlerChangeScale(2,modelData.ScaleY)" @keyup.enter.native="handlerChangeScale(2,modelData.ScaleY)"/>
            </el-form-item>
        </el-form>
    </div>
</template>

<script setup lang="ts">
import { App } from '../../App';
import { MateriaUtils } from '../../utils/MateriaUtils';
import { ElementData } from '../../data/ElementData';
import { ThreeController } from "../../sence/ThreeController";
import * as THREE from 'three';
import { Mesh, MeshStandardMaterial, Texture } from 'three';
import { reactive, ref } from 'vue'
import { ModelEditOperation } from '../../operation/ModelEditOperation';

const modelData = reactive({
    locationX: 0,
    locationY: 0,
    locationZ: 0,

    RotationX: 0,
    RotationY: 0,
    RotationZ: 0,

    ScaleX: 0,
    ScaleY: 0,
    ScaleZ: 0,
    
})

let selElement :ElementData
let  threeController :ThreeController
const showModelData = (element:ElementData,controller:ThreeController) => 
{
    if(element)
    {
        modelData.locationX=Math.round(element.position.x*1000)
        modelData.locationY=Math.round(element.position.y*1000)
        modelData.locationZ=Math.round(element.position.z*1000)

        modelData.RotationX=Math.round(element.euler.x*180/Math.PI*100)/100
        modelData.RotationY=Math.round(element.euler.y*180/Math.PI*100)/100
        modelData.RotationZ=Math.round(element.euler.z*180/Math.PI*100)/100

        modelData.ScaleX=Math.round(element.scale.x*1000)/1000
        modelData.ScaleY=Math.round(element.scale.y*1000)/1000
        modelData.ScaleZ=Math.round(element.scale.z*1000)/1000
    }
    selElement=element
    threeController=controller
}



const handlerChangeLocation = (type,value) => {
    value=(Number)(value)
    if(isNaN(value)) return
    if(selElement)
    {
        let position=selElement.position
        let offset=new THREE.Vector3();
        value/=1000
        switch (type) {
            case 0:
                offset.x=value-position.x
                break;
            case 1:
                offset.y=value-position.y
                break;
            case 2:
                offset.z=value-position.z
                break;
            default:
                break;
        }      
        selElement.multiplyPosition(offset)
        updata(event)
    }
}




const quaternion :THREE.Quaternion=new THREE.Quaternion(0,0,0,1);
const aixX=new THREE.Vector3(1,0,0)
const aixY=new THREE.Vector3(0,1,0)
const aixZ=new THREE.Vector3(0,0,1)
const handlerChangeRotation = (type,value) => {
    value=(Number)(value)
    if(isNaN(value)) return
    if(selElement)
    {
        value=value*Math.PI/180
        let euler=selElement.euler
        switch (type) {
            case 0:
                quaternion.setFromAxisAngle(aixX,value-euler.x)
                break;
            case 1:
                quaternion.setFromAxisAngle(aixY,value-euler.y)
                break;
            case 2:
                quaternion.setFromAxisAngle(aixZ,value-euler.z)
                break;
            default:
                break;
        }      
        selElement.multiplyQuaternion(quaternion)
        updata(event)
    }
}


const handlerChangeScale = (type,value) => {
    value=(Number)(value)
    if(isNaN(value)||value==0) return
    if(selElement)
    {
        let scale=selElement.scale.clone()
        switch (type) {
            case 0:
                scale.x=value/ scale.x
                scale.y=1
                scale.z=1
                break;
            case 1:
                scale.x=1
                scale.y=value/ scale.y
                scale.z=1
                break;
            case 2:
                scale.x=1
                scale.y=1
                scale.z=value/ scale.z
                break;
            default:
                break;
        }      
        selElement.multiplyScale(scale)
        updata(event)
    }
}


const updata=(event)=>
{
    if(threeController&&selElement)
    {
        selElement.computeBoundingSphere();
        threeController.setElemet(selElement)    
        ModelEditOperation.instance.showDistance(selElement)
    }
    App.scene.enableRender()
    event.target.blur() 
}

const dialogVisible = ref(false)
defineExpose({
    dialogVisible,
    showModelData
})
</script>

<style scoped>
.modelData {
    position: absolute;
    left: calc(100% - 300px);
    width: 300px;
    height: 100%;
    background-color: #4b4b4b;
}

.modelData-header {
    cursor: all-scroll;
    word-break: keep-all;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    position: relative;
    top: 0;
    left: 0;
    min-height: 40px;
    line-height: 40px;
    border-bottom: 4px solid rgba(0, 0, 0, .4);
    color: #ddd;
    font-size: 14px;
    font-family: \5fae\8f6f\96c5\9ed1;
    padding: 0 31px 0 18px;
    text-align: left;
    user-select: none;
}

:deep( .el-form-item__label) {
    color: #ddd !important;
}


:deep(  .el-color-picker--small .el-color-picker__trigger) {
    width: 140px !important;
    height: 28px !important;
}


</style>