import { App } from "../App";
import { ModelComponentData } from "../components/ModelEdit/ModelComponentData";
import { ModelEditMenuComponent } from "../components/ModelEdit/ModelEditMenuComponent";
import { ModelToolbarData } from "../components/ModelEdit/ModelToolbarData";
import { ToolBarComponent } from "../components/ToolBarComponent";
import { ElementData } from "../data/ElementData";
import { ThreeController } from "../sence/ThreeController";
import { ThreeRuler } from "../sence/ThreeRuler";
import { ModelUtils } from "../utils/ModelUtils";
import { ElMessage } from "element-plus";
import * as THREE from "three"
import { Vector3 } from "three";
import { OperationBase } from "./OperationBase";
import { OperationType } from "./OperationType";

export class ModelEditOperation extends OperationBase {


  public static _instance: ModelEditOperation

  public static get instance(): ModelEditOperation {
    return this._instance
  }


  public threeController: ThreeController


  public boxHelper: THREE.Box3Helper;

  private _euler: THREE.Euler;

  private _tempVector3: THREE.Vector3;


  private _rightRule: ThreeRuler;
  private _leftRule: ThreeRuler;
  private _frontRule: ThreeRuler;
  private _afterRule: ThreeRuler;

  private _topRule: ThreeRuler;
  private _bottomRule: ThreeRuler;

  constructor() {
    super()
    ModelEditOperation._instance = this
    this.operationType = OperationType.MaterialEdit;
    this.threeController = new ThreeController(App.scene.scene, App.scene.controls, App.scene.renderer.domElement)
    this.threeController.mode = 'translate'
    this.threeController.visible = false
    this.boxHelper = new THREE.Box3Helper(new THREE.Box3())
    this._euler = new THREE.Euler()
    this._tempVector3 = new THREE.Vector3()
  }


  public enableRender = ((event) => {
    App.scene.enableRender()
  }).bind(this);

  public transformElementEvent = ((event) => {
    this.transformElement()
  }).bind(this);

  public transformMouseDown = ((event) => {
    if (!this.threeController.visible) return
    App.scene.controls.enabled = false;
    this.eventListener(false);
  }).bind(this);

  public transformMouseUp = ((event) => {
    App.scene.controls.enabled = true
    if (this.selElement) {
      this.selElement.computeBoundingSphere()
      App.scene.setOrbitPoint(this.selElement.center.x, this.selElement.center.y, this.selElement.center.z)
      if (this.threeController.adsorb) { this.adsorbBottom(this.selElement) }
      this.threeController.setElemet(this.selElement)

      this.showDistance(this.selElement)
    }
    this.eventListener(true);
  }).bind(this);



  private transformElement() {
    if (this.selElement) {

      if (this.threeController.mode == 'translate') {
        let offset = this.threeController.position.clone().sub(this.threeController.lastPosition);
        this.threeController.lastPosition.copy(this.threeController.position);


        //offset.applyMatrix4(this.selElement.model.invertMatrix)

        this.selElement.multiplyPosition(offset)
      }
      else if (this.threeController.mode == 'rotate') {
        let quaternion = this.threeController.quaternion.clone();
        quaternion.multiply(this.threeController.lastQuaternion.invert());



        // if (this.selElement.model.tile) {
        //   this._euler.setFromQuaternion(quaternion)
        //   let y = this._euler.y
        //   this._euler.y = - this._euler.z
        //   this._euler.z = y
        //   quaternion.setFromEuler(this._euler)

        // }


        this.selElement.multiplyQuaternion(quaternion);
        this.threeController.lastQuaternion.copy(this.threeController.quaternion)
      }
      else if (this.threeController.mode == 'scale') {
        let scale = this.threeController.scale.clone();
        scale.x /= this.threeController.lastScale.x;
        scale.y /= this.threeController.lastScale.y;
        scale.z /= this.threeController.lastScale.z;
        this.threeController.lastScale.copy(this.threeController.scale);

        // if (this.selElement.model.tile) {
        //   scale.applyMatrix4(this.selElement.model.scaleMatrix)
        // }

        this.selElement.multiplyScale(scale)
      }
      ModelComponentData.modelComponent.value.showModelData(this.selElement, this.threeController)
    }

  }


  public Enter(): void {
    this.enter();
    this.selElemetByID(null);
    App.scene.viewCube.show = false;
    ModelToolbarData.modelToolComponent.value.dialogVisible = true
    ModelEditMenuComponent.editMenuComponent.value.dialogVisible = true
    App.scene.scene.add(this.boxHelper)
    this.boxHelper.visible = false;
    this.threeController.transform_controls.camera = App.scene.camera
    this.threeController.transform_controls.addEventListener('change', this.enableRender);
    this.threeController.transform_controls.addEventListener('objectChange', this.transformElementEvent);
    this.threeController.transform_controls.addEventListener('mouseDown', this.transformMouseDown);
    this.threeController.transform_controls.addEventListener('mouseUp', this.transformMouseUp);
  }
  public Quit(): void {
    this.quit();
    ModelComponentData.modelComponent.value.dialogVisible = false
    ModelToolbarData.modelToolComponent.value.dialogVisible = false
    ModelEditMenuComponent.editMenuComponent.value.dialogVisible = false
    App.scene.viewCube.show = true;
    this.threeController.visible = false
    this.selElemetByID(null);
    App.scene.scene.remove(this.boxHelper)
    this.threeController.transform_controls.removeEventListener('change', this.enableRender);
    this.threeController.transform_controls.removeEventListener('objectChange', this.transformElementEvent);
    this.threeController.transform_controls.removeEventListener('mouseDown', this.transformMouseDown);
    this.threeController.transform_controls.removeEventListener('mouseUp', this.transformMouseUp);
  }

  protected onMouseUp(event: MouseEvent) {
    if (event.button == 2) return
    //super.onMouseUp(event)

    let x = event.clientX - this.lastX;
    let y = event.clientY - this.lastY;
    if ((Math.abs(x) <= 1 && Math.abs(y) <= 0)) {
      let id = App.scene.raycaster.getIntersectObjByGPU(event);
      this.selElemetOnModelEditByID(id);
    }
    this.lastX = null;
    this.lastY = null;
    this._moveId = null;


    if (this.selElement == null) {
      this.threeController.visible = false
      ModelComponentData.modelComponent.value.dialogVisible = false
      this.boxHelper.visible = false
      this.showProperty(null)
      this.reset();

    } else {
      this.threeController.visible = true
      ModelComponentData.modelComponent.value.dialogVisible = true
      ModelToolbarData.modelToolComponent.value.showModelData(this.selElement, this.threeController)
      ModelComponentData.modelComponent.value.showModelData(this.selElement, this.threeController)
      this.threeController.setElemet(this.selElement)
      this.boxHelper.visible = true
      this.boxHelper.box = this.selElement.boundingBox
      this.showProperty(this.selElement.id)
      this.showDistance(this.selElement)
    }

    App.scene.enableRender();
  }


  public selElemetOnModelEditByID(id: number) {
    this.resetSelEntity();
    for (const iterator of App.scene.mapModels.values()) {
      if (iterator.allElementData.has(id)) {
        let element = iterator.allElementData.get(id);
        this.selID = id
        this.selElement = element
        if (element.boundingBox) {
          App.scene.setOrbitPoint(element.center.x, element.center.y, element.center.z)

        }
        break;
      }
    }
  }



  public setElemet(element: ElementData) {
    this.selElemetOnModelEditByID(element.id)
    this.threeController.visible = true
    ModelComponentData.modelComponent.value.dialogVisible = true
    ModelToolbarData.modelToolComponent.value.showModelData(element, this.threeController)
    ModelComponentData.modelComponent.value.showModelData(element, this.threeController)
    this.threeController.setElemet(element)
    this.showDistance(element)
    this.boxHelper.visible = true
    this.boxHelper.box = element.boundingBox
  }


  protected onKeyDown(event) {
    if (event.code === 'Escape' || event.keyCode === 27) {
      this.reset();
    }
    else if (event.code === 'Delete') {
      this.deleteElemenmt(this.selElement)

      //删除元素
    }
  }

  private reset() {
    this.resetSelEntity()
    this.threeController.visible = false
    ModelComponentData.modelComponent.value.dialogVisible = false
    this.boxHelper.visible = false
    if (this._rightRule) this._rightRule.show = false
    if (this._leftRule) this._leftRule.show = false
    if (this._frontRule) this._frontRule.show = false
    if (this._afterRule) this._afterRule.show = false
    if (this._topRule) this._topRule.show = false
    if (this._bottomRule) this._bottomRule.show = false
  }


  private deleteElemenmt(element: ElementData) {
    if (element && element.url) {
      ModelUtils.deleteExternalModel(element)
      this.reset();
    }
    else {
      ElMessage({
        message: 'Cannot delete original model',
        type: 'error',
      })
    }
  }



  public adsorbBottom(element: ElementData) {
    if (element != null && element.url) {
      element.show = false;
      let center = element.center.clone()
      let intersectData = App.scene.raycaster.getIntersectMeshPointByGPU(center, new Vector3(0, 0, -1))
      if (intersectData) {
        element.multiplyPosition(new Vector3(0, 0, -(intersectData.distance - (element.boundingBox.max.z - element.boundingBox.min.z) / 2)))
        element.computeBoundingSphere()
      }
      element.show = true
    }
  }


  public showDistance(element: ElementData) {
    if (element != null) {
      element.show = false;
      let center = element.center.clone()
      element.boundingBox.getSize(this._tempVector3)
      if (this._rightRule == null) {
        this._rightRule = new ThreeRuler()
        this.initRuler(this._rightRule,new Vector3(1, 0, 0))
      }
      this.showRule(this._rightRule,center,this._tempVector3.x / 2,new Vector3(1, 0, 0))

      if (this._leftRule == null) {
        this._leftRule = new ThreeRuler()
        this.initRuler(this._leftRule,new Vector3(-1, 0, 0))
      }
      this.showRule(this._leftRule,center,this._tempVector3.x / 2,new Vector3(-1, 0, 0))

      if (this._frontRule == null) {
        this._frontRule = new ThreeRuler()
        this.initRuler(this._frontRule,new Vector3(0, -1, 0))
      }
      this.showRule(this._frontRule,center,this._tempVector3.y / 2,new Vector3(0, -1, 0))

      if (this._afterRule == null) {
        this._afterRule = new ThreeRuler()
        this.initRuler(this._afterRule,new Vector3(0, 1, 0))
      }
      this.showRule(this._afterRule,center,this._tempVector3.y / 2,new Vector3(0, 1, 0))


      if (this._topRule == null) {
        this._topRule = new ThreeRuler()
        this.initRuler(this._topRule,new Vector3(0, 0, 1))
      }
      this.showRule(this._topRule,center,this._tempVector3.z / 2,new Vector3(0, 0, 1))

      if (this._bottomRule == null) {
        this._bottomRule = new ThreeRuler()
        this.initRuler(this._bottomRule,new Vector3(0, 0, -1))
      }
      this.showRule(this._bottomRule,center,this._tempVector3.z / 2,new Vector3(0, 0, -1))

      element.show = true
    }
  }


  public showRule(ruler: ThreeRuler, start: Vector3, offset:number,normal: Vector3) {
    let offset1=offset-0.5
    let startOffset1 = new Vector3(start.x + normal.x *offset1, start.y+normal.y*offset1, start.z+normal.z*offset1)
    let intersectData = App.scene.raycaster.getIntersectMeshPointByGPU(startOffset1, normal)
    if (intersectData) {
      let startOffset = new Vector3(start.x + normal.x *offset, start.y+normal.y*offset, start.z+normal.z*offset)
      let dis = startOffset1.distanceTo(intersectData.intersectPoint)-0.5
      if (dis < 0.001) {
        ruler.show = false
      }
      else {
        ruler.showRuler(startOffset, intersectData.intersectPoint)
      }
    }
    else {
      ruler.show = false
    }
  }

  private initRuler(ruler: ThreeRuler,normal: Vector3)
  {
    let rulerEvent = (event) => {
      if (event.key === 'Enter') {
        let offset = ruler.distance - ruler.value
        offset/=1000
        if (this.selElement) {

          let offsetVector3=normal.clone()
          offsetVector3.multiplyScalar(offset)
          this.selElement.multiplyPosition(offsetVector3)
          this.selElement.computeBoundingSphere()
          this.threeController.setElemet(this.selElement)
          this.showDistance(this.selElement)
          App.scene.setOrbitPoint(this.selElement.center.x,this.selElement.center.y,this.selElement.center.z)
          App.scene.enableRender()
        }
      }
    }
    ruler.input.addEventListener('keydown', rulerEvent);
  }
}