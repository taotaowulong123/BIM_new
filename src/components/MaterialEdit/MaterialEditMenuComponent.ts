import { Mesh } from "three";
import { Ref } from "vue";

export class MaterialEditMenuComponent
{
    static editMenuComponent: Ref<MaterialEditMenuData>
}

export interface MaterialEditMenuData
{
    dialogVisible:boolean;
    showEnvironmentlData();
}
