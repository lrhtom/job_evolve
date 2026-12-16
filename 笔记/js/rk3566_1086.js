    const OUTLINES = {
      overview: [
        { label: "核心 KPI 与设备指纹", target: "view-overview" },
        { label: "SSH 与 8080 登录入口", target: "view-overview" },
        { label: "网络接口与活跃进程", target: "view-overview" },
      ],
      arch: [
        { label: "全链路网络/串口 SVG 图", target: "view-arch" },
        { label: "6 路 UART 串口映射表", target: "view-arch" },
        { label: "监听端口与活跃连接", target: "view-arch" },
      ],
      config: [
        { label: "12 个历史版本 tar 时间轴", target: "view-config" },
        { label: "config.json 生效配置全文", target: "view-config" },
        { label: "zstart.sh 与 monitor.ini", target: "view-config" },
      ],
      logs: [
        { label: "今日日志量化统计", target: "view-logs" },
        { label: "HEART_BEAT 心跳 JSON", target: "view-logs" },
        { label: "TD 串口十六进制实录帧", target: "view-logs" },
      ],
      risks: [
        { label: "6 项实扫隐患排雷清单", target: "view-risks" },
        { label: "常用只读诊断命令", target: "view-risks" },
      ],
      docs: [
        { label: "左侧：可折叠真实目录树", target: "view-docs" },
        { label: "右侧：职责、关联与只读命令", target: "view-docs" },
      ],
    };

    const LABELS = {
      overview: "00 总览与硬件",
      arch: "01 架构与串口",
      config: "02 配置与版本",
      logs: "03 日志与通信帧",
      risks: "04 排雷与运维",
      docs: "05 目录树与说明",
    };

    const DOC_TREE = [{"id": "n-userdata", "name": "userdata", "path": "/userdata", "kind": "dir", "badge": "核心分区", "size": "23G (已用 318M / 2%)", "mtime": "2026-01-19", "perm": "drwxr-xr-x root:root", "summary": "板卡核心持久化业务分区（/data 软链接指向此目录），重启或刷根文件系统时通常保留数据。", "detail": "存放闸机代理 GateAgent、Web 管理后台 manage_service、串口调试工具、Qt 运行环境包及无线配置。", "relation": "挂载自 /dev/mmcblk0p8；被 /etc/profile.d/zstart.sh 引用。", "note": "目前空间非常充裕（剩余约 22G），但 logs/ 需关注每日增长。", "cmd": "ls -la /userdata && df -h /userdata", "open": true, "children": [{"id": "n-app", "name": "app", "path": "/userdata/app", "kind": "dir", "badge": "业务根目录", "size": "4 个子目录", "mtime": "2026-09-01 12:12", "perm": "drwxr-xr-x root:root", "summary": "全部用户态应用与调试工具总目录。", "detail": "下含 gateagent（主业务）、env（Qt/ICU 环境）、serialmonitor 与 serialmonitor2（独立串口监控工具）。", "relation": "GateAgent 与 manage_service 均运行于其子目录。", "note": "无其他第三方服务目录。", "cmd": "ls -la /userdata/app", "open": true, "children": [{"id": "n-gateagent-dir", "name": "gateagent", "path": "/userdata/app/gateagent", "kind": "dir", "badge": "核心", "size": "目录合计 ~145MB+", "mtime": "2026-12-13 10:32", "perm": "drwxr-xr-x root:root", "summary": "RWS 双门闸机代理程序主目录（GateAgent 工作目录）。", "detail": "集中存放可执行主程序、Web 管理后台、进程守护工具、12 个历史版本 tar 归档、配置文件、日志与 9 个语音文件。", "relation": "PID 600 (GateAgent) / PID 601 (manage_service) 的 cwd。", "note": "升级替换前请先备份 config/ 与当前可执行文件。", "cmd": "ls -lh /userdata/app/gateagent", "open": true, "children": [{"id": "n-gateagent-bin", "name": "GateAgent", "path": "/userdata/app/gateagent/GateAgent", "kind": "bin", "badge": "核心运行中", "size": "1.45 MB (1448808 B)", "mtime": "2026-12-10 15:50", "perm": "-rwxr-xr-x dbus:root", "summary": "闸机核心 C++ 代理服务可执行程序（PID 600）。", "detail": "内部含 BusinessFlowController、TwoRdPassageLogic、DoorControlManager、TdCommModule、UpperComputerCommModule、IpcCommModule 六大模块；将上位机 TCP JSON 与串口 TD/2RD/FR 协议双向翻译。", "relation": "监听 TCP 18002 (控制) / 16002 (2D雷达)；主动重连 192.168.1.100:17002；独占打开 ttyS0/2/3/4/5。", "note": "对应最新归档 GateAgent.1210.r3.tar；运行依赖 /opt/usr/lib (LD_LIBRARY_PATH)。", "cmd": "ps -ef | grep GateAgent && ls -l /proc/$(pidof GateAgent)/fd"}, {"id": "n-manage-bin", "name": "manage_service", "path": "/userdata/app/gateagent/manage_service", "kind": "bin", "badge": "核心运行中", "size": "28.79 MB (28787453 B)", "mtime": "2026-12-13 10:32", "perm": "-rwxr-xr-x root:root", "summary": "GateAgent Web 配置管理后台服务（PID 601）。", "detail": "提供浏览器端中文/英文双语设备管理台（标题：GateAgent 设备管理 / logo: MQ），用于查看或修改配置。", "relation": "监听 TCP 8080；读取 config/manage.json 与 static/。", "note": "目录下同时留有旧归档 manage_service.v4.zip (14MB) 和 manage_service.v5.zip (6.4MB)。", "cmd": "ps -ef | grep manage_service"}, {"id": "n-procmon-bin", "name": "process_monitor", "path": "/userdata/app/gateagent/process_monitor", "kind": "bin", "badge": "未运行", "size": "3.44 MB (3438205 B)", "mtime": "2026-07-17 19:46", "perm": "-rwxr-xr-x root:root", "summary": "可选的进程守护与定时重启小程序（当前未启动）。", "detail": "按 monitor.ini 周期检测 GateAgent 是否存活，并支持每天定时发送 SIGTERM 重启。", "relation": "配合 monitor.ini 使用；当前进程列表中未见到它。", "note": "保留有 ProcessMonitor.zip 与 process_monitor.r2.zip 安装包。", "cmd": "ps -ef | grep process_monitor || echo 'not running'"}, {"id": "n-monitor-ini", "name": "monitor.ini", "path": "/userdata/app/gateagent/monitor.ini", "kind": "cfg", "badge": "配置", "size": "963 B", "mtime": "2026-07-17 19:35", "perm": "-rw-r--r-- root:root", "summary": "process_monitor 的守护与定时重启配置文件。", "detail": "配置 check_interval=5s、log_file=monitor.log、log_level=info，并设定每天 19:37 用 SIGTERM 定时重启 GateAgent。", "relation": "仅在 process_monitor 启动时生效。", "note": "排查晚上 19:37 突然重启时记得先看是否启用了该守护。", "cmd": "cat /userdata/app/gateagent/monitor.ini"}, {"id": "n-start-sh", "name": "start.sh", "path": "/userdata/app/gateagent/start.sh", "kind": "script", "badge": "脚本", "size": "88 B", "mtime": "2026-03-25", "perm": "-rwxr-xr-x root:root", "summary": "手动前台调试启动 GateAgent 的快捷脚本。", "detail": "设置 LD_LIBRARY_PATH=/opt/usr/lib 后执行 `./GateAgent 2>&1 | tee app.log`。", "relation": "输出写入同级 app.log（区别于 logs/ 按日日志）。", "note": "当前实际开机自启走的是 /etc/profile.d/zstart.sh，不是这个脚本。", "cmd": "cat /userdata/app/gateagent/start.sh"}, {"id": "n-app-log", "name": "app.log", "path": "/userdata/app/gateagent/app.log", "kind": "log", "badge": "历史日志", "size": "8.5 KB (8508 B)", "mtime": "2026-08-15 10:45", "perm": "-rw-r--r-- root:root", "summary": "早期手动运行 start.sh 留下的标准输出日志。", "detail": "8 月中旬至今未再更新。", "relation": "由 start.sh 的 tee 重定向产生。", "note": "排查当下问题请看 logs/GateAgent_YYYY-MM-DD.log，别看这个旧文件。", "cmd": "tail -n 30 /userdata/app/gateagent/app.log"}, {"id": "n-cfg-dir", "name": "config", "path": "/userdata/app/gateagent/config", "kind": "dir", "badge": "核心配置", "size": "4 个 JSON 文件", "mtime": "2026-12-13 10:33", "perm": "drwxr-xr-x root:root", "summary": "GateAgent 与 Web 管理台的运行配置目录。", "detail": "包含正在生效的 config.json、两份历史对照 config.bak.json / config_new.json 以及 Web 账号文件 manage.json。", "relation": "GateAgent 与 manage_service 共同读取。", "note": "任何修改前建议先备份到 backup/ 目录。", "cmd": "ls -lh /userdata/app/gateagent/config", "open": true, "children": [{"id": "n-config-json", "name": "config.json", "path": "/userdata/app/gateagent/config/config.json", "kind": "cfg", "badge": "核心生效", "size": "4.8 KB (4825 B)", "mtime": "2026-12-12 17:48", "perm": "-rw-r--r-- root:root", "summary": "GateAgent 当前真正生效的主配置文件。", "detail": "定义 business（双门模式/LED/方向）、modules.ipc（192.168.1.100:17002）、serial_comm（ttyS0/2/3/4/5 映射与波特率）、tcp_server（18002/16002/16001）以及 2rd/3rd/td/json 四套协议帧参数（json 上限 4096）。", "relation": "GateAgent 启动时加载；可在 02 配置与版本 页查看全文。", "note": "隐患：log_level 写 INFO 但实际打 DEBUG；ttyS3=19200 而 ttyS4=38400；ipc 指向拒连的 17002。", "cmd": "cat /userdata/app/gateagent/config/config.json"}, {"id": "n-config-bak", "name": "config.bak.json", "path": "/userdata/app/gateagent/config/config.bak.json", "kind": "cfg", "badge": "历史", "size": "4.1 KB (4143 B)", "mtime": "2026-06-15 14:00", "perm": "-rw-r--r-- root:root", "summary": "2026-06-15 留存的主配置备份文件。", "detail": "供参数变更回滚或 diff 比对使用。", "relation": "无进程直接读写。", "note": "不要误以为修改这个文件会生效。", "cmd": "diff -u /userdata/app/gateagent/config/config.bak.json /userdata/app/gateagent/config/config.json | head -n 40"}, {"id": "n-config-new", "name": "config_new.json", "path": "/userdata/app/gateagent/config/config_new.json", "kind": "cfg", "badge": "旧模板", "size": "2.4 KB (2440 B)", "mtime": "2026-03-25", "perm": "-rw-r--r-- root:root", "summary": "较早期（3 月）的简化配置模板文件。", "detail": "来自初始部署包 setup.tar。", "relation": "无进程直接读取。", "note": "字段结构早于当前 config.json，请勿直接覆盖。", "cmd": "head -n 30 /userdata/app/gateagent/config/config_new.json"}, {"id": "n-manage-json", "name": "manage.json", "path": "/userdata/app/gateagent/config/manage.json", "kind": "cfg", "badge": "敏感", "size": "51 B", "mtime": "2026-12-13 10:33", "perm": "-rw-r--r-- root:root", "summary": "Web 管理后台（:8080）登录账号密码文件。", "detail": "包含 username（admin）与 password 字段，供 manage_service 登录鉴权校验。", "relation": "被 PID 601 manage_service 读取。", "note": "敏感文件！笔记与对外文档严禁明文展示其密码内容。", "cmd": "ls -l /userdata/app/gateagent/config/manage.json"}]}, {"id": "n-logs-dir", "name": "logs", "path": "/userdata/app/gateagent/logs", "kind": "dir", "badge": "排障核心", "size": "69 MB (30 个文件)", "mtime": "2026-12-14 00:00", "perm": "drwxr-xr-x root:root", "summary": "GateAgent 按日轮转运行日志目录（自动保留近 30 天）。", "detail": "每日 00:00 自动轮转并清理 30 天前旧日志（如今日清理了 2026-11-07）。常规 1.5MB/天，11-10 曾达 18MB。", "relation": "PID 600 以 fd 4 持续写入当日日志。", "note": "因实际输出 [DEBUG] 且每分钟记录 17002 拒连，排障务必配合 grep -viE 过滤心跳与重连。", "cmd": "ls -lh /userdata/app/gateagent/logs/ | tail -n 10", "children": [{"id": "n-log-today", "name": "GateAgent_2026-12-14.log", "path": "/userdata/app/gateagent/logs/GateAgent_2026-12-14.log", "kind": "log", "badge": "实时写入", "size": "4.68 MB (13:53 快照)", "mtime": "2026-12-14 13:53", "perm": "-rw-r--r-- root:root", "summary": "扫描当天的 GateAgent 实时业务与调试日志。", "detail": "含 4.2 万+ 行记录：HEART_BEAT 心跳、17002 拒连告警、12:00:33 Door 2 通行与 TD 十六进制帧 (7E..7A)。", "relation": "由 PID 600 实时追加。", "note": "详情见 03 日志与通信帧 视图。", "cmd": "tail -n 30 /userdata/app/gateagent/logs/GateAgent_2026-12-14.log"}, {"id": "n-log-1213", "name": "GateAgent_2026-12-13.log", "path": "/userdata/app/gateagent/logs/GateAgent_2026-12-13.log", "kind": "log", "badge": "历史", "size": "1.63 MB", "mtime": "2026-12-13 23:59", "perm": "-rw-r--r-- root:root", "summary": "前一日（12-13）完整运行日志归档。", "detail": "可用于对比 12-13 升级 manage_service/1210.r3 后的变化。", "relation": "历史轮转文件。", "note": "同级还有 11-08 至 12-12 共 28 份日志。", "cmd": "tail -n 20 /userdata/app/gateagent/logs/GateAgent_2026-12-13.log"}, {"id": "n-log-1212", "name": "GateAgent_2026-12-12.log", "path": "/userdata/app/gateagent/logs/GateAgent_2026-12-12.log", "kind": "log", "badge": "历史", "size": "2.85 MB", "mtime": "2026-12-12 23:59", "perm": "-rw-r--r-- root:root", "summary": "12-12 修改 config.json 当天的运行日志。", "detail": "体积大于平日 1.5MB，表明当天存在较频繁联调/业务动作。", "relation": "历史轮转文件。", "note": "若查 12-12 配置改动前后差异可看此文件。", "cmd": "grep -iE 'start|config|error' /userdata/app/gateagent/logs/GateAgent_2026-12-12.log | head -n 30"}]}, {"id": "n-sounds-dir", "name": "sounds", "path": "/userdata/app/gateagent/sounds", "kind": "dir", "badge": "媒体资源", "size": "80 KB (9 个 mp3)", "mtime": "2026-01-29", "perm": "drwxr-xr-x root:root", "summary": "闸机异常事件语音/告警音素材库。", "detail": "内置 9 个 MP3：climbing、intrusion、loitering、pre-breakin、pre-reverse0、pre_reverse、pre_tailgating、reverse、tailgating。", "relation": "供 GateAgent 触发防攀爬、闯入、滞留、逆行、尾随告警时播放。", "note": "注意文件名里混用了短横线 (-) 与下划线 (_)，替换音频时须保持原名。", "cmd": "ls -lh /userdata/app/gateagent/sounds/"}, {"id": "n-static-dir", "name": "static", "path": "/userdata/app/gateagent/static", "kind": "dir", "badge": "前端资源", "size": "80 KB", "mtime": "2026-06-18 01:38", "perm": "drwxrwxrwx root:root", "summary": "manage_service (:8080) 的 Web 前端静态文件目录。", "detail": "含 index.html (59KB)、login.html (6.2KB) 与 js/jquery-4.0.0.min.js。", "relation": "由 TCP 8080 的 manage_service 直接托管。", "note": "注意该目录权限为 777 (drwxrwxrwx)，偏宽松。", "cmd": "ls -la /userdata/app/gateagent/static /userdata/app/gateagent/static/js"}, {"id": "n-backup-dir", "name": "backup", "path": "/userdata/app/gateagent/backup", "kind": "dir", "badge": "历史备份", "size": "44 KB (6 个文件)", "mtime": "2026-06-15 14:02", "perm": "drwxr-xr-x root:root", "summary": "Web 管理后台或人工在 2026-06-15 留存的配置备份。", "detail": "包含 4 份 config_20260615_*.json 与 2 份 interfaces_20260615_*。", "relation": "只读回滚备份点。", "note": "不参与运行加载。", "cmd": "ls -lh /userdata/app/gateagent/backup/"}, {"id": "n-data-dir", "name": "data", "path": "/userdata/app/gateagent/data", "kind": "dir", "badge": "空目录", "size": "空 (0 文件)", "mtime": "2026-01-19", "perm": "drwxr-xr-x root:root", "summary": "预留数据持久化目录，当前为空。", "detail": "未发现 sqlite 数据库或缓存文件。", "relation": "来自部署包 setup.tar 骨架。", "note": "无需清理。", "cmd": "ls -la /userdata/app/gateagent/data"}, {"id": "n-tar-archives", "name": "GateAgent.*.tar (12份) & *.zip", "path": "/userdata/app/gateagent/", "kind": "archive", "badge": "版本归档", "size": "~41 MB", "mtime": "2026-07-17 ~ 12-13", "perm": "-rw-r--r-- root:root", "summary": "保留在主目录下的 12 个 GateAgent 历史版本包及辅助工具 zip。", "detail": "涵盖 0814.r1 → 1126.r2 → 1210.r3（当前），以及 manage_service.v4/v5.zip、ProcessMonitor.zip、process_monitor.r2.zip。", "relation": "便于现场快速回退历史版本。", "note": "对应 12-08 现场日志里的版本回退流程；磁盘剩余充足但建议做好命名规范。", "cmd": "ls -lh /userdata/app/gateagent/*.tar /userdata/app/gateagent/*.zip"}]}, {"id": "n-sm1", "name": "serialmonitor", "path": "/userdata/app/serialmonitor", "kind": "dir", "badge": "调试工具", "size": "3.18 MB", "mtime": "2026-09-01 12:12", "perm": "drwxr-xr-x root:root", "summary": "独立串口抓包/调试工具 #1（配置监控 /dev/ttyS2）。", "detail": "含 serial_monitor 可执行文件与 config.ini：port=/dev/ttyS2、9600 8N1（正是 TD 门控板串口）。", "relation": "当前未运行；运行时会与 GateAgent 抢占 ttyS2 串口锁！", "note": "严禁在 GateAgent 正常运行时直接开启同一串口，否则会互相丢字节或打不开。", "cmd": "cat /userdata/app/serialmonitor/config.ini"}, {"id": "n-sm2", "name": "serialmonitor2", "path": "/userdata/app/serialmonitor2", "kind": "dir", "badge": "调试工具", "size": "4.96 MB", "mtime": "2026-09-01 12:12", "perm": "drwxr-xr-x root:root", "summary": "独立串口抓包/调试工具 #2（配置监控 /dev/ttyS4）。", "detail": "含 serial_monitor、serial_monitor.r3.zip 与 config.ini：port=/dev/ttyS4、38400 8N1（Door 2 的 2RD 雷达串口）。", "relation": "当前未运行；目标串口为 Door 2 2RD (38400)。", "note": "印证了 Door 2 2RD 使用 38400 波特率。", "cmd": "cat /userdata/app/serialmonitor2/config.ini"}, {"id": "n-env", "name": "env", "path": "/userdata/app/env", "kind": "dir", "badge": "运行依赖", "size": "~178 MB", "mtime": "2026-01-19", "perm": "drwxr-xr-x root:root", "summary": "GateAgent 的 Qt5.12 与 ICU 动态库离线安装源包。", "detail": "包含 libicu.tar (33.5MB)、qtenv.5.12.tar (144.2MB) 与 setup-env.sh (124B)。", "relation": "解压后动态库位于 /opt/usr/lib，供 GateAgent 通过 LD_LIBRARY_PATH 加载。", "note": "setup-env.sh 中存在笔误 `export export LD_LIBRARY_PATH=...`，且只在首次装机时执行。", "cmd": "cat /userdata/app/env/setup-env.sh"}]}, {"id": "n-setting-cfg", "name": "setting.cfg", "path": "/userdata/setting.cfg", "kind": "cfg", "badge": "系统设置", "size": "37 B", "mtime": "2000-01-01", "perm": "-rw-r--r-- root:root", "summary": "板卡基础音量与无线开关配置。", "detail": "当前内容为 volume=100、isWifiOn=0、isBtOn=0。", "relation": "Buildroot 桌面/Launcher 默认配置。", "note": "时间戳 2000-01-01 说明是在 RTC 校时前出厂写入。", "cmd": "cat /userdata/setting.cfg"}, {"id": "n-ud-cfg", "name": "cfg/wpa_supplicant.conf", "path": "/userdata/cfg/wpa_supplicant.conf", "kind": "cfg", "badge": "敏感/模板", "size": "115 B", "mtime": "2000-01-01", "perm": "-rw-r--r-- root:root", "summary": "Wi-Fi 连接凭据占位模板（SSID / PASSWORD 未实配）。", "detail": "被 /etc/init.d/S80wifireconnect 检测，当前仍为占位符，因此 wlan0 未联网。", "relation": "S80wifireconnect 启动脚本。", "note": "若将来配置真实 Wi-Fi 密码，同样不要写入公开笔记。", "cmd": "ls -l /userdata/cfg/wpa_supplicant.conf"}, {"id": "n-ud-bin", "name": "bin/dnsmasq.conf", "path": "/userdata/bin/dnsmasq.conf", "kind": "cfg", "badge": "网络", "size": "101 B", "mtime": "1970-01-01", "perm": "-rwxr-xr-x root:root", "summary": "dnsmasq DHCP/DNS 辅助配置副本。", "detail": "与 /etc/dnsmasq.conf 大小一致（101B）。", "relation": "dnsmasq 服务。", "note": "主生效文件一般以 /etc/dnsmasq.conf 为准。", "cmd": "ls -la /userdata/bin/dnsmasq.conf"}, {"id": "n-ud-rec", "name": "recovery", "path": "/userdata/recovery", "kind": "dir", "badge": "系统", "size": "5 KB", "mtime": "1970-01-01", "perm": "drwxr-xr-x root:root", "summary": "Rockchip 系统恢复模式日志目录（log / last_log）。", "detail": "记录出厂或升级时的 recovery 日志。", "relation": "与业务无关。", "note": "保留即可。", "cmd": "ls -la /userdata/recovery"}]}, {"id": "n-etc", "name": "etc (启动与网络配置)", "path": "/etc", "kind": "dir", "badge": "系统核心", "size": "仅列关键项", "mtime": "2026-12-14 10:39", "perm": "drwxr-xr-x root:root", "summary": "Linux 系统自启、网络 IP、对时与环境变量配置中心。", "detail": "Buildroot 采用 SysV init (/etc/init.d/rcS) + /etc/rc.local + /etc/profile.d/* 机制。", "relation": "直接决定开机后拉起哪些进程、网卡绑哪个 IP。", "note": "本系统没有 systemd（无 systemctl）。", "cmd": "ls -la /etc/profile.d/ /etc/network/", "open": true, "children": [{"id": "n-zstart", "name": "profile.d/zstart.sh", "path": "/etc/profile.d/zstart.sh", "kind": "script", "badge": "核心自启", "size": "689 B", "mtime": "2026-06-15 13:44", "perm": "-rwxr-xr-x root:root", "summary": "真正拉起 GateAgent 与 manage_service 的启动脚本。", "detail": "设置 LD_LIBRARY_PATH=/opt/usr/lib，用 pgrep -f GateAgent 判断；未运行则 cd /userdata/app/gateagent 并后台同时拉起 ./GateAgent & 和 ./manage_service &。", "relation": "在 shell 登录加载 profile.d 时触发。", "note": "隐患：非标准 init.d 服务；日志打印行引用了未定义变量 $COMMAND_TO_RUN。", "cmd": "cat /etc/profile.d/zstart.sh"}, {"id": "n-initd", "name": "init.d/", "path": "/etc/init.d", "kind": "dir", "badge": "系统服务", "size": "26 个脚本", "mtime": "2022-11-02", "perm": "drwxr-xr-x root:root", "summary": "Buildroot 开机服务脚本目录（按 S01→S99 数字顺序执行）。", "detail": "关键服务：S40network、S41dhcpcd、S49ntp、S49weston、S50dropbear(SSH)、S50usbdevice(adbd)、S65linuxptp、S80dnsmasq、S80wifireconnect、S99_auto_reboot。", "relation": "由 rcS 遍历执行，最后调用 /etc/rc.local。", "note": "不含 GateAgent 独立脚本。", "cmd": "ls -la /etc/init.d/"}, {"id": "n-interfaces", "name": "network/interfaces", "path": "/etc/network/interfaces", "kind": "cfg", "badge": "网络", "size": "190 B", "mtime": "2026-06-15 12:53", "perm": "-rw-r--r-- root:root", "summary": "静态 IP 配置文件（将 eth0 设死为 192.168.1.170/24）。", "detail": "同时配置网关 192.168.1.1；因 dhcpcd 也未屏蔽 eth0，最终形成了双网段双 IP。", "relation": "被 S40network 读取。", "note": "backup/ 下存有 06-15 修改前的 interfaces 备份。", "cmd": "cat /etc/network/interfaces"}, {"id": "n-dhcpcd", "name": "dhcpcd.conf", "path": "/etc/dhcpcd.conf", "kind": "cfg", "badge": "网络", "size": "1.2 KB", "mtime": "2026-10-06 22:22", "perm": "-rw-r--r-- root:root", "summary": "DHCP 客户端配置，使 eth0 额外获取了 192.168.10.86/24。", "detail": "注意文件末尾 `# denyinterfaces eth0` 被注释掉了，所以 dhcpcd 仍给 eth0 拿了 DHCP 地址与默认路由（192.168.10.1）。", "relation": "当前我们就是通过它分配的 192.168.10.86 连上 SSH 的。", "note": "改动前务必留静态 IP 直连保底，以免失联！", "cmd": "tail -n 20 /etc/dhcpcd.conf"}, {"id": "n-rclocal", "name": "rc.local", "path": "/etc/rc.local", "kind": "script", "badge": "启动脚本", "size": "759 B", "mtime": "1970-01-01", "perm": "-rwxr-xr-x root:root", "summary": "开机收尾脚本：重启 eth0、加载 Wi-Fi 驱动并拉起 autohook。", "detail": "依次执行 ifconfig eth0 down/up、ln -sf /system /vendor、insmod bcmdhd / aic8800 驱动、gobinet_boot.sh 与 autohook &。", "relation": "由 /etc/init.d/rcS 末尾调用。", "note": "这也是 dmesg 里 eth0 两次 Link Up 的原因。", "cmd": "cat /etc/rc.local"}, {"id": "n-ptp", "name": "linuxptp.cfg", "path": "/etc/linuxptp.cfg", "kind": "cfg", "badge": "对时", "size": "614 B", "mtime": "2022-11-02", "perm": "-rw-r--r-- root:root", "summary": "IEEE 1588 硬件时间戳 PTP 从站对时配置。", "detail": "slaveOnly=1、UDPv4、hardware timestamping on eth0。", "relation": "ptp4l 与 phc2sys 进程使用（监听 UDP 319/320）。", "note": "与 ntpd 并存。", "cmd": "cat /etc/linuxptp.cfg"}, {"id": "n-dnsmasq", "name": "dnsmasq.conf", "path": "/etc/dnsmasq.conf", "kind": "cfg", "badge": "网络", "size": "101 B", "mtime": "2022-11-02", "perm": "-rwxr-xr-x root:root", "summary": "本地轻量 DNS / DHCP 服务配置。", "detail": "监听 10.201.126.1 并分配 50–150 网段（疑似 USB 共享/热点模板残留）。", "relation": "dnsmasq 进程（端口 53/67/68）。", "note": "与 eth0 局域网段无冲突但常驻后台。", "cmd": "cat /etc/dnsmasq.conf"}, {"id": "n-profile-other", "name": "profile.d/gst.sh & weston.sh", "path": "/etc/profile.d/", "kind": "script", "badge": "媒体/桌面", "size": "2.4 KB / 2.1 KB", "mtime": "2022-11-02", "perm": "-rw-r--r-- root:root", "summary": "Rockchip GStreamer 视频硬件加速与 Weston 桌面环境变量。", "detail": "配置 V4L2 摄像头格式（rkisp_mainpath）与 RGA 2D 加速等 BSP 默认参数。", "relation": "系统默认脚本，一般无需改动。", "note": "同级还有 pixman.sh、qtdeclarative.sh、qtmultimedia.sh、umask.sh。", "cmd": "ls -la /etc/profile.d/"}]}, {"id": "n-root-misc", "name": "/ (其他根目录与软链)", "path": "/", "kind": "dir", "badge": "系统层", "size": "5.9G (已用 760M / 14%)", "mtime": "2026-12-14 10:39", "perm": "drwxr-xr-x root:root", "summary": "根文件系统顶层其他重要文件、软链接与板厂测试目录。", "detail": "梳理排查时容易遇到的链接与大文件。", "relation": "挂载自 /dev/root。", "note": "仅列出与业务/运维强相关的顶层条目。", "cmd": "ls -la /", "open": true, "children": [{"id": "n-setup-tar", "name": "setup.tar", "path": "/setup.tar", "kind": "archive", "badge": "大文件残留", "size": "179 MB (179065856 B)", "mtime": "2026-04-21", "perm": "-rw-r--r-- root:root", "summary": "根目录遗留的初始全量部署归档包。", "detail": "内含 etc/profile.d/zstart.sh、userdata/app/gateagent 骨架与 userdata/app/env/{libicu,qtenv.5.12}.tar。", "relation": "无运行依赖，仅作装机源备份。", "note": "占了根分区约 23% 已用空间，确认无用前先别乱删。", "cmd": "tar -tf /setup.tar | head -n 30"}, {"id": "n-data-link", "name": "data -> userdata", "path": "/data", "kind": "link", "badge": "软链接", "size": "8 B", "mtime": "2024-03-08", "perm": "lrwxrwxrwx root:root", "summary": "指向 /userdata 的兼容软链接。", "detail": "Rockchip BSP 习惯路径，访问 /data 等价于 /userdata。", "relation": "S99_auto_reboot 等脚本使用 /data/cfg/。", "note": "不要误当成两份独立空间。", "cmd": "ls -ld /data /userdata"}, {"id": "n-varlog", "name": "var/log -> ../tmp", "path": "/var/log", "kind": "link", "badge": "易失 tmpfs", "size": "6 B", "mtime": "2022-11-02", "perm": "lrwxrwxrwx root:root", "summary": "系统日志目录软链接到内存盘 /tmp。", "detail": "syslog / messages 等系统日志重启即清空，不会持久化。", "relation": "syslogd / klogd 写入位置。", "note": "GateAgent 的持久日志在 /userdata/app/gateagent/logs/，不受重启清空影响。", "cmd": "ls -ld /var/log && ls -lh /tmp/"}, {"id": "n-opt", "name": "opt/", "path": "/opt", "kind": "dir", "badge": "运行库", "size": "2 个子目录", "mtime": "2026-01-19", "perm": "drwxr-xr-x root:root", "summary": "Qt 5.12 运行库 (/opt/usr/lib) 与 unixbench 跑分工具目录。", "detail": "GateAgent 启动时通过 LD_LIBRARY_PATH=/opt/usr/lib 找到依赖的 Qt 动态库。", "relation": "被 zstart.sh / start.sh 引用。", "note": "严禁随意删除 /opt/usr/lib！", "cmd": "ls -la /opt /opt/usr/"}, {"id": "n-oem", "name": "oem/", "path": "/oem", "kind": "dir", "badge": "板厂素材", "size": "122M (已用 13M / 12%)", "mtime": "2024-03-08", "perm": "drwxr-xr-x root:root", "summary": "Rockchip 原厂多媒体测试样片与配置分区。", "detail": "含测试视频/图片/音频（h264、mp4、mp3、png、gba）与 retroarch.cfg，与闸机业务无关。", "relation": "独立分区 /dev/mmcblk0p7。", "note": "可忽略。", "cmd": "ls -lh /oem/"}, {"id": "n-root-home", "name": "root/", "path": "/root", "kind": "dir", "badge": "家目录", "size": "20 KB", "mtime": "2026-10-20", "perm": "drwx------ root:root", "summary": "root 用户家目录，含 .bash_history（5.9KB）与 .cache。", "detail": "记录了之前工程师在板上的常用排查指令。", "relation": "SSH 登录默认工作目录。", "note": "未发现业务脚本。", "cmd": "ls -la /root"}, {"id": "n-rktest", "name": "rockchip_test/", "path": "/rockchip_test", "kind": "dir", "badge": "板厂测试", "size": "16 个子目录", "mtime": "2024-03-08", "perm": "drwxr-xr-x root:root", "summary": "Rockchip BSP 原厂硬件自检测试脚本集合。", "detail": "用于量产烤机验证，日常闸机业务不调用。", "relation": "出厂残留。", "note": "可忽略。", "cmd": "ls /rockchip_test"}]}];
    const DOC_NODE_MAP = {};
    let docSelectedId = "n-gateagent-dir";
    let docFilterText = "";
    let docAllOpen = true;

    const KIND_META = {
      dir: { icon: "📁", label: "目录", cls: "b-blue" },
      bin: { icon: "⚙️", label: "可执行程序", cls: "b-green" },
      cfg: { icon: "📄", label: "配置文件", cls: "b-amber" },
      script: { icon: "🧾", label: "脚本", cls: "b-amber" },
      log: { icon: "📜", label: "日志", cls: "b-gray" },
      archive: { icon: "📦", label: "归档包", cls: "b-gray" },
      link: { icon: "🔗", label: "软链接", cls: "b-blue" },
    };

    function indexDocNodes(nodes) {
      let cnt = 0;
      for (const n of nodes) {
        DOC_NODE_MAP[n.id] = n;
        cnt++;
        if (n.children) cnt += indexDocNodes(n.children);
      }
      return cnt;
    }

    function escJsHtml(s) {
      return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function nodeMatches(n, q) {
      if (!q) return true;
      const hay = `${n.name} ${n.path} ${n.summary} ${n.detail || ""} ${n.badge || ""}`.toLowerCase();
      if (hay.includes(q)) return true;
      return Boolean(n.children && n.children.some(c => nodeMatches(c, q)));
    }

    function renderDocTreeNodes(nodes, q) {
      return nodes.map(n => {
        const km = KIND_META[n.kind] || KIND_META.cfg;
        const matched = nodeMatches(n, q);
        const sel = n.id === docSelectedId ? "selected" : "";
        const miss = q && !matched ? "ft-miss" : "";
        if (n.children && n.children.length) {
          const openAttr = (q ? matched : (docAllOpen && n.open !== false)) ? "open" : "";
          return `
            <details class="ft-dir ${miss}" ${openAttr} data-ft-dir="${escJsHtml(n.id)}">
              <summary class="${sel}" data-doc-id="${escJsHtml(n.id)}">
                <span class="ft-caret">▸</span>
                <span class="ft-icon">${km.icon}</span>
                <span class="ft-name">${escJsHtml(n.name)}</span>
              </summary>
              <div class="ft-children">${renderDocTreeNodes(n.children, q)}</div>
            </details>
          `;
        }
        return `
          <button type="button" class="ft-file ${sel} ${miss}" data-doc-id="${escJsHtml(n.id)}">
            <span class="ft-icon">${km.icon}</span>
            <span class="ft-name">${escJsHtml(n.name)}</span>
          </button>
        `;
      }).join("");
    }

    function renderDocDetail(id) {
      const n = DOC_NODE_MAP[id];
      const pane = document.getElementById("docDetailPane");
      if (!n || !pane) return;
      const km = KIND_META[n.kind] || KIND_META.cfg;
      const isRiskBadge = /敏感|残留|易失/.test(n.badge || "");
      const badgeCls = isRiskBadge ? "b-rose" : (/核心/.test(n.badge || "") ? "b-green" : "b-gray");
      pane.innerHTML = `
        <div class="dd-path">${escJsHtml(n.path)}</div>
        <div class="dd-title-row">
          <span style="font-size:20px">${km.icon}</span>
          <h2 class="dd-title">${escJsHtml(n.name)}</h2>
          <span class="badge ${km.cls}">${km.label}</span>
          ${n.badge ? `<span class="badge ${badgeCls}">${escJsHtml(n.badge)}</span>` : ""}
        </div>
        <p style="font-size:14.2px;font-weight:600;color:var(--text);margin:0 0 8px">${escJsHtml(n.summary)}</p>

        <div class="dd-meta-grid">
          <div class="dd-meta-box"><div class="dd-meta-k">绝对路径</div><div class="dd-meta-v">${escJsHtml(n.path)}</div></div>
          <div class="dd-meta-box"><div class="dd-meta-k">大小 / 规模</div><div class="dd-meta-v">${escJsHtml(n.size || "-")}</div></div>
          <div class="dd-meta-box"><div class="dd-meta-k">修改时间</div><div class="dd-meta-v">${escJsHtml(n.mtime || "-")}</div></div>
          <div class="dd-meta-box"><div class="dd-meta-k">权限 / 属主</div><div class="dd-meta-v">${escJsHtml(n.perm || "-")}</div></div>
        </div>

        <div class="dd-sec-title">作用与内部内容</div>
        <p>${escJsHtml(n.detail || n.summary)}</p>

        <div class="dd-sec-title">关联进程 / 端口 / 串口</div>
        <p>${escJsHtml(n.relation || "无直接运行时关联")}</p>

        ${n.note ? `<div class="callout ${isRiskBadge ? "callout-danger" : "callout-warn"}"><strong>注意事项：</strong>${escJsHtml(n.note)}</div>` : ""}

        ${n.cmd ? `
          <div class="dd-sec-title">安全只读查看命令</div>
          <div class="code-wrap">
            <div class="code-head"><span>SSH 只读命令</span><button type="button" class="copy-btn" data-copy-inline="1">复制命令</button></div>
            <pre id="ddCmdPre">${escJsHtml(n.cmd)}</pre>
          </div>
        ` : ""}

        ${n.children && n.children.length ? `
          <div class="dd-sec-title">下级直接子项（共 ${n.children.length} 项，点击查看）</div>
          <div class="dd-children">
            ${n.children.map(c => {
              const ckm = KIND_META[c.kind] || KIND_META.cfg;
              return `
                <button type="button" class="dd-child-card" data-jump-doc="${escJsHtml(c.id)}">
                  <div class="dd-child-name">${ckm.icon} ${escJsHtml(c.name)}</div>
                  <div class="dd-child-sum">${escJsHtml(c.summary)}</div>
                </button>
              `;
            }).join("")}
          </div>
        ` : ""}
      `;

      pane.querySelector("[data-copy-inline]")?.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        try {
          await navigator.clipboard.writeText(n.cmd);
          btn.textContent = "已复制";
          setTimeout(() => { btn.textContent = "复制命令"; }, 1300);
        } catch {
          btn.textContent = "请手动复制";
        }
      });

      pane.querySelectorAll("[data-jump-doc]").forEach(btn => {
        btn.addEventListener("click", () => selectDocNode(btn.dataset.jumpDoc));
      });
    }

    function renderDocTree() {
      const box = document.getElementById("docTreeContainer");
      if (!box) return;
      box.innerHTML = renderDocTreeNodes(DOC_TREE, docFilterText.trim().toLowerCase());
      box.querySelectorAll("[data-doc-id]").forEach(el => {
        el.addEventListener("click", (e) => {
          if (el.tagName === "SUMMARY" && e.target.classList.contains("ft-caret")) return;
          if (el.tagName === "SUMMARY") { e.preventDefault(); el.parentElement.open = true; }
          selectDocNode(el.dataset.docId);
        });
      });
    }

    function selectDocNode(id) {
      if (!DOC_NODE_MAP[id]) return;
      docSelectedId = id;
      document.querySelectorAll("#docTreeContainer [data-doc-id]").forEach(el => {
        el.classList.toggle("selected", el.dataset.docId === id);
      });
      renderDocDetail(id);
    }

    let currentView = "overview";

    function renderOutline(v) {
      const box = document.getElementById("outlineNav");
      const items = OUTLINES[v] || [];
      box.innerHTML = `
        <div class="nav-group-title">${LABELS[v]}</div>
        ${items.map((it, idx) => `<button type="button" class="nav-item ${idx === 0 ? "active" : ""}" data-jump-idx="${idx}"><span>${it.label}</span></button>`).join("")}
        <div class="nav-group-title" style="margin-top:14px">快速切视图</div>
        ${Object.entries(LABELS).map(([k, lbl]) => `
          <button type="button" class="nav-item ${k === v ? "active" : ""}" data-switch-view="${k}"><span>${lbl}</span></button>
        `).join("")}
      `;
      box.querySelectorAll("[data-switch-view]").forEach(btn => {
        btn.addEventListener("click", () => switchView(btn.dataset.switchView));
      });
    }

    function applySearchHighlight() {
      const q = document.getElementById("searchInput").value.trim().toLowerCase();
      document.querySelectorAll("tbody tr").forEach(tr => {
        tr.classList.toggle("hit", Boolean(q) && tr.textContent.toLowerCase().includes(q));
      });
    }

    function switchView(v) {
      currentView = v;
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.view === v));
      document.querySelectorAll(".view").forEach(p => p.classList.toggle("active", p.id === "view-" + v));
      renderOutline(v);
      applySearchHighlight();
      document.body.classList.remove("open-nav");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    document.querySelectorAll(".tab-btn").forEach(b => b.addEventListener("click", () => switchView(b.dataset.view)));

    const sInp = document.getElementById("searchInput");
    const sClr = document.getElementById("searchClr");
    sInp.addEventListener("input", () => {
      sClr.classList.toggle("show", Boolean(sInp.value));
      applySearchHighlight();
    });
    sClr.addEventListener("click", () => {
      sInp.value = "";
      sClr.classList.remove("show");
      applySearchHighlight();
    });

    document.getElementById("themeBtn").addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      document.getElementById("themeBtn").textContent = next === "dark" ? "☀ 浅色" : "🌙 暗色";
    });

    document.getElementById("menuBtn").addEventListener("click", () => document.body.classList.toggle("open-nav"));
    document.getElementById("navMask").addEventListener("click", () => document.body.classList.remove("open-nav"));

    document.querySelectorAll(".copy-btn").forEach(btn => {
      btn.addEventListener("click", async () => {
        const text = btn.dataset.copyTarget
          ? document.getElementById(btn.dataset.copyTarget).textContent
          : btn.dataset.copy || "";
        try {
          await navigator.clipboard.writeText(text);
          const old = btn.textContent;
          btn.textContent = "已复制";
          setTimeout(() => { btn.textContent = old; }, 1400);
        } catch {
          btn.textContent = "请手动复制";
        }
      });
    });

    const totalDocCount = indexDocNodes(DOC_TREE);
    document.getElementById("docCountBadge").textContent = `${totalDocCount} 项`;
    renderDocTree();
    renderDocDetail(docSelectedId);

    document.getElementById("docTreeSearch").addEventListener("input", (e) => {
      docFilterText = e.target.value;
      renderDocTree();
    });
    document.getElementById("docExpandAllBtn").addEventListener("click", (e) => {
      docAllOpen = !docAllOpen;
      e.currentTarget.textContent = docAllOpen ? "折叠" : "展开";
      document.querySelectorAll("#docTreeContainer details.ft-dir").forEach(d => { d.open = docAllOpen; });
    });

    renderOutline("overview");
  
