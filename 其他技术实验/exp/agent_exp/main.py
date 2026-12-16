import agent_loop as agent_loop
import model.Agent as modelRegistry
import model.Tool as modelSafeInfoTool
import model.SubAgentTool as modelSubAgentTool


if __name__ == "__main__":
    """使用 DeepSeek API 进行多 Agent 协作。"""
    base_url = "https://api.deepseek.com"
    model_name = "deepseek-flash"
    api_key = "sk-edc330dde3084637930be5aa4046761f"  # 在引号内填写 DeepSeek API Key。

    """ 健壮性检查"""
    if not api_key.strip():
        raise SystemExit("请先在 main.py 中填写 DeepSeek API Key。")

    """ 初始化子 Agent 和父 Agent 的注册表 """
    child_reg = modelRegistry.Registry()
    child_reg.register(modelSafeInfoTool.SafeInfoTool({
        "agent": "Agent Harness = 循环大脑 + 工具箱 + 上下文控制 + 安全守卫 + 持久化记忆",
    }))
    parent_reg = modelRegistry.Registry()
    parent_reg.register(
        modelSubAgentTool.SubAgentTool("/root/child", base_url, model_name, child_reg, api_key=api_key)
    )
    """跑一轮主 Agent + 子 Agent 协作"""
    while True:
        user_input = input("请输入要发送的消息（输入 'exit' 退出）：")
        if user_input.lower() == 'exit':
            break
        parent_reg.memory.append({"role": "user", "content": user_input})
        ans, final_hist = agent_loop.run_agent_loop(
          base_url,model_name,parent_reg,
          parent_reg.memory,max_steps=6,api_key=api_key,
        )
        print(f"总消息条数: {len(final_hist)}\n最终回答: {ans}")
