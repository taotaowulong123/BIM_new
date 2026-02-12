import { App } from "../App";
import { OperationBase } from "./OperationBase";
import { OperationType } from "./OperationType";
import { Frustum, Matrix4, Vector3 } from "three";

/**
 * 框选隐藏操作：拖拽矩形框选区域，释放后框内构件全部隐藏
 */
export class BoxSelectHideOperation extends OperationBase {
  private isDragging = false;
  private startX = 0;
  private startY = 0;
  private selectionBox: HTMLDivElement | null = null;

  constructor(route) {
    super(route);
    this.operationType = OperationType.BoxSelectHide;
  }

  protected enter(): void {
    this.eventListener(true);
    App.scene.renderer.domElement.style.cursor = 'crosshair';
    // 框选模式下禁用轨道控制器
    App.scene.controls.enabled = false;
  }

  protected quit(): void {
    this.removeSelectionBox();
    App.scene.renderer.domElement.style.cursor = '';
    App.scene.controls.enabled = true;
    this.eventListener(false);
  }

  protected onMouseDown(event: MouseEvent) {
    if (event.button !== 0) return; // 只响应左键
    this.isDragging = true;
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.createSelectionBox(event.clientX, event.clientY);
  }

  protected onMouseMove(event: MouseEvent) {
    if (!this.isDragging || !this.selectionBox) return;
    this.updateSelectionBox(event.clientX, event.clientY);
  }

  protected onMouseUp(event: MouseEvent) {
    if (event.button !== 0 || !this.isDragging) return;
    this.isDragging = false;

    const endX = event.clientX;
    const endY = event.clientY;

    // 拖拽距离太小，忽略
    if (Math.abs(endX - this.startX) < 5 || Math.abs(endY - this.startY) < 5) {
      this.removeSelectionBox();
      return;
    }

    this.hideElementsInRect(this.startX, this.startY, endX, endY);
    this.removeSelectionBox();
  }

  /**
   * 将屏幕矩形转为 NDC 坐标，构建视锥体，隐藏框内构件
   */
  private hideElementsInRect(x1: number, y1: number, x2: number, y2: number) {
    const camera = App.scene.camera;
    const canvas = App.scene.renderer.domElement;
    const rect = canvas.getBoundingClientRect();

    // 屏幕坐标 → NDC [-1, 1]
    const ndcX1 = ((Math.min(x1, x2) - rect.left) / rect.width) * 2 - 1;
    const ndcX2 = ((Math.max(x1, x2) - rect.left) / rect.width) * 2 - 1;
    const ndcY1 = -((Math.min(y1, y2) - rect.top) / rect.height) * 2 + 1; // 上
    const ndcY2 = -((Math.max(y1, y2) - rect.top) / rect.height) * 2 + 1; // 下

    // 用相机投影矩阵构建完整视锥体
    const frustum = new Frustum();
    const projScreenMatrix = new Matrix4();
    projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projScreenMatrix);

    // 逆投影：NDC → 世界坐标，构建选择视锥体的 6 个裁剪平面
    const vpMatrix = projScreenMatrix; // view-projection matrix

    let hiddenCount = 0;
    for (const model of App.scene.mapModels.values()) {
      for (const element of model.allElementData.values()) {
        if (!element.show) continue;
        const box = element.boundingBox;
        if (!box) continue;

        // 将 AABB 8 个顶点投影到 NDC，检查是否在选择矩形内
        if (this.isBoxInScreenRect(box, vpMatrix, ndcX1, ndcX2, ndcY1, ndcY2)) {
          element.show = false;
          hiddenCount++;
        }
      }
    }

    if (hiddenCount > 0) {
      App.scene.enableRender();
    }
  }

  /**
   * 检查 3D AABB 的中心点投影是否落在屏幕矩形内
   */
  private isBoxInScreenRect(
    box: any,
    vpMatrix: Matrix4,
    ndcX1: number, ndcX2: number,
    ndcY1: number, ndcY2: number
  ): boolean {
    const center = new Vector3();
    box.getCenter(center);

    // 手动做投影 + 透视除法（避免 w<=0 时结果错误）
    const e = vpMatrix.elements;
    const x = center.x, y = center.y, z = center.z;
    const w = e[3] * x + e[7] * y + e[11] * z + e[15];
    if (w <= 0) return false; // 在相机后面

    const ndcX = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w;
    const ndcY = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;

    return ndcX >= ndcX1 && ndcX <= ndcX2 && ndcY >= ndcY2 && ndcY <= ndcY1;
  }

  private createSelectionBox(x: number, y: number) {
    this.removeSelectionBox();
    const box = document.createElement('div');
    box.style.position = 'fixed';
    box.style.left = x + 'px';
    box.style.top = y + 'px';
    box.style.width = '0px';
    box.style.height = '0px';
    box.style.border = '2px dashed #00eaff';
    box.style.backgroundColor = 'rgba(0, 234, 255, 0.1)';
    box.style.pointerEvents = 'none';
    box.style.zIndex = '99999';
    box.style.boxShadow = '0 0 8px rgba(0, 234, 255, 0.4)';
    document.body.appendChild(box);
    this.selectionBox = box;
  }

  private updateSelectionBox(x: number, y: number) {
    if (!this.selectionBox) return;
    const left = Math.min(this.startX, x);
    const top = Math.min(this.startY, y);
    const width = Math.abs(x - this.startX);
    const height = Math.abs(y - this.startY);
    this.selectionBox.style.left = left + 'px';
    this.selectionBox.style.top = top + 'px';
    this.selectionBox.style.width = width + 'px';
    this.selectionBox.style.height = height + 'px';
  }

  private removeSelectionBox() {
    if (this.selectionBox) {
      this.selectionBox.remove();
      this.selectionBox = null;
    }
  }
}
