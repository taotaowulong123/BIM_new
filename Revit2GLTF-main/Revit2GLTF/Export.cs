
using Autodesk.Revit.DB;
using Autodesk.Revit.UI;
using Microsoft.Win32;
using Newtonsoft.Json;
using Revit2Gltf.glTF;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Text;
using System.Windows;
using Document = Autodesk.Revit.DB.Document;


namespace Revit2Gltf
{
    [Autodesk.Revit.Attributes.Transaction(Autodesk.Revit.Attributes.TransactionMode.Manual)]
    [Autodesk.Revit.Attributes.Regeneration(Autodesk.Revit.Attributes.RegenerationOption.Manual)]
    [Autodesk.Revit.Attributes.Journaling(Autodesk.Revit.Attributes.JournalingMode.NoCommandData)]
    public class Export : Autodesk.Revit.UI.IExternalCommand
    {
        public Result Execute(ExternalCommandData commandData, ref string message, ElementSet elements)
        {
            UIDocument uidoc = commandData.Application.ActiveUIDocument;
            Document doc = uidoc.Document;


            MainWindow mainWindow = new MainWindow();

            if(mainWindow.ShowDialog()==true)
            {
                Stopwatch stopWatch = new Stopwatch();
                stopWatch.Start();
                glTFSetting setting = new glTFSetting();
                setting.useDraco = (bool)mainWindow.useDraco.IsChecked;
                setting.fileName = mainWindow.fileName.Text;
                setting.exportProperty = (bool)mainWindow.exportProperty.IsChecked;
                setting.exportPropertyToDb = (bool)mainWindow.exportPropertyToDb.IsChecked;
                setting.dbApiUrl = mainWindow.dbApiUrl.Text;
                setting.modelId = mainWindow.modelId.Text;
                glTFExportContext context = new glTFExportContext(doc, setting);
                CustomExporter exporter = new CustomExporter(doc, context);
                exporter.IncludeGeometricObjects = false;
                exporter.ShouldStopOnError = true;
                exporter.Export(new List<ElementId>() { doc.ActiveView.Id });

                // 导出属性到数据库
                string dbMsg = "";
                if (setting.exportPropertyToDb)
                {
                    try
                    {
                        dbMsg = ExportPropertyToDatabase(doc, setting);
                    }
                    catch (Exception ex)
                    {
                        dbMsg = "导出属性到数据库失败: " + ex.Message;
                    }
                }

                stopWatch.Stop();

                TaskDialog mainDialog = new TaskDialog("Revit2GLTF");
                string content = "success! time is:" + stopWatch.Elapsed.TotalSeconds + "s";
                if (!string.IsNullOrEmpty(dbMsg))
                {
                    content += "\n" + dbMsg;
                }
                content += "\n" + "<a href=\"https://cowboy1997.github.io/Revit2GLTF/threejs/index?\">" + "open your glb model</a>";
                mainDialog.MainContent = content;
                mainDialog.Show();

            }
            return Result.Succeeded;
        }

        /// <summary>
        /// 遍历所有可见元素（含链接模型），提取属性并批量POST到数据库API
        /// </summary>
        private string ExportPropertyToDatabase(Document doc, glTFSetting setting)
        {
            var propertyList = new List<object>();

            // 1. 收集宿主文档的构件
            CollectElementProperties(doc, setting.modelId, propertyList);

            // 2. 收集所有链接模型的构件
            FilteredElementCollector linkCollector = new FilteredElementCollector(doc);
            linkCollector.OfClass(typeof(RevitLinkInstance));
            int linkCount = 0;
            foreach (RevitLinkInstance linkInstance in linkCollector)
            {
                Document linkedDoc = linkInstance.GetLinkDocument();
                if (linkedDoc != null)
                {
                    int before = propertyList.Count;
                    CollectElementProperties(linkedDoc, setting.modelId, propertyList);
                    linkCount += propertyList.Count - before;
                }
            }

            if (propertyList.Count == 0)
            {
                return "未找到可导出的构件属性";
            }

            // 先清理旧数据
            string deleteUrl = setting.dbApiUrl + "/bim/property?modelId=" + Uri.EscapeDataString(setting.modelId);
            HttpDelete(deleteUrl);

            // 分批发送（每批500条）
            int batchSize = 500;
            int sent = 0;
            for (int i = 0; i < propertyList.Count; i += batchSize)
            {
                int count = Math.Min(batchSize, propertyList.Count - i);
                var batch = propertyList.GetRange(i, count);
                string json = JsonConvert.SerializeObject(batch);
                string url = setting.dbApiUrl + "/bim/property/batch";
                HttpPost(url, json);
                sent += count;
            }

            return "已导出 " + sent + " 个构件属性到数据库（宿主: " + (sent - linkCount) + ", 链接模型: " + linkCount + "）";
        }

        /// <summary>
        /// 从指定文档收集模型构件的属性
        /// </summary>
        private void CollectElementProperties(Document doc, string modelId, List<object> propertyList)
        {
            FilteredElementCollector collector = new FilteredElementCollector(doc);
            collector.WhereElementIsNotElementType();

            foreach (Element e in collector)
            {
                if (e.Category == null) continue;
                if ((int)e.Category.CategoryType != 1) continue;

                try
                {
                    var parameters = glTFUtil.GetParameter(e);
                    string parametersJson = parameters != null ? JsonConvert.SerializeObject(parameters) : "[]";

                    propertyList.Add(new
                    {
                        modelId = modelId,
                        elementId = e.Id.IntegerValue,
                        uniqueId = e.UniqueId,
                        name = e.Name ?? "",
                        properties = parametersJson
                    });
                }
                catch
                {
                    // 跳过无法获取属性的元素
                }
            }
        }

        private void HttpPost(string url, string json)
        {
            var request = (HttpWebRequest)WebRequest.Create(url);
            request.Method = "POST";
            request.ContentType = "application/json;charset=utf-8";
            request.Timeout = 60000;
            byte[] data = Encoding.UTF8.GetBytes(json);
            request.ContentLength = data.Length;
            using (var stream = request.GetRequestStream())
            {
                stream.Write(data, 0, data.Length);
            }
            using (var response = (HttpWebResponse)request.GetResponse())
            using (var reader = new StreamReader(response.GetResponseStream(), Encoding.UTF8))
            {
                reader.ReadToEnd();
            }
        }

        private void HttpDelete(string url)
        {
            try
            {
                var request = (HttpWebRequest)WebRequest.Create(url);
                request.Method = "DELETE";
                request.Timeout = 30000;
                using (var response = (HttpWebResponse)request.GetResponse())
                using (var reader = new StreamReader(response.GetResponseStream(), Encoding.UTF8))
                {
                    reader.ReadToEnd();
                }
            }
            catch
            {
                // 如果删除失败（如首次导入），忽略
            }
        }
    }
}
