using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Revit2Gltf.glTF
{
    internal class glTFSetting
    {
        public bool useDraco { get; set; } = false;
        public string fileName { get; set; }

        public bool exportProperty { get; set; } = false;

        /// <summary>
        /// 是否将属性导出到数据库
        /// </summary>
        public bool exportPropertyToDb { get; set; } = false;

        /// <summary>
        /// 数据库API地址，例如 http://127.0.0.1:9091
        /// </summary>
        public string dbApiUrl { get; set; } = "http://127.0.0.1:9091";

        /// <summary>
        /// 模型标识，用于区分不同模型
        /// </summary>
        public string modelId { get; set; } = "default";
    }
}
