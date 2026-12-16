using Newtonsoft.Json;

namespace IPCDemo.model
{
    internal class EventData
    {
        [JsonProperty("door")]
        public int DoorId { get; set; }

        [JsonProperty("eventId")]
        public int EventId { get; set; }
    }
}
