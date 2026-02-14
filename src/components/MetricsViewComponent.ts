import { reactive, ref } from 'vue';

export class MetricsViewComponent {
  static visible = ref(false);
  static metrics = reactive({
    tPick: '--',
    tReq: '--',
    tDecode: '--',
    tBind: '--',
    tAttr: '--',
    deltaT: '--',
    cacheHit: null as boolean | null
  });
}
