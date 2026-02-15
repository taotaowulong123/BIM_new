import { ref } from "vue";

export class View3DComponent
{
  public static showLoading = ref(false);
  public static loadingProgress = ref(0); // 0~100
  public static loadingText = ref('模型下载中');
}