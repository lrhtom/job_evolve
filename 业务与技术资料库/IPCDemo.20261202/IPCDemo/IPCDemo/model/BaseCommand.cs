using Newtonsoft.Json;

namespace IPCDemo.model
{
    public class BaseCommand<T>
    {
        [JsonProperty("cmd")]
        public string Cmd { get; set; }

        [JsonProperty("billno")]
        public string BillNo { get; set; }

        [JsonProperty("target")]
        public int Target { get; set; }

        [JsonProperty("source")]
        public int Source { get; set; }

        [JsonProperty("msg")]
        public string Msg { get; set; }

        [JsonProperty("data")]
        public T Data { get; set; }
    }
}
