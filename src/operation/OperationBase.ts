import { App } from "../App";
// import { MaterialComponentData } from "@/components/MaterialEdit/MaterialComponentData";
// @ts-ignore
import { ElementData } from "../data/ElementData";
// @ts-ignore
import { MaterialData } from "../data/MaterialData";
// import { GlbLoaders } from "@/loaders/GlbLoaders";
import * as THREE from "three"
import {BufferAttribute, Color, InstancedMesh, MeshBasicMaterial} from "three";
import { OperationType } from "./OperationType";
// @ts-ignore
import { ref } from 'vue';
import { AttributeViewComponent } from "@/components/AttributeViewComponent";
import { renderStatsMetrics } from "../services/RenderStatsMetrics";
export const ID = ref<{ type: string; id: number } | null>(null);
export class OperationBase {
  private route;

  public ListenerMouseDown = null;
  public ListenerMouseMove = null;
  public ListenerMouseUp = null;
  public ListenerkeyDown = null;

  public highlightedObj = null;
  public highlightedIndex: number = 0;

  protected operationType: string;


  protected lastX: number = 0;
  protected lastY: number = 0;



  //选择的id
  public selID: number = -1;
  public selElement: ElementData;
  protected _moveId: number = null

  constructor(route) {
    this.route = route;
    this.operationType = OperationType.Base;
    this.ListenerMouseDown = this.onMouseDown.bind(this);
    this.ListenerMouseMove = this.onMouseMove.bind(this);
    this.ListenerMouseUp = this.onMouseUp.bind(this);
    this.ListenerkeyDown = this.onKeyDown.bind(this);
  }



  public Enter(): void {
    this.enter();
  }
  public Quit(): void {
    this.quit();
  }
  protected enter(): void {
    this.eventListener(true);
  }





  protected onMouseDown(event: MouseEvent) {
    this.lastX = event.clientX;
    this.lastY = event.clientY;
  }




  protected onMouseMove(event: MouseEvent) {

  }


  protected onMouseUp(event: MouseEvent) {
    if(event.button==2) return
    // 0: 主按钮，通常是 左键。
    // 1: 辅助按钮，通常是 中键（滚轮按钮）。
    // 2: 次按钮，通常是 右键。
    // 3: 第四按钮，通常是浏览器的"后退"按钮（某些鼠标支持）。
    // 4: 第五按钮，通常是浏览器的"前进"按钮（某些鼠标支持）。
    let x = event.clientX - this.lastX;
    let y = event.clientY - this.lastY;
    if ((Math.abs(x) <= 2 && Math.abs(y) <= 2)) {
      const t0 = performance.now();
      let id = renderStatsMetrics.pickingMode === 'CPU'
          ? App.scene.raycaster.getIntersectObjByCPU(event)
          : App.scene.raycaster.getIntersectObjByGPU(event);
      const pickTime = performance.now() - t0;
      this.selElemetByID(id, pickTime);
    }
    App.scene.enableRender();
    this.lastX = null;
    this.lastY = null;
    this._moveId = null;
  }

  public sensor = null;

  public handleSensorType(type: string) {
    switch (type) {
      case 'vibration':
        this.sensor = 'vibration'
        break
      case 'temperature':
        this.sensor = 'temperature'
        break
      case 'displacement':
        this.sensor = 'displacement'
        break
      case 'humidity':
        // this.initHumidity()
        break
      case 'stress':
        this.sensor = 'stress'
        break
      case '':
        this.sensor = null
        break
      default:
        console.warn(`未知的传感器类型: ${type}`)
    }
  }

  public selElemetColorByID(id: number, color: Color) {
    for (const iterator of App.scene.mapModels.values()) {
      if (iterator.allElementData.has(id)) {
        iterator.allElementData.get(id).color = color
        return true
      }
    }
    return false
  }

  public selElemetByID(id: number, pickTime?: number) {
    // 1. 先高亮 BIM 构件
    this.resetSelEntity();
    for (const model of App.scene.mapModels.values()) {
      if (model.allElementData.has(id)) {
        const element = model.allElementData.get(id)!;
        element.color = MaterialData.selColor;
        this.selID = id;
        this.selElement = element;
        if (element.boundingBox) {
          App.scene.setOrbitPoint(
              element.center.x,
              element.center.y,
              element.center.z
          );
        }
        break;
      }
    }
    this.showProperty(id, pickTime);

    // 2. 再判断：只有当点击的正好是传感器，且当前 sensor 类型合法时，才处理传感器高亮
    const sensorMap = App.scene.getSensorMap();
    const validSensors = ['vibration', 'temperature', 'displacement', 'stress'];
    const isSensorClick = sensorMap.has(id);
    const isValidSensorType = validSensors.includes(this.sensor);

    if (isSensorClick && isValidSensorType) {
      for (const sensor of sensorMap.values()) {
        if (sensor['elementID'] === id) {
          // 选中当前传感器，高亮
          this.setID(id, this.sensor);
          sensor.material = new MeshBasicMaterial({ color: 0xff0000 });
        } else {
          // 取消其他传感器的高亮
          sensor.material = MaterialData.pickMaterial;
        }
      }
    }
  }


  public setID(newID: number, type: string) {
    ID.value = { id: newID, type };  // 例如 { id: 1101, type: 'stress' }
  }

  public getID() {
    return ID.value; // 获取 ID 的值
  }

  public resetSelEntity() {
    if(App.scene.outlinePass)
    {
      App.scene.setOutlinePass(null);
    }
    for (const iterator of App.scene.mapModels.values()) {
      if (iterator.allElementData.has(this.selID)) {
        iterator.allElementData.get(this.selID).color = null
        break;
      }
    }
    this.selID = -1;
    this.selElement=null;
    //App.scene.transform_controls.visible=false
    App.scene.enableRender()
    this.showProperty(null)
  }


  public showProperty(id: number, pickTime?: number) {
    if (this.route.path == '/model'){
      if (id == null) {
        AttributeViewComponent.showElementData(null)
      }
      else {
        let element = App.getElementByID(id)
        if (element) {
          AttributeViewComponent.showElementData(element, pickTime)
        }
      }
    }
  }





  protected quit(): void {
    this.selElemetByID(null);
    this.eventListener(false);
  }
  public eventListener(listen: boolean) {
    if (listen) {
      App.scene.renderer.domElement.addEventListener('pointerdown', this.ListenerMouseDown);
      App.scene.renderer.domElement.addEventListener('mousemove', this.ListenerMouseMove);
      App.scene.renderer.domElement.addEventListener('pointerup', this.ListenerMouseUp);
      document.addEventListener('keydown', this.ListenerkeyDown);
    }
    else {
      App.scene.renderer.domElement.removeEventListener('pointerdown', this.ListenerMouseDown);
      App.scene.renderer.domElement.removeEventListener('mousemove', this.ListenerMouseMove);
      App.scene.renderer.domElement.removeEventListener('pointerup', this.ListenerMouseUp);
      document.removeEventListener('keydown', this.ListenerkeyDown);
    }
  }

  protected onKeyDown(event) {
    if (event.code === 'Escape' || event.keyCode === 27) {
      this.changeOperation();
      this.resetSelEntity()
    }
  }
  public changeOperation() {
    if (App.currentOperation.operationType != OperationType.Base) {
      App.currentOperation.Quit();
      App.currentOperation = App.Base;
      App.currentOperation.Enter();
    }
  }
}
