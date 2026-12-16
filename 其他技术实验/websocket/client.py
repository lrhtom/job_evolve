import asyncio
import websockets
from model import message_model
class WebSocketEchoClient:
    """最小 WebSocket 客户端封装。"""

    def __init__(self, url: str = "ws://localhost:8765"):
        self.url = url
        self.connection = None

    async def connect(self) -> None:
        self.connection = await websockets.connect(self.url)

    async def send(self, message: str) -> str:
        await self.connection.send(message_model.chat("chat", message).get_json())
        return await self.connection.recv()

    async def close(self) -> None:
        if self.connection:
            await self.connection.close()
            self.connection = None


async def main() -> None:
  client = WebSocketEchoClient("ws://localhost:8765")
  await client.connect()
  try:
    while True:
      message = input("请输入要发送的消息（输入 'exit' 退出）：")
      if message.lower() == 'exit':
          break
      response = await client.send(message)
      print("返回:", response)
  finally:
    await client.close()


if __name__ == "__main__":
  asyncio.run(main())
