import { App } from "../App";
import { Vector3 } from "three";
import { OperationBase } from "./OperationBase";
import { OperationType } from "./OperationType";
import { ThreeRuler } from "../sence/ThreeRuler";

export class MeasureOperation extends OperationBase {



  private _tempRulers: ThreeRuler[];

  private _startPoint: Vector3;
  constructor(route) {
    super(route)
    this.operationType = OperationType.Measure;
    this._tempRulers=[]
    this._startPoint=null
  }

  public Enter(): void {
    this.enter();
    this.selElemetByID(null);
    console.log("进入测量")
  }
  public Quit(): void {
    this.quit();
    this.selElemetByID(null);
    this.clearRuler();
    console.log("退出测量")
  }

  protected onMouseUp(event: MouseEvent) {
    if (event.button == 2) return
    //super.onMouseUp(event)

    let x = event.clientX - this.lastX;
    let y = event.clientY - this.lastY;
    if ((Math.abs(x) <= 1 && Math.abs(y) <= 0)) {
      if(this._startPoint==null)
      {
        let intersectData =  App.scene.raycaster.getIntersectMesh(event)
        if(intersectData)
        {
          let curRuler=new ThreeRuler()
          curRuler.edit=false;
          this._tempRulers.push(new ThreeRuler())
          this._startPoint=intersectData.intersectPoint
        }
      }
      else
      {
        this.onMouseMove(event)
        this._startPoint=null
      }
    }
    this.lastX = null;
    this.lastY = null;
    this._moveId = null;


    
    App.scene.enableRender();
  }


  protected onMouseMove(event: MouseEvent) {
    if(this._startPoint!=null)
    {
      let intersectData =  App.scene.raycaster.getIntersectMesh(event)
      if(intersectData)
      {
        let curRuler=this._tempRulers[this._tempRulers.length-1]
        if(curRuler)
        {
          curRuler.showRuler(this._startPoint,intersectData.intersectPoint)
          App.scene.enableRender()
        }
      }
    }
  }


  protected onKeyDown(event) {
    if (event.code === 'Escape' || event.keyCode === 27) {
      this.clearRuler();
    }
    
  }

  private clearRuler()
  {
    for (const ruler of this._tempRulers) {
      ruler.dispose()
    }
    this._tempRulers=[]
    App.scene.enableRender()
  }
 

}