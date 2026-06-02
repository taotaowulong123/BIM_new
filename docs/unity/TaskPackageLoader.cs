using System;
using System.Collections;
using System.Collections.Generic;
using GLTFast;
using UnityEngine;
using UnityEngine.Networking;

[Serializable]
public class MrTaskPackage
{
    public string taskId;
    public string targetGuid;
    public string targetModelUrl;
    public string[] contextModelUrls;
}

public class TaskPackageLoader : MonoBehaviour
{
    [SerializeField] private string serverBaseUrl = "http://localhost:9090";
    [SerializeField] private string taskId = "1";
    [SerializeField] private Transform modelRoot;

    private void Start()
    {
        if (modelRoot == null)
        {
            modelRoot = transform;
        }

        StartCoroutine(LoadTaskPackage());
    }

    private IEnumerator LoadTaskPackage()
    {
        var packageUrl = $"{serverBaseUrl.TrimEnd('/')}/api/task/{taskId}/package";
        using var request = UnityWebRequest.Get(packageUrl);
        yield return request.SendWebRequest();

        if (request.result != UnityWebRequest.Result.Success)
        {
            Debug.LogError($"Task package request failed: {request.error}");
            yield break;
        }

        var response = JsonUtility.FromJson<ApiResponse<MrTaskPackage>>(request.downloadHandler.text);
        if (response == null || response.data == null)
        {
            Debug.LogError("Task package response is empty.");
            yield break;
        }

        var urls = new List<string>();
        if (!string.IsNullOrEmpty(response.data.targetModelUrl))
        {
            urls.Add(response.data.targetModelUrl);
        }
        if (response.data.contextModelUrls != null)
        {
            urls.AddRange(response.data.contextModelUrls);
        }

        foreach (var url in urls)
        {
            yield return LoadGlb(AbsoluteUrl(url));
        }
    }

    private IEnumerator LoadGlb(string url)
    {
        var gltf = new GltfImport();
        var task = gltf.Load(url);
        while (!task.IsCompleted)
        {
            yield return null;
        }

        if (!task.Result)
        {
            Debug.LogError($"GLB load failed: {url}");
            yield break;
        }

        var instanceTask = gltf.InstantiateMainSceneAsync(modelRoot);
        while (!instanceTask.IsCompleted)
        {
            yield return null;
        }
    }

    private string AbsoluteUrl(string url)
    {
        if (url.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
            || url.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        {
            return url;
        }

        return $"{serverBaseUrl.TrimEnd('/')}/{url.TrimStart('/')}";
    }
}

[Serializable]
public class ApiResponse<T>
{
    public string code;
    public string msg;
    public T data;
}
