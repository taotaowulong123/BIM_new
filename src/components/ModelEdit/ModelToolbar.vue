<template>
    <div class="modelToolbar" v-if="dialogVisible">
        <el-radio-group v-model="radio" size="large" >
            <el-radio-button value="平移" @change="radioChange(0)">
            </el-radio-button>
            <el-radio-button value="旋转" @change="radioChange(1)">
            </el-radio-button>
            <el-radio-button value="缩放" @change="radioChange(2)">
            </el-radio-button>
        </el-radio-group>

        <el-radio-group v-model="radio2" size="large">
            <el-radio-button value="吸附" @change="adsorbChange(true)">
            </el-radio-button>
            <el-radio-button value="不吸附" @change="adsorbChange(false)">
            </el-radio-button>
        </el-radio-group>
    </div>
</template>

<script setup lang="ts">
import { App } from '../../App';
import {
    UserFilled,
    VideoCamera,
    FullScreen,
    House,
    Crop,
    Edit,
    Camera
} from '@element-plus/icons-vue'
import { ref } from 'vue';
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js';
import { PathAnimation } from '../../sence/PathAnimation';
import { TabsPaneContext } from 'element-plus';
import { OperationType } from "../../operation/OperationType";
import { ElementData } from '../../data/ElementData';
import { ThreeController } from '../../sence/ThreeController';


const radio = ref('平移')
const radio2 = ref('吸附')

const dialogVisible = ref(false)
let mode:'translate' | 'rotate' | 'scale'  = 'translate'
const radioChange=(index)=>
{
    switch (index) {
            case 0:
                mode = 'translate'
                break;
            case 1:
                mode = 'rotate'
                break;
            case 2:
                mode = 'scale'
                break;
            default:
                break;
    } 
    if(threeController)
    {
        threeController.mode=mode
        threeController.adsorb=adsorb
    }
}


let adsorb=true;
const adsorbChange=(value)=>
{
    adsorb=value
    if(value)
    {
        radio2.value='吸附'
    }
    else
    {
        radio2.value='不吸附'
    }
    if(threeController)
    {
        threeController.adsorb=adsorb
    }
}


let selElement :ElementData
let  threeController :ThreeController
const showModelData = (element:ElementData,controller:ThreeController) => 
{
    if(controller)
    {
        controller.mode=mode
    }
    threeController=controller
   
}

defineExpose({
    dialogVisible,
    showModelData
})


</script>

<style scoped>
.modelToolbar {
    top: 0px;
    position: absolute;
    text-align: center;
    width: 100%;
    z-index: 5;
    box-sizing: content-box;
}

:deep( .el-radio-button__inner)
{
    background-color: #4b4b4b;
    padding: 6px 6px;
    color :#dddddd;
    border: 1px solid #838383;
}

:deep(  .el-radio-group) {
    display: inline-flex;
    flex-wrap: nowrap;
}
:deep(  .el-radio-button:first-child .el-radio-button__inner) {
    border-left:0;
}

</style>