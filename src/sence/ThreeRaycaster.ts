import { MaterialData } from "../data/MaterialData";
import { Point } from "../utils/CollisionUtils";
import * as THREE from "three"
import { Mesh, Vector3 } from "three";
import { App } from "../App";
import {log} from "three/examples/jsm/nodes/math/MathNode";


export class ThreeRaycaster {
    private raycaster :THREE.Raycaster
    private _mouse = new THREE.Vector2(); // 用于存储鼠标在画布中的 2D 坐标（归一化到 -1 到 1 的范围内，用于光线投射）。

    private goldenContainer: HTMLElement;



    constructor(goldenContainer) {

        this.raycaster = new THREE.Raycaster();
        this._mouse = new THREE.Vector2();
        this.goldenContainer=goldenContainer;

	}

    /** 临时开关子树的 frustumCulled，避免爆炸着色器位移后包围盒导致误裁剪 */
    private _setFrustumCulled(root: THREE.Object3D, value: boolean) {
        root.traverse((child: THREE.Object3D) => { child.frustumCulled = value; });
    }

    private ensureExplosionSynced() {
        for (const model of App.scene.mapModels.values()) {
            if (model && model.explosionDirty && model.syncExplosionCPU) {
                model.syncExplosionCPU(model.explosionValue);
            }
        }
    }

    public getIntersect(event):THREE.Vector3
    {
        if(event.type== "dragend")
        {
            let rect= this.goldenContainer.getBoundingClientRect()
            event={offsetX:event.x-rect.x,offsetY:event.y-rect.y}
        }

        this._mouse.x = (event.offsetX / this.goldenContainer.clientWidth) * 2 - 1;
        this._mouse.y = -(event.offsetY / this.goldenContainer.clientHeight) * 2 + 1;
        let normal = new THREE.Vector3(0, 0, 1);
        /* 创建平面 */
        let planeGround = new THREE.Plane(normal, 0);
        /* 从相机发出一条射线经过鼠标点击的位置 */
        this.raycaster.setFromCamera(this._mouse,App.scene.camera);
        /* 获取射线 */
        let ray = this.raycaster.ray;
        /* 计算交点 */
        let intersects  = new THREE.Vector3(0, 0, 0);
        ray.intersectPlane(planeGround,intersects);
        return intersects;
    }

    // public intersectObjects(event):number
    // {
    //     let x=event.offsetX
    //     let y=event.offsetY
    //     //场景包围盒检测
    //     this._mouse.x = (x / this.goldenContainer.clientWidth) * 2 - 1;
    //     this._mouse.y = -(y / this.goldenContainer.clientHeight) * 2 + 1;
    //     /* 从相机发出一条射线经过鼠标点击的位置 */
    //     this.raycaster.setFromCamera(this._mouse,App.scene.camera);
    // }

    /**
     * CPU 拾取：通过 THREE.Raycaster 遍历场景求交，从顶点属性读取 elementID
     */
    public getIntersectObjByCPU(event): number {
        this.ensureExplosionSynced();
        let x = event.offsetX;
        let y = event.offsetY;
        this._mouse.x = (x / this.goldenContainer.clientWidth) * 2 - 1;
        this._mouse.y = -(y / this.goldenContainer.clientHeight) * 2 + 1;

        // 确保相机矩阵是最新的，避免射线方向偏移
        App.scene.camera.updateMatrixWorld();
        App.scene.camera.updateProjectionMatrix();

        this.raycaster.setFromCamera(this._mouse, App.scene.camera);

        const intersects = this.raycaster.intersectObjects(App.scene.obj.children, true);
        for (const hit of intersects) {
            const geo = (hit.object as THREE.Mesh).geometry;
            if (!geo) continue;
            const attr = geo.getAttribute('elementID') as THREE.BufferAttribute;
            if (!attr) continue;
            const face = hit.face;
            if (!face) continue;
            // 取三个顶点的 elementID，用多数投票确定正确的构件
            const idA = attr.getX(face.a);
            const idB = attr.getX(face.b);
            const idC = attr.getX(face.c);
            const id = (idA === idB || idA === idC) ? idA : idB;
            if (id > 0) return id;
        }
        return 0;
    }

    public getIntersectObjByGPU(event):number
    {
        let x=event.offsetX
        let y=event.offsetY
        //场景包围盒检测
        this._mouse.x = (x / this.goldenContainer.clientWidth) * 2 - 1;
        this._mouse.y = -(y / this.goldenContainer.clientHeight) * 2 + 1;
        /* 从相机发出一条射线经过鼠标点击的位置 */
        this.raycaster.setFromCamera(this._mouse,App.scene.camera);
        /* 获取射线 */
        let ray = this.raycaster.ray;
        let modelData=App.scene.mapModels;
            // for (const iterator of modelData.values()) {
            //     if(iterator.rootObject.visible==false||iterator.boundingBox==null) continue;


            //     let result = ray.intersectsBox(iterator.boundingBox)
            //     if (!result) {
            //         //不可以拾取
            //         iterator.rootObject["notPick"] = true;
            //         continue;
            //     }
            //     if(iterator.tile)
            //     {
            //         for (const tile of  iterator.tile.visibleTiles) {
            //             if(tile.cached.curBox==null)
            //             {
            //                 let box=tile.cached.box.clone().applyMatrix4(tile.cached.boxTransform)
            //                 box.applyMatrix4(iterator.rootObject.matrix)
            //                 tile.cached.curBox=box
            //             }
            //             let result = ray.intersectsBox(tile.cached.curBox)
            //             if (!result) {
            //                 //不可以拾取
            //                 tile.cached.scene["notPick"] = true;
            //             }
            //         }
            //     }
            // }

            // //设置相机为鼠标点的一个像素
            App.scene.camera.setViewOffset(  App.scene.renderer.domElement.width, App.scene.renderer.domElement.height,
                x* window.devicePixelRatio | 0, y * window.devicePixelRatio | 0, 1, 1 );
            App.scene.renderer.setRenderTarget(  App.scene.pickingTexture );// 设置渲染结果的存储对象



            // App.scene.obj.traverse(function (child) {
            //     if (child instanceof THREE.Mesh) {
            //         if (child["orignMaterial"] == null) {
            //             child["orignMaterial"] = child.material
            //         }
            //         if (child["orignMaterial"].transparent==true
            //            &&child["orignMaterial"].opacity == 0) {
            //             child.visible = false;
            //             child["unEnbalePick"]=true
            //         }
            //         child.material = MaterialData.pickMaterial;
            //     }
            // })
            App.scene.obj["isScene"]=true;
            App.scene.obj["overrideMaterial"]=MaterialData.pickMaterial;
            App.scene.obj["pickRender"]=true;
            // 爆炸时GPU着色器位移了顶点，但包围盒还在原位，setViewOffset的极小视锥会误裁剪
            this._setFrustumCulled(App.scene.obj, false);
            (App.scene.renderer as any) .render(   App.scene.obj,  App.scene.camera );
            this._setFrustumCulled(App.scene.obj, true);
            App.scene.obj["pickRender"]=false;
            App.scene.obj["overrideMaterial"]=null
            App.scene.obj["isScene"]=false;
            // App.scene.obj.traverse(function (child) {
            //     if (child instanceof THREE.Mesh)
            //     {
            //         child.material=child["orignMaterial"];
            //         child.visible = true;
            //     }
            // })

            for (const iterator of modelData.values()) {
                iterator.rootObject["notPick"]=null;
                if(iterator.tile)
                {
                    for (const tile of  iterator.tile.visibleTiles) {

                        tile.cached.scene["notPick"] = null;
                    }
                }
            }
            const pixelBuffer = new Uint8Array( 4 );
            App.scene.camera.clearViewOffset();
            App.scene.renderer.readRenderTargetPixels( App.scene.pickingTexture, 0, 0 , 1, 1, pixelBuffer ); // 读取副相机的渲染结果，存到pixelbuffer
            App.scene.renderer.setRenderTarget( null );
            const id = ( pixelBuffer[ 0 ] << 16 ) | ( pixelBuffer[ 1 ] << 8 ) | ( pixelBuffer[ 2 ] );// 【 将物体的颜色转为id 】
            return id;
    }

    public getIntersectMesh(event):{id:number,mesh:Mesh,intersectPoint:Vector3}
    {
        this.ensureExplosionSynced();
        if(event.type== "dragend")
        {
            let rect= this.goldenContainer.getBoundingClientRect()
            event={offsetX:event.x-rect.x,offsetY:event.y-rect.y}
        }
        let id = this.getIntersectObjByGPU(event)
        for (const iterator of App.scene.mapModels.values()) {
            if (iterator.allElementData.has(id)) {
                let element = iterator.allElementData.get(id);

                this._mouse.x = (event.offsetX / this.goldenContainer.clientWidth) * 2 - 1;
                this._mouse.y = -(event.offsetY / this.goldenContainer.clientHeight) * 2 + 1;
                /* 从相机发出一条射线经过鼠标点击的位置 */
                this.raycaster.setFromCamera(this._mouse, App.scene.camera);
                let objMaps = new Map()
                let objs = []

                if(iterator.tile)
                {
                    for (const ele of element.meshDatas) {
                        let m = ele.mesh.matrix.clone()
                        let getMatrix4 = (obj) => {
                            if (obj.parent) {
                                m = m.premultiply(obj.parent.matrix);
                                getMatrix4(obj.parent)
                            }
                        }
                        getMatrix4(ele)
                        let clone=ele.mesh.clone()
                        clone.applyMatrix4(m)
                        objs.push(clone)
                        objMaps.set(clone,ele.mesh)
                    }
                }
                else
                {
                    for (const ele of element.meshDatas) {
                        objs.push(ele.mesh)
                    }
                }
                let intersects = this.raycaster.intersectObjects(objs, true);
                if (intersects.length != 0) {

                    let object=intersects[0].object
                    if(iterator.tile)
                    {
                        object=objMaps.get(intersects[0].object)
                        for (const obj of objs) {
                            obj.geometry.dispose()
                            obj.clear()
                        }
                        objMaps.clear()
                    }
                    return {id:id,mesh:object as THREE.Mesh,intersectPoint:intersects[0].point} ;
                }
                return null
            }
        }
        return null
    }


    private v4 = new THREE.Vector4();
    private unpackDownscale = 255 / 256;
    private unpackFactors = new THREE.Vector4(
        this.unpackDownscale / (256 * 256 * 256),
        this.unpackDownscale / (256 * 256),
        this.unpackDownscale / 256,
        this.unpackDownscale
    );

    public getIntersectPointByGPU(event):Vector3
    {
        if(event.type== "dragend")
        {
            let rect= this.goldenContainer.getBoundingClientRect()
            event={offsetX:event.x-rect.x,offsetY:event.y-rect.y}
        }

        let camera = App.scene.camera
        let far = camera.far
        if (camera instanceof THREE.OrthographicCamera) {
            far=50;
        }
        if (MaterialData.depthMaterial["setFar"]) {
            MaterialData.depthMaterial["setFar"](far)
        }

        let x=event.offsetX
        let y=event.offsetY
        //场景包围盒检测
        this._mouse.x = (x / this.goldenContainer.clientWidth) * 2 - 1;
        this._mouse.y = -(y / this.goldenContainer.clientHeight) * 2 + 1;
        /* 从相机发出一条射线经过鼠标点击的位置 */
        this.raycaster.setFromCamera(this._mouse,App.scene.camera);


        // //设置相机为鼠标点的一个像素
        App.scene.camera.setViewOffset(  App.scene.renderer.domElement.width, App.scene.renderer.domElement.height,
            x* window.devicePixelRatio | 0, y * window.devicePixelRatio | 0, 1, 1 );
        App.scene.renderer.setRenderTarget(  App.scene.pickingTexture );// 设置渲染结果的存储对象



        App.scene.obj["isScene"]=true;
        App.scene.obj["overrideMaterial"]=MaterialData.depthMaterial;
        App.scene.obj["pickRender"]=true;
        (App.scene.renderer as any) .render(   App.scene.obj,  App.scene.camera );
        App.scene.obj["pickRender"]=false;
        App.scene.obj["overrideMaterial"]=null
        App.scene.obj["isScene"]=false;


        const pixelBuffer = new Uint8Array(4);
        App.scene.camera.clearViewOffset();
        App.scene.renderer.readRenderTargetPixels(App.scene.pickingTexture, 0, 0, 1, 1, pixelBuffer); // 读取副相机的渲染结果，存到pixelbuffer
        App.scene.renderer.setRenderTarget(null);


        if (pixelBuffer[2] !== 0 || pixelBuffer[1] !== 0 || pixelBuffer[0] !== 0) {
            let hex = (pixelBuffer[0] * 65535 + pixelBuffer[1] * 255 + pixelBuffer[2]) / 0xffffff;
            let cameraDepth = Math.abs(hex)*far ; //相机坐标系中鼠标所在点的深度（注意：相机坐标系中的深度值为负值）
            // console.log(cameraDepth)
            let nearPosition = new THREE.Vector3(); // 鼠标屏幕位置在near处的相机坐标系中的坐标
            let farPosition = new THREE.Vector3(); // 鼠标屏幕位置在far处的相机坐标系中的坐标
            let world = new THREE.Vector3(); // 通过插值计算世界坐标
            // 近点
            nearPosition.set(this._mouse.x, this._mouse.y, 1); // 屏幕坐标系：(0, 0, 1)
            nearPosition.applyMatrix4(camera.projectionMatrixInverse); // 相机坐标系：(0, 0, -far)
            // 远点
            farPosition.set(this._mouse.x, this._mouse.y, -1); // 屏幕坐标系：(0, 0, -1)
            farPosition.applyMatrix4(camera.projectionMatrixInverse); // 相机坐标系：(0, 0, -near)
            // 在相机空间，根据深度，按比例计算出相机空间x和y值。
            const t = (-cameraDepth - nearPosition.z) / (farPosition.z - nearPosition.z);
            // 将交点从相机空间中的坐标，转换到世界坐标系坐标。
            world.set(
                nearPosition.x + (farPosition.x - nearPosition.x) * t,
                nearPosition.y + (farPosition.y - nearPosition.y) * t,
                -cameraDepth
            );
            world.applyMatrix4(camera.matrixWorld);

            // let mouse = new THREE.Vector3(this._mouse.x, this._mouse.y, 1);
            // const worldVector = mouse.unproject(camera);
            // let dir=worldVector.sub(camera.position).normalize();
            // let world = new THREE.Vector3(camera.position.x+dir.x*cameraDepth,camera.position.y+dir.y*cameraDepth,camera.position.z+dir.z*cameraDepth);
            // console.log(world)
            return world
        }

        return null
        // if(event.type== "dragend")
        // {
        //     let rect= this.goldenContainer.getBoundingClientRect()
        //     event={offsetX:event.x-rect.x,offsetY:event.y-rect.y}
        // }

        // let camera = App.scene.camera
        // let x=event.offsetX
        // let y=event.offsetY
        // //场景包围盒检测
        // this._mouse.x = (x / this.goldenContainer.clientWidth) * 2 - 1;
        // this._mouse.y = -(y / this.goldenContainer.clientHeight) * 2 + 1;
        // /* 从相机发出一条射线经过鼠标点击的位置 */
        // this.raycaster.setFromCamera(this._mouse,App.scene.camera);


        // // //设置相机为鼠标点的一个像素
        // App.scene.camera.setViewOffset(  App.scene.renderer.domElement.width, App.scene.renderer.domElement.height,
        //     x* window.devicePixelRatio | 0, y * window.devicePixelRatio | 0, 1, 1 );
        // App.scene.renderer.setRenderTarget(  App.scene.pickingTexture );// 设置渲染结果的存储对象



        // App.scene.obj["isScene"]=true;
        // App.scene.obj["overrideMaterial"]=MaterialData.depthMaterial;
        // App.scene.obj["pickRender"]=true;
        // (App.scene.renderer as any) .render(   App.scene.obj,  App.scene.camera );
        // App.scene.obj["pickRender"]=false;
        // App.scene.obj["overrideMaterial"]=null
        // App.scene.obj["isScene"]=false;


        // const pixelBuffer = new Uint8Array(4);
        // App.scene.camera.clearViewOffset();
        // App.scene.renderer.readRenderTargetPixels(App.scene.pickingTexture, 0, 0, 1, 1, pixelBuffer); // 读取副相机的渲染结果，存到pixelbuffer
        // App.scene.renderer.setRenderTarget(null);


        // if (pixelBuffer[2] !== 0 || pixelBuffer[1] !== 0 || pixelBuffer[0] !== 0) {

        // //    let z= this.v4.fromArray(pixelBuffer).multiplyScalar(1 / 255).dot(this.unpackFactors);


        // //     const cameraFarPlusNear = camera.far + camera.near;
        // //     const cameraFarMinusNear = camera.far - camera.near;
        // //     const cameraCoef = 2.0 * camera.near;
        // //     let depth= cameraCoef / (cameraFarPlusNear - z * cameraFarMinusNear);
        // //     let cameraDepth= camera.near + depth * (camera.far - camera.near);

        //     let hex = (pixelBuffer[0] * 65535 + pixelBuffer[1] * 255 + pixelBuffer[2]) / 0xffffff;
        //     let cameraDepth = Math.abs(hex) ; //相机坐标系中鼠标所在点的深度（注意：相机坐标系中的深度值为负值）
        //     console.log(cameraDepth)
        //     let nearPosition = new THREE.Vector3(); // 鼠标屏幕位置在near处的相机坐标系中的坐标
        //     let farPosition = new THREE.Vector3(); // 鼠标屏幕位置在far处的相机坐标系中的坐标
        //     let world = new THREE.Vector3(); // 通过插值计算世界坐标
        //     // 近点
        //     nearPosition.set(this._mouse.x, this._mouse.y, 1); // 屏幕坐标系：(0, 0, 1)
        //     nearPosition.applyMatrix4(camera.projectionMatrixInverse); // 相机坐标系：(0, 0, -far)
        //     // 远点
        //     farPosition.set(this._mouse.x, this._mouse.y, -1); // 屏幕坐标系：(0, 0, -1)
        //     farPosition.applyMatrix4(camera.projectionMatrixInverse); // 相机坐标系：(0, 0, -near)
        //     // 在相机空间，根据深度，按比例计算出相机空间x和y值。
        //     const t = (-cameraDepth - nearPosition.z) / (farPosition.z - nearPosition.z);
        //     // 将交点从相机空间中的坐标，转换到世界坐标系坐标。
        //     world.set(
        //         nearPosition.x + (farPosition.x - nearPosition.x) * t,
        //         nearPosition.y + (farPosition.y - nearPosition.y) * t,
        //         -cameraDepth
        //     );
        //     world.applyMatrix4(camera.matrixWorld);

        //     // let mouse = new THREE.Vector3(this._mouse.x, this._mouse.y, 1);
        //     // const worldVector = mouse.unproject(camera);
        //     // let dir=worldVector.sub(camera.position).normalize();
        //     // let world = new THREE.Vector3(camera.position.x+dir.x*cameraDepth,camera.position.y+dir.y*cameraDepth,camera.position.z+dir.z*cameraDepth);
        //     // console.log(world)
        //     return world
        // }

        // return null
    }

    public getDepthByGPU(azimuthAngle:number,polarAngle:number):number
    {
        let camera=App.scene.camera
        if( MaterialData.depthMaterial["setFar"])
        {
            MaterialData.depthMaterial["setFar"](camera.far)   // 10000
        }
        let w = this.goldenContainer.clientWidth / 2;
        let h = this.goldenContainer.clientHeight / 2;
        let offsetX = w
        let offsetY =h

        App.scene.controls.saveState();
        if(azimuthAngle!=null)
        {
            App.scene.controls.azimuthAngle=azimuthAngle
        }
        if(polarAngle!=null)
        {
            App.scene.controls.polarAngle=polarAngle
        }
        App.scene.controls.update()
        camera.updateMatrixWorld()

        // //设置相机为鼠标点的一个像素
        camera.setViewOffset(  App.scene.renderer.domElement.width, App.scene.renderer.domElement.height,
            offsetX* window.devicePixelRatio | 0, offsetY * window.devicePixelRatio | 0, 1, 1 );
        App.scene.renderer.setRenderTarget(  App.scene.pickingTexture );// 设置渲染结果的存储对象
        App.scene.obj["isScene"]=true;
        App.scene.obj["overrideMaterial"]=MaterialData.depthMaterial;
        this._setFrustumCulled(App.scene.obj, false);
        (App.scene.renderer as any).render(   App.scene.obj,  camera );
        this._setFrustumCulled(App.scene.obj, true);
        App.scene.obj["overrideMaterial"]=null
        App.scene.obj["isScene"]=false;
        const pixelBuffer = new Uint8Array( 4 );
        camera.clearViewOffset();
        App.scene.renderer.readRenderTargetPixels( App.scene.pickingTexture, 0, 0 , 1, 1, pixelBuffer ); // 读取副相机的渲染结果，存到pixelbuffer
        App.scene.renderer.setRenderTarget( null );

        App.scene.controls.reset();
        App.scene.controls.update()
        camera.updateMatrixWorld()
        if( !MaterialData.depthMaterial["setFar"])
        {
            return -1;
        }
        if (pixelBuffer[2] !== 0 || pixelBuffer[1] !== 0 || pixelBuffer[0] !== 0) {
            let hex = (pixelBuffer[0] * 65535 + pixelBuffer[1] * 255 + pixelBuffer[2]) /  0xffffff;
           let cameraDepth = Math.abs(hex)*camera .far; //相机坐标系中鼠标所在点的深度（注意：相机坐标系中的深度值为负值）
           return cameraDepth
        }
        return -1;
    }

    public getIntersectMeshPointByGPU(center:Vector3,normal:Vector3):{id:number,mesh:Mesh,intersectPoint:Vector3,distance:number}
    {
        this.ensureExplosionSynced();

        App.scene.controls.saveState();
        App.scene.camera.position.copy(center);
        let lookAt=center.clone()
        lookAt.add(normal)
        App.scene.camera.lookAt(lookAt)
        App.scene.camera.updateMatrixWorld()
        let  event={offsetX:this.goldenContainer.clientWidth/2,offsetY:this.goldenContainer.clientHeight/2}
        let id = this.getIntersectObjByGPU(event)
        for (const iterator of App.scene.mapModels.values()) {
            if (iterator.allElementData.has(id)) {
                let element = iterator.allElementData.get(id);

                this._mouse.x = (event.offsetX / this.goldenContainer.clientWidth) * 2 - 1;
                this._mouse.y = -(event.offsetY / this.goldenContainer.clientHeight) * 2 + 1;
                /* 从相机发出一条射线经过鼠标点击的位置 */
                this.raycaster.setFromCamera(this._mouse, App.scene.camera);
                let objMaps = new Map()
                let objs = []

                if(iterator.tile)
                {
                    for (const ele of element.meshDatas) {
                        let m = ele.mesh.matrix.clone()
                        let getMatrix4 = (obj) => {
                            if (obj.parent) {
                                m = m.premultiply(obj.parent.matrix);
                                getMatrix4(obj.parent)
                            }
                        }
                        getMatrix4(ele)
                        let clone=ele.mesh.clone()
                        clone.applyMatrix4(m)
                        objs.push(clone)
                        objMaps.set(clone,ele.mesh)
                    }
                }
                else
                {
                    for (const ele of element.meshDatas) {
                        objs.push(ele.mesh)
                    }
                }
                let intersects = this.raycaster.intersectObjects(objs, true);



                if (intersects.length != 0) {

                    let object=intersects[0].object
                    if(iterator.tile)
                    {
                        object=objMaps.get(intersects[0].object)
                        for (const obj of objs) {
                            obj.geometry.dispose()
                            obj.clear()
                        }
                        objMaps.clear()
                    }

                    App.scene.controls.reset();
                    App.scene.controls.update()
                    App.scene.camera.updateMatrixWorld()
                    return {id:id,mesh:object as THREE.Mesh,intersectPoint:intersects[0].point,distance:intersects[0].distance} ;
                }
                App.scene.controls.reset();
                App.scene.controls.update()
                App.scene.camera.updateMatrixWorld()
                return null
            }
        }
        App.scene.controls.reset();
        App.scene.controls.update()
        App.scene.camera.updateMatrixWorld()
        return null
    }


}
