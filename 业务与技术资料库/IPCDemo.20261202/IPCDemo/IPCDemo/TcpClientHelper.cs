using System;
using System.Net.Sockets;
using System.Text;
using System.Threading.Tasks;

namespace IPCDemo
{
    public class TcpClientHelper
    {
        private TcpClient _tcpClient;
        private NetworkStream _networkStream;
        private bool _isConnected = false;
        private readonly Encoding _encoding = Encoding.UTF8;

        // 事件：当接收到消息时触发
        public event Action<string> MessageReceived;

        // 属性：是否已连接
        public bool IsConnected => _isConnected;

        /// <summary>
        /// 异步连接到服务器
        /// </summary>
        public async Task<bool> ConnectAsync(string ip, int port)
        {
            try
            {
                _tcpClient = new TcpClient();
                await _tcpClient.ConnectAsync(ip, port);
                _networkStream = _tcpClient.GetStream();
                _isConnected = true;

                // 启动接收循环
                _ = ReceiveLoopAsync();
                return true;
            }
            catch (Exception ex)
            {
                OnMessageReceived($"[Error] 连接失败: {ex.Message}");
                return false;
            }
        }

        /// <summary>
        /// 异步发送消息
        /// </summary>
        public async Task SendAsync(string message)
        {
            if (!_isConnected || _networkStream == null || !_networkStream.CanWrite)
            {
                OnMessageReceived("[Error] 未连接或无法发送数据");
                return;
            }

            try
            {
                byte[] data = _encoding.GetBytes(message);
                await _networkStream.WriteAsync(data, 0, data.Length);
                await _networkStream.FlushAsync();
            }
            catch (Exception ex)
            {
                OnMessageReceived($"[Error] 发送失败: {ex.Message}");
                Disconnect();
            }
        }

        /// <summary>
        /// 断开连接
        /// </summary>
        public void Disconnect()
        {
            _isConnected = false;
            _networkStream?.Close();
            _networkStream?.Dispose();
            _tcpClient?.Close();
            _tcpClient?.Dispose();

            _networkStream = null;
            _tcpClient = null;

            OnMessageReceived("[Info] 已断开连接");
        }

        /// <summary>
        /// 接收数据的循环（后台任务）
        /// </summary>
        private async Task ReceiveLoopAsync()
        {
            byte[] buffer = new byte[4096];
            try
            {
                while (_isConnected && _tcpClient != null && _tcpClient.Connected)
                {
                    if (_networkStream == null || !_networkStream.CanRead) break;

                    int bytesRead = await _networkStream.ReadAsync(buffer, 0, buffer.Length);
                    if (bytesRead == 0) break; // 连接关闭

                    string received = _encoding.GetString(buffer, 0, bytesRead);
                    OnMessageReceived(received);
                }
            }
            catch (Exception ex)
            {
                OnMessageReceived($"[Error] 接收数据异常: {ex.Message}");
            }
            finally
            {
                Disconnect();
            }
        }

        /// <summary>
        /// 触发 MessageReceived 事件（线程安全）
        /// </summary>
        private void OnMessageReceived(string message)
        {
            MessageReceived?.Invoke(message);
        }
    }
}
