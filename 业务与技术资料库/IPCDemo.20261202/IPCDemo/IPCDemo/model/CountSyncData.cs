using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace IPCDemo.model
{
    internal class CountSyncData
    {
        [JsonProperty("doorId")]
        public int DoorId { get; set; }

        [JsonProperty("enterTotal")]
        public int EnterTotal { get; set; }

        [JsonProperty("leaveTotal")]
        public int LeaveTotal { get; set; }
    }
}
