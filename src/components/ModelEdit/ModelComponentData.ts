import { ElementData } from "@/data/ElementData";
import { ThreeController } from "@/sence/ThreeController";
import { Mesh } from "three";
import { Ref } from "vue";

export class ModelComponentData
{
    static modelComponent: Ref<ModelData>
}

export interface ModelData
{
    dialogVisible:boolean;
    showModelData(model:ElementData,threeController :ThreeController)
}
