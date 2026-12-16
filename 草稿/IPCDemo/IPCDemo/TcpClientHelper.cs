// 引入 TCP 套接字相关类型，这里会用到 TcpClient。
using System.Net.Sockets;
// 引入 Action<string>，用来把收到的文本通知给窗体。
using System;
// 引入 Task，让窗体可以等待连接操作完成。
using System.Threading.Tasks;

// 引入 Encoding，用 UTF-8 把字符串转换成字节。
using System.Text;
// 和 FormMain 放在同一个命名空间，方便窗体直接使用这个类。
namespace IPCDemo
{
    // 封装 TCP 连接，让窗体通过两个方法建立和关闭连接。
    public class TcpClientHelper
    {
        // 创建并保存客户端。private 限制外部访问，
        // readonly 让连接和关闭操作都使用初始化时创建的实例。
        private readonly TcpClient _tcpClient = new TcpClient();

        // 接收服务器 IP 和端口，返回代表这次连接操作的 Task。
        public Task ConnectAsync(string ip, int port)
        {
            // 启动异步连接，把 Task 交给调用方用 await 等待。
            return _tcpClient.ConnectAsync(ip, port);
        }
        // 接收要发出的 JSON 字符串，返回可以等待的写入任务。
        public Task SendAsync(string message)
        {
            // TCP 流传输的是字节，因此先按 UTF-8 编码。
            byte[] bytes = Encoding.UTF8.GetBytes(message);

            // 取得已建立连接的网络流，发送和接收都使用它。
            NetworkStream stream = _tcpClient.GetStream();

            // 从第 0 个字节开始，把整个报文写入网络流。
            return stream.WriteAsync(bytes, 0, bytes.Length);
        }
        // 提供关闭入口，后面让窗体在退出时调用。
        public void Disconnect()
        {
            // 关闭连接并释放底层套接字资源。
            _tcpClient.Close();
        }

        // 收到一段文本时触发，订阅方可以处理这段文本。
        public event Action<string> MessageReceived;

        // 连接建立后持续读取，闸机以后主动上报的消息也走这里。
        public async Task ReceiveLoopAsync()
        {
            // 取得同一条 TCP 连接的网络流。
            NetworkStream stream = _tcpClient.GetStream();

            // 分配一块可重复使用的空间，每次最多读取 4096 字节。
            byte[] bytes = new byte[4096];

            // 用同一个解码器处理所有读取，保留跨两次读取的字符字节。
            Decoder decoder = Encoding.UTF8.GetDecoder();

            // 按编码器给出的最大字符数分配输出空间。
            char[] chars = new char[Encoding.UTF8.GetMaxCharCount(bytes.Length)];

            // 一次读取结束后继续等下一段数据。
            while (true)
            {
                // 异步等待字节，等待期间窗体可以继续响应。
                int bytesRead = await stream.ReadAsync(bytes, 0, bytes.Length);

                // 读到 0 字节表示对方已结束发送。
                if (bytesRead == 0)
                {
                    // 结束接收循环，把控制权交还给调用方。
                    return;
                }

                // 只解码实际读到的字节。false 表示后续还可能有字节。
                int charCount = decoder.GetChars(bytes, 0, bytesRead, chars, 0, false);

                // 有完整字符时才通知窗体。
                if (charCount > 0)
                {
                    // ?. 表示有订阅者时才触发事件。
                    MessageReceived?.Invoke(new string(chars, 0, charCount));
                }
            }
        }
    }
}