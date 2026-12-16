"""TCP 最小 Echo 服务端示例（Class 封装，体现无边界字节流特性）。"""

import socket


class TCPEchoServer:
    """最小 TCP Echo 服务端（串行演示每次连接）。"""

    def __init__(self, host: str = "localhost", port: int = 9000):
        self.host = host
        self.port = port

    def handle_client(self, conn: socket.socket, addr: tuple[str, int]) -> None:
        """读取单条连接的字节流并原样回显。"""
        print("已连接:", addr)
        with conn:
            while data := conn.recv(1024):
                print("收到:", data.decode())
                conn.sendall(b"echo: " + data)

    def start(self) -> None:
        """启动 TCP 监听并循环接收连接。"""
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as server:
            server.bind((self.host, self.port))
            server.listen()
            print(f"TCP Echo 服务端已启动: {self.host}:{self.port}")
            while True:
                conn, addr = server.accept()
                self.handle_client(conn, addr)


if __name__ == "__main__":
    try:
        TCPEchoServer().start()
    except KeyboardInterrupt:
        pass
