using Newtonsoft.Json;

namespace IPCDemo.model
{
    public class DoorCommand
    {
        [JsonProperty("door")]
        public int Door { get; set; }


        [JsonProperty("status")]
        public int Status { get; set; }


        [JsonProperty("direct")]
        public int Direct { get; set; }
    }
}
