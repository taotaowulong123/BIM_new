import { GLTFLoader } from "../three/GLTFLoader.js"
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { mergeAttributes } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as THREE from "three";
import { ThreeScene } from "../sence/ThreeScene";
import { Box3, BufferAttribute, BufferGeometry, Color, EdgesGeometry, InstancedMesh, Material, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderLib, ShaderMaterial, ShaderMaterialParameters, UniformsUtils, Vector3 } from "three";
import { ref } from "vue";
import { ElementData } from "../data/ElementData";
import { InstanceData } from "../data/InstanceData";
import { BatchData } from "../data/BatchData";
import { MaterialData } from "../data/MaterialData";
import { ModelData } from "../data/ModelData";
import { View3DComponent } from "../components/View3DComponent";
import { App } from "../App";


export class ModelUtils {

    private static modelData: ModelData


    private static mapFamilyModel: Map<string, ElementData[]>


    private static  zAixMatrix4=new THREE.Matrix4(1, 0, 0, 0,
        0, 0, -1, 0,
        0, 1, 0, 0,
        0, 0, 0, 1)

    public static insertExternalModel(gltfUrl: string, intersectPoint: Vector3): Promise<ElementData> {


        let promise = new Promise<ElementData>( (resolve, reject)=> {

            if (this.mapFamilyModel == null) {
                this.mapFamilyModel = new Map()
            }

            if (this.modelData == null) {
                this.modelData = new ModelData()
                this.modelData.name = "外部模型"
                this.modelData.rootObject = new THREE.Object3D();
                App.scene.obj.add(this.modelData.rootObject)
                App.scene.mapModels.set("外部模型", this.modelData)
            }

            if (this.mapFamilyModel.has(gltfUrl)) {
                let allModels = this.mapFamilyModel.get(gltfUrl)
                let familyModel = allModels[0]
                let newModel = new ElementData(this.modelData);
                for (let i = 0; i < familyModel.meshDatas.length; i++) {
                    let meshData = familyModel.meshDatas[i]
                    let oldInstancedMesh = meshData.mesh as THREE.InstancedMesh

                    oldInstancedMesh.geometry.deleteAttribute('elementID');

                    this.modelData.rootObject.remove(oldInstancedMesh)

                    let newInstancedMesh = new THREE.InstancedMesh(oldInstancedMesh.geometry, oldInstancedMesh.material, oldInstancedMesh.count + 1);
                    newInstancedMesh["orignMaterial"] = oldInstancedMesh.material;
                    newInstancedMesh["pickMaterial"] = MaterialData.pickMaterial
                    let elementIDS = new THREE.InstancedBufferAttribute(new Int32Array(oldInstancedMesh.count + 1), 1);
                    for (let index = 0; index < oldInstancedMesh.count + 1; index++) {
                        newInstancedMesh.setMatrixAt(index, new Matrix4());
                        newInstancedMesh.setColorAt(index, MaterialData.normalColor);
                    }
                    let instanceData = new InstanceData(newInstancedMesh, oldInstancedMesh.count);
                    newModel.addMeshData(instanceData)
                    for (let index = 0; index < allModels.length; index++) {
                        const model = allModels[index];
                        for (const modelMeshData of model.meshDatas) {
                            if (modelMeshData.mesh == oldInstancedMesh) {
                                let instanceData = new InstanceData(newInstancedMesh, index);
                                model.replaceMeshData(modelMeshData, instanceData)
                            }
                        }
                        elementIDS.setX(index, model.id)
                    }
                    elementIDS.setX(oldInstancedMesh.count, newModel.id)
                    newInstancedMesh.geometry.setAttribute('elementID', elementIDS);
                    oldInstancedMesh.dispose()
                    this.modelData.rootObject.add(newInstancedMesh)
                }
                for (let index = 0; index < allModels.length; index++) {
                    const model = allModels[index];
                    model.updateMatrix()
                    model.computeBoundingSphere()
                }
                allModels.push(newModel)
                this.modelData.allElementData.set(newModel.id, newModel);
                newModel.boundingBox
                newModel.center
                newModel.url = gltfUrl
                newModel.multiplyPosition(intersectPoint)
                newModel.computeBoundingSphere()
                this.modelData.computeBoundingbox();
                resolve(newModel)
                return
            }


            let loader = new GLTFLoader();
            let dracoLoader = new DRACOLoader();
            dracoLoader.setDecoderPath('./lib/draco/');
            loader.setDRACOLoader(dracoLoader);
            View3DComponent.showLoading.value = true;
            loader.load(gltfUrl, (glTF) => {
                console.log(gltfUrl)
                new THREE.Box3().setFromObject(glTF.scene)
                View3DComponent.showLoading.value = false;
                let element = ModelUtils.batchAndInstance(glTF)
                this.mapFamilyModel.set(gltfUrl, [element])
                element.multiplyPosition(intersectPoint)
                element.computeBoundingSphere()
                element.url = gltfUrl
                this.modelData.computeBoundingbox()
                element.showWireframe()
                dracoLoader.dispose();
                resolve(element)
            }, undefined, (e) => {
                window.alert(e);
                dracoLoader.dispose();
            });
        })

        return promise
    }

    private static batchAndInstance(glTF: GLTF): ElementData {

        let elementData = new ElementData(this.modelData);

        //合批
        let model = glTF.scene;

        let structMap = new Map();
        //创建材质数组和几何体数组D
        let idMap: Map<number, number> = new Map();
        model.traverse(function (child) {
            if (child instanceof THREE.Mesh && child.geometry.getAttribute("position") != null) {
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
                getRoot(curNode)
                let bufferGeometry = (child.geometry as BufferGeometry);
                let positionCount = child.geometry.getAttribute("position").count;
                let colors = []
                let id = curNode.id
                if (!idMap.has(curNode.id)) {

                    const box3 = new Box3();
                    box3.expandByObject(curNode);
                    idMap.set(curNode.id, elementData.id)
                    id = elementData.id
                }
                else {
                    id = idMap.get(curNode.id);
                }

                for (let index = 0; index < positionCount; index++) {
                    colors.push(1);
                    colors.push(1);
                    colors.push(1);
                }
                bufferGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
                bufferGeometry['elementID'] = id
                child['elementID'] = id;
                if (structMap.has(child.material.name)) {
                    let sameMesh = structMap.get(child.material.name);
                    sameMesh.push(child);
                    structMap.set(child.material.name, sameMesh);
                }
                else {
                    let sameMesh = [];
                    sameMesh.push(child);
                    structMap.set(child.material.name, sameMesh);
                }

            }
        });


        //遍历structMap里的values属性
        for (let item of structMap.values()) {

            let instanceMap: Map<string, THREE.Mesh[]> = new Map();
            for (const element of item) {
                if (instanceMap.has(element.geometry.uuid)) {
                    let sameMesh = instanceMap.get(element.geometry.uuid);
                    sameMesh.push(element);
                    instanceMap.set(element.geometry.uuid, sameMesh);
                }
                else {
                    let sameMesh = [];
                    sameMesh.push(element);
                    instanceMap.set(element.geometry.uuid, sameMesh);
                }
            }

            let geometries: BufferGeometry[] = []; // 将要合并的多个geometry放入到该数组
            let material: Material
            for (const meshs of instanceMap.values()) {
                let meshCount = meshs.length;
                if (meshCount > 1) {
                    let instancedMeshGeometry = meshs[0].geometry;
                    let instancedMesh = new THREE.InstancedMesh(instancedMeshGeometry, meshs[0].material, meshCount);
                    instancedMesh["orignMaterial"] = meshs[0].material;
                    instancedMesh["pickMaterial"] = MaterialData.pickMaterial
                    //let pickColors = new THREE.InstancedBufferAttribute(new Float32Array(meshCount*3 ), 3);
                    let elementIDS = new THREE.InstancedBufferAttribute(new Int32Array(meshCount), 1);
                    //const pickColor = new THREE.Color();
                    for (let i = 0; i < meshs.length; i++) {
                        const mesh = meshs[i];
                        let m = mesh.matrix;
                        let getMatrix4 = (obj) => {
                            if (obj.parent) {
                                m = m.premultiply(obj.parent.matrix);
                                getMatrix4(obj.parent)
                            }
                        }
                        let elementID = mesh['elementID']
                        getMatrix4(mesh);

                        m.premultiply(this.zAixMatrix4)
                        instancedMesh.setMatrixAt(i, m);
                        instancedMesh.setColorAt(i, MaterialData.normalColor);
                        let instanceData = new InstanceData(instancedMesh, i);
                        elementData.addMeshData(instanceData)
                        // pickColor.setHex( elementID);
                        // pickColors.setXYZ( i, pickColor.r, pickColor.g, pickColor.b );
                        elementIDS.setX(i, elementID)
                    }
                    //instancedMeshGeometry.setAttribute('pickColor', pickColors);
                    instancedMeshGeometry.setAttribute('elementID', elementIDS);
                }
                else {
                    for (let i = 0; i < meshs.length; i++) {
                        let ele: Mesh = meshs[0];
                        let m = (ele as THREE.Mesh).matrix;
                        let getMatrix4 = (obj) => {
                            if (obj.parent) {
                                m = m.premultiply(obj.parent.matrix);
                                getMatrix4(obj.parent)
                            }
                        }
                        getMatrix4(ele);
                        m.premultiply(this.zAixMatrix4)
                        let geom = ele.geometry.applyMatrix4(m);
                        geometries.push(geom);
                        material = ele.material as Material;
                    }
                }
            }
            // 合并模型
            if (geometries.length > 0) {
                material.vertexColors = true; //以顶点颜色为准
                const mergedGeometry = new BufferGeometry();
                const singleMergeMesh = new THREE.Mesh(mergedGeometry, material);
                //const singleMergeMesh = new THREE.InstancedMesh(mergedGeometry, material, 1);
                singleMergeMesh["orignMaterial"] = material;
                singleMergeMesh["pickMaterial"] = MaterialData.pickMaterial
                const isIndexed = geometries[0].index !== null;
                const attributesUsed = new Set(Object.keys(geometries[0].attributes));
                const attributes = {};
                let indexOffset = 0;
                const mergedIndex = [];
                //let pickColors = []
                //let elementIDS = []

                let elementIDS = new THREE.InstancedBufferAttribute(new Int32Array(1), 1);

                //const pickColor = new THREE.Color();
                for (let i = 0; i < geometries.length; ++i) {
                    const geometry = geometries[i];
                    let elementID = geometry['elementID'];
                    //let batchData=new BatchData(singleMergeMesh,elementID);
                    //elementData.addMeshData(batchData)
                    // let instanceData=new InstanceData(singleMergeMesh,0);
                    // elementData.addMeshData(instanceData)
                    if (isIndexed !== (geometry.index !== null)) {
                        continue;
                    }
                    const index = geometries[i].index;
                    for (let j = 0; j < index.count; ++j) {
                        let curIndex = index.getX(j) + indexOffset
                        mergedIndex.push(curIndex);
                        //batchData.indexs.push(curIndex)
                    }
                    //pickColor.setHex(elementID);
                    let positionCount = geometry.attributes.position.count
                    for (let index = 0; index < positionCount; index++) {
                        // pickColors.push(pickColor.r)
                        // pickColors.push(pickColor.g)
                        // pickColors.push(pickColor.b)
                        //elementIDS.push(elementID)
                    }
                    indexOffset += geometries[i].attributes.position.count;
                    for (const name in geometry.attributes) {

                        if (!attributesUsed.has(name)) {
                            continue;
                        }
                        if (attributes[name] === undefined) attributes[name] = [];
                        attributes[name].push(geometry.attributes[name]);
                    }
                    geometry.dispose();
                }
                if (isIndexed) {
                    mergedGeometry.setIndex(mergedIndex);
                }
                for (const name in attributes) {
                    const mergedAttribute = mergeAttributes(attributes[name]);
                    if (!mergedAttribute) {
                        continue;
                    }
                    mergedGeometry.setAttribute(name, mergedAttribute);
                }
                //mergedGeometry.setAttribute('pickColor', new THREE.Float32BufferAttribute(pickColors, 3));
                //mergedGeometry.setAttribute('elementID', new THREE.Int32BufferAttribute(elementIDS, 1));
                elementIDS.setX(0, elementData.id)
                mergedGeometry.setAttribute('elementID', elementIDS);

                let instancedMesh = new THREE.InstancedMesh(singleMergeMesh.geometry, singleMergeMesh.material, 1);
                instancedMesh["orignMaterial"] = singleMergeMesh.material;
                instancedMesh["pickMaterial"] = MaterialData.pickMaterial
                instancedMesh.setMatrixAt(0, singleMergeMesh.matrix.clone());
                instancedMesh.setColorAt(0, MaterialData.normalColor);
                let instanceData = new InstanceData(instancedMesh, 0);

                // let geometry = new EdgesGeometry(singleMergeMesh.geometry);
                // let lineMaterial = new THREE.LineBasicMaterial({ color: 0x000000 });
                // let wireframe = new THREE.LineSegments(geometry, lineMaterial);



                elementData.addMeshData(instanceData)

            }
        }

        this.modelData.allElementData.set(elementData.id, elementData);

        for (const meshData of elementData.meshDatas) {
            this.modelData.rootObject.add(meshData.mesh)
        }
        elementData.boundingBox
        elementData.center
        this.modelData.computeBoundingbox();
        return elementData
    }

    public static deleteExternalModel(element: ElementData) {
        if (element.url && this.mapFamilyModel.has(element.url)) {
            let allModels = this.mapFamilyModel.get(element.url)
            let index = allModels.indexOf(element);
            if (index !== -1) {

                allModels.splice(index, 1);
                this.modelData.allElementData.delete(element.id);


                if (allModels.length == 0) {

                    for (let i = 0; i < element.meshDatas.length; i++) {
                        let meshData = element.meshDatas[i]
                        this.modelData.rootObject.remove(meshData.mesh)
                        meshData.mesh.geometry.dispose()
                        meshData.mesh.clear()
                    }

                    element.dispose()

                    this.mapFamilyModel.delete(element.url)
                    element = null
                    return
                }


                for (let i = 0; i < element.meshDatas.length; i++) {
                    let meshData = element.meshDatas[i]
                    let oldInstancedMesh = meshData.mesh as THREE.InstancedMesh

                    oldInstancedMesh.geometry.deleteAttribute('elementID');

                    this.modelData.rootObject.remove(oldInstancedMesh)

                    let newInstancedMesh = new THREE.InstancedMesh(oldInstancedMesh.geometry, oldInstancedMesh.material, oldInstancedMesh.count - 1);
                    newInstancedMesh["orignMaterial"] = oldInstancedMesh.material;
                    newInstancedMesh["pickMaterial"] = MaterialData.pickMaterial

                    let elementIDS = new THREE.InstancedBufferAttribute(new Int32Array(oldInstancedMesh.count - 1), 1);
                    for (let index = 0; index < newInstancedMesh.count; index++) {

                        newInstancedMesh.setMatrixAt(index, new Matrix4());
                        newInstancedMesh.setColorAt(index, MaterialData.normalColor);
                    }
                    for (let index = 0; index < allModels.length; index++) {
                        const model = allModels[index];
                        for (const modelMeshData of model.meshDatas) {
                            if (modelMeshData.mesh == oldInstancedMesh) {
                                let instanceData = new InstanceData(newInstancedMesh, index);
                                model.replaceMeshData(modelMeshData, instanceData)
                            }
                        }
                        elementIDS.setX(index, model.id)
                    }

                    newInstancedMesh.geometry.setAttribute('elementID', elementIDS);
                    oldInstancedMesh.dispose()
                    this.modelData.rootObject.add(newInstancedMesh)
                }
                for (let index = 0; index < allModels.length; index++) {
                    const model = allModels[index];
                    model.updateMatrix()
                    model.computeBoundingSphere()
                }




                // allModels.splice(index, 1);
                // this.modelData.allElementData.delete(element.id);




            }
        }
    }






}