import { MeshStandardMaterial } from "three";



export class ElementCachelData
{
    materialCacheDataMap: Map<string, MaterialCachelData> = new Map<string, MaterialCachelData>();
    elementId: number;
}


export class MaterialCachelData
{
    uuid :string;
    materialId:number;
    material:MeshStandardMaterial;
}





export class TransformSaveData
{
    locationX: number;
    locationY: number;
    locationZ:  number;
    quaternionX:  number;
    quaternionY:  number;
    quaternionZ: number;
    quaternionW: number;
    scaleX:  number;
    scaleY:  number;
    scaleZ:  number;
}

export class MaterialSaveData
{
    baseColor:string
    materialId:number;
    materialName:string;
    alpha:number;
    roughness: number;
    metalness: number;
    aoMapIntensity:number;
    normalScale:number;

    uScale:number;
    vScale:number;
    rotate:number;
    
    xOffset:number;
    yOffset:number;
}

export class ElememtSaveData
{
    public uuid:string

    public url:string

    public transformData:TransformSaveData

    public materialDatas:Array<MaterialSaveData>
}
