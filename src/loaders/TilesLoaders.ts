import { ThreeScene } from "../sence/ThreeScene";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader";
import { GLTF, GLTFLoader, GLTFParser } from "../three/GLTFLoader.js"
import * as THREE from "three";
import { TilesRenderer } from "./3d-tiles-renderer/three/TilesRenderer";
import { Matrix4, Object3D } from "three";
import { GisData, ModelData } from "../data/ModelData";
import { Tile } from "./3d-tiles-renderer/base/Tile";
import { UnitsUtils } from "geo-three";
import { Tileset } from "./3d-tiles-renderer/base/Tileset.js";
import { GisUtils } from "../utils/gis/GisUtils";

export class TilesLoaders {


    private static _gltfloader: GLTFLoader

    public static get gltfloader(): GLTFLoader {
        if (this._gltfloader == null) {
            let loader = new GLTFLoader();
            let dracoLoader = new DRACOLoader();
            dracoLoader.setDecoderPath('./lib/draco/');
            loader.setDRACOLoader(dracoLoader);
            this._gltfloader=loader
        }
        return this._gltfloader;
    }

    public static tilesLoaders(world: ThreeScene, tilesUrl: string,showMap:boolean=false) {
    {

            if (world.mapModels.has(tilesUrl)) return
            world.clearModel();
            world.alwaysRender=true;
            let tilesRenderer = new TilesRenderer(tilesUrl);
            tilesRenderer.lruCache.maxSize = 10000; 
            tilesRenderer.lruCache.minSize = 9000; 

            tilesRenderer.modelData=new ModelData();
            tilesRenderer.manager.addHandler(/\.gltf$/, TilesLoaders.gltfloader);
            tilesRenderer.setCamera(world.camera);
            tilesRenderer.setResolutionFromRenderer(world.camera, world.renderer);
            tilesRenderer.onLoadModel = (scene : Object3D, tile : Tile ) => {
                world.alwaysRender=false
                world.enableRender()
                if(tilesRenderer.parseQueue["items"].length==0)
                {
                    tilesRenderer.modelData.name=tilesUrl
                    tilesRenderer.modelData.showSpaceTree()
                    // world.setOrthogonal(true);
                }
                
            };
            //tilesRenderer.autoDisableRendererCulling =true


            // tilesRenderer.forEachLoadedModel( ( scene ) => {

			// 	// updateFrustumCulled( scene, ! value );
            //     world.enableRender()
			// } );

            // tilesRenderer.forEachLoadedModel = () => {
            //     world.enableRender()
            // };

            tilesRenderer.modelData.rootObject=tilesRenderer.group
            
            // let data=[...ProjectViewComponent.ModelData.value]
            // if(data==null||data.length==0)
            // {
            //     data=ProjectViewComponent.ModelDataUI
            // }
            
            // data[0].children.push({
            //     label: tilesUrl,
            //     id:  tilesRenderer.modelData.id
            // })
            // ProjectViewComponent.ModelData.value=data


            world.mapModels.set(tilesUrl, tilesRenderer["modelData"])
            tilesRenderer.modelData.tile=tilesRenderer

            tilesRenderer.onLoadTileSet = (tileSet : Tileset) => {
                let box = new THREE.Box3()
                let  transform=tileSet.root.transform
                tilesRenderer.getBounds(box)
                tilesRenderer.modelData.boundingBox=box.clone();

                if(transform)
                {
                    tilesRenderer.modelData.gisData=new GisData()


                    tilesRenderer.group.matrix=new Matrix4();
                    //质态矩阵
                    let enuToFixedMatrix=GisUtils.EastNorthUpToFixedFrame(new THREE.Vector3(transform[12],transform[13],transform[14]))
                    let inverseMatrix =enuToFixedMatrix.clone().invert()
                    // 当前旋转矩阵
                    let curRotation=new Matrix4();
                    curRotation.set(transform[0],transform[4],transform[8],transform[12],
                                    transform[1],transform[5],transform[9],transform[13],
                                    transform[2],transform[6],transform[10],transform[14],
                                    transform[3],transform[7],transform[11],1)
                    //原始旋转矩阵
                    let  rotation  =  inverseMatrix.multiply(curRotation)
                    tilesRenderer.group.matrix.multiply(rotation)
    
                    let location= GisUtils.ECEFtoWGS84(transform[12],transform[13],transform[14])  
                    tilesRenderer.modelData.gisData.latitude=location.latitude
                    tilesRenderer.modelData.gisData.longitude=location.longitude
                    tilesRenderer.modelData.gisData.height=location.alt
    
                    let coords = UnitsUtils.datumsToSpherical(location.latitude,location.longitude);
                    let yAix=new Matrix4(1, 0, 0,coords.x,
                                         0, 0, 1, location.alt,
                                         0, -1, 0,-coords.y,
                                         0, 0, 0, 1);
                    // let yAix=new Matrix4(1, 0, 0,coords.x,
                    //     0, 1, 0, location.alt,
                    //     0, 0, 1,-coords.y,
                    //     0, 0, 0, 1);
                    tilesRenderer.group.matrix.premultiply(yAix)
                }
                
                tilesRenderer.group.matrixAutoUpdate = false
                box.applyMatrix4(tilesRenderer.group.matrix)
                world.setCameraByBox(box);
                tilesRenderer.update()
                if(showMap)
                {
                    world.showMap=true
                }
            }
            world.obj.add(tilesRenderer.group);
            world.enableRender()
        }
    }
}