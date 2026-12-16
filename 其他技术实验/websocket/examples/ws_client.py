"""WebSocket 最小 Echo 客户端示例（Class 封装）。"""

import asyncio
import websockets


class WebSocketEchoClient:
    """最小 WebSocket 客户端封装。"""

    def __init__(self, url: str = "ws://localhost:8765"):
        self.url = url
        self.connection = None

    async def connect(self) -> None:
        self.connection = await websockets.connect(self.url)

    async def send(self, message: str) -> str:
        await self.connection.send(message)
        return await self.connection.recv()

    async def close(self) -> None:
        if self.connection:
            await self.connection.close()
            self.connection = None


async def main() -> None:
    client = WebSocketEchoClient()
    await client.connect()
    try:
        print("返回:", await client.send("hello websocket"))
    finally:
        await client.close()


if __name__ == "__main__":
    asyncio.run(main())
