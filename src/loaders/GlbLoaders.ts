import { GLTFLoader } from "../three/GLTFLoader.js"
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { mergeAttributes } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as THREE from "three";
import { ThreeScene } from "@/sence/ThreeScene";
import { Box3, BufferAttribute, BufferGeometry, Color, InstancedMesh, Material, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderLib, ShaderMaterial, ShaderMaterialParameters, UniformsUtils } from "three";
import { ref } from "vue";
import { ElementData } from "@/data/ElementData";
import { InstanceData } from "@/data/InstanceData";
import { BatchData } from "@/data/BatchData";
import { MaterialData } from "@/data/MaterialData";
import { ModelData } from "@/data/ModelData";
import { View3DComponent } from "@/components/View3DComponent";
import { BatchMeshData } from "@/data/BatchMeshData";
import { UnitsUtils } from "geo-three";

export class GlbLoaders {
    public static gltfLoader(world: ThreeScene, gltfUrl: string) {
        if (world.mapModels.has(gltfUrl)) return;
        world.clearModel();

        let loader = new GLTFLoader();
        let dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath('./lib/draco/');
        loader.setDRACOLoader(dracoLoader);
        View3DComponent.showLoading.value=true;
        View3DComponent.loadingProgress.value=0;
        View3DComponent.loadingText.value='模型下载中';

        loader.load(gltfUrl,  (glTF)=> {
            if(gltfUrl == '/BridgeLOD8.glb') {
                glTF.scene.scale.set(80,80,80);
            }
            let box=new THREE.Box3().setFromObject(glTF.scene)
            let modelData=new ModelData()
            world.mapModels.set(gltfUrl,modelData)
            modelData.name="test"
            modelData.rootObject=new THREE.Object3D();
            world.obj.add(modelData.rootObject)

            // 让UI刷新后再执行耗时的合批处理
            View3DComponent.loadingText.value='模型解析中';
            View3DComponent.loadingProgress.value=70;
            setTimeout(() => {
                GlbLoaders.batchAndInstance(glTF.scene, modelData)

                View3DComponent.loadingText.value='构建构件树';
                View3DComponent.loadingProgress.value=90;
                setTimeout(() => {
                    modelData.showSpaceTree();
                    box.applyMatrix4( modelData.rootObject.matrix)
                    world.setCameraByBox(box);
                    View3DComponent.showLoading.value=false;
                    dracoLoader.dispose();
                    URL.revokeObjectURL(gltfUrl);
                }, 0);
            }, 0);
        }, function (xhr) {
            if (xhr.total > 0) {
                View3DComponent.loadingProgress.value = Math.round(xhr.loaded / xhr.total * 70);
            } else if (xhr.loaded > 0) {
                // 本地文件(file://协议)无total，显示已加载大小
                const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
                View3DComponent.loadingText.value = `模型下载中 (${mb}MB)`;
            }
        },undefined,  (e)=> {
            window.alert(e);
            dracoLoader.dispose();
        });
    }

    /**
     * 处理加载的3D场景（GLB/IFC等），创建ModelData、合批实例化、构件树
     */
    public static processScene(world: ThreeScene, key: string, scene: THREE.Object3D) {
        if (world.mapModels.has(key)) return;
        world.clearModel();

        // 预处理：将多材质Mesh拆分为单材质Mesh（IFC模型需要，GLB会跳过）
        scene = GlbLoaders.splitMultiMaterialMeshes(scene);

        let box = new THREE.Box3().setFromObject(scene);
        let modelData = new ModelData();
        world.mapModels.set(key, modelData);
        modelData.name = "test";
        modelData.rootObject = new THREE.Object3D();
        world.obj.add(modelData.rootObject);

        GlbLoaders.batchAndInstance(scene, modelData);
        modelData.showSpaceTree();

        box.applyMatrix4(modelData.rootObject.matrix);
        world.setCameraByBox(box);
    }

    /**
     * 将多材质Mesh拆分为单材质Mesh，按IFC expressID区分构件
     * 构建 root → elementGroup → mesh 层级，使 batchAndInstance 的 getRoot 能正确识别每个构件
     */
    private static splitMultiMaterialMeshes(scene: THREE.Object3D): THREE.Object3D {
        const toSplit: { mesh: THREE.Mesh, parent: THREE.Object3D }[] = [];

        scene.traverse((child) => {
            if (child instanceof THREE.Mesh && Array.isArray(child.material)) {
                toSplit.push({ mesh: child, parent: child.parent || scene });
            }
        });

        if (toSplit.length === 0) return scene;

        // 只有存在多材质Mesh（IFC特征）时才需要确保世界矩阵已计算
        // GLB模型不会走到这里，避免无用的全场景矩阵重算
        scene.updateMatrixWorld(true);

        for (const { mesh, parent } of toSplit) {
            const geometry = mesh.geometry;
            const materials = mesh.material as Material[];
            const groups = geometry.groups;
            if (!groups || groups.length === 0) continue;

            const origIndex = geometry.index;
            if (!origIndex) continue;

            // 创建 root 节点，使 getRoot 能找到 "root" 父节点
            const root = new THREE.Group();
            root.name = 'root';
            root.matrix.copy(mesh.matrix);
            root.matrixWorld.copy(mesh.matrixWorld);
            root.matrixAutoUpdate = false;

            const expressIDAttr = geometry.getAttribute('expressID');

            if (expressIDAttr) {
                // 直接访问底层 TypedArray，避免 .getX() 的额外开销
                const indexArray = origIndex.array;
                const expressIDArray = expressIDAttr.array;

                // 单次遍历：直接按 expressID → matIdx 分组，省去字符串 key 和二次归类
                const elementGroups = new Map<number, Map<number, number[]>>();

                for (const group of groups) {
                    const matIdx = group.materialIndex || 0;
                    const end = group.start + group.count;
                    for (let i = group.start; i < end; i += 3) {
                        const expressID = expressIDArray[indexArray[i]] as number;

                        let matMap = elementGroups.get(expressID);
                        if (!matMap) {
                            matMap = new Map();
                            elementGroups.set(expressID, matMap);
                        }

                        let faceIndices = matMap.get(matIdx);
                        if (!faceIndices) {
                            faceIndices = [];
                            matMap.set(matIdx, faceIndices);
                        }

                        faceIndices.push(i, i + 1, i + 2);
                    }
                }

                // 为每个 expressID 创建一个 Group，下面挂单材质 Mesh
                for (const [expressID, matMap] of elementGroups) {
                    const elemGroup = new THREE.Group();
                    elemGroup.name = `ifc-${expressID}`;
                    elemGroup.userData = { name: `IFC-${expressID}` };

                    for (const [matIdx, faceIndices] of matMap) {
                        const mat = materials[matIdx];
                        if (!mat) continue;

                        const subGeom = GlbLoaders.extractSubGeometry(geometry, indexArray, faceIndices);
                        const subMesh = new THREE.Mesh(subGeom, mat);
                        subMesh.matrixWorld.copy(mesh.matrixWorld);
                        elemGroup.add(subMesh);
                    }

                    root.add(elemGroup);
                }
            } else {
                // 无 expressID，仅按材质分组
                const indexArray = origIndex.array;
                for (const group of groups) {
                    const mat = materials[group.materialIndex || 0];
                    if (!mat) continue;

                    const count = group.count;
                    const faceIndices = new Array(count);
                    for (let i = 0; i < count; i++) {
                        faceIndices[i] = group.start + i;
                    }

                    const subGeom = GlbLoaders.extractSubGeometry(geometry, indexArray, faceIndices);
                    const subMesh = new THREE.Mesh(subGeom, mat);
                    subMesh.matrixWorld.copy(mesh.matrixWorld);
                    subMesh.name = mesh.name;
                    subMesh.userData = mesh.userData;
                    root.add(subMesh);
                }
            }

            // 用 root 替换原来的 mesh
            if (parent === mesh) {
                return root;
            }
            parent.remove(mesh);
            parent.add(root);
        }

        return scene;
    }

    /**
     * 从源几何体中按索引列表提取子几何体（只保留用到的顶点）
     * 使用直接数组访问和内联拷贝优化性能
     */
    private static extractSubGeometry(
        srcGeometry: BufferGeometry,
        indexArray: ArrayLike<number>,
        indexPositions: number[]
    ): BufferGeometry {
        const vertexMap = new Map<number, number>();
        let newVertexIndex = 0;
        const len = indexPositions.length;
        const subIndices = new Uint32Array(len);

        for (let k = 0; k < len; k++) {
            const origVert = indexArray[indexPositions[k]];
            let mapped = vertexMap.get(origVert);
            if (mapped === undefined) {
                mapped = newVertexIndex++;
                vertexMap.set(origVert, mapped);
            }
            subIndices[k] = mapped;
        }

        const subGeom = new BufferGeometry();
        const vertCount = newVertexIndex;

        for (const attrName in srcGeometry.attributes) {
            if (attrName === 'expressID') continue; // 跳过 IFC 专属属性
            const srcAttr = srcGeometry.attributes[attrName];
            const itemSize = srcAttr.itemSize;
            const srcArray = srcAttr.array;
            const TypedArrayCtor = srcArray.constructor as any;
            const newArray = new TypedArrayCtor(vertCount * itemSize);

            for (const [origIdx, newIdx] of vertexMap) {
                const srcOff = origIdx * itemSize;
                const dstOff = newIdx * itemSize;
                // 按常见 itemSize 内联拷贝，避免内层循环开销
                if (itemSize === 3) {
                    newArray[dstOff]     = srcArray[srcOff];
                    newArray[dstOff + 1] = srcArray[srcOff + 1];
                    newArray[dstOff + 2] = srcArray[srcOff + 2];
                } else if (itemSize === 2) {
                    newArray[dstOff]     = srcArray[srcOff];
                    newArray[dstOff + 1] = srcArray[srcOff + 1];
                } else if (itemSize === 4) {
                    newArray[dstOff]     = srcArray[srcOff];
                    newArray[dstOff + 1] = srcArray[srcOff + 1];
                    newArray[dstOff + 2] = srcArray[srcOff + 2];
                    newArray[dstOff + 3] = srcArray[srcOff + 3];
                } else {
                    for (let c = 0; c < itemSize; c++) {
                        newArray[dstOff + c] = srcArray[srcOff + c];
                    }
                }
            }
            subGeom.setAttribute(attrName, new BufferAttribute(newArray, itemSize, srcAttr.normalized));
        }
        subGeom.setIndex(new THREE.BufferAttribute(subIndices, 1));

        return subGeom;
    }

    private static batchAndInstance(scene: THREE.Object3D,  modelData: ModelData) {
        //合批
        let model = scene;

        let structMap = new Map();
        //创建材质数组和几何体数组D
        let idMap :Map<number,number>= new Map();  //idMap 被声明为一个 Map 对象，其键和值的类型都被指定为 number
        // let count1 = 0;
        model.traverse(function (child) {
            if (child instanceof THREE.Mesh && child.geometry.getAttribute("position")!=null) {
                // count1++;
                let curNode = child;
                let result = false;
                let getRoot = (object) => {
                    if (result) return
                    if (object && object.parent) {
                        if (object.parent.name == "root") {
                            curNode = object;
                            result = true;
                            return;
                        }
                        else {
                            getRoot(object.parent)
                        }
                    }
                }
                getRoot(curNode)   // 这段代码的目的是在 3D 场景的层级结构中向上遍历，找到一个名称为 "root" 的父节点，并将其直接子节点设置为 curNode。
                // // 这是一个常见的递归搜索模式，用于查找符合特定条件的节点。在找到目标节点后，result 被设置为 true，防止进一步的递归调用，从而优化了搜索过程。
                // while (curNode.parent && curNode.parent.name !== "root") {
                //     curNode = curNode.parent;
                // }
                // console.log(curNode)
                let bufferGeometry = (child.geometry as BufferGeometry);
                let positionCount = child.geometry.getAttribute("position").count;
                let colors = new Uint8Array(positionCount * 3);
                let elementIDs = new Int32Array(positionCount);
                let id=curNode.id
                if (!idMap.has(id)) {
                    let elementData = new ElementData(modelData);
                    const box3 = new Box3().expandByObject(curNode);
                    elementData.boundingBox = box3;
                    elementData.name = curNode.userData.name;
                    elementData.useData = curNode.userData;
                    // console.log(elementData)
                    if(elementData.useData["UniqueId"])
                    {
                        elementData.uuid=elementData.useData["UniqueId"]
                        modelData.allUUIDData.set( elementData.uuid, elementData);
                    }

                    modelData.allElementData.set(elementData.id, elementData);
                    idMap.set(curNode.id,elementData.id)
                    id=elementData.id
                }
                else
                {
                    id= idMap.get(curNode.id);
                }
                for (let index = 0; index < positionCount; index++) {
                    colors.set([1, 1, 1], index * 3);
                    elementIDs[index] = id;
                }
                bufferGeometry.setAttribute('color', new THREE.Uint8BufferAttribute(colors, 3));
                bufferGeometry.setAttribute('elementID', new THREE.Int32BufferAttribute(elementIDs, 1));
                bufferGeometry['elementID']= id
                child['elementID'] = id;
                if (structMap.has(child.material.name)) {
                    let sameMesh = structMap.get(child.material.name);
                    sameMesh[sameMesh.length] = child;
                    structMap.set(child.material.name, sameMesh);
                }
                else {
                    let sameMesh = [];
                    sameMesh[sameMesh.length] = child;
                    structMap.set(child.material.name, sameMesh);
                }
            }
        });
        // console.log(count1)
        // console.log(structMap.values())
        //遍历structMap里的values属性
        for (let item of structMap.values()) {
            // console.log(item)
            let instanceMap: Map<string, THREE.Mesh[]> = new Map();
            for (const element of item) {
                if (instanceMap.has(element.geometry.uuid)) {
                    let sameMesh = instanceMap.get(element.geometry.uuid);
                    sameMesh[sameMesh.length] = element;
                    instanceMap.set(element.geometry.uuid, sameMesh);
                }
                else {
                    let sameMesh = [];
                    sameMesh[sameMesh.length] = element;
                    instanceMap.set(element.geometry.uuid, sameMesh);
                }
            }
            // console.log(instanceMap)
            let geometries :BufferGeometry[]= []; // 将要合并的多个geometry放入到该数组
            let material :Material
            for (const meshs of instanceMap.values()) {
                let meshCount = meshs.length;
                if (meshCount > 1) {
                    let instancedMeshGeometry = meshs[0].geometry.clone();
                    instancedMeshGeometry.deleteAttribute('elementID');
                    // instancedMeshGeometry.deleteAttribute('color');
                    let instancedMesh = new THREE.InstancedMesh(instancedMeshGeometry, meshs[0].material, meshCount);
                    instancedMesh["orignMaterial"]=meshs[0].material;
                    instancedMesh["pickMaterial"]=MaterialData.pickMaterial
                    //let pickColors = new THREE.InstancedBufferAttribute(new Float32Array(meshCount*3 ), 3);
                    let elementIDS = new THREE.InstancedBufferAttribute(new Int32Array(meshCount), 1);
                    //const pickColor = new THREE.Color();
                    for (let i = 0; i < meshCount; i++) {
                        const mesh = meshs[i];
                        // let m = mesh.matrix.clone();
                        // let getMatrix4 = (obj) => {
                        //     if (obj.parent) {
                        //         m = m.premultiply(obj.parent.matrix);  // 使其包含了父对象的变换效果
                        //         getMatrix4(obj.parent);
                        //     }
                        // }
                        // let elementID = mesh['elementID']
                        // getMatrix4(mesh);
                        // //m.premultiply(this.zAixMatrix4);
                        // instancedMesh.setMatrixAt(i, m);  // 将计算得到的全局变换矩阵 m 设置到 InstancedMesh 中的第 i 个实例上
                        // instancedMesh.setColorAt(i, MaterialData.normalColor);  // 设置 InstancedMesh 第 i 个实例的颜色为 normalColor。
                        // 确保 mesh 的 matrixAutoUpdate 为 true

                        // mesh.matrixAutoUpdate = true; // 这行通常是默认的

                        let elementID = mesh['elementID'];
                        // 使用 matrixWorld 获取全局变换矩阵
                        instancedMesh.setMatrixAt(i, mesh.matrixWorld.clone()); // 将全局变换矩阵设置到 InstancedMesh
                        instancedMesh.setColorAt(i, MaterialData.normalColor);
                        let instanceData = new InstanceData(instancedMesh,i);
                        modelData.allElementData.get(elementID).addMeshData(instanceData) //将 InstanceData 对象与当前 mesh 对应的 ElementData 关联起来，并保存到 modelData 中。这使得可以跟踪和管理每个几何体实例在场景中的相关数据。
                        // pickColor.setHex( elementID);
                        // pickColors.setXYZ( i, pickColor.r, pickColor.g, pickColor.b );
                        elementIDS.setX(i,elementID)  // 将当前实例的 elementID 设置到 elementIDS 属性的第 i 个元素中，这样可以在后续处理中用 elementID 来区分和识别每个几何体实例。
                    }
                    //instancedMeshGeometry.setAttribute('pickColor', pickColors);
                    instancedMeshGeometry.setAttribute('elementID', elementIDS);
                    modelData.rootObject.add(instancedMesh);  // 将创建的 InstancedMesh 对象添加到场景的根对象中。
                }
                else  {
                    // for (let i = 0; i < meshs.length; i++) {
                        let mesh: Mesh = meshs[0];  // 获取第一个 mesh 对象。
                        mesh.geometry['elementID']= mesh['elementID']
                        // let m = (mesh as THREE.Mesh).matrix;
                        // let getMatrix4 = (obj) => {
                        //     if (obj.parent) {
                        //         m = m.premultiply(obj.parent.matrix);
                        //         getMatrix4(obj.parent)
                        //     }
                        // }
                        // getMatrix4(mesh);
                        // //m.premultiply(this.zAixMatrix4);
                        // mesh.matrixAutoUpdate = true; // 这行通常是默认的
                        let geom = mesh.geometry.applyMatrix4(mesh.matrixWorld.clone());
                        geometries.push(geom);
                        material = mesh.material as Material;
                    }
                }
            // }
            // 合并模型
            if (geometries.length > 0) {
                // material.vertexColors = true; //以顶点颜色为准
                // let maxVertexCount: number=0
                // let maxIndexCount: number=0
                // for (const geometry of geometries) {
                //     let positionCount = geometry.attributes.position.count
                //     maxVertexCount+=positionCount
                //     maxIndexCount += geometry.index.count;
                // }
                //
                // const batchedMesh = new THREE.BatchedMesh( geometries.length, maxVertexCount, maxIndexCount, material );
                // for (const geometry of geometries) {
                //     const geometryID =  batchedMesh.addGeometry(geometry)
                //     let elementID = geometry['elementID']
                //     let batchMeshData = new BatchMeshData(batchedMesh,geometryID);
                //     modelData.allElementData.get(elementID).addMeshData(batchMeshData)
                //     //batchedMesh.setMatrixAt( geometryID, boxMatrix );
                // }
                // modelData.rootObject.add(batchedMesh);

                material.vertexColors = true; // 在渲染过程中，使用顶点颜色来决定最终的颜色.不要只用材质自身的颜色了，要把几何体上的顶点颜色也乘进去
                const mergedGeometry = new BufferGeometry(); //创建空几何体用于合并数据
                const singleMergeMesh = new THREE.Mesh(mergedGeometry, material);
                // console.log(singleMergeMesh)
                singleMergeMesh["orignMaterial"]=material;
                singleMergeMesh["pickMaterial"]=MaterialData.pickMaterial
                modelData.rootObject.add(singleMergeMesh); // 在场景中添加合并后的mesh(模型)
                const isIndexed = geometries[0].index !== null;
                const attributesUsed = new Set( Object.keys( geometries[ 0 ].attributes ) );
                const attributes = {}; // 用于存储合并后的几何体属性
                let indexOffset = 0; // 初始化一个索引偏移量，用于在合并几何体时调整索引值。
                const mergedIndex = []; //  初始化一个空数组 mergedIndex，用于存储合并后的索引。
                //let pickColors = []
                //let elementIDS = []
                //const pickColor = new THREE.Color();
                for ( let i = 0; i < geometries.length; ++ i ) {
                    const geometry = geometries[ i ];
                    let elementID =  geometry['elementID'];
                    let batchData=new BatchData(singleMergeMesh,elementID);
                    modelData.allElementData.get(elementID).addMeshData(batchData)
                    if ( isIndexed !== ( geometry.index !== null ) ) {
                        continue;
                    }  // 索引（index）在 WebGL 中用于优化几何体的顶点数据。索引几何体使用 index 来重用顶点，减少内存占用。如果合并几何体时，有些几何体使用索引而其他几何体没有索引，这会导致数据结构不一致，无法直接合并。
                    // 因此，必须确保所有要合并的几何体索引状态一致（即要么都有索引，要么都没有索引）。
                    const index = geometries[ i ].index;
                    for ( let j = 0; j < index.count; ++ j ) {
                        let curIndex=index.getX( j ) + indexOffset
                        mergedIndex.push(curIndex);
                        batchData.indexs.push(curIndex)
                    }

                    //pickColor.setHex(elementID);
                    // let positionCount = geometry.attributes.position.count
                    // for (let index = 0; index < positionCount; index++) {
                    //     // pickColors.push(pickColor.r)
                    //     // pickColors.push(pickColor.g)
                    //     // pickColors.push(pickColor.b)
                    //     elementIDS.push(elementID)
                    // }
                    indexOffset += geometries[ i ].attributes.position.count;
                    for ( const name in geometry.attributes ) {

                        if ( ! attributesUsed.has( name ) ) {
                            continue;
                        }
                        if ( attributes[ name ] === undefined ) attributes[ name ] = [];
                        attributes[ name ].push( geometry.attributes[ name ] );
                    }
                    geometry.dispose(); // 释放当前几何体所占用的 GPU 资源。因为几何体的属性和索引已经被提取并合并，原始几何体不再需要，因此可以安全地释放其资源，减少内存占用。
                }
                if ( isIndexed ) {
                    mergedGeometry.setIndex( mergedIndex );
                }
                for ( const name in attributes ) {
                    const mergedAttribute = mergeAttributes( attributes[ name ] );
                    if ( ! mergedAttribute ) {
                        continue;
                    }
                    mergedGeometry.setAttribute( name, mergedAttribute );
                }
                // console.log(mergedGeometry)
                //mergedGeometry.setAttribute('pickColor', new THREE.Float32BufferAttribute(pickColors, 3));
                //mergedGeometry.setAttribute('elementID', new THREE.Int32BufferAttribute(elementIDS, 1));
            }
        }
    }

}
