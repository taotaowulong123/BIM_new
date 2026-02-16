import { App } from "@/App";
import { ProjectViewComponent, Tree } from "@/components/ProjectViewComponent";
import { TilesRenderer } from "@/loaders/3d-tiles-renderer/three/TilesRenderer";
import { SaveFileLoaders } from "@/loaders/SaveFileLoaders";
import { MateriaUtils, PBRData } from "@/utils/MateriaUtils";
import { ModelUtils } from "@/utils/ModelUtils";
import { ShaderUtils } from "@/utils/ShaderUtils";
import { Box3, Matrix4, MeshStandardMaterial, Object3D, Quaternion, Vector3, Group, BufferAttribute, BufferGeometry, InstancedBufferAttribute, Material, Mesh } from "three";
import { ElememtSaveData, ElementCachelData, MaterialSaveData, TransformSaveData } from "./ElememtSaveData";
import { ElementData } from "./ElementData";
import { BatchData } from "./BatchData";
import { InstanceData } from "./InstanceData";
import { MaterialData } from "./MaterialData";
// import { MaterialOpenData, MaterialSaveData } from "./MaterialSaveData";
import { CategoryData } from "./SpaceTreeData";
import { UnitsUtils } from "geo-three";

export class GisData
{
    // /**
    //  * 纬度
    //  */
    // latitude:number =39.9072
    //
    // /**
    //  * 经度
    //  */
    // longitude:number=116.3914

    /**
     * 纬度
     */
    latitude:number =23.158081

    /**
     * 经度
     */
    longitude:number=113.33941

    height:number=1

    rotation:number=4
}



export class ModelData {



    //id从1开始增加
    private static id: number = 1
    public readonly id: number;

    public rootObject: Object3D

    public allElementData: Map<number, ElementData> = new Map<number, ElementData>();


    public allUUIDData: Map<string, ElementData> = new Map<string, ElementData>();

    public tile: TilesRenderer


    private _boundingBox: Box3

    public name: string
    public url: string


    public levelDataMap: Map<string, CategoryData>;

    // private _matrix: Matrix4;
    // private _invertMatrix: Matrix4;
    // private _scaleMatrix: Matrix4;
    //修改过的元素缓存数据
    public elememtCachelDataMap: Map<number, ElementCachelData> = new Map<number, ElementCachelData>();

    // 鐖嗙偢鐩稿叧
    private _originalElementCenters: Map<number, Vector3> = new Map();
    private _originalElementSizes: Map<number, Vector3> = new Map();
    private _explosionOriginalsCached: boolean = false;
    private _explosionParamsCached: boolean = false;
    private _explosionDirById: Map<number, Vector3> = new Map();
    private _explosionBaseById: Map<number, number> = new Map();
    private _explosionGpuPrepared: boolean = false;
    private _explosionDirty: boolean = false;
    private _explosionLastValue: number = 0;
    private _explosionCpuFactor: number = 0;
    private _explosionMaterials: Set<Material> = new Set();
    private readonly _explosionScaleMultiplier: number = 2.5;
    private _identityMatrix: Matrix4 = new Matrix4();
// *** 鏍稿績鎬ц兘浼樺寲 鈶狅：棰勺厛鍒涘建濂界敤浜庤绠楃殑鈥滃伐鍏封€濆璞?***
    private _tempVec3_1: Vector3 = new Vector3();
    private _tempVec3_2: Vector3 = new Vector3();
    private _tempVec3_3: Vector3 = new Vector3();
    private _tempMatrix4_1: Matrix4 = new Matrix4();

    constructor() {
        this.id = ModelData.id++
        // this._matrix=new Matrix4();
        // this._scaleMatrix=new Matrix4();
        // this._invertMatrix=this._matrix.clone().invert()
    }

    // public set matrix(value:Matrix4)
    // {
    //     this._matrix.copy(value)
    //     this._invertMatrix= value.clone().invert()
    // }
    // public get matrix():Matrix4
    // {
    //     return this._matrix
    // }

    // public get invertMatrix():Matrix4
    // {
    //     return this._invertMatrix
    // }
    // public get scaleMatrix():Matrix4
    // {
    //     return this._scaleMatrix
    // }



    clear() {
        this.rootObject.parent.remove(this.rootObject)
        this.rootObject.clear()
        if (this.tile) {
            this.tile.dispose()
        }
        if (this.levelDataMap) {
            this.levelDataMap.clear()
        }
        this.allElementData.clear();
        this._originalElementCenters.clear();
        this._originalElementSizes.clear();
        this._explosionDirById.clear();
        this._explosionBaseById.clear();
        this._explosionMaterials.clear();
        this._explosionOriginalsCached = false;
        this._explosionParamsCached = false;
        this._explosionGpuPrepared = false;
        this._explosionDirty = false;
        this._explosionLastValue = 0;
        this._explosionCpuFactor = 0;
    }


    public set boundingBox(value: Box3) {
        this._boundingBox = value;
    }
    public get boundingBox(): Box3 {
        if (this._boundingBox == null) {
            this.computeBoundingbox()
        }
        return this._boundingBox;
    }

    public computeBoundingbox() {
        if (this._boundingBox == null) {
            this._boundingBox = new Box3();
        }
        this._boundingBox.makeEmpty()
        for (const mesh of this.allElementData.values()) {
            this._boundingBox.union(mesh.boundingBox)
        }
    }

    public getSpaceDatas(): Map<string, CategoryData> {
        if (this.levelDataMap) return this.levelDataMap;

        this.levelDataMap = new Map();
        for (const [id, ele] of this.allElementData.entries()) {
            const elementName = ele.name;

            if (elementName) {
                let categoryData = this.levelDataMap.get(elementName);
                if (!categoryData) {
                    categoryData = new CategoryData();
                    categoryData.name = elementName;
                    categoryData.elementDataMap = new Map();
                    this.levelDataMap.set(elementName, categoryData);
                }
                categoryData.elementDataMap.set(id, ele);
            }
        }

        return this.levelDataMap;
    }

    public showSpaceTree(): Tree {
        this.getSpaceDatas();

        const showLevelDatas: Tree[] = [];

        for (const [item, categoryData] of this.levelDataMap.entries()) {
            const showCategoryData: Tree = {
                id: ElementData.id++, // 使用全局计数器
                label: item, // 假设 item 是你想要的 label
                children: [],
            };

            // 直接填充子元素
            for (const [elementId, element] of categoryData.elementDataMap.entries()) {
                showCategoryData.children.push({
                    id: elementId,
                    label: element.name,
                    checked: true
                });
            }

            showLevelDatas.push(showCategoryData);
        }

        // 创建最终的树结构
        const spaceData: Tree = {
            id: 0,
            label: this.name, // 假设 this.name 是根节点的标签
            children: showLevelDatas,
        };

        // 更新响应式变量
        ProjectViewComponent.ModelData.value = [spaceData]; // 确保用数组包装

        return spaceData; // 返回树结构
    }





    // public getSpaceDatas(): Map<string, LevelData> {
    //
    //     if (this.levelDataMap) return this.levelDataMap;
    //     this.levelDataMap = new Map();
    //     for (const id of this.allElementData.keys()) {
    //         let ele = this.allElementData.get(id)
    //         let categoryName = ele.useData["categoryName"]
    //         if (categoryName != null && typeof (categoryName) != 'string') {
    //             categoryName = categoryName[0]
    //         }
    //         let levelName = ele.useData["level"]
    //         if (levelName != null && typeof (levelName) != 'string') {
    //             levelName = levelName[0]
    //         }
    //         if (levelName != null) {
    //             {
    //                 let levelData: LevelData;
    //                 if (!this.levelDataMap.has(levelName)) {
    //                     levelData = new LevelData();
    //                     levelData.name = levelName;
    //
    //                     let elevation = ele.useData["elevation"]
    //                     if (elevation != null && typeof (elevation) != 'number') {
    //                         elevation = elevation[0]
    //                     }
    //                     levelData.elevation = elevation
    //                     levelData.categoryDataMap = new Map()
    //                     this.levelDataMap.set(levelName, levelData)
    //                 }
    //                 else {
    //                     levelData = this.levelDataMap.get(levelName);
    //                 }
    //                 if (categoryName != null) {
    //                     let categoryDataMap: CategoryData;
    //                     if (!levelData.categoryDataMap.has(categoryName)) {
    //                         categoryDataMap = new CategoryData();
    //                         categoryDataMap.name = categoryName;
    //                         categoryDataMap.elementDataMap = new Map()
    //                         levelData.categoryDataMap.set(categoryName, categoryDataMap)
    //                     }
    //                     else {
    //                         categoryDataMap = levelData.categoryDataMap.get(categoryName);
    //                     }
    //                     categoryDataMap.elementDataMap.set(id, ele)
    //                 }
    //             }
    //         }
    //     }
    //     return this.levelDataMap
    // }
    //
    //
    // public showSpaceTree(): Tree {
    //     this.getSpaceDatas();
    //     let levelDatas = Array.from(this.levelDataMap.values())
    //     if (levelDatas.length == 0) return null;
    //     let showLevelDatas: Tree[] = [];
    //     let checkIds = []
    //     //let start = 0;
    //     checkIds.push(0);
    //     levelDatas.sort(function (a, b) { return a.elevation - b.elevation })
    //     let spaceData: Tree = {
    //         id: 0,
    //         label: this.name,
    //         children: showLevelDatas
    //     }
    //     for (const levelData of levelDatas) {
    //         let showCategoryDatas: Tree[] = [];
    //         checkIds.push(ElementData.id);
    //         let showLevelData: Tree = {
    //             id: ElementData.id++,
    //             label: levelData.name,
    //             children: showCategoryDatas
    //         }
    //         for (const categoryName of levelData.categoryDataMap.keys()) {
    //
    //             let categoryData = levelData.categoryDataMap.get(categoryName);
    //             let showElementDatas: Tree[] = [];
    //             checkIds.push(ElementData.id);
    //             let showCategoryData: Tree = {
    //                 id: ElementData.id++,
    //                 label: categoryName,
    //                 children: showElementDatas
    //             }
    //
    //             for (const elementData of categoryData.elementDataMap.values()) {
    //                 checkIds.push(elementData.id);
    //                 let showElementDataData: Tree = {
    //                     id: elementData.id,
    //                     label: elementData.name
    //                 }
    //                 showElementDatas.push(showElementDataData)
    //             }
    //             showCategoryDatas.push(showCategoryData)
    //         }
    //         showLevelDatas.push(showLevelData)
    //     }
    //     let datas = [...ProjectViewComponent.ModelData.value]
    //     if (datas == null || datas.length == 0) {
    //         datas = []
    //     }
    //     for (let index = 0; index < datas.length; index++) {
    //         const data = datas[index];
    //         if(data.label==this.name)
    //         {
    //             datas.splice(index,1)
    //             break;
    //         }
    //     }
    //     datas.push(spaceData)
    //     ProjectViewComponent.ModelData.value = datas
    //     ProjectViewComponent.SpaceTreeCheckIDs.value = checkIds
    //     ProjectViewComponent.SpaceTreeExpandedIDs.value = checkIds
    // }








    public saveModelData(): Array<ElememtSaveData> {
        let datas: Array<ElememtSaveData> = []
        for (const key of this.elememtCachelDataMap.keys()) {
            let element = this.allElementData.get(key)
            if(!element) continue;
            let elememtCachelData = this.elememtCachelDataMap.get(key)
            let data = new ElememtSaveData()
            data.uuid = element.uuid
            data.url = element.url
            if (elememtCachelData.materialCacheDataMap) {
                let materialDatas: Array<MaterialSaveData> = []
                for (const iterator of elememtCachelData.materialCacheDataMap.values()) {
                    let materialData = new MaterialSaveData();
                    materialData.baseColor="#"+iterator.material.color.getHexString()
                    materialData.materialId = iterator.materialId;
                    if (iterator.material.transparent) {
                        materialData.alpha = iterator.material.opacity;
                    }
                    else {
                        materialData.alpha = 1;
                    }
                    materialData.materialName = iterator.material.name;
                    materialData.roughness = iterator.material.roughness;
                    materialData.metalness = iterator.material.metalness;
                    materialData.aoMapIntensity = iterator.material.aoMapIntensity;
                    materialData.normalScale = iterator.material.normalScale.x
                    if (iterator.material.map) {
                        let meshMaterial = iterator.material
                        materialData.uScale = meshMaterial.map.repeat.x
                        materialData.vScale = meshMaterial.map.repeat.y
                        materialData.rotate = meshMaterial.map.rotation
                        materialData.xOffset = meshMaterial.map.offset.x
                        materialData.yOffset = meshMaterial.map.offset.y
                    }
                    materialDatas.push(materialData)

                }
                data.materialDatas = materialDatas
            }


            if (element) {
                if (element.position.x != 0 || element.position.y != 0 || element.position.z != 0 ||
                    element.quaternion.x != 0 || element.quaternion.y != 0 || element.quaternion.z != 0 || element.quaternion.w != 1 ||
                    element.scale.x != 1 || element.scale.y != 1 || element.scale.z != 1) {
                    let materialData = new TransformSaveData();
                    materialData.locationX = element.position.x;
                    materialData.locationY = element.position.y;
                    materialData.locationZ = element.position.z;

                    materialData.quaternionX = element.quaternion.x;
                    materialData.quaternionY = element.quaternion.y;
                    materialData.quaternionZ = element.quaternion.z;
                    materialData.quaternionW = element.quaternion.w;


                    materialData.scaleX = element.scale.x;
                    materialData.scaleY = element.scale.y;
                    materialData.scaleZ = element.scale.z;
                    data.transformData = materialData
                }
            }

            datas.push(data)
        }
        return datas
    }





    public async openElememtSaveDatas(datas: Array<ElememtSaveData>) {
        await MateriaUtils.getPBRDataByMaterialId(null)
        for (const elememtSaveData of datas) {

            if (elememtSaveData.uuid && this.allUUIDData.has(elememtSaveData.uuid)) {
                let ele = this.allUUIDData.get(elememtSaveData.uuid)
                SaveFileLoaders.openElementMaterial(elememtSaveData.materialDatas, ele)
                SaveFileLoaders.openElementTransform(elememtSaveData.transformData, ele)
            }
        }
    }


    public gisData: GisData

    public setGisData(gisData:GisData) {
        let box=this.boundingBox.clone()
        this.rootObject.matrix = new Matrix4();
        //旋转矩阵
        let axis: Vector3
        if(this.tile)
        {
            axis = new Vector3(0, 0,1)
        }
        else
        {
            axis = new Vector3(0, 1, 0)
        }
        let rotationMatrix4= new Matrix4();
        rotationMatrix4.makeRotationAxis(axis.normalize(), (gisData.rotation) * Math.PI / 180); //通过 makeRotationAxis() 创建一个绕指定轴旋转的矩阵，旋转角度是将 gisData.rotation 从度数转换为弧度（乘以 Math.PI / 180）。
        this.rootObject.matrix.multiply(rotationMatrix4)  // 更新对象的变换矩阵，使其进行旋转操作
        //经纬度
        let coords = UnitsUtils.datumsToSpherical(gisData.latitude ,gisData.longitude) // 将 gisData中的纬度和经度转换为球面坐标。返回的 coords 包含转换后的 x 和 y 坐标，用于表示物体在 3D 空间中的位置
        let yAix:Matrix4
        if(this.tile)
        {
            yAix = new Matrix4(1,0,0,coords.x,
                0,0,1,gisData.height,
                0,-1,0,-coords.y,
                0,0,0,1)
        }
        else
        {
            yAix = new Matrix4(1,0,0,coords.x,
                0,1,0,gisData.height,
                0,0,1,-coords.y,
                0,0,0,1)
        }
        this.rootObject.matrix .premultiply(yAix)
        this.rootObject.matrixAutoUpdate = false
        box.applyMatrix4(this.rootObject.matrix)
        App.scene.setCameraByBoxAndRotateTo(box)
    }

        public get explosionDirty(): boolean {
        return this._explosionDirty
    }

    public get explosionValue(): number {
        return this._explosionLastValue
    }

    private ensureExplosionParams() {
        if (this._explosionParamsCached) return;

        if (!this._explosionOriginalsCached) {
            this.allElementData.forEach(element => {
                if (element && element.boundingBox) {
                    this._originalElementCenters.set(element.id, element.boundingBox.getCenter(new Vector3()));
                    this._originalElementSizes.set(element.id, element.boundingBox.getSize(new Vector3()));
                }
            });
            this._explosionOriginalsCached = true;
        }

        const box = this.boundingBox;
        const center = box.getCenter(this._tempVec3_1);
        const size = box.getSize(this._tempVec3_2);
        const maxDistance = Math.max(size.x, size.y, size.z);
        const safeMaxDistance = maxDistance > 0 ? maxDistance : 1;
        const minDistance = safeMaxDistance * 0.05;

        this.allElementData.forEach(element => {
            const eleCenter = this._originalElementCenters.get(element.id);
            const eleSize = this._originalElementSizes.get(element.id);
            if (!element || !eleCenter || !eleSize) return;

            const dir = this._tempVec3_3.copy(eleCenter).sub(center);
            const currentDistance = dir.length();
            if (currentDistance > 1e-6) {
                dir.normalize();
            } else {
                dir.set(0, 0, 0);
            }

            const eleSizeMax = Math.max(eleSize.x, eleSize.y, eleSize.z);
            const sizeFactor = 1 + (eleSizeMax / safeMaxDistance);
            const baseDistance = Math.max(currentDistance, minDistance);
            const base = baseDistance * sizeFactor * this._explosionScaleMultiplier;

            this._explosionDirById.set(element.id, dir.clone());
            this._explosionBaseById.set(element.id, base);
        });

        this._explosionParamsCached = true;
    }

    private collectExplosionMaterials(material: Material | Material[]) {
        if (!material) return;
        if (Array.isArray(material)) {
            for (const m of material) {
                if (m) this._explosionMaterials.add(m);
            }
            return;
        }
        this._explosionMaterials.add(material);
    }

    private ensureExplosionMaterial(mesh: Mesh) {
        if (!mesh) return;
        if (!mesh.userData) mesh.userData = {};
        if (!mesh.userData.explosionMaterialApplied) {
            const mat = mesh.material as Material | Material[];
            if (Array.isArray(mat)) {
                mesh.material = mat.map(m => m ? m.clone() : m);
            } else if (mat) {
                mesh.material = mat.clone();
            }
            mesh.userData.explosionMaterialApplied = true;
        }
        this.collectExplosionMaterials(mesh.material as Material | Material[]);
    }

    public prepareExplosionGpu() {
        if (this._explosionGpuPrepared) return;

        this.ensureExplosionParams();

        this.allElementData.forEach(element => {
            const dir = this._explosionDirById.get(element.id);
            const base = this._explosionBaseById.get(element.id);
            if (!dir || base == null) return;

            if (!element.meshDatas) return;
            for (const meshData of element.meshDatas) {
                if (meshData instanceof BatchData) {
                    const mesh = meshData.mesh as Mesh;
                    const geometry = mesh.geometry as BufferGeometry;
                    const position = geometry.getAttribute("position") as BufferAttribute;
                    if (!position) continue;

                    const count = position.count;
                    let dirAttr = geometry.getAttribute("explosionDir") as BufferAttribute;
                    if (!dirAttr || dirAttr.count !== count) {
                        dirAttr = new BufferAttribute(new Float32Array(count * 3), 3);
                        geometry.setAttribute("explosionDir", dirAttr);
                    }
                    let baseAttr = geometry.getAttribute("explosionBase") as BufferAttribute;
                    if (!baseAttr || baseAttr.count !== count) {
                        baseAttr = new BufferAttribute(new Float32Array(count), 1);
                        geometry.setAttribute("explosionBase", baseAttr);
                    }

                    const dirArray = dirAttr.array as Float32Array;
                    const baseArray = baseAttr.array as Float32Array;
                    for (const index of meshData.indexs) {
                        const i3 = index * 3;
                        dirArray[i3] = dir.x;
                        dirArray[i3 + 1] = dir.y;
                        dirArray[i3 + 2] = dir.z;
                        baseArray[index] = base;
                    }
                    dirAttr.needsUpdate = true;
                    baseAttr.needsUpdate = true;

                    this.ensureExplosionMaterial(mesh);
                } else if (meshData instanceof InstanceData) {
                    const mesh = meshData.mesh;
                    const geometry = mesh.geometry as BufferGeometry;
                    const count = mesh.count;

                    let dirAttr = geometry.getAttribute("explosionDir") as InstancedBufferAttribute;
                    if (!dirAttr || dirAttr.count !== count) {
                        dirAttr = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
                        geometry.setAttribute("explosionDir", dirAttr);
                    }
                    let baseAttr = geometry.getAttribute("explosionBase") as InstancedBufferAttribute;
                    if (!baseAttr || baseAttr.count !== count) {
                        baseAttr = new InstancedBufferAttribute(new Float32Array(count), 1);
                        geometry.setAttribute("explosionBase", baseAttr);
                    }

                    const idx = meshData.index;
                    dirAttr.setXYZ(idx, dir.x, dir.y, dir.z);
                    baseAttr.setX(idx, base);
                    dirAttr.needsUpdate = true;
                    baseAttr.needsUpdate = true;

                    this.ensureExplosionMaterial(mesh as unknown as Mesh);
                }
            }
        });

        for (const material of this._explosionMaterials) {
            ShaderUtils.explosionShader(material);
        }

        // 给拾取/深度材质也应用爆炸着色器，使GPU拾取时位置正确，无需CPU同步
        const pickMat = MaterialData.pickMaterial;
        const depthMat = MaterialData.depthMaterial;
        ShaderUtils.explosionShader(pickMat);
        ShaderUtils.explosionShader(depthMat);
        this._explosionMaterials.add(pickMat);
        this._explosionMaterials.add(depthMat);

        this._explosionGpuPrepared = true;
    }

    private computeExplosionFactor(value: number): number {
        const normalizedValue = Math.max(0, Math.min(100, value));
        return Math.pow(normalizedValue / 100, 1.5);
    }

    private updateExplosionUniform(factor: number) {
        for (const material of this._explosionMaterials) {
            if (!material) continue;
            if (!material.userData) material.userData = {};
            material.userData.explosionFactor = factor;
            const uniforms = material.userData.explosionUniforms;
            if (uniforms && uniforms.explosionFactor) {
                uniforms.explosionFactor.value = factor;
            }
        }
    }

    public setExplosionFactorGPU(value: number) {
        this._explosionLastValue = value;
        this.ensureExplosionParams();
        this.prepareExplosionGpu();

        const factor = this.computeExplosionFactor(value);

        // 滑条归零且有未同步的CPU状态时，直接完整重置
        if (factor === 0 && this._explosionCpuFactor !== 0) {
            this.syncExplosionCPU(0);
            return;
        }

        // GPU uniform = 总目标 factor - CPU 已应用的 factor（增量）
        this.updateExplosionUniform(factor - this._explosionCpuFactor);
        this._explosionDirty = true;

        App.scene.enableRender();
    }

    public syncExplosionCPU(value: number) {
        this._explosionLastValue = value;
        this.ensureExplosionParams();
        this.prepareExplosionGpu();

        const factor = this.computeExplosionFactor(value);
        this.updateExplosionUniform(factor);

        if (factor === 0) {
            this.allElementData.forEach(element => {
                if (element) element.matrix = this._identityMatrix;
            });
            this.updateExplosionUniform(0);
            this._explosionCpuFactor = 0;
            this._explosionDirty = false;
            App.scene.enableRender();
            return;
        }

        const tempTranslationMatrix = this._tempMatrix4_1;
        const tempOffset = this._tempVec3_1;

        this.allElementData.forEach(element => {
            const dir = this._explosionDirById.get(element.id);
            const base = this._explosionBaseById.get(element.id);
            if (!element || !dir || base == null) return;

            const distance = base * factor;
            tempOffset.copy(dir).multiplyScalar(distance);
            tempTranslationMatrix.makeTranslation(tempOffset.x, tempOffset.y, tempOffset.z);
            element.matrix = tempTranslationMatrix;
        });

        // CPU已接管位移，关闭GPU uniform避免双重叠加
        this.updateExplosionUniform(0);
        this._explosionCpuFactor = factor;
        this._explosionDirty = false;
        App.scene.enableRender();
    }

    public warmExplosionGpu() {
        this.ensureExplosionParams();
        this.prepareExplosionGpu();
        const factor = this.computeExplosionFactor(this._explosionLastValue);
        this.updateExplosionUniform(factor);
    }

    public setExplosion(value: number) {
        this.syncExplosionCPU(value);
    }
}

