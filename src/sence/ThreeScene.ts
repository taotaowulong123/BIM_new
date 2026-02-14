import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls"
import { TransformControls } from "three/examples/jsm/controls/TransformControls"
import { DragControls } from "three/examples/jsm/controls/DragControls"
import { ThreeRaycaster } from "./ThreeRaycaster";
import { PropertyCacheService } from "../services/PropertyCacheService";
import { ThreeViewCube } from "./ThreeViewCube";
import elementResizeDetectorMaker from 'element-resize-detector'
import Stats from 'three/examples/jsm/libs/stats.module'
import { Box3, CubeCamera, HalfFloatType, Mesh, MeshStandardMaterial, PMREMGenerator, Texture, WebGLCubeRenderTarget } from "three";
import { CameraControls } from "./controls/CameraControls";
import { ModelData } from "../data/ModelData";
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js';
import { ObjectsBoxSection } from "../section/ObjectsBoxSection";
import { KeyboardKeyHold } from "./controls/HoldEvent";
import { View3DComponent } from "../components/View3DComponent";
import { ElMessage } from "element-plus";
import { PathAnimation } from "./PathAnimation";
import gsap from "gsap";
import { ProjectViewComponent } from "../components/ProjectViewComponent";
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass';
import { OutlinePass } from 'three/examples/jsm/postprocessing/OutlinePass';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { MyMeshStandardMaterial } from "../three/MyMeshStandardMaterial";
import { HDRData, MateriaUtils } from "../utils/MateriaUtils";
import { CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer";
import { degToRad } from "three/src/math/MathUtils";
import { MaterialData } from "../data/MaterialData";
import { BingMapsProvider,GoogleMapsProvider, MapView, UnitsUtils } from "geo-three";
import {Sky} from 'three/examples/jsm/objects/Sky';
import { RoomEnvironment } from 'three/examples/jsm//environments/RoomEnvironment.js';
import { ToolBarComponent } from "../components/ToolBarComponent";
import {App} from "../App";
import { useRoute } from 'vue-router';
import { renderStatsMetrics } from "../services/RenderStatsMetrics";

export class ThreeScene {

    public resizeRenderer(): void {
        this.onWindowResize();
    }

    public scene: THREE.Scene

    private _perspectiveCamera: THREE.PerspectiveCamera

    private _orthographicCamera: THREE.OrthographicCamera

    public _curCamera: THREE.PerspectiveCamera | THREE.OrthographicCamera   // 表示当前正在使用的相机，它可以是透视相机或正交相机之一。通过切换此属性，可以在不同的摄像机视角之间切换，以满足不同的渲染需求。

    public get camera(): THREE.PerspectiveCamera | THREE.OrthographicCamera {
        return this._curCamera;
    }

    public renderer: THREE.WebGLRenderer
    public css2dRenderer: CSS2DRenderer
    //public controls: OrbitControls;

    public controls: CameraControls

    public raycaster: ThreeRaycaster;

    public obj: THREE.Object3D;

    public goldenContainer: HTMLElement

    public viewCube: ThreeViewCube;

    public stats: Stats;
    public section: ObjectsBoxSection;

    private renderEnabled = true // used together with RafHelper
    public autoRender = false // used together with RafHelper

    public pickingTexture: THREE.WebGLRenderTarget

    public onBeforeRender: () => void;

    public mapModels: Map<string, ModelData>;

    public pathAnimations: PathAnimation[] = []
    public curPathAnimation: PathAnimation
    public progressive: boolean = false;

    //描边效果

    // private _backgroundColor :THREE.Color= new THREE.Color(0x191919)
    private _backgroundColor :THREE.Color= new THREE.Color(0x333333)

    public composer: EffectComposer
    public effectFXAA: ShaderPass
    public outlinePass: OutlinePass
    public renderPass: RenderPass
    public pmremGenerator: PMREMGenerator

    public envMap: Texture;

    public _orthographicWidth: number;

    private sensorLabelSprites: THREE.Sprite[] = [];


    public handleSensorType(type: string) {
        this.clearAllSensors();
        switch (type) {
            case 'vibration':
                this.initVibration()
                break
            case 'temperature':
                this.initTemperature()
                break
            case 'displacement':
                this.initDisplacement()
                break
            case 'humidity':
                // this.initHumidity()
                break
            case 'stress':
                this.initStress()
                break
            case '':
                break
            default:
                console.warn(`未知的传感器类型: ${type}`)
        }
    }

    public clearAllSensors() {
        // 移除传感器对象
        this.sensorMap.forEach(sensor => {
            if (sensor.parent) {
                sensor.parent.remove(sensor);
            }
        });
        this.sensorMap.clear();

        // ✅ 同时移除所有标签 sprite
        this.sensorLabelSprites.forEach(sprite => {
            if (sprite.parent) {
                sprite.parent.remove(sprite);
            }
        });
        this.sensorLabelSprites = []; // ✅ 清空数组
    }



    // public transform_controls : TransformControls;
    // public sphere_mesh:Mesh
    constructor(goldenContainer) {
        this.mapModels = new Map()
        this.goldenContainer = goldenContainer;
        this.init();
        this.raycaster = new ThreeRaycaster(this.goldenContainer);

    }
    private init() {
        this.initRenderer();
        this.initGPURenderer();
        this.initCss2dRenderer();
        this.initScene();
        this.getScene()
        this.initCamera(false);
        this.initLight();
        this.initControls();
        this.initComposer();
        this.initStats();
        //this.initGUI();
        this.initBackground();
        //this.setLatitudeAndLongitude()
        //this.initMapServer()

        // let hdrdata=MateriaUtils.hdrDataMap.get(0)
        // if(hdrdata)
        // {
        //     this.initEnvironment(hdrdata)
        // }

        // this.initEnvironment(0,"hdr/kloppenheim_06_puresky/kloppenheim_06_puresky_2k.hdr",
        //     "hdr/kloppenheim_06_puresky/kloppenheim_06_puresky.png")
        this.viewCube = new ThreeViewCube(this.goldenContainer, this.scene, this.controls);
        const erd = elementResizeDetectorMaker();
        erd.listenTo(this.goldenContainer, (element) => {
            this.onWindowResize()
        })
        this.animate();




    }
    private onWindowResize = () => {
        // this._curCamera.aspect = this.goldenContainer.clientWidth / this.goldenContainer.clientHeight;
        // this._curCamera.updateProjectionMatrix();

        if (!this.goldenContainer.clientWidth || !this.goldenContainer.clientHeight) return;

        let aspect = this.goldenContainer.clientWidth / this.goldenContainer.clientHeight;

        if (this._curCamera instanceof THREE.OrthographicCamera) {

            const width= this._orthographicWidth == null ? this.goldenContainer.clientWidth:this._orthographicWidth;
            const height = width / aspect

            this._curCamera.left = -width / 2;
            this._curCamera.right = width / 2;
            this._curCamera.top = height / 2;
            this._curCamera.bottom = -height / 2;
        }
        if (this._curCamera instanceof THREE.PerspectiveCamera) {
            this._curCamera.aspect = aspect;
        }
        this._curCamera.updateProjectionMatrix();
        this.renderer.setSize(this.goldenContainer.clientWidth, this.goldenContainer.clientHeight);
        if (this.composer) {
            this.composer.setSize(this.goldenContainer.clientWidth, this.goldenContainer.clientHeight);

            let pixelRatio = this.renderer.getPixelRatio();
            this.effectFXAA.uniforms['resolution'].value.set(1 / (this.goldenContainer.clientWidth * pixelRatio), 1 / (this.goldenContainer.clientHeight * pixelRatio));
        }

        if (this.css2dRenderer) {
            this.css2dRenderer.setSize(this.goldenContainer.clientWidth, this.goldenContainer.clientHeight);
        }

        //正交相机
        this.viewCube.onWindowResize();
        this.enableRender();

    }
    private initVibration() {
            let id = 1101;
            // 循环创建10个传感器
            for (let i = 0; i < 2; i++) {
                // 为每个传感器创建独立的几何体
                const sensorGeometry = new THREE.SphereGeometry(0.2, 32, 32); // 创建一个新的几何体，避免共用
                let sensorMaterial;
                if (id === 1101) {
                    sensorMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 }); // 颜色为红色
                } else {
                    sensorMaterial = MaterialData.pickMaterial; // 其他传感器使用默认材质
                }

                let sensor = new THREE.Mesh(sensorGeometry, sensorMaterial);

                // 设置每个传感器的位置
                sensor.position.set(5 + i * 3, 7, -8.5);
                this.obj.add(sensor);

                // 创建和定位标签（sprite）
                const sprite = this.createSprite(`Sensor ${i + 1}`, '#ff0000'); // 创建标签
                sprite.position.copy(sensor.position);
                sprite.position.z -= 3; // 适当调整标签位置
                this.scene.add(sprite);
                sprite.scale.set(3,3,3);

                // 为每个传感器的几何体赋予唯一的ID
                let elementIDS = [];
                let position = sensor.geometry.attributes.position;

                // 将当前的id赋值给每个顶点
                for (let index = 0; index < position.count; index++) {
                    elementIDS.push(id);
                }
                sensor.geometry.setAttribute('elementID', new THREE.Int32BufferAttribute(elementIDS, 1)); // 为每个顶点设置唯一ID
                sensor['elementID'] = id; // 给传感器对象本身赋ID

                // 将传感器对象存入 map 中
                this.sensorMap.set(id, sensor);
                this.sensorLabelSprites.push(sprite);
                // 递增ID，以便下一个传感器使用
                id++;
            }
    }
    private initStress() {
        let id = 1101;
        // 循环创建10个传感器
        for (let i = 0; i < 10; i++) {
            // 为每个传感器创建独立的几何体
            const sensorGeometry = new THREE.SphereGeometry(3, 32, 32); // 创建一个新的几何体，避免共用
            let sensorMaterial;
            if (id === 1101) {
                sensorMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 }); // 颜色为红色
            } else {
                sensorMaterial = MaterialData.pickMaterial; // 其他传感器使用默认材质
            }

            let sensor = new THREE.Mesh(sensorGeometry, sensorMaterial);

            // 设置每个传感器的位置
            sensor.position.set(-1.5 + i * 30, 50, 0);
            this.obj.add(sensor);

            // 创建和定位标签（sprite）
            const sprite = this.createSprite(`Sensor ${i + 1}`, '#ff0000'); // 创建标签
            sprite.position.copy(sensor.position);
            sprite.position.z += 30; // 适当调整标签位置
            this.scene.add(sprite);
            sprite.scale.set(30,30,30);

            // 为每个传感器的几何体赋予唯一的ID
            let elementIDS = [];
            let position = sensor.geometry.attributes.position;

            // 将当前的id赋值给每个顶点
            for (let index = 0; index < position.count; index++) {
                elementIDS.push(id);
            }
            sensor.geometry.setAttribute('elementID', new THREE.Int32BufferAttribute(elementIDS, 1)); // 为每个顶点设置唯一ID
            sensor['elementID'] = id; // 给传感器对象本身赋ID

            // 将传感器对象存入 map 中
            this.sensorMap.set(id, sensor);
            this.sensorLabelSprites.push(sprite);
            // 递增ID，以便下一个传感器使用
            id++;
            }
    }
    private initTemperature() {
        let id = 1101;
        // 循环创建10个传感器
        for (let i = 0; i < 10; i++) {
            // 为每个传感器创建独立的几何体
            const sensorGeometry = new THREE.SphereGeometry(3, 32, 32); // 创建一个新的几何体，避免共用
            let sensorMaterial;
            if (id === 1101) {
                sensorMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 }); // 颜色为红色
            } else {
                sensorMaterial = MaterialData.pickMaterial; // 其他传感器使用默认材质
            }

            let sensor = new THREE.Mesh(sensorGeometry, sensorMaterial);

            // 设置每个传感器的位置
            sensor.position.set(-1.5 + i * 30, 50, 0);
            this.obj.add(sensor);

            // 创建和定位标签（sprite）
            const sprite = this.createSprite(`Sensor ${i + 1}`, '#ff0000'); // 创建标签
            sprite.position.copy(sensor.position);
            sprite.position.z += 30; // 适当调整标签位置
            this.scene.add(sprite);
            sprite.scale.set(30,30,30);

            // 为每个传感器的几何体赋予唯一的ID
            let elementIDS = [];
            let position = sensor.geometry.attributes.position;

            // 将当前的id赋值给每个顶点
            for (let index = 0; index < position.count; index++) {
                elementIDS.push(id);
            }
            sensor.geometry.setAttribute('elementID', new THREE.Int32BufferAttribute(elementIDS, 1)); // 为每个顶点设置唯一ID
            sensor['elementID'] = id; // 给传感器对象本身赋ID

            // 将传感器对象存入 map 中
            this.sensorMap.set(id, sensor);
            this.sensorLabelSprites.push(sprite);
            // 递增ID，以便下一个传感器使用
            id++;
        }
    }

    private initDisplacement() {
        let id = 1101;
        // 循环创建10个传感器
        for (let i = 0; i < 10; i++) {
            // 为每个传感器创建独立的几何体
            const sensorGeometry = new THREE.SphereGeometry(3, 32, 32); // 创建一个新的几何体，避免共用
            let sensorMaterial;
            if (id === 1101) {
                sensorMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 }); // 颜色为红色
            } else {
                sensorMaterial = MaterialData.pickMaterial; // 其他传感器使用默认材质
            }

            let sensor = new THREE.Mesh(sensorGeometry, sensorMaterial);

            // 设置每个传感器的位置
            sensor.position.set(-100.5 + i * 30, 50, 0);
            this.obj.add(sensor);

            // 创建和定位标签（sprite）
            const sprite = this.createSprite(`Sensor ${i + 1}`, '#ff0000'); // 创建标签
            sprite.position.copy(sensor.position);
            sprite.position.z += 30; // 适当调整标签位置
            this.scene.add(sprite);
            sprite.scale.set(30,30,30);

            // 为每个传感器的几何体赋予唯一的ID
            let elementIDS = [];
            let position = sensor.geometry.attributes.position;

            // 将当前的id赋值给每个顶点
            for (let index = 0; index < position.count; index++) {
                elementIDS.push(id);
            }
            sensor.geometry.setAttribute('elementID', new THREE.Int32BufferAttribute(elementIDS, 1)); // 为每个顶点设置唯一ID
            sensor['elementID'] = id; // 给传感器对象本身赋ID

            // 将传感器对象存入 map 中
            this.sensorMap.set(id, sensor);
            this.sensorLabelSprites.push(sprite);
            // 递增ID，以便下一个传感器使用
            id++;
        }
    }

    private sensorMap = new Map<number, THREE.Mesh>();

    // GPU Timer Query
    private _gpuTimerExt: any = null;
    private _pendingGpuQuery: WebGLQuery | null = null;
    /**
     * 场景
     */
    private initScene() {
        this.scene = new THREE.Scene();
        this.obj = new THREE.Object3D();
        this.obj["overrideMaterial"] = null
        this.scene.add(this.obj);
        // const axesHelper = new THREE.AxesHelper(50);
        // this.scene.add(axesHelper);
    }

    public getSensorMap(){
        return this.sensorMap;
    }

    public getScene():  THREE.Scene {
        return this.scene; // 提供一个方法来访问 scene
    }

    private createSprite(text, color) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        context.font = 'Bold 30px Arial';
        context.fillStyle = color;
        context.textAlign = 'center';
        context.fillText(text, canvas.width / 2, canvas.height / 2);

        const texture = new THREE.Texture(canvas);
        texture.needsUpdate = true;

        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.scale.set(0.3,0.3,0.3); // 设置标签尺寸

        return sprite;
    }

    public setLatitudeAndLongitude(latitude: number=39.9072, longitude: number=116.3914) {
        let coords = UnitsUtils.datumsToSpherical(latitude, longitude);
        this.flyTo(coords.x,100,-coords.y,coords.x,0,-coords.y)
    }

    /**
     *  初始化相机
     */
    public initCamera(orthogonal: boolean) {
        let aspect = this.goldenContainer.clientWidth / this.goldenContainer.clientHeight;
        if (orthogonal) {
            if (this._orthographicCamera == null) {
                const width = this.goldenContainer.clientWidth;
                const height = width / aspect
                this._orthographicCamera = new THREE.OrthographicCamera(
                    -width / 2, width / 2, height / 2, -height / 2,0.1, 10000);
            }
            this._curCamera = this._orthographicCamera
        }
        else {
            if (this._perspectiveCamera == null) {
                this._perspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 1e12);
                this._perspectiveCamera.aspect = aspect

            }
            this._curCamera = this._perspectiveCamera
        }
        //this._curCamera.up = new THREE.Vector3(0, 0, 1);
        this._curCamera.position.set(100, 0, 0);
        this.scene.add(this._curCamera);
    }



    // private setModelUpAxis(upAxis) {

    //     if (upAxis == true) {
    //         this.camera.up = new THREE.Vector3(0, 0, 1);
    //     } else {
    //         this.camera.up = new THREE.Vector3(0, 1, 0);
    //     }
    // }

    /**
     *  初始渲染器
     */
    private initRenderer() {
        //curCanvas = document.createElement('canvas');
        // this.goldenContainer.getElement().get(0).appendChild(curCanvas);
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true // true/false 表示是否保存绘图缓冲
            //logarithmicDepthBuffer: true
        });
        //this.renderer.useLegacyLights = false;
        // this.renderer.autoClear = false;
        this.renderer.setSize(this.goldenContainer.clientWidth, this.goldenContainer.clientHeight);
        this.goldenContainer.appendChild(this.renderer.domElement)
        //背景色
        this.renderer.setClearColor(0x191919);
        //屏幕物理像素和px比率
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.toneMapping = THREE.LinearToneMapping; //线性色调映射，是一种简单的线性缩放算法，适用于大部分场景。
        //this.renderer.toneMapping =THREE.ACESFilmicToneMapping;//ACES Filmic色调映射，基于电影工业标准的色调映射算法，提供了良好的整体亮度和色调控制。
        //this.renderer.useLegacyLights = false;
        //this.renderer.outputEncoding =THREE.LogLuvEncoding;
        //物理灯光
        //this.renderer.physicallyCorrectLights = true;
        //阴影
        //  this.renderer.shadowMap.enabled = true;
        //  this.renderer.shadowMap.type =THREE.PCFSoftShadowMap;
        //this.renderer.gammaOutput = true;

        // 禁止自动重置 renderer.info，改为手动重置以正确累计 EffectComposer 所有 pass 的 draw calls
        this.renderer.info.autoReset = false;

        // 初始化 GPU Timer Query 扩展
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        if (gl.getExtension) {
            this._gpuTimerExt = gl.getExtension('EXT_disjoint_timer_query_webgl2');
            renderStatsMetrics.gpuAvailable = !!this._gpuTimerExt;
        }
    }

    public initCss2dRenderer() {
        if (!this.css2dRenderer) {
            this.css2dRenderer = new CSS2DRenderer();
            this.css2dRenderer.setSize(this.goldenContainer.clientWidth, this.goldenContainer.clientHeight);
            this.goldenContainer.appendChild(this.css2dRenderer.domElement);
            this.css2dRenderer.domElement.style.position = "absolute"
            this.css2dRenderer.domElement.style.top = "0px"
            this.css2dRenderer.domElement.style.left = "0px"
            this.css2dRenderer.domElement.style.pointerEvents = "none"
        }

    }

    private initGPURenderer() {
        //this.pickingScene = new THREE.Scene();
        //一像素
        this.pickingTexture = new THREE.WebGLRenderTarget(1, 1);
    }


    public ambientLight: THREE.AmbientLight
    public directionalLight: THREE.DirectionalLight
    private initLight() {

        if (this.ambientLight == null) {
            this.ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
        }
        this._curCamera.add(this.ambientLight);
        if (this.directionalLight == null) {
            this.directionalLight = new THREE.DirectionalLight(0xffffff, 0.8 * Math.PI);
            this.directionalLight.position.set(0.5, 0, 0.866);
        }
        this._curCamera.add(this.directionalLight);

        // let light2 = new THREE.DirectionalLight(0xffffff, 0.8 );
        // light2.position.set(200, 200, 200); // ~60º
        // light2 .castShadow=true
        // this.scene.add( light2 );


        // let directionalLightHelper=new THREE.DirectionalLightHelper(light2,5,0xff0000)
        // this.scene.add(directionalLightHelper)


        // let hemisphereLight = new THREE.HemisphereLight(0xffffff, 0xdddddd, 0.5);
        // hemisphereLight.position.set(0, 300, 0);
        // this.scene.add(hemisphereLight);

        // let hemisphereLightHelper=new THREE.HemisphereLightHelper(hemisphereLight,200)
        // this.scene.add(hemisphereLightHelper)

        // const directional_light = new THREE.DirectionalLight(0xffffff, 1);
        // directional_light.position.set(0, 1, 0);
        // directional_light.castShadow = true;
        // this.scene.add(directional_light);

        // directional_light.shadow.mapSize.width = 512 * 2;
        // directional_light.shadow.mapSize.height = 512 * 2;
        // directional_light.shadow.bias = 0.05;
        // directional_light.shadow.normalBias = 0.05;
        // directional_light.shadow._curCamera.near = 0.5;
        // directional_light.shadow._curCamera.far = 500;
    }

    /**
     * 控制器
     */
    private initControls() {
        // if( this.controls)
        // {
        //     this.controls.dispose()
        // }
        // this.controls = new CameraControls(this._curCamera, this.renderer.domElement);
        // //this.controls .mouseButtons.right = CameraControls.ACTION.OFFSET;
        // this.controls.mouseButtons.right = CameraControls.ACTION.ROTATE;
        // // this.controls.mouseButtons.left = CameraControls.ACTION.OFFSET;
        // this.controls.mouseButtons.left = CameraControls.ACTION.TRUCK;
        // // this.controls.mouseButtons.wheel = CameraControls.ACTION.ZOOM;
        // this.controls.dollySpeed = 0.5//滚动速度
		// // this.controls.verticalDragToForward = true
		// // this.controls.touches.one = CameraControls.ACTION.TOUCH_TRUCK;
		// // this.controls.touches.two = CameraControls.ACTION.TOUCH_DOLLY_ROTATE;
        // // // this.controls.dollyToOrbitPoint = true//围绕控制的缩放
        // // this.controls.dollyToCursor = true //围绕鼠标的缩放
        // this.controls.addEventListener('control', () => {
        //     this.enableRender()
        // })
        if( this.controls)
        {
            this.controls.dispose()
        }
        this.controls = new CameraControls(this._curCamera, this.renderer.domElement);
        //this.controls .mouseButtons.right = CameraControls.ACTION.OFFSET;
        this.controls.mouseButtons.left = CameraControls.ACTION.ROTATE;
        // this.controls.mouseButtons.left = CameraControls.ACTION.OFFSET;
        this.controls.mouseButtons.right = CameraControls.ACTION.TRUCK;
        // this.controls.mouseButtons.wheel = CameraControls.ACTION.ZOOM;
        this.controls.dollySpeed = 0.5//滚动速度
		// this.controls.verticalDragToForward = true
		// this.controls.touches.one = CameraControls.ACTION.TOUCH_TRUCK;
		// this.controls.touches.two = CameraControls.ACTION.TOUCH_DOLLY_ROTATE;
        // // this.controls.dollyToOrbitPoint = true//围绕控制的缩放
        // this.controls.dollyToCursor = true //围绕鼠标的缩放
        this.controls.addEventListener('control', () => {
            this.enableRender()
            // 相机变化时触发视锥引导预取
            PropertyCacheService.getInstance().onCameraChange();
        })
    }



    /**
     * 后处理
     */
    public initComposer() {
        if (this.composer == null) {
            this.composer = new EffectComposer(this.renderer);
            //渲染
            this.renderPass = new RenderPass(this.scene, this._curCamera);
            this.composer.addPass(this.renderPass);

            // 色彩空间矫正
            const gammaCorrectionShader = new ShaderPass(GammaCorrectionShader);
            gammaCorrectionShader.uniforms["tDiffuse"].value=-1
            //外边框
            this.composer.addPass(gammaCorrectionShader);
            this.outlinePass = new OutlinePass(new THREE.Vector2(this.goldenContainer.clientWidth, this.goldenContainer.clientHeight), this.scene, this._curCamera);
            this.outlinePass.visibleEdgeColor.set('#eb7812')
            this.outlinePass.hiddenEdgeColor.set('#eb7812')
            this.outlinePass.edgeStrength = 3
            this.outlinePass.edgeThickness = 1
            this.outlinePass.pulsePeriod = 0 // 0: don't pulse
            this.outlinePass.edgeGlow = 0

            this.composer.addPass(this.outlinePass);

            //抗锯齿
            this.effectFXAA = new ShaderPass(FXAAShader);
            let pixelRatio = this.renderer.getPixelRatio();

            this.effectFXAA.uniforms['resolution'].value.set(1 / (this.goldenContainer.clientWidth * pixelRatio), (1 / this.goldenContainer.clientHeight * pixelRatio));
            this.composer.addPass(this.effectFXAA);
        }
    }

    /**
     * 渲染
     */
    public render() {

        if( this.onBeforeRender)
        {
            this.onBeforeRender()
        }


        for (const iterator of this.mapModels.values()) {
            if (iterator.tile) {
                iterator.tile.update();
            }
        }



        // this.renderer.clear()
        // //this.renderer.autoClear = false;
        // this.renderer.setViewport(0, 0, this.goldenContainer.clientWidth,  this.goldenContainer.clientHeight);

        // (this.renderer as any).render(this.scene, this._curCamera,this.progressive);




        this.renderer.clear()

        //this.scene.overrideMaterial=MaterialData.depthMaterial;

        //this.renderer.autoClear = false;
        //this.renderer.setViewport(0, 0, this.goldenContainer.clientWidth,  this.goldenContainer.clientHeight);

        //(this.renderer as any).render(this.scene, this._curCamera,this.progressive);
        this.renderer.setRenderTarget(null);
        this.renderer.setViewport(0, 0, this.goldenContainer.clientWidth, this.goldenContainer.clientHeight);
        // this.renderer["progressive"]=this.progressive
        if (this.composer&&this.progressive==false) {
            this.renderPass["progressive"]=this.progressive
            this.composer.render()
        }
        else {
            if(this.progressive&&this.renderer.toneMappingExposure==0)
            {
                this.renderer.toneMappingExposure = 1
            }
            (this.renderer as any).render(this.scene, this._curCamera,this.progressive);
        }

        if (this.css2dRenderer) {
            this.css2dRenderer.render(this.scene, this.camera);
        }

        // this.viewCube.render()
        //console.log(this.controls["_target"])
        //复制主场景相机的信息，位置，四元数等
        // this.viewCube.cameraOrtho.position.copy(this.controls.getPosition());
        // this.viewCube.cameraOrtho.position.sub( this.controls.getTarget());
        // this.viewCube.cameraOrtho.lookAt(this.scene.position);
        // let dir= this.viewCube.cameraOrtho.position.normalize();
        // this.viewCube.cameraOrtho.position.x=dir.x*50;
        // this.viewCube.cameraOrtho.position.y=dir.y*50;
        // this.viewCube.cameraOrtho.position.z=dir.z*50;
        // this.renderer.setViewport(this.goldenContainer.clientWidth-170,this.goldenContainer.clientHeight-170, 120, 120)
        // this.renderer.render(this.viewCube.sceneOrtho, this.viewCube.cameraOrtho);
        // this.controls.update();
    }


    public clearModel() {
        for (const iterator of this.mapModels.values()) {
            iterator.clear()
        }
        this.mapModels.clear();
        ProjectViewComponent.ModelData.value = []
        ProjectViewComponent.SpaceTreeCheckIDs.value = []
        ProjectViewComponent.SpaceTreeExpandedIDs.value = []

        this.pathAnimations = []
        this.curPathAnimation = null

    }





    private initStats() {
        if(this.route.path == '/model'){
            this.stats = new Stats();
            this.stats.showPanel(0);
            this.stats.dom.style.position = 'absolute';
            this.stats.dom.style.top = '0px';
            this.stats.dom.style.right = '0px';
            this.stats.dom.style.bottom = null;
            this.stats.dom.style.left = null;
            this.goldenContainer.appendChild(this.stats.dom);
        }else{
        }
    }


	public alwaysRender=false
    private animate = () => {
        requestAnimationFrame(this.animate)

        // 检查上一帧的 GPU Query 结果
        this._checkGpuQuery();

        let didRender = false;

        if(this.alwaysRender){
        	this._renderWithMetrics();
        	didRender = true;
        }else if (this.autoRender) {
            const updated = this.controls.update();
            if (updated) {
                this._renderWithMetrics();
                didRender = true;
                if(this.progressive)
                {
                    this.render();
                }
            }
        }
        else {
            if (this.renderEnabled) {
                this._renderWithMetrics();
                didRender = true;
                if(this.progressive)
                {
                    this.render();
                }
                this.renderEnabled = false;
            }
        }

        if (didRender) {
            renderStatsMetrics.drawCalls = this.renderer.info.render.calls;
        }

        this.stats?.update();
    }

    /** 带 CPU/GPU 计时的渲染 */
    private _renderWithMetrics() {
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        let gpuQuery: WebGLQuery | null = null;

        // 开始 GPU Timer Query
        if (this._gpuTimerExt && !this._pendingGpuQuery) {
            gpuQuery = gl.createQuery();
            gl.beginQuery(this._gpuTimerExt.TIME_ELAPSED_EXT, gpuQuery);
        }

        // CPU 计时
        const cpuStart = performance.now();
        this.renderer.info.reset();
        this.render();
        const cpuEnd = performance.now();
        renderStatsMetrics.cpuFrame = +(cpuEnd - cpuStart).toFixed(2);

        // 结束 GPU Timer Query
        if (gpuQuery) {
            gl.endQuery(this._gpuTimerExt.TIME_ELAPSED_EXT);
            this._pendingGpuQuery = gpuQuery;
        }
    }

    /** 检查上一帧的 GPU Query 结果 */
    private _checkGpuQuery() {
        if (!this._pendingGpuQuery || !this._gpuTimerExt) return;
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        const available = gl.getQueryParameter(this._pendingGpuQuery, gl.QUERY_RESULT_AVAILABLE);
        if (available) {
            const disjoint = gl.getParameter(this._gpuTimerExt.GPU_DISJOINT_EXT);
            if (!disjoint) {
                const gpuTimeNs = gl.getQueryParameter(this._pendingGpuQuery, gl.QUERY_RESULT);
                renderStatsMetrics.gpuFrame = +(gpuTimeNs / 1e6).toFixed(2);
            }
            gl.deleteQuery(this._pendingGpuQuery);
            this._pendingGpuQuery = null;
        }
    }

    private moveTo(x: number, y: number, z: number) {
        this.controls.moveTo(x, y, z)
        this.controls.polarAngle = Math.PI / 4
        this.controls.azimuthAngle = 2 * Math.PI
        this.showPoint(x, y, z)
        this.controls.update()

    }

    public setOrbitPoint(x: number, y: number, z: number) {
        // this.controls.setOrbitPoint(x, y, z)
        // this.showPoint(x, y, z)
        // this.controls.update()
    }



    public homeTarget: THREE.Vector3
    public homePosition: THREE.Vector3
    public setCameraByBox(box: THREE.Box3) {
        //计算相机位置
        let center = new THREE.Vector3((box.max.x + box.min.x) / 2, (box.max.y + box.min.y) / 2, (box.max.z + box.min.z) / 2);
        this.controls.fitToBox(box, false, {
            cover: false,
            paddingLeft: 0,
            paddingRight: 0,
            paddingBottom: 0,
            paddingTop: 0
        })
        this.moveTo(center.x, center.y, center.z)
        this.enableRender()
        //this.homeBoxData=this.controls.toJSON()
        this.homeTarget = this.controls.getTarget()
        this.homePosition = this.controls.getPosition()
    }

    public setCameraByBoxAndRotateTo(box: THREE.Box3, azimuthAngle: number=this.controls.azimuthAngle, polarAngle: number=this.controls.polarAngle) {
        //计算相机位置
        let center = new THREE.Vector3((box.max.x + box.min.x) / 2, (box.max.y + box.min.y) / 2, (box.max.z + box.min.z) / 2);
        this.controls.enabled = false;
        this.autoRender = true
        const promises: Promise<any>[] = [];
        //求出最近位置,将两个视图直接夹角控制在-pi到PI
        let angle_x = (this.controls.azimuthAngle - azimuthAngle) % (Math.PI * 2);
        angle_x = Math.atan2(Math.sin(angle_x), Math.cos(angle_x));
        azimuthAngle = this.controls.azimuthAngle - angle_x;
        let angle_z = (this.controls.polarAngle - polarAngle) % (Math.PI * 2);
        angle_z = Math.atan2(Math.sin(angle_z), Math.cos(angle_z));
        polarAngle = this.controls.polarAngle - angle_z;
        let fitToBox = this.controls.fitToBox(box, true, {
            cover: false,
            paddingLeft: 0,
            paddingRight: 0,
            paddingBottom: 0,
            paddingTop: 0
        })
        promises.push(fitToBox)
        let moveTo = this.controls.moveTo(center.x, center.y, center.z, true)
        promises.push(moveTo)
        let rotateTo = this.controls.rotateTo(azimuthAngle, polarAngle, true)
        promises.push(rotateTo)
        Promise.all(promises).then(() => {
            this.autoRender = false
            this.controls.enabled = true;
            this.homeTarget = this.controls.getTarget()
            this.homePosition = this.controls.getPosition()
        })
    }


    private mesh: THREE.Mesh;

    public showPoint(x: number, y: number, z: number) {
        // if(this.mesh==null)
        // {
        //     this.mesh = new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
        //     this.scene.add(this.mesh);
        // }
        // this.mesh.position.set(x,y,z)
    }


    public showBox3(box: THREE.Box3) {
        let testBoxHelper = new THREE.Box3Helper(box);
        this.scene.add(testBoxHelper)
    }


    public clearObject() {
        this.obj.clear();
    }


    public getIntersect(event): THREE.Vector3 {
        return this.raycaster.getIntersect(event)
    }


    public enableRender() {
        this.renderEnabled = true;
    }

    private route = useRoute();

    private initBackground() {

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        canvas.width = 512;
        canvas.height = 512;

        // 创建渐变
        const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, '#70b2e2'); // 天蓝色
        gradient.addColorStop(1, '#6f6d6d'); // 白色

        context.fillStyle = gradient;
        context.fillRect(0, 0, canvas.width, canvas.height);

        // 创建纹理
        const texture = new THREE.CanvasTexture(canvas);
        this.scene.background = texture

        // fetch("./hdr/hdr.json").then((response) => {
        //     return response.json();
        // }).then((datas) => {
        //     this.initEnvironment(datas[0])
        // })

        if (this.pmremGenerator == null) {
            this.pmremGenerator = new PMREMGenerator(this.renderer);
            this.pmremGenerator.compileEquirectangularShader();
        }
        this.envMap= this.pmremGenerator.fromScene(new RoomEnvironment()).texture;
        this.scene.environment = this.envMap
        this.renderer.toneMappingExposure = 0;
    }


    public initEnvironment(data: HDRData): Promise<boolean> {

        if (!data.hdrUrl)
        {
            // return Promise.resolve(null);
            this.envMap= this.pmremGenerator.fromScene(new RoomEnvironment()).texture;
            this.scene.environment = this.envMap
            return Promise.resolve(null);
        }

        let fileType = data.hdrUrl.split(".").pop().toLowerCase();

        console.log(fileType)

        if (this.pmremGenerator == null) {
            this.pmremGenerator = new PMREMGenerator(this.renderer);
            this.pmremGenerator.compileEquirectangularShader();
        }
        return new Promise((resolve, reject) => {

            let load: THREE.DataTextureLoader
            if (fileType == "hdr") {
                load = new RGBELoader()
            }
            else if (fileType == "exr") {
                load = new EXRLoader()
            }
            else {
                return;
            }
            load.load(data.hdrUrl, (texture) => {
                if( this.envMap) this.envMap.dispose()
                let envMap = this.pmremGenerator.fromEquirectangular(texture).texture;

                // this.scene.environment = envMap;
                // this.scene.background = envMap;
                // this.scene.traverse(node => {
                // 	if (node instanceof Mesh) {
                // 		(node as any)._visibleWas = node.visible
                // 		node.visible = false
                // 	}
                // })
                // const cubeRenderTarget = new WebGLCubeRenderTarget(256)
                // cubeRenderTarget.texture.type = HalfFloatType
                // const cubeCamera = new CubeCamera(this.camera.near, this.camera.far, cubeRenderTarget)
                // // // the magic assuming Object3D.DEFAULT_UP.set(0, 0, 1) was set
                // cubeCamera.rotation.set(degToRad(-90),0, 0)
                // cubeCamera.update(this.renderer,this. scene)
                // // // Toggle visibility back
                // this.scene.traverse(node => {
                // 	if (node instanceof Mesh) {
                // 		node.visible = (node as any)._visibleWas
                // 		delete (node as any)._visibleWas
                // 	}
                // })



                // this.envMap= cubeCamera.renderTarget.texture
                // envMap.dispose()
                // this. scene.background =  null
                // this. scene.environment = null
                // //this.scene.environment.userData = {id:data.id,previewPath:data.previewUrl}
                // texture.mapping = THREE.EquirectangularReflectionMapping; // 设置映射类型

                this.envMap=envMap

                this.pmremGenerator.dispose();
                if (this._showEnvironment) {
                    this.scene.environment = this.envMap;
                    this.scene.environment.userData = {id:data.id,previewPath:data.previewUrl}
                }
                if (this._showBackground) {
                    this.scene.background = this.envMap;
                }
                this.enableRender()
                resolve(true);
            }, undefined, reject);
        });
    }



    private _showEnvironment: boolean = true;
    public set showEnvironment(value: boolean) {
        if (this._showEnvironment == value) return;
        this._showEnvironment = value;
        if (value && this.envMap) {
            this.scene.environment = this.envMap;
        }
        else {
            this.scene.environment = null;
        }
        this.enableRender()
    }
    public get showEnvironment():boolean
    {
        return this._showEnvironment
    }

    private _showBackground: boolean = false;
    public set showBackground(value: boolean) {
        if (this._showBackground == value) return;
        this._showBackground = value;
        if (value && this.envMap) {
            this.scene.background = this.envMap;

        }
        else {
            this.scene.background = this._backgroundColor;
        }
        this.enableRender()
    }
    public get showBackground():boolean
    {
            return this._showBackground
    }


    public newCapture() {
        if (this.curPathAnimation == null) {
            this.curPathAnimation = new PathAnimation(this.controls);
            //this.curPathAnimation.name='动画'+ this.pathAnimations.length
            this.pathAnimations.push(this.curPathAnimation)
            //this.curVideoGUI=this.videoGUI.addFolder('动画'+ this.pathAnimations.length)
        }
    }

    public capture() {
        this.newCapture();
        let duration = 1
        let obj = {
            index: this.curPathAnimation.paths.length,
            pathIndex: this.pathAnimations.length - 1,
            动画时间: duration,
            播放: () => {
                this.pathAnimations[obj.pathIndex].play(obj.index)
            }
        };
        // this.curVideoGUI.add(obj, '动画时间', 1, 10).onChange((value) => {
        //     this.pathAnimations[obj.pathIndex].paths[obj.index].duration = value
        // });
        let imgData = this.renderer.domElement.toDataURL("image/jpeg");
        //this.curVideoGUI.add(obj, '播放');
        this.curPathAnimation.paths.push({
            position: this.controls.getPosition().clone(),
            target: this.controls.getTarget().clone(),
            duration: duration,
            url: imgData
        })
    }



    public captureFinish() {
        this.curPathAnimation = null
        //this.curVideoGUI=null
    }


    public flyTo(positionX: number, positionY: number, positionZ: number,
        targetX: number, targetY: number, targetZ: number,) {

        this.controls.restThreshold = 0.1
        this.controls.enabled = false;
        this.autoRender = true
        this.controls.setLookAt(positionX, positionY, positionZ, targetX, targetY, targetZ, true).then(() => {
            this.autoRender = false
            this.controls.enabled = true;
        })
    }

    public rotateTo(azimuthAngle: number, polarAngle: number) {
        this.controls.enabled = false;
        this.autoRender = true
        this.controls.rotateTo(azimuthAngle, polarAngle,true).then(() => {
            this.autoRender = false
            this.controls.enabled = true;
        })
    }



    public setSection(value: Boolean) {
        if (this.section == null) {
            let boxHelper = new THREE.BoxHelper(this.obj);
            boxHelper.geometry.computeBoundingBox();
            this.section = new ObjectsBoxSection(boxHelper.geometry.boundingBox, this.obj, this._curCamera, this.renderer, this.controls, this.goldenContainer);
        }
        if (value) {
            //this.section.resBox();
            this.section.open();
        }
        else {
            this.section.close();
            this.section = null;
        }
        this.render();
    }




    public setOutlinePass(objs: THREE.Object3D[]) {
        this.initComposer();
        if (objs) {
            this.outlinePass.selectedObjects = objs;
        }
        else {
            this.outlinePass.selectedObjects = [];
        }
        this.enableRender()
    }




    public getEmviormentParameter(name: string): number {
        return MyMeshStandardMaterial.enhanceShaderLightingParams[name]
    }

    public setEmviormentParameter(name: string, value: number) {
        this.obj.traverse((child: any) => {
            if (["Mesh"].includes(child.type)) {
                if (child.material.shader) {
                    child.material.shader.uniforms[name].value = value;
                }
            }
        });
        MyMeshStandardMaterial.enhanceShaderLightingParams[name] = value
        this.enableRender()
    }

    public saveEmviorment() {

        let data = {
            emviormentData: {},
            lightsData: {},
        }
        if (this.scene.environment && this.scene.environment.userData) {
            data.emviormentData["hdrID"] = this.scene.environment.userData.id
        }
        data.emviormentData["showEnvironment"] = this._showEnvironment
        data.emviormentData["showBackground"] = this._showBackground
        for (const key in MyMeshStandardMaterial.enhanceShaderLightingParams) {
            const value = MyMeshStandardMaterial.enhanceShaderLightingParams[key];
            if (typeof (value) == "number") {
                data.emviormentData[key] = value
            }
        }
        data.lightsData["ambientLight"] = {}
        data.lightsData["ambientLight"].color = this.ambientLight.color.getHex()
        data.lightsData["ambientLight"].intensity = this.ambientLight.intensity

        data.lightsData["directionalLight"] = {}
        data.lightsData["directionalLight"].color = this.directionalLight.color.getHex()
        data.lightsData["directionalLight"].intensity = this.directionalLight.intensity
        return data;
    }

    public openEmviorment(data) {


        if (data.emviormentData["hdrID"]) {
            MateriaUtils.getHDRDataById(data.emviormentData["hdrID"]).then((hdrData) => {
                if (hdrData) {
                    this.initEnvironment(hdrData)
                }
            })

        }
        this.showEnvironment=data.emviormentData["showEnvironment"]
        this.showBackground=data.emviormentData["showBackground"]
        for (const key in data.emviormentData) {
            const value = MyMeshStandardMaterial.enhanceShaderLightingParams[key];
            if (value != null) {
                MyMeshStandardMaterial.enhanceShaderLightingParams[key] = data.emviormentData[key]
                this.setEmviormentParameter(key, data.emviormentData[key])
            }
        }
        console.log(MyMeshStandardMaterial.enhanceShaderLightingParams)
        this.ambientLight.color.setHex(data.lightsData["ambientLight"].color)
        this.ambientLight.intensity = data.lightsData["ambientLight"].intensity

        this.directionalLight.color.setHex(data.lightsData["directionalLight"].color)
        this.directionalLight.intensity = data.lightsData["directionalLight"].intensity
        this.enableRender();
        return JSON.stringify(data);
    }


    public showShadow(value: boolean) {

        this.renderer.shadowMap.enabled = value;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.obj.children.forEach(object => {
            //const object = this.scene.getObjectByProperty("uuid", uuid);
            object && object.traverse((child: any) => {
                if (["Mesh", "LineSegments"].includes(child.type)) {
                    child.castShadow = value
                    child.receiveShadow = value
                }
            });
        });
        this.initComposer();
        this.enableRender()
    }

    public setOrthogonal(isOrthogonal: boolean) {
        let oldFar=this._perspectiveCamera.far
        this._perspectiveCamera.far=10000
        const p = this._curCamera.position.clone();
        const rotation = this._curCamera.rotation.clone();
        let json = this.controls.toJSON();
        let azimuthAngle=this.controls.azimuthAngle
        let polarAngle=this.controls.polarAngle
        this.scene.remove(this._curCamera);
        this._curCamera.remove(this.directionalLight);
        this._curCamera.remove(this.ambientLight);
        this.initCamera(isOrthogonal)
        if (isOrthogonal) {

            this.setPerCameraToOrthCamera();
        }
        this._curCamera.position.set(p.x, p.y, p.z);
        this._curCamera.rotation.set(rotation.x, rotation.y, rotation.z);
        this._curCamera.lookAt(this.scene.position);
        this._curCamera.updateProjectionMatrix()
        this.initLight()
        this.initControls()
        this.controls.fromJSON(json);

        this.controls.azimuthAngle=azimuthAngle;
        this.controls.polarAngle=polarAngle;

        this.controls.update();
        if (this.renderPass) {
            this.renderPass.camera = this._curCamera;
        }
        if (this.outlinePass) {
            this.outlinePass.renderCamera = this._curCamera;
        }

        if( this.viewCube )
        {
            this.viewCube.controls= this.controls
        }
        //this.transform_controls.camera=this._curCamera;
        this._perspectiveCamera.far=oldFar
        this.enableRender()
    }


    //透视切换正交视角保持不变
    public setPerCameraToOrthCamera() {

        if (this._perspectiveCamera == null) {
            return null;
        }

        if (this._orthographicCamera == null) {
            return null;
        }

        //1.计算透视相机到场景 scene 的深度距离 depth
        let target = this.scene.position.clone();

        for (const iterator of this.mapModels.values()) {
            target.applyMatrix4(iterator.rootObject.matrix)
        }


        let camPos = this._perspectiveCamera.position.clone();
        let depth = camPos.sub(target).length();

        //2.得到透视相机的宽高比和垂直可视角度
        let aspect = this._perspectiveCamera.aspect;
        let fov = this._perspectiveCamera.fov;

        //3.根据上述变量计算正交投影相机的视口矩形
        let top_ortho = depth * Math.atan((Math.PI / 180) * (fov) / 2);
        let right_ortho = top_ortho * aspect;
        let bottom_ortho = - top_ortho;
        let left_ortho = - right_ortho;


        //4.最后创建正交投影相机
        let near = this._perspectiveCamera.near;
        let far = this._perspectiveCamera.far;
        this._orthographicCamera.left = left_ortho
        this._orthographicCamera.right = right_ortho
        this._orthographicCamera.top = top_ortho
        this._orthographicCamera.bottom = bottom_ortho
        this._orthographicCamera.near = near
        this._orthographicCamera.far = far

        this._orthographicWidth =right_ortho
    }

    public get backgroundColor():THREE.Color
    {
        return this._backgroundColor
    }

    public set backgroundColor(value:THREE.Color)
    {
        this.backgroundColor.set(value);
        this.enableRender();
    }


    private _mapScene:THREE.Object3D
     /**
     * 初始化地图服务
     * ..param hdrUrl
     */
     private initMapServer(hdrUrl?: string) {
        if (this._mapScene == null) {
            //必应地图服务
            let provider = new BingMapsProvider('', BingMapsProvider.AERIAL);  // 必应地图的 API 密钥,第二个参数是一个常量，指定地图的类型
            let map = new MapView(MapView.PLANAR, provider);
            map.matrixAutoUpdate = true
            map.updateMatrixWorld(true);
            this._mapScene=new THREE.Object3D();
            this._mapScene.add(map)
            this.initSky()
            this.scene.add(this._mapScene);
        }

    }
    private initSky() {
        // Add Sky
        let sky = new Sky();
        sky.scale.setScalar(1e8);
        let effectController = {
            turbidity: 0,  // 污浊度，影响天空的颜色和模糊度
            rayleigh: 0.2,  // Rayleigh 散射系数，影响天空的蓝色程度
            mieCoefficient: 0.005,  // Mie 散射系数，影响光的散射和天空的模糊效果
            mieDirectionalG: 0.7,  // 控制 Mie 散射的方向性
            inclination: 0.2,  // 太阳的倾斜角度，影响太阳在天空中的高度
            azimuth: 0.25,  // 太阳的方位角，影响太阳在天空中的水平位置
            exposure: 0.5  // 曝光量，影响场景的亮度
        };
        const uniforms = sky.material.uniforms;
        uniforms['turbidity'].value = effectController.turbidity;
        uniforms['rayleigh'].value = effectController.rayleigh;
        uniforms['mieCoefficient'].value = effectController.mieCoefficient;
        uniforms['mieDirectionalG'].value = effectController.mieDirectionalG;

        let theta = Math.PI * (effectController.inclination - 0.5);
        let phi = 2 * Math.PI * (effectController.azimuth - 0.5);

        let sun = new THREE.Vector3();
        sun.x = Math.cos(phi);
        sun.y = Math.sin(phi) * Math.sin(theta);
        sun.z = Math.sin(phi) * Math.cos(theta);
        uniforms['sunPosition'].value.copy(sun);
        this._mapScene.add(sky);
    }


    private _showMap: boolean = false;
    public get showMap(): boolean {
        return this._showMap
    }
    public set showMap(value: boolean) {
        this._showMap=value
        if (value) {
            if (this._mapScene == null) {
                this.initMapServer()
            }
            this.scene.add(this._mapScene);
        }
        else {
            if (this._mapScene) {
                this.scene.remove(this._mapScene);
            }
        }
        ToolBarComponent.component?.value?.showToolbar("显示地图", value)
        this.enableRender()
    }

}
