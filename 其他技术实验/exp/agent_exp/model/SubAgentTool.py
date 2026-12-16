import agent_loop as agent_loop
# ==================== 子 Agent 封装 ====================
class SubAgentTool:
    name = "delegate_to_researcher"
    description = "把调研子任务委派给独立子 Agent，不污染主对话上下文"
    parameters = {
        "type": "object",
        "properties": {"task": {"type": "string"}},
        "required": ["task"],
    }

    def __init__(self, agent_name, base_url, model, child_reg, *, api_key=None):
        self.agent_name = agent_name
        self.base_url = base_url
        self.model = model
        self.child_reg = child_reg
        self.api_key = api_key

    def execute(self, args):
        task = args.get("task", "")
        # 参照 codex_desktop_normalize.go 的父子消息信封格式：
        envelope = f'Agent message from "/root" to "{self.agent_name}":\n{task}'
        print("  [Multi-Agent 派发]", envelope.replace("\n", " -> "))
        # 子 Agent 拥有独立 messages 历史与更小权限工具箱，互不污染！
        reply, _ = agent_loop.run_agent_loop(
            self.base_url,
            self.model,
            self.child_reg,
            [
                {"role": "system", "content": "你是资料查询子 Agent。先调用 query_doc，再用一句话汇报查到的事实。"},
                {"role": "user", "content": envelope},
            ],
            max_steps=4,
            api_key=self.api_key,
        )
        return reply
