import { App } from "../App";
import { CameraControls } from "../sence/controls/CameraControls";
import { Box3, Scene, WebGLRenderer, Vector3, Mesh, MeshBasicMaterial, Vector2, Raycaster, PerspectiveCamera, Group, LineSegments, LineBasicMaterial, Plane, PlaneGeometry, BackSide, BufferGeometry, OrthographicCamera, DoubleSide, Object3D } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import {
  GUI
} from 'three/examples/jsm/libs/lil-gui.module.min.js';
import { GlbLoaders } from "../loaders/GlbLoaders";
import * as THREE from 'three';


// Note: this code is originally from https://github.com/screamsyk/three.js-clipping

/**
 * Object's box section
 */
export class BaseBoxSection {
  static MIN_WIDTH = 1; // min width of section box
  // basic member data
  public isOpen: boolean = false;
  protected sectionBox?: Box3;
  protected scene: Object3D;
  protected camera: PerspectiveCamera | OrthographicCamera;
  protected renderer: WebGLRenderer;

  protected goldenContainer: HTMLElement
  protected controls: CameraControls;
  /**
   * Constructor
   * @param scene
   * @param camera
   * @param renderer
   * @param controls
   */
  constructor(scene: Object3D, camera: PerspectiveCamera | OrthographicCamera, renderer: WebGLRenderer,controls:CameraControls, goldenContainer: HTMLElement) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.goldenContainer= goldenContainer
    this.controls=controls
  }

  /**
   * If sectionBox is not assigned in constructor, then set it here.
   * For now, we only support it to be set once. Otherwise, need to check isOpen status, and initSectionBox properly.
   * @param sectionBox
   */
  protected setSectionBox(sectionBox: Box3) {
    if (this.sectionBox) {
      throw new Error("sectionBox is assigned already!");
    }
    this.sectionBox = sectionBox;
  }

  /**
   * Starts to clip
   */
  open() {
    this.initSectionBox();
    this.addMouseListener();
    this.addDragListener();
    this.isOpen = true;

    // 这个也是全局的, localClippingEnable = false也有效
        // 全局截断平面
        //this.renderer.clippingPlanes = Empty;
        // 这个是全局的, 不开的话material中的clipping无效
        // 这个设置为true后才能局部截断
        this.renderer.localClippingEnabled = true;
  }

  /**
   * Close clipper
   */
  close() {
    this.isOpen = false;
    // 恢复控制器状态（防止 drag 过程中关闭导致控制器被禁用）
    this.controls.enabled = true;
    this.removeMouseListener();
    this.clearSectionBox();
    this.gui.destroy();
    this.gui = null; // 清除对 GUI 实例的引用
  }

  /**
   * reset clipper
   */
  reset() {
    this.close();
    this.open();
  }

  // --------------- Clipping box --------------------

  // basic data member
  protected boxMin: Vector3 = new Vector3() // min point of section box
  protected boxMax: Vector3 = new Vector3() // max point of section box
  protected group: Group = new Group() // contains any object for section
  protected planes: Array<Plane> = [] // section planes
  protected vertices = [
    new Vector3(), new Vector3(), new Vector3(), new Vector3(), // 4 vertices at the top
    new Vector3(), new Vector3(), new Vector3(), new Vector3() // 4 vertices at the bottom
  ]

  protected faces: Array<BoxFace> = []
  protected lines: Array<BoxLine> = []

  /**
   * Initialize clip box
   */
  protected initSectionBox() {
    if (!this.sectionBox) {
      throw new Error("Need to set sectionBox first!");
    }
      this.boxMin = this.sectionBox.min;
      this.boxMax = this.sectionBox.max;
      this.group = new Group();
      this.initPlanes();
      this.initOrUpdateVertices();
      this.initOrUpdateFaces();
      this.initOrUpdateLines();
      this.scene.add(this.group);
    }

  /**
   * Initialize 6 section plane
   */
  protected initPlanes() {
    this.planes = [];
    this.planes.push(
      new Plane(new Vector3(0, -1, 0), this.boxMax.y), // up 平面垂直于Y轴，位置在Y轴上this.boxMax.y的位置
      new Plane(new Vector3(0, 1, 0), -this.boxMin.y), // down
      new Plane(new Vector3(1, 0, 0), -this.boxMin.x), // left
      new Plane(new Vector3(-1, 0, 0), this.boxMax.x), // right
      new Plane(new Vector3(0, 0, -1), this.boxMax.z), // front
      new Plane(new Vector3(0, 0, 1), -this.boxMin.z) // back
    );
  }

  protected updatePlanes() {
    this.planes[0].constant = this.boxMax.y;
    this.planes[1].constant = -this.boxMin.y;
    this.planes[2].constant = -this.boxMin.x;
    this.planes[3].constant = this.boxMax.x;
    this.planes[4].constant = this.boxMax.z;
    this.planes[5].constant = -this.boxMin.z;
  }

  /**
   * Initialize or update 8 vertices of section box
   */
  protected initOrUpdateVertices() {
    this.vertices[0].set(this.boxMin.x, this.boxMax.y, this.boxMin.z); // 4 vertices at the top
    this.vertices[1].set(this.boxMax.x, this.boxMax.y, this.boxMin.z);
    this.vertices[2].set(this.boxMax.x, this.boxMax.y, this.boxMax.z);
    this.vertices[3].set(this.boxMin.x, this.boxMax.y, this.boxMax.z);
    this.vertices[4].set(this.boxMin.x, this.boxMin.y, this.boxMin.z); // 4 vertices at the bottom
    this.vertices[5].set(this.boxMax.x, this.boxMin.y, this.boxMin.z);
    this.vertices[6].set(this.boxMax.x, this.boxMin.y, this.boxMax.z);
    this.vertices[7].set(this.boxMin.x, this.boxMin.y, this.boxMax.z);
  }

  /**
   * Initialize 6 faces of section box
   */
  protected initOrUpdateFaces() {
    const v = this.vertices;
    if (!this.faces || this.faces.length === 0) {
      this.faces = [];
      this.faces.push(
        new BoxFace("上", [v[0], v[1], v[2], v[3]]), // up
        new BoxFace("下", [v[4], v[7], v[6], v[5]]), // down
        new BoxFace("左", [v[0], v[3], v[7], v[4]]), // left
        new BoxFace("右", [v[1], v[5], v[6], v[2]]), // right
        new BoxFace("前", [v[2], v[6], v[7], v[3]]), // front
        new BoxFace("后", [v[0], v[4], v[5], v[1]]) // back
      );
      this.group.add(...this.faces);
      this.faces.forEach(face => {
        this.group.add(face.backFace);
      });
    } else {
      const f = this.faces;
      f[0].setFromPoints([v[0], v[1], v[2], v[3]]);
      f[1].setFromPoints([v[4], v[7], v[6], v[5]]);
      f[2].setFromPoints([v[0], v[3], v[7], v[4]]);
      f[3].setFromPoints([v[1], v[5], v[6], v[2]]);
      f[4].setFromPoints([v[2], v[6], v[7], v[3]]);
      f[5].setFromPoints([v[0], v[4], v[5], v[1]]);
    }
  }

  /**
   * Initialize 12 lines of section box
   */
  protected initOrUpdateLines() {
    const v = this.vertices;
    if (!this.lines || this.lines.length === 0) {
      const f = this.faces;
      if (!f) {
        throw Error("Need to init Face first!");
      }
      this.lines = [];
      this.lines.push(
        new BoxLine([v[0], v[1]], [f[0], f[5]]),
        new BoxLine([v[1], v[2]], [f[0], f[3]]),
        new BoxLine([v[2], v[3]], [f[0], f[4]]),
        new BoxLine([v[3], v[0]], [f[0], f[2]]),
        new BoxLine([v[4], v[5]], [f[1], f[5]]),
        new BoxLine([v[5], v[6]], [f[1], f[3]]),
        new BoxLine([v[6], v[7]], [f[1], f[4]]),
        new BoxLine([v[7], v[4]], [f[1], f[2]]),
        new BoxLine([v[0], v[4]], [f[2], f[5]]),
        new BoxLine([v[1], v[5]], [f[3], f[5]]),
        new BoxLine([v[2], v[6]], [f[3], f[4]]),
        new BoxLine([v[3], v[7]], [f[2], f[4]])
      );
      this.group.add(...this.lines);
    } else {
      let i = 0;
      this.lines[i++].setFromPoints([v[0], v[1]]);
      this.lines[i++].setFromPoints([v[1], v[2]]);
      this.lines[i++].setFromPoints([v[2], v[3]]);
      this.lines[i++].setFromPoints([v[3], v[0]]);
      this.lines[i++].setFromPoints([v[4], v[5]]);
      this.lines[i++].setFromPoints([v[5], v[6]]);
      this.lines[i++].setFromPoints([v[6], v[7]]);
      this.lines[i++].setFromPoints([v[7], v[4]]);
      this.lines[i++].setFromPoints([v[0], v[4]]);
      this.lines[i++].setFromPoints([v[1], v[5]]);
      this.lines[i++].setFromPoints([v[2], v[6]]);
      this.lines[i++].setFromPoints([v[3], v[7]]);
    }
  }

  /**
   * Clears clip box
   */
  protected clearSectionBox() {
    this.scene.remove(this.group);
    this.activeFace = null;
    this.renderer.domElement.style.cursor = "auto";
  }

  // ------------------- Mouse events -----------------------

  // basic data member
  protected raycaster: Raycaster = new Raycaster()
  protected mousePosition: Vector2 = new Vector2()
  protected activeFace: BoxFace | null = null // the face that the mouse is hovering

  /**
   * Adds mouse event listener
   */
  private addMouseListener() {
    this.goldenContainer.addEventListener("pointermove", this.onMouseMove);
    this.goldenContainer.addEventListener("pointerdown", this.onMouseDown);
  }

  /**
   * Removes mouse event listener
   */
  private removeMouseListener() {
    // 从 goldenContainer 移除（初始添加位置）
    this.goldenContainer.removeEventListener("pointermove", this.onMouseMove);
    this.goldenContainer.removeEventListener("pointerdown", this.onMouseDown);
    // drag.end() 会把 onMouseMove 挂到 window 上，也需要移除
    window.removeEventListener("pointermove", this.onMouseMove);
    // 清理可能残留的 drag 事件监听
    window.removeEventListener("pointermove", this.drag.mousemove);
    window.removeEventListener("pointerup", this.drag.mouseup);
  }

  private gui:GUI;
  private surface;
  private sectionCenter: Vector3; // 剖切盒中心点，用于将绝对坐标转为相对偏移

  private addDragListener() {
      if (this.gui == null) {
        // 记录包围盒中心和半尺寸，GUI 显示相对于中心的偏移值
        this.sectionCenter = new Vector3(
          (this.boxMin.x + this.boxMax.x) / 2,
          (this.boxMin.y + this.boxMax.y) / 2,
          (this.boxMin.z + this.boxMax.z) / 2
        );
        const halfSize = new Vector3(
          (this.boxMax.x - this.boxMin.x) / 2,
          (this.boxMax.y - this.boxMin.y) / 2,
          (this.boxMax.z - this.boxMin.z) / 2
        );

        let surface = {
          上: Math.ceil(halfSize.y),
          下: Math.floor(-halfSize.y),
          左: Math.ceil(halfSize.x),
          右: Math.floor(-halfSize.x),
          前: Math.ceil(halfSize.z),
          后: Math.floor(-halfSize.z),
        }
        this.surface = surface;
        let roamtoolbar = document.getElementById("container");
        roamtoolbar.style.marginLeft
        this.gui = new GUI()
        this.gui.domElement.style.position = 'absolute';
        this.gui.domElement.style.left = '50%';
        this.gui.domElement.style.top = '5px';
        this.gui.domElement.style.marginLeft = "-122px"

        // **在这里加上缩放**
        const guiEl = this.gui.domElement
        guiEl.style.transform = 'scale(0.8)'        // 缩小到 80%
        guiEl.style.transformOrigin = 'top left'     // 缩放锚点定在左上角
        // 可选：再微调一下总宽度
        guiEl.style.width = '220px'

        roamtoolbar.appendChild(this.gui.domElement);
        roamtoolbar.style.display
        this.gui.root.title("剖切功能")
        this.gui.add(this.surface, "上", Math.floor(-5 * halfSize.y), Math.ceil(5 * halfSize.y)).onFinishChange((value) => {
          this.drag.axis = '上';
          const vector = new THREE.Vector3(1.0, value + this.sectionCenter.y, 1.0);
          this.drag.updateSectionBox(vector);
          App.scene.enableRender();
        });
        this.gui.add(this.surface, "下", Math.floor(-5 * halfSize.y), Math.ceil(5 * halfSize.y)).onFinishChange((value) => {
          this.drag.axis = '下';
          const vector = new THREE.Vector3(1.0, value + this.sectionCenter.y, 1.0);
          this.drag.updateSectionBox(vector);
          App.scene.enableRender();
        });
        this.gui.add(this.surface, "左", Math.floor(-5 * halfSize.x), Math.ceil(5 * halfSize.x)).onFinishChange((value) => {
          this.drag.axis = '左';
          const vector = new THREE.Vector3(value + this.sectionCenter.x, 1.0, 1.0);
          this.drag.updateSectionBox(vector);
          App.scene.enableRender();
        });
        this.gui.add(this.surface, "右", Math.floor(-5 * halfSize.x), Math.ceil(5 * halfSize.x)).onFinishChange((value) => {
          this.drag.axis = '右';
          const vector = new THREE.Vector3(value + this.sectionCenter.x, 1.0, 1.0);
          this.drag.updateSectionBox(vector);
          App.scene.enableRender();
        });
        this.gui.add(this.surface, "前", Math.floor(-5 * halfSize.z), Math.ceil(5 * halfSize.z)).onFinishChange((value) => {
          this.drag.axis = '前';
          const vector = new THREE.Vector3(1.0, 1.0, value + this.sectionCenter.z);
          this.drag.updateSectionBox(vector);
          App.scene.enableRender();
        });
        this.gui.add(this.surface, "后", Math.floor(-5 * halfSize.z), Math.ceil(5 * halfSize.z)).onFinishChange((value) => {
          this.drag.axis = '后';
          const vector = new THREE.Vector3(1.0, 1.0, value + this.sectionCenter.z);
          this.drag.updateSectionBox(vector);
          App.scene.enableRender();
        });
      }
  }
  /**
   * Converts mouse coordinates, and updates raycaster
   */
  protected updateMouseAndRay(event: MouseEvent) {
    this.mousePosition.setX((event.offsetX / this.goldenContainer.clientWidth) * 2 - 1);
    this.mousePosition.setY(-(event.offsetY / this.goldenContainer.clientHeight) * 2 + 1);
    this.raycaster.setFromCamera(this.mousePosition, this.camera);
  }

  /**
   * Handles mouse move event, highlights corresponding face/lines properly
   */
  protected onMouseMove = (event: MouseEvent) => {
    this.updateMouseAndRay(event);
    const intersects = this.raycaster.intersectObjects(this.faces); // intersects for mouse and faces
    if (intersects.length) {
      this.renderer.domElement.style.cursor = "pointer";
      const face = intersects[0].object as BoxFace;
      if (face !== this.activeFace) {
        if (this.activeFace) {
          this.activeFace.setActive(false);
        }
        face.setActive(true);
        this.activeFace = face;
      }   // 保证鼠标悬浮的face被设置成active
    } else {
      if (this.activeFace) {
        this.activeFace.setActive(false);
        this.activeFace = null;
        this.renderer.domElement.style.cursor = "auto";
      }
    }
  }

  /**
   * Handles mouse down event, starts to drag a face using left button
   */
  protected onMouseDown = (event: MouseEvent) => {
    const isLeftButton = event.button === 0; // 0: left button, 1: middle button, 2: right button
    if (this.activeFace && isLeftButton) {
      this.updateMouseAndRay(event);
      const intersects = this.raycaster.intersectObjects(this.faces); // intersects for mouse and faces
      if (intersects.length) {
        const face = intersects[0].object as BoxFace;
        const axis = face.axis;
        const point = intersects[0].point;
        this.drag.start(axis, point);
      }
    }
  }

  /**
   * The drag object, used to handle clip operation
   */
  protected drag = {
    axis: "", // one of the 6 axis to be dragged
    point: new Vector3(), // to record where the drag point is
    ground: new Mesh(new PlaneGeometry(1e12, 1e12), new MeshBasicMaterial({ colorWrite: false, depthWrite: false,side: DoubleSide })),
    start: (axis: string, point: Vector3) => {
      this.drag.axis = axis;
      this.drag.point = point;
      this.drag.initGround();
      this.controls.enabled=false;
      // this.controls.enablePan = false;
      // this.controls.enableZoom = false;
      // this.controls.enableRotate = false;
      this.renderer.domElement.style.cursor = "move";
      // mouseup/mousedown/mousemove event is prevented by OrbitControls, let's use pointerup/pointerdown/pointermove
      this.goldenContainer.removeEventListener("pointermove", this.onMouseMove);
      window.addEventListener("pointermove", this.drag.mousemove);
      window.addEventListener("pointerup", this.drag.mouseup);
    },
    end: () => {
      this.scene.remove(this.drag.ground);
      this.controls.enabled=true;
      // this.controls.enablePan = true;
      // this.controls.enableZoom = true;
      // this.controls.enableRotate = true;
      window.removeEventListener("pointermove", this.drag.mousemove);
      window.removeEventListener("pointerup", this.drag.mouseup);
      this.goldenContainer.addEventListener("pointermove", this.onMouseMove);
    },
    mousemove: (event: MouseEvent) => {
      this.updateMouseAndRay(event);
      const intersects = this.raycaster.intersectObject(this.drag.ground); // 鼠标与拖动地面的相交情况
      if (intersects.length) {
        this.drag.updateSectionBox(intersects[0].point);
        App.scene.enableRender()
      }
    },
    mouseup: () => {
      this.drag.end();
    },
    // Initialize the reference plane while dragging, which can be XY, YZ, ZX plane
    initGround: () => {
      const normals: any = {
        左: new Vector3(-1, 0, 0),
        右: new Vector3(1, 0, 0),
        下: new Vector3(0, -1, 0),
        上: new Vector3(0, 1, 0),
        后: new Vector3(0, 0, -1),
        前: new Vector3(0, 0, 1)
      };
      if (["左", "右"].includes(this.drag.axis)) {
        this.drag.point.setX(0);
      } else if (["下", "上"].includes(this.drag.axis)) {
        this.drag.point.setY(0);
      } else if (["后", "前"].includes(this.drag.axis)) {
        this.drag.point.setZ(0);
      }  // 确保用户的拖拽操作只发生在与当前拖拽轴垂直的平面上
      this.drag.ground.position.copy(this.drag.point);  // 将拖拽操作的平面移动到当前的拖拽点位置
      const newNormal = this.camera.position.clone()
        .sub(this.camera.position.clone().projectOnVector(normals[this.drag.axis]))
        .add(this.drag.point); // gets the normal of the plane+
      this.drag.ground.lookAt(newNormal);
      this.scene.add(this.drag.ground);
    },  // 创建一个与用户拖拽方向垂直的平面，并将其放置在用户拖拽的点上，同时确保平面的方向与相机的位置有关，以便用户可以在这个平面上进行拖拽操作
    // updates section box, thus applies section
    updateSectionBox: (point: Vector3) => {
      const minSize = BaseBoxSection.MIN_WIDTH; // min size of section box
      const center = this.sectionCenter; // 中心点，用于偏移显示
      switch (this.drag.axis) {
        case "上": // up
          this.boxMax.setY(Math.max(this.boxMin.y + minSize, point.y));
          this.gui.controllers.forEach(controller => {
            if (this.drag.axis == controller.property){
              const propName = controller.property;
              this.surface[propName] = point.y - center.y;
              controller.updateDisplay();
            }
          })
          break;
        case "下": // down
          this.boxMin.setY(Math.min(this.boxMax.y - minSize, point.y));
          this.gui.controllers.forEach(controller => {
            if (this.drag.axis == controller.property){
              const propName = controller.property;
              this.surface[propName] = point.y - center.y;
              controller.updateDisplay();
            }
          })
          break;
        case "左": // left
          this.boxMin.setX(Math.min(this.boxMax.x - minSize, point.x));
          this.gui.controllers.forEach(controller => {
            if (this.drag.axis == controller.property){
              const propName = controller.property;
              this.surface[propName] = point.x - center.x;
              controller.updateDisplay();
            }
          })
          break;
        case "右": // right
          this.boxMax.setX(Math.max(this.boxMin.x + minSize, point.x));
          this.gui.controllers.forEach(controller => {
            if (this.drag.axis == controller.property){
              const propName = controller.property;
              this.surface[propName] = point.x - center.x;
              controller.updateDisplay();
            }
          })
          break;
        case "前": // front
          this.boxMax.setZ(Math.max(this.boxMin.z + minSize, point.z));
          this.gui.controllers.forEach(controller => {
            if (this.drag.axis == controller.property){
              const propName = controller.property;
              this.surface[propName] = point.z - center.z;
              controller.updateDisplay();
            }
          })
          break;
        case "后": // back
          this.boxMin.setZ(Math.min(this.boxMax.z - minSize, point.z));
          this.gui.controllers.forEach(controller => {
            if (this.drag.axis == controller.property){
              const propName = controller.property;
              this.surface[propName] = point.z - center.z;
              controller.updateDisplay();
            }
          })
          break;
      }

      // updates section box's planes, vertices, faces and lines
      // this.initPlanes()
      this.updatePlanes();
      this.initOrUpdateVertices();
      this.initOrUpdateFaces();
      this.initOrUpdateLines();
    }
  }
}

/**
 * BoxLine of a section box
 */
class BoxLine extends LineSegments {
  // basic data member
  private normalMaterial = new LineBasicMaterial({ color: 0x000000 }) // 0xffa080, normal color of line (original color: 0xe1f2fb)
  private activeMaterial = new LineBasicMaterial({ color: 0xfffff }) // 0xff5000, active color of line (original color: 0x00ffff)

  /**
   * @param vertices two points of a line
   * @param faces two faces relative to a line
   */
  constructor(vertices: Array<Vector3>, faces: Array<BoxFace>) {
    super();
    faces.forEach(face => face.lines.push(this)); // saves the relationship between face and line
    this.geometry = new BufferGeometry();
    this.geometry.setFromPoints(vertices);
    this.material = this.normalMaterial;
  }

  /**
   * Updates geometry
   */
  setFromPoints(vertices: Vector3[]) {
    this.geometry.setFromPoints(vertices);
  }

  /**
   * Sets to active or inactive
   * @param isActive
   */
  setActive(isActive: boolean) {
    this.material = isActive ? this.activeMaterial : this.normalMaterial;
  }
}

/**
 * BoxFace of a section box
 */
class BoxFace extends Mesh {
  // basic data member
  axis: string
  lines: Array<BoxLine> = [] // 4 lines relative to a face
  backFace: Mesh // the back side of a face, used to display

  /**
   * @param axis axis of a face
   * @param vertices 4 points of a face
   */
  constructor(axis: string, vertices: Array<Vector3>) {
    super();
    this.axis = axis;
    this.lines = [];
    this.geometry = new BufferGeometry();
    this.geometry.setFromPoints(vertices);
    this.geometry.setIndex([0, 3, 2, 0, 2, 1]);
    this.geometry.computeVertexNormals();
    this.material = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const backMaterial = new MeshBasicMaterial({ color: 0xb1bfcb, transparent: true, opacity: 0.3, side: BackSide });
    this.backFace = new Mesh(this.geometry, backMaterial);
  }

  /**
   * Updates geometry
   */
  setFromPoints(vertices: Vector3[]) {
    this.geometry.setFromPoints(vertices);
  }

  /**
   * Sets to active or inactive
   * @param isActive
   */
  setActive(isActive: boolean) {
    this.lines.forEach(line => { line.setActive(isActive) });
  }
}
