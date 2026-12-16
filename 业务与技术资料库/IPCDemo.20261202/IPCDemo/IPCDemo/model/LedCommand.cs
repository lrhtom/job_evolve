using System;
using System.Collections.Generic;
using Newtonsoft.Json;

namespace IPCDemo.model
{
    public class LedCommand
    {
        [JsonProperty("led")]
        public int Led { get; set; }


        [JsonProperty("status")]
        public int Status { get; set; }

    }
}
