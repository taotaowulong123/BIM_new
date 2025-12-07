import { App } from "../App";
import { MaterialEditMenuComponent } from "../components/MaterialEdit/MaterialEditMenuComponent";
import { ElememtSaveData, MaterialSaveData, TransformSaveData } from "../data/ElememtSaveData";
import { ElementData } from "../data/ElementData";
import { MateriaUtils, PBRData } from "../utils/MateriaUtils";
import { ModelUtils } from "../utils/ModelUtils";
import { MeshStandardMaterial, Quaternion, Vector3 } from "three";


export class SaveFileLoaders {

    public static LoaderSaveData( url: string) 
    {
        fetch(url).then((response)=>{
            return response.json();
        }).then(async (data)=>{
            if(data.elementData)
            {
                for (const iterator of App.scene.mapModels.values()) {
                   await iterator.openElememtSaveDatas(data.elementData)
                }
            }
            for (const elememtSaveData of data.elementData) {
                await this.openExternalModel(elememtSaveData)
            }

            if(data.environmentData)
            {
                App.scene.openEmviorment(data.environmentData)
            }
            //MaterialEditMenuComponent.editMenuComponent.value.showEnvironmentlData();
            URL.revokeObjectURL(url);
        })
    }




    
    public static async openElementMaterial(datas: Array<MaterialSaveData>, ele: ElementData) {
        if (datas && ele) {
            for (const data of datas) {
                MateriaUtils.getPBRDataByMaterialId(data.materialId).then((pbrData) => {
                    for (const iterator of ele.meshDatas) {
                        let material = iterator.mesh.material as MeshStandardMaterial
                        if (material.name == data.materialName) {
                            if (pbrData) {
                                let clone = MateriaUtils.clonePBR(pbrData);
                                clone.name = material.name;
                                clone.alpha = data.alpha;
                                clone.roughness = data.roughness;
                                clone.baseColor = data.baseColor;
                                clone.metalness = data.metalness;
                                clone.aoMapIntensity = data.aoMapIntensity;
                                clone.normalScale = data.normalScale;
                                MateriaUtils.changePBRMaterial(iterator.mesh, ele.id, clone);
                                MateriaUtils.changeMaterialSize(material, data.uScale, data.vScale, data.rotate, data.xOffset, data.yOffset)
                            }
                            else {
                                let clone = new PBRData();
                                clone.name = material.name;
                                clone.baseColor = data.baseColor;
                                clone.alpha = data.alpha;
                                clone.roughness = data.roughness;
                                clone.metalness = data.metalness;
                                clone.aoMapIntensity = data.aoMapIntensity;
                                clone.normalScale = data.normalScale;
                                MateriaUtils.changePBRMaterialBaseValue(iterator.mesh, ele.id, clone);
                                MateriaUtils.changeMaterialSize(material, data.uScale, data.vScale, data.rotate, data.xOffset, data.yOffset)
                            }

                        }
                    }
                })
            }
        }
    }

    public static openElementTransform(transformData: TransformSaveData, ele: ElementData) {
        if (transformData && ele) {

            if (transformData.locationX != 0 || transformData.locationY != 0 || transformData.locationZ != 0) {
                ele.multiplyPosition(new Vector3(transformData.locationX, transformData.locationY, transformData.locationZ))
            }
            if (transformData.quaternionX != 0 || transformData.quaternionY != 0 || transformData.quaternionZ != 0 || transformData.quaternionW != 1) {
                ele.multiplyQuaternion(new Quaternion(transformData.quaternionX, transformData.quaternionY, transformData.quaternionZ, transformData.quaternionW))
            }
            if (transformData.scaleX != 1 || transformData.scaleY != 1 || transformData.scaleZ != 1) {
                ele.multiplyScale(new Vector3(transformData.scaleX, transformData.scaleY, transformData.scaleZ))
            }
        }

    }

    public static async openExternalModel(elememtSaveData:ElememtSaveData) 
    {
        if(elememtSaveData&&elememtSaveData.url)
        { 
            let  element=await ModelUtils.insertExternalModel(elememtSaveData.url,new Vector3())
            this.openElementMaterial(elememtSaveData.materialDatas, element)
            this.openElementTransform(elememtSaveData.transformData, element)
            element.computeBoundingSphere()
            App.scene.enableRender()
        }
    }

}