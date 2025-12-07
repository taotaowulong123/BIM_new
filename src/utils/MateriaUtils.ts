import { App } from "../App";
import { ElementCachelData, MaterialCachelData } from "../data/ElememtSaveData";

// import { MaterialSaveData } from "@/data/MaterialSaveData";
import * as THREE from "three";
// const THREE = require("three")
import { Mesh, MeshStandardMaterial } from "three";


export class PBRData
{
    alpha:number
    aoMap:string
    aoMapIntensity:number
    baseColor:string
    baseMap:string
    displacementMap:string
    displacementScale:number
    materialId:number
    metalness:number
    metalnessMap:string
    name:string
    normalMap:string
    normalScale:number
    path:string
    previewUrl:string
    roughness:number
    roughnessMap:string

    // public Clone():PBRData
    // {
    //     let clone:any=new PBRData();
    //     for (const key in this) {
    //         if (Object.prototype.hasOwnProperty.call(this, key)) {
    //             clone[key]= this[key];
    //         }
    //     }
    //     return clone
    // }
}


export class HDRData
{
    id: number
    name: string
    previewUrl: string
    hdrUrl: string
}




export class MateriaUtils
{


    private static _pbrDataMap: Map<number, PBRData>

    // public static get pbrDataMap() :Map<number, PBRData>
    // {
    //     if(this._pbrDataMap==null)
    //     {
    //         this._pbrDataMap=new Map()
    //     }
    //     return this._pbrDataMap    
    // }


    public static getPBRDataByMaterialId(materialId:number):Promise<PBRData>
    {
        let promise = new Promise<PBRData>(function(resolve,reject){

            if(MateriaUtils._pbrDataMap==null)
            {
                fetch("./pbr/pbr.json").then((response)=>{
                    return response.json();
                }).then((datas)=>{
                    MateriaUtils._pbrDataMap=new Map()
                    if (datas && datas.length > 0) {
                        for (const data of datas) {
                            if (data.materialId) {
                                MateriaUtils._pbrDataMap.set(data.materialId, data)
                            }
                            data.previewUrl=data.path+data.previewUrl
                        }
                    }
                    resolve( MateriaUtils._pbrDataMap.get(materialId))
                })
            }
            else
            {            
                resolve( MateriaUtils._pbrDataMap.get(materialId))   
            } 
        })
        return promise
    }

    //public static pbrDataMap: Map<number, PBRData>=new Map();

    private static _hdrDataMap: Map<number, HDRData>



    public static getHDRDataById(Id:number):Promise<HDRData>
    {
        let promise = new Promise<HDRData>(function(resolve,reject){

            if(MateriaUtils._hdrDataMap==null)
            {
                fetch("./hdr/hdr.json").then((response)=>{
                    return response.json();
                }).then((datas)=>{
                    MateriaUtils._hdrDataMap=new Map()
                    if (datas && datas.length > 0) {
                        if (datas && datas.length > 0) {
                            for (const data of datas) {
                                if (data.id) {
                                    MateriaUtils._hdrDataMap.set(data.id, data)
                                }
                            }
                        }
                    }
                    resolve( MateriaUtils._hdrDataMap.get(Id))
                })
            }
            else
            {            
                resolve( MateriaUtils._hdrDataMap.get(Id))   
            } 
        })
        return promise
    }

    public static changePBRMaterial(mesh: Mesh,id:number, data: PBRData) {
        console.log("修改uv")
        let path = data.path
        // let material=new MeshStandardMaterial()
        // mesh.material=material;

        this.changePBRMaterialBaseValue(mesh,id,data)

        let material = mesh.material as MeshStandardMaterial;
        material.map =this.changeTexture(path, data.baseMap)
        material.roughnessMap = this.changeTexture(path, data.roughnessMap)
        material.metalnessMap =this.changeTexture(path, data.metalnessMap)
        let aoMap=this.changeTexture(path, data.aoMap)
        if(aoMap)
        {
            material.aoMap =aoMap
            //mesh.geometry.setAttribute('uv2', mesh.geometry.attributes.uv);
            if(!mesh.geometry.attributes.uv)
            {
                let count=mesh.geometry.attributes.position.count
                let uv =new THREE.BufferAttribute( new Float32Array( 2* count ), 2)
                for (let index = 0; index < count; index++) {
                    uv.setXY(index,1,1)
                }

                mesh.geometry.computeTangents();
                mesh.geometry.setAttribute('uv', uv);
            }
            mesh.geometry.setAttribute('uv2', mesh.geometry.attributes.uv);
        }

        material.normalMap = this.changeTexture(path, data.normalMap)
        if (material.normalMap) {
            // material.normalMap.encoding = THREE.LinearEncoding
        }
        material.color.set(data.baseColor)
        material.needsUpdate = true;
        App.scene.enableRender()
    }

    public static changeMaterialMap(mesh: Mesh,id:number, url: string)
    {
        let material = mesh.material as MeshStandardMaterial;
        let texture =this.changeTexture("", url)
        switch (id) {
            case 0:
                material.map = texture
                break;
            case 1:
                material.roughnessMap =texture
                break;
            case 2:
                material.metalnessMap = texture
                break;
            case 3:
                material.aoMap =texture
                break;
            case 4:
                material.normalMap = texture
                break;
            case 5:
                material.displacementMap =texture
                break;
        }
        material.needsUpdate = true;
            
    }



    public static changePBRMaterialBaseValue(mesh: Mesh,id:number, data: PBRData)
    {
        let material = mesh.material as MeshStandardMaterial;
        let alpha = data.alpha
        if (alpha == 1) {
            material.transparent = false
            material.side = THREE.FrontSide
        }
        else {
            material.transparent = true
            material.side = THREE.DoubleSide
        }
        material.opacity = alpha
        material.metalness = data.metalness
        material.roughness = data.roughness
        material.aoMapIntensity = data.aoMapIntensity
        material.normalScale.set(data.normalScale,-data.normalScale)
        material.color.set(data.baseColor)
        this.saveMaterialData(mesh,id,data)
        App.scene.enableRender();
    }

    public static saveMaterialData(mesh: Mesh,id:number,data?: PBRData) {
        for (const iterator of App.scene.mapModels.values()) {
            if (iterator.allElementData.has(id)) {
                let ele=iterator.allElementData.get(id);
                
                let elementCachelData:ElementCachelData
                if (!iterator.elememtCachelDataMap.has(ele.id)) {
                    elementCachelData = new ElementCachelData()
                    iterator.elememtCachelDataMap.set(ele.id, elementCachelData)
                }
                else
                {
                    elementCachelData=iterator.elememtCachelDataMap.get(ele.id)
                }

                elementCachelData.elementId=ele.id

                let materialCachelData:MaterialCachelData
                let key=ele.id+(mesh.material as MeshStandardMaterial).name
                if(!elementCachelData.materialCacheDataMap.has(key))
                {
                    materialCachelData=new MaterialCachelData()
                    elementCachelData.materialCacheDataMap.set(key,materialCachelData)
                }
                else
                {
                    materialCachelData=elementCachelData.materialCacheDataMap.get(key)
                }
                materialCachelData.material=(mesh.material as MeshStandardMaterial)
                materialCachelData.uuid=ele.uuid;
                if(data)
                {
                    materialCachelData.materialId=data.materialId;
                }
            }
        }

    }


    public static changeTexture = (path: string, url: string) => {
        if (url != "") {
            let texture = new THREE.TextureLoader().load(path + url, function () {
                App.scene.enableRender()
            });
            texture.wrapS = THREE.RepeatWrapping
            texture.wrapT = THREE.RepeatWrapping
            // texture.encoding = THREE.sRGBEncoding
            texture.flipY = false
            return texture
        }
        return null
    }

    public static clonePBR(data: PBRData):PBRData {
        let clone: any = new PBRData();
        for (const key in data) {
            // if (Object.prototype.hasOwnProperty.call(data, key)) {
            //     clone[key] = this[key];
            // }
            clone[key] = data[key];
        }
        return clone
        
    }


    public static changeScale(boolX: boolean, val: number, material: MeshStandardMaterial, equaScale: boolean) {
        if (material) {

            this.changeMeshScale(material.map, val, boolX);
            this.changeMeshScale(material.roughnessMap, val, boolX);
            this.changeMeshScale(material.metalnessMap, val, boolX);
            this.changeMeshScale(material.aoMap, val, boolX);
            this.changeMeshScale(material.normalMap, val, boolX);
            this.changeMeshScale(material.displacementMap, val, boolX);
            if (equaScale) {
                this.changeMeshScale(material.map, val, !boolX);
                this.changeMeshScale(material.roughnessMap, val, !boolX);
                this.changeMeshScale(material.metalnessMap, val, !boolX);
                this.changeMeshScale(material.aoMap, val, !boolX);
                this.changeMeshScale(material.normalMap, val, !boolX);
                this.changeMeshScale(material.displacementMap, val, !boolX);
            }
            App.scene.enableRender();
        }
    }
    
    public static changeMeshScale=(texture:THREE.Texture,value:number,boolX:boolean)=>
    {
        if(texture)
        {
            if(boolX)
            {
                texture.repeat.x=value
            }
            else
            {
                texture.repeat.y=value
            }
        }
    }
    
    
    public static changeRotate (val: number,material:MeshStandardMaterial) {
        if(material)
        {
            this.changeMeshRotate(material.map,val);
            this.changeMeshRotate(material.roughnessMap,val);
            this.changeMeshRotate(material.metalnessMap,val);
            this.changeMeshRotate(material.aoMap,val);
            this. changeMeshRotate(material.normalMap,val);
            this. changeMeshRotate(material.displacementMap,val);
            App.scene.enableRender();
        }
    }

    public static changeBaseColor (val: string,material:MeshStandardMaterial) {
        if(material)
        {
            if(val)
            {
                material.color.set(val);
            }
            else
            {
                material.color.set(0xFFFFFF);
            }
            App.scene.enableRender();
        }
    }



    public static changeMeshRotate=(texture:THREE.Texture,value:number)=>
    {
        if(texture)
        {
            texture.rotation=value*Math.PI/180
        }
    }
    
    
    public static changeOffset(boolX:boolean,val: number,material:MeshStandardMaterial,equaOffset:boolean) {
        if(material)
        {
    
            this.changeMeshOffset(material.map,val,boolX);
            this.changeMeshOffset(material.roughnessMap,val,boolX);
            this.changeMeshOffset(material.metalnessMap,val,boolX);
            this.changeMeshOffset(material.aoMap,val,boolX);
            this.changeMeshOffset(material.normalMap,val,boolX);
            this.changeMeshOffset(material.displacementMap,val,boolX);
            
            if (equaOffset) {
                this.changeMeshOffset(material.map, val, !boolX);
                this.changeMeshOffset(material.roughnessMap, val, !boolX);
                this. changeMeshOffset(material.metalnessMap, val, !boolX);
                this.changeMeshOffset(material.aoMap, val, !boolX);
                this.changeMeshOffset(material.normalMap, val, !boolX);
                this. changeMeshOffset(material.displacementMap, val, !boolX);
            } 
            App.scene.enableRender();
        }
    }
    
    public static changeMeshOffset=(texture:THREE.Texture,value:number,boolX:boolean)=>
    {
        if(texture)
        {
            if(boolX)
            {
                texture.offset.x=value
            }
            else
            {
                texture.offset.y=value
            }
        }
    }



    public static changeMaterialSize(material: MeshStandardMaterial, uScale: number,vScale:number,rotate:number,xOffset:number,yOffset:number) {
        if (material) {

            this.changeTextureSize(material.map, uScale, vScale,rotate,xOffset,yOffset);
            this.changeTextureSize(material.roughnessMap,  uScale, vScale,rotate,xOffset,yOffset);
            this.changeTextureSize(material.metalnessMap,  uScale, vScale,rotate,xOffset,yOffset);
            this.changeTextureSize(material.aoMap,  uScale, vScale,rotate,xOffset,yOffset);
            this.changeTextureSize(material.normalMap,  uScale, vScale,rotate,xOffset,yOffset);
            this.changeTextureSize(material.displacementMap,  uScale, vScale,rotate,xOffset,yOffset);
            App.scene.enableRender();
        }
    }


    public static changeTextureSize(texture:THREE.Texture, uScale: number,vScale:number,rotate:number,xOffset:number,yOffset:number) {
        if (texture) {

            texture.repeat.x=uScale
            texture.repeat.y=vScale
            texture.rotation=rotate
            texture.offset.x=xOffset
            texture.offset.y=yOffset
            App.scene.enableRender();
        }
    }
    
}