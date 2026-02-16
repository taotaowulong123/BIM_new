import { App } from "@/App";
import { Vector3 } from "three";
import { OperationBase } from "./OperationBase";
import { OperationType } from "./OperationType";
import { ThreeRuler } from "@/sence/ThreeRuler";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer";
import { KeyboardKeyHold } from "@/sence/controls/HoldEvent";
import { CameraControls } from "@/sence/controls/CameraControls";
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js';
import gsap from "gsap";
export class RoamOperation extends OperationBase {

    private keyDownEvent: any;

    private keyDownEvents: Map<string, KeyboardKeyHold>



    public curTarget: Vector3;
    public point: HTMLDivElement;
    public firstPersonSpeed: number = 0.005;



    public _collision = false;

    public get collision()
    {
        return this._collision
    }

    public set collision(value :boolean)
    {
        this._collision =value
    }


    // public collision = false;
    public gui:GUI;
    private _gravityCtrl: any;
    private _collisionCtrl: any;
    private _gravity = false
    private _gravityIng = false
    private pathAnimation: gsap.core.Tween;

    // 碰撞深度缓存：按方向名缓存结果，48ms 内复用，避免同帧多次 GPU 渲染
    private _depthCache = new Map<string, { depth: number, time: number }>();
    private _depthCacheTTL = 16; // ms（约 1 帧 @60fps）

    // 碰撞检测性能指标
    private _lastFrameTime = 0;



    constructor(route) {
        super(route)
        this.operationType = OperationType.Roam;
        this.keyDownEvent = this.onKeyDown2.bind(this)
    }

    /** 带缓存的碰撞深度查询，相同方向在 TTL 内复用结果 */
    private getCachedDepth(direction: string, azimuth: number | null, polar: number): number {
        const now = performance.now();
        const cached = this._depthCache.get(direction);
        if (cached && now - cached.time < this._depthCacheTTL) {
            return cached.depth;
        }
        const t0 = performance.now();
        const depth = App.scene.raycaster.getDepthByGPU(azimuth, polar);
        console.log(`[Collision] direction: ${direction}, delay: ${(performance.now() - t0).toFixed(2)}ms`);
        this._depthCache.set(direction, { depth, time: now });
        return depth;
    }

    public _oldfar:number;

    public _oldfov:number;
    public Enter(): void {
        this._oldfar=App.scene.camera.far

        App.scene.camera.far=10000;
        this.enter();
        this.selElemetByID(null);

        // 重置重力和碰撞状态及GUI
        this._gravity = false;
        this._gravityIng = false;
        this.isJumping = false;
        this._collision = false;
        if (this._gravityCtrl) this._gravityCtrl.setValue(false);
        if (this._collisionCtrl) this._collisionCtrl.setValue(false);

        this.setFirstPerson(true)

        this._oldfov=App.scene.camera["fov"]
        App.scene.onBeforeRender=()=>
        {
            if (!this._gravityIng && this._gravity) {
                this.gravity(true)
            }
        }

        console.log("进入漫游")
    }
    public Quit(): void {
        this.quit();
        // 关闭重力并终止正在执行的下落/跳跃动画
        this._gravity = false;
        this._gravityIng = false;
        this._collision = false;
        this.isJumping = false;
        if (this.pathAnimation) {
            this.pathAnimation.kill();
            this.pathAnimation = null;
        }
        App.scene.camera.far=this._oldfar;
        if(this._oldfov!==App.scene.camera["fov"])
        {
            App.scene.camera["fov"]=this._oldfov
            App.scene.raycaster.getDepthByGPU(null,0)
        }

        this.selElemetByID(null);
        this.setFirstPerson(false)
        App.scene.onBeforeRender=null
        console.log("退出漫游")
    }

    protected onMouseUp(event: MouseEvent) {
        super.onMouseUp(event)
    }


    protected onKeyDown(event) {
        if (event.code === 'Escape' || event.keyCode === 27) {
        }

    }

    public jumpWithGravity() {
        if (this.isJumping) return;
        this.isJumping = true;

        // 跳跃参数
        const jumpHeight = 1.0; // 跳跃高度（可调）
        const g = 9.8;
        const cameraControls = App.scene.controls;

        let startY = App.scene.camera.position.y;
        let peakY = startY + jumpHeight;

        let v0 = Math.sqrt(2 * g * jumpHeight); // 初速度
        let t_up = v0 / g;
        let t_down = t_up;
        let t_total = t_up + t_down;

        let animationProgress = { value: 0 };
        let source = this;

        if (this.pathAnimation) {
            this.pathAnimation.kill();
        }

        this.pathAnimation = gsap.to(animationProgress, {
            value: t_total,
            duration: t_total,
            ease: "linear",
            onUpdate() {
                let t = animationProgress.value;
                let newY;
                if (t <= t_up) {
                    newY = startY + v0 * t - 0.5 * g * t * t;
                } else {
                    let t2 = t - t_up;
                    newY = peakY - 0.5 * g * t2 * t2;
                }
                let delta = newY - App.scene.camera.position.y;

                // 上升阶段：检测天花板碰撞
                if (delta > 0 && source._collision) {
                    const ceilDepth = App.scene.raycaster.getDepthByGPU(null, 0);
                    if (ceilDepth !== -1 && ceilDepth <= delta + 0.05) {
                        // 撞到天花板，终止上升，开始下落
                        source.pathAnimation?.kill();
                        source._gravityIng = false;
                        source.isJumping = false;
                        if (source._gravity) source.gravity(true);
                        return;
                    }
                }

                cameraControls.elevate(delta, false);
                cameraControls.update();
                App.scene.enableRender();
            },
            onStart() {
                source._gravityIng = true;
                // cameraControls.enabled = false;
            },
            onComplete() {
                source._gravityIng = false;
                // cameraControls.enabled = true;
                source.isJumping = false;
                // 落地后触发一次gravity，确保紧贴地面
                source.gravity(true);
            }
        });
    }

    public setFirstPerson(value: boolean = true) {
        let controls=App.scene.controls
        if (value) {
            if (this.keyDownEvents == null) {
                let holdIntervalDelay = 16.666;
                this.keyDownEvents = new Map()
                this.keyDownEvents.set("KeyW", new KeyboardKeyHold("KeyW", holdIntervalDelay))
                this.keyDownEvents.set("KeyA", new KeyboardKeyHold("KeyA", holdIntervalDelay))
                this.keyDownEvents.set("KeyS", new KeyboardKeyHold("KeyS", holdIntervalDelay))
                this.keyDownEvents.set("KeyD", new KeyboardKeyHold("KeyD", holdIntervalDelay))
                this.keyDownEvents.set("Space", new KeyboardKeyHold("Space", holdIntervalDelay))
                this.keyDownEvents.set("ControlLeft", new KeyboardKeyHold("ControlLeft", holdIntervalDelay))
            }

            // 中间的红点
            // if (this.point == null) {
            //     this.point = document.createElement("div");
            //     this.point.style.position = "absolute"
            //     this.point.style.background = "#ff0000"
            //     this.point.style.top = "50%"
            //     this.point.style.left = "50%"
            //     this.point.style.width = "10px"
            //     this.point.style.height = "10px"
            //     this.point.style.border = "2px"
            //     this.point.style.borderRadius = "5px"
            // }
            // App.scene.goldenContainer.appendChild(this.point)

            controls.minDistance = controls.maxDistance = 0.000001;
            controls.azimuthRotateSpeed = - 0.3; // negative value to invert rotation direction
            controls.polarRotateSpeed = - 0.3; // negative value to invert rotation direction
            controls.truckSpeed = 10;
            controls.mouseButtons.wheel = CameraControls.ACTION.NONE;
            controls.mouseButtons.right = CameraControls.ACTION.ROTATE;
            controls.mouseButtons.left = CameraControls.ACTION.ROTATE;
            // controls.touches.two = CameraControls.ACTION.TOUCH_ZOOM_TRUCK;
            this.curTarget = controls.curTarget.clone();
            //this.control.setLookAt
            //this.controls.setTarget
            // document.addEventListener("keydown", this.keyDownEvent);
            //this.controls.setLookAt(this._curCamera.position.x,this._curCamera.position.y,this._curCamera.position.z,   this.curTarget.x, this.curTarget.y, this.curTarget.z)
            controls.setOrbitPoint( App.scene.camera.position.x, App.scene.camera.position.y, App.scene.camera.position.z)
            //this.controls.forward(0.00001)
            controls.update()
            for (const evt of this.keyDownEvents.values()) {
                evt.addEventListener('holding', this.keyDownEvent);
            }
            //this._curCamera.setFocalLength (18);
        }
        else {
            controls.minDistance = 0
            controls.maxDistance = Infinity
            controls.azimuthRotateSpeed = 1;
            controls.polarRotateSpeed = 1;
            controls.truckSpeed = 2;
            controls.mouseButtons.wheel = CameraControls.ACTION.DOLLY;
            controls.mouseButtons.right = CameraControls.ACTION.ROTATE;
            controls.mouseButtons.left = CameraControls.ACTION.OFFSET;
            // controls.touches.two = CameraControls.ACTION.TOUCH_DOLLY_TRUCK;
            // controls.verticalDragToForward=true
            // controls.touches.one= CameraControls.ACTION.TOUCH_TRUCK
            //document.removeEventListener("keydown", this.keyDownEvent);
            controls.setOrbitPoint(  this.curTarget .x,   this.curTarget .y,   this.curTarget .z)
            controls.update()
            for (const evt of this.keyDownEvents.values()) {
                evt.removeEventListener('holding', this.keyDownEvent);
            }
            if (this.point) {
                App.scene.goldenContainer.removeChild(this.point)
            }
        }


        if (this.gui == null) {
            let roamtoolbar = document.getElementById("container");
            roamtoolbar.style.marginLeft
            this.gui = new GUI()
            this.gui.domElement.style.position = 'absolute';
            this.gui.domElement.style.left = '50%';
            this.gui.domElement.style.top = '5px';
            this.gui.domElement.style.marginLeft = "-122px"
            roamtoolbar.appendChild(this.gui.domElement);
            roamtoolbar.style.display
            this.gui.root.title("漫游设置")
            this.gui.add({ 漫游速度: 5 }, '漫游速度', 1, 100).onChange((value) => {
                this.firstPersonSpeed = value / 1000
                window.setTimeout(() => {
                    App.scene.goldenContainer.focus();
                }, 100);
            });
            this._gravityCtrl = this.gui.add({ 重力: false }, "重力").onChange((value) => {
                this.setGravity(value)
            });
            this._collisionCtrl = this.gui.add({ 碰撞: false }, "碰撞").onChange((value) => {
                this.collision = value
                window.setTimeout(() => {
                    App.scene.goldenContainer.focus();
                }, 100);
            });
            this.gui.add({ 焦距: App.scene.camera["fov"] }, '焦距', 1, 100).onChange((value) => {
                App.scene.camera["fov"]=value;
                App.scene.raycaster.getDepthByGPU(null,0)
                // App.scene.controls.update()
                App.scene.enableRender()
            });
        }
        if (value) {
            this.gui.domElement.style.display = ""
            if(this._gravity)
            {
                this.setGravity(true)
            }
        }
        else {
            this.gui.domElement.style.display = "none"
        }

    }
    //重力
    public setGravity(value) {
        if (value) {
            this.keyDownEvents.get("ControlLeft").removeEventListener('holding', this.keyDownEvent);
            // this.keyDownEvents.get("Space").removeEventListener('holding', this.keyDownEvent);
        }
        else {
            this.keyDownEvents.get("ControlLeft").addEventListener('holding', this.keyDownEvent);
            // this.keyDownEvents.get("Space").addEventListener('holding', this.keyDownEvent);
            // 关闭重力时，终止正在执行的下落/跳跃动画
            if (this.pathAnimation) {
                this.pathAnimation.kill();
                this.pathAnimation = null;
            }
            this._gravityIng = false;
            this.isJumping = false;
        }
        this.gravity(value)
        window.setTimeout(() => {
            App.scene.goldenContainer.focus();
        }, 100);
    }

    public isJumping = false;
    public gravity(value: boolean) {

        this._gravity = value
        if (this._gravityIng || !this._gravity) return

        let depth = App.scene.raycaster.getDepthByGPU(null, 0)
        //let depth= this.raycaster.getDepthByGPU(-Math.PI/2,Math.PI/2)

        if (depth === -1) return; // 下方没有检测到地面，无法处理
        let dis = depth - 1.50
        if (Math.abs(dis) < 0.001) {
            return;
        }
        let g = 9.8
        //落地时间计算 h=1/2gt^2
        let time = Math.sqrt(2 * Math.abs(dis) / g)
        //console.log("深度："+depth+"；位移："+dis+";时间"+time)
        const cameraControls =  App.scene.controls
        const animationProgress = { value: 0 };
        const source = this;
        let start = 0;

        if (dis < 0.2) {
            cameraControls.elevate(-dis, false)
            cameraControls.update()
            App.scene.enableRender()
            return
        }

        if (this.pathAnimation) {
            this.pathAnimation.kill()
        }

        this.pathAnimation = gsap.fromTo(
            animationProgress,
            {
                value: 0,
            },
            {
                value: time,
                duration: time,//动画时间
                overwrite: true,
                paused: true,
                ease: "linear",
                onUpdateParams: [animationProgress],
                onUpdate({ value }) {
                    if (!this.isActive()) return;

                    let time = value
                    // 钳制累计下落距离，防止帧率低时 gsap 时间步过大导致超调穿模
                    let fallDist = Math.min(1 / 2 * g * time * time, dis);
                    let elevate = -(fallDist - start);
                    if (elevate != 0) {
                        cameraControls.elevate(elevate, false)
                        cameraControls.update()
                        App.scene.enableRender()
                        start = fallDist
                    }

                },
                onStart() {
                    source._gravityIng = true;
                    // cameraControls.enabled = false;

                },
                onComplete() {
                    source._gravityIng = false;
                    // cameraControls.enabled = true;
                    source.isJumping = false; // 在动画完成后重置状态
                    // 确保重力重新启用
                    if (source._gravity) {
                        source.gravity(true);
                    }
                },
            }
        );
        this.pathAnimation.play(0)
    }


    protected onKeyDown2(event) {
        const now = performance.now();
        if (this._lastFrameTime > 0) {
            const fps = 1000 / (now - this._lastFrameTime);
            console.log(`[Roam FPS] ${fps.toFixed(1)}`);
        }
        this._lastFrameTime = now;

        let deltaTime = event.deltaTime
        let code = event.originalEvent.code
        const speed = this.firstPersonSpeed
        const frameMove = speed * deltaTime;
        // 检测是否对角线移动（两个方向同时按），对角线需要更大安全间距
        const isMovingFB = code === "KeyW" || code === "KeyS";
        const isMovingLR = code === "KeyA" || code === "KeyD";
        const isDiagonal = isMovingFB
            ? (this.keyDownEvents.get("KeyA")?.holding || this.keyDownEvents.get("KeyD")?.holding)
            : isMovingLR
            ? (this.keyDownEvents.get("KeyW")?.holding || this.keyDownEvents.get("KeyS")?.holding)
            : false;
        const baseGap = isDiagonal ? 0.5 : 0.3;
        // 安全间距至少为1帧移动距离，速度越快间距越大，防止高速穿透
        const safeGap = Math.max(baseGap, frameMove * 1.2);
        switch (code) {
            case "KeyA": {
                let move = speed * deltaTime;
                if (this.collision) {
                    let depth = this.getCachedDepth('left', App.scene.controls.azimuthAngle + Math.PI / 2, Math.PI / 2)
                    if (depth != -1) {
                        if (depth <= safeGap) return;
                        move = Math.min(move, depth - safeGap);
                    }
                }
                App.scene.controls.truck(-move, 0, false)
                break;
            }
            case "KeyD": {
                let move = speed * deltaTime;
                if (this.collision) {
                    let depth = this.getCachedDepth('right', App.scene.controls.azimuthAngle - Math.PI / 2, Math.PI / 2)
                    if (depth != -1) {
                        if (depth <= safeGap) return;
                        move = Math.min(move, depth - safeGap);
                    }
                }
                App.scene.controls.truck(move, 0, false)
                break;
            }
            case "KeyW": {
                let move = speed * deltaTime;
                if (this.collision) {
                    let depth = this.getCachedDepth('forward', null, Math.PI / 2)
                    if (depth != -1) {
                        if (depth <= safeGap) {
                            if (this._gravity) {
                                // 台阶检测：先抬升，再检查前方是否通畅
                                App.scene.controls.elevate(0.25, false);
                                App.scene.controls.update();
                                const newDepth = App.scene.raycaster.getDepthByGPU(null, Math.PI / 2);
                                if (newDepth == -1 || newDepth > safeGap) {
                                    // 抬升后前方通畅 → 是台阶，移动前进
                                    App.scene.controls.forward(move, false);
                                    break;
                                }
                                // 抬升后前方仍被挡 → 是墙壁，撤销抬升
                                App.scene.controls.elevate(-0.25, false);
                            }
                            return;
                        }
                        move = Math.min(move, depth - safeGap);
                    }
                }
                App.scene.controls.forward(move, false)
                break;
            }
            case "KeyS": {
                let move = speed * deltaTime;
                if (this.collision) {
                    let depth = this.getCachedDepth('backward', App.scene.controls.azimuthAngle + Math.PI, Math.PI / 2)
                    if (depth != -1) {
                        if (depth <= safeGap) return;
                        move = Math.min(move, depth - safeGap);
                    }
                }
                App.scene.controls.forward(-move, false)
                break;
            }
            case "Space":
                if (this._gravity) {
                    if (!this.isJumping) {
                        this.jumpWithGravity();
                    }
                } else {
                    if (this.collision) {
                        const upDepth = this.getCachedDepth('up', null, 0);
                        const elevateDist = speed * deltaTime + 0.05;
                        if (upDepth !== -1 && upDepth <= elevateDist) {
                            return;
                        }
                    }
                    App.scene.controls.elevate(speed * deltaTime, false);
                }
                break;
            case "ControlLeft":
                App.scene.controls.elevate(-speed * deltaTime, false)
                break;
            default:
                break;
        }
        App.scene.controls.update()
        App.scene.enableRender()
        // 移动后清除深度缓存，防止同帧另一个按键用到过期值（如W+A同时按）
        this._depthCache.clear();

    }

}
