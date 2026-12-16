using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using System.Collections.Generic;
using System.IO;

namespace IPCDemo
{
    internal class MultJsonParse
    {
        /// <summary>
        /// 解决了多少JSON数据TCP粘包导致解析失败的问题
        /// </summary>
        /// <param name="input"></param>
        /// <returns></returns>
        public static List<JObject> ParseMultipleJsonObjects(string input)
        {
            var results = new List<JObject>();

            if (string.IsNullOrWhiteSpace(input))
                return results;

            using (var reader = new JsonTextReader(new StringReader(input)))
            {
                reader.SupportMultipleContent = true; // 关键：允许多个顶级 JSON 对象

                while (reader.Read())
                {
                    if (reader.TokenType == JsonToken.StartObject)
                    {
                        // 使用 JToken.ReadFrom 读取整个对象
                        var token = JToken.ReadFrom(reader);
                        if (token is JObject jObject)
                        {
                            results.Add(jObject);
                        }
                    }
                    // 忽略非对象类型（如数组、值等），根据你的协议可调整
                }
            }

            return results;
        }
    }
}
