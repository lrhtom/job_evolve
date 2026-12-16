using IPCDemo.model;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Configuration;
using System.Data;
using System.Drawing;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
namespace IPCDemo
{
    public partial class FormMain : Form
    {
        public FormMain()
        {
            InitializeComponent();
            // 控件创建好后订阅事件，让收到的文本能写进日志框。
            _tcpClientHelper.MessageReceived += TcpClientHelper_MessageReceived;
        }

        // 窗体持有连接对象，打开时建立连接，关闭时释放连接。
        private readonly TcpClientHelper _tcpClientHelper = new TcpClientHelper();

        // Load 是窗体的加载事件。加上 async 后，方法里可以用 await。
        private async void FormMain_Load(object sender, EventArgs e)
        {
            // 先写启动日志，确认窗体已经进入 Load 事件。
            RunLog("IPC Demo 已启动");

            // 从 App.config 读取服务器地址。
            string serverIp = ConfigurationManager.AppSettings["ServerIP"];

            // 配置值以字符串读出，连接前再把端口转成整数。
            string serverPort = ConfigurationManager.AppSettings["ServerPort"];

            // 提前检查地址和端口，避免用无效配置发起连接。
            if (string.IsNullOrWhiteSpace(serverIp) ||
                !int.TryParse(serverPort, out int port) ||
                port < 1 || port > 65535)
            {
                // 把原因显示在日志框里，方便回到配置文件检查。
                RunLog("闸机地址或端口配置有误");

                // 结束本次 Load 处理，跳过连接。
                return;
            }

            // 成功和失败各自生成一条结果，最后统一写入日志。
            string result;

            // TCP 连接可能失败，把连接操作放进 try 以便处理异常。
            try
            {
                // 等连接完成。等待期间，窗体仍能响应操作。
                await _tcpClientHelper.ConnectAsync(serverIp, port);

                // 能执行到这里，说明 TCP 连接已经建立。
                result = $"TCP 连接成功 {serverIp}:{port}";
            }
            catch (Exception ex)
            {
                // 窗体仍打开时，显示连接失败的原因。
                if (!IsDisposed && !Disposing)
                {
                    // 这条日志专门记录 TCP 连接失败。
                    RunLog($"TCP 连接失败 {ex.Message}");
                }

                // 连接失败就结束加载处理，避免继续发送注册报文。
                return;
            }

            // 走到这里说明连接成功，再确认窗体还开着。
            if (!IsDisposed && !Disposing)
            {
                // 先显示连接成功，日志顺序与实际执行顺序一致。
                RunLog(result);

                // 再通过这条 TCP 连接发送注册请求。
                await RegisterClientAsync();

                // 注册报文发出后开始持续读取闸机回包。
                await ReceiveFromGateAsync();
            }

        }

        // 窗体关闭时，WinForms 会调用这个方法。
        protected override void OnFormClosed(FormClosedEventArgs e)
        {
            // 关闭 TCP 连接并释放客户端资源。
            _tcpClientHelper.Disconnect();

            // 继续执行 WinForms 原有的窗体关闭流程。
            base.OnFormClosed(e);
        }
        // 组装并发送上位机注册请求。
        private async Task RegisterClientAsync()
        {
            // 复用上一课的命令模型，Data 放入本次注册的参数。
            var command = new BaseCommand<object>
            {
                // 告诉闸机服务要执行客户端注册。
                Cmd = "REG_CLIENT",

                // 用当前时间生成流水号，便于和回包对应。
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),

                // 33 是闸机控制端的协议地址。
                Target = 33,

                // 1 是上位机的协议地址。
                Source = 1,

                // 沿用原版报文里的说明文本。
                Msg = "Client Regist",

                // 原版用 client_type = 1 表示上位机客户端。
                Data = new { client_type = 1 }
            };

            // 把命令对象序列化为发给闸机的 JSON。
            string json = JsonConvert.SerializeObject(command);

            // 成功或失败都会生成一条日志。
            string result;

            // 单独处理发送失败，让日志能区分连接和发送两个阶段。
            try
            {
                // 等字节写入 TCP 流后，再记录发送成功。
                await _tcpClientHelper.SendAsync(json);

                // 保留实际发出的报文，方便以后对照回包。
                result = $"已发送 {json}";
            }
            catch (Exception ex)
            {
                // 记录发送阶段的错误和原因。
                result = $"REG_CLIENT 发送失败 {ex.Message}";
            }

            // 等待发送期间窗体可能被关闭，先检查控件是否还可用。
            if (!IsDisposed && !Disposing)
            {
                // 将发送结果显示到日志框。
                RunLog(result);
            }
        }
        private void RunLog(string message)
        {
            tbLog.AppendText($"[{DateTime.Now:HH:mm:ss}] {message}{Environment.NewLine}");
            tbLog.ScrollToCaret();
        }
        // 每次接收事件触发时，把这段原始文本显示出来。
        private void TcpClientHelper_MessageReceived(string text)
        {
            // 确认窗体还开着，日志框仍可使用。
            if (!IsDisposed && !Disposing)
            {
                // 用「收到」区分入站文本和之前的发送日志。
                RunLog($"收到 {text}");
            }
        }

        // 负责启动接收循环，以及显示接收结束的原因。
        private async Task ReceiveFromGateAsync()
        {
            // 保存接收结束时要显示的日志。
            string result;

            // 区分远端正常关闭和读取时发生异常。
            try
            {
                // 接收循环一直运行到远端结束发送或读取失败。
                await _tcpClientHelper.ReceiveLoopAsync();

                // 循环正常返回表示读到了 0 字节。
                result = "闸机已结束发送";
            }
            catch (Exception ex)
            {
                // 留下异常原因，便于排查断线。
                result = $"TCP 接收失败 {ex.Message}";
            }

            // 如果用户已经关窗，就跳过界面更新。
            if (!IsDisposed && !Disposing)
            {
                // 把接收结果显示在日志框。
                RunLog(result);
            }
        }
        private void textBox1_TextChanged(object sender, EventArgs e)
        {

        }

        private void btnGetDoorStatus_Click(object sender, EventArgs e)
        {
            GetDoorStatus();
        }

        private void GetDoorStatus()
        {
            var command = new BaseCommand<object>
            {
                Cmd = "QUERY_DOOR_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Query Door Status",
                Data = null
            };

            RunLog(JsonConvert.SerializeObject(command));
        }
    }
}
