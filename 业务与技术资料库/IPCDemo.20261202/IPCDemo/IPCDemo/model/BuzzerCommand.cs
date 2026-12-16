using System;
using System.Collections.Generic;
using Newtonsoft.Json;


namespace IPCDemo.model
{
    public class BuzzerCommand
    {
        [JsonProperty("voice")]
        public int voiceID { get; set; }

    }
}
