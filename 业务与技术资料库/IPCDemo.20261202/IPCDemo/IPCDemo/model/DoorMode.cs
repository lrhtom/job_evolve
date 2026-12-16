using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Newtonsoft.Json;

namespace IPCDemo.model
{
    internal class DoorMode
    {

        [JsonProperty("door_1")]
        public int door_1 { get; set; }

        [JsonProperty("door_2")]
        public int door_2 { get; set; }


    }
}
