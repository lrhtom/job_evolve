using Newtonsoft.Json;

namespace IPCDemo.model
{
    public class PassMode
    {
        [JsonProperty("enter_mode")]
        public int EnterMode { get; set; }

        [JsonProperty("fr_mode")]
        public int FrMode { get; set; }
    }
}

