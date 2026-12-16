import json
import threading
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


# ==================== 1. 统一手脚：Tool 与 Registry（对应 app/tools/tools.go） ====================
"""
这是user数据
{
            "role": "user",
            "content": "把「什么是 Agent Harness」委派给子 Agent 查本地资料，再用一两句中文总结。 ",
  }

这是system数据

"""
class Registry:
    def __init__(self):
        self.tools = {}
        self.memory = [{
            "role": "system",
            "content": (
                "你是一个通过工具协作完成任务的中文助手。"
                "先理解当前用户的目标，并结合已有对话历史回答。简单问题可以直接作答。"
                "需要查询本地资料时，调用 delegate_to_researcher，"
                "将任务目标、必要上下文和期望结果写入 task 参数。"
                "仅使用当前请求提供的工具，并遵守工具的参数约束。"
                "工具出错时，根据报错在允许范围内修正调用。"
                "根据实际工具结果整理最终答复，明确区分资料事实与推断。"
                "资料不足或任务超出当前能力时，如实说明原因和缺少的信息。"
                "使用清晰、准确、适合初学者的中文回复，操作说明按步骤给出。"
            ),
        }]

    def register(self, tool):
        self.tools[tool.name] = tool

    def tool_defs(self):
        return [
            {
                "type": "function",
                "function": {
                    "name": t.name,
                    "description": t.description,
                    "parameters": t.parameters,
                },
            }
            for t in self.tools.values()
        ]

    def execute(self, name, args):
        if name not in self.tools:
            raise ValueError(f"unknown tool: {name}")
        return self.tools[name].execute(args)
