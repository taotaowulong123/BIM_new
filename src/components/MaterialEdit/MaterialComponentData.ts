import { Mesh } from "three";
import { Ref } from "vue";

export class MaterialComponentData
{
    static materialComponent: Ref<MaterialData>
}

export interface MaterialData
{
    dialogVisible:boolean;
    showMeshMaterialData(mesh:{id:number,mesh:Mesh});
}
