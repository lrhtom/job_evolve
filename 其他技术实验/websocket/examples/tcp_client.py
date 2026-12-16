"""TCP 最小 Echo 客户端示例（Class 封装）。"""

import socket


class TCPEchoClient:
    """最小 TCP 客户端封装。"""

    def __init__(self, host: str = "localhost", port: int = 9000):
        self.host = host
        self.port = port
        self.connection: socket.socket | None = None

    def connect(self) -> None:
        self.connection = socket.create_connection((self.host, self.port))

    def send(self, message: str) -> str:
        self.connection.sendall(message.encode())
        return self.connection.recv(1024).decode()

    def close(self) -> None:
        if self.connection:
            self.connection.close()
            self.connection = None


def main() -> None:
    client = TCPEchoClient()
    client.connect()
    try:
        print("返回:", client.send("hello tcp"))
    finally:
        client.close()


if __name__ == "__main__":
    main()
