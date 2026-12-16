"""WebSocket 最小 Echo 服务端示例（Class 封装）。"""

import asyncio
import websockets


class WebSocketEchoServer:
    """最小 WebSocket Echo 服务端。"""

    def __init__(self, host: str = "localhost", port: int = 8765):
        self.host = host
        self.port = port

    async def echo(self, conn) -> None:
        """处理单个客户端连接并回显消息。"""
        async for message in conn:
            print("收到:", message)
            await conn.send(f"echo: {message}")

    async def start(self) -> None:
        """启动服务并持续监听。"""
        async with websockets.serve(self.echo, self.host, self.port):
            print(f"WebSocket Echo 服务端已启动: ws://{self.host}:{self.port}")
            await asyncio.Future()


if __name__ == "__main__":
    try:
        asyncio.run(WebSocketEchoServer("localhost", 8765).start())
    except KeyboardInterrupt:
        pass
