
<template>
    <el-dialog v-model="dialogVisible" title="Open 3D Tiles" width="500px">
        <el-form label-width="70px">
            <el-form-item label="URL:">
                <el-input v-model="url"></el-input>
            </el-form-item>
        </el-form>

        <template #footer>
            <span class="dialog-footer">
                <el-button @click=BtnCancel_OnClick>取 消</el-button>
                <el-button type="primary" @click=BtnConfirm_OnClick>确认</el-button>

            </span>
        </template>
    </el-dialog>
</template>

<script setup lang='ts'>
import { App } from '../App'
import { TilesLoaders } from '../loaders/TilesLoaders'
import { ref } from 'vue'
const dialogVisible = ref(false)
const url = ref("3dtiles/tileset.json")


const BtnConfirm_OnClick = () => {
  dialogVisible.value=false
  TilesLoaders.tilesLoaders(App.scene,url.value); 
}

const BtnCancel_OnClick = () => {
  dialogVisible.value=false
}

defineExpose({
   dialogVisible
})

</script>

<style scoped>
.addlabel {
    position: fixed;
    top: 50%;
    left: 50%;
}
</style>