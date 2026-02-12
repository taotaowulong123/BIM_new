import { reactive, ref } from 'vue';

export class MetricsViewComponent {
  static visible = ref(false);
  static metrics = reactive({
    tPick: '0.0',
    tReq: '0.0',
    tDecode: '0.0',
    tBind: '0.0',
    tAttr: '0.0',
    deltaT: '0.0',
    cacheHit: false
  });
}
