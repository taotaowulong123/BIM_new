<template>
    <div class="materialData" v-if="dialogVisible">
        <div class="materialData-header">
            材质编辑
        </div>

        <el-form size="small" label-position="left" label-width="100px" :model="materialData"
            style="margin-left: 10px; margin-right: 10px; margin-top: 5px; margin-bottom: 5px;">
            <el-form-item label="材质名称">
                <el-input v-model="materialData.name" />
            </el-form-item>
            <el-form-item label="基础颜色">
                <!-- <el-input v-model="materialData.baseColor" type="color"></el-input> -->
                <el-color-picker v-model="materialData.baseColor" @change="changeBaseColor(materialData.baseColor)"/>
            </el-form-item>

            <el-form-item label="基础贴图">
                <div class="selImg" >
                    <img :src="materialData.baseMap" class="myImg">
                    <input type="file" id="file-input" accept="image/*" @change="changeMap($event,0)">
                </div>
            </el-form-item>

            <el-form-item label="透明度">
                <el-slider v-model="materialData.alpha" size="small" :min="0" :max="1" :step="0.001" :show-input="true"
                    @input="alphaInput" :show-input-controls="false" class="my-slider" />
            </el-form-item>

            <el-form-item label="粗糙度贴图">
                <div class="materialBox">
                    <div class="selImg">
                            <img :src="materialData.roughnessMap" class="myImg">
                            <input type="file" id="file-input" accept="image/*" @change="changeMap($event,1)">
                    </div>
                    <el-slider v-model="materialData.roughness" size="small" :min="0" :max="1" :step="0.001"
                        :show-input="true" @input="roughnessInput" :show-input-controls="false" class="my-slider" />
                </div>
            </el-form-item>
            <el-form-item label="金属度贴图">
                <div class="materialBox">
                    <div class="selImg">
                                <img :src="materialData.metalnessMap" class="myImg">
                                <input type="file" id="file-input" accept="image/*" @change="changeMap($event,2)">
                    </div>
                    <el-slider v-model="materialData.metalness" size="small" :min="0" :max="1" :step="0.001"
                        :show-input="true" @input="metalnessInput" :show-input-controls="false" class="my-slider" />
                </div>
            </el-form-item>
            <el-form-item label="遮蔽贴图">
                <div class="materialBox">
                    <div class="selImg">
                        <img :src="materialData.aoMap" class="myImg">
                        <input type="file" id="file-input" accept="image/*" @change="changeMap($event,3)">
                    </div>
                    <el-slider v-model="materialData.aoMapIntensity" size="small" :min="0" :max="1" :step="0.001"
                        :show-input="true" :show-input-controls="false" class="my-slider" @input="aoMapIntensityInput"/>
                </div>
            </el-form-item>
            <el-form-item label="法向贴图">
                <div class="materialBox">
                    <div class="selImg">
                         <img :src="materialData.normalMap" class="myImg">
                         <input type="file" id="file-input" accept="image/*" @change="changeMap($event,4)">
                     </div>
                    <el-slider v-model="materialData.normalScale" size="small" :min="-10" :max="10" :step="0.001"
                        :show-input="true" :show-input-controls="false" class="my-slider" @input="normalMapInput"/>
                </div>
            </el-form-item>
            <el-form-item label="置换贴图">
                <div class="materialBox">
                    <div class="selImg">
                         <img :src="materialData.displacementMap" class="myImg">
                         <input type="file" id="file-input" accept="image/*" @change="changeMap($event,5)">
                     </div>
                    <el-slider v-model="materialData.displacementScale" size="small" :min="0" :max="1" :step="0.001"
                        :show-input="true" :show-input-controls="false" class="my-slider" />
                </div>
            </el-form-item>

            <el-form-item label="缩放">
                <el-switch v-model="materialData.equaScale" active-text="等比缩放" />
            </el-form-item>

            <el-form-item label="U">
                <el-slider v-model="materialData.uScale" size="small" :min="-10" :max="10" :step="0.001" :show-input="true"
                    :show-input-controls="false" class="my-slider" @input="changeScale(true,materialData.uScale)"/>
            </el-form-item>
            <el-form-item label="V">
                <el-slider v-model="materialData.vScale" size="small" :min="-10" :max="10" :step="0.001" :show-input="true"
                    :show-input-controls="false" class="my-slider" @input="changeScale(false,materialData.vScale)"/>
            </el-form-item>

            <el-form-item label="位置偏移">

            </el-form-item>

            <el-form-item label="旋转">
                <el-slider v-model="materialData.rotate" size="small" :min="0" :max="360" :step="0.1" :show-input="true"
                    :show-input-controls="false" class="my-slider" @input="changeRotate"/>
            </el-form-item>

            <el-form-item label="偏移">
                <el-switch v-model="materialData.equaOffset" active-text="等比偏移" />
            </el-form-item>
            <el-form-item label="横向偏移">
                <el-slider v-model="materialData.xOffset" size="small" :min="0" :max="10" :step="0.01" :show-input="true"
                    :show-input-controls="false" class="my-slider" @input="changeOffset(true,materialData.xOffset)"/>
            </el-form-item>
            <el-form-item label="纵向偏移">
                <el-slider v-model="materialData.yOffset" size="small" :min="0" :max="10" :step="0.01" :show-input="true"
                    :show-input-controls="false" class="my-slider" @input="changeOffset(false,materialData.yOffset)"/>
            </el-form-item>
        </el-form>
    </div>
</template>

<script setup lang="ts">
import { App } from '../../App';
import { MateriaUtils } from '../../utils/MateriaUtils';
import * as THREE from 'three';
import { Mesh, MeshStandardMaterial, Texture } from 'three';
import { reactive, ref } from 'vue'
const materialData = reactive({
    name: '',
    baseColor: '',
    baseMap: "./favicon.ico",
    alpha: 0,

    roughnessMap: "./favicon.ico",
    roughness: 0,

    metalnessMap: "./favicon.ico",
    metalness: 0,

    aoMap: "./favicon.ico",
    aoMapIntensity: 0,

    normalMap: "./favicon.ico",
    normalScale:  0,
    displacementMap: "./favicon.ico",
    displacementScale: 0,


    equaScale:true,
    uScale:1,
    vScale:1,
    rotate:1,

    equaOffset:true,
    xOffset:1,
    yOffset:1,
})

const dialogVisible = ref(false)

let selMaterial: MeshStandardMaterial
let selMeshData: {id:number,mesh:Mesh}
let cachedCanvas;
const showMeshMaterialData = (meshData:{id:number,mesh:Mesh}) => {
    let meshMaterial = (meshData.mesh.material as MeshStandardMaterial)
    selMeshData=meshData
    selMaterial = meshMaterial;
    materialData.name = meshMaterial.name;
    materialData.baseMap = processTexture(meshMaterial.map)
    if (meshMaterial.transparent) {
        materialData.alpha = meshMaterial.opacity
    }
    else {
        materialData.alpha = 1
    }
    materialData.roughness = meshMaterial.roughness
    materialData.roughnessMap = processTexture(meshMaterial.roughnessMap)
    materialData.metalness = meshMaterial.metalness
    materialData.metalnessMap = processTexture(meshMaterial.metalnessMap)
    materialData.normalMap = processTexture(meshMaterial.normalMap)
    materialData.aoMap = processTexture(meshMaterial.aoMap)
    materialData.aoMapIntensity = meshMaterial.aoMapIntensity
    materialData.displacementMap = processTexture(meshMaterial.displacementMap)
    materialData.normalScale=meshMaterial.normalScale.x
    if(meshMaterial.map)
    {
        materialData.uScale= meshMaterial.map.repeat.x
        materialData.vScale= meshMaterial.map.repeat.y
        materialData.rotate= meshMaterial.map.rotation*180/Math.PI
        materialData.xOffset= meshMaterial.map.offset.x
        materialData.yOffset= meshMaterial.map.offset.y
    }

    let ele=App.getElementByID(meshData.id);
    if(ele)
    {
        // for (const eleMeshData of ele.meshDatas) {
        //     if(eleMeshData.mesh==meshData.mesh)
        //     {
        //         materialData.baseColor=eleMeshData.color.getHexString()
        //     }
        // }
        materialData.baseColor="#"+meshMaterial.color.getHexString()
    }
}

const changeBaseColor = (val: string) => {
    if(selMaterial)
    {
        MateriaUtils.changeBaseColor(val,selMaterial)
    }
    MateriaUtils.saveMaterialData(selMeshData.mesh,selMeshData.id)
}


const changeMap = (event,id) => {
    let srcElement: any = event.srcElement;
    let data=URL.createObjectURL(srcElement.files[0]);
    switch (id) {
        case 0:
            materialData.baseMap = data
            break;
        case 1:
            materialData.roughnessMap =data
            break;
        case 2:
            materialData.metalnessMap = data
            break;
        case 3:
            materialData.aoMap =data
            break;
        case 4:
            materialData.normalMap = data
            break;
        case 5:
            materialData.displacementMap =data
            break;
    }
    MateriaUtils.changeMaterialMap(selMeshData.mesh,id,data);
}

const alphaInput = (val: number) => {
    if (val == 1) {
        selMaterial.transparent = false
        selMaterial.side = THREE.FrontSide
    }
    else {
        selMaterial.transparent = true
        selMaterial.side = THREE.DoubleSide
    }
    selMaterial.opacity = val

    MateriaUtils.saveMaterialData(selMeshData.mesh,selMeshData.id)

    App.scene.enableRender();
}

const roughnessInput = (val: number) => {
    selMaterial.roughness = val
    MateriaUtils.saveMaterialData(selMeshData.mesh,selMeshData.id)
    App.scene.enableRender();
}
const metalnessInput = (val: number) => {
    selMaterial.metalness = val
    MateriaUtils.saveMaterialData(selMeshData.mesh,selMeshData.id)
    App.scene.enableRender();
}
const aoMapIntensityInput = (val: number) => {
    selMaterial.aoMapIntensity = val
    MateriaUtils.saveMaterialData(selMeshData.mesh,selMeshData.id)
    App.scene.enableRender();
}

const normalMapInput = (val: number) => {
    if(selMaterial.normalMap)
    {
        selMaterial.normalScale=new THREE.Vector2(val,-val)
        App.scene.enableRender();
    }
    MateriaUtils.saveMaterialData(selMeshData.mesh,selMeshData.id)
}
const processTexture = (texture: Texture) => {
    if (texture == null||texture.image==null) return "no.png"
    const canvas = cachedCanvas = cachedCanvas || document.createElement('canvas');
    canvas.width = 32
    canvas.height = 32
    const ctx = canvas.getContext('2d');
    ctx.drawImage(texture.image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL(texture.userData.mimeType);
}


const changeScale = (boolX:boolean,val: number) => {
    if(selMaterial)
    {
        if (materialData.equaScale) {
            if(boolX)
            {
                materialData.vScale=val
            }
            else
            {
                materialData.uScale=val
            }
        } 
        MateriaUtils.changeScale(boolX,val,selMaterial,materialData.equaScale)
        MateriaUtils.saveMaterialData(selMeshData.mesh,selMeshData.id)
    }
  
}

const changeRotate = (val: number) => {
    if(selMaterial)
    {
        MateriaUtils.changeRotate(val,selMaterial)
    }
    MateriaUtils.saveMaterialData(selMeshData.mesh,selMeshData.id)
}
const changeOffset = (boolX:boolean,val: number) => {
    if(selMaterial)
    {
        if (materialData.equaOffset) {

            if(boolX)
            {
                materialData.yOffset=val
            }
            else
            {
                materialData.xOffset=val
            }
        } 
        MateriaUtils.changeOffset(boolX,val,selMaterial,materialData.equaOffset)
    }
    MateriaUtils.saveMaterialData(selMeshData.mesh,selMeshData.id as never)
}



defineExpose({
    dialogVisible,
    showMeshMaterialData
})
</script>

<style scoped>
.materialData {
    position: absolute;
    left: calc(100% - 300px);
    width: 300px;
    height: 100%;
    background-color: #4b4b4b;
}

.materialData-header {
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

:deep(  .el-form-item__label) {
    color: #ddd !important;
}


:deep( .el-color-picker--small .el-color-picker__trigger) {
    width: 140px !important;
    height: 28px !important;
}


.selImg {
    width: 32px;
    height: 32px;
    display: block;
    border: solid 1px;
    cursor: pointer;
    margin-top: -5px;
    margin-right: 15px
}

.selImg:focus,
.selImg:hover {
    border-color: #1a7afb;
    box-shadow: 0 0 8px #999;
}

.myImg{
    width: 32px;
    height: 32px;
}

#file-input {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
}

.materialBox {
    display: flex;
    width: 100%;
}

</style>