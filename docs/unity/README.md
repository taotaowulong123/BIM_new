# Unity 最小任务包加载验证

目标：先证明平台生成的 MR 任务包可以被 Unity 客户端按需加载，不依赖 HoloLens。

## 依赖

- Unity 2021 LTS 或更高
- NuGet/UPM 包：`com.atteneder.gltfast`

## 使用

1. 把 `TaskPackageLoader.cs` 放到 Unity 项目的 `Assets/Scripts/`。
2. 新建一个空物体，挂载 `TaskPackageLoader`。
3. 填写 `Server Base Url`，例如 `http://localhost:9090`。
4. 填写 `Task Id`，点击运行。

运行后脚本会请求：

```text
GET /api/task/{taskId}/package
```

然后依次下载并加载：

- `targetModelUrl`
- `contextModelUrls`

