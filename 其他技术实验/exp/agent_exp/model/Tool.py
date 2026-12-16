# ==================== 示例工具 + 安全守卫 ====================
class SafeInfoTool:
    name = "query_doc"
    description = "按白名单主题查本地知识"

    def __init__(self, allowed_topics):
        self.allowed_topics = allowed_topics
        self.parameters = {
            "type": "object",
            "properties": {
                "topic": {"type": "string", "enum": list(allowed_topics)},
            },
            "required": ["topic"],
        }

    def execute(self, args):
        topic = args.get("topic", "")
        if topic not in self.allowed_topics:
            topics = ", ".join(self.allowed_topics)
            raise PermissionError(f'topic "{topic}" 不在安全白名单内（可用: {topics}）')
        return self.allowed_topics[topic]


