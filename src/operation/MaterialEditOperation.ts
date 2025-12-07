import { App } from "../App";
import { MaterialEditMenuComponent } from "../components/MaterialEdit/MaterialEditMenuComponent";
import { MaterialComponentData } from "../components/MaterialEdit/MaterialComponentData";
import { View3DComponent } from "../components/View3DComponent";
import { OperationBase } from "./OperationBase";
import { OperationType } from "./OperationType";

export class MaterialEditOperation extends OperationBase{

 
  constructor() {
    super()
    this.operationType = OperationType.MaterialEdit;
  }


  public Enter(): void {
    this.enter();
    this.selElemetByID(null);
    MaterialEditMenuComponent.editMenuComponent.value.dialogVisible=true
    App.scene.viewCube.show=false;
    MaterialEditMenuComponent.editMenuComponent.value.showEnvironmentlData();
  }
  public Quit(): void {
    this.quit();
    MaterialEditMenuComponent.editMenuComponent.value.dialogVisible=false
    this.selElemetByID(null);
    App.scene.setOutlinePass(null);
    MaterialComponentData.materialComponent.value.dialogVisible = false
    App.scene.viewCube.show=true;
  }

  protected onMouseUp(event: MouseEvent) {
    if(event.button==2) return
    let x = event.clientX - this.lastX;
    let y = event.clientY - this.lastY;
    if ((Math.abs(x) <= 1 && Math.abs(y) <= 0)) {
      let mesh = App.scene.raycaster.getIntersectMesh(event);
      if (mesh) {
        this.selElemetOnMaterialEditByID(mesh.id);
        App.scene.setOutlinePass([mesh.mesh]);
        MaterialComponentData.materialComponent.value.dialogVisible = true
        MaterialComponentData.materialComponent.value.showMeshMaterialData(mesh);
      }
      else {
       this. reset()
      }
    }
    App.scene.enableRender();
    this.lastX = null;
    this.lastY = null;
    this._moveId = null;
  }


  public reset()
  {
    this.selElemetOnMaterialEditByID(null);
    App.scene.setOutlinePass(null);
    MaterialComponentData.materialComponent.value.dialogVisible = false
    App.scene.enableRender();
  }
  public selElemetOnMaterialEditByID(id: number) {
    for (const iterator of App.scene.mapModels.values()) {
      if (iterator.allElementData.has(id)) {
        let element=iterator.allElementData.get(id);
        if (element.boundingBox) {
          App.scene.setOrbitPoint((element.boundingBox.min.x + element.boundingBox.max.x) / 2,
          (element.boundingBox.min.y + element.boundingBox.max.y) / 2,
          (element.boundingBox.min.z + element.boundingBox.max.z) / 2,)
        }
        break;
      }
    }
  }

  protected onKeyDown(event) {
    if (event.code === 'Escape' || event.keyCode === 27) {
      this. reset()
    }
   
  }


}