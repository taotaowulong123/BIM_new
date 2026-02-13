import { App } from "@/App";
import { ProjectViewComponent, Tree } from "@/components/ProjectViewComponent";
import { TilesRenderer } from "@/loaders/3d-tiles-renderer/three/TilesRenderer";
import { SaveFileLoaders } from "@/loaders/SaveFileLoaders";
import { MateriaUtils, PBRData } from "@/utils/MateriaUtils";
import { ModelUtils } from "@/utils/ModelUtils";
import { Box3, Matrix4, MeshStandardMaterial, Object3D, Quaternion, Vector3, Group } from "three";
import { ElememtSaveData, ElementCachelData, MaterialSaveData, TransformSaveData } from "./ElememtSaveData";
import { ElementData } from "./ElementData";
// import { MaterialOpenData, MaterialSaveData } from "./MaterialSaveData";
import { CategoryData, LevelData } from "./SpaceTreeData";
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


    public levelDataMap: Map<string, LevelData>;

    // private _matrix: Matrix4;
    // private _invertMatrix: Matrix4;
    // private _scaleMatrix: Matrix4;
    //修改过的元素缓存数据
    public elememtCachelDataMap: Map<number, ElementCachelData> = new Map<number, ElementCachelData>();

    // 爆炸相关
    private _originalElementCenters: Map<number, Vector3> = new Map();
    private _originalElementSizes: Map<number, Vector3> = new Map();
    private _explosionOriginalsCached: boolean = false;
    private _identityMatrix: Matrix4 = new Matrix4();
// *** 核心性能优化 ①：预先创建好用于计算的“工具”对象 ***
    private _tempVec3_1: Vector3 = new Vector3();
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

    // Chinese-to-English translation map for common BIM element names
    private static readonly nameTranslations: Record<string, string> = {
        '表面': 'Surface',
        '建筑地坪': 'Building Floor',
        '道路': 'Road',
        '主要道路': 'Main Road',
        '一期范围': 'Phase 1 Boundary',
        '附属场地': 'Ancillary Site',
        '乒乓球台': 'Ping Pong Table',
        '绿化': 'Landscaping',
        '篮球场': 'Basketball Court',
        '地形': 'Terrain',
        '墙': 'Wall',
        '楼板': 'Floor Slab',
        '柱': 'Column',
        '梁': 'Beam',
        '门': 'Door',
        '窗': 'Window',
        '屋顶': 'Roof',
        '楼梯': 'Stairs',
        '栏杆': 'Railing',
        '幕墙': 'Curtain Wall',
        '结构基础': 'Foundation',
        '天花板': 'Ceiling',
        '家具': 'Furniture',
        '场地': 'Site',
        '管道': 'Pipe',
        '风管': 'Duct',
        '电缆桥架': 'Cable Tray',
        '常规模型': 'Generic Model',
        '体量': 'Mass',
        '停车场': 'Parking Lot',
        '围墙': 'Boundary Wall',
        '大门': 'Gate',
        '草地': 'Grass',
        '树': 'Tree',
        '灯': 'Light',
        '电梯': 'Elevator',
        '坡道': 'Ramp',
        '地面': 'Ground',
        '植物': 'Plant',
        '水体': 'Water Body',
        '桥': 'Bridge',
        '隧道': 'Tunnel',
        '模型列表': 'Model List',
        '瓷砖': 'Ceramic Tile',
        '矩形': 'Rectangle',
        '棕榈树': 'Palm Tree',
        '黄山栾树': 'Goldenrain Tree',
        '常规': 'General',
        '花岗岩': 'Granite',
        '混凝土': 'Concrete',
        '钢筋': 'Rebar',
        '砖': 'Brick',
        '石材': 'Stone',
        '玻璃': 'Glass',
        '金属': 'Metal',
        '木材': 'Wood',
        '沥青': 'Asphalt',
        '铝': 'Aluminum',
        '不锈钢': 'Stainless Steel',
        '铁': 'Iron',
        '铜': 'Copper',
        '大理石': 'Marble',
        '水泥': 'Cement',
        '防水层': 'Waterproof Layer',
        '保温层': 'Insulation Layer',
        '涂料': 'Paint',
        '石膏': 'Plaster',
        '圆形': 'Circle',
        '椭圆': 'Oval',
        '三角形': 'Triangle',
        '正方形': 'Square',
        '香樟树': 'Camphor Tree',
        '银杏树': 'Ginkgo Tree',
        '松树': 'Pine Tree',
        '柳树': 'Willow Tree',
        '榕树': 'Banyan Tree',
        '灌木': 'Shrub',
        '花坛': 'Flower Bed',
        '景观灯': 'Landscape Light',
        '路灯': 'Street Light',
        '消防栓': 'Fire Hydrant',
        '垃圾桶': 'Trash Bin',
        '长椅': 'Bench',
        '雕塑': 'Sculpture',
        '喷泉': 'Fountain',
    };

    private static translateName(name: string): string {
        if (!name) return name;
        // Exact match
        if (ModelData.nameTranslations[name]) return ModelData.nameTranslations[name];
        // Partial match with suffix (e.g., "乒乓球台02" → "Ping Pong Table 02")
        for (const [cn, en] of Object.entries(ModelData.nameTranslations)) {
            if (name.startsWith(cn)) {
                const suffix = name.slice(cn.length);
                return suffix ? `${en} ${suffix}` : en;
            }
        }
        return name;
    }

    public showSpaceTree(): Tree {
        this.getSpaceDatas();

        const showLevelDatas: Tree[] = [];

        for (const [item, categoryData] of this.levelDataMap.entries()) {
            const showCategoryData: Tree = {
                id: ElementData.id++, // 使用全局计数器
                label: ModelData.translateName(item), // 假设 item 是你想要的 label
                children: [],
            };

            // 直接填充子元素
            for (const [elementId, element] of categoryData.elementDataMap.entries()) {
                showCategoryData.children.push({
                    id: elementId,
                    label: ModelData.translateName(element.name),
                    checked: true
                });
            }

            showLevelDatas.push(showCategoryData);
        }

        // 创建最终的树结构
        const spaceData: Tree = {
            id: 0,
            label: ModelData.translateName(this.name), // 假设 this.name 是根节点的标签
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

    public setExplosion(value: number) {
        const explosionScaleMultiplier = 2.5;

        // 步骤 1: 首次运行时，一次性计算并缓存所有元素的静态原始数据。
        if (!this._explosionOriginalsCached) {
            this.allElementData.forEach(element => {
                if (element) {
                    this._originalElementCenters.set(element.id, element.boundingBox.getCenter(new Vector3()));
                    this._originalElementSizes.set(element.id, element.boundingBox.getSize(new Vector3()));
                }
            });
            this._explosionOriginalsCached = true;
        }

        // 步骤 2: 获取模型中心、尺寸，并标准化滑块值。
        const box = this.boundingBox;
        const center = box.getCenter(new Vector3());
        const normalizedValue = Math.max(0, Math.min(100, value));

        if (normalizedValue === 0) {
            this.allElementData.forEach(element => {
                if (element) element.matrix = this._identityMatrix;
            });
            App.scene.enableRender();
            return;
        }

        const size = box.getSize(new Vector3());
        const maxDistance = Math.max(size.x, size.y, size.z);
        const minDistance = maxDistance * 0.05;

        // *** 核心性能优化 ②：在循环外获取“工具”对象的引用 ***
        const tempDirection = this._tempVec3_1;
        const tempTranslationMatrix = this._tempMatrix4_1;

        // 步骤 3: 遍历所有元素，应用高性能的计算逻辑。
        this.allElementData.forEach(element => {
            const eleCenter = this._originalElementCenters.get(element.id);
            const eleSize = this._originalElementSizes.get(element.id);

            if (!element || !eleCenter || !eleSize) return;

            // *** 核心性能优化 ③：所有计算都复用预先创建的对象，不再 new ***
            // 使用 tempDirection 来计算方向，而不是 clone() 一个新向量
            tempDirection.copy(eleCenter).sub(center);
            const currentDistance = tempDirection.length();
            tempDirection.normalize();

            const eleSizeMax = Math.max(eleSize.x, eleSize.y, eleSize.z);
            const exponentialFactor = Math.pow(normalizedValue / 100, 1.5);
            const sizeFactor = 1 + (eleSizeMax / maxDistance);
            const baseDistance = Math.max(currentDistance, minDistance);
            const distance = baseDistance * exponentialFactor * sizeFactor * explosionScaleMultiplier;

            // 使用 tempDirection 来计算位移，而不是创建一个新向量
            const offset = tempDirection.multiplyScalar(distance);

            // 使用 tempTranslationMatrix 来创建矩阵，而不是 new 一个新矩阵
            tempTranslationMatrix.makeTranslation(offset.x, offset.y, offset.z);
            element.matrix = tempTranslationMatrix;
        });

        App.scene.enableRender();
    }
}
